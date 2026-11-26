// SPDX-License-Identifier: GPL-3.0-or-later

// Chrome сериализует эту функцию целиком при внедрении во вкладку.
export async function fetchChatGPT(expectedPath) {
  const match = location.pathname.match(/^\/(?:g\/[^/]+\/)?c\/([\w-]+)\/?$/);
  if (location.origin !== 'https://chatgpt.com' || location.pathname !== expectedPath || !match) {
    return { ok: false, error: 'not_a_chat' };
  }

  function failure(status) {
    return { ok: false, error: status === 401 || status === 403 ? 'unauthorized' : 'http', status };
  }

  function timestamp(seconds) {
    const date = new Date(seconds * 1000);
    return typeof seconds === 'number' && Number.isFinite(date.getTime()) ? date.toISOString() : '';
  }

  try {
    const session = await fetch('/api/auth/session', { redirect: 'error', cache: 'no-store' });
    if (!session.ok) return failure(session.status);
    const { accessToken } = await session.json();
    if (!accessToken) return { ok: false, error: 'unauthorized' };

    const response = await fetch('/backend-api/conversation/' + match[1], {
      headers: { Authorization: 'Bearer ' + accessToken },
      redirect: 'error',
    });
    if (!response.ok) return failure(response.status);
    const data = await response.json();
    const messages = [];
    const seen = new Set();
    let id = data.current_node;
    if (!id) return { ok: false, error: 'invalid_tree' };
    while (id) {
      const node = data.mapping?.[id];
      if (!node || seen.has(id)) return { ok: false, error: 'invalid_tree' };
      seen.add(id);
      id = node.parent;
      const m = node.message;
      const role = m?.author?.role;
      if (!['user', 'assistant'].includes(role) || m.metadata?.is_visually_hidden_from_conversation ||
          (m.recipient && m.recipient !== 'all')) continue;
      if (!['text', 'multimodal_text'].includes(m.content?.content_type)) continue;
      const text = m.content.parts.filter(part => typeof part === 'string').join('\n\n');
      if (text.trim()) messages.push({ sender: role === 'user' ? 'human' : 'assistant',
        text, created_at: timestamp(m.create_time) });
    }

    return { ok: true, conv: { uuid: match[1], name: data.title, provider: 'chatgpt',
      created_at: timestamp(data.create_time), chat_messages: messages.reverse().map((m, index) => ({ ...m, index })) } };
  } catch {
    return { ok: false, error: 'network' };
  }
}
