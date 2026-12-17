import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { claudeDir, globalSettingsPath, providerSettingsPath } from '../src/agents/claude-code/paths.js'
import { codexConfigPath } from '../src/agents/codex/paths.js'
import { opencodeConfigPath } from '../src/agents/opencode/paths.js'
import { modelsPath } from '../src/agents/pi/paths.js'
import { configPath as grokConfigPath } from '../src/agents/grok-build/paths.js'
import { asRecord, runCli as spawnCli, withHome, type RunResult } from './cli-harness.js'

/**
 * B-2/B-3 regression: status JSON and human output never carry URL credentials
 * (userinfo, path, query, fragment) or unmanaged model metadata such as
 * per-model Authorization headers. Each Agent is exercised across the process
 * seam against a scratch home.
 */

const runCli = (args: string[], home: string): Promise<RunResult> =>
  spawnCli(args, { CCSET_HOME: home, CODEX_HOME: undefined })

function assertNoLeak(result: RunResult, secrets: string[], label: string): void {
  const text = `${result.stdout}${result.stderr}`
  for (const secret of secrets) {
    assert.equal(text.includes(secret), false, `${label}: leaked ${secret}`)
  }
}

async function seedFile(target: string, contents: string): Promise<void> {
  await fs.mkdir(path.dirname(target), { recursive: true })
  await fs.writeFile(target, contents, { mode: 0o600 })
}

async function statusJson(agent: string, home: string): Promise<Record<string, unknown>> {
  const result = await runCli(['--agent', agent, 'status', '--json'], home)
  assert.equal(result.code, 0, result.stderr)
  return asRecord(asRecord(JSON.parse(result.stdout))['data'])
}

function firstProvider(data: Record<string, unknown>): Record<string, unknown> {
  const providers = data['providers']
  return Array.isArray(providers) ? asRecord(providers[0]) : {}
}

async function statusHuman(agent: string, home: string, secrets: string[]): Promise<string> {
  const result = await runCli(['--agent', agent, 'status'], home)
  assert.equal(result.code, 0, result.stderr)
  assertNoLeak(result, secrets, `${agent} human`)
  return result.stdout
}

const CLAUDE_SECRETS = [
  'PROXY-PASS', 'PROXY-QUERY', 'PROXY-PATH', 'BASE-PASS', 'BASE-QUERY', 'CLAUDE-TOKEN-SECRET',
]

async function checkClaude(home: string): Promise<void> {
  await fs.mkdir(claudeDir(home), { recursive: true })
  await seedFile(globalSettingsPath(home), `${JSON.stringify({
    env: { HTTPS_PROXY: 'http://user:PROXY-PASS@proxy.example:8080/PROXY-PATH?key=PROXY-QUERY#frag' },
  })}\n`)
  await seedFile(providerSettingsPath(home, 'relay'), `${JSON.stringify({
    env: {
      ANTHROPIC_BASE_URL: 'https://user:BASE-PASS@api.example/v1/BASE-PATH?key=BASE-QUERY#frag',
      ANTHROPIC_AUTH_TOKEN: 'CLAUDE-TOKEN-SECRET',
    },
  })}\n`)
  const data = await statusJson('claude-code', home)
  const global = asRecord(asRecord(data['global'])['managed'])
  assert.equal(global['proxyUrl'], 'http://proxy.example:8080/…')
  assert.equal(asRecord(firstProvider(data)['managed'])['baseUrl'], 'https://api.example/…')
  const result = await runCli(['--agent', 'claude-code', 'status', '--json'], home)
  assertNoLeak(result, CLAUDE_SECRETS, 'claude json')
  const human = await statusHuman('claude-code', home, CLAUDE_SECRETS)
  assert.ok(human.includes('proxy.example:8080'), 'safe proxy origin missing from human status')
  assert.ok(human.includes('api.example'), 'safe base origin missing from human status')
}

