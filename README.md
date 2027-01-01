# Genshin Cheatsheets

Справочник-шпаргалка по сборкам персонажей Genshin Impact: лучшее оружие и альтернативы, сеты артефактов, статы, заметки и (при наличии данных) команды, приоритет талантов и созвездия.

История изменений — в [CHANGELOG.md](CHANGELOG.md).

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

| Команда                       | Что делает                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| `yarn dev`                    | Запускает клиент и сервер одновременно (`concurrently`)                                              |
| `yarn dev:client`             | Только Vite dev-сервер                                                                               |
| `yarn dev:server`             | Только API-сервер через `tsx watch`                                                                  |
| `yarn typecheck`              | Проверяет `shared` + `server` (`tsc -b`), `server/tests`, `client` и E2E-спеки (`tsconfig.e2e.json`) |
| `yarn typecheck:e2e`          | Проверяет только `e2e/**` и `playwright.config.ts` (`tsc --noEmit -p tsconfig.e2e.json`)             |
| `yarn lint`                   | ESLint для `client`, `server`, `shared` и `e2e`                                                      |
| `yarn lint:e2e`               | ESLint только для `e2e/**` и `playwright.config.ts`                                                  |
| `yarn format`                 | Форматирует проект Prettier                                                                          |
| `yarn format:check`           | Проверяет форматирование без изменений файлов                                                        |
| `yarn test`                   | Запускает Vitest в `server` и `client`                                                               |
| `yarn test:e2e`               | Playwright E2E smoke в Chromium (поднимает API :5000 и Vite :5173 через `webServer`)                 |
| `yarn test:e2e:install`       | Устанавливает Chromium для Playwright (`playwright install chromium`)                                |
| `yarn validate:data`          | Проверяет JSON-данные, ссылки и наличие изображений                                                  |
| `yarn build`                  | Валидация данных → сборка сервера → typecheck и сборка клиента                                       |
| `yarn workspace server start` | Запуск собранного сервера (`server/dist/index.js`)                                                   |

`yarn build` создаёт `server/dist` и `client/dist`. В production сервер не раздаёт статику клиента: `client/dist` публикуется отдельно (статический хостинг или reverse proxy), а `server/dist` запускается как API-процесс. Если `client/public` (или `PUBLIC_DIR`) рядом нет, сервер стартует без проверки изображений, выводя предупреждение; строгая проверка изображений выполняется `yarn validate:data` на этапе сборки/CI.

## Переменные окружения

Файл `.env` лежит в корне проекта; его читают и сервер (`process.loadEnvFile`), и Vite (`envDir` в `vite.config.js`). В браузер попадают только переменные с префиксом `VITE_`.

| Переменная              | По умолчанию               | Назначение                                                                                                                                                         |
| ----------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `PORT`                  | `5000`                     | Порт API-сервера и цель Vite dev proxy                                                                                                                             |
| `CORS_ORIGIN`           | пусто                      | Разрешённые Origin для CORS через запятую. Пусто — CORS выключен; для Vite proxy и same-origin reverse proxy он не нужен                                           |
| `DATA_DIR`              | `server/data`              | Каталог с JSON-данными (абсолютный путь или относительный от cwd процесса сервера; при запуске через `yarn workspace` cwd — `server/`)                             |
| `PUBLIC_DIR`            | `client/public`            | Каталог статики клиента с изображениями (абсолютный путь или относительный от cwd; при запуске через `yarn workspace` cwd — `server/`, пример: `../client/public`) |
| `CHECK_IMAGES_ON_START` | `true`                     | Проверять наличие изображений при старте API; если `PUBLIC_DIR` отсутствует, проверка пропускается с предупреждением                                               |
| `NODE_ENV`              | `development`              | `production` отключает автоматическую перезагрузку JSON-данных                                                                                                     |
| `VITE_API_URL`          | пусто                      | Базовый URL API для клиента (например, `https://api.example.com`). Пусто — относительные запросы `/api`                                                            |
| `API_PROXY_TARGET`      | `http://localhost:${PORT}` | Явный адрес API для Vite dev proxy                                                                                                                                 |

