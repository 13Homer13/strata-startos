<p align="center">
  <img src="icon.svg" alt="Strata Logo" width="21%">
</p>

# Strata on StartOS

> Everything not listed in this document should behave the same as upstream
> Strata. If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation section of
> `instructions.md` for links.

[Strata](https://github.com/Niko1221/Strata) is an inference engine that runs the Qwen3.8-Flash-Next model on one
consumer NVIDIA graphics card by splitting it across GPU, RAM and disk. It serves an OpenAI-compatible API (`/v1/chat/completions`, `/v1/models`, `/v1/responses`), an Anthropic-compatible one (`/v1/messages`), and its own web app. This package runs upstream's published CUDA image on the StartOS NVIDIA runtime, gates every API request with an API key the package generates, and serves the API and the web app on one interface, with the web app behind a password.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

Upstream's published CUDA image runs unmodified, behind an nginx front proxy.

| Property      | Value                                                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Image         | `ghcr.io/niko1221/strata:<version>-cuda13`, upstream's published image, unmodified                                                         |
| Engine        | Upstream's CUDA 13 engine package (RTX 20, 30, 40, 50 and A-series), built portable (AVX2 baseline); needs NVIDIA driver 580 or newer      |
| Architectures | x86_64 only                                                                                                                                |
| Hardware      | Offered only on servers with an NVIDIA GPU (`driver: nvidia`) and at least 30 GiB of RAM; the image runs with the NVIDIA container runtime |
| Entrypoint    | Upstream's `/opt/strata/entrypoint.sh`, unmodified, with its settings passed as environment variables                                      |
| Front proxy   | Official `nginx` Alpine image, the `web-ui` daemon                                                                                         |

Two subcontainers. `strata-sub` runs the daemon `primary` (Strata, on internal port 8082). `web-ui` runs nginx on
internal port 8080, the only bound port, which forwards to Strata on `127.0.0.1:8082` (see
[Network Access and Interfaces](#network-access-and-interfaces)). It also serves the package icon (`assets/`, mounted
at `/usr/share/nginx/strata`) as `/favicon.svg` and `/favicon.ico`, and adds a `<link rel="icon">` to Strata's HTML
pages, along with the script that clears the page's stored API key (see below). To look inside one:
`start-cli package attach strata -n strata-sub -- <cmd>`. `nvidia-smi` is available in `strata-sub` and shows whether
the GPU reached the container.

The entrypoint runs `strata launch --no-tui --access lan` with the settings below, saved as a launch preset named after
the model's ID in `store.json` (`PRESET`, e.g. `qwen4-ud-q5_k_xl`). Each model needs its own: Strata exits with code 6
("The saved launch at … belongs to …") when a saved launch is reused for another model. Launch sets the model up
(download, pack, run settings) whenever the selected size has no run settings, then starts the server and stays up until
SIGTERM, when it runs `strata launch --stop` to unload the model. An
engine is part of the image (`/opt/strata/components/`), and a start never compiles one. When upstream has published a
newer engine, `strata launch` downloads it (about 0.6 GB for Qwen4). It lands in the container, not on `main`, so every
start downloads it again until the image ships it.

## Volume and Data Layout

Two volumes. `main` holds everything Strata downloads and prepares, except model files the user keeps on a shared volume; `public` holds the API key.

| Volume   | Mount point             | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main`   | `/data` in `strata-sub` | `Strata-data/models/<SIZE>/` (GGUF shards of the Qwen3.8 sizes, Swift and Coder) or `Strata-data/models/qwen4-35b-a3b/`, `Strata-data/models/inkling-2-mini/`, `Strata-data/models/nemochonk/`, `Strata-data/models/glimmer/` and `Strata-data/models/deepseek41/` (one folder per family, named files), `Strata-data/packs/<size>/` (prepared packs), `Strata-data/mtp/` (draft layer), `Strata-data/dflash2/` (DFlash2 drafter, about 0.8 GB), `install/strata-<tag>.json` (each model's run settings, plus its `.log`), `state/` (each model's saved launch in `strata/launch/<preset>.json`, tuning, a copy of the key), `config/` (the launch presets, in `strata/launch-presets/<preset>.json`, and the Terminal's own settings) and `home/` (the Terminal's own), `startos/store.json` |
| `public` | not mounted by Strata   | `credentials.json` — `{ "apiKey": "…" }`, readable by services that depend on Strata                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

The image's environment sets `STRATA_INSTALL_DIR=/data/install`, `XDG_STATE_HOME=/data/state`,
`XDG_CONFIG_HOME=/data/config` and `HOME=/data/home`. On its first start over a volume in upstream's older layout, the entrypoint moves
`models/`, `packs/` and `mtp/` into `Strata-data/` (a rename, nothing downloaded again); the older
`config/strata-*.json` files are left there and no longer read. If `.gguf` files are still in `/data/models` after that move (a move that
failed), the entrypoint stops with "There are model files in …" rather than download the model again; the package
sets neither `MODEL_PATH` nor `ALLOW_DOWNLOAD`, so move them into `Strata-data/models/<tag>/` with `package attach`.

Each Qwen3.8, Swift or Coder size uses roughly 60–85 GB on `main` (download plus prepared pack). Qwen4 and
Inkling-2-Mini weights take about 10–62 GB before extras. Setup writes another 17–39 GB per Qwen4 Unsloth build
for its prepared `trunk40` GGUF, alongside the pack and shared drafter files, and Strata fetches a 0.9 GB picture
reader (`mmproj-BF16.gguf`) with every one of them whatever the Images setting says. A fresh Compact install needs
about 9 GB free beyond its downloads to make the main engine's converted files (about 5 GB in `main/compact/` in the
family folder). Compact also downloads its own unused picture reader (`Qwen4-35B-A3B-Vision.strata`). An installed
v2 Compact (11.5 GB, from before 0.2.30) is kept; new downloads are v3 (15.3 GB). NemoChonk-Nano-95B-A7B's Compact
and Ultra packs are 38.2 and 50.7 GB. They share the family folder's `tokenizer/` (about 56 MB), the picture reader
(`NemoChonk-Nano-95B-A7B-Vision.strata`, 1.7 GB), which setup fetches only with Images on, and the DMTP-5 draft layer
(1.1 GB), which it fetches only when the selected card and plan enable drafting. Muse-Glimmer-1.5-30B's
four GSQ-RCO GGUFs are 11.0–13.4 GB; they share a 2.1 GB picture reader (`mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf`),
fetched only with Images on, and a 1.6 GB DFlash-2 drafter (`dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf`), fetched only
when setup's plan drafts on this card. DeepSeek-V4.1-Flash-1214 is by far the largest: its three GSQ-RCO builds are
103.8, 121.0 and 138.8 GB in five shards each, and all need the same 110.6 GB Engram table
(`DeepSeek-V4.1-Flash-1214-Engram-IQ4_NL.gguf`), so a first build takes 214–249 GB. They also share an 8.5 GB
DSpark-3 drafter, always fetched, and a 0.5 GB picture reader, fetched only with Images on. Switching sizes accumulates files
until **Delete Models** removes them. Shard 2 is hard-linked between Qwen3.8 sizes and the Coder. In the Qwen4,
Inkling, NemoChonk, Muse-Glimmer and DeepSeek shared folders, **Delete Models** removes each selected build's downloads, resume files, prepared files,
and run settings. It keeps known shared files while a downloaded or configured build uses them. If switching models
leaves any of those files without a build, the action lists them as **Unused shared files**.

**Shared volume.** The manifest declares `sharedVolumes: true`, which requires StartOS 0.4.3. When **Model Storage**
names a volume, its `strata-models/` folder is mounted over `/data/Strata-data/models`, so every download, Qwen4's
prepared `trunk40` GGUF included, lands there. Packs, drafters, run settings and the engine's saved conversations
(`Strata-data/conversation-spill/`) stay on `main`. The mount hides models already in `main`'s `Strata-data/models/` without
touching them. Nothing is copied between locations. Strata does not follow symbolic links on the shared volume.
Grants are read only while a volume is chosen; from then on, any change to a volume granted to Strata restarts it.

## File Models

The package owns two JSON files. Strata's own config files are written by upstream's setup, not modelled.

- **`main:startos/store.json`** — the chosen model `preset`, `context` and `vision` (written by **Set Model**),
  `modelVolume` (written by **Model Storage**: a shared volume's ID, or `null` for `main`), and `uiPassword` (written by
  **Set Web UI Password**). Seeded empty at install. A hand edit survives and is read on the
  next start; an invalid value falls back to its default (`context` 32768, `vision` off, no preset, no password).
- **`public:credentials.json`** — the API key. Seeded empty at install, written only by **API Key** (when it generates one).
- **`main:install/strata-<tag>.json`** (not modelled) — upstream's run settings from a setup: file paths, context, KV
  and vision decisions. When **Set Model** changes the context or images, `strata launch` sets the model up again on the
  next start, rewriting this file.
- **`main:state/strata/launch/<preset>.json`** (not modelled) — the config the server runs with, written on every start
  from the file above, plus what the web app's **Model settings** card saves (`fit_max_tokens`, sampling defaults, …;
  the earlier file is kept as `.bak`). Strata carries supported settings into that model's next start, including after
  a context change. On upgrade, the legacy shared `docker.json` seeds only the launch of its recorded model and
  does not replace an existing per-model file. This conversion runs only when crossing 0.2.32.

Settings reach Strata as environment variables on every start (`PRESET`, `FAMILY`, `MODEL`, `CONTEXT`, `VISION`,
`PORT`, `API_KEY`). The entrypoint turns them into `strata launch` flags and saves them into the model's launch preset.
`VISION` is `off`, `gpu` or `cpu` (Set Model's Off / On (GPU) / On (CPU)). The wrapper also passes a
Glimmer engine override so Off leaves a previously downloaded picture reader on disk without loading it. For DeepSeek,
which has no such override and loads any reader it finds beside the weights, the package renames the file to
`mmproj-DeepSeek-V4.1-Flash-1214-Q8_0.gguf.off` before a start with Images off, and back before one with Images on.
`API_KEY` replaces the preset's key on every start, so a new key needs no setup run, only a restart.

## Dependencies

None.

## Network Access and Interfaces

One HTTP interface, which StartOS fronts with TLS. The port below is the binding's internal port; StartOS gives each
of the interface's addresses its own external port, so an address never ends in `:8080`.

| Interface      | Id       | Host  | Type | Internal port | Serves                                                                                                                                                                                |
| -------------- | -------- | ----- | ---- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web UI and API | `strata` | `api` | ui   | 8080          | nginx in front of Strata: the web app (Chat, Monitor, About), OpenAI-compatible `/v1/chat/completions`, `/v1/models`, `/v1/responses`, Anthropic-compatible `/v1/messages`, `/health` |

There is no proxy-level (`addSsl.auth`) gate: it would refuse every app sending a key. nginx sorts each request by
its credentials instead:

- **An app's request** — one carrying `x-api-key` or `Authorization: Bearer …` — goes to Strata untouched, and
  Strata checks the key. Every `/v1/*` request gets `401` from Strata without a valid key. A request whose prompt plus
  `max_tokens` exceeds the context has its output cap clamped to the room left (`fit_max_tokens`, on by default in the
  model's run settings; off, it is refused with `400`). Because a key is always set, Strata's own Host allow-list and cross-origin refusal are
  off, which is what lets requests through the StartOS proxy.
- **Any other request** is a browser's. nginx demands HTTP Basic auth (`admin` + `uiPassword`, realm `Strata`) from
  `/etc/nginx/strata.htpasswd` (`{SSHA}`), then replaces `Authorization` with `Bearer <API key>` and forwards with
  the original `Host` (Strata accepts its page's own requests only when `Origin` matches `Host`). Because the
  password then stands in for the key, nginx answers `403` to a browser request whose `Origin` is not its own `Host`
  (another site's page riding on the saved login); one with no `Origin`, such as a navigation, passes. A new password
  is rewritten into the htpasswd file without a restart.
- The web app's **About → Settings** has an API key field kept in the browser's `localStorage` (`strata.apikey`), which
  the page sends as `Bearer` on every request. nginx would pass that through like an app's key, so once the key is
  rotated the page fails with "API key needed". nginx therefore adds a script to Strata's HTML pages that removes
  `strata.apikey` before the app loads, and hides the field.
- `/health`, `/api/health` and the favicon need no credentials.

The gate is nginx's on every address, the bridge address included. While Strata is down (downloading, preparing or
loading the model) nginx answers `502` with a self-refreshing "not ready yet" HTML page, to apps as well as browsers.

When nothing listens on 8080 (nginx down, or the container stopped), the StartOS proxy cannot reach the backend and
refuses the TLS handshake with an `unrecognized_name` alert. Browsers show it as a certificate error (Firefox:
`SSL_ERROR_UNRECOGNIZED_NAME_ALERT`) and apps as a TLS failure, not as a refused connection. The **Web UI** health
check reports this case.

**Other services on the server** reach the interface at its bridge address, `http://startos.internal:<assigned port>/v1`,
which **API Key** shows below the key. The Interfaces page does not list bridge addresses, and the LAN `https`
address fails for those services because they don't trust the server's root CA.

## Installation and First-Run Flow

Nothing is downloaded at install. Three critical tasks block the first start until the user runs **API Key**,
**Set Web UI Password** and **Set Model**. On the first start after that, the entrypoint downloads the chosen weights
from Hugging Face (roughly 11–84 GB, or 214–249 GB for DeepSeek, plus any picture reader and drafter files),
prepares its pack, writes `install/strata-<tag>.json`, and only then loads the model. That can take hours on a slow
connection. Later starts skip straight to loading, which takes 1–3 minutes while Strata reads 35–55 GB into RAM and
page-locks part of it. The first start on a new engine version is the exception: the entrypoint drops run settings that
name an engine folder the image doesn't have and runs setup again. Completed model files with `.done` markers are
reused; setup downloads missing files and prepares the pack before loading.

A Compact installed before 0.2.32 has run settings for an engine the image no longer has (`strata-q4-lite`), which
the entrypoint neither drops nor converts. Before Strata starts with Compact selected, the `move-to-main-engine`
oneshot runs upstream's `strata models move-to-main` on them: a few minutes, once, with nothing downloaded. It needs
about 10 GB free where the models are stored and leaves about 6.5 GB in `main/compact/`, more than a fresh setup with
pictures off, because it also converts the picture reader those installs have. Until the move works, Strata waits and
the oneshot is retried; the logs say why. Once the cause is gone (space freed, say), the next retry goes on by itself.

Upstream's setup measures RAM from `/proc/meminfo`, which is the whole server's.

## Actions

Five actions, all safe to run in any state.

- **API Key** (`api-key`) — its one input is the API key itself, prefilled with the current key in a masked field:
  the eye reveals it for copying, and the field's refresh button puts a new random 40-character key in it (with a
  confirmation). Submit saves the field to `credentials.json` only if it changed (letters and digits only, at least
  16, since nginx embeds the key in a quoted header value); a change restarts the running server, which reloads the
  model (1–3 minutes), and every client must be given the new key. The result shows the key (masked, copyable) and,
  below it, the interface's bridge Base URL (`http://startos.internal:<port>/v1`) for Open WebUI and other services on the
  same server. With no key yet (the install task), the field opens with a freshly generated key, so Submit sets it.
- **Set Model** — chooses the model (Qwen3.8-Flash-Next, Swift, Coder, Qwen4-35B-A3B, Inkling-2-Mini,
  NemoChonk-Nano-95B-A7B, Muse-Glimmer-1.5-30B and DeepSeek-V4.1-Flash-1214), context
  (32K/64K/128K/256K) and image support. Sizes that fit this server's `MemTotal` are listed first. One whose RAM
  figure exceeds `MemTotal` divided by `minRamFraction` (0.7) — about 1.4 times `MemTotal` — is greyed out and cannot
  be chosen; one that merely exceeds `MemTotal` is marked "more RAM than this server has" but stays selectable, and
  so does the size already in use, so a server that lost memory is never locked out of its own model. A model may
  load more slowly from disk or fail to load, depending on the context and available memory. NemoChonk,
  Muse-Glimmer and DeepSeek show the upstream host RAM minimum, not the total memory needed for their weights. Strata places
  their weights at launch based on available RAM and video memory. A size whose shards all carry setup's `.done`
  mark (Qwen4, Inkling, NemoChonk, Muse-Glimmer and DeepSeek: whose required weights are whole at a pinned size) is labelled
  "downloaded"; otherwise the action shows an estimated weight download. Qwen4 GGUF reads images on the CPU with
  either On setting; Compact ignores Images but saves the preference for other models. A change to the selected model
  or its effective settings restarts Strata. Old sizes stay on disk.
- **Set Web UI Password** — generates a 32-character password, writes `uiPassword` to `store.json`, and returns the
  username `admin` and the password (masked, copyable). Rotating it rewrites nginx's password file without
  restarting Strata.
- **Model Storage** (`model-storage`) — chooses where model files live: this server (`main`) or a shared volume granted
  to Strata. Read-only volumes are greyed out. A change restarts Strata, which runs setup again and downloads the
  configured model if the new location lacks it.
- **Delete Models** — lists sizes with model, pack or settings files on disk, including incomplete downloads. It
  shows their size and the part shared with another downloaded or configured size. The configured size cannot be
  deleted. Known shared files that no downloaded or configured size uses appear as one **Unused shared files**
  entry. Qwen3.8's shared vision encoder and the caches in `Strata-data/mtp/` and `Strata-data/dflash2/` stay.
  It works on the location **Model Storage** names; while that is a shared volume, model files left on `main` appear as
  one **Old model files on this server** entry. With the volume unusable, the action fails with the reason.

## Tasks

All three are created by the package at init and are `critical`, so the service cannot start while any is open.

| Task                | Raised when                      | Cleared by                  |
| ------------------- | -------------------------------- | --------------------------- |
| API Key             | `credentials.json` has no key    | running API Key             |
| Set Web UI Password | `store.json` has no `uiPassword` | running Set Web UI Password |
| Set Model           | `store.json` has no preset       | running Set Model           |

None returns unless the file is emptied by hand.

## Health Checks

Two checks, listed in this order. A third, **Model Storage**, replaces both when the chosen shared volume cannot be used.

**Strata API** (`primary`, 15-minute grace period). It asks Strata's `GET /health` (no key needed) whether the model
is `loaded`. While the server is not answering and the selected size has no run settings, setup is running, and the
check reads the selected build's downloads under `Strata-data/models/` to say how far it is:

- **Loading — "Downloading the model: X of Y GB (Z%)"**: bytes on disk, including allocated bytes in sparse `.part`
  files. For Qwen4 Compact the total follows the PLE table once its download is visible. The logs print a progress
  line every 10%.
- **Loading — "The model weights are on disk. Finishing setup."**: the required weights are present. Strata can still
  fetch auxiliary files, prepare a pack or apply settings.
- **Loading — "The model is loading"** after setup, or while `/health` says `loaded: false`: the model is being loaded into RAM (1–3 minutes, longer on a
  first load). It stays a loading state past the grace period, which a first start spends downloading. If the engine
  runs out of RAM the daemon exits and the check shows `primary daemon exited`; look in the logs for
  `the engine stopped unexpectedly` or an OOM kill, which mean the server does not have enough free RAM for that
  size — pick a smaller one.
- **Success**: `/health` on port 8082 reports `loaded: true`.

**Web UI** (`web-ui`): nginx listening on 8080, since every browser and app goes through it.

- **Failure — "The web server in front of Strata is not answering"**: nginx is down, so every address fails with the
  TLS error described under [Network Access and Interfaces](#network-access-and-interfaces), whatever the model is
  doing. Restart the service; if it recurs, read the `web-ui` lines in the logs.
- **Loading — "Waiting for the Strata API"**: nginx is up but Strata has not loaded the model, so the page shows "not ready yet" (or Strata's own page while it loads).
- **Success**: nginx is listening and Strata's `/health` reports the model loaded.

**Model Storage** (`model-storage`) appears only as a failure, in place of the daemons: Strata and nginx are not started,
so the model is not downloaded again onto `main`. The message says whether the chosen shared volume is no longer
granted, granted read-only, or not available. Fix the grant, reconnect the drive, or run **Model Storage**.

## Backups and Restore

Volume copies: `public` whole, and only the `startos/` directory of `main`. `Strata-data/`, `install/` and `state/` are
deliberately excluded — the model files take tens of gigabytes and can be downloaded again. The run settings and
preset only describe files that are not in the backup. Models on a shared volume are not in it either.

A restored instance keeps its API key, Web UI password and model choice, so no task is raised, but its first start downloads and
prepares the model again before it answers. If the models were on a shared volume that is no longer granted, as after
a restore onto another server, Strata waits with the **Model Storage** failure until a location is chosen.

## Limitations and Differences

1. NVIDIA RTX 20 series or newer with driver 580+ only (the `cuda13` image). Upstream's `cuda12` (GTX 10, P100,
   V100, driver 575–579), AMD (ROCm) and Intel Arc (SYCL) images are not packaged.
2. Multi-GPU options (`GPU`/`GPUS`, `GPU_ROLES`), KV precision (`KV`), `PARALLEL`, tuning (`TUNE`, left at `skip`) and
   `STRATA_SET` engine settings are not exposed.
3. The Gyro and NVFP4 models, Qwen4's Balanced and Ultra builds, Inkling-2-Mini's two GGUF builds, Hy4.1-Flash
   and Ling-3.2-Air are not offered, nor NemoChonk's GGUF (GSQ-RCO and community) and
   safetensors files, nor Muse-Glimmer's Unsloth and Meta builds, nor the CHiPS-Abliterated builds of either. NemoChonk's memory tier,
   K/V format and DMTP-5 drafting are left at upstream's defaults. Upstream sizes Qwen4 Compact for a 12–16 GB card. On a server with more RAM, setup can
   choose the 21.8 GB PLE table instead of the 11.5 GB table. Upstream sizes DeepSeek for a card with at least 12 GB;
   **Set Model** does not check video memory, so it offers DeepSeek on smaller cards too.
4. Upstream's MCP server (`tools/strata_mcp.py`) is not run.
5. On one card upstream's default drafter is DFlash2, which answers one request at a time. `PARALLEL` isn't exposed, so
   apps sending requests together queue.
6. Upstream's Docker instructions add `--ulimit memlock=-1` and `--shm-size 2g`. The package sets neither; the engine
   page-locks its GPU share through the NVIDIA driver and loads under the default limits.
7. The engine is built with an AVX2 baseline; Strata's own AVX-512 kernels are still chosen at run time.

---

## Quick Reference for AI Consumers

```yaml
package_id: strata
images:
  strata: ghcr.io/niko1221/strata:<version>-cuda13 (upstream's published image)
  nginx: nginx (official Alpine image)
architectures: [x86_64]
subcontainers: [strata-sub, web-ui]
volumes:
  main: /data
  public: not mounted
file_models:
  - main:startos/store.json
  - public:credentials.json
startos_managed_env_vars:
  - FAMILY
  - MODEL
  - CONTEXT
  - VISION
  - PORT
  - API_KEY
dependencies: none
interfaces:
  strata:
    {
      host: api,
      type: ui,
      port: 8080 (nginx; Strata on internal 8082),
      auth: API key checked by Strata for apps; nginx basic auth admin/uiPassword for browsers,
    }
actions:
  - api-key
  - set-ui-password
  - set-model
  - model-storage
  - delete-models
tasks:
  - { action: api-key, severity: critical }
  - { action: set-ui-password, severity: critical }
  - { action: set-model, severity: critical }
health_checks:
  - primary (Strata API: /health loaded, else download/prepare/load progress)
  - web-ui (Web UI: nginx on 8080, then waits on Strata's /health)
  - model-storage (only when the chosen shared volume is unusable; replaces the other two)
```