async function checkCodex(home: string): Promise<void> {
  await seedFile(codexConfigPath(home), [
    'model_provider = "relay"',
    '',
    '[model_providers.relay]',
    'name = "Relay"',
    'base_url = "https://user:CODEX-PASS@codex.example/v1?key=CODEX-QUERY"',
    'wire_api = "responses"',
    'requires_openai_auth = true',
    '',
  ].join('\n'))
  const secrets = ['CODEX-PASS', 'CODEX-QUERY']
  const data = await statusJson('codex', home)
  assert.equal(firstProvider(data)['baseUrl'], 'https://codex.example/…')
  const result = await runCli(['--agent', 'codex', 'status', '--json'], home)
  assertNoLeak(result, secrets, 'codex json')
  await statusHuman('codex', home, secrets)
}

async function checkOpencode(home: string): Promise<void> {
  await seedFile(opencodeConfigPath(home), `${JSON.stringify({
    provider: {
      relay: {
        options: {
          baseURL: 'https://user:OC-PASS@oc.example/v1?key=OC-QUERY',
          apiKey: 'OC-KEY-SECRET',
        },
        models: { m1: { options: { headers: { Authorization: 'Bearer OC-MODEL-SECRET' } } } },
      },
    },
  }, null, 2)}\n`)
  const secrets = ['OC-PASS', 'OC-QUERY', 'OC-KEY-SECRET', 'OC-MODEL-SECRET']
  const data = await statusJson('opencode', home)
  const managed = asRecord(firstProvider(data)['managed'])
  assert.equal(managed['baseUrl'], 'https://oc.example/…')
  assert.deepEqual(managed['models'], ['m1'], 'opencode exported complete model objects')
  const result = await runCli(['--agent', 'opencode', 'status', '--json'], home)
  assertNoLeak(result, secrets, 'opencode json')
  await statusHuman('opencode', home, secrets)
}

async function checkPi(home: string): Promise<void> {
  await seedFile(modelsPath(home), `${JSON.stringify({
    providers: {
      relay: {
        baseUrl: 'https://user:PI-PASS@pi.example/v1?key=PI-QUERY',
        api: 'openai-completions',
        apiKey: 'PI-KEY-SECRET',
        models: [{
          id: 'm1',
          headers: { Authorization: 'Bearer PI-MODEL-SECRET' },
          cost: { input: 1 },
        }],
      },
    },
  }, null, 2)}\n`)
  const secrets = ['PI-PASS', 'PI-QUERY', 'PI-KEY-SECRET', 'PI-MODEL-SECRET']
  const data = await statusJson('pi', home)
  const managed = asRecord(firstProvider(data)['managed'])
  assert.equal(managed['baseUrl'], 'https://pi.example/…')
  assert.deepEqual(managed['models'], ['m1'], 'pi exported complete model objects')
  const result = await runCli(['--agent', 'pi', 'status', '--json'], home)
  assertNoLeak(result, secrets, 'pi json')
  await statusHuman('pi', home, secrets)
}

async function checkGrok(home: string): Promise<void> {
  await seedFile(grokConfigPath(home), [
    '[models]',
    'default = "relay"',
    '',
    '[model.relay]',
    'base_url = "https://user:GROK-PASS@grok.example/v1?key=GROK-QUERY"',
    'model = "m1"',
    'api_backend = "chat_completions"',
    'api_key = "GROK-KEY-SECRET"',
    '',
  ].join('\n'))
  const secrets = ['GROK-PASS', 'GROK-QUERY', 'GROK-KEY-SECRET']
  const data = await statusJson('grok-build', home)
  assert.equal(asRecord(firstProvider(data)['managed'])['baseUrl'], 'https://grok.example/…')
  const result = await runCli(['--agent', 'grok-build', 'status', '--json'], home)
  assertNoLeak(result, secrets, 'grok json')
  await statusHuman('grok-build', home, secrets)
}

await withHome('status-projection-claude', checkClaude)
await withHome('status-projection-codex', checkCodex)
await withHome('status-projection-opencode', checkOpencode)
await withHome('status-projection-pi', checkPi)
await withHome('status-projection-grok', checkGrok)
process.stdout.write('Status projection verification passed.\n')
