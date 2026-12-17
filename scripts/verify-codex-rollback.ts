import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { openActivate } from '../src/agents/codex/activate.js'
import { currentModelProvider } from '../src/agents/codex/global.js'
import { authProfilePath, codexAuthPath, codexConfigPath } from '../src/agents/codex/paths.js'
import { CcsetError, PartialCommitError } from '../src/core/errors.js'

const CONFIG = [
  'model_provider = "legacy"',
  '[model_providers.router]',
  'name = "Router"',
  '[model_providers.legacy]',
  'name = "Legacy"',
  '',
].join('\n')
const LIVE = '{"auth_mode":"chatgpt","tokens":{"id_token":"ROLLBACK-LIVE"}}\n'
const SAVED = '{"auth_mode":"apikey","OPENAI_API_KEY":"ROLLBACK-NEW"}\n'

async function freshHome(base: string, label: string): Promise<string> {
  const home = path.join(base, label)
  await fs.mkdir(path.dirname(codexConfigPath(home)), { recursive: true })
  await fs.writeFile(codexConfigPath(home), CONFIG, { mode: 0o600 })
  await fs.writeFile(codexAuthPath(home), LIVE, { mode: 0o600 })
  await fs.writeFile(authProfilePath(home, 'router'), SAVED, { mode: 0o600 })
  return home
}

function ioFailure(): NodeJS.ErrnoException {
  return Object.assign(new Error('injected failure'), { code: 'EIO' })
}

function patchRename(value: typeof fs.rename): () => void {
  const descriptor = Object.getOwnPropertyDescriptor(fs, 'rename')
  Object.defineProperty(fs, 'rename', { configurable: true, writable: true, value })
  return () => {
    if (descriptor !== undefined) Object.defineProperty(fs, 'rename', descriptor)
    else Reflect.deleteProperty(fs, 'rename')
  }
}

function patchUnlink(value: typeof fs.unlink): () => void {
  const descriptor = Object.getOwnPropertyDescriptor(fs, 'unlink')
  Object.defineProperty(fs, 'unlink', { configurable: true, writable: true, value })
  return () => {
    if (descriptor !== undefined) Object.defineProperty(fs, 'unlink', descriptor)
    else Reflect.deleteProperty(fs, 'unlink')
  }
}

async function exists(filePath: string): Promise<boolean> {
  return fs.access(filePath).then(() => true, () => false)
}

async function adoptForm(home: string): Promise<Extract<Awaited<ReturnType<typeof openActivate>>, { kind: 'form' }>> {
  const screen = await openActivate({ home }, 'router')
  assert.equal(screen.kind, 'form', 'the unknown live credential was not offered for adoption')
  if (screen.kind !== 'form') throw new Error('expected adopt form')
  return screen
}

async function verifyAdoptFailureRollsBackAndRetries(base: string): Promise<void> {
  const home = await freshHome(base, 'adopt-retry')
  const form = await adoptForm(home)
  const authPath = codexAuthPath(home)
  const original = fs.rename
  const restore = patchRename(async (source, target) => {
    if (target === authPath) throw ioFailure()
    return Reflect.apply(original, fs, [source, target])
  })
  try {
    await assert.rejects(
      () => form.submit({ adoptName: 'kept' }),
      (err: unknown) =>
        err instanceof CcsetError &&
        err.messageKey === 'error.io' &&
        err.params['path'] === authPath &&
        err.params['code'] === 'EIO',
      'the failed auth move did not preserve its io failure',
    )
  } finally {
    restore()
  }
  assert.equal(await currentModelProvider({ home }), 'legacy', 'routing was not restored')
  assert.equal(await fs.readFile(authPath, 'utf8'), LIVE, 'the live credential moved despite the failure')
  assert.equal(await exists(authProfilePath(home, 'kept')), false, 'the rolled-back adoption sidecar survived')

  const retry = await form.submit({ adoptName: 'kept' })
  assert.equal(retry.kind, 'message', 'retrying the same adoption failed')
  assert.equal(await currentModelProvider({ home }), 'router', 'the retry did not route to the profile')
  assert.equal(await fs.readFile(authPath, 'utf8'), SAVED, 'the retry did not activate the profile')
  assert.equal(await fs.readFile(authProfilePath(home, 'kept'), 'utf8'), LIVE)
}

