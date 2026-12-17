import { promises as fs } from 'node:fs'
import type { Ctx } from '../../types.js'
import {
  isNotFound,
  PartialCommitError,
  toCcsetError,
  wrapFsError,
  type CcsetError,
} from '../../core/errors.js'
import { readMode } from '../../core/json-file.js'
import type { TargetRecord } from '../../operations/types.js'
import { loadAuthState } from './auth.js'
import { restoreModelProvider } from './global.js'
import { codexAuthPath } from './paths.js'

export interface ActivationFailure {
  name: string
  routing: { path: string; backupPath: string | null }
  previous: string
  adoptedPath: string | null
  error: unknown
}

function changedRecord(path: string, mode: string, backupPath: string | null = null): TargetRecord {
  return { path, mode, backupPath, changed: true }
}

async function pathRecord(path: string, backupPath: string | null = null): Promise<TargetRecord> {
  return changedRecord(path, await readMode(path), backupPath)
}

/**
 * Whether auth.json already holds the target profile's bytes after a failed
 * move. Atomic rename normally leaves the old credential in place; a
 * filesystem that can publish and still throw leaves the new bytes behind,
 * and reverting routing then would pair the old endpoint with the new key.
 */
async function credentialReplaced(ctx: Ctx, name: string): Promise<boolean> {
  try {
    return (await loadAuthState(ctx)).activeName === name
  } catch {
    return false
  }
}

async function removeAdopted(ctx: Ctx, path: string | null): Promise<CcsetError | undefined> {
  if (path === null) return undefined
  try {
    await fs.unlink(path)
    return undefined
  } catch (err) {
    return isNotFound(err) ? undefined : wrapFsError(err, path, 'rw')
  }
}

async function replacedFailure(
  ctx: Ctx,
  state: ActivationFailure,
  failure: CcsetError,
): Promise<PartialCommitError> {
  const records = [
    await pathRecord(state.routing.path, state.routing.backupPath),
    await pathRecord(codexAuthPath(ctx.home)),
  ]
  if (state.adoptedPath !== null) records.push(await pathRecord(state.adoptedPath))
  return new PartialCommitError(records, failure)
}

async function rollbackFailure(
  ctx: Ctx,
  state: ActivationFailure,
  failure: CcsetError,
): Promise<unknown> {
  let rollback: CcsetError | undefined
  try {
    await restoreModelProvider(ctx, state.previous)
  } catch (err) {
    rollback = toCcsetError(err)
  }
  if (rollback !== undefined) {
    const records = [await pathRecord(state.routing.path, state.routing.backupPath)]
    if (state.adoptedPath !== null) records.push(await pathRecord(state.adoptedPath))
    return new PartialCommitError(records, failure, rollback)
  }
  const cleanup = await removeAdopted(ctx, state.adoptedPath)
  if (cleanup === undefined) return state.error
  const records = state.adoptedPath === null ? [] : [await pathRecord(state.adoptedPath)]
  return new PartialCommitError(records, failure, cleanup)
}

/**
 * A failed TUI switch must leave the pairing it found: restore routing, remove
 * an adoption sidecar created by this attempt, and report every path that did
 * not come back. If the credential already moved, routing stays with it.
 */
export async function undoActivation(ctx: Ctx, state: ActivationFailure): Promise<unknown> {
  const failure = toCcsetError(state.error)
  if (await credentialReplaced(ctx, state.name)) return replacedFailure(ctx, state, failure)
  return rollbackFailure(ctx, state, failure)
}
