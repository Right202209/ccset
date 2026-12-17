import { backupFile } from '../core/backup.js'
import {
  emptyConfig,
  readDiskSnapshot,
  readConfigFile,
  renderConfigFile,
  type DiskSnapshot,
  type LoadedConfig,
} from '../core/config-file.js'
import { FILE_MODE } from '../core/constants.js'
import { CcsetError, ConfigParseError, EXIT_RUNTIME, PartialCommitError, toCcsetError } from '../core/errors.js'
import { readMode, writeTextAtomic } from '../core/json-file.js'
import type { ManagedWrite } from '../core/merge.js'
import type { ConfigFile, WriteReport } from '../types.js'
import type { TargetRecord } from './types.js'

/**
 * The plan/apply core every save shares, TUI form and Non-interactive command
 * alike. `planTargets` renders the exact bytes a write list would put on disk
 * and detects a no-op; `applyPlan` commits them in order, each after its own
 * backup, atomically at 0600. There is no cross-file transaction: a failure
 * after the first commit is reported as partial, naming what already landed.
 */

export interface PlanInput {
  file: ConfigFile
  /** The base read from disk, or an empty base for a confirmed replacement. */
  base: LoadedConfig
  writes: ManagedWrite[]
  backupsDir: string
}

export interface WriteTarget {
  file: ConfigFile
  backupsDir: string
  /** The exact bytes the operation intends on disk. */
  rendered: string
  /** The bytes the plan was built from; commit refuses if the disk moved on. */
  expected: DiskSnapshot
  exists: boolean
  /** False: the plan changes nothing, so a command must not write or back up. */
  changed: boolean
}

export interface ApplyOptions {
  /** Reads and planning without backups or writes; records report intent. */
  dryRun: boolean
  /**
   * Commands skip a target whose bytes would not change. The TUI save keeps
   * its write-every-time behavior -- its fixture pins the backup that makes.
   */
  skipUnchanged: boolean
}

export interface ApplyOutcome {
  changed: boolean
  records: TargetRecord[]
}

const EMPTY_JSON_DOCUMENT = '{}\n'
/** What writeTextAtomic leaves on a POSIX disk; chmod is best-effort on win32. */
export const MODE_AFTER_WRITE = `0${FILE_MODE.toString(8)}`

function isEmptyDocument(codec: ConfigFile['codec'], rendered: string): boolean {
  return codec === 'toml' ? rendered.length === 0 : rendered === EMPTY_JSON_DOCUMENT
}

/**
 * A target that does not exist on disk and would receive an empty document is
 * left absent: configuring nothing is not a reason to create an empty file.
 * A malformed target authorized for replacement exists on disk, so even an
 * empty rendered document must replace its bytes and back them up.
 */
function isNoOp(expected: DiskSnapshot, codec: ConfigFile['codec'], rendered: string): boolean {
  if (!expected.exists) return isEmptyDocument(codec, rendered)
  return rendered === expected.raw
}

/**
 * Reads a patch target, honoring the confirmed replacement policy. A file
 * that exists but does not parse is refused -- ccset never silently discards
 * data it could not parse -- unless the caller passed --replace-invalid for a
 * target it can reconstruct, in which case the merge starts from an empty
 * base and the unreadable original survives in the backup.
 */
export async function readPatchBase(file: ConfigFile, allowReplace: boolean): Promise<LoadedConfig> {
  try {
    return await readConfigFile(file)
  } catch (err) {
    if (allowReplace && err instanceof ConfigParseError) {
      return emptyConfig(file.path, await readDiskSnapshot(file.path))
    }
    throw err
  }
}

export function planTargets(inputs: PlanInput[]): WriteTarget[] {
  return inputs.map((input) => {
    const rendered = renderConfigFile(input.file, input.base, input.writes)
    const expected = input.base.expectedOnDisk ?? { exists: input.base.exists, raw: input.base.raw }
    return {
      file: input.file,
      backupsDir: input.backupsDir,
      rendered,
      expected,
      exists: expected.exists,
      changed: !isNoOp(expected, input.file.codec, rendered),
    }
  })
}

/** Optimistic conflict policy: refuse a target whose bytes moved after the read. */
async function assertUnchanged(target: WriteTarget): Promise<void> {
  const current = await readDiskSnapshot(target.file.path)
  if (current.exists === target.expected.exists && current.raw === target.expected.raw) return
  throw new CcsetError('error.concurrentModification', EXIT_RUNTIME, { path: target.file.path })
}

async function recordWithoutWrite(target: WriteTarget, effective: boolean): Promise<TargetRecord> {
  return {
    path: target.file.path,
    mode: effective ? MODE_AFTER_WRITE : await readMode(target.file.path),
    backupPath: null,
    changed: effective,
  }
}

/** Nothing had landed yet, so the failure is simply the failure. */
function commitFailure(committed: TargetRecord[], err: unknown): CcsetError {
  const cause = toCcsetError(err)
  return committed.length === 0 ? cause : new PartialCommitError(committed, cause)
}

async function assertPreflight(targets: WriteTarget[], options: ApplyOptions): Promise<void> {
  if (options.dryRun) return
  for (const target of targets) {
    if (target.changed || !options.skipUnchanged) await assertUnchanged(target)
  }
}

async function writeTarget(target: WriteTarget, records: TargetRecord[]): Promise<void> {
  try {
    await assertUnchanged(target)
    const backupPath = await backupFile(target.backupsDir, target.file.path)
    await assertUnchanged(target)
    await writeTextAtomic(target.file.path, target.rendered)
    records.push({
      path: target.file.path,
      mode: await readMode(target.file.path),
      backupPath,
      changed: true,
    })
  } catch (err) {
    throw commitFailure(records, err)
  }
}

export async function applyPlan(targets: WriteTarget[], options: ApplyOptions): Promise<ApplyOutcome> {
  const records: TargetRecord[] = []
  await assertPreflight(targets, options)
  for (const target of targets) {
    const effective = target.changed || !options.skipUnchanged
    if (options.dryRun || !effective) {
      records.push(await recordWithoutWrite(target, effective))
      continue
    }
    await writeTarget(target, records)
  }
  return { changed: records.some((record) => record.changed), records }
}

/**
 * The one-target commit the TUI save paths go through: plan, apply, and shape
 * the record as the report a success Screen renders. The command layer uses
 * planTargets/applyPlan directly so every target's record survives.
 */
export async function commitOne(
  input: PlanInput,
  options: ApplyOptions = { dryRun: false, skipUnchanged: false },
): Promise<Pick<WriteReport, 'path' | 'mode' | 'backupPath'>> {
  const record = (await applyPlan(planTargets([input]), options)).records[0]
  if (record === undefined) {
    throw new CcsetError('error.unexpected', EXIT_RUNTIME, { detail: 'no target was planned' })
  }
  return { path: record.path, mode: record.mode, backupPath: record.backupPath }
}
