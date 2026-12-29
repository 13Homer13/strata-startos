import { createHash, randomBytes } from 'node:crypto'
import { access, mkdir, rm } from 'node:fs/promises'
import { credentialsJson } from './fileModels/credentials.json'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import {
  downloadProgress,
  formatGB,
  hasWeights,
  ModelStorageError,
  protectModelMount,
  requireModelVolume,
  serverModels,
  withModels,
} from './modelFiles'
import { sdk } from './sdk'
import {
  apiPort,
  configFile,
  installDir,
  modelsDir,
  PresetId,
  presets,
  qwen4StrataTiers,
  strataPort,
  uiRealm,
  uiUsername,
  volumeFolder,
} from './utils'

const modelMountpoint = `/data/${modelsDir}`

// nginx's {SSHA} scheme: base64(sha1(password + salt) + salt).
const htpasswdLine = (password: string) => {
  const salt = randomBytes(8)
  const digest = createHash('sha1').update(password).update(salt).digest()
  return `${uiUsername}:{SSHA}${Buffer.concat([digest, salt]).toString('base64')}\n`
}

// A request carrying an API key is an app's, and Strata checks the key. Any
// other is a browser's: nginx asks for the Web UI password, then hands Strata
// the API key, so the web app works without one pasted into it.
const nginxConf = (
  apiKey: string,
) => `map "$http_x_api_key:$http_authorization" $strata_realm {
    "~^[^:]" off;
    "~*^:Bearer " off;
    default "${uiRealm}";
}

map $strata_realm $strata_authorization {
    off $http_authorization;
    default "Bearer ${apiKey}";
}

# The browser's password stands in for the key, so another site's page must not
# ride on it: like Strata, take a browser's request only from Strata's own page
# (Origin matching Host) or with no Origin (a navigation).
map "$strata_realm|$http_origin|$http_host" $strata_foreign {
    "~^off\\|" 0;
    "~^[^|]*\\|\\|" 0;
    "~*^[^|]*\\|https?://([^|/]+)/?\\|\\1$" 0;
    default 1;
}

server {
    listen ${apiPort};
    listen [::]:${apiPort};
    auth_basic $strata_realm;
    auth_basic_user_file /etc/nginx/strata.htpasswd;
    client_max_body_size 0;

    if ($strata_foreign) {
        return 403;
    }

    location / {
        proxy_pass http://127.0.0.1:${strataPort};
        proxy_http_version 1.1;
        # Strata accepts its own page only when Origin matches Host.
        proxy_set_header Host $http_host;
        proxy_set_header Authorization $strata_authorization;
        # Uncompressed, so sub_filter can give Strata's pages an icon, and drop
        # the key the page keeps in the browser (About > Settings): it would be
        # sent as a Bearer, passed through, and refused once the key changes.
        proxy_set_header Accept-Encoding "";
        sub_filter '</head>' '<link rel="icon" type="image/svg+xml" href="/favicon.svg"><script>try{localStorage.removeItem("strata.apikey")}catch(e){}</script><style>.st-field:has(#api-key){display:none}</style></head>';
        sub_filter_once on;
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_read_timeout 1h;
        proxy_send_timeout 1h;
    }

    # Strata answers these without a key.
    location ~ ^/(api/)?health$ {
        auth_basic off;
        proxy_pass http://127.0.0.1:${strataPort};
    }

    location = /favicon.svg {
        auth_basic off;
        types { }
        default_type image/svg+xml;
        alias /usr/share/nginx/strata/favicon.svg;
    }

    location = /favicon.ico {
        auth_basic off;
        types { }
        default_type image/svg+xml;
        alias /usr/share/nginx/strata/favicon.svg;
    }

    error_page 502 503 504 /strata-not-ready.html;
    location = /strata-not-ready.html {
        internal;
        auth_basic off;
        root /usr/share/nginx/html;
    }
}
`

// The converter can exit zero without moving a model that needs it.
const moveToMainEngine = `
[ -f "$1" ] || exit 0
/opt/strata/terminal/bin/strata models move-to-main --config "$1" --output jsonl |
  /opt/strata/terminal/python/bin/python3 -c '
import json
import sys

result = {}
for line in sys.stdin:
    event = json.loads(line)
    if event.get("event") == "line":
        print(event["text"], flush=True)
    elif event.get("event") == "result":
        result = event

ready = result.get("moved") is True or result.get("needed") is False
if not (result.get("ok") is True and result.get("failed") is False and ready):
    sys.exit(result.get("note") or "Strata did not confirm the engine move")
' || exit 1
`

const visionValues: Record<string, string> = {
  no: 'off',
  yes: 'gpu',
  cpu: 'cpu',
}

