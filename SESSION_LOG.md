# Session log

## 2026-12-29 — Батч 1 (клиент: логические баги P2/P3)

- Закрыты остатки батча 1: `ApiError` и in-flight дедупликация запросов StrictMode в `api.ts`; частичное состояние трёх ресурсов, баннер ошибок и retry в `useGameData`/`App`; поиск B1 с ранжированием (`name` → стихия/оружие → `notes`); убран `cursor-pointer` с обёртки `Tooltip`. Остальные пункты батча 1 уже были реализованы и проверены.
- Аудит: батчи 2–5 частично/в основном уже есть в дереве, но расходятся с решениями (zod в `server/src/schemas`, `DATA_DIR`, ESLint сервера, `gameplay`/`notes` и др.). Проверки после батча 1: typecheck, lint, test, build, validate:data, format:check — зелёные. Следующий — батч 2 (сервер, framework-agnostic).
