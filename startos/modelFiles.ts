import { T } from '@start9labs/start-sdk'
import { execFile } from 'node:child_process'
import type { Stats } from 'node:fs'
import { lstat, readdir, readFile, rename, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  configFile,
  dataDir,
  deepseekReader,
  deepseekReaderOff,
  installDir,
  modelsDir,
  modelShards,
  modelTag,
  Preset,
  PresetId,
  presets,
  volumeFolder,
  WeightGroup,
} from './utils'

/** The models directory when the models are on this server. */
export const serverModels = sdk.volumes.main.subpath(modelsDir)

/** A models directory that holds nothing, for when the real one is offline. */
export const noModels = '/nonexistent'

// Only the model files follow Model Storage. Packs, run settings and the
// engine's saved conversations stay on main.
const resolvePath = (path: string, models: string) =>
  path.startsWith(`${modelsDir}/`)
    ? join(models, path.slice(modelsDir.length + 1))
    : sdk.volumes.main.subpath(path)

/** The shared volume that holds the models cannot be used; the message says why. */
export class ModelStorageError extends Error {}

const offline = (volume: string) =>
  new ModelStorageError(
    i18n(
      'The shared volume ${volume}, which holds the models, is not available. Reconnect it, then restart Strata if it does not start by itself.',
      { volume },
    ),
  )

/** The grant for the chosen volume, or a ModelStorageError. */
export function requireModelVolume(
  grants: readonly T.GrantedSharedVolume[],
  id: string,
) {
  const grant = grants.find((g) => g.id === id)
  if (!grant) {
    throw new ModelStorageError(
      i18n(
        'Strata no longer has access to the shared volume that holds its models. Give it access under Shared Volumes in StartOS, or run "Model Storage" to choose another place.',
      ),
    )
  }
  if (grant.readonly) {
    throw new ModelStorageError(
      i18n(
        'Strata has read-only access to ${volume}, which holds its models. Change the access to read/write in StartOS, or run "Model Storage" to choose another place.',
        { volume: grant.name },
      ),
    )
  }
  if (grant.availability === 'unavailable') throw offline(grant.name)
  return grant
}

const exec = promisify(execFile)

/** Prevents shared model paths from following symlinks into private storage. */
export async function protectModelMount(
  mountpoint: string,
  signal?: AbortSignal,
) {
  await exec(
    'mount',
    [
      '--internal-only',
      '-o',
      'remount,bind,nosymfollow=recursive',
      '--target',
      mountpoint,
    ],
    { signal },
  )
  const { stdout } = await exec(
    'findmnt',
    [
      '--uniq',
      '--submounts',
      '--noheadings',
      '--raw',
      '--output',
      'VFS-OPTIONS',
      '--mountpoint',
      mountpoint,
    ],
    { signal, encoding: 'utf8' },
  )
  if (
    stdout
      .trim()
      .split('\n')
      .some((line) => !line.split(',').includes('nosymfollow'))
  ) {
    throw new Error(`Cannot prevent symlink traversal at ${mountpoint}`)
  }
}

/** Run fn on the models directory, mounting the chosen shared volume for it. */
export async function withModels<R>(
  effects: T.Effects,
  volumeId: string | null | undefined,
  fn: (models: string) => Promise<R>,
): Promise<R> {
  if (!volumeId) return fn(serverModels)
  const grant = requireModelVolume(
    await sdk.getSharedVolumes(effects).once(),
    volumeId,
  )
  return sdk.SubContainer.withTemp(
    effects,
    { imageId: 'nginx' },
    null,
    'model-storage',
    async (sub) => {
      const mountpoint = '/mnt/models'
      const outcome = await sub.tryMountSharedVolume({
        id: grant.id,
        mountpoint,
        subpath: null,
        readonly: false,
      })
      if (outcome.kind === 'unavailable') throw offline(grant.name)
      await protectModelMount(sub.subpath(mountpoint))
      return fn(sub.subpath(`${mountpoint}/${volumeFolder}`))
    },
  )
}

const modelDirectory = (preset: Preset) =>
  `${modelsDir}/${preset.namedFiles ? preset.family : modelTag(preset)}`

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

