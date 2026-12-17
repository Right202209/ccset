import { CcsetError, EXIT_RUNTIME, ValidationError } from '../../core/errors.js'
import { readConfigFile } from '../../core/config-file.js'
import { isPlainObject } from '../../core/json-file.js'
import { getPath } from '../../core/merge.js'
import type { Ctx, JsonObject } from '../../types.js'
import { keyringInUseIn } from './auth.js'
import { CREDENTIAL_SOURCE_KEYS, RESERVED_PROVIDER_IDS } from './constants.js'
import { codexConfigFile } from './global.js'
import { providerKeyPath, providerPath } from './manifest.js'
import { codexHomeOverride } from './paths.js'
import { loadAdoptedRouting } from './routing.js'

export function refuseHomeMismatch(ctx: Ctx): void {
  const override = codexHomeOverride(ctx.home)
  if (override !== null) {
    throw new CcsetError('codex.error.homeOverrideUnsupported', EXIT_RUNTIME, { path: override })
  }
}

export function refuseKeyring(data: JsonObject): void {
  if (keyringInUseIn(data)) throw new CcsetError('codex.error.keyringUnsupported', EXIT_RUNTIME)
}

/**
 * Codex reads a provider credential from `env_key` or
 * `experimental_bearer_token` before it ever looks at auth.json. A block
 * carrying either makes ccset's saved credential dead letters, so saves and
 * activations both refuse the effective route instead of reporting success.
 */
export function credentialSourceKeys(data: JsonObject, id: string): string[] {
  return CREDENTIAL_SOURCE_KEYS.filter(
    (key) => getPath(data, providerKeyPath(id, key)) !== undefined,
  )
}

export function refuseOverridingCredentialSource(data: JsonObject, id: string): void {
  const present = credentialSourceKeys(data, id)
  if (present.length === 0) return
  throw new ValidationError('codex.error.credentialSourceConflict', {
    id,
    keys: present.join(', '),
  })
}

/** Resolve and validate the effective route, including credential-source refusal. */
export async function profileRoute(ctx: Ctx, name: string, data: JsonObject): Promise<string | undefined> {
  const routing = await loadAdoptedRouting(ctx)
  let route: string | undefined
  if (Object.hasOwn(routing, name)) route = routing[name] ?? undefined
  else if (isPlainObject(getPath(data, providerPath(name)))) route = name
  validateRoute(data, route)
  if (route !== undefined) refuseOverridingCredentialSource(data, route)
  return route
}

/** Activation's shared preconditions: read config, refuse keyring, resolve route. */
export async function activationRoute(ctx: Ctx, name: string): Promise<string | undefined> {
  const data = (await readConfigFile(codexConfigFile(ctx.home))).data
  refuseKeyring(data)
  return profileRoute(ctx, name, data)
}

export function validateRoute(data: JsonObject, route: string | undefined): void {
  if (route === undefined || RESERVED_PROVIDER_IDS.includes(route)) return
  if (!isPlainObject(getPath(data, providerPath(route)))) {
    throw new ValidationError('codex.error.missingRoute', { id: route })
  }
}
