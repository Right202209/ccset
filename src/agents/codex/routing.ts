import type { Ctx } from '../../types.js'
import { configFile, readConfigFile } from '../../core/config-file.js'
import { isPlainObject } from '../../core/json-file.js'
import { getPath } from '../../core/merge.js'
import { applyPlan, commitOne, planTargets, type PlanInput } from '../../operations/commit.js'
import type { TargetRecord } from '../../operations/types.js'
import { adoptedRoutingPath, backupsDir } from './paths.js'

/**
 * The promise the adopt screen makes -- "keep it as a switchable profile" --
 * needs the routing the login was live under, because restoring the credential
 * without restoring `model_provider` would pair the old key with the new
 * endpoint. The record is ccset's own file: Codex never scans the directory,
 * and a profile without a record restores to Codex's default routing.
 */
export type AdoptedRouting = Record<string, string | null>

const ADOPTED_ROUTING_VERSION = 1

export async function loadAdoptedRouting(ctx: Ctx): Promise<AdoptedRouting> {
  const file = configFile(adoptedRoutingPath(ctx.home), 'json')
  const loaded = await readConfigFile(file)
  const routing = loaded.data['routing']
  if (!isPlainObject(routing)) return {}
  const known: AdoptedRouting = {}
  for (const [name, value] of Object.entries(routing)) {
    known[name] = typeof value === 'string' && value.length > 0 ? value : null
  }
  return known
}

export async function planAdoptedRouting(
  ctx: Ctx,
  name: string,
  routeTo: string | null,
): Promise<PlanInput> {
  const file = configFile(adoptedRoutingPath(ctx.home), 'json')
  return {
    file,
    base: await readConfigFile(file),
    writes: [
      { path: ['version'], value: ADOPTED_ROUTING_VERSION },
      { path: ['routing', name], value: routeTo },
    ],
    backupsDir: backupsDir(ctx.home),
  }
}

export async function saveAdoptedRouting(ctx: Ctx, name: string, routeTo: string | null): Promise<void> {
  await commitOne(await planAdoptedRouting(ctx, name, routeTo))
}

/**
 * Drops one profile's routing record when its credential is removed. Leaving
 * the record behind would pair a later profile saved under the same name with
 * this old route instead of its own provider table.
 */
export async function clearAdoptedRouting(ctx: Ctx, name: string): Promise<TargetRecord | null> {
  const file = configFile(adoptedRoutingPath(ctx.home), 'json')
  const base = await readConfigFile(file)
  if (getPath(base.data, ['routing', name]) === undefined) return null
  const outcome = await applyPlan(
    planTargets([
      {
        file,
        base,
        writes: [{ path: ['routing', name], value: undefined }],
        backupsDir: backupsDir(ctx.home),
      },
    ]),
    { dryRun: false, skipUnchanged: true },
  )
  return outcome.records[0] ?? null
}
