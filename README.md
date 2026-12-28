# Genshin Cheatsheets

Справочник-шпаргалка по сборкам персонажей Genshin Impact: лучшее оружие и альтернативы, сеты артефактов, статы, заметки и (при наличии данных) команды, приоритет талантов и созвездия.

Приложение состоит из трёх workspace-пакетов:

- `client` — React 19 + Vite + Tailwind CSS v4;
- `server` — Express 5 API на TypeScript;
- `shared` — общие типы (`@shared/types`), без runtime-кода.

## Требования

- Node.js 22.13+ или 24+ (проверено на Node 22.17; минимальная версия задана в `engines` и требованиями Vitest/jsdom);
- Yarn 1 (workspaces).

## Быстрый старт

```bash
yarn install
cp .env.example .env   # опционально; в PowerShell: Copy-Item .env.example .env
yarn dev
```

- Клиент: http://localhost:5173
- API-сервер: http://localhost:5000
- Запросы `/api/*` из dev-клиента проксируются Vite на сервер. Порт берётся из `PORT` (по умолчанию `5000`) и в сервере, и в `client/vite.config.js`.

## Скрипты

| Команда                       | Что делает                                                     |
| ----------------------------- | -------------------------------------------------------------- |
| `yarn dev`                    | Запускает клиент и сервер одновременно (`concurrently`)        |
| `yarn dev:client`             | Только Vite dev-сервер                                         |
| `yarn dev:server`             | Только API-сервер через `tsx watch`                            |
| `yarn typecheck`              | Проверяет `shared` + `server` (`tsc -b`) и `client`            |
| `yarn lint`                   | ESLint для `client/**/*.{ts,tsx}`                              |
| `yarn format`                 | Форматирует проект Prettier                                    |
| `yarn format:check`           | Проверяет форматирование без изменений файлов                  |
| `yarn test`                   | Запускает Vitest в `server` и `client`                         |
| `yarn validate:data`          | Проверяет JSON-данные, ссылки и наличие изображений            |
| `yarn build`                  | Валидация данных → сборка сервера → typecheck и сборка клиента |
| `yarn workspace server start` | Запуск собранного сервера (`server/dist/index.js`)             |

`yarn build` создаёт `server/dist` и `client/dist`. В production сервер не раздаёт статику клиента: `client/dist` публикуется отдельно (статический хостинг или reverse proxy), а `server/dist` запускается как API-процесс.

## Переменные окружения

Файл `.env` лежит в корне проекта; его читают и сервер (`process.loadEnvFile`), и Vite (`envDir` в `vite.config.js`). В браузер попадают только переменные с префиксом `VITE_`.

| Переменная         | По умолчанию               | Назначение                                                                                                               |
| ------------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `PORT`             | `5000`                     | Порт API-сервера и цель Vite dev proxy                                                                                   |
| `CORS_ORIGIN`      | пусто                      | Разрешённые Origin для CORS через запятую. Пусто — CORS выключен; для Vite proxy и same-origin reverse proxy он не нужен |
| `NODE_ENV`         | `development`              | `production` отключает автоматическую перезагрузку JSON-данных                                                           |
| `VITE_API_URL`     | пусто                      | Базовый URL API для клиента (например, `https://api.example.com`). Пусто — относительные запросы `/api`                  |
| `API_PROXY_TARGET` | `http://localhost:${PORT}` | Явный адрес API для Vite dev proxy                                                                                       |

Если клиент и API находятся на разных Origin, укажите `CORS_ORIGIN` на сервере и `VITE_API_URL` при сборке клиента.

### Production-запуск

```bash
yarn build
# на сервере:
NODE_ENV=production PORT=5000 CORS_ORIGIN=https://app.example.com yarn workspace server start
```

В PowerShell переменные задаются через `$env:NODE_ENV = 'production'` и т.п. При сборке клиента с отдельным API: `VITE_API_URL=https://api.example.com yarn build`. Если API доступен по тому же Origin через reverse proxy, `VITE_API_URL` можно оставить пустым.

## Архитектура

```text
client/
  src/
    api.ts                  — fetch-обёртка и VITE_API_URL
    utils/
      characterFilters.ts   — поиск (trim, регистр, ё → е) и фильтры списка
    hooks/
      useGameData.ts        — загрузка справочников, отмена, повтор
      useCharacterDetails.ts — загрузка карточки по id с кэшем
    components/
      CharacterCard/        — профиль, оружие, артефакты, геймплей
      ui/                   — Tooltip, SafeImage, RarityStars, ErrorBoundary
    config/constants.ts     — конфигурация стихий/оружия и Tailwind-классов
    test/                   — setup и фикстуры компонентных тестов
server/
  data/                     — JSON-данные
  tests/                    — тесты валидатора и API (Vitest)
  src/
    config.ts               — env-конфиг (PORT, CORS_ORIGIN, NODE_ENV)
    app.ts                  — сборка Express-приложения и middleware
    index.ts                — запуск HTTP-сервера, graceful shutdown, dev watcher
    controllers/            — тонкие обработчики API
    routes/                 — маршруты /api
    services/
      dataService.ts        — загрузка, валидация, сборка API-модели, reload
      dataValidation.ts     — валидатор данных (используется сервером и скриптом)
      dataWatcher.ts        — перечитывание JSON в dev-режиме
    scripts/validateData.ts — CLI-валидатор
shared/
  types.ts                  — общие типы данных и API
```

### Обработка ошибок и данные

- При импорте `dataService` JSON читаются и валидируются один раз; при ошибке сервер завершается с понятным списком проблем (fail fast).
- В dev-режиме (`NODE_ENV !== 'production'`) `dataWatcher` следит за `server/data/*.json` и перечитывает данные после правок. Если новые данные невалидны, сервер логирует ошибку и продолжает работать со старыми данными.
- Ошибки маршрутов обрабатываются централизованным error-middleware: логируются в консоль, клиенту возвращается JSON `{ "message": "..." }`.
- Неизвестные `/api/*` маршруты и остальные несуществующие пути возвращают JSON 404.

