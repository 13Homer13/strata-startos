import { readFile } from 'node:fs/promises'

// The one interface: nginx on apiPort, in front of Strata on strataPort. It
// passes API-key requests through and puts the web app behind the UI password.
export const apiHostId = 'api'
export const apiPort = 8080
export const strataPort = 8082
export const uiUsername = 'admin'
export const uiRealm = 'Strata'

type NamedModelFiles = {
  /** Each group needs one complete file. Names are relative to the family directory. */
  weights: readonly Readonly<Record<string, number>>[]
  sidecars?: readonly string[]
  prepared?: readonly string[]
}

export type Preset = {
  family: 'qwen' | 'swift' | 'coder' | 'qwen4-35b-a3b' | 'inkling-2-mini'
  model: string
  ramGB: number
} & (
  | { downloadGB: number; namedFiles?: never }
  | { namedFiles: NamedModelFiles; downloadGB?: never }
)

const qwen4Ple = {
  'Qwen4-35B-A3B-PLE-Q4.gguf': 11_520_226_288,
  'Qwen4-35B-A3B-PLE-Q8_0.gguf': 21_760_423_792,
}
const qwen4Shard2 = {
  'Qwen4-35B-A3B-UD-Q4_K_XL-00002-of-00002.gguf': 11_520_258_240,
}
const qwen4Gguf = (model: string, shard1Bytes: number) => ({
  family: 'qwen4-35b-a3b' as const,
  model,
  namedFiles: {
    weights: [
      { [`Qwen4-35B-A3B-${model}-00001-of-00002.gguf`]: shard1Bytes },
      qwen4Shard2,
    ],
    prepared: [
      model === 'UD-Q4_K_XL' ? 'trunk40.gguf' : `trunk40-${model}.gguf`,
      'expert-profile-40x256.bin',
      'mtp-bf16',
      'mtp-rt',
    ],
  } satisfies NamedModelFiles,
})
const inkling = (file: string, bytes: number): NamedModelFiles => ({
  weights: [{ [file]: bytes }],
  sidecars: ['Inkling-2-Mini-Vision-v2.strata', 'dflash2.safetensors'],
})

// Match setup.py, qwen4_family.py, and inkling_family.py in the pinned image.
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
    namedFiles: {
      weights: [{ 'Qwen4-35B-A3B-Compact.strata': 11_489_329_152 }, qwen4Ple],
      sidecars: ['Qwen4-35B-A3B-MTP.strata'],
    },
  },
  'qwen4-ud-q4_k_xl': {
    ...qwen4Gguf('UD-Q4_K_XL', 24_719_106_144),
    ramGB: 37,
  },
  'qwen4-ud-iq4_xs': {
    ...qwen4Gguf('UD-IQ4_XS', 20_516_282_464),
    ramGB: 33,
  },
  'qwen4-ud-iq3_xxs': {
    ...qwen4Gguf('UD-IQ3_XXS', 17_214_963_808),
    ramGB: 29,
  },
  'inkling-sq-20': {
    family: 'inkling-2-mini',
    model: 'SQ-20',
    ramGB: 20,
    namedFiles: inkling('Inkling-2-Mini-SQv2-20.strata', 19_374_768_128),
  },
  'inkling-sq-15': {
    family: 'inkling-2-mini',
    model: 'SQ-15',
    ramGB: 15,
    namedFiles: inkling('Inkling-2-Mini-SQ-15.strata', 14_348_316_672),
  },
  'inkling-sq-10': {
    family: 'inkling-2-mini',
    model: 'SQ-10',
    ramGB: 11,
    namedFiles: inkling('Inkling-2-Mini-SQ-10.strata', 10_471_526_400),
  },
} as const satisfies Record<string, Preset>

export type PresetId = keyof typeof presets

export const isPresetId = (id: string): id is PresetId =>
  Object.hasOwn(presets, id)

export const contexts = ['32768', '65536', '131072'] as const

// The image's layout in the main volume (/data): `strata launch --data-dir`
// holds the model files, STRATA_INSTALL_DIR the run settings.
export const dataDir = 'Strata-data'
export const installDir = 'install'

// setup.py's tag names the run settings, prepared pack and per-preset directory.
export const modelTag = (preset: Preset) =>
  `${preset.family === 'qwen' ? '' : `${preset.family}-`}${preset.model}`

// Presets without named files download two shards per model directory.
export const modelShards = 2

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
