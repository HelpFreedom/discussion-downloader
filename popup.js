// SPDX-License-Identifier: GPL-3.0-or-later
// Discussion Downloader — сохранение диалогов claude.ai в Markdown
// Copyright (C) 2026 Black Triangle

import { fetchConversation } from './src/fetch-conversation.js';
import { toMarkdown } from './src/to-markdown.js';
import { makeFilename } from './src/filename.js';

import { fetchChatGPT } from './src/fetch-chatgpt.js';

const CHATGPT_URL = /^https:\/\/chatgpt\.com\/(?:g\/[^/?#]+\/)?c\/[\w-]+\/?(?:[?#]|$)/;
const CHAT_URL = /^https:\/\/claude\.ai\/chat\/[0-9a-f-]{36}/i;

const ERROR_TEXT = {
  not_a_chat: 'Откройте страницу диалога и повторите попытку.',
  unauthorized: 'Проверьте вход в аккаунт и обновите страницу.',
  no_org: 'Не удалось определить организацию claude.ai.',
  invalid_tree: 'Не удалось восстановить историю диалога ChatGPT.',
  network: 'Запрос к сайту не прошёл — проверьте соединение.',
};

const el = {
  status: document.getElementById('status'),
  meta: document.getElementById('meta'),
  title: document.getElementById('chat-title'),
  count: document.getElementById('chat-count'),
  button: document.getElementById('download'),
  error: document.getElementById('error'),
};

let conversation = null;
let sourceUrl = '';

/** «1 сообщение» / «2 сообщения» / «5 сообщений». */
function pluralMessages(n) {
  const tens = n % 100;
  const ones = n % 10;
  if (tens >= 11 && tens <= 14) return `${n} сообщений`;
  if (ones === 1) return `${n} сообщение`;
  if (ones >= 2 && ones <= 4) return `${n} сообщения`;
  return `${n} сообщений`;
}

function showStatus(text) {
  el.status.textContent = text;
  el.status.hidden = false;
}

function showError(text) {
  el.status.hidden = true;
  el.error.textContent = text;
  el.error.hidden = false;
}

function describeError(result) {
  if (result.error === 'http') {
    return `Сайт вернул ошибку ${result.status ?? '(без кода)'}.`;
  }
  return ERROR_TEXT[result.error] ?? 'Не удалось прочитать диалог.';
}

function download() {
  const markdown = toMarkdown(conversation, sourceUrl);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = makeFilename(conversation.name, conversation.uuid);
  document.body.append(link);
  link.click();
  link.remove();

  // Popup может закрыться раньше — освобождаем с запасом, но не мгновенно.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  const isChatGPT = CHATGPT_URL.test(tab?.url);
  if (!isChatGPT && !CHAT_URL.test(tab?.url)) {
    showStatus('Откройте страницу диалога на claude.ai/chat/… или chatgpt.com/c/…');
    return;
  }

  sourceUrl = tab.url.split(/[?#]/)[0];
  showStatus('Читаем диалог…');

  let frames;
  try {
    frames = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: isChatGPT ? fetchChatGPT : fetchConversation, args: isChatGPT ? [new URL(tab.url).pathname] : [] });
  } catch (err) {
    showError(`Нет доступа к вкладке: ${err.message}`);
    return;
  }

  const result = frames?.[0]?.result;
  if (!result) {
    showError('Страница не ответила. Обновите вкладку и попробуйте снова.');
    return;
  }
  if (!result.ok) {
    showError(describeError(result));
    return;
  }

  conversation = result.conv;
  const count = conversation.chat_messages?.length ?? 0;

  el.status.hidden = true;
  el.title.textContent = (conversation.name || '').trim() || 'Без названия';
  el.count.textContent = pluralMessages(count);
  el.meta.hidden = false;
  el.button.disabled = count === 0;
  if (count === 0) showError('В этом диалоге нет сообщений.');
}

el.button.addEventListener('click', download);
init();
