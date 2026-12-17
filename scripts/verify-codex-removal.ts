import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { openActivate } from '../src/agents/codex/activate.js'
import { removeAuthProfile } from '../src/agents/codex/auth.js'
import { currentModelProvider, saveModelProvider } from '../src/agents/codex/global.js'
import { adoptedRoutingPath, authProfilePath, codexAuthPath } from '../src/agents/codex/paths.js'
import { removeProvider, saveProvider } from '../src/agents/codex/providers.js'
import { loadAdoptedRouting, saveAdoptedRouting } from '../src/agents/codex/routing.js'
import type { Ctx, FormValues, JsonObject } from '../src/types.js'
import { t } from '../src/i18n/index.js'
import '../src/registry.js'

const LIVE = '{"auth_mode":"chatgpt","tokens":{"id_token":"REMOVAL-LIVE"}}\n'

function providerValuesOf(id: string, apiKey: string): FormValues {
  return { id, displayName: id, baseUrl: `https://${id}.example/v1`, apiKey }
}

async function freshHome(base: string, label: string): Promise<Ctx> {
  const home = path.join(base, label)
  await fs.mkdir(home, { recursive: true })
  return { home }
}

async function exists(filePath: string): Promise<boolean> {
  return fs.access(filePath).then(() => true, () => false)
}

async function verifyAuthRemovalClearsOnlyItsRoute(base: string): Promise<void> {
  const ctx = await freshHome(base, 'auth-route')
  await saveAdoptedRouting(ctx, 'acme', 'legacy')
  await saveAdoptedRouting(ctx, 'keep', 'other')
  await fs.mkdir(path.dirname(authProfilePath(ctx.home, 'acme')), { recursive: true })
  await fs.writeFile(authProfilePath(ctx.home, 'acme'), LIVE, { mode: 0o600 })

  assert.equal(await removeAuthProfile(ctx, 'acme'), true)
  assert.equal(await exists(authProfilePath(ctx.home, 'acme')), false, 'the credential survived')
  assert.deepEqual(await loadAdoptedRouting(ctx), { keep: 'other' }, 'the wrong adopted routes remain')
  const document = JSON.parse(await fs.readFile(adoptedRoutingPath(ctx.home), 'utf8')) as JsonObject
  assert.equal(document['version'], 1, 'clearing one route dropped the metadata version')
}

async function verifyAbsentCredentialClearsStaleRoute(base: string): Promise<void> {
  const ctx = await freshHome(base, 'ghost-route')
  await saveAdoptedRouting(ctx, 'ghost', 'legacy')
  assert.equal(await exists(authProfilePath(ctx.home, 'ghost')), false)

  assert.equal(await removeAuthProfile(ctx, 'ghost'), false, 'an absent credential claimed a removal')
  assert.deepEqual(await loadAdoptedRouting(ctx), {}, 'a stale adopted route survived an absent credential')
}

async function verifyProviderRemovalClearsRoute(base: string): Promise<void> {
  const ctx = await freshHome(base, 'provider-route')
  await saveProvider(ctx, providerValuesOf('acme', 'ACME-KEY'))
  await saveProvider(ctx, providerValuesOf('other', 'OTHER-KEY'))
  await saveModelProvider(ctx, 'other')
  await saveAdoptedRouting(ctx, 'acme', 'legacy')
  await saveAdoptedRouting(ctx, 'keep', 'legacy')

  const report = await removeProvider(ctx, 'acme')
  assert.equal(report.changed, true)
  assert.ok(
    report.targets.some((target) => target.path === adoptedRoutingPath(ctx.home) && target.changed),
    'the removed route was not reported',
  )
  assert.equal(await exists(authProfilePath(ctx.home, 'acme')), false, 'the credential survived')
  assert.deepEqual(await loadAdoptedRouting(ctx), { keep: 'legacy' }, 'the wrong routes remain after Provider removal')
}

async function verifyReusedNameRoutesToNewTable(base: string): Promise<void> {
  const ctx = await freshHome(base, 'name-reuse')
  await saveProvider(ctx, providerValuesOf('router', 'ROUTER-KEY'))
  await saveProvider(ctx, providerValuesOf('legacy', 'LEGACY-KEY'))
  await saveModelProvider(ctx, 'legacy')
  await fs.writeFile(codexAuthPath(ctx.home), LIVE, { mode: 0o600 })

  const form = await openActivate(ctx, 'router')
  assert.equal(form.kind, 'form', 'the unknown live credential was not offered for adoption')
  const adopted = await form.submit({ adoptName: 'reused' })
  assert.equal(adopted.kind, 'message', 'adoption did not complete')
  assert.equal((await loadAdoptedRouting(ctx))['reused'], 'legacy', 'adoption lost its routing record')

  await removeProvider(ctx, 'reused')
  assert.equal((await loadAdoptedRouting(ctx))['reused'], undefined, 'removal left the adopted route behind')
  await saveProvider(ctx, providerValuesOf('reused', 'REUSED-KEY'))

  const screen = await openActivate(ctx, 'reused')
  assert.equal(screen.kind, 'confirm')
  assert.ok(
    screen.lines.includes(t('codex.confirm.switchRouting', { id: 'reused' })),
    'the recreated profile still pointed at its old adopted route',
  )
  await screen.confirm()
  assert.equal(await currentModelProvider(ctx), 'reused', 'activation did not route to the new Provider table')
}

export async function verifyCodexRemovalLifecycle(base: string): Promise<void> {
  await verifyAuthRemovalClearsOnlyItsRoute(base)
  await verifyAbsentCredentialClearsStaleRoute(base)
  await verifyProviderRemovalClearsRoute(base)
  await verifyReusedNameRoutesToNewTable(base)
}
