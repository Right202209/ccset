/**
 * English catalog. Every user-facing string resolves through t() and lives
 * here (PRD 5.5); a second locale is a new file plus one line in index.ts.
 * No locale detection in v1.
 */
import { commandMessages } from './command-messages.js'

export const en: Record<string, string> = {
  ...commandMessages.en,
  /* ------------------------------------------------------------- app shell */
  'app.title': 'ccset',
  'app.tagline': 'Writes coding-agent settings files. Activation stays yours.',
  'app.agent': 'Agent: {name}',
  'app.busy': 'Working…',
  'app.detectingAgents': 'Detecting local agents…',
  'app.busyConnecting': 'Connecting to {host}…',
  'app.busyWriting': 'Writing {path}…',
  'app.busyDeleting': 'Deleting {path}…',

  /* ------------------------------------------------------------------ menu */
  'menu.exit': 'Exit',
  'menu.changeAgent': 'Change agent',
  'key.moveUp': 'move up', 'key.moveDown': 'move down', 'key.jump': 'jump', 'key.select': 'select', 'key.back': 'back',
  'key.change': 'change', 'key.next': 'next', 'key.save': 'save', 'key.cancel': 'cancel', 'key.continue': 'continue', 'key.choose': 'choose', 'key.confirm': 'confirm',
  'menu.notDetected': 'No config for this agent yet — ccset will create what it needs.',
  'menu.noDetectedAgents': 'No supported local agents were detected.',
  'menu.noDetectedAgentsHint': 'To configure one for the first time, run ccset --agent <id>.',
  'menu.noAgentsTitle': 'No local agents',
  'menu.agentTitle': 'Select an agent',

  /* ----------------------------------------------------------- side panels */
  'side.agentTitle': 'Agent',
  'side.noAgent': 'None selected',
  'side.checking': 'Checking…',
  'side.configFound': 'Config found',
  'side.configMissing': 'No config yet',
  'side.agentsFound': 'Detected here: {count}',
  'side.home': 'Home',
  'side.resultTitle': 'Last result',
  'side.noResult': 'Nothing yet',
  'side.configTitle': 'Config summary',
  'side.previewTitle': 'Preview',
  'side.warningsTitle': '{count} warnings',
  'side.noWarnings': 'No warnings',
  'side.more': '+{count} more',
  'side.detailsTitle': 'Details · {count} warnings',
  'side.urlOmitted': 'URL omitted',
  'side.compactKey': 'Key',
  'side.compactModel': 'Model',
  'side.compactUrl': 'URL',
  'glance.providers': 'Providers',
  'glance.providerNames': 'Names',
  'glance.backups': 'Backups',
  'glance.issues': 'Issues',
  'glance.warnings': 'Warnings',
  'glance.errors': 'Errors',
  'glance.unmanaged': 'Unmanaged keys',

  /* --------------------------------------------------------------- actions */
  'action.global': 'Global settings',
  'action.providers': 'Providers',
  'action.status': 'Status',
  'action.statusDetail': 'Read-only view of what is on disk',
  'action.test': 'Test connection',
  'action.testDetail': 'Opt-in network check',
  'action.providerAdd': 'Add a provider',
  'action.providerEdit': 'Edit provider: {name}',
  'action.providerEditDetail': 'Change its endpoint, credential or model',
  'action.providerDelete': 'Delete this provider',
  'action.providerDeleteDetail': 'Remove it from disk, after a backup',
  'action.providerIgnore': 'Ignore this provider',
  'action.providerIgnoreDetail': 'Hide it from ccset — nothing on disk changes',
  'action.providerUnignore': 'Stop ignoring this provider',
  'action.providerUnignoreDetail': 'Offer it in the provider list again',
  'action.showIgnored': 'Show ignored providers ({count})',
  'action.showIgnoredDetail': 'Revealed so they can be used or un-ignored again',
  'action.hideIgnored': 'Hide ignored providers',
  'action.hideIgnoredDetail': 'Keep them out of the way again',
  'provider.ignored': 'ignored',
  'action.clearBackups': 'Clear ccset backups',
  'action.clearBackupsDetail': 'Backups can still hold a rotated token',

  /* ---------------------------------------------------------------- fields */
  'field.globalModel': 'Model',
  'field.providerName': 'Provider name',
  'field.baseUrl': 'Base URL',
  'field.token': 'Auth token',
  'field.providerModel': 'Model',

  /* ------------------------------------------------------------------ help */

  /* --------------------------------------------------------------- choices */
  'choice.on': 'On',
  'choice.off': 'Off',
  'choice.unmanaged': 'Unmanaged',

  /* ------------------------------------------------------------------ form */
  'form.save': 'Save',
  'form.cancel': 'Cancel',
  'form.showAdvanced': 'Show advanced fields',
  'form.hideAdvanced': 'Hide advanced fields',
  'form.help': '↑↓/tab move · ←→/space change · enter next · esc cancel · * = differs from disk',

  /* ----------------------------------------------------------------- hints */
  'hint.suggestions': 'Suggestions: {list}',
  'hint.empty': '(blank — key omitted)',
  'hint.toggle': '  ←→/space to toggle',

  /* ------------------------------------------------------------------ list */
  'list.empty': 'Nothing to show.',
  'list.count': 'Showing {start}-{end} of {total}',

  /* ---------------------------------------------------------------- status */
  'status.globalTitle': 'Global settings',
  'status.providersTitle': 'Providers',
  'status.providerTitle': 'Provider: {name}',
  'status.backupsTitle': 'ccset backups',
  'status.path': 'Path',
  'status.present': 'Present',
  'status.absent': 'absent',
  'status.mode': 'Mode',
  'status.count': 'Files',
  'status.command': 'Activate with',
  'status.error': 'Error',
  'status.onboarding': 'Onboarding completed',
  'status.yes': 'yes',
  'status.no': 'no',
  'status.unset': '(unset)',
  'status.disabled': 'off',
  'status.unreadable': 'unreadable',
  'status.parseError': 'Not valid JSON ({detail}).',
  'status.parseErrorToml': 'Not valid TOML ({detail}).',
  'status.readError': 'Could not be read.',
  'status.fixHint': 'Apply by hand: {fix}',
  'status.unmanagedNote': '{count} key(s) ccset does not manage are preserved on every save.',
  'status.backupsNote': 'A backup can still contain a token you have since rotated.',
  'status.partials': 'Partial copies',
  'status.partialsNote': '{count} partial backup(s) hold a credential; Clear ccset backups removes them.',
  'status.help': '↑↓ move · enter select · esc back',

  /* ----------------------------------------------------------------- notes */
  'note.globalPath': 'File: {path}',
  'note.preserved': 'Keys ccset does not manage are preserved exactly as they are on disk.',
  'note.fixByHand': 'Fix the file by hand, or delete it and add the provider again.',

  /* ----------------------------------------------------------------- write */
  'write.globalSaved': 'Global settings saved',
  'write.providerSaved': 'Provider saved',
  'write.providerDeleted': 'Provider deleted',
  'write.providerIgnored': 'Ignored {name} — ccset will not offer it.',
  'write.providerUnignored': '{name} is offered again.',
  'write.nothingRemoved': 'Nothing was removed — it is already gone.',
  'write.path': 'Path:   {path}',
  'write.mode': 'Mode:   {mode}',
  'write.backup': 'Backup: {path}',
  'write.noBackup': 'Backup: none (the file did not exist)',
  'write.activate': 'Activate it with:',
  'write.backupsCleared': 'Removed {count} backup file(s).',

  /* --------------------------------------------------------------- confirm */
  'confirm.clear': 'Delete the backups',
  'confirm.clearBackups': 'This permanently deletes every ccset backup, including copies of settings you may still want.',
  'confirm.delete': 'Delete it',
  'confirm.deleteProvider': 'This deletes {name} ({path}). ccset backs it up first.',
  'confirm.providerIgnore': 'ccset will stop offering {name}. The configuration stays on disk, and its Agent keeps reading it.',
  'confirm.providerUnignore': 'ccset will offer {name} again.',
  'confirm.send': 'Send the request',
  'confirm.testHost': 'Destination host: {host}',
  'confirm.testToken': 'Token sent:      {token}',
  'confirm.testWarning': 'This transmits a live credential to a third-party host. Nothing is sent until you confirm.',
  'confirm.testPlaintext': 'The destination is plain http: the token travels unencrypted.',
  'confirm.freshTitle': 'File is not valid JSON',
  'confirm.freshTitleToml': 'File is not valid TOML',
  'confirm.freshExplain': 'ccset will not overwrite it silently. Continuing backs the file up, then writes a fresh one containing only the settings on this form — every other key in the broken file is lost.',
  'confirm.fresh': 'Back it up and start fresh',

  /* ---------------------------------------------------------------- prompt */
  'prompt.discardTitle': 'Unsaved edits',
  'prompt.discardLine': 'This form holds edits that have not been written to disk.',
  'prompt.discardConfirm': 'Discard them and go back',
  'prompt.stay': 'Keep editing',

  /* ----------------------------------------------------------------- probe */
  'probe.host': 'Host:   {host}',
  'probe.status': 'Status: {status}',
  'probe.noBody': 'The response body was discarded unread — it can echo the token back.',
  'probe.noTargets': 'No provider file has a base URL to test.',
  'probe.ok': 'Reachable, and the token was accepted.',
  'probe.authRejected': 'Reachable, but the token was rejected.',
  'probe.notFound': 'Reachable, but /v1/messages is not there — check the base URL.',
  'probe.reachableBadRequest': 'Reachable and authenticated; the probe request itself was rejected (model name is the usual cause).',
  'probe.rateLimited': 'Reachable, but rate limited.',
  'probe.serverError': 'Reachable, but the provider returned a server error.',
  'probe.unexpectedStatus': 'Reachable; the status is not one ccset interprets.',
  'probe.redirectRefused': 'The provider redirected the request; ccset did not follow it.',
  'probe.timeout': 'No response before the timeout.',
  'probe.dns': 'The host name did not resolve.',
  'probe.refused': 'The connection was refused.',
  'probe.reset': 'The connection was reset.',
  'probe.tls': 'The TLS certificate was rejected.',
  'probe.networkError': 'The request failed before a response arrived.',

  /* -------------------------------------------------------------- validate */
  'validate.required': 'Required.',
  'validate.nameEmpty': 'A provider name is required.',
  'validate.namePathSeparator': 'A name cannot contain a path separator.',
  'validate.nameCharset': 'Use letters, digits, - and _ only.',
  'validate.nameReserved': 'Reserved — it would collide with a name this agent uses.',
  'validate.modelIdEmpty': 'A model id is required.',
  'validate.modelIdCharset': 'A model id cannot contain control characters.',
  'validate.urlEmpty': 'A base URL is required.',
  'validate.urlMalformed': 'Not a valid URL.',
  'validate.urlProtocol': 'Only http:// and https:// are allowed.',
  'validate.urlHost': 'The URL has no host.',
  'validate.notInteger': 'Whole numbers only.',
  'validate.tooSmall': 'That is below the smallest value ccset accepts.',
  'validate.tooLarge': 'That is larger than ccset accepts.',

  /* ----------------------------------------------------------------- warn */
  'warn.localePersistFailed':
    'Could not save your language choice to {path} — ccset will ask again next time.',

  /* ----------------------------------------------------------------- error */
  'error.permission': 'Permission denied: {path} (needs {mode}).',
  'error.invalidJson': 'Not valid JSON: {path} ({position}).',
  'error.invalidToml': 'Not valid TOML: {path} ({position}).',
  'error.concurrentModification':
    'Target changed after it was read; refusing to overwrite: {path}. Re-run to see the new contents.',
  'error.renderedConfigInvalid': 'The proposed update produces invalid {format} at {path} ({position}); nothing was written.',
  'error.tomlValueParent': 'Cannot add a TOML table below {key} because that key is already a value.',
  'error.prototypeKey': 'The configuration key {key} cannot be read or written safely.',
  'error.configNesting': 'The configuration exceeds the supported nesting depth.',
  'error.unwritableValue': 'A {type} value cannot be written to this file format.',
  'error.io': 'Could not access {path} ({code}).',
  'error.backupCleanup': 'Removed {removed} backup(s); {failed} backup(s) could not be removed.',
  'error.backupCleanupRetry': 'Fix access to the remaining paths, then go back and retry Clear ccset backups.',
  'error.rollbackFailed': 'The rollback also failed: {message}',
  'error.unexpected': 'Unexpected failure ({detail}).',
  'error.unsupportedCodec': 'Unsupported serialization format ({codec}).',
  'error.unknownAgent': 'Unknown agent: {id}.',
  'error.screenTitle': 'Action failed',
  'error.screenHint': 'Nothing you typed was lost — go back and try again.',

  /* --------------------------------------------------------------- message */
  'message.continue': 'enter to continue · esc back',

  /* ------------------------------------------------------------------- cli */
  'cli.description': 'Generate and edit coding-agent settings files.',
  'cli.agentOption': 'agent to configure',
  'cli.notTty':
    'ccset is interactive and needs a terminal. Run it directly rather than through a pipe or a CI job.',
  'cli.changed': 'Changed: {changed}',
  'cli.dryRunTitle': 'Dry run — nothing was written',
  'cli.warning': 'Warning: {message}',
  'cli.parseFailure': 'Could not parse {path} ({detail}).',
  'cli.partialCommit':
    'The operation stopped partway. These paths were already written: {paths}',

  /* ------------------------------------------------------- cli usage rules */
  'cli.usage.missingAgent': 'A command needs an explicit agent: ccset --agent <id> <command>.',
  'cli.usage.unknownCommand': 'Unknown command: {command}.',
  'cli.usage.unknownOption': 'Unknown option: {option}.',
  'cli.usage.missingValue': 'Option {option} needs a value.',
  'cli.usage.flagValue': 'Option {option} takes no value.',
  'cli.usage.duplicateOption': 'Option {option} was given more than once.',
  'cli.usage.emptyValue':
    'Option {option} cannot be empty. To remove a setting, use --unset instead.',
  'cli.usage.invalidChoice': 'Option {option} expects one of: {choices} (got {value}).',
  'cli.usage.notInteger': 'Option {option} needs a whole number (got {value}).',
  'cli.usage.unexpectedArgument': 'Unexpected argument: {value}.',
  'cli.usage.missingProviderId': 'This command needs a provider id.',
  'cli.usage.unknownField': 'Unknown field for --unset: {field}.',
  'cli.usage.notUnsettable': 'Field {field} does not support --unset.',
  'cli.usage.unsetConflict': 'Field {field} cannot be both set and unset.',
  'cli.usage.emptyPatch': 'Nothing to change: supply at least one field.',
  'cli.usage.replaceInvalidUnsupported': '--replace-invalid is not accepted by this command.',
  'cli.usage.dryRunUnsupported': '--dry-run is not accepted by this command.',
  'cli.usage.noSecretAccepted': 'This command does not accept a secret.',
  'cli.usage.secretSourceConflict': 'Use either CCSET_TOKEN or --token-stdin, not both.',

  /* ----------------------------------------------------------- cli secrets */
  'cli.secret.tooLarge': 'The secret is larger than 64 KiB.',
  'cli.secret.ttyInput': 'For safety, --token-stdin requires piped input and cannot read from an interactive terminal.',
  'cli.secret.notUtf8': 'The secret is not valid UTF-8.',
  'cli.secret.containsNul': 'The secret contains a NUL byte.',
  'cli.secret.multiLine': 'The secret must be a single line.',
  'cli.secret.empty': 'The secret is empty.',
  'cli.secret.padded': 'The secret must not start or end with whitespace.',

  'error.unsupportedCommand': 'The {agent} agent does not serve the {operation} command.',
}
