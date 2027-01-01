# Changelog

Все заметные изменения проекта документируются в этом файле.

Формат основан на [Keep a Changelog](https://keepachangelog.com/ru/1.0.0/),
проект придерживается [Semantic Versioning](https://semver.org/lang/ru/).

## [Unreleased]

## [0.1.1] - 2027-01-01

### Added

- Конфигурация Dependabot для npm и GitHub Actions (`.github/dependabot.yml`).
- `.nvmrc` с Node.js 22 (согласовано с `engines` и CI).
- `CHANGELOG.md` в формате Keep a Changelog (RU) и ссылка на него в README.

### Changed

- GitHub Actions workflow обновлён до актуальных стабильных мажоров: `actions/checkout@v7` и `actions/setup-node@v7` (без warning про Node.js 20).
- Прочие мелкие infra-улучшения.

## [0.1.0] - 2027-01-01

### Added

- Первый публичный релиз: справочник персонажей с профилем, лучшим оружием и альтернативами, сетами артефактов и статами.
- Поиск (trim, регистр, ё→е, ранжирование) и фильтры по стихии и типу оружия.
- Mobile drawer-сайдбар (<768px) и deeplink `?char=<id>` с pushState-историей.
- API (`/api/characters`, `/api/characters/:id`, `/api/weapons`, `/api/artifacts`) и liveness-эндпоинт `GET /health`.
- Валидация данных zod-схемами и семантическим валидатором (`yarn validate:data`).
- Тесты Vitest (server + client) и Playwright E2E smoke (Chromium).
- CI: typecheck, lint, format, test, build, validate:data, E2E.
- MIT-лицензия (`LICENSE`) и дисклеймер в README.
