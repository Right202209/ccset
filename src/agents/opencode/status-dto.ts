import { countBackups, countPartialBackups } from '../../core/backup.js'
import { readConfigFile } from '../../core/config-file.js'
import { JsonParseError } from '../../core/errors.js'
import { fileExists, isPlainObject, readMode } from '../../core/json-file.js'
import { countUnmanagedKeys, getPath } from '../../core/merge.js'
import { displayUrl, safeUrlValue } from '../../core/url-safety.js'
import type { Finding, KeyedStatusSection, StatusGlance } from '../../operations/types.js'
import { backupsSection, type BackupsSummary } from '../../operations/status-sections.js'
import { statusGlanceActions } from '../../operations/status-glance.js'
import type { JsonObject, JsonValue } from '../../types.js'
import {
  GLOBAL_FIELDS,
  MANAGED_GLOBAL_PATHS,
  providerApiKeyPath,
  providerBaseUrlPath,
  providerNamePath,
  providerNpmPath,
  SECRET_FIELD_IDS,
} from './manifest.js'
import { backupsDir, opencodeConfigPath, opencodeTarget } from './paths.js'
import { providerListFrom, type ProviderRecord } from './providers.js'

/**
 * The raw status payload for opencode, secret-free and machine-readable: the
 * managed config document, the provider blocks inside it, a legacy `.json`
 * sitting beside a managed `.jsonc`, and the backup counts. The TUI keeps its
 * own translated view of the same loaders; this DTO is what the operation
 * seam and JSON output carry.
 */

export interface OpencodeConfigStatus {
  path: string
  exists: boolean
  mode?: string
  parsed: boolean
  position?: string
  managed?: Record<string, JsonValue | undefined>
  unmanagedKeys?: number
}

export interface OpencodeProviderStatus {
  id: string
  managed?: Record<string, JsonValue | undefined>
  apiKeyPresent?: boolean
  unmanagedKeys?: number
  noBaseUrl?: boolean
}

export interface OpencodeStatusDto {
  config: OpencodeConfigStatus
  providers: OpencodeProviderStatus[]
  /** Set only when a legacy opencode.json sits beside the managed .jsonc. */
  legacyJson?: { path: string }
  backups: BackupsSummary
}

function managedValues(data: JsonObject): Record<string, JsonValue | undefined> {
  const managed: Record<string, JsonValue | undefined> = {}
  for (const field of GLOBAL_FIELDS) {
    if (field.path === undefined) continue
    managed[field.id] = getPath(data, field.path)
  }
  return managed
}

function withoutSecrets(
  managed: Record<string, JsonValue | undefined>,
): Record<string, JsonValue | undefined> {
  // The manifest derives this set from the field types, so the "machine
  // readable, secret-free" invariant follows the manifest instead of a
  // hand-maintained copy of it.
  const safe = { ...managed }
  for (const id of SECRET_FIELD_IDS) delete safe[id]
  return safe
}

function toProviderStatus(data: JsonObject, record: ProviderRecord): OpencodeProviderStatus {
  const managed: Record<string, JsonValue | undefined> = {
    displayName: getPath(data, providerNamePath(record.id)),
    npm: getPath(data, providerNpmPath(record.id)),
    baseUrl: safeUrlValue(getPath(data, providerBaseUrlPath(record.id))),
    models: record.models,
  }
  return {
    id: record.id,
    managed: withoutSecrets(managed),
    apiKeyPresent: getPath(data, providerApiKeyPath(record.id)) !== undefined,
    unmanagedKeys: record.unmanagedKeys,
    noBaseUrl: record.baseUrl.length === 0,
  }
}

export function opencodeStatusFindings(dto: OpencodeStatusDto): {
  warnings: Finding[]
  errors: Finding[]
} {
  const warnings: Finding[] = []
  const errors: Finding[] = []
  if (dto.config.exists && !dto.config.parsed) {
    errors.push({
      code: 'cli.parseFailure',
      params: { path: dto.config.path, detail: dto.config.position ?? '' },
    })
  }
  for (const provider of dto.providers) {
    if (provider.noBaseUrl) {
      warnings.push({ code: 'opencode.warning.noBaseUrl', params: { name: provider.id } })
    }
  }
  return { warnings, errors }
}

/** Reads everything, writes nothing. */
export async function readOpencodeStatus(ctx: { home: string }): Promise<OpencodeStatusDto> {
  const target = await opencodeTarget(ctx.home)
  const legacyPath = opencodeConfigPath(ctx.home)
  const backupsDirPath = backupsDir(ctx.home)
  const [count, partials, legacyPresent] = await Promise.all([
    countBackups(backupsDirPath),
    countPartialBackups(backupsDirPath),
    target.codec === 'jsonc' ? fileExists(legacyPath) : Promise.resolve(false),
  ])
  const backups = { path: backupsDirPath, count, partials }
  const legacyJson = legacyPresent ? { path: legacyPath } : undefined
  try {
    // One read feeds both views: deriving the provider list from the same
    // snapshot keeps the two sections from disagreeing about the file.
    const config = await readConfigFile(target)
    const list = providerListFrom(config)
    return {
      config: {
        path: target.path,
        exists: config.exists,
        mode: config.exists ? await readMode(target.path) : undefined,
        parsed: true,
        managed: managedValues(config.data),
        unmanagedKeys: countUnmanagedKeys(config.data, MANAGED_GLOBAL_PATHS),
      },
      providers: list.records.map((record) => toProviderStatus(config.data, record)),
      legacyJson,
      backups,
    }
  } catch (err) {
    if (!(err instanceof JsonParseError)) throw err
    return {
      config: {
        path: target.path,
        exists: true,
        mode: await readMode(target.path),
        parsed: false,
        position: String(err.params['position'] ?? ''),
      },
      providers: [],
      legacyJson,
      backups,
    }
  }
}

