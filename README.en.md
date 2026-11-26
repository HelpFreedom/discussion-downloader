# Discussion Downloader

A Chrome extension that saves your **Claude** and **ChatGPT** conversations as Markdown — one click, the whole thread, formatting intact.

[![License: GPL v3](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-brightgreen.svg)](manifest.json)
[![No dependencies](https://img.shields.io/badge/dependencies-none-lightgrey.svg)](package.json)

[🇷🇺 Русский](README.md) · 🇬🇧 **English**

> **Note on language.** Russian is this project's primary language: the extension's interface
> and its source comments are in Russian. This document is a full translation of
> [README.md](README.md) and is kept in sync with it.

---

## What it is

Open a conversation on claude.ai or chatgpt.com, click the extension icon, and get a `.md` file containing
the whole thread: a metadata header, every turn labelled by speaker, and code blocks, lists
and tables preserved exactly.

claude.ai has no built-in per-conversation Markdown export, and copying by hand loses both
the formatting and the order of messages.

### Features

- **The entire conversation.** Data comes from the current site's internal API rather than the page,
  so thread length does not matter — see [How it works](#how-it-works).
- **Lossless Markdown.** Message text is written verbatim; code blocks, lists and tables
  survive untouched.
- **YAML front matter.** Title, source link, model, dates and message count — ready for
  Obsidian, Logseq, or any notes app that reads front matter.
- **Sensible filenames.** `Conversation-title-2026-08-24.md`, with illegal characters stripped.
- **Minimal permissions.** Only `activeTab` and `scripting`. The extension has no standing
  access to your tabs.
- **Nothing to build.** No build step, no dependencies, no accounts — the code loads as is.

## Installation

The extension is not in the Chrome Web Store; you load it from a folder in three steps:

1. Download the repository and unpack it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the project folder.

Full step-by-step instructions, including troubleshooting, are in **[INSTALL.en.md](INSTALL.en.md)**.

## Usage

1. Open your conversation at `https://chatgpt.com/c/…` or `https://claude.ai/chat/…`.
2. Click the extension icon. The popup shows the conversation title and message count.
3. Click **Скачать .md** ("Download .md").

If the active tab is not a conversation — the chat list, for instance — the extension says so
and the button stays disabled.

## Output format

```markdown
---
title: "Conversation title"
source: "https://claude.ai/chat/…"
conversation_id: "…"
model: "claude-opus-5"
created_at: "2026-08-20T09:12:03.000000Z"
exported_at: "2026-08-24T12:00:00.000Z"
messages: 42
---

# Conversation title

## 👤 Вы

_2026-08-20 09:12_

your message

---

## 🤖 Claude

_2026-08-20 09:13_

the model's reply
```

Every turn is labelled by speaker and timestamped. `👤 Вы` is Russian for "You". Turns are
separated by `---`.

## How it works

For ChatGPT, the extension uses the current chatgpt.com session and follows parent links from `current_node` to collect text turns. Assistant replies are labelled “🤖 ChatGPT”.

For Claude, **data comes from claude.ai's internal API, not from the DOM.**
The message list on the page is virtualised — in a long conversation the older turns are
simply not present in the DOM, so any page scraper would return a truncated result.

```
popup.js  → chrome.tabs.query        confirm the tab is claude.ai/chat/<uuid>
          → chrome.scripting         inject src/fetch-conversation.js into the tab
                ↓ GET /api/organizations                              → orgId
                ↓ GET /api/organizations/{orgId}/chat_conversations/{convId}
          ← conversation JSON
          → src/to-markdown.js       JSON → Markdown
          → Blob + <a download>      save the file
```

The request runs **from the page**, not from the extension popup. That matters: from the page
it is same-origin, so session cookies are sent automatically and CORS is not involved.
From the popup (origin `chrome-extension://`) it would be a cross-site request, and cookies
marked `SameSite=Lax` would never reach claude.ai.

When the account is served the tree-shaped response containing every branch, the active branch
is resolved exactly — via the `current_leaf_message_uuid` field the API reports itself — rather
than by guesswork.

### Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Chrome manifest, Manifest V3 |
| `popup.html` · `popup.css` · `popup.js` | interface, orchestration, saving the file |
| `src/fetch-conversation.js` | code injected into the page: the API requests |
| `src/fetch-chatgpt.js` | fetch the active ChatGPT branch |
| `src/to-markdown.js` | JSON → Markdown, a pure function |
| `src/filename.js` | filename from the conversation title |
| `test/` | converter tests and fixture |
| `tools/make-icons.py` | regenerate the icons |

## Privacy and permissions

- The extension requests **only** `activeTab` and `scripting`. `activeTab` applies to a single
  tab and only after you click the icon yourself; the extension has no standing access to
  claude.ai or any other site.
- The `downloads` permission is not requested — the file is saved through an ordinary link.
- No analytics, no telemetry, no external calls. The only network requests go to the active site (claude.ai or chatgpt.com), where your conversation lives. Nothing leaves the browser.
- The fixture in `test/` is synthetic: no real conversations are stored in this repository.

## Development

No dependencies, no build. The converter is a pure function with no DOM and no network access,
so it is tested in Node without a browser:

```bash
node test/to-markdown.test.mjs   # or: npm test
```

Time zone and export time are passed into the converter explicitly, so the test produces the
same result on any machine. Icons can be regenerated when needed:

```bash
python3 tools/make-icons.py      # requires Pillow
```

## Limitations

- claude.ai's internal API is undocumented and may change at any time; if it does,
  `src/fetch-conversation.js` will need updating.
- Only the visible branch of a conversation is exported. Alternative branches left behind by
  regenerating a reply are not saved.
- Artifacts, model reasoning (thinking) and attachments are not exported. A reply consisting
  entirely of an artifact is marked with `> _[артефакт: title]_` so the turn does not vanish
  from the transcript silently. The extension points are the `tool_use` and `thinking` block
  handling in `src/to-markdown.js`.
- ChatGPT requires a conversation in your own account. Public `/share/…` links are unsupported.
- The interface is in Russian.

## Authors

See [AUTHORS.md](AUTHORS.md).

## License

Copyright (C) 2026 Black Triangle

This program is free software: you can redistribute it and/or modify it under the terms of
the GNU General Public License as published by the Free Software Foundation, either version 3
of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but **WITHOUT ANY WARRANTY**;
without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
See the GNU General Public License for more details.

The full license text is in the [LICENSE](LICENSE) file.
