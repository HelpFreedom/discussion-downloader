// SPDX-License-Identifier: GPL-3.0-or-later
// Discussion Downloader — сохранение диалогов claude.ai в Markdown
// Copyright (C) 2026 Black Triangle

/**
 * Преобразование JSON диалога claude.ai в Markdown.
 *
 * Чистый модуль: не трогает DOM, сеть и глобальное состояние, поэтому
 * запускается как в popup расширения, так и в node (см. test/).
 */

const HUMAN_LABEL = '## 👤 Вы';
const ASSISTANT_LABEL = '## 🤖 Claude';
const SEPARATOR = '\n\n---\n\n';

/** Экранирует значение для двойных кавычек YAML. */
function yamlString(value) {
  return '"' + String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

/**
 * Форматирует ISO-дату как `YYYY-MM-DD HH:mm`.
 * Локаль sv-SE даёт ровно этот порядок и разделители.
 * @param {string} iso
 * @param {string} [timeZone] часовой пояс; по умолчанию — локальный
 */
export function formatTimestamp(iso, timeZone) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(date);
}

/** Упорядочивает сообщения так, как они идут в диалоге. */
function orderMessages(messages) {
  return messages.slice().sort((a, b) => {
    const ai = typeof a.index === 'number' ? a.index : null;
    const bi = typeof b.index === 'number' ? b.index : null;
    if (ai !== null && bi !== null && ai !== bi) return ai - bi;
    const at = Date.parse(a.created_at ?? '');
    const bt = Date.parse(b.created_at ?? '');
    if (!Number.isNaN(at) && !Number.isNaN(bt) && at !== bt) return at - bt;
    return 0;
  });
}

/**
 * Собирает текст одной реплики.
 *
 * Текст возвращается как есть — он уже в Markdown, экранирование сломало бы
 * блоки кода и списки. Блоки thinking / tool_use / tool_result пропускаются:
 * в v1 выгружается только текст реплик.
 */
function messageText(message) {
  const blocks = Array.isArray(message.content) ? message.content : null;

  if (!blocks) {
    return typeof message.text === 'string' ? message.text.trim() : '';
  }

  const parts = blocks
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text.trim())
    .filter(Boolean);

  if (parts.length > 0) return parts.join('\n\n');

  // Ответ целиком состоит из артефакта: без заглушки реплика молча пропала бы.
  const artifact = blocks.find(
    (block) => block && block.type === 'tool_use' && block.name === 'artifacts'
  );
  if (artifact) {
    const title = artifact.input?.title || 'без названия';
    return `> _[артефакт: ${title}]_`;
  }

  return typeof message.text === 'string' ? message.text.trim() : '';
}

/**
 * @param {object} conv ответ /api/organizations/{org}/chat_conversations/{id}
 * @param {string} sourceUrl URL страницы диалога
 * @param {{timeZone?: string, now?: Date}} [opts]
 * @returns {string} содержимое .md-файла
 */
export function toMarkdown(conv, sourceUrl, opts = {}) {
  const { timeZone, now = new Date() } = opts;
  const title = (conv.name || '').trim() || 'Без названия';
  const messages = orderMessages(Array.isArray(conv.chat_messages) ? conv.chat_messages : []);

  const assistantLabel = conv.provider === 'chatgpt' ? '## 🤖 ChatGPT' : ASSISTANT_LABEL;
  const rendered = [];
  for (const message of messages) {
    const text = messageText(message);
    if (!text) continue; // реплика без текстового содержимого — например, только служебный вызов
    const label = message.sender === 'human' ? HUMAN_LABEL : assistantLabel;
    const stamp = formatTimestamp(message.created_at, timeZone);
    rendered.push(stamp ? `${label}\n\n_${stamp}_\n\n${text}` : `${label}\n\n${text}`);
  }

  const frontmatter = [
    '---',
    `title: ${yamlString(title)}`,
    `source: ${yamlString(sourceUrl)}`,
    `conversation_id: ${yamlString(conv.uuid || '')}`,
  ];
  if (conv.model) frontmatter.push(`model: ${yamlString(conv.model)}`);
  if (conv.created_at) frontmatter.push(`created_at: ${yamlString(conv.created_at)}`);
  frontmatter.push(`exported_at: ${yamlString(now.toISOString())}`);
  frontmatter.push(`messages: ${rendered.length}`);
  frontmatter.push('---');

  const body = rendered.length > 0 ? rendered.join(SEPARATOR) : '_Диалог пуст._';

  return `${frontmatter.join('\n')}\n\n# ${title}\n\n${body}\n`;
}
