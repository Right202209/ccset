import { activationRoute } from './preconditions.js'
import type { ActionResult, Ctx, FieldSpec, FormValues, WriteReport } from '../../types.js'
import { makeKeyNameValidator } from '../../core/validate.js'
import { toCcsetError } from '../../core/errors.js'
import { readMode } from '../../core/json-file.js'
import { textOrUndefined } from '../../core/values.js'
import { t } from '../../i18n/index.js'
import {
  activateAuthProfile,
  adoptLiveAuth,
  loadAuthState,
  stageAuthProfile,
  type AuthState,
} from './auth.js'
import { undoActivation } from './activation-recovery.js'
import { currentModelProvider, saveModelProvider } from './global.js'
import { adoptedRoutingPath, launchCommand } from './paths.js'
import { loadProviders } from './providers.js'
import { saveAdoptedRouting } from './routing.js'

/** Switching pairs the Provider routing with its saved credential. */

const NAME_CHARSET = /[^A-Za-z0-9_-]+/g
const FALLBACK_ADOPT_NAME = 'previous'

/** A profile name suggested for whatever is in auth.json now. */
function suggestAdoptName(auth: AuthState): string {
  const base = auth.authMode.replace(NAME_CHARSET, '-') || FALLBACK_ADOPT_NAME
  const taken = new Set(auth.profiles.map((profile) => profile.name))
  if (!taken.has(base)) return base
  for (let index = 2; ; index += 1) {
    const candidate = `${base}-${index}`
    if (!taken.has(candidate)) return candidate
  }
}

/**
 * Blank is allowed and means "do not keep it" -- the backup is taken either
 * way. Reusing a name would overwrite a credential the user still has, which is
 * the one outcome this screen exists to prevent.
 */
function adoptField(auth: AuthState): FieldSpec {
  const reserved = makeKeyNameValidator(auth.profiles.map((profile) => profile.name))
  return {
    id: 'adoptName',
    labelKey: 'codex.field.adoptName',
    helpKey: 'codex.help.adoptName',
    type: 'text',
    validate: (value: string) => (value.trim().length === 0 ? null : reserved(value)),
  }
}

function routedNote(routeTo: string | undefined): string {
  return routeTo === undefined
    ? t('codex.write.routedRemoved')
    : t('codex.write.routed', { id: routeTo })
}

function switchRoutingLine(routeTo: string | undefined): string {
  return routeTo === undefined
    ? t('codex.confirm.restoreRoutingUnset')
    : t('codex.confirm.switchRouting', { id: routeTo })
}

async function runActivate(ctx: Ctx, id: string, adoptAs: string | null): Promise<WriteReport> {
  // Stage the source before anything moves: a sidecar that will not parse, or
  // that vanished while the confirmation was open, fails here with the routing
  // still pointing where it was.
  const routeTo = await activationRoute(ctx, id)
  await stageAuthProfile(ctx, id)
  const previous = await currentModelProvider(ctx)
  const routing = await saveModelProvider(ctx, routeTo)
  let adoptedPath: string | null = null
  let report
  try {
    if (adoptAs !== null) adoptedPath = await adoptLiveAuth(ctx, adoptAs)
    report = await activateAuthProfile(ctx, id)
  } catch (err) {
    throw await undoActivation(ctx, { name: id, routing, previous, adoptedPath, error: err })
  }
  const notes = [
    t('codex.write.authSwitched', { path: report.authPath }),
    routedNote(routeTo),
  ]
  if (adoptAs !== null) {
    // The adoption promised a switchable profile; remembering the routing is
    // what makes switching back to it a restore rather than a guess.
    try {
      await saveAdoptedRouting(ctx, adoptAs, previous.length > 0 ? previous : null)
    } catch {
      notes.push(t('codex.write.routingNoteFailed', { path: adoptedRoutingPath(ctx.home) }))
    }
  }
  if (adoptedPath !== null) {
    notes.push(t('codex.write.adopted', { path: adoptedPath }))
  }
  if (report.backupPath !== null) {
    notes.push(t('codex.write.authBackup', { path: report.backupPath }))
  }
  return {
    path: routing.path,
    mode: await readMode(report.authPath),
    backupPath: routing.backupPath,
    command: launchCommand(),
    activateKey: 'codex.write.activate',
    notes,
  }
}

/** The title arrives translated: the keys used here take a parameter, and a bare key would print its placeholder. */
function messageScreen(title: string, lines: string[]): ActionResult {
  return { kind: 'message', title, lines, tone: 'error' }
}

function failureScreen(err: unknown): ActionResult {
  const error = toCcsetError(err)
  return messageScreen(t('error.screenTitle'), [t(error.messageKey, error.params)])
}

interface ActivationTarget {
  id: string
  auth: AuthState
  routeTo: string | undefined
}

/** The plain case: nothing would be lost, so one confirmation is enough. */
function activateConfirm(ctx: Ctx, target: ActivationTarget): ActionResult {
  const { id, auth, routeTo } = target
  const busy = t('codex.busy.switching', { id })
  return {
    kind: 'confirm',
    title: t('codex.action.use', { id }),
    lines: [
      t('codex.confirm.switchAuth', { path: auth.path }),
      switchRoutingLine(routeTo),
    ],
    confirmLabel: t('codex.confirm.switch'),
    busyLabel: busy,
    confirm: async () => successOf(await runActivate(ctx, id, null)),
  }
}

