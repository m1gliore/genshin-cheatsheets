# Session log

## 2027-01-01 — chore/review-polish: закрытие бэклога reviewer батчей 9–10

- **Сделано:** `@types/node` `^26.6.6` явно объявлен в корневом `package.json` (yarn.lock уже содержал объединённую запись, текстового diff нет); ESLint для `e2e/**` и `playwright.config.ts` (`lint:e2e`, включён в корневой `lint`); README — разница `test:e2e:install` vs CI `--with-deps`, строка `GET /health` в API-таблице, lint-строки; `Tooltip` — `role="button"` + `aria-label="Подробнее: ${title}"` и обработка Enter/Space с `preventDefault` + toggle; `Tooltip.test` — неинтерактивный `span` вместо вложенной кнопки, тест Enter/Space; e2e S6 — role-based локатор; консоль-helper `collectPageErrors`/`expectNoUnexpectedErrors` подключён в S3/S5/S6/S8; AGENTS/REFACTOR_DECISIONS дополнены обоснованием `@types/node`.
- **Закрыты замечания:** 9-№3 (`@types/node`), 9-№6 (role-based S6), 9-№8 (README Playwright install), 9-№11 (ESLint e2e), 9-№12 (консоль-helper в S3/S5/S6/S8), 10-№1 (`/health` в таблице API), а также ревью-полировка Tooltip (#1 Enter/Space, #2 тест без вложенной кнопки) и обоснование в доках (#5, #6).
- **Отложено:** CI-кэш Chromium (9-№7 — до первого реального CI-прогона); BFCache-whitelist (#3) и потенциальный console-флейк Vite WS (#4) — до первого CI; `parserOptions.project` (#7) — оставлен по явному требованию; ранее принятые waitForImagesLoaded, dev-webServer и др.
- **Проверки:** typecheck, lint (client+server+e2e), test (server 30, client 46), build, validate:data, format:check — зелёные; `yarn test:e2e` дважды подряд — 11 passed (31.4s) и 11 passed (28.5s); reviewer — APPROVE (все замечания со статусами в `.opencode/artifacts/handoff/polish-report-for-helper.txt`).

## 2027-01-01 — батч 10: GET /health (liveness)

- **Сделано:** в `server/src/app.ts` добавлен `GET /health` → `200 {"ok":true}` до JSON-404-обработчиков (graceful shutdown/404/error-middleware не тронуты); в `server/tests/api.test.ts` добавлен тест статуса, `content-type` и точного тела `{"ok":true}` (старые 404-тесты не менялись); README дополнен разделом «Liveness vs целостность данных»; запись в `REFACTOR_DECISIONS.md`. Батчи 6–10 закрыты.
- **Осталось:** вне текущего плана — контентная итерация (контент от владельца, `yarn validate:data` обязателен) и выбор/миграция БД отдельными ТЗ; бэклог замечаний батча 9. Отдельно: pre-existing формат-фикс `.opencode/agents/helper.md` (не входит в батч 10, отдельный chore).
- **Проверки:** typecheck, lint, test (server 30, client 45), build, validate:data, format:check — зелёные (format:check восстановлен форматированием helper.md отдельно от батча); санити `yarn test:e2e` — 11 passed (31.1s); reviewer — APPROVE.

## 2027-01-01 — батч 9: Playwright E2E smoke

- **Сделано:** `playwright.config.ts` (Chromium-only, baseURL 5173, webServer для API 5000 и Vite 5173, `reuseExistingServer` локально), `e2e/ui-smoke.spec.ts` — 8 групп S1–S8 (11 тестов), без сценария «меч»; `tsconfig.e2e.json` + `yarn typecheck:e2e` включён в `yarn typecheck`; CI устанавливает Chromium и запускает E2E; обновлены README, REFACTOR_DECISIONS, AGENTS, `.gitignore` (артефакты E2E игнорируются).
- **Осталось:** батч 10 (GET `/health`); контентная итерация и БД вне плана. Все неблокирующие замечания reviewer перенесены в `.opencode/artifacts/handoff/batch-9-for-planner.txt` со статусами.
- **Проверки:** typecheck, lint, test (server 29, client 45), build, validate:data, format:check — зелёные; Chromium установлен через `yarn test:e2e:install`; `yarn test:e2e` дважды подряд — 11 passed (32.2s) и 11 passed (29.6s); reviewer — APPROVE. Локальный E2E (~20–32s) + установка Chromium укладываются в текущий CI job (timeout 15 мин).

## 2026-12-31 — батч 8: mobile drawer + pushState-история

- **Сделано:** `useCharacterSelection` — `pushState` при выборе и сбросе, `replaceState` только для очистки невалидного `?char=`, сохранение прочих query/hash, повторный выбор того же id не создаёт запись; drawer-сайдбар на < 768px (кнопка с `aria-label`/`aria-expanded`/`aria-controls`, закрытие по Escape/выбору/крестику/backdrop, возврат фокуса на кнопку, блокировка прокрутки `body`, `h-dvh`), desktop без изменений; обновлены тесты хука и App, `ui-smoke.md` (pushState-семантика).
- **Осталось:** батчи 9–10; контентная итерация и БД вне текущего плана. В UI нет отдельной кнопки сброса выбора — `clearSelection` покрыт юнит-тестом; focus trap в drawer не входил в план.
- **Проверки:** typecheck, lint, test (server 29, client 45), build, validate:data, format:check — зелёные; browser-check 390×844, 768×900, 1280×800, 1536×960 — PASS (скриншоты в `%TEMP%\opencode\smoke-*.png`; в консоли только Vite HMR warning при Back/Forward Cache и React DevTools info); reviewer — APPROVE.

## 2026-12-31 — батч 7: typecheck server/tests + type-only imports

- **Сделано:** `server/package.json` — скрипт `typecheck:tests`; корневой `yarn typecheck` дополнен `yarn workspace server typecheck:tests` (негативная проверка подтвердила поимку ошибки в `server/tests`, откат чистый, эмита/tsbuildinfo вне ignored нет); в `client/eslint.config.js` включено `@typescript-eslint/consistent-type-imports` (`type-imports`, `separate-type-imports`); 7 клиентских файлов переведены на `import type`; обновлены `AGENTS.md`, `README.md`, `REFACTOR_DECISIONS.md`.
- **Осталось:** батчи 8–10; устранить pre-existing формат `format:check` в `.opencode/agents/helper.md` (вне списка файлов батча).
- **Проверки:** typecheck, lint, test (server 29, client 42), build, validate:data — зелёные; format:check — изменённые файлы чистые, глобально падает на `.opencode/agents/helper.md` (pre-existing на `main`, не трогался).

## 2026-12-31 — батч 6: регистрация решений (docs-only)

- **Сделано:** в `REFACTOR_DECISIONS.md` зафиксированы решения по поиску (алиас «меч» отклонён, B1 без изменений), контенту (ролевые варианты и E1 сохраняются, D1 без изменений) и будущему этапу БД; `ui-smoke.md` обновлён на «одноручное»; в `PLAN.md` добавлены батч 6 и план батчей 7–10.
- **Осталось:** батчи 7–10.
- **Проверки:** typecheck, lint, test, build, validate:data, format:check — зелёные.

## 2026-12-29 — батч 5: декомпозиция App и деплинк ?char=

- **Сделано:** `App.tsx` разгружен: `Sidebar` (`Filters`, `CharacterList`), `useCharacterSelection`, UI-компоненты `Spinner`/`RetryButton`/`ResourceErrorBanner`; деплинк `?char=<id>` без роутера (`URLSearchParams`, `history.replaceState`, `popstate`, сброс невалидного id и очистка параметра), ремаунт карточки по `key` и CSS-анимация сохранены; добавлены тесты хука и интеграционные тесты App.
- **Осталось:** нет незакрытых пунктов PLAN.md.
- **Проверки:** typecheck, lint, test (server 29, client 42), build, validate:data, format:check — зелёные.

## 2026-12-29 — батч 2: zod-схемы, DATA_DIR, ESLint

- **Сделано:** zod-схемы в `server/src/schemas` и семантический валидатор (ссылки, изображения, дубли, чужие имена, F1-статы); `DATA_DIR`, `PUBLIC_DIR`/`CHECK_IMAGES_ON_START` (безопасный старт API без `client/public`, строгая проверка в `validate:data`), eager/mtime-перечитывание в `dataService` с дедупликацией ошибок `statSync`; ESLint для server/shared и правки `tsconfigRootDir` для VS Code/`npx eslint .`; новые тесты (`config`, `dataService`, валидатор, API) и документация (README, `.env.example`, PLAN).
- **Осталось:** батч 5 — Sidebar/Filters, CharacterList, useCharacterSelection и деплинк `?char=`.
- **Проверки:** typecheck, lint, test (server 29, client 32), validate:data, build, format:check — зелёные.

## 2026-12-29 — Батч 1 (клиент: логические баги P2/P3)

- Закрыты остатки батча 1: `ApiError` и in-flight дедупликация запросов StrictMode в `api.ts`; частичное состояние трёх ресурсов, баннер ошибок и retry в `useGameData`/`App`; поиск B1 с ранжированием (`name` → стихия/оружие → `notes`); убран `cursor-pointer` с обёртки `Tooltip`. Остальные пункты батча 1 уже были реализованы и проверены.
- Аудит: батчи 2–5 частично/в основном уже есть в дереве, но расходятся с решениями (zod в `server/src/schemas`, `DATA_DIR`, ESLint сервера, `gameplay`/`notes` и др.). Проверки после батча 1: typecheck, lint, test, build, validate:data, format:check — зелёные. Следующий — батч 2 (сервер, framework-agnostic).
