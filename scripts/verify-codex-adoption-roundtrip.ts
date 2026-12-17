import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import '../src/registry.js'
import { openRestore } from '../src/agents/codex/activate.js'
import { adoptedRoutingPath, authProfilePath, codexAuthPath, codexConfigPath, backupsDir } from '../src/agents/codex/paths.js'
import { saveAdoptedRouting } from '../src/agents/codex/routing.js'
import { runCli } from './cli-harness.js'

const LIVE = '{"auth_mode":"chatgpt","tokens":{"id_token":"TEST-ROUNDTRIP"}}\n'
const SAVED = '{"OPENAI_API_KEY":"TEST-NEW"}\n'
const TABLES = '[model_providers.router]\nname = "Router"\n[model_providers.legacy]\nname = "Legacy"\n'

async function use(home: string, id: string, flags: string[] = []) {
  return runCli(['--agent', 'codex', 'provider', 'use', id, ...flags, '--json'], {
    CCSET_HOME: home, CODEX_HOME: undefined,
  })
}

async function backupEntries(home: string): Promise<string[]> {
  return fs.readdir(backupsDir(home)).catch(() => [])
}

async function roundTrip(home: string, route: string): Promise<void> {
  const config = codexConfigPath(home)
  const original = route + TABLES
  await fs.mkdir(path.dirname(config), { recursive: true })
  await fs.writeFile(config, original)
  await fs.writeFile(codexAuthPath(home), LIVE)
  await fs.writeFile(authProfilePath(home, 'router'), '{"OPENAI_API_KEY":"TEST-NEW"}\n')
  const dry = await use(home, 'router', ['--adopt-current-as', 'saved', '--dry-run'])
  assert.equal(dry.code, 0)
  const planned = JSON.parse(dry.stdout) as { targets: { path: string }[] }
  assert.ok(planned.targets.some((target) => target.path === adoptedRoutingPath(home)))
  await assert.rejects(() => fs.stat(adoptedRoutingPath(home)))
  assert.equal((await use(home, 'router', ['--adopt-current-as', 'saved'])).code, 0)
  assert.equal((await use(home, 'saved')).code, 0)
  assert.equal(await fs.readFile(config, 'utf8'), original)
  assert.equal(await fs.readFile(codexAuthPath(home), 'utf8'), LIVE)
  assert.equal((await use(home, 'router')).code, 0)
  const restore = await openRestore({ home }, 'saved')
  assert.equal(restore.kind, 'confirm')
  await restore.confirm()
  assert.equal(await fs.readFile(config, 'utf8'), original)
  assert.equal(await fs.readFile(codexAuthPath(home), 'utf8'), LIVE)
}

async function missingRoute(home: string): Promise<void> {
  await roundTrip(home, 'model_provider = "legacy"\n')
  await fs.writeFile(codexConfigPath(home), TABLES.replace('[model_providers.legacy]\nname = "Legacy"\n', ''))
  const before = await fs.readFile(codexConfigPath(home), 'utf8')
  const backups = await fs.readdir(backupsDir(home))
  const result = await use(home, 'saved')
  assert.notEqual(result.code, 0)
  assert.equal(JSON.parse(result.stdout).error.code, 'codex.error.missingRoute')
  assert.equal(await fs.readFile(codexConfigPath(home), 'utf8'), before)
  assert.deepEqual(await fs.readdir(backupsDir(home)), backups)
}

async function directCredentialSourceRefusal(home: string): Promise<void> {
  const config = codexConfigPath(home)
  const original = 'model_provider = "legacy"\n[model_providers.router]\nname = "Router"\nenv_key = "ROUTER_KEY"\n[model_providers.legacy]\nname = "Legacy"\n'
  await fs.mkdir(path.dirname(config), { recursive: true })
  await fs.writeFile(config, original)
  await fs.writeFile(codexAuthPath(home), LIVE)
  await fs.writeFile(authProfilePath(home, 'router'), SAVED)
  const backups = await backupEntries(home)
  const result = await use(home, 'router')
  assert.notEqual(result.code, 0, 'provider use accepted an env_key provider')
  assert.equal(JSON.parse(result.stdout).error.code, 'codex.error.credentialSourceConflict')
  assert.equal(await fs.readFile(config, 'utf8'), original, 'the refused switch wrote config.toml')
  assert.equal(await fs.readFile(codexAuthPath(home), 'utf8'), LIVE, 'the refused switch replaced auth.json')
  assert.deepEqual(await backupEntries(home), backups, 'the refused switch created a backup')
}

async function adoptedCredentialSourceRefusal(home: string): Promise<void> {
  const config = codexConfigPath(home)
  const original = 'model_provider = "legacy"\n[model_providers.router]\nname = "Router"\n[model_providers.legacy]\nname = "Legacy"\nexperimental_bearer_token = "BEARER-TOKEN"\n'
  await fs.mkdir(path.dirname(config), { recursive: true })
  await fs.writeFile(config, original)
  await fs.writeFile(codexAuthPath(home), LIVE)
  await fs.writeFile(authProfilePath(home, 'saved'), SAVED)
  await saveAdoptedRouting({ home }, 'saved', 'legacy')
  const backups = await backupEntries(home)
  const result = await use(home, 'saved')
  assert.notEqual(result.code, 0, 'provider use accepted an adopted bearer-token route')
  assert.equal(JSON.parse(result.stdout).error.code, 'codex.error.credentialSourceConflict')
  assert.equal(result.stdout.includes('BEARER-TOKEN'), false, 'the refusal leaked the bearer token')
  assert.equal(await fs.readFile(config, 'utf8'), original, 'the refused switch wrote config.toml')
  assert.equal(await fs.readFile(codexAuthPath(home), 'utf8'), LIVE, 'the refused switch replaced auth.json')
  assert.deepEqual(await backupEntries(home), backups, 'the refused switch created a backup')
}

export async function verifyAdoptionRoundTrips(): Promise<void> {
  for (const route of ['', 'model_provider = "legacy"\n']) {
    const home = await fs.mkdtemp(path.join(os.tmpdir(), 'ccset-roundtrip-'))
    try {
      await roundTrip(home, route)
    } finally {
      await fs.rm(home, { recursive: true, force: true })
    }
  }
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'ccset-missing-route-'))
  try {
    await missingRoute(home)
  } finally {
    await fs.rm(home, { recursive: true, force: true })
  }
  for (const check of [directCredentialSourceRefusal, adoptedCredentialSourceRefusal]) {
    const refusalHome = await fs.mkdtemp(path.join(os.tmpdir(), 'ccset-credential-source-'))
    try {
      await check(refusalHome)
    } finally {
      await fs.rm(refusalHome, { recursive: true, force: true })
    }
  }
}
