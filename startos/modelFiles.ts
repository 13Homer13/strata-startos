import { lstat, readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { sdk } from './sdk'
import {
  configFile,
  dataDir,
  installDir,
  modelDir,
  modelShards,
  modelTag,
  Preset,
  PresetId,
  presets,
} from './utils'

// What Strata keeps per model in the main volume. The vision encoder
// (models/mmproj-*.gguf), the MTP draft layer (mtp/) and the DFlash2 drafter
// (dflash2/) are shared by every model and stay. Qwen4 and Inkling share one
// folder per family: only the preset's own files go, with their .done and
// .part marks.
const modelPaths = (preset: Preset) => {
  const config = `${installDir}/${configFile(preset)}`
  const base = config.slice(0, -'.json'.length)
  const models = preset.files
    ? (preset.own ?? []).flatMap((name) => {
        const file = `${dataDir}/models/${modelDir(preset)}/${name}`
        return [file, `${file}.done`, `${file}.part`]
      })
    : [`${dataDir}/models/${modelTag(preset)}`]
  return [
    ...models,
    `${dataDir}/packs/${modelTag(preset).toLowerCase()}`,
    config,
    `${config}.bak`,
    `${base}.log`,
    `${base}.shared-settings.json`,
    `${installDir}/run-${modelTag(preset).toLowerCase()}.sh`,
  ]
}

async function readdirSafe(path: string): Promise<string[]> {
  try {
    return await readdir(path)
  } catch (e: any) {
    if (e.code === 'ENOENT') return []
    throw e
  }
}

// The bytes on disk, not the length: a download over several connections
// writes pieces all through a sparse .part file, so its length jumps to the
// whole size at once. A setup run renames <shard>.part to <shard> under our feet.
async function sizeOf(path: string): Promise<number> {
  try {
    const info = await stat(path)
    return Math.min(info.size, info.blocks * 512)
  } catch (e: any) {
    if (e.code === 'ENOENT') return 0
    throw e
  }
}

// How far setup.py's download of a model's shards is: the bytes of finished
// shards and .part files, and whether every shard has its .done mark.
export async function downloadProgress(
  preset: Preset,
): Promise<{ bytes: number; done: boolean }> {
  const dir = sdk.volumes.main.subpath(`${dataDir}/models/${modelDir(preset)}`)
  if (preset.files) {
    // Named files with pinned sizes: whole when the size matches and no .part
    // is left beside it.
    let bytes = 0
    const whole = new Set<string>()
    for (const [name, pinned] of Object.entries(preset.files)) {
      const size = await sizeOf(join(dir, name))
      const part = await sizeOf(join(dir, `${name}.part`))
      bytes += size + part
      if (size === pinned && part === 0) whole.add(name)
    }
    const needOne = preset.oneOf ? preset.oneOf.some((n) => whole.has(n)) : true
    return {
      bytes,
      done: needOne && (preset.required ?? []).every((n) => whole.has(n)),
    }
  }
  const names = await readdirSafe(dir)
  let bytes = 0
  for (const name of names) {
    if (name.endsWith('.gguf') || name.endsWith('.gguf.part')) {
      bytes += await sizeOf(join(dir, name))
    }
  }
  const finished = names.filter(
    (n) => n.endsWith('.gguf') && names.includes(`${n}.done`),
  )
  return { bytes, done: finished.length >= modelShards }
}

// Files with more than one link (shard 2, which setup.py hard-links between
// the Qwen sizes and the Coder) free nothing until every link is gone.
async function diskUsage(
  path: string,
): Promise<{ bytes: number; sharedBytes: number }> {
  let info
  try {
    info = await lstat(path)
  } catch (e: any) {
    if (e.code === 'ENOENT') return { bytes: 0, sharedBytes: 0 }
    throw e
  }
  if (!info.isDirectory()) {
    return {
      bytes: info.size,
      sharedBytes: info.isFile() && info.nlink > 1 ? info.size : 0,
    }
  }
  const total = { bytes: 0, sharedBytes: 0 }
  for (const child of await readdirSafe(path)) {
    const u = await diskUsage(join(path, child))
    total.bytes += u.bytes
    total.sharedBytes += u.sharedBytes
  }
  return total
}

export type DownloadedModel = {
  id: PresetId
  bytes: number
  sharedBytes: number
}

// Every preset with anything of its own on disk, finished or not.
export async function downloadedModels(): Promise<DownloadedModel[]> {
  const found: DownloadedModel[] = []
  for (const id of Object.keys(presets) as PresetId[]) {
    const total = { bytes: 0, sharedBytes: 0 }
    let exists = false
    for (const path of modelPaths(presets[id])) {
      const full = sdk.volumes.main.subpath(path)
      exists ||= await lstat(full).then(
        () => true,
        () => false,
      )
      const u = await diskUsage(full)
      total.bytes += u.bytes
      total.sharedBytes += u.sharedBytes
    }
    if (exists) found.push({ id, ...total })
  }
  return found
}

export async function deleteModel(id: PresetId): Promise<void> {
  for (const path of modelPaths(presets[id])) {
    await rm(sdk.volumes.main.subpath(path), { recursive: true, force: true })
  }
}

export const formatGB = (bytes: number) => (bytes / 1e9).toFixed(1)