// The package keeps a Qwen4 `.strata` tier text-only, and a Qwen4 GGUF build
// reads pictures on the CPU, so neither gets the GPU reader the form offers.
const effectiveVision = (presetId: PresetId | null, vision: string) => {
  const requested = visionValues[vision] ?? 'off'
  const strataTier = presetId !== null && qwen4StrataTiers.includes(presetId)
  if (requested === 'off' || strataTier) return 'off'
  if (presetId && presets[presetId].family === 'qwen4-35b-a3b') return 'cpu'
  return requested
}

// Glimmer can reuse a cached projector with Images off.
// An empty mmproj clears the saved preset's override.
const glimmerVisionOverrides = (vision: string) =>
  vision === 'off'
    ? 'mmproj=off vision-mode=off'
    : `mmproj= vision-mode=${vision}`

// /health answers without a key as soon as the server listens, which is before
// the model has loaded.
const modelLoaded = async (): Promise<boolean | null> => {
  try {
    const res = await fetch(`http://127.0.0.1:${strataPort}/health`, {
      signal: AbortSignal.timeout(4000),
    })
    const body = (await res.json()) as { loaded?: boolean }
    return body.loaded === true
  } catch {
    return null
  }
}

const notReadyPage = () => `<!doctype html>
<html><head><meta charset="utf-8"><meta http-equiv="refresh" content="30">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Strata</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg"></head>
<body style="font-family: sans-serif; max-width: 40em; margin: 4em auto; padding: 0 1em">
<h1>Strata</h1>
<p>${i18n('Strata is not ready yet: it is downloading, preparing or loading the model. The Strata API health check in StartOS shows how far it is.')}</p>
<p>${i18n('This page reloads by itself.')}</p>
</body></html>
`