Относительные пути в `DATA_DIR` и `PUBLIC_DIR` считаются от текущей рабочей директории процесса (`process.cwd()`): при запуске через `yarn dev:server`, `yarn workspace server start` или `yarn validate:data` это каталог `server/`, поэтому в `.env.example` указаны `DATA_DIR=./data` и `PUBLIC_DIR=../client/public`. При прямом запуске `node server/dist/index.js` из корня проекта пути считаются от корня. Значения по умолчанию вычисляются от расположения файлов сервера и от cwd не зависят.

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
    api.ts                     — fetch-обёртка и VITE_API_URL
    utils/
      characterFilters.ts      — поиск (trim, регистр, ё → е) и фильтры списка
    hooks/
      useGameData.ts           — загрузка справочников, отмена, повтор
      useCharacterDetails.ts   — загрузка карточки по id с кэшем
      useCharacterSelection.ts — выбор персонажа и синхронизация с URL (?char=)
    components/
      Sidebar/                 — Sidebar.tsx и Filters.tsx: поиск и фильтры стихий/оружия
      CharacterList/           — CharacterList.tsx: список персонажей (используется в Sidebar)
      CharacterCard/           — профиль, оружие, артефакты, геймплей
      ui/                      — Tooltip, SafeImage, RarityStars, ErrorBoundary,
                                 Spinner, RetryButton, ResourceErrorBanner
    config/constants.ts        — конфигурация стихий/оружия и Tailwind-классов
    test/                      — setup и фикстуры компонентных тестов
server/
  data/                     — JSON-данные
  tests/                    — тесты схем, валидатора, dataService, конфига и API (Vitest)
  src/
    config.ts               — env-конфиг (PORT, CORS_ORIGIN, DATA_DIR, PUBLIC_DIR, CHECK_IMAGES_ON_START, NODE_ENV)
    app.ts                  — сборка Express-приложения и middleware
    index.ts                — запуск HTTP-сервера, graceful shutdown, dev watcher
    schemas/                — zod-схемы данных (character, weapon, artifact, team, gameData)
    controllers/            — тонкие обработчики API
    routes/                 — маршруты /api
    services/
      dataService.ts        — eager-загрузка, валидация, сборка API-модели, reload по mtime
      dataValidation.ts     — zod + семантический валидатор (используется сервером и скриптом)
      dataWatcher.ts        — перечитывание JSON в dev-режиме
    scripts/validateData.ts — CLI-валидатор
shared/
  types.ts                  — общие типы данных и API
