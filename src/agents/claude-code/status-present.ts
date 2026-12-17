import type { KeyedLine, KeyedStatusSection, StatusGlance } from '../../operations/types.js'
import { backupsSection } from '../../operations/status-sections.js'
import { statusGlanceActions } from '../../operations/status-glance.js'
import { displayUrl } from '../../core/url-safety.js'
import type { JsonValue } from '../../types.js'
import { SWITCH_OFF, SWITCH_ON } from './constants.js'
import { GLOBAL_FIELDS, PROVIDER_FIELDS } from './manifest.js'
import { claudeStatusFindings, type ClaudeProviderStatus, type ClaudeStatusDto } from './status-dto.js'

/**
 * The agent's own keyed rendering of its status DTO for the human report.
 */

export function presentClaudeStatus(dto: ClaudeStatusDto): KeyedStatusSection[] {
  const sections: KeyedStatusSection[] = []
  sections.push(stateSection(dto))
  sections.push(globalSection(dto))
  if (dto.providers.length === 0) {
    sections.push({ titleKey: 'status.providersTitle', lines: [], noteKey: 'claudeCode.status.noProviders' })
  }
  for (const provider of dto.providers) sections.push(providerSection(provider))
  sections.push(backupsSection(dto.backups))
  return sections
}

export function presentClaudeGlance(dto: ClaudeStatusDto): StatusGlance {
  const findings = claudeStatusFindings(dto)
  const actions = statusGlanceActions({
    path: dto.global.path,
    mode: dto.global.mode,
    unmanagedKeys: dto.global.unmanagedKeys ?? 0,
    providers: dto.providers.map((provider) => provider.name),
    warningCount: findings.warnings.length,
    errorCount: findings.errors.length,
  })
  return {
    summary: [
      { labelKey: 'status.path', value: dto.global.path },
      { labelKey: 'status.present', valueKey: dto.global.exists ? 'status.yes' : 'status.no' },
      { labelKey: 'field.globalModel', value: String(dto.global.managed?.['model'] ?? ''), valueKey: dto.global.managed?.['model'] === undefined ? 'status.unset' : undefined },
      { labelKey: 'glance.providers', value: String(dto.providers.length) },
      { labelKey: 'glance.backups', value: String(dto.backups.count) },
    ],
    actions,
  }
}

function stateSection(dto: ClaudeStatusDto): KeyedStatusSection {
  const state = dto.state
  const lines: KeyedLineInput[] = [
    { labelKey: 'status.path', value: state.path },
  ]
  if (!state.exists) {
    lines.push({ labelKey: 'status.present', valueKey: 'status.absent' })
    return { titleKey: 'claudeCode.status.stateTitle', lines, noteKey: 'claudeCode.status.stateAbsentNote' }
  }
  lines.push({ labelKey: 'status.mode', value: state.mode })
  if (!state.parsed) {
    lines.push({ labelKey: 'status.onboarding', valueKey: 'status.unreadable', tone: 'error' })
    return { titleKey: 'claudeCode.status.stateTitle', lines }
  }
  lines.push({ labelKey: 'status.onboarding', valueKey: state.onboarded ? 'status.yes' : 'status.no' })
  return { titleKey: 'claudeCode.status.stateTitle', lines, noteKey: 'claudeCode.status.readOnlyNote' }
}

type KeyedLineInput = KeyedStatusSection['lines'][number]

function valueOf(id: string, managed: Record<string, JsonValue | undefined>): KeyedLineInput {
  const value = managed[id]
  if (value === undefined) return { labelKey: labelOf(id), valueKey: 'status.unset' }
  return {
    labelKey: labelOf(id),
    value: Array.isArray(value) ? value.map(String).join(', ') : displayUrl(String(value)),
  }
}

/** Field ids to label keys, taken from the manifest the fields are declared
 *  in; an id the manifest does not know degrades to the raw id, as before. */
const LABEL_KEYS: ReadonlyMap<string, string> = new Map(
  [...GLOBAL_FIELDS, ...PROVIDER_FIELDS].map((field) => [field.id, field.labelKey]),
)

function labelOf(fieldId: string): string {
  return LABEL_KEYS.get(fieldId) ?? fieldId
}

/** The three-way switch rendering one catalog key per state. */
function switchValueKey(value: JsonValue | undefined): string {
  if (value === SWITCH_ON) return 'choice.on'
  if (value === SWITCH_OFF) return 'choice.off'
  return 'choice.unmanaged'
}

function globalSection(dto: ClaudeStatusDto): KeyedStatusSection {
  const lines: KeyedLineInput[] = [{ labelKey: 'status.path', value: dto.global.path }]
  if (!dto.global.exists) {
    lines.push({ labelKey: 'status.present', valueKey: 'status.absent', tone: 'warn' })
    return { titleKey: 'status.globalTitle', lines }
  }
  lines.push({ labelKey: 'status.mode', value: dto.global.mode })
  if (!dto.global.parsed) {
    lines.push({ labelKey: 'status.error', valueKey: 'status.unreadable', tone: 'error' })
    return { titleKey: 'status.globalTitle', lines }
  }
  const managed = dto.global.managed ?? {}
  const proxyUrl = managed['proxyUrl']
  lines.push({
    labelKey: 'claudeCode.field.proxyEnabled',
    value: proxyUrl !== undefined ? displayUrl(String(proxyUrl)) : undefined,
    valueKey: proxyUrl !== undefined ? undefined : 'status.disabled',
  })
  lines.push(valueOf('model', managed))
  lines.push(valueOf('cleanupPeriodDays', managed))
  for (const id of ['disableNonessentialTraffic', 'attributionHeader', 'disableInstallationChecks', 'enableToolSearch']) {
    lines.push({
      labelKey: labelOf(id),
      valueKey: switchValueKey(managed[id]),
    })
  }
  return {
    titleKey: 'status.globalTitle',
    lines,
    noteKey: 'status.unmanagedNote',
    noteParams: { count: String(dto.global.unmanagedKeys ?? 0) },
  }
}

function providerSection(provider: ClaudeProviderStatus): KeyedStatusSection {
  const lines: KeyedLineInput[] = [{ labelKey: 'status.path', value: provider.path }]
  if (!provider.parsed) {
    lines.push({ labelKey: 'status.error', valueKey: 'status.unreadable', tone: 'error' })
    return { titleKey: 'status.providerTitle', titleParams: { name: provider.name }, lines }
  }
  const managed = provider.managed ?? {}
  lines.push(valueOf('baseUrl', managed))
  lines.push(valueOf('model', managed))
  lines.push({
    labelKey: 'field.token',
    valueKey: provider.tokenPresent ? 'status.present' : 'status.absent',
  })
  return {
    titleKey: 'status.providerTitle',
    titleParams: { name: provider.name },
    lines,
    noteKey: provider.managed?.['baseUrl'] === undefined ? 'claudeCode.status.noBaseUrl' : undefined,
  }
}