async function verifyAdoptedCleanupFailure(base: string): Promise<void> {
  const home = await freshHome(base, 'adopt-cleanup')
  const form = await adoptForm(home)
  const authPath = codexAuthPath(home)
  const adoptedPath = authProfilePath(home, 'kept')
  const originalRename = fs.rename
  const originalUnlink = fs.unlink
  const restoreRename = patchRename(async (source, target) => {
    if (target === authPath) throw ioFailure()
    return Reflect.apply(originalRename, fs, [source, target])
  })
  const restoreUnlink = patchUnlink(async (target) => {
    if (target === adoptedPath) throw ioFailure()
    return Reflect.apply(originalUnlink, fs, [target])
  })
  let failure: unknown
  try {
    await assert.rejects(
      () => form.submit({ adoptName: 'kept' }),
      (err: unknown) => {
        failure = err
        return err instanceof PartialCommitError
      },
      'a failed adopted-sidecar cleanup was not reported as partial',
    )
  } finally {
    restoreUnlink()
    restoreRename()
  }
  const partial = failure as PartialCommitError
  assert.equal(partial.cause.messageKey, 'error.io')
  assert.equal(partial.rollback?.messageKey, 'error.io')
  assert.equal(partial.rollback?.params['path'], adoptedPath)
  assert.ok(partial.committed.some((record) => record.path === adoptedPath && record.changed))
  assert.equal(await currentModelProvider({ home }), 'legacy', 'routing did not roll back')
  assert.equal(await exists(adoptedPath), true, 'the reported adopted sidecar was removed')
}

async function verifyRoutingRollbackFailure(base: string): Promise<void> {
  const home = await freshHome(base, 'routing-rollback')
  const form = await adoptForm(home)
  const configPath = codexConfigPath(home)
  const authPath = codexAuthPath(home)
  const adoptedPath = authProfilePath(home, 'kept')
  const original = fs.rename
  let configRenames = 0
  const restore = patchRename(async (source, target) => {
    if (target === authPath) throw ioFailure()
    if (target === configPath) {
      configRenames += 1
      if (configRenames > 1) throw ioFailure()
    }
    return Reflect.apply(original, fs, [source, target])
  })
  let failure: unknown
  try {
    await assert.rejects(
      () => form.submit({ adoptName: 'kept' }),
      (err: unknown) => {
        failure = err
        return err instanceof PartialCommitError
      },
      'a failed routing rollback was not reported as partial',
    )
  } finally {
    restore()
  }
  const partial = failure as PartialCommitError
  assert.equal(configRenames, 2, 'routing was not written and then rolled back')
  assert.equal(partial.cause.params['path'], authPath)
  assert.equal(partial.rollback?.messageKey, 'error.io')
  assert.equal(partial.rollback?.params['path'], configPath)
  assert.ok(partial.committed.some((record) => record.path === configPath))
  assert.ok(partial.committed.some((record) => record.path === adoptedPath))
  assert.equal(await currentModelProvider({ home }), 'router', 'routing should remain where it committed')
  assert.equal(await fs.readFile(authPath, 'utf8'), LIVE)
  assert.equal(await exists(adoptedPath), true)
}

async function verifyPostRenameFailure(base: string): Promise<void> {
  const home = await freshHome(base, 'post-rename')
  const form = await adoptForm(home)
  const configPath = codexConfigPath(home)
  const authPath = codexAuthPath(home)
  const adoptedPath = authProfilePath(home, 'kept')
  const original = fs.rename
  const restore = patchRename(async (source, target) => {
    if (target === authPath) {
      await Reflect.apply(original, fs, [source, target])
      throw ioFailure()
    }
    return Reflect.apply(original, fs, [source, target])
  })
  let failure: unknown
  try {
    await assert.rejects(
      () => form.submit({ adoptName: 'kept' }),
      (err: unknown) => {
        failure = err
        return err instanceof PartialCommitError
      },
      'a post-rename failure was not reported as partial',
    )
  } finally {
    restore()
  }
  const partial = failure as PartialCommitError
  assert.equal(partial.cause.messageKey, 'error.io')
  assert.equal(await currentModelProvider({ home }), 'router', 'routing was rolled back after auth landed')
  assert.equal(await fs.readFile(authPath, 'utf8'), SAVED, 'the auth replacement did not land')
  for (const expected of [configPath, authPath, adoptedPath]) {
    assert.ok(
      partial.committed.some((record) => record.path === expected),
      `the post-rename report omitted ${path.basename(expected)}`,
    )
  }
}

export async function verifyCodexActivationRollback(base: string): Promise<void> {
  await verifyAdoptFailureRollsBackAndRetries(base)
  await verifyAdoptedCleanupFailure(base)
  await verifyRoutingRollbackFailure(base)
  await verifyPostRenameFailure(base)
}
