import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { backupFile } from '../src/core/backup.js'
import { readConfigFile } from '../src/core/config-file.js'
import { CcsetError, EXIT_USAGE } from '../src/core/errors.js'
import { jsonFile } from '../src/core/json-file.js'
import { codexConfigPath, backupsDir as codexBackupsDir } from '../src/agents/codex/paths.js'
import { applyPlan, planTargets, readPatchBase } from '../src/operations/commit.js'
import { runCli, withHome } from './cli-harness.js'

/**
 * B-1, B-4 and B-5 regressions: TUI-path unknown options never echo the raw
 * token, commit refuses a target whose bytes moved after the read, and
 * backups published in the same millisecond keep distinct names.
 */

const MODEL_WRITE = [{ path: ['model'], value: 'new' }]

async function seedJson(target: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(target), { recursive: true })
  await fs.writeFile(target, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 })
}

async function backupNames(dir: string): Promise<string[]> {
  try {
    return await fs.readdir(dir)
  } catch {
    return []
  }
}

async function checkUnknownOptionRedacted(home: string): Promise<void> {
  for (const args of [['--bogus=SECRET-ARG'], ['--json'], ['--agent']]) {
    const result = await runCli(args, { CCSET_HOME: home })
    const text = `${result.stdout}${result.stderr}`
    assert.equal(result.code, EXIT_USAGE, `expected usage exit for ${args.join(' ')}`)
    assert.equal(text.includes('SECRET-ARG'), false, 'a rejected option was echoed verbatim')
    assert.ok(text.includes('[redacted]') || text.includes('--agent'), 'no redacted refusal was printed')
  }
}

async function checkConcurrentModification(home: string): Promise<void> {
  const target = path.join(home, 'config.json')
  const backups = path.join(home, 'backups')
  await seedJson(target, { model: 'old' })
  const file = jsonFile(target)
  const base = await readConfigFile(file)
  const plans = planTargets([{ file, base, writes: MODEL_WRITE, backupsDir: backups }])
  await seedJson(target, { model: 'external' })
  await assert.rejects(
    () => applyPlan(plans, { dryRun: false, skipUnchanged: true }),
    (err: unknown) => err instanceof CcsetError && err.messageKey === 'error.concurrentModification',
  )
  assert.equal(await fs.readFile(target, 'utf8'), `${JSON.stringify({ model: 'external' }, null, 2)}\n`)
  assert.deepEqual(await backupNames(backups), [], 'a conflict created a backup')
}

async function checkPreflightBeforeFirstWrite(home: string): Promise<void> {
  const first = path.join(home, 'first.json')
  const second = path.join(home, 'second.json')
  const backups = path.join(home, 'backups')
  await seedJson(first, { model: 'old' })
  await seedJson(second, { model: 'old' })
  const targets = [jsonFile(first), jsonFile(second)]
  const bases = await Promise.all(targets.map((file) => readConfigFile(file)))
  const plans = planTargets(targets.map((file, index) => ({
    file, base: bases[index]!, writes: MODEL_WRITE, backupsDir: backups,
  })))
  await seedJson(second, { model: 'external' })
  await assert.rejects(
    () => applyPlan(plans, { dryRun: false, skipUnchanged: true }),
    (err: unknown) => err instanceof CcsetError && err.messageKey === 'error.concurrentModification',
  )
  assert.equal(await fs.readFile(first, 'utf8'), `${JSON.stringify({ model: 'old' }, null, 2)}\n`)
  assert.equal(await fs.readFile(second, 'utf8'), `${JSON.stringify({ model: 'external' }, null, 2)}\n`)
  assert.deepEqual(await backupNames(backups), [], 'a later conflict still wrote the earlier target')
}

async function checkReplaceInvalidSnapshot(home: string): Promise<void> {
  const target = path.join(home, 'broken.json')
  const backups = path.join(home, 'backups')
  await fs.writeFile(target, '{ broken\n', { mode: 0o600 })
  const file = jsonFile(target)
  const base = await readPatchBase(file, true)
  const plans = planTargets([{ file, base, writes: MODEL_WRITE, backupsDir: backups }])
  await seedJson(target, { model: 'fixed-by-someone-else' })
  await assert.rejects(
    () => applyPlan(plans, { dryRun: false, skipUnchanged: true }),
    (err: unknown) => err instanceof CcsetError && err.messageKey === 'error.concurrentModification',
  )
  assert.equal(await fs.readFile(target, 'utf8'), `${JSON.stringify({ model: 'fixed-by-someone-else' }, null, 2)}\n`)
}

