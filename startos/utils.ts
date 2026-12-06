import { readFile } from 'node:fs/promises'

// The one interface: nginx on apiPort, in front of Strata on strataPort. It
// passes API-key requests through and puts the web app behind the UI password.
export const apiHostId = 'api'
export const apiPort = 8080
export const strataPort = 8082
export const uiUsername = 'admin'
export const uiRealm = 'Strata'

export type Preset = {
  family: 'qwen' | 'swift' | 'coder' | 'qwen4-35b-a3b' | 'inkling-2-mini'
  model: string
  ramGB: number
  downloadGB: number
  // Qwen4 and Inkling keep one folder of named files per family
  // (models/<family>/), not a folder per size. `files` is every file that
  // counts toward this size's download (name: pinned bytes), `required` the
  // ones that must be whole before the download is done, and `own` the ones no
  // other size uses (Delete Models removes only those).
  files?: Record<string, number>
  required?: string[]
  // At least one of these must also be whole (setup picks the PLE table by RAM).
  oneOf?: string[]
  own?: string[]
}

const qwen4Ple = {
  'Qwen4-35B-A3B-PLE-Q4.gguf': 11_520_226_288,
  'Qwen4-35B-A3B-PLE-Q8_0.gguf': 21_760_423_792,
}
// Unsloth's GGUF builds share the second shard (the PLE table) and the MTP file.
const qwen4Shard2 = 'Qwen4-35B-A3B-UD-Q4_K_XL-00002-of-00002.gguf'
const qwen4Gguf = (build: string, shard1Bytes: number) => {
  const shard1 = `Qwen4-35B-A3B-${build}-00001-of-00002.gguf`
  return {
    files: {
      [shard1]: shard1Bytes,
      [qwen4Shard2]: 11_520_258_240,
      'mtp-Qwen4-35B-A3B-Q8_0.gguf': 2_006_805_984,
    },
    required: [shard1, qwen4Shard2],
    own: [shard1],
  }
}
const inkling = (file: string, bytes: number) => ({
  files: { [file]: bytes },
  required: [file],
  own: [file],
})

// From setup.py's MODELS and FAMILIES tables (and strata_control/qwen4_family.py,
// inkling_family.py); ramGB is upstream's own floor.
export const presets = {
  iq2_xs: { family: 'qwen', model: 'IQ2_XS', ramGB: 48, downloadGB: 68 },
  q2_0: { family: 'qwen', model: 'Q2_0', ramGB: 48, downloadGB: 66 },
  iq3_xxs: { family: 'qwen', model: 'IQ3_XXS', ramGB: 60, downloadGB: 76 },
  iq3_s: { family: 'qwen', model: 'IQ3_S', ramGB: 62, downloadGB: 84 },
  coder: { family: 'coder', model: 'IQ1_M', ramGB: 32, downloadGB: 58 },
  'swift-iq2_xs': {
    family: 'swift',
    model: 'IQ2_XS',
    ramGB: 48,
    downloadGB: 68,
  },
  'swift-iq3_xxs': {
    family: 'swift',
    model: 'IQ3_XXS',
    ramGB: 60,
    downloadGB: 76,
  },
  'qwen4-compact': {
    family: 'qwen4-35b-a3b',
    model: 'Compact',
    ramGB: 24,
    downloadGB: 24,
    files: {
      'Qwen4-35B-A3B-Compact.strata': 11_489_329_152,
      ...qwen4Ple,
      'Qwen4-35B-A3B-MTP.strata': 375_226_368,
    },
    required: ['Qwen4-35B-A3B-Compact.strata'],
    oneOf: Object.keys(qwen4Ple),
    // Only Compact uses the PLE tables, so deleting it frees them too.
    own: [
      'Qwen4-35B-A3B-Compact.strata',
      ...Object.keys(qwen4Ple),
      'Qwen4-35B-A3B-MTP.strata',
    ],
  },
  'qwen4-ud-q4_k_xl': {
    family: 'qwen4-35b-a3b',
    model: 'UD-Q4_K_XL',
    ramGB: 37,
    downloadGB: 40,
    ...qwen4Gguf('UD-Q4_K_XL', 24_719_106_144),
  },
  'qwen4-ud-iq4_xs': {
    family: 'qwen4-35b-a3b',
    model: 'UD-IQ4_XS',
    ramGB: 33,
    downloadGB: 36,
    ...qwen4Gguf('UD-IQ4_XS', 20_516_282_464),
  },
  'qwen4-ud-iq3_xxs': {
    family: 'qwen4-35b-a3b',
    model: 'UD-IQ3_XXS',
    ramGB: 29,
    downloadGB: 32,
    ...qwen4Gguf('UD-IQ3_XXS', 17_214_963_808),
  },
  'inkling-sq-20': {
    family: 'inkling-2-mini',
    model: 'SQ-20',
    ramGB: 20,
    downloadGB: 20,
    ...inkling('Inkling-2-Mini-SQv2-20.strata', 19_374_768_128),
  },
  'inkling-sq-15': {
    family: 'inkling-2-mini',
    model: 'SQ-15',
    ramGB: 15,
    downloadGB: 15,
    ...inkling('Inkling-2-Mini-SQ-15.strata', 14_348_316_672),
  },
  'inkling-sq-10': {
    family: 'inkling-2-mini',
    model: 'SQ-10',
    ramGB: 11,
    downloadGB: 11,
    ...inkling('Inkling-2-Mini-SQ-10.strata', 10_471_526_400),
  },
} as const satisfies Record<string, Preset>

export type PresetId = keyof typeof presets

export const contexts = ['32768', '65536', '131072'] as const

// The image's layout in the main volume (/data): `strata launch --data-dir`
// holds the model files, STRATA_INSTALL_DIR the run settings.
export const dataDir = 'Strata-data'
export const installDir = 'install'

// setup.py's tag for a family and model: models/<tag>/ holds the downloaded
// shards, packs/<tag in lower case>/ the prepared model.
export const modelTag = (preset: Preset) =>
  `${preset.family === 'qwen' ? '' : `${preset.family}-`}${preset.model}`

// Every Qwen and Coder preset is two shards (setup.py's model_shards).
export const modelShards = 2

// Qwen4 and Inkling presets pin their files; the family's own folder holds them.
export const modelDir = (preset: Preset) =>
  preset.files ? preset.family : modelTag(preset)

// The run settings setup.py writes into installDir for a tag. The server keeps
// <name>.bak, .log and .shared-settings.json beside it.
export const configFile = (preset: Preset) =>
  `strata-${modelTag(preset).toLowerCase()}.json`

// In GiB, unrounded, as setup.py's ram_gb() compares it against a size's ram_gb.
export const systemMemoryGB = async () => {
  const kB = (await readFile('/proc/meminfo', 'utf8')).match(
    /MemTotal:\s+(\d+)\s+kB/,
  )?.[1]
  return kB ? parseInt(kB, 10) / 1024 ** 2 : 0
}
