# Session log

## 2026-12-29 — батч 2: zod-схемы, DATA_DIR, ESLint

- **Сделано:** zod-схемы в `server/src/schemas` и семантический валидатор (ссылки, изображения, дубли, чужие имена, F1-статы); `DATA_DIR`, `PUBLIC_DIR`/`CHECK_IMAGES_ON_START` (безопасный старт API без `client/public`, строгая проверка в `validate:data`), eager/mtime-перечитывание в `dataService` с дедупликацией ошибок `statSync`; ESLint для server/shared и правки `tsconfigRootDir` для VS Code/`npx eslint .`; новые тесты (`config`, `dataService`, валидатор, API) и документация (README, `.env.example`, PLAN).
- **Осталось:** батч 5 — Sidebar/Filters, CharacterList, useCharacterSelection и деплинк `?char=`.
- **Проверки:** typecheck, lint, test (server 29, client 32), validate:data, build, format:check — зелёные.

## 2026-12-29 — Батч 1 (клиент: логические баги P2/P3)

- Закрыты остатки батча 1: `ApiError` и in-flight дедупликация запросов StrictMode в `api.ts`; частичное состояние трёх ресурсов, баннер ошибок и retry в `useGameData`/`App`; поиск B1 с ранжированием (`name` → стихия/оружие → `notes`); убран `cursor-pointer` с обёртки `Tooltip`. Остальные пункты батча 1 уже были реализованы и проверены.
- Аудит: батчи 2–5 частично/в основном уже есть в дереве, но расходятся с решениями (zod в `server/src/schemas`, `DATA_DIR`, ESLint сервера, `gameplay`/`notes` и др.). Проверки после батча 1: typecheck, lint, test, build, validate:data, format:check — зелёные. Следующий — батч 2 (сервер, framework-agnostic).
