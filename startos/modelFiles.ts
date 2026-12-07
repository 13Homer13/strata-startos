import type { Stats } from 'node:fs'
import { lstat, readdir, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { sdk } from './sdk'
import {
  configFile,
  dataDir,
  installDir,
  modelShards,
  modelTag,
  Preset,
  PresetId,
  presets,
} from './utils'

const modelDirectory = (preset: Preset) =>
  `${dataDir}/models/${preset.namedFiles ? preset.family : modelTag(preset)}`

const downloadSuffixes = [
  '',
  '.done',
  '.part',
  '.part.chunks',
  '.part.src',
  '.bad',
]

// Family folders are never deleted wholesale. Untracked files stay in place.
const modelPaths = (preset: Preset) => {
  const config = `${installDir}/${configFile(preset)}`
  const base = config.slice(0, -'.json'.length)
  const dir = modelDirectory(preset)
  const files = preset.namedFiles
  const downloads = files
    ? [
        ...files.weights.flatMap((group) => Object.keys(group)),
        ...(files.sidecars ?? []),
      ].flatMap((name) =>
        downloadSuffixes.map((suffix) => `${dir}/${name}${suffix}`),
      )
    : [dir]
  const tag = modelTag(preset).toLowerCase()
  return [
    ...downloads,
    ...(files?.prepared ?? []).map((name) => `${dir}/${name}`),
    `${dataDir}/packs/${tag}`,
    config,
    `${config}.bak`,
    `${base}.log`,
    `${base}.shared-settings.json`,
    `${installDir}/run-${tag}.sh`,
  ]
}

const pathsFor = (id: PresetId) => modelPaths(presets[id])
const ids = Object.keys(presets) as PresetId[]

function countModelsByPath(ids: readonly PresetId[]) {
  const counts = new Map<string, number>()
  for (const path of ids.flatMap(pathsFor)) {
    counts.set(path, (counts.get(path) ?? 0) + 1)
  }
  return counts
}

const possibleOwners = countModelsByPath(ids)

function unusedSharedPaths(owners: ReadonlyMap<string, number>): string[] {
  const unused: string[] = []
  for (const [path, count] of possibleOwners) {
    if (count > 1 && !owners.has(path)) unused.push(path)
  }
  return unused
}

async function readdirSafe(path: string): Promise<string[]> {
  try {
    return await readdir(path)
  } catch (e: any) {
    if (e.code === 'ENOENT') return []
    throw e
  }
}

async function statIfPresent(path: string, read = lstat) {
  try {
    return await read(path)
  } catch (e: any) {
    if (e.code === 'ENOENT') return undefined
    throw e
  }
}

// A sparse .part file reaches its final length before its download finishes.
const allocatedBytes = (info: Stats | undefined) =>
  info ? Math.min(info.size, info.blocks * 512) : 0

type DownloadProgress = { bytes: number; totalBytes: number; done: boolean }

async function shardProgress(
  dir: string,
  totalBytes: number,
): Promise<DownloadProgress> {
  const names = await readdirSafe(dir)
  let bytes = 0
  for (const name of names) {
    if (name.endsWith('.gguf') || name.endsWith('.gguf.part')) {
      bytes += allocatedBytes(await statIfPresent(join(dir, name), stat))
    }
  }
  const finished = names.filter(
    (n) => n.endsWith('.gguf') && names.includes(`${n}.done`),
  )
  return { bytes, totalBytes, done: finished.length >= modelShards }
}

async function weightGroupProgress(
  dir: string,
  group: Readonly<Record<string, number>>,
) {
  const files = await Promise.all(
    Object.entries(group).map(async ([name, totalBytes]) => {
      const path = join(dir, name)
      const info = await statIfPresent(path, stat)
      const part = await statIfPresent(`${path}.part`, stat)
      const done = info?.size === totalBytes && part === undefined
      return {
        bytes: done
          ? totalBytes
          : Math.min(totalBytes, allocatedBytes(part ?? info)),
        totalBytes,
        done,
        partial: part !== undefined,
      }
    }),
  )
  // An observed PLE download takes precedence over a previously cached table.
  return (
    files.find((file) => file.partial) ??
    files.find((file) => file.done) ??
    files[0]
  )
}

/** Model weights on disk, excluding auxiliary downloads and prepared files. */
export async function downloadProgress(
  preset: Preset,
): Promise<DownloadProgress> {
  const dir = sdk.volumes.main.subpath(modelDirectory(preset))
  if (!preset.namedFiles) return shardProgress(dir, preset.downloadGB * 1e9)
  const total = { bytes: 0, totalBytes: 0, done: true }
  for (const group of preset.namedFiles.weights) {
    const file = await weightGroupProgress(dir, group)
    total.bytes += file.bytes
    total.totalBytes += file.totalBytes
    total.done &&= file.done
  }
  return total
}

// Files with more than one link (shard 2, which setup.py hard-links between
// the Qwen sizes and the Coder) free nothing until every link is gone.
async function diskUsage(
  path: string,
): Promise<{ bytes: number; sharedBytes: number }> {
  const info = await statIfPresent(path)
  if (!info) return { bytes: 0, sharedBytes: 0 }
  if (!info.isDirectory()) {
    const bytes = allocatedBytes(info)
    return { bytes, sharedBytes: info.isFile() && info.nlink > 1 ? bytes : 0 }
  }
  const total = { bytes: 0, sharedBytes: 0 }
  for (const child of await readdirSafe(path)) {
    const u = await diskUsage(join(path, child))
    total.bytes += u.bytes
    total.sharedBytes += u.sharedBytes
  }
  return total
}

export const unusedSharedFiles = 'unused-shared-files'
export type DeletionTarget = PresetId | typeof unusedSharedFiles

type ModelFileEntry = {
  id: DeletionTarget
  bytes: number
  sharedBytes: number
}

// Shared files alone do not make another build appear on disk.
async function presentModels(): Promise<PresetId[]> {
  const present: PresetId[] = []
  for (const id of ids) {
    for (const path of pathsFor(id)) {
      if (possibleOwners.get(path) !== 1) continue
      if (await statIfPresent(sdk.volumes.main.subpath(path))) {
        present.push(id)
        break
      }
    }
  }
  return present
}

async function modelFileUsage(
  paths: readonly string[],
  owners: ReadonlyMap<string, number>,
) {
  const total = { bytes: 0, sharedBytes: 0 }
  for (const path of paths) {
    const usage = await diskUsage(sdk.volumes.main.subpath(path))
    total.bytes += usage.bytes
    total.sharedBytes +=
      (owners.get(path) ?? 0) > 1 ? usage.bytes : usage.sharedBytes
  }
  return total
}

/** Shared files stay reclaimable after the last configured user switches away. */
export async function modelFileInventory(
  configured: PresetId | null | undefined,
) {
  const present = await presentModels()
  const ownedBy = new Set(present)
  if (configured) ownedBy.add(configured)
  const owners = countModelsByPath([...ownedBy])
  const entries: ModelFileEntry[] = await Promise.all(
    present.map(async (id) => ({
      id,
      ...(await modelFileUsage(pathsFor(id), owners)),
    })),
  )
  const unused = await modelFileUsage(unusedSharedPaths(owners), owners)
  if (unused.bytes > 0) entries.push({ id: unusedSharedFiles, ...unused })
  return { entries, ownedBy }
}

const removePath = (path: string) =>
  rm(sdk.volumes.main.subpath(path), { recursive: true, force: true })

/** Keep shared files used by the configured or a surviving on-disk preset. */
export async function deleteModelFiles(
  chosen: readonly DeletionTarget[],
  retained: readonly PresetId[],
): Promise<void> {
  const keep = countModelsByPath(retained)
  const paths = new Set(
    chosen.flatMap((id) =>
      id === unusedSharedFiles ? unusedSharedPaths(keep) : pathsFor(id),
    ),
  )
  for (const path of paths) {
    if (possibleOwners.get(path) === 1) await removePath(path)
  }
  for (const path of paths) {
    if (possibleOwners.get(path) !== 1 && !keep.has(path))
      await removePath(path)
  }
}

export const formatGB = (bytes: number) => (bytes / 1e9).toFixed(1)