async function checkReplaceInvalidEmptyResult(home: string): Promise<void> {
  const target = path.join(home, 'empty.json')
  const backups = path.join(home, 'backups')
  const broken = '{ broken\n'
  await fs.writeFile(target, broken, { mode: 0o600 })
  const file = jsonFile(target)
  const base = await readPatchBase(file, true)
  const plans = planTargets([{ file, base, writes: [], backupsDir: backups }])
  const plan = plans[0]
  assert.ok(plan !== undefined)
  assert.equal(plan.changed, true, 'an empty replacement of a malformed file was treated as a no-op')
  assert.equal(plan.rendered, '{}\n', 'the empty JSON replacement rendered differently')

  const outcome = await applyPlan(plans, { dryRun: false, skipUnchanged: true })
  assert.equal(outcome.changed, true)
  assert.equal(await fs.readFile(target, 'utf8'), '{}\n', 'the malformed bytes survived')
  const names = await backupNames(backups)
  assert.equal(names.length, 1, 'the replaced malformed file was not backed up')
  assert.equal(await fs.readFile(path.join(backups, names[0] ?? ''), 'utf8'), broken)
}

async function checkReplaceInvalidEmptyToml(home: string): Promise<void> {
  const target = codexConfigPath(home)
  const broken = 'model = "unterminated\n[model_providers.bad\n'
  await fs.mkdir(path.dirname(target), { recursive: true })
  await fs.writeFile(target, broken, { mode: 0o600 })
  const result = await runCli(
    ['--agent', 'codex', 'global', 'set', '--unset', 'model', '--replace-invalid', '--json'],
    { CCSET_HOME: home, CODEX_HOME: undefined },
  )
  assert.equal(result.code, 0, `replace-invalid deletion failed: ${result.stderr}`)
  const envelope = JSON.parse(result.stdout) as {
    changed?: boolean
    targets?: { changed?: boolean; backupPath?: string | null }[]
  }
  const record = envelope.targets?.[0]
  assert.equal(envelope.changed, true, 'the deletion-only replacement claimed no change')
  assert.equal(record?.changed, true, 'the target did not report the replacement')
  assert.ok(record?.backupPath, 'the malformed original was not backed up')
  assert.equal(await fs.readFile(record.backupPath, 'utf8'), broken)
  const after = await fs.readFile(target, 'utf8')
  assert.equal(after.includes('unterminated'), false, 'the malformed bytes survived the replacement')
  assert.equal(after, '', 'the empty TOML replacement rendered differently')
  assert.deepEqual(await backupNames(codexBackupsDir(home)), [path.basename(record.backupPath)])
}

async function checkConcurrentBackups(home: string): Promise<void> {
  const target = path.join(home, 'config.json')
  const backups = path.join(home, 'backups')
  await seedJson(target, { model: 'original' })
  const originalNow = Date.now
  Date.now = () => 1700000000000
  try {
    const [first, second] = await Promise.all([
      backupFile(backups, target),
      backupFile(backups, target),
    ])
    assert.ok(first !== null && second !== null, 'a backup was skipped')
    assert.notEqual(first, second, 'two same-millisecond backups shared a name')
    for (const name of [first, second]) {
      assert.equal(await fs.readFile(name, 'utf8'), `${JSON.stringify({ model: 'original' }, null, 2)}\n`)
    }
    assert.equal((await backupNames(backups)).length, 2, 'a backup overwrote the other')
  } finally {
    Date.now = originalNow
  }
}

await withHome('races-options', checkUnknownOptionRedacted)
await withHome('races-conflict', checkConcurrentModification)
await withHome('races-preflight', checkPreflightBeforeFirstWrite)
await withHome('races-replace', checkReplaceInvalidSnapshot)
await withHome('races-replace-empty', checkReplaceInvalidEmptyResult)
await withHome('races-replace-toml', checkReplaceInvalidEmptyToml)
await withHome('races-backup', checkConcurrentBackups)
process.stdout.write('Safety race and redaction verification passed.\n')