async function weightGroupProgress(dir: string, group: WeightGroup) {
  const files = await Promise.all(
    Object.entries(group).map(async ([name, pinned]) => {
      const sizes = typeof pinned === 'number' ? [pinned] : pinned
      const path = join(dir, name)
      const info = await statIfPresent(path, stat)
      const part = await statIfPresent(`${path}.part`, stat)
      const done =
        info !== undefined && sizes.includes(info.size) && part === undefined
      const totalBytes = done ? info.size : sizes[0]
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
  models: string,
): Promise<DownloadProgress> {
  const dir = resolvePath(modelDirectory(preset), models)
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

/**
 * Whether every weight file is there and whole, whatever its pinned size: run
 * settings outlive a change of Model Storage, the files they name do not.
 */
export async function hasWeights(preset: Preset, models: string) {
  const names = await readdirSafe(resolvePath(modelDirectory(preset), models))
  const whole = names.filter((n) => !names.includes(`${n}.part`))
  return preset.namedFiles
    ? preset.namedFiles.weights.every((group) =>
        Object.keys(group).some((n) => whole.includes(n)),
      )
    : whole.filter((n) => n.endsWith('.gguf')).length >= modelShards
}

/** Hide DeepSeek's downloaded picture reader from Strata, or give it back. */
export async function showDeepseekReader(models: string, show: boolean) {
  const dir = resolvePath(modelDirectory(presets['deepseek-iq1_s']), models)
  const [from, to] = show
    ? [deepseekReaderOff, deepseekReader]
    : [deepseekReader, deepseekReaderOff]
  try {
    await rename(join(dir, from), join(dir, to))
  } catch (e: any) {
    if (e.code !== 'ENOENT') throw e
  }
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
export const serverCopy = 'server-copy'
export type DeletionTarget =
  | PresetId
  | typeof unusedSharedFiles
  | typeof serverCopy

type ModelFileEntry = {
  id: DeletionTarget
  bytes: number
  sharedBytes: number
}

// Shared files alone do not make another build appear on disk.
async function presentModels(models: string): Promise<PresetId[]> {
  const present: PresetId[] = []
  for (const id of ids) {
    for (const path of pathsFor(id)) {
      if (possibleOwners.get(path) !== 1) continue
      if (await statIfPresent(resolvePath(path, models))) {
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
  models: string,
) {
  const total = { bytes: 0, sharedBytes: 0 }
  for (const path of paths) {
    const usage = await diskUsage(resolvePath(path, models))
    total.bytes += usage.bytes
    total.sharedBytes +=
      (owners.get(path) ?? 0) > 1 ? usage.bytes : usage.sharedBytes
  }
  return total
}

/** Shared files stay reclaimable after the last configured user switches away. */
export async function modelFileInventory(
  configured: PresetId | null | undefined,
  models: string,
) {
  const present = await presentModels(models)
  const ownedBy = new Set(present)
  if (configured) ownedBy.add(configured)
  const owners = countModelsByPath([...ownedBy])
  const entries: ModelFileEntry[] = await Promise.all(
    present.map(async (id) => ({
      id,
      ...(await modelFileUsage(pathsFor(id), owners, models)),
    })),
  )
  const unused = await modelFileUsage(unusedSharedPaths(owners), owners, models)
  if (unused.bytes > 0) entries.push({ id: unusedSharedFiles, ...unused })
  if (models !== serverModels) {
    const bytes = await bytesOnce(serverModels)
    if (bytes > 0) entries.push({ id: serverCopy, bytes, sharedBytes: 0 })
  }
  return { entries, ownedBy }
}

// What deleting a whole tree frees: a hard-linked file counts once.
async function bytesOnce(path: string, seen = new Set<number>()) {
  const info = await statIfPresent(path)
  if (!info || seen.has(info.ino)) return 0
  seen.add(info.ino)
  if (!info.isDirectory()) return allocatedBytes(info)
  let bytes = 0
  for (const child of await readdirSafe(path)) {
    bytes += await bytesOnce(join(path, child), seen)
  }
  return bytes
}

async function removeServerCopy() {
  // Never follow a mount into the shared volume.
  const mounts = (await readFile('/proc/self/mountinfo', 'utf8'))
    .split('\n')
    .map((line) => line.split(' ')[4])
  if (
    mounts.some((m) => m === serverModels || m?.startsWith(`${serverModels}/`))
  )
    throw new Error(`${serverModels} is a mount point`)
  for (const child of await readdirSafe(serverModels)) {
    await rm(join(serverModels, child), { recursive: true, force: true })
  }
}

/** Keep shared files used by the configured or a surviving on-disk preset. */
export async function deleteModelFiles(
  chosen: readonly DeletionTarget[],
  retained: readonly PresetId[],
  models: string,
): Promise<void> {
  const removePath = (path: string) =>
    rm(resolvePath(path, models), { recursive: true, force: true })
  if (chosen.includes(serverCopy) && models !== serverModels) {
    await removeServerCopy()
  }
  const keep = countModelsByPath(retained)
  const paths = new Set(
    chosen.flatMap((id) =>
      id === serverCopy
        ? []
        : id === unusedSharedFiles
          ? unusedSharedPaths(keep)
          : pathsFor(id),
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
