# История изменений · Changelog

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.1.0/),
проект придерживается [семантического версионирования](https://semver.org/lang/ru/).

## 1.1.0 — 2026-11-26

- Добавлен экспорт текста активной ветки ChatGPT в Markdown.
  · Added Markdown export of the active ChatGPT conversation branch.

## [1.0.0] — 2026-08-24

Первый выпуск. · First release.

### Добавлено · Added

- Выгрузка диалога claude.ai в Markdown одним кликом из окна расширения.
  · One-click Markdown export of a claude.ai conversation from the extension popup.
- YAML-заголовок: название, ссылка на источник, идентификатор, модель, даты, число сообщений.
  · YAML front matter: title, source link, id, model, dates, message count.
- Реплики подписаны авторами (`👤 Вы` / `🤖 Claude`) и снабжены временем.
  · Turns labelled by speaker and timestamped.
- Получение данных через внутренний API claude.ai вместо разбора DOM — выгружается диалог
  целиком независимо от длины.
  · Data taken from claude.ai's internal API instead of the DOM, so length does not matter.
- Точное определение активной ветки по `current_leaf_message_uuid` в древовидном ответе.
  · Exact active-branch resolution via `current_leaf_message_uuid` in tree responses.
- Перебор организаций аккаунта, если диалог лежит не в первой из них.
  · Fallback across the account's organisations when the conversation is not in the first.
- Безопасные имена файлов вида `Название-диалога-2026-08-24.md`.
  · Safe filenames of the form `Conversation-title-2026-08-24.md`.
- Тесты конвертера, работающие в Node без браузера.
  · Converter tests that run in Node without a browser.
- Документация на русском и английском.
  · Documentation in Russian and English.

[1.0.0]: https://github.com/HelpFreedom/discussion-downloader/releases/tag/v1.0.0
