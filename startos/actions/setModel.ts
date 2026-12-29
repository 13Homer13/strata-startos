import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import {
  downloadProgress,
  ModelStorageError,
  noModels,
  withModels,
} from '../modelFiles'
import { sdk } from '../sdk'
import {
  contexts,
  isPresetId,
  minRamFraction,
  PresetId,
  presets,
  systemMemoryGB,
} from '../utils'

const { InputSpec, Value } = sdk

export const presetLabels: Record<PresetId, string> = {
  iq2_xs: i18n('Qwen3.8-Flash-Next IQ2_XS (recommended)'),
  q2_0: i18n('Qwen3.8-Flash-Next Q2_0 (fastest)'),
  iq3_xxs: i18n('Qwen3.8-Flash-Next IQ3_XXS (better quality, slower)'),
  iq3_s: i18n('Qwen3.8-Flash-Next IQ3_S (best quality, slowest)'),
  coder: i18n('Coder (for coding; fits 32 GB of RAM)'),
  'swift-iq2_xs': i18n('Swift 1.5 IQ2_XS (shorter thinking)'),
  'swift-iq3_xxs': i18n('Swift 1.5 IQ3_XXS (shorter thinking)'),
  'qwen4-compact': i18n('Qwen4-35B-A3B Compact (smallest build)'),
  'qwen4-ud-q4_k_xl': i18n(
    'Qwen4-35B-A3B UD-Q4_K_XL (Unsloth GGUF, the default pick)',
  ),
  'qwen4-ud-q5_k_xl': i18n(
    'Qwen4-35B-A3B UD-Q5_K_XL (Unsloth GGUF, higher quality)',
  ),
  'qwen4-ud-q6_k_xl': i18n(
    'Qwen4-35B-A3B UD-Q6_K_XL (Unsloth GGUF, near-lossless)',
  ),
  'qwen4-ud-q8_k_xl': i18n(
    'Qwen4-35B-A3B UD-Q8_K_XL (Unsloth GGUF, highest quality)',
  ),
  'qwen4-ud-iq4_xs': i18n('Qwen4-35B-A3B UD-IQ4_XS (Unsloth GGUF)'),
  'qwen4-ud-iq3_xxs': i18n('Qwen4-35B-A3B UD-IQ3_XXS (smallest Unsloth GGUF)'),
  'inkling-sq-20': i18n('Inkling-2-Mini SQ-20 (best quality)'),
  'inkling-sq-15': i18n('Inkling-2-Mini SQ-15'),
  'inkling-sq-10': i18n('Inkling-2-Mini SQ-10 (smallest)'),
  'nemochonk-compact': i18n('NemoChonk-Nano-95B-A7B Compact (smaller build)'),
  'nemochonk-ultra': i18n('NemoChonk-Nano-95B-A7B Ultra (best quality)'),
  'glimmer-iq2_xs': i18n(
    'Muse-Glimmer-1.5-30B IQ2_XS (smallest, for 8–12 GB cards)',
  ),
  'glimmer-iq2_s': i18n('Muse-Glimmer-1.5-30B IQ2_S'),
  'glimmer-iq3_xxs': i18n('Muse-Glimmer-1.5-30B IQ3_XXS'),
  'glimmer-iq3_s': i18n(
    'Muse-Glimmer-1.5-30B IQ3_S (Strata’s default, for 16–24 GB cards)',
  ),
  'deepseek-iq1_s': i18n(
    'DeepSeek-V4.1-Flash-1214 IQ1_S (smallest, for 12 GB cards and up)',
  ),
  'deepseek-iq1_m': i18n(
    'DeepSeek-V4.1-Flash-1214 IQ1_M (better quality, for 16 GB cards and up)',
  ),
  'deepseek-iq2_xxs': i18n(
    'DeepSeek-V4.1-Flash-1214 IQ2_XXS (best quality, for 24 GB cards and up)',
  ),
}