export const main = sdk.setupMain(async ({ effects }) => {
  const apiKey = await credentialsJson.read((c) => c.apiKey).const(effects)
  // A new UI password must not restart (and reload) the model.
  const store = await storeJson
    .read((s) => ({
      preset: s.preset,
      context: s.context,
      vision: effectiveVision(s.preset, s.vision),
      modelVolume: s.modelVolume,
    }))
    .const(effects)
  // Read once: a new password reaches nginx below without a restart.
  const uiPassword = await storeJson.read((s) => s.uiPassword).once()
  if (!apiKey) throw new Error(i18n('No API key. Run the "API Key" action.'))
  if (!store?.preset)
    throw new Error(i18n('No model chosen. Run the "Set Model" action.'))
  if (!uiPassword)
    throw new Error(
      i18n('No Web UI password. Run the "Set Web UI Password" action.'),
    )

  const presetId = store.preset
  const preset = presets[presetId]
  const runConfig = `${installDir}/${configFile(preset)}`
  const config = sdk.volumes.main.subpath(runConfig)
  const isSetUp = async (models: string) =>
    (await access(config).then(
      () => true,
      () => false,
    )) && hasWeights(preset, models)

  // Without its models Strata would download them again, so it does not start
  // until the chosen volume is there. Any change to the grants runs main again.
  if (store.modelVolume) {
    try {
      requireModelVolume(
        await sdk.getSharedVolumes(effects).const(),
        store.modelVolume,
      )
      // The mount below needs its folder to exist.
      await withModels(effects, store.modelVolume, (models) =>
        mkdir(models, { recursive: true }),
      )
    } catch (e) {
      if (!(e instanceof ModelStorageError)) throw e
      const { message } = e
      return sdk.Daemons.of(effects).addHealthCheck('model-storage', {
        ready: {
          display: i18n('Model Storage'),
          fn: () => ({ result: 'failure', message }),
        },
        requires: [],
      })
    }
  }

  // The entrypoint fixes the models directory inside /data, so the volume is
  // mounted over main's: as an essential mount, or a failure would let the
  // download land on main.
  const dataMounts = sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.main,
    subpath: null,
    mountpoint: '/data',
    readonly: false,
  })
  const strataSub = sdk.SubContainer.of(
    effects,
    { imageId: 'strata' },
    store.modelVolume
      ? dataMounts.mountSharedVolume({
          id: store.modelVolume,
          subpath: volumeFolder,
          mountpoint: modelMountpoint,
          readonly: false,
        })
      : dataMounts,
    'strata-sub',
  )

  const nginxSub = sdk.SubContainer.of(
    effects,
    { imageId: 'nginx' },
    sdk.Mounts.of().mountAssets({
      subpath: null,
      mountpoint: '/usr/share/nginx/strata',
    }),
    'web-ui',
  )
  await nginxSub.writeFile('/etc/nginx/conf.d/default.conf', nginxConf(apiKey))
  await nginxSub.writeFile(
    '/usr/share/nginx/html/strata-not-ready.html',
    notReadyPage(),
  )
  // nginx reads the password file on every request.
  await nginxSub.writeFile(
    '/etc/nginx/strata.htpasswd',
    htpasswdLine(uiPassword),
  )
  storeJson
    .read((s) => s.uiPassword)
    .onChange(effects, async (password) => {
      if (password) {
        await nginxSub.writeFile(
          '/etc/nginx/strata.htpasswd',
          htpasswdLine(password),
        )
      }
      return { cancel: false }
    })

  const modelPreparation =
    preset.family === 'deepseek41'
      ? 'discard-stale-deepseek-config'
      : qwen4StrataTiers.includes(presetId)
        ? 'move-to-main-engine'
        : null
  const modelMountRequires = store.modelVolume
    ? ['confine-model-mount' as const]
    : []

  return sdk.Daemons.of(effects)
    .addOneshot('confine-model-mount', () => {
      if (!store.modelVolume) return null
      return {
        subcontainer: strataSub,
        exec: {
          fn: async (sub, signal) => {
            await protectModelMount(await sub.subpath(modelMountpoint), signal)
            return null
          },
        },
        requires: [],
      }
    })
    .addOneshot('discard-stale-deepseek-config', () => {
      if (modelPreparation !== 'discard-stale-deepseek-config') return null
      return {
        subcontainer: strataSub,
        exec: {
          fn: async (sub) => {
            const models = await sub.subpath(modelMountpoint)
            // Strata's DeepSeek run settings name only the first shard.
            if (!(await hasWeights(preset, models))) {
              await rm(config, { force: true })
            }
            return null
          },
        },
        requires: modelMountRequires,
      }
    })
    .addOneshot('move-to-main-engine', () => {
      if (modelPreparation !== 'move-to-main-engine') return null
      return {
        subcontainer: strataSub,
        exec: {
          command: [
            'bash',
            '-o',
            'pipefail',
            '-c',
            moveToMainEngine,
            'move-to-main-engine',
            `/data/${runConfig}`,
          ],
        },
        requires: modelMountRequires,
      }
    })
    .addDaemon('primary', {
      subcontainer: strataSub,
      exec: {
        // The image's own entrypoint: `strata launch` with these settings,
        // saved as the launch preset PRESET. The image's env puts the run
        // settings in /data/install and the models in /data/Strata-data.
        command: ['/opt/strata/entrypoint.sh'],
        // The engine releases tens of GB of page-locked RAM on SIGTERM.
        sigtermTimeout: 180_000,
        env: {
          // Preset IDs are stable Strata slugs.
          PRESET: presetId,
          FAMILY: preset.family,
          MODEL: preset.model,
          CONTEXT: store.context,
          // DeepSeek honors VISION with a cached picture reader.
          VISION: store.vision,
          STRATA_SET:
            preset.family === 'glimmer'
              ? glimmerVisionOverrides(store.vision)
              : '',
          PORT: String(strataPort),
          // Replaces the key saved in the preset on every start.
          API_KEY: apiKey,
        },
      },
      ready: {
        display: i18n('Strata API'),
        gracePeriod: 15 * 60 * 1000,
        fn: async () => {
          const loaded = await modelLoaded()
          if (loaded) {
            return {
              result: 'success',
              message: i18n('The model is loaded and the API is ready'),
            }
          }
          const models = store.modelVolume
            ? await strataSub.subpath(modelMountpoint)
            : serverModels
          // Loading, not failure: after an hours-long first download the grace
          // period is long gone. A crash still shows, as the daemon exiting.
          if (loaded === false || (await isSetUp(models))) {
            return { result: 'loading', message: i18n('The model is loading') }
          }
          // Not set up: setup.py is running (first start, Set Model or Model
          // Storage).
          const { bytes, totalBytes, done } = await downloadProgress(
            preset,
            models,
          )
          if (done) {
            return {
              result: 'loading',
              message: i18n('The model weights are on disk. Finishing setup.'),
            }
          }
          return {
            result: 'loading',
            message: i18n(
              'Downloading the model: ${done} of ${total} GB (${percent}%)',
              {
                done: formatGB(bytes),
                total: formatGB(totalBytes),
                percent: Math.min(99, Math.floor((100 * bytes) / totalBytes)),
              },
            ),
          }
        },
      },
      requires: modelPreparation ? [modelPreparation] : modelMountRequires,
    })
    .addDaemon('web-ui', {
      subcontainer: nginxSub,
      exec: { command: ['nginx', '-g', 'daemon off;'] },
      // Every browser and app goes through nginx. With nothing listening the OS
      // proxy refuses the TLS handshake, which reads as a certificate error.
      ready: {
        display: i18n('Web UI'),
        fn: async () => {
          const proxy = await sdk.healthCheck.checkPortListening(
            effects,
            apiPort,
            {
              successMessage: i18n('The Web UI is ready'),
              errorMessage: i18n(
                'The web server in front of Strata is not answering, so the Web UI and the API are unreachable. Restart Strata; if it happens again, check the logs.',
              ),
            },
          )
          if (proxy.result !== 'success') return proxy
          // nginx answers with the "not ready yet" page until Strata listens.
          return (await modelLoaded())
            ? proxy
            : {
                result: 'loading',
                waiting: true,
                message: i18n('Waiting for the Strata API'),
              }
        },
      },
      requires: [],
    })
})
