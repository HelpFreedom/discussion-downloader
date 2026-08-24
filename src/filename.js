// SPDX-License-Identifier: GPL-3.0-or-later
// Discussion Downloader — сохранение диалогов claude.ai в Markdown
// Copyright (C) 2026 Black Triangle

/** Построение безопасного имени файла из названия диалога. */

const MAX_SLUG_LENGTH = 80;
// Запрещённые в именах файлов Windows/Chrome символы + управляющие.
const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;

/** Название диалога → часть имени файла. Пустой результат означает «нечего использовать». */
export function slugify(title) {
  return String(title ?? '')
    .replace(FORBIDDEN, ' ')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^[-.]+|[-.]+$/g, '');
}

/**
 * @param {string} title название диалога
 * @param {string} convId uuid диалога — запасной вариант, если название непригодно
 * @param {Date} [date] дата экспорта
 * @param {string} [timeZone] часовой пояс для даты в имени
 * @returns {string} например `Моя-беседа-2026-08-24.md`
 */
export function makeFilename(title, convId, date = new Date(), timeZone) {
  const slug = slugify(title) || `claude-chat-${String(convId ?? '').slice(0, 8) || 'export'}`;
  const day = new Intl.DateTimeFormat('sv-SE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(date);
  return `${slug}-${day}.md`;
}
