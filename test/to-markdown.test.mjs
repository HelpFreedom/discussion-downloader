// SPDX-License-Identifier: GPL-3.0-or-later
// Discussion Downloader — сохранение диалогов claude.ai в Markdown
// Copyright (C) 2026 Black Triangle

/**
 * Проверка конвертера без браузера: node test/to-markdown.test.mjs
 *
 * Часовой пояс и время экспорта передаются явно, поэтому результат
 * одинаков на любой машине.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { toMarkdown } from '../src/to-markdown.js';
import { makeFilename, slugify } from '../src/filename.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const SOURCE_URL = 'https://claude.ai/chat/0f1e2d3c-4b5a-4968-8776-655443322110';
const EXPORTED_AT = new Date('2026-08-24T12:00:00.000Z');

let failures = 0;

function check(name, actual, expected) {
  if (actual === expected) {
    console.log(`  ok  ${name}`);
    return;
  }
  failures += 1;
  console.log(`FAIL  ${name}\n      ожидалось: ${JSON.stringify(expected)}\n      получено:  ${JSON.stringify(actual)}`);
}

function checkText(name, actual, expected) {
  if (actual === expected) {
    console.log(`  ok  ${name}`);
    return;
  }
  failures += 1;
  console.log(`FAIL  ${name}`);
  const a = actual.split('\n');
  const b = expected.split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i] !== b[i]) {
      console.log(`      строка ${i + 1}\n      ожидалось: ${JSON.stringify(b[i])}\n      получено:  ${JSON.stringify(a[i])}`);
    }
  }
}

const conv = JSON.parse(fs.readFileSync(path.join(here, 'fixture.json'), 'utf8'));
const markdown = toMarkdown(conv, SOURCE_URL, { timeZone: 'UTC', now: EXPORTED_AT });

console.log('Конвертация фикстуры');
checkText('совпадает с test/expected.md', markdown, fs.readFileSync(path.join(here, 'expected.md'), 'utf8'));
check('кавычки в названии экранированы для YAML', markdown.includes('title: "Отладка \\"парсера\\" C:/logs"'), true);
check('блок thinking не попал в вывод', markdown.includes('Смотрю на трейс'), false);
check('артефакт отмечен заглушкой', markdown.includes('> _[артефакт: parser.py]_'), true);
check('реплика без текста пропущена (web_search)', markdown.includes('python encoding'), false);
check('плоское поле text прочитано', markdown.includes('Сделай отдельный модуль.'), true);
check('блок кода не повреждён', markdown.includes('```python\nopen(path, encoding="utf-8")\n```'), true);
check('счётчик учитывает только выведенные реплики', markdown.includes('messages: 5'), true);

console.log('\nПограничные случаи');
check(
  'пустой диалог',
  toMarkdown({ uuid: 'x', name: '', chat_messages: [] }, SOURCE_URL, { timeZone: 'UTC', now: EXPORTED_AT }).includes('_Диалог пуст._'),
  true
);
const ordered = toMarkdown(
  {
    uuid: 'x',
    name: 'n',
    chat_messages: [
      { sender: 'assistant', created_at: '2026-01-02T00:00:00Z', content: [{ type: 'text', text: 'второе' }] },
      { sender: 'human', created_at: '2026-01-01T00:00:00Z', content: [{ type: 'text', text: 'первое' }] },
    ],
  },
  SOURCE_URL,
  { timeZone: 'UTC', now: EXPORTED_AT }
);
check('«первое» идёт раньше «второго»', ordered.indexOf('первое') < ordered.indexOf('второе'), true);
check('автор человека подписан', ordered.includes('## 👤 Вы'), true);
check('автор ассистента подписан', ordered.includes('## 🤖 Claude'), true);

console.log('\nИмя файла');
check('запрещённые символы вычищены', slugify('a/b\\c:d*e?f"g<h>i|j'), 'a-b-c-d-e-f-g-h-i-j');
check(
  'название превращается в имя файла',
  makeFilename(conv.name, conv.uuid, EXPORTED_AT, 'UTC'),
  'Отладка-парсера-C-logs-2026-08-24.md'
);
check(
  'непригодное название заменяется на uuid',
  makeFilename('///', '0f1e2d3c-4b5a-4968', EXPORTED_AT, 'UTC'),
  'claude-chat-0f1e2d3c-2026-08-24.md'
);
check('длинное название обрезано', makeFilename('я'.repeat(200), 'u', EXPORTED_AT, 'UTC').length <= 94, true);

console.log(failures === 0 ? '\nВсе проверки пройдены.' : `\nПровалено проверок: ${failures}`);
process.exit(failures === 0 ? 0 : 1);
