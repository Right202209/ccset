/**
 * Simplified Chinese catalog, translated from en.ts and kept key-for-key
 * identical to it by verify:i18n-zh. Terminal folding passes a non-English
 * catalog through untouched (ui/terminal.ts), so CJK text reaches a Unicode
 * terminal as written and is never transliterated for a seven-bit one.
 */
import { commandMessages } from './command-messages.js'

export const zhHans: Record<string, string> = {
  ...commandMessages['zh-Hans'],
  /* ------------------------------------------------------------- app shell */
  'app.title': 'ccset',
  'app.tagline': '写入编码 Agent 的设置文件。是否启用由你决定。',
  'app.agent': 'Agent：{name}',
  'app.busy': '处理中…',
  'app.detectingAgents': '正在检测本地 Agent…',
  'app.busyConnecting': '正在连接 {host}…',
  'app.busyWriting': '正在写入 {path}…',
  'app.busyDeleting': '正在删除 {path}…',

  /* ------------------------------------------------------------------ menu */
  'menu.exit': '退出',
  'menu.changeAgent': '切换 Agent',
  'key.moveUp': '上移', 'key.moveDown': '下移', 'key.jump': '跳转', 'key.select': '选择', 'key.back': '返回',
  'key.change': '切换', 'key.next': '下一项', 'key.save': '保存', 'key.cancel': '取消', 'key.continue': '继续', 'key.choose': '选择', 'key.confirm': '确认',
  'menu.notDetected': '该 Agent 尚无配置 — ccset 会创建所需的文件。',
  'menu.noDetectedAgents': '未检测到受支持的本地 Agent。',
  'menu.noDetectedAgentsHint': '如需首次配置，请运行 ccset --agent <id>。',
  'menu.noAgentsTitle': '没有本地 Agent',
  'menu.agentTitle': '选择 Agent',

  /* ----------------------------------------------------------- side panels */
  'side.agentTitle': '当前 Agent',
  'side.noAgent': '尚未选择',
  'side.checking': '检测中…',
  'side.configFound': '已有配置',
  'side.configMissing': '尚无配置',
  'side.agentsFound': '本机检测到：{count}',
  'side.home': '主目录',
  'side.resultTitle': '最近结果',
  'side.noResult': '暂无',
  'side.configTitle': '配置摘要',
  'side.previewTitle': '预览',
  'side.warningsTitle': '{count} 条警告',
  'side.noWarnings': '没有警告',
  'side.more': '另有 {count} 项',
  'side.detailsTitle': '详情 · {count} 条警告',
  'side.urlOmitted': 'URL 已隐藏',
  'side.compactKey': '密钥',
  'side.compactModel': '模型',
  'side.compactUrl': '网址',
  'glance.providers': '提供商',
  'glance.providerNames': '名称',
  'glance.backups': '备份',
  'glance.issues': '问题',
  'glance.warnings': '警告',
  'glance.errors': '错误',
  'glance.unmanaged': '未管理的键',

  /* --------------------------------------------------------------- actions */
  'action.global': '全局设置',
  'action.providers': '提供商',
  'action.status': '状态',
  'action.statusDetail': '只读查看磁盘上的内容',
  'action.test': '测试连接',
  'action.testDetail': '可选的网络检查',
  'action.providerAdd': '添加提供商',
  'action.providerEdit': '编辑提供商：{name}',
  'action.providerEditDetail': '修改端点、凭据或模型',
  'action.providerDelete': '删除此提供商',
  'action.providerDeleteDetail': '先备份，再从磁盘上移除',
  'action.providerIgnore': '忽略此提供商',
  'action.providerIgnoreDetail': '在 ccset 中隐藏它 — 磁盘上不做任何改动',
  'action.providerUnignore': '不再忽略此提供商',
  'action.providerUnignoreDetail': '让它重新出现在提供商列表中',
  'action.showIgnored': '显示被忽略的提供商（{count}）',
  'action.showIgnoredDetail': '显示出来，以便再次使用或取消忽略',
  'action.hideIgnored': '隐藏被忽略的提供商',
  'action.hideIgnoredDetail': '重新把它们收起来',
  'provider.ignored': '已忽略',
  'action.clearBackups': '清除 ccset 备份',
  'action.clearBackupsDetail': '备份中可能仍存有已轮换的令牌',

  /* ---------------------------------------------------------------- fields */
  'field.globalModel': '模型',
  'field.providerName': '提供商名称',
  'field.baseUrl': '基础 URL',
  'field.token': '认证令牌',
  'field.providerModel': '模型',

  /* ------------------------------------------------------------------ help */

  /* --------------------------------------------------------------- choices */
  'choice.on': '开',
  'choice.off': '关',
  'choice.unmanaged': '不受管理',

  /* ------------------------------------------------------------------ form */
  'form.save': '保存',
  'form.cancel': '取消',
  'form.showAdvanced': '显示高级字段',
  'form.hideAdvanced': '隐藏高级字段',
  'form.help': '↑↓/tab 移动 · ←→/space 切换 · enter 下一项 · esc 取消 · * = 与磁盘不同',

  /* ----------------------------------------------------------------- hints */
  'hint.suggestions': '建议：{list}',
  'hint.empty': '（留空 — 省略该键）',
  'hint.toggle': '  ←→/space 切换',

  /* ------------------------------------------------------------------ list */
  'list.empty': '没有可显示的内容。',
  'list.count': '显示 {start}-{end}，共 {total} 项',

  /* ---------------------------------------------------------------- status */
  'status.globalTitle': '全局设置',
  'status.providersTitle': '提供商',
  'status.providerTitle': '提供商：{name}',
  'status.backupsTitle': 'ccset 备份',
  'status.path': '路径',
  'status.present': '存在',
  'status.absent': '不存在',
  'status.mode': '权限',
  'status.count': '文件数',
  'status.command': '启用命令',
  'status.error': '错误',
  'status.onboarding': '初始设置已完成',
  'status.yes': '是',
  'status.no': '否',
  'status.unset': '（未设置）',
  'status.disabled': '关',
  'status.unreadable': '无法读取',
  'status.parseError': '不是有效的 JSON（{detail}）。',
  'status.parseErrorToml': '不是有效的 TOML（{detail}）。',
  'status.readError': '无法读取。',
  'status.fixHint': '手动应用：{fix}',
  'status.unmanagedNote': '每次保存都会原样保留 {count} 个 ccset 不管理的键。',
  'status.backupsNote': '备份中可能仍含有你已轮换的令牌。',
  'status.partials': '未完成的副本',
  'status.partialsNote': '{count} 个未完成的备份副本中含有凭据；"清除 ccset 备份"会一并移除。',
  'status.help': '↑↓ 移动 · enter 选择 · esc 返回',

  /* ----------------------------------------------------------------- notes */
  'note.globalPath': '文件：{path}',
  'note.preserved': 'ccset 不管理的键会按磁盘上的原样保留。',
  'note.fixByHand': '手动修复该文件，或删除它后重新添加提供商。',

  /* ----------------------------------------------------------------- write */
  'write.globalSaved': '全局设置已保存',
  'write.providerSaved': '提供商已保存',
  'write.providerDeleted': '提供商已删除',
  'write.providerIgnored': '已忽略 {name} — ccset 不会再提供它。',
  'write.providerUnignored': '{name} 已重新提供。',
  'write.nothingRemoved': '没有删除任何内容 — 它已经不在了。',
  'write.path': '路径：{path}',
  'write.mode': '权限：{mode}',
  'write.backup': '备份：{path}',
  'write.noBackup': '备份：无（文件原先不存在）',
  'write.activate': '启用命令：',
  'write.backupsCleared': '已删除 {count} 个备份文件。',

  /* --------------------------------------------------------------- confirm */
  'confirm.clear': '删除这些备份',
  'confirm.clearBackups': '这将永久删除所有 ccset 备份，包括你可能还需要的设置副本。',
  'confirm.delete': '删除',
  'confirm.deleteProvider': '这会删除 {name}（{path}）。ccset 会先做备份。',
  'confirm.providerIgnore': 'ccset 将不再提供 {name}。配置仍留在磁盘上，其 Agent 也照常读取。',
  'confirm.providerUnignore': 'ccset 将重新提供 {name}。',
  'confirm.send': '发送请求',
  'confirm.testHost': '目标主机：{host}',
  'confirm.testToken': '发送的令牌：{token}',
  'confirm.testWarning': '这会把真实凭据发送到第三方主机。在你确认之前不会发送任何内容。',
  'confirm.testPlaintext': '目标是明文 http：令牌将不经加密地发送。',
  'confirm.freshTitle': '文件不是有效的 JSON',
  'confirm.freshTitleToml': '文件不是有效的 TOML',
  'confirm.freshExplain': 'ccset 不会静默覆盖它。继续会先备份该文件，再写入一个只包含此表单内容的新文件 — 损坏文件中的其他所有键都会丢失。',
  'confirm.fresh': '备份后重新开始',

  /* ---------------------------------------------------------------- prompt */
  'prompt.discardTitle': '未保存的修改',
  'prompt.discardLine': '此表单中有尚未写入磁盘的修改。',
  'prompt.discardConfirm': '放弃并返回',
  'prompt.stay': '继续编辑',

  /* ----------------------------------------------------------------- probe */
  'probe.host': '主机：{host}',
  'probe.status': '状态：{status}',
  'probe.noBody': '响应正文未经读取即被丢弃 — 它可能把令牌回显出来。',
  'probe.noTargets': '没有提供商文件带有可测试的 base URL。',
  'probe.ok': '可连接，令牌已被接受。',
  'probe.authRejected': '可连接，但令牌被拒绝。',
  'probe.notFound': '可连接，但 /v1/messages 不存在 — 请检查 base URL。',
  'probe.reachableBadRequest': '可连接且已通过认证；探测请求本身被拒绝（通常是模型名的问题）。',
  'probe.rateLimited': '可连接，但被限流。',
  'probe.serverError': '可连接，但提供商返回了服务器错误。',
  'probe.unexpectedStatus': '可连接；该状态码不在 ccset 的识别范围内。',
  'probe.redirectRefused': '提供商重定向了请求；ccset 未跟随重定向。',
  'probe.timeout': '在超时之前没有收到响应。',
  'probe.dns': '主机名无法解析。',
  'probe.refused': '连接被拒绝。',
  'probe.reset': '连接被重置。',
  'probe.tls': 'TLS 证书被拒绝。',
  'probe.networkError': '请求在收到响应前失败。',

  /* -------------------------------------------------------------- validate */
  'validate.required': '必填。',
  'validate.nameEmpty': '需要提供商名称。',
  'validate.namePathSeparator': '名称不能包含路径分隔符。',
  'validate.nameCharset': '只能使用字母、数字、- 和 _。',
  'validate.nameReserved': '保留名称 — 会与该 Agent 使用的名称冲突。',
  'validate.modelIdEmpty': '需要模型 ID。',
  'validate.modelIdCharset': '模型 ID 不能包含控制字符。',
  'validate.urlEmpty': '需要 base URL。',
  'validate.urlMalformed': '不是有效的 URL。',
  'validate.urlProtocol': '只允许 http:// 和 https://。',
  'validate.urlHost': 'URL 没有主机名。',
  'validate.notInteger': '只能是整数。',
  'validate.tooSmall': '低于 ccset 接受的最小值。',
  'validate.tooLarge': '超出了 ccset 接受的范围。',

  /* ----------------------------------------------------------------- warn */
  'warn.localePersistFailed': '无法将语言选择保存到 {path} — ccset 下次会再次询问。',

  /* ----------------------------------------------------------------- error */
  'error.permission': '权限被拒绝：{path}（需要 {mode}）。',
  'error.invalidJson': '不是有效的 JSON：{path}（{position}）。',
  'error.invalidToml': '不是有效的 TOML：{path}（{position}）。',
  'error.concurrentModification': '目标在读取后被修改，已拒绝覆盖：{path}。请重新运行以查看最新内容。',
  'error.renderedConfigInvalid': '拟议的更改会生成无效的 {format}：{path}（{position}）；未写入任何内容。',
  'error.tomlValueParent': '无法在 {key} 下添加 TOML 表，因为该键已经是一个值。',
  'error.prototypeKey': '配置键 {key} 无法安全读取或写入。',
  'error.configNesting': '配置嵌套深度超出支持范围。',
  'error.unwritableValue': '{type} 类型的值无法写入这种文件格式。',
  'error.io': '无法访问 {path}（{code}）。',
  'error.backupCleanup': '已删除 {removed} 个备份；{failed} 个备份无法删除。',
  'error.backupCleanupRetry': '请修复剩余路径的访问权限，然后返回重试清除 ccset 备份。',
  'error.rollbackFailed': '回滚也失败了：{message}',
  'error.unexpected': '意外失败（{detail}）。',
  'error.unsupportedCodec': '不支持的序列化格式（{codec}）。',
  'error.unknownAgent': '未知 Agent：{id}。',
  'error.screenTitle': '操作失败',
  'error.screenHint': '你输入的内容都没有丢失——返回后再试一次。',

  /* --------------------------------------------------------------- message */
  'message.continue': 'enter 继续 · esc 返回',

  /* ------------------------------------------------------------------- cli */
  'cli.description': '生成并编辑编码 Agent 的设置文件。',
  'cli.agentOption': '要配置的 Agent',
  'cli.notTty':
    'ccset 是交互式的，需要终端。请直接运行它，而不是通过管道或 CI 任务。',
  'cli.changed': '是否有更改：{changed}',
  'cli.dryRunTitle': '试运行 — 未写入任何内容',
  'cli.warning': '警告：{message}',
  'cli.parseFailure': '无法解析 {path}（{detail}）。',
  'cli.partialCommit': '操作中途停止。以下路径已被写入：{paths}',

  /* ------------------------------------------------------- cli usage rules */
  'cli.usage.missingAgent': '命令需要显式指定 Agent：ccset --agent <id> <command>。',
  'cli.usage.unknownCommand': '未知命令：{command}。',
  'cli.usage.unknownOption': '未知选项：{option}。',
  'cli.usage.missingValue': '选项 {option} 需要一个值。',
  'cli.usage.flagValue': '选项 {option} 不接受值。',
  'cli.usage.duplicateOption': '选项 {option} 被给了多次。',
  'cli.usage.emptyValue': '选项 {option} 不能为空。要移除设置请改用 --unset。',
  'cli.usage.invalidChoice': '选项 {option} 只接受：{choices}（得到 {value}）。',
  'cli.usage.notInteger': '选项 {option} 需要一个整数（得到 {value}）。',
  'cli.usage.unexpectedArgument': '多余的参数：{value}。',
  'cli.usage.missingProviderId': '此命令需要一个 provider id。',
  'cli.usage.unknownField': '--unset 的字段未知：{field}。',
  'cli.usage.notUnsettable': '字段 {field} 不支持 --unset。',
  'cli.usage.unsetConflict': '字段 {field} 不能同时设置和移除。',
  'cli.usage.emptyPatch': '没有要更改的内容：请至少提供一个字段。',
  'cli.usage.replaceInvalidUnsupported': '此命令不接受 --replace-invalid。',
  'cli.usage.dryRunUnsupported': '此命令不接受 --dry-run。',
  'cli.usage.noSecretAccepted': '此命令不接受密钥。',
  'cli.usage.secretSourceConflict': '请只使用 CCSET_TOKEN 或 --token-stdin 其中之一。',

  /* ----------------------------------------------------------- cli secrets */
  'cli.secret.tooLarge': '密钥超过 64 KiB。',
  'cli.secret.ttyInput': '为安全起见，--token-stdin 需要管道输入，不能从交互式终端读取。',
  'cli.secret.notUtf8': '密钥不是有效的 UTF-8。',
  'cli.secret.containsNul': '密钥包含 NUL 字节。',
  'cli.secret.multiLine': '密钥必须只有一行。',
  'cli.secret.empty': '密钥为空。',
  'cli.secret.padded': '密钥的开头或结尾不能有空白。',

  'error.unsupportedCommand': '{agent} 不支持 {operation} 命令。',
}