## API

| Метод | Путь                  | Ответ                                                                                          |
| ----- | --------------------- | ---------------------------------------------------------------------------------------------- |
| `GET` | `/api/characters`     | `CharacterSummary[]` — список персонажей **без** блока `gameplay`                              |
| `GET` | `/api/characters/:id` | `Character` — полная карточка, включая `gameplay` с раскрытыми командами; `404` если не найден |
| `GET` | `/api/artifacts`      | `ArtifactsDict` — словарь артефактов по id                                                     |
| `GET` | `/api/weapons`        | `WeaponsDict` — словарь оружия по id                                                           |

Клиент получает список персонажей и справочники один раз, а при выборе персонажа запрашивает `/api/characters/:id`. Ответы кэшируются на клиенте по id; параллельные/устаревшие запросы отменяются через `AbortController`.

## Формат данных

Все файлы лежат в `server/data/`, изображения — в `client/public/images/...`.

- **`characters.json`** — массив `Character`: `id`, `name`, `element`, `weaponType`, `rarity` (4/5), `image`, `bestWeaponId`, `altWeaponIds`, `bestArtifactId`, `altArtifactId` (id или `null`), `mainStats` (`sands`/`goblet`/`circlet`), `subStats`, `notes`, опциональный `gameplay`.
- **`gameplay` в `characters.json`** хранит `teamIds` (ссылки на `teams.json`), `talents` (`name`, `priority`: `high|medium|low`, `desc`) и `constellations` (`level` 1–6, `desc`, `isKey`). Сервер при отдаче карточки подставляет полные объекты команд в `gameplay.teams`, поэтому клиентский контракт `Character` остаётся прежним.
- **`teams.json`** — словарь команд по id: `{ "title": "...", "characters": [{ "name", "image", "reason" }] }`.
- **`weapons.json`** — словарь оружия по id: `name`, `type` (`Catalyst|Sword|Claymore|Polearm|Bow`), `image`, `baseAtk` (числовая строка), `bonusStat`, `skillEffect`.
- **`artifacts.json`** — словарь артефактов по id: `name`, `image` (строка или кортеж из двух строк для сборок 2+2), `bonuses`: `[{ label, desc }]`.

Правила, которые проверяет `yarn validate:data`:

- структура и типы всех полей, допустимые стихии/типы оружия/приоритеты/уровни созвездий;
- уникальность id персонажей и существование всех ссылок на оружие, артефакты и команды;
- совместимость типа оружия с типом персонажа;
- наличие файлов изображений по путям `/images/...`;
- отсутствие дубликатов блоков `gameplay` и упоминаний других персонажей в талантах/созвездиях;
- отсутствие строки «Приоритет талантов» в `notes`, если у персонажа есть структурированный `gameplay.talents` (единый источник истины);
- уникальность значений `subStats` и `notes`, названий талантов, названий команд и имён участников (они используются как ключи списков в UI);
- единый формат статов: названия без `%` (`Процент от HP`, а не `HP%`) и десятичная точка в `bonusStat` (`22.1%`, а не `22,1%`).

Соглашения по данным и ассетам:

- имена файлов изображений в `client/public/images/` — только ASCII в нижнем регистре (например, `сlaymore.png` с кириллической `с` заменён на `claymore.png`);
- `silver_light` добавлен в альтернативы Весны, поэтому неиспользуемого оружия в данных не осталось;
- `sacrificer's_staff` (`baseAtk: "620"`, `Шанс крит. попадания 9.2%`) оставлен без изменений: значения соответствуют формату и проходят валидатор, но подтвердить их по внешнему источнику не удалось.

## Доступность и UI

- Тултипы рендерятся через портал в `document.body`, позиционируются `fixed` с flip/shift внутри viewport и работают с мыши, клавиатуры (focus, Escape) и тач-устройств (тап).
- Ошибки рендера ловит `ErrorBoundary` с кнопкой перезагрузки.
- У иконочных фильтров есть `aria-label`, `title` и `aria-pressed`; язык документа — `ru`.

## Тесты и CI

- `yarn test` запускает Vitest в двух workspace:
  - `server/tests/` — юнит-тесты валидатора данных и интеграционные тесты API через `createApp()` (сервер слушает случайный порт localhost);
  - `client/src/**/*.test.ts(x)` — поиск и фильтры в `App`, состояния компонентов карточек, доступность тултипа, целостность конфигурации иконок.
- GitHub Actions (`.github/workflows/ci.yml`, Node 22) выполняет `yarn install --frozen-lockfile`, `yarn validate:data`, `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test` и `yarn build`.
- Форматирование — Prettier (`.prettierrc.json`, `.prettierignore`); отступы и окончания строк описаны также в `.editorconfig`. Папки `server/data`, `client/public` и `CODE_REVIEW.md` исключены из Prettier, JSON-данные сохраняют CRLF и не имеют завершающего перевода строки.

## Технические заметки

- `shared` — type-only пакет: `tsc -b` эмитит только `.d.ts` в `shared/dist`, клиент резолвит `@shared/types` напрямую в `shared/types.ts` через `paths`/Vite alias.
- `typescript-eslint` 8 не поддерживает API TypeScript 7, поэтому подключены side-by-side: `@typescript/native` (алиас `typescript` → TS 7, команда `tsc`) и `@typescript/typescript6` (алиас `typescript` для API линтера). Оба пакета объявлены и в корне, и в workspace-пакетах (`client`, `server`), чтобы typecheck и lint работали и при отдельной установке workspace.