```

### Обработка ошибок и данные

- При импорте `dataService` JSON читаются и валидируются один раз через zod-схемы и семантические проверки; при ошибке сервер завершается с понятным списком проблем (fail fast).
- Изображения при старте API проверяются, только если `CHECK_IMAGES_ON_START` включён (по умолчанию) и каталог `PUBLIC_DIR` существует; если каталога нет, проверка пропускается с предупреждением — API можно запускать в production без `client/public`. Строгая проверка изображений всегда выполняется в `yarn validate:data` по `PUBLIC_DIR` (по умолчанию `client/public`).
- В dev-режиме (`NODE_ENV !== 'production'`) `dataService` проверяет mtime файлов при чтении, а `dataWatcher` дополнительно следит за `DATA_DIR/*.json` и инициирует перечитывание после правок. Если новые данные невалидны, сервер логирует ошибку и продолжает работать со старыми данными; повторяющаяся ошибка чтения mtime не спамит в лог на каждый запрос.
- Ошибки маршрутов обрабатываются централизованным error-middleware: логируются в консоль, клиенту возвращается JSON `{ "message": "..." }`.
- Неизвестные `/api/*` маршруты и остальные несуществующие пути возвращают JSON 404.

## API

| Метод | Путь                  | Ответ                                                                                          |
| ----- | --------------------- | ---------------------------------------------------------------------------------------------- |
| `GET` | `/api/characters`     | `CharacterSummary[]` — список персонажей **без** блока `gameplay`                              |
| `GET` | `/api/characters/:id` | `Character` — полная карточка, включая `gameplay` с раскрытыми командами; `404` если не найден |
| `GET` | `/api/artifacts`      | `ArtifactsDict` — словарь артефактов по id                                                     |
| `GET` | `/api/weapons`        | `WeaponsDict` — словарь оружия по id                                                           |
| `GET` | `/health`             | Liveness процесса: `200 {"ok":true}` (`application/json`); целостность данных не проверяет     |

Клиент получает список персонажей и справочники один раз, а при выборе персонажа запрашивает `/api/characters/:id`. Ответы кэшируются на клиенте по id; параллельные/устаревшие запросы отменяются через `AbortController`.

### Liveness vs целостность данных

- `GET /health` — liveness-проверка процесса для деплой-балансировщика или uptime-мониторинга: пока процесс жив, он отвечает `200` с телом `{"ok":true}` и `Content-Type: application/json`. Эндпоинт не проверяет целостность данных.
- `yarn validate:data` — проверка целостности контента: zod-схемы, ссылки, наличие изображений и семантические правила. Выполняется при сборке/в CI, а не на каждый HTTP-запрос.

```bash
curl -i http://localhost:5000/health
# HTTP/1.1 200 OK
# Content-Type: application/json; charset=utf-8
#
# {"ok":true}
```

## Формат данных

Все файлы лежат в `server/data/`, изображения — в `client/public/images/...`.

- **`characters.json`** — массив `Character`: `id`, `name`, `element`, `weaponType`, `rarity` (4/5), `image`, `bestWeaponId`, `altWeaponIds`, `bestArtifactId`, `altArtifactId` (id или `null`), `mainStats` (`sands`/`goblet`/`circlet`), `subStats`, `notes`, опциональный `gameplay`.
- **`gameplay` в `characters.json`** хранит `teamIds` (ссылки на `teams.json`), `talents` (`name`, `priority`: `high|medium|low`, `desc`) и `constellations` (`level` 1–6, `desc`, `isKey`). Сервер при отдаче карточки подставляет полные объекты команд в `gameplay.teams`, поэтому клиентский контракт `Character` остаётся прежним.
- **`teams.json`** — словарь команд по id: `{ "title": "...", "characters": [{ "name", "image", "reason" }] }`.
- **`weapons.json`** — словарь оружия по id: `name`, `type` (`Catalyst|Sword|Claymore|Polearm|Bow`), `image`, `baseAtk` (числовая строка), `bonusStat`, `skillEffect`.
- **`artifacts.json`** — словарь артефактов по id: `name`, `image` (строка или кортеж из двух строк для сборок 2+2), `bonuses`: `[{ label, desc }]`.

Правила, которые проверяет `yarn validate:data`:

- структура и типы всех полей через zod-схемы (`server/src/schemas`), допустимые стихии/типы оружия/приоритеты/уровни созвездий;
- уникальность id персонажей и существование всех ссылок на оружие, артефакты и команды;
- совместимость типа оружия с типом персонажа;
- наличие файлов изображений по путям `/images/...` в `PUBLIC_DIR` (проверяется всегда, независимо от `CHECK_IMAGES_ON_START`);
- отсутствие дубликатов блоков `gameplay` и упоминаний других персонажей в талантах/созвездиях;
- отсутствие строки «Приоритет талантов» в `notes`, если у персонажа есть структурированный `gameplay.talents` (единый источник истины);
- уникальность значений `subStats` и `notes`, названий талантов, названий команд и имён участников (они используются как ключи списков в UI);
- единый формат статов: названия без `%` (`Процент от HP`, а не `HP%`), канонический список атомарных статов (составные строки разбираются по `/`, уточнения в скобках игнорируются) и десятичная точка в `bonusStat` (`22.1%`, а не `22,1%`).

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
  - `server/tests/` — `config.test.ts`, `dataService.test.ts` (eager-загрузка, mtime, ошибки), `dataValidation.test.ts` (zod-схемы и семантический валидатор) и `api.test.ts` (интеграционные тесты API через `createApp()`, сервер слушает случайный порт localhost);
  - `client/src/**/*.test.ts(x)` — поиск и фильтры, `App.test.tsx` (включая деплинк `?char=` и частичную загрузку), `useCharacterSelection.test.ts` (URL, `replaceState`, `popstate`), состояния компонентов карточек, доступность тултипа, целостность конфигурации иконок и `api.ts`.
- `yarn test:e2e` запускает Playwright smoke (`e2e/ui-smoke.spec.ts`, только Chromium) против реального API и Vite. `playwright.config.ts` управляет обоими серверами через `webServer` (`yarn dev:server` для API :5000 и `yarn dev:client` для Vite :5173); локально уже запущенные серверы переиспользуются (`reuseExistingServer`), в CI — запускаются заново. Спеки покрывают загрузку и карточку, deeplink/историю pushState, поиск, фильтры, mobile drawer 390×844, тултипы, частичную ошибку `/api/weapons` с retry и консоль. Перед первым локальным запуском браузер ставится `yarn test:e2e:install` (это `playwright install chromium`, без `--with-deps` и без установки системных зависимостей). В CI используется `yarn playwright install --with-deps chromium`: на чистом Linux-раннере `--with-deps` доустанавливает необходимые системные библиотеки для Chromium; скрипт `test:e2e:install` при этом не меняется. Артефакты прогона (`test-results/`, `playwright-report/`, `.playwright/`) в `.gitignore` и в репозиторий не попадают.
- GitHub Actions (`.github/workflows/ci.yml`, Node 22) выполняет `yarn install --frozen-lockfile`, `yarn validate:data`, `yarn typecheck`, `yarn lint`, `yarn format:check`, `yarn test`, `yarn build`, установку Chromium (`yarn playwright install --with-deps chromium`) и `yarn test:e2e`.
- Форматирование — Prettier (`.prettierrc.json`, `.prettierignore`); отступы и окончания строк описаны также в `.editorconfig`. Папки `server/data`, `client/public` и `CODE_REVIEW.md` исключены из Prettier, JSON-данные сохраняют CRLF и не имеют завершающего перевода строки.

## Технические заметки

- `shared` — type-only пакет: `tsc -b` эмитит только `.d.ts` в `shared/dist`, клиент резолвит `@shared/types` напрямую в `shared/types.ts` через `paths`/Vite alias.
- `typescript-eslint` 8 не поддерживает API TypeScript 7, поэтому подключены side-by-side: `@typescript/native` (алиас `typescript` → TS 7, команда `tsc`) и `@typescript/typescript6` (алиас `typescript` для API линтера). Оба пакета объявлены и в корне, и в workspace-пакетах (`client`, `server`), чтобы typecheck и lint работали и при отдельной установке workspace.
- `zod` подключён только в `server` (`server/src/schemas`); `shared` остаётся type-only. ESLint для `server` и `shared` настроен в корневом `eslint.config.mjs` (переносимый flat config без Express-специфичных правил), у `client` — свой `client/eslint.config.js`.

## Дисклеймер

Фанатский справочник, не аффилированный с HoYoverse / Cognosphere / miHoYo.
Genshin Impact, названия персонажей, оружия, артефактов и изображения являются
собственностью их правообладателей и используются здесь в справочных/некоммерческих
целях. Проект не претендует на права на игровой контент.

## Лицензия

Исходный код проекта распространяется под лицензией MIT (см. `LICENSE`).
Лицензия MIT не распространяется на игровые названия, изображения и иные ассеты
Genshin Impact — они принадлежат их правообладателям.
