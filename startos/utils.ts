import { readFile } from 'node:fs/promises'

// The one interface: nginx on apiPort, in front of Strata on strataPort. It
// passes API-key requests through and puts the web app behind the UI password.
export const apiHostId = 'api'
export const apiPort = 8080
export const strataPort = 8082
export const uiUsername = 'admin'
export const uiRealm = 'Strata'

/** A file's pinned size, then any earlier size setup.py still accepts on disk. */
type FileSizes = readonly [current: number, ...earlier: number[]]

/** File names with their sizes, relative to the family directory. */
export type WeightGroup = Readonly<Record<string, number | FileSizes>>

type NamedModelFiles = {
  /** Each group needs one complete file. */
  weights: readonly WeightGroup[]
  sidecars?: readonly string[]
  prepared?: readonly string[]
}

export type Preset = {
  family:
    | 'qwen'
    | 'swift'
    | 'coder'
    | 'qwen4-35b-a3b'
    | 'inkling-2-mini'
    | 'nemochonk'
    | 'glimmer'
    | 'deepseek41'
  model: string
  ramGB: number
} & (
  | { downloadGB: number; namedFiles?: never }
  | { namedFiles: NamedModelFiles; downloadGB?: never }
)

const qwen4MtpSidecar = 'Qwen4-35B-A3B-MTP.strata'
const qwen4MtpRuntime = 'mtp-rt'
const qwen4Ple = {
  'Qwen4-35B-A3B-PLE-Q4.gguf': 11_520_226_288,
  'Qwen4-35B-A3B-PLE-Q8_0.gguf': 21_760_423_792,
}
// Shard 2 is the PLE table, named after the quant that first shipped it rather
// than after the one using it: UD-Q6_K_XL and UD-Q8_K_XL share the Q8_0 table.
const qwen4Shard2 = [
  'Qwen4-35B-A3B-UD-Q4_K_XL-00002-of-00002.gguf',
  11_520_258_240,
] as const
const qwen4Shard2Q5 = [
  'Qwen4-35B-A3B-UD-Q5_K_XL-00002-of-00002.gguf',
  15_360_344_256,
] as const
const qwen4Shard2Q8 = [
  'Qwen4-35B-A3B-UD-Q6_K_XL-00002-of-00002.gguf',
  21_760_487_616,
] as const
const qwen4Gguf = (
  model: string,
  shard1Bytes: number,
  [shard2Name, shard2Bytes]: readonly [string, number] = qwen4Shard2,
) => ({
  family: 'qwen4-35b-a3b' as const,
  model,
  ramGB: Math.ceil((shard1Bytes + shard2Bytes) / 1e9),
  namedFiles: {
    weights: [
      { [`Qwen4-35B-A3B-${model}-00001-of-00002.gguf`]: shard1Bytes },
      { [shard2Name]: shard2Bytes },
    ],
    // Since 0.2.28 Strata fetches the picture reader with every GGUF build,
    // whatever the Images setting says, so Delete Models has to account for it.
    sidecars: ['mmproj-BF16.gguf'],
    prepared: [
      model === 'UD-Q4_K_XL' ? 'trunk40.gguf' : `trunk40-${model}.gguf`,
      'expert-profile-40x256.bin',
      'mtp-bf16',
      qwen4MtpRuntime,
      // An interrupted draft-layer swap can leave either directory behind.
      `${qwen4MtpRuntime}.new`,
      `${qwen4MtpRuntime}.old`,
    ],
  } satisfies NamedModelFiles,
})
const inkling = (file: string, bytes: number): NamedModelFiles => ({
  weights: [{ [file]: bytes }],
  sidecars: ['Inkling-2-Mini-Vision-v2.strata', 'dflash2.safetensors'],
})

// NemoChonk, Glimmer and DeepSeek use upstream's host-RAM floors, not their
// weight sizes.
// Ultra and Compact share the picture reader, the draft layer and the
// tokenizer folder. setup.py fetches the first two only when Images or drafting
// is on, and the tokenizer files into `tokenizer/` beside the packs.
const nemochonk = (model: 'Compact' | 'Ultra', bytes: number) => ({
  family: 'nemochonk' as const,
  model,
  ramGB: 16,
  namedFiles: {
    weights: [{ [`NemoChonk-Nano-95B-A7B-${model}.strata`]: bytes }],
    sidecars: [
      'NemoChonk-Nano-95B-A7B-Vision.strata',
      'NemoChonk-Nano-95B-A7B-DMTP5.strata',
      'tokenizer/tekken.json',
      'tokenizer/tokenizer.json',
      'tokenizer/chat_template.jinja',
      'tokenizer/generation_config.json',
    ],
    // Serve writes this directory from the downloaded tokenizer.
    prepared: ['tokenizer-serve'],
  } satisfies NamedModelFiles,
})

// The four GSQ-RCO builds share the picture reader and the DFlash-2 drafter.
// setup.py fetches the reader only with Images on, and the drafter only when
// its plan drafts on this card.
const glimmer = (quant: string, bytes: number) => {
  const model = `GSQ-RCO-${quant}`
  return {
    family: 'glimmer' as const,
    model,
    ramGB: 16,
    namedFiles: {
      weights: [{ [`Muse-Glimmer-1.5-30B-${model}.gguf`]: bytes }],
      sidecars: [
        'mmproj-Muse-Glimmer-1.5-30B-Q8_0.gguf',
        'dflash-Muse-Glimmer-1.5-30B-Q4_K.gguf',
      ],
    } satisfies NamedModelFiles,
  }
}

// serve loads this file whenever it lies beside the weights, even with Images off
// (dsv41_kind.py), so main.ts renames it away while they are off.
export const deepseekReader = 'mmproj-DeepSeek-V4.1-Flash-1214-Q8_0.gguf'
export const deepseekReaderOff = `${deepseekReader}.off`

