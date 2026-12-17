import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import { openActivate, openRestore } from '../src/agents/codex/activate.js'
import { currentModelProvider } from '../src/agents/codex/global.js'
import {
  adoptedRoutingPath,
  authProfilePath,
  backupsDir,
  codexAuthPath,
  codexConfigPath,
} from '../src/agents/codex/paths.js'
import { saveAdoptedRouting } from '../src/agents/codex/routing.js'
import '../src/registry.js'
import { t } from '../src/i18n/index.js'

const ROUTING = 'model_provider = "legacy"\n[model_providers.legacy]\nname = "Legacy"\n[model_providers.router]\nname = "Router"\n'
const LIVE = '{"OPENAI_API_KEY":"UNKNOWN"}\n'
const SAVED = '{"OPENAI_API_KEY":"NEW"}\n'

async function exists(filePath: string): Promise<boolean> {
  return fs.access(filePath).then(() => true, () => false)
}

async function backupEntries(home: string): Promise<string[]> {
  return fs.readdir(backupsDir(home)).catch(() => [])
}

async function resetRouteMetadata(home: string): Promise<void> {
  await fs.rm(adoptedRoutingPath(home), { force: true })
}

export async function verifyActivationCredentialSourceRefusal(home: string): Promise<void> {
  await resetRouteMetadata(home)
  await fs.writeFile(authProfilePath(home, 'router'), SAVED)
  await fs.rm(codexAuthPath(home), { force: true })
  const keyed = 'model_provider = "router"\n[model_providers.router]\nname = "Router"\nenv_key = "ROUTER_KEY"\n'
  await fs.writeFile(codexConfigPath(home), keyed)
  const before = await backupEntries(home)
  const refused = await openActivate({ home }, 'router')
  assert.equal(refused.kind, 'message', 'an env_key provider was offered for activation')
  assert.equal(refused.tone, 'error')
  assert.ok(refused.lines.some((line) => line.includes('env_key')), 'the refusal did not name env_key')
  assert.equal(await fs.readFile(codexConfigPath(home), 'utf8'), keyed)
  assert.deepEqual(await backupEntries(home), before, 'a refused activation created a backup')

  await saveAdoptedRouting({ home }, 'saved', 'legacy')
  await fs.writeFile(authProfilePath(home, 'saved'), SAVED)
  const adopted = 'model_provider = "router"\n[model_providers.router]\nname = "Router"\n[model_providers.legacy]\nname = "Legacy"\nexperimental_bearer_token = "TOKEN"\n'
  await fs.writeFile(codexConfigPath(home), adopted)
  for (const screen of [await openActivate({ home }, 'saved'), await openRestore({ home }, 'saved')]) {
    assert.equal(screen.kind, 'message', 'an adopted route with an overriding credential was offered')
    assert.equal(screen.tone, 'error')
    assert.ok(
      screen.lines.some((line) => line.includes('experimental_bearer_token')),
      'the refusal did not name the adopted route conflict',
    )
  }
  assert.equal(await fs.readFile(codexConfigPath(home), 'utf8'), adopted)
  assert.deepEqual(await backupEntries(home), before)
  await resetRouteMetadata(home)
}

export async function verifyActivationRechecksCredentialSource(home: string): Promise<void> {
  await resetRouteMetadata(home)
  const valid = ROUTING.replace('model_provider = "legacy"', 'model_provider = "router"')
  await fs.writeFile(codexConfigPath(home), valid)
  await fs.writeFile(authProfilePath(home, 'router'), SAVED)
  await fs.rm(codexAuthPath(home), { force: true })
  const screen = await openActivate({ home }, 'router')
  assert.equal(screen.kind, 'confirm')
  const conflicted = valid.replace(
    '[model_providers.router]\nname = "Router"',
    '[model_providers.router]\nname = "Router"\nenv_key = "ROUTER_KEY"',
  )
  await fs.writeFile(codexConfigPath(home), conflicted)
  const before = await backupEntries(home)
  await assert.rejects(
    () => screen.confirm(),
    (err: unknown) =>
      (err as { messageKey?: string }).messageKey === 'codex.error.credentialSourceConflict',
    'confirmation did not re-check the credential source',
  )
  assert.equal(await fs.readFile(codexConfigPath(home), 'utf8'), conflicted)
  assert.equal(await exists(codexAuthPath(home)), false, 'a refused confirmation replaced auth.json')
  assert.deepEqual(await backupEntries(home), before, 'a refused confirmation created a backup')
  await resetRouteMetadata(home)
}