/**
 * auth.json holds something that is not one of the saved profiles -- a ChatGPT
 * login, or a key edited by hand. It is offered a name before being replaced,
 * because a backup the user has to find by hand is not the same as a profile
 * they can switch back to.
 */
function adoptForm(ctx: Ctx, target: ActivationTarget): ActionResult {
  const { id, auth, routeTo } = target
  const busy = t('codex.busy.switching', { id })
  return {
    kind: 'form',
    title: t('codex.action.use', { id }),
    fields: [adoptField(auth)],
    values: { adoptName: suggestAdoptName(auth) },
    baseline: { adoptName: '' },
    notes: [
      t('codex.note.adoptFound', { mode: auth.authMode || t('status.unset') }),
      t('codex.note.adoptSkip'),
      switchRoutingLine(routeTo),
    ],
    busyLabel: () => busy,
    submit: async (values: FormValues) =>
      successOf(await runActivate(ctx, id, textOrUndefined(values['adoptName']) ?? null)),
  }
}

function successOf(report: WriteReport, titleKey = 'codex.write.switched'): ActionResult {
  return {
    kind: 'message',
    title: t(titleKey),
    lines: [
      t('write.path', { path: report.path }),
      t('write.mode', { mode: report.mode }),
      ...(report.notes ?? []),
      '',
      t(report.activateKey ?? 'write.activate'),
      report.command,
    ],
    tone: 'success',
  }
}

export async function openActivate(ctx: Ctx, id: string): Promise<ActionResult> {
  let routeTo: string | undefined
  try {
    routeTo = await activationRoute(ctx, id)
  } catch (err) {
    return failureScreen(err)
  }
  const [auth, providers] = await Promise.all([loadAuthState(ctx), loadProviders(ctx)])
  if (!providers.parsed) {
    return messageScreen(t('codex.action.use', { id }), [
      providers.path,
      t(providers.problemKey ?? 'status.readError', { detail: providers.problemDetail ?? '' }),
      t('note.fixByHand'),
    ])
  }
  const profile = auth.profiles.find((candidate) => candidate.name === id)
  if (profile === undefined) {
    return messageScreen(t('codex.action.use', { id }), [t('codex.status.noProfileFor', { id })])
  }
  // A sidecar that does not parse would copy its invalid JSON over a working
  // auth.json; refusing costs nothing, overwriting breaks Codex's startup.
  if (!profile.readable) {
    return messageScreen(t('codex.action.use', { id }), [
      profile.path,
      t('codex.error.unreadableProfile', { path: profile.path }),
    ])
  }
  const target = { id, auth, routeTo }
  if (auth.exists && auth.activeName === null) return adoptForm(ctx, target)
  return activateConfirm(ctx, target)
}

/* ------------------------------------------------------- adopted profiles */

/**
 * Restoring an adopted login is the switch in reverse: the credential goes
 * back into auth.json and routing goes back to the model_provider recorded at
 * adoption time -- or the key is removed, when the login was live under
 * Codex's default routing. Routing to a provider that does not exist would be
 * the exact break this exists to avoid.
 */
async function runRestore(ctx: Ctx, name: string): Promise<WriteReport> {
  const routeTo = await activationRoute(ctx, name)
  await stageAuthProfile(ctx, name)
  const previous = await currentModelProvider(ctx)
  const routing = await saveModelProvider(ctx, routeTo)
  let report
  try {
    report = await activateAuthProfile(ctx, name)
  } catch (err) {
    throw await undoActivation(ctx, { name, routing, previous, adoptedPath: null, error: err })
  }
  return {
    path: routing.path,
    mode: await readMode(report.authPath),
    backupPath: routing.backupPath,
    command: launchCommand(),
    activateKey: 'codex.write.activate',
    notes: [
      t('codex.write.authSwitched', { path: report.authPath }),
      routeTo === undefined
        ? t('codex.write.routedRemoved')
        : t('codex.write.routedBack', { id: routeTo }),
    ],
  }
}

/** The restore screen for a saved login that has no provider table of its own. */
export async function openRestore(ctx: Ctx, name: string): Promise<ActionResult> {
  let routeTo: string | undefined
  try {
    routeTo = await activationRoute(ctx, name)
  } catch (err) {
    return failureScreen(err)
  }
  const auth = await loadAuthState(ctx)
  const profile = auth.profiles.find((candidate) => candidate.name === name)
  if (profile === undefined) {
    return messageScreen(t('codex.action.restore', { name }), [t('codex.status.noProfileFor', { id: name })])
  }
  if (!profile.readable) {
    return messageScreen(t('codex.action.restore', { name }), [
      profile.path,
      t('codex.error.unreadableProfile', { path: profile.path }),
    ])
  }
  return {
    kind: 'confirm',
    title: t('codex.action.restore', { name }),
    lines: [
      t('codex.confirm.switchAuth', { path: auth.path }),
      routeTo === undefined
        ? t('codex.confirm.restoreRoutingUnset')
        : t('codex.confirm.restoreRouting', { id: routeTo }),
    ],
    confirmLabel: t('codex.confirm.restore'),
    busyLabel: t('codex.busy.switching', { id: name }),
    confirm: async () => successOf(await runRestore(ctx, name), 'codex.write.restored'),
  }
}