// Five shards per build. The builds share the Engram table, which is as large as
// a build and so counts as weights here, the DSpark-3 drafter, and the picture
// reader, which setup.py fetches only with Images on.
const deepseek = (
  quant: string,
  shardBytes: readonly [number, number, number, number, number],
) => {
  const model = `GSQ-RCO-${quant}`
  return {
    family: 'deepseek41' as const,
    model,
    ramGB: 64,
    namedFiles: {
      weights: [
        ...shardBytes.map((bytes, i) => ({
          [`DeepSeek-V4.1-Flash-1214-${model}-0000${i + 1}-of-00005.gguf`]:
            bytes,
        })),
        { 'DeepSeek-V4.1-Flash-1214-Engram-IQ4_NL.gguf': 110_595_290_720 },
      ],
      sidecars: [
        'dspark-DeepSeek-V4.1-Flash-1214-MXFP4.gguf',
        deepseekReader,
        deepseekReaderOff,
      ],
    } satisfies NamedModelFiles,
  }
}

// Match setup.py, qwen4_family.py, inkling_family.py, nemochonk_family.py,
// glimmer_family.py and dsv41_family.py in the pinned image.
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
      weights: [
        // v3, or the v2 file of an install from before 0.2.30, which Strata keeps.
        { 'Qwen4-35B-A3B-Compact.strata': [15_262_613_504, 11_489_329_152] },
        qwen4Ple,
      ],
      sidecars: [qwen4MtpSidecar, 'Qwen4-35B-A3B-Vision.strata'],
      prepared: [
        // Since 0.2.32 setup converts the tier for the main engine.
        'main/compact',
        '.mtp-update',
        `${qwen4MtpSidecar}.retry.json`,
      ],
    },
  },
  'qwen4-ud-q4_k_xl': qwen4Gguf('UD-Q4_K_XL', 24_719_106_144),
  'qwen4-ud-q5_k_xl': qwen4Gguf('UD-Q5_K_XL', 27_838_636_640, qwen4Shard2Q5),
  'qwen4-ud-q6_k_xl': qwen4Gguf('UD-Q6_K_XL', 30_450_999_392, qwen4Shard2Q8),
  'qwen4-ud-q8_k_xl': qwen4Gguf('UD-Q8_K_XL', 40_530_169_952, qwen4Shard2Q8),
  'qwen4-ud-iq4_xs': qwen4Gguf('UD-IQ4_XS', 20_516_282_464),
  'qwen4-ud-iq3_xxs': qwen4Gguf('UD-IQ3_XXS', 17_214_963_808),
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
  'nemochonk-compact': nemochonk('Compact', 38_153_666_560),
  'nemochonk-ultra': nemochonk('Ultra', 50_699_124_736),
  'glimmer-iq2_xs': glimmer('IQ2_XS', 10_989_277_440),
  'glimmer-iq2_s': glimmer('IQ2_S', 11_805_729_024),
  'glimmer-iq3_xxs': glimmer('IQ3_XXS', 12_627_774_976),
  'glimmer-iq3_s': glimmer('IQ3_S', 13_442_362_880),
  'deepseek-iq1_s': deepseek(
    'IQ1_S',
    [5_779_749, 20_674_880_256, 19_119_145_088, 39_443_632_000, 24_596_993_728],
  ),
  'deepseek-iq1_m': deepseek(
    'IQ1_M',
    [5_779_749, 39_906_244_064, 39_052_700_384, 39_715_165_312, 2_359_809_152],
  ),
  'deepseek-iq2_xxs': deepseek(
    'IQ2_XXS',
    [5_779_751, 39_822_993_184, 39_185_697_280, 38_856_356_416, 20_934_862_400],
  ),
} as const satisfies Record<string, Preset>

export type PresetId = keyof typeof presets

export const isPresetId = (id: string): id is PresetId =>
  Object.hasOwn(presets, id)

// The Qwen4 sizes that are Strata's own `.strata` quantization — upstream's
// `qwen4_family.BUILDS`, not its `GGUF_BUILDS`. The package keeps them text-only
// whatever Images says: before 0.2.32 the CUDA engine read no pictures for them,
// and the reader it has since is not offered yet. Add a size here when a bump
// offers another tier.
export const qwen4StrataTiers: readonly PresetId[] = ['qwen4-compact']

// The image offers Qwen4 GGUF builds up to 1M, the length the model was trained
// at, so no context here needs rope scaling; a longer one only costs the K/V
// cache of the full-attention layers, which grows with it.
export const contexts = ['32768', '65536', '131072', '262144'] as const

// Set Model greys out a preset whose RAM figure is more than 1/minRamFraction
// times what this server has: it would only be read from disk, or fail to load.
// Inside that margin the preset stays offered, labelled instead.
export const minRamFraction = 0.7

// The image's layout in the main volume (/data): `strata launch --data-dir`
// holds the model files, STRATA_INSTALL_DIR the run settings.
export const dataDir = 'Strata-data'
export const installDir = 'install'
export const modelsDir = `${dataDir}/models`

// Strata's folder on a shared volume that holds the models.
export const volumeFolder = 'strata-models'

// The families whose setup.py tag prefix is not `<family>-`.
const tagPrefixes: Partial<Record<Preset['family'], string>> = {
  qwen: '',
  deepseek41: 'deepseek-v4.1-flash-',
}

// setup.py's tag names the run settings, prepared pack and per-preset directory.
export const modelTag = (preset: Preset) =>
  `${tagPrefixes[preset.family] ?? `${preset.family}-`}${preset.model}`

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