export async function verifyEffectiveRouteParity(home: string): Promise<void> {
  await resetRouteMetadata(home)
  const config = 'model_provider = "other"\n[model_providers.router]\nname = "Router"\n[model_providers.legacy]\nname = "Legacy"\n[model_providers.other]\nname = "Other"\n'
  await fs.writeFile(codexConfigPath(home), config)
  await fs.writeFile(authProfilePath(home, 'router'), SAVED)
  await fs.rm(codexAuthPath(home), { force: true })
  await saveAdoptedRouting({ home }, 'router', 'legacy')
  const screen = await openActivate({ home }, 'router')
  assert.equal(screen.kind, 'confirm')
  assert.ok(
    screen.lines.includes(t('codex.confirm.switchRouting', { id: 'legacy' })),
    'TUI activation ignored the recorded effective route',
  )
  await screen.confirm()
  assert.equal(await currentModelProvider({ home }), 'legacy', 'activation did not route to the recorded Provider')

  await saveAdoptedRouting({ home }, 'orphan', 'missing')
  await fs.writeFile(authProfilePath(home, 'orphan'), SAVED)
  const restore = await openRestore({ home }, 'orphan')
  assert.equal(restore.kind, 'message', 'a restore to a missing route was offered')
  assert.equal(restore.tone, 'error')
  assert.ok(
    restore.lines.includes(t('codex.error.missingRoute', { id: 'missing' })),
    'the restore refusal did not name the missing route',
  )
  await resetRouteMetadata(home)
}

export async function verifyAdoptionNameConflict(home: string): Promise<void> {
  await fs.writeFile(codexConfigPath(home), ROUTING)
  await fs.writeFile(codexAuthPath(home), LIVE)
  await fs.writeFile(authProfilePath(home, 'router'), '{"OPENAI_API_KEY":"NEW"}\n')
  const form = await openActivate({ home }, 'router')
  assert.equal(form.kind, 'form')
  const target = authProfilePath(home, 'competing')
  await fs.writeFile(target, '{"tokens":"KEPT"}\n')
  await assert.rejects(() => form.submit({ adoptName: 'competing' }))
  assert.equal(await fs.readFile(target, 'utf8'), '{"tokens":"KEPT"}\n')
  assert.equal(await fs.readFile(codexAuthPath(home), 'utf8'), LIVE)
  assert.equal(await fs.readFile(codexConfigPath(home), 'utf8'), ROUTING)
}

export async function verifyKeyringActivationRefusal(home: string): Promise<void> {
  const target = codexConfigPath(home)
  const keyed = 'cli_auth_credentials_store = "keyring"\n' + ROUTING
  await fs.writeFile(target, ROUTING)
  await fs.writeFile(codexAuthPath(home), '{"OPENAI_API_KEY":"OLD"}\n')
  await fs.writeFile(authProfilePath(home, 'router'), '{"OPENAI_API_KEY":"NEW"}\n')
  await fs.writeFile(authProfilePath(home, 'old'), '{"OPENAI_API_KEY":"OLD"}\n')
  const activate = await openActivate({ home }, 'router')
  const restore = await openRestore({ home }, 'old')
  assert.equal(activate.kind, 'confirm')
  assert.equal(restore.kind, 'confirm')
  await fs.writeFile(target, keyed)
  const before = await fs.readdir(backupsDir(home)).catch(() => [])
  for (const screen of [activate, restore]) await assert.rejects(() => screen.confirm())
  for (const screen of [await openActivate({ home }, 'router'), await openRestore({ home }, 'old')]) {
    assert.equal(screen.kind, 'message', 'keyring mode offered an ineffective switch')
    assert.equal(screen.tone, 'error')
  }
  assert.equal(await fs.readFile(target, 'utf8'), keyed)
  assert.equal(await fs.readFile(codexAuthPath(home), 'utf8'), '{"OPENAI_API_KEY":"OLD"}\n')
  assert.deepEqual(await fs.readdir(backupsDir(home)).catch(() => []), before)
}

/** A message Screen's title names its subject: a key resolved without its parameter prints `{id}`. */
export async function verifyMissingProfileTitles(home: string): Promise<void> {
  await fs.writeFile(codexConfigPath(home), ROUTING)
  for (const name of ['router', 'old']) await fs.rm(authProfilePath(home, name), { force: true })
  const activate = await openActivate({ home }, 'router')
  const restore = await openRestore({ home }, 'old')
  assert.equal(activate.kind, 'message', 'a provider with no saved credential offered a switch')
  assert.equal(restore.kind, 'message', 'a login that is not saved offered a restore')
  assert.equal(activate.title, t('codex.action.use', { id: 'router' }))
  assert.equal(restore.title, t('codex.action.restore', { name: 'old' }))
  for (const screen of [activate, restore]) assert.doesNotMatch(screen.title, /[{}]/, 'a title kept its placeholder')
}
