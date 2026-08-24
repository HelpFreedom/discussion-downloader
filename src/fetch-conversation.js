// SPDX-License-Identifier: GPL-3.0-or-later
// Discussion Downloader — сохранение диалогов claude.ai в Markdown
// Copyright (C) 2026 Black Triangle

/**
 * Функция, которую popup внедряет во вкладку claude.ai через chrome.scripting.
 *
 * Важно: тело сериализуется и выполняется в контексте страницы, поэтому оно
 * не должно ссылаться на что-либо из области видимости модуля — все константы
 * и помощники объявлены внутри.
 *
 * Запрос выполняется именно со страницы, а не из popup: тогда он same-origin,
 * сессионные cookie уходят автоматически и CORS не мешает.
 *
 * Ошибки возвращаются значениями, а не бросаются: исключение внутри
 * executeScript теряет сообщение по пути обратно в popup.
 */
export function fetchConversation() {
  const CHAT_PATH = /\/chat\/([0-9a-f-]{36})/i;
  const ROOT_SENTINEL = '00000000-0000-4000-8000-000000000000';

  async function getJson(url) {
    const response = await fetch(url, {
      credentials: 'include',
      headers: { accept: 'application/json' },
    });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: await response.json() };
  }

  /**
   * Из дерева со всеми ветками собирает одну линейную цепочку.
   *
   * Активную ветку API называет напрямую — current_leaf_message_uuid; проход
   * от неё вверх по parent_message_uuid даёт ровно то, что видит пользователь.
   * Если поля нет, откатываемся к эвристике «последняя созданная регенерация».
   */
  function linearize(messages, leafUuid) {
    const byUuid = new Map(messages.map((message) => [message.uuid, message]));

    if (leafUuid && byUuid.has(leafUuid)) {
      const chain = [];
      const seen = new Set();
      let current = byUuid.get(leafUuid);
      while (current && !seen.has(current.uuid)) {
        seen.add(current.uuid);
        chain.push(current);
        current = byUuid.get(current.parent_message_uuid);
      }
      return chain.reverse();
    }

    const children = new Map();
    let root = null;
    for (const message of messages) {
      const parent = message.parent_message_uuid;
      if (!parent || parent === ROOT_SENTINEL || !byUuid.has(parent)) {
        if (!root || Date.parse(message.created_at) < Date.parse(root.created_at)) root = message;
        continue;
      }
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(message);
    }

    const chain = [];
    const seen = new Set();
    let current = root;
    while (current && !seen.has(current.uuid)) {
      seen.add(current.uuid);
      chain.push(current);
      const next = children.get(current.uuid) || [];
      current = next.sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)).pop();
    }
    return chain;
  }

  async function run() {
    const match = location.pathname.match(CHAT_PATH);
    if (!match) return { ok: false, error: 'not_a_chat' };
    const convId = match[1];

    const orgsResult = await getJson('/api/organizations');
    if (!orgsResult.ok) {
      if (orgsResult.status === 401 || orgsResult.status === 403) {
        return { ok: false, error: 'unauthorized' };
      }
      return { ok: false, error: 'http', status: orgsResult.status };
    }

    const payload = orgsResult.data;
    const orgs = Array.isArray(payload) ? payload : payload?.organizations ?? [];
    const orgIds = orgs.map((org) => org?.uuid).filter(Boolean);
    if (orgIds.length === 0) return { ok: false, error: 'no_org' };

    let lastStatus = null;
    // Организаций у аккаунта может быть несколько — диалог лежит только в одной.
    for (const orgId of orgIds) {
      const base = `/api/organizations/${orgId}/chat_conversations/${convId}`;
      const query = 'rendering_mode=messages&render_all_tools=true';

      // Линейная ветка — ровно то, что видит пользователь.
      let result = await getJson(`${base}?tree=False&${query}`);

      if (result.ok && !(result.data?.chat_messages?.length > 0)) {
        // Пусто — возможно, аккаунту отдаётся только древовидный ответ.
        const tree = await getJson(`${base}?tree=True&${query}`);
        if (tree.ok && tree.data?.chat_messages?.length > 0) {
          result = {
            ok: true,
            data: {
              ...tree.data,
              chat_messages: linearize(tree.data.chat_messages, tree.data.current_leaf_message_uuid),
            },
          };
        }
      }

      if (result.ok) return { ok: true, conv: result.data };

      lastStatus = result.status;
      if (lastStatus === 401 || lastStatus === 403) return { ok: false, error: 'unauthorized' };
      if (lastStatus !== 404) break; // 404 у чужой организации — пробуем следующую
    }

    return { ok: false, error: 'http', status: lastStatus };
  }

  return run().catch((err) => ({ ok: false, error: 'network', message: String(err && err.message) }));
}