const inputSpec = InputSpec.of({
  preset: Value.dynamicSelect(async ({ effects }) => {
    const ramGB = await systemMemoryGB()
    const ids = Object.keys(presets) as PresetId[]
    const saved = await storeJson.read((s) => s.preset).const(effects)
    const fits = (id: PresetId) => ramGB === 0 || ramGB >= presets[id].ramGB
    // The saved preset stays selectable after a drop in server RAM.
    const disabled = ids.filter(
      (id) =>
        id !== saved && ramGB > 0 && ramGB < minRamFraction * presets[id].ramGB,
    )
    // At least one preset stays selectable before the first configuration.
    if (disabled.length === ids.length) disabled.length = 0
    const ordered = [...ids.filter(fits), ...ids.filter((id) => !fits(id))]
    const label = async (id: PresetId, models: string) => {
      const preset = presets[id]
      const ram = preset.ramGB
      const { done, totalBytes } = await downloadProgress(preset, models)
      const size = done
        ? i18n('${ram} GB RAM, downloaded', { ram })
        : i18n('${ram} GB RAM, ${download} GB download', {
            ram,
            download: Math.ceil(totalBytes / 1e9),
          })
      return `${presetLabels[id]} · ${size}${fits(id) ? '' : ` (${i18n('more RAM than this server has')})`}`
    }
    const labels = async (models: string) =>
      Object.fromEntries(
        await Promise.all(
          ordered.map(async (id) => [id, await label(id, models)]),
        ),
      )
    const modelVolume = await storeJson.read((s) => s.modelVolume).once()
    // With the shared volume offline, only the "downloaded" marks are missing.
    const values = await withModels(effects, modelVolume, labels).catch((e) => {
      if (e instanceof ModelStorageError) return labels(noModels)
      throw e
    })
    const preferred = (['iq2_xs', 'coder'] as const).find(fits)
    return {
      name: i18n('Model'),
      description: i18n(
        'A model may run more slowly from disk when RAM is low. Sizes this server has far too little RAM for are greyed out. If a model does not load, try a smaller model or a shorter context. Download sizes exclude extra files and preparation space.',
      ),
      default:
        preferred ?? ordered.find((id) => !disabled.includes(id)) ?? null,
      disabled,
      values,
    }
  }),
  context: Value.select({
    name: i18n('Context'),
    description: i18n(
      'How much text the model keeps in mind at once. Coding agents such as opencode need 128K. Longer contexts use more memory, and 256K needs much more again.',
    ),
    default: '32768',
    values: {
      '32768': '32K',
      '65536': '64K',
      '131072': '128K',
      '262144': i18n('256K (needs much more memory)'),
    } satisfies Record<(typeof contexts)[number], string>,
  }),
  vision: Value.select({
    name: i18n('Images'),
    description: i18n(
      'Let the model read pictures. On the GPU it needs more video memory; on the CPU it is slower but uses none. Qwen4 GGUF always downloads a 0.9 GB picture reader and uses the CPU for either On setting. Qwen4 Compact does not read pictures.',
    ),
    default: 'no',
    values: {
      no: i18n('Off'),
      yes: i18n('On (GPU)'),
      cpu: i18n('On (CPU)'),
    },
  }),
})

export const setModel = sdk.Action.withInput(
  'set-model',

  async ({ effects }) => ({
    name: i18n('Set Model'),
    description: i18n(
      'Choose which size of the model Strata runs, how much context it keeps and whether it reads pictures. A new size is downloaded on the next start.',
    ),
    warning: i18n(
      'Changing the model or its settings can restart Strata. A new model takes time to download and prepare, and stays on disk.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  inputSpec,

  async ({ effects }) => {
    const store = await storeJson.read().once()
    if (!store?.preset) return {}
    return {
      preset: store.preset,
      context: store.context,
      vision: store.vision,
    }
  },

  async ({ effects, input }) => {
    if (!isPresetId(input.preset)) {
      throw new Error(i18n('Unknown model size.'))
    }
    const before = await storeJson.read().once()
    const unchanged =
      before?.preset === input.preset &&
      before.context === input.context &&
      before.vision === input.vision
    if (unchanged) return null

    // `strata launch` sets the model up again on the next start when a choice
    // changed, reusing downloaded files and keeping the web app's Model settings.
    await storeJson.merge(effects, {
      preset: input.preset,
      context: input.context,
      vision: input.vision,
    })
    return null
  },
)
