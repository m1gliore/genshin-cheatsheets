# AGENTS.md — genshin-cheatsheets

## Структура
- `client/` — Vite + React 19 + TS + Tailwind v4 (flat config), тесты vitest + testing-library
- `server/` — Express 5 + TS, слои routes → controllers → services, тесты vitest
- `shared/` — только типы (type-only), без runtime-кода
- `server/data/*.json` — контент; `client/public/images/` — ассеты

## Команды (из корня)
- `yarn typecheck`        — `tsc -b` (shared+server) + `tsc --noEmit` клиента
- `yarn lint`             — eslint в client (TS/TSX)
- `yarn test`             — vitest: server + client
- `yarn validate:data`    — `tsx server/src/scripts/validateData.ts`
- `yarn build`            — validate:data → server build → client build
- `yarn format` / `format:check` — prettier

## Ограничения
- `shared` остаётся type-only. Runtime-экспорты (zod и т.п.) туда не кладём.
- Tailwind: никакой интерполяции классов — только полные литералы.
- Сервер в перспективе мигрирует на Nest.js. Сервисы/схемы/config — framework-agnostic.
  Express-специфичную обвязку (error-middleware, app/server split, 404-JSON) не трогать,
  если не входит в задачу явно.
- Новые зависимости — только с обоснованием. Разрешено: `zod` в `server`.
- Не переписывать готовое. Расхождение с CODE_REVIEW.md — сообщать, не править молча.
- Не менять тесты под код. Тест меняется, только если задача — про тест.
- Не использовать `any`, `@ts-ignore`, `@ts-expect-error` без явного разрешения.

## Процесс
1. Сначала аудит: сверить PLAN.md с фактическими файлами и `git diff`.
2. Один батч за раз. Один батч = один коммит (коммит делает человек).
3. После батча — прогон `yarn typecheck && yarn lint && yarn test && yarn build && yarn validate:data`,
   вывод показывать.
4. Решения по развилкам фиксировать в `REFACTOR_DECISIONS.md`.
5. В конце сессии — саммари в `SESSION_LOG.md`.
6. git-команды: `add/commit/push` — только с явного подтверждения человека.
   Агент показывает `git diff --stat` и предлагает commit message, но не коммитит.