type Line = KeyedStatusSection['lines'][number]

function lineOf(id: string, labelKey: string, managed: Record<string, JsonValue | undefined>): Line {
  const value = managed[id]
  if (value === undefined) return { labelKey, valueKey: 'status.unset' }
  return {
    labelKey,
    value: Array.isArray(value) ? value.join(', ') : displayUrl(String(value)),
  }
}

function modelLine(managed: Record<string, JsonValue | undefined>): Line {
  const models = managed['models']
  const ids = Array.isArray(models)
    ? models.map((model) => String(model))
    : isPlainObject(models) ? Object.keys(models).sort() : []
  return ids.length === 0
    ? { labelKey: 'opencode.field.models', valueKey: 'status.unset' }
    : { labelKey: 'opencode.field.models', value: ids.join(', ') }
}

function providerSection(provider: OpencodeProviderStatus): KeyedStatusSection {
  const managed = provider.managed ?? {}
  return {
    titleKey: 'status.providerTitle',
    titleParams: { name: provider.id },
    lines: [
      lineOf('displayName', 'opencode.field.displayName', managed),
      lineOf('baseUrl', 'field.baseUrl', managed),
      {
        labelKey: 'opencode.field.apiKey',
        valueKey: provider.apiKeyPresent ? 'status.present' : 'status.absent',
      },
      lineOf('npm', 'opencode.field.npm', managed),
      modelLine(managed),
    ],
    noteKey: provider.noBaseUrl ? 'opencode.status.noBaseUrl' : undefined,
  }
}

/** The agent's own keyed rendering of its DTO for the human report. */
export function presentOpencodeStatus(dto: OpencodeStatusDto): KeyedStatusSection[] {
  const lines: Line[] = [{ labelKey: 'status.path', value: dto.config.path }]
  if (dto.config.exists) {
    lines.push({ labelKey: 'status.mode', value: dto.config.mode })
    if (!dto.config.parsed) {
      lines.push({ labelKey: 'status.error', valueKey: 'status.unreadable', tone: 'error' })
    } else {
      const managed = dto.config.managed ?? {}
      lines.push(lineOf('model', 'field.globalModel', managed))
      lines.push(lineOf('smallModel', 'opencode.field.smallModel', managed))
      lines.push(lineOf('share', 'opencode.field.share', managed))
      lines.push(lineOf('autoupdate', 'opencode.field.autoupdate', managed))
      lines.push(lineOf('username', 'opencode.field.username', managed))
      lines.push(lineOf('disabledProviders', 'opencode.field.disabledProviders', managed))
    }
  } else {
    lines.push({ labelKey: 'status.present', valueKey: 'status.absent', tone: 'warn' })
  }
  const global: KeyedStatusSection = {
    titleKey: 'status.globalTitle',
    lines,
    noteKey:
      dto.config.exists && dto.config.parsed
        ? 'status.unmanagedNote'
        : undefined,
    noteParams: { count: String(dto.config.unmanagedKeys ?? 0) },
  }
  const sections: KeyedStatusSection[] = [global]
  if (dto.providers.length === 0) {
    sections.push({ titleKey: 'status.providersTitle', lines: [], noteKey: 'opencode.status.noProviders' })
  }
  for (const provider of dto.providers) sections.push(providerSection(provider))
  if (dto.legacyJson !== undefined) {
    sections.push({
      titleKey: 'opencode.status.legacyJsonTitle',
      lines: [{ labelKey: 'status.path', value: dto.legacyJson.path, tone: 'warn' }],
      noteKey: 'opencode.status.legacyJsonNote',
    })
  }
  sections.push(backupsSection(dto.backups))
  return sections
}

export function presentOpencodeGlance(dto: OpencodeStatusDto): StatusGlance {
  const findings = opencodeStatusFindings(dto)
  return {
    summary: [
      { labelKey: 'field.globalModel', value: String(dto.config.managed?.['model'] ?? ''), valueKey: dto.config.managed?.['model'] === undefined ? 'status.unset' : undefined },
      { labelKey: 'glance.providers', value: String(dto.providers.length) },
      { labelKey: 'glance.backups', value: String(dto.backups.count) },
    ],
    actions: statusGlanceActions({
      path: dto.config.path,
      mode: dto.config.mode,
      unmanagedKeys: dto.config.unmanagedKeys ?? 0,
      providers: dto.providers.map((provider) => provider.id),
      warningCount: findings.warnings.length,
      errorCount: findings.errors.length,
    }),
  }
}
