# Installation and usage

[🇷🇺 Русский](INSTALL.md) · 🇬🇧 **English**

Step-by-step instructions. For the short version see [README.en.md](README.en.md#installation).

> **Note.** The extension's interface is in Russian. This guide gives the English name of every
> Chrome menu item, and quotes the extension's own Russian strings where you will see them.

## What you need

- **Chrome or Chromium 92 or newer.** Any Chromium-based browser works: Edge, Brave, Vivaldi,
  Opera, Yandex Browser.
- **A Claude or ChatGPT account** you are signed into in the same browser.
- Nothing else — no Node.js, no Python, no build step. Those are needed only for development.

## Step 1. Get the code

**With git:**

```bash
git clone https://github.com/HelpFreedom/discussion-downloader.git
```

**Or as a ZIP:** on the repository page click the green **Code** button →
**Download ZIP**, then unpack it.

Remember the path to the folder — you will need it in step 3. It must contain `manifest.json`;
if unpacking left you in a folder whose only content is another folder, the inner one is the
one you want.

> **Do not delete the folder after installing.** Chrome does not copy unpacked extensions;
> it loads the files from disk on every start. Deleting or moving the folder breaks the
> extension.

## Step 2. Open the extensions page

Type this in the address bar:

```
chrome://extensions
```

Turn on **Developer mode** with the toggle in the top-right corner. Without it the button in
the next step does not appear.

## Step 3. Load the extension

Click **Load unpacked** and select the folder from step 1 — the one containing `manifest.json`.

A card titled **Discussion Downloader**, version 1.0.0, appears in the list. If you get an
error instead, see [Troubleshooting](#troubleshooting).

## Step 4. Pin the icon

By default Chrome hides new extensions behind the puzzle-piece menu to the right of the
address bar. Click the puzzle piece, find **Discussion Downloader**, and click the pin next
to it.

Optional, but without it you will be hunting through that menu every time.

## Step 5. Check that it works

1. Open any of your conversations — a URL of the form `https://claude.ai/chat/…` / `https://chatgpt.com/c/…`.
2. Click the extension icon.
3. The popup should show the conversation title and the message count.
4. Click **Скачать .md** ("Download .md"). The file lands in your downloads folder.

That's it.

## Updating

```bash
cd discussion-downloader
git pull
```

Then open `chrome://extensions` and click the circular **Update** arrow on the extension's
card. If you installed from a ZIP, download the new archive and unpack it over the old folder.

## Uninstalling

On `chrome://extensions`, click **Remove** on the extension's card. Any `.md` files you
already downloaded stay where they are — the extension never touches them.

## Troubleshooting

### The button is disabled: «Откройте страницу диалога на claude.ai»

"Open a conversation page on claude.ai". The active tab is not a conversation. The extension
only works on URLs of the form `https://claude.ai/chat/<id>` or `https://chatgpt.com/c/<id>`. The chat list, the projects page
and the settings page do not qualify — open the conversation itself.

### «Войдите в claude.ai и обновите страницу»

"Sign in to claude.ai and reload the page". Your claude.ai session has expired, or you are not
signed in on this browser profile. Sign in on a normal tab, reload the conversation, try again.

The same message appears in incognito mode if the extension is not allowed to run there.

### «claude.ai вернул ошибку 404»

"claude.ai returned error 404". An uncommon case: the account has several organisations and
the conversation does not live in the first one. The extension walks through the organisations
automatically, so this error means the conversation was found in none of them. Check that the
link points at a conversation that still exists and opens normally in the browser.

### «Нет доступа к вкладке»

"No access to the tab". This happens when the tab was opened before the extension was
installed, or the page has not finished loading. Reload the tab (F5) and click the icon again.

### «Страница не ответила»

"The page did not respond". Reload the tab. If it keeps happening, claude.ai may have changed
its internal API — check the
[issues](https://github.com/HelpFreedom/discussion-downloader/issues).

### The extension will not load; Chrome reports a manifest error

Make sure you picked the folder that contains `manifest.json`, not the one above it and not
the archive itself. You can confirm with:

```bash
ls path/to/folder/manifest.json
```

### Nothing happens and there is no error

Open the popup's own console: **right-click** the extension icon → **Inspect popup**. Errors
show up in the Console tab. That text is exactly what to attach to an
[issue](https://github.com/HelpFreedom/discussion-downloader/issues).

## For developers

The converter tests need no browser:

```bash
node test/to-markdown.test.mjs   # or: npm test
```

Regenerating the icons (needs Python with Pillow):

```bash
python3 tools/make-icons.py
```

The architecture is described in [README.en.md](README.en.md#how-it-works).
