# AGENTS.md — genshin-cheatsheets

## Структура

- `client/` — Vite + React 19 + TS + Tailwind v4 (flat config), тесты vitest + testing-library
- `server/` — Express 5 + TS, слои routes → controllers → services, тесты vitest
- `shared/` — только типы (type-only), без runtime-кода
- `server/data/*.json` — контент; `client/public/images/` — ассеты

## Команды (из корня)

- `yarn typecheck` — `tsc -b` (shared+server) + `tsc --noEmit -p tests/tsconfig.json` (server/tests) + `tsc --noEmit` клиента + `tsc --noEmit -p tsconfig.e2e.json` (E2E)
- `yarn lint` — eslint: client (TS/TSX) + server (src, tests, shared)
- `yarn test` — vitest: server + client
- `yarn validate:data` — `tsx server/src/scripts/validateData.ts`
- `yarn build` — validate:data → server build → client build
- `yarn format:check` / `yarn format` — prettier
- `yarn test:e2e` — Playwright E2E smoke (Chromium)
- `yarn test:e2e:install` — установка Chromium для E2E (`playwright install chromium`)
- `yarn typecheck:e2e` — `tsc --noEmit -p tsconfig.e2e.json` (спеки + playwright.config.ts)

## Ограничения

- `shared` остаётся type-only. Runtime-экспорты (zod и т.п.) туда не кладём.
- Tailwind: никакой интерполяции классов — только полные литералы.
- Сервер в перспективе мигрирует на Nest.js: сервисы/схемы/config — framework-agnostic.
  Express-специфичную обвязку не трогать, если не входит в задачу явно.
- Новые зависимости — только с обоснованием. Разрешено: `zod` в `server`;
  `@playwright/test` (devDependency в корне) — для E2E-батча 9;
  `@types/node` (devDependency в корне, версия как в server `^26.6.6`) — для E2E/root typecheck.
- Не переписывать готовое. Расхождение с CODE_REVIEW.md — сообщать, не править молча.
- Не менять тесты под код. Тест меняется, только если задача — про тест.
- Не использовать `any`, `@ts-ignore`, `@ts-expect-error` без явного разрешения.
- Prettier: форматирование отдельно от логики; в батче — только изменённые файлы;
  показывать `yarn format:check`.
- Git: агент не запускает `git add / commit / push`; показывает diff и предлагает
  commit message, коммитит человек.

## Процесс

1. Сначала аудит: сверить PLAN.md с фактическими файлами и `git diff`.
2. Один батч за раз. Один батч = один коммит (делает человек).
3. После батча — прогон `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build`,
   `yarn validate:data`, `yarn format:check`; вывод показывать.
4. Решения по развилкам — в `REFACTOR_DECISIONS.md`.
5. В конце сессии — саммари в `SESSION_LOG.md`.

## Ветки и коммиты

- Каждый батч выполняется в отдельной ветке от чистого `main`: `batch/<N>-<slug>`
  (пример: `batch/7-server-tests-typecheck`).
- Один батч = один коммит. Коммит и merge делает человек; агент не запускает
  `git add / commit / push` и не мержит.
- После зелёных проверок (typecheck, lint, test, build, validate:data, format:check)
  и ревью `reviewer` ветка мержится в `main`
  (`git switch main && git merge --no-ff batch/<N>-<slug>`), затем удаляется.
- Следующий батч начинается только с чистого `main` и новой ветки.
- Инфраструктурные изменения (агенты, конфиги OpenCode) можно коммитить прямо в `main`
  отдельным `chore(...)`.

## Файлы памяти

- `CODE_REVIEW.md` — исходный аудит.
- `REFACTOR_DECISIONS.md` — принятые решения и ограничения.
- `PLAN.md` — чекбоксы батчей.
- `SESSION_LOG.md` — что сделано/осталось по сессиям.

## Документация

- После выполнения батча обнови `PLAN.md`: отметь `[x]` только те пункты, которые реально проверены (typecheck/lint/test/build/format:check зелёные).
- Добавь короткую запись в `SESSION_LOG.md` (1–2 строки: что сделано, что осталось).
- `CODE_REVIEW.md` не редактируй — это исходный аудит.

## Handoff для планировщика

- ТЗ архитектора: `architect` сохраняет его для `plan` в `.opencode/artifacts/handoff/architect-tz-<дата>.txt` (для конкретного батча допустимо `.opencode/artifacts/handoff/architect-tz-batch-<N>.txt`).
- Пользователь передаёт `plan` путь к этому файлу, а не копипастит текст.
- `plan` читает файл ТЗ первым делом и строит план батчей по нему.
- Если файла нет или в ТЗ есть неясности — `plan` задаёт вопрос человеку, не выдумывает.
- После каждого батча build сохраняет отчёт в `.opencode/artifacts/handoff/batch-<N>-for-planner.txt` (папка `.opencode/artifacts/` в `.gitignore`).
- Обязательные разделы отчёта:
  1. батч, ветка, статус коммита (закоммичены изменения или нет), commit message;
  2. изменённые файлы и `git diff --stat`;
  3. результаты проверок `typecheck`, `lint`, `test`, `build`, `validate:data`, `format:check` (с фактическими числами и оговорками);
  4. отклонения от плана и открытые вопросы;
  5. «Что делать с этим батчем»: конкретные следующие шаги и диспетчеризация — что запускать (`reviewer` или `/audit` по `git diff` до коммита; `/sync-docs`, если `PLAN.md`/`SESSION_LOG.md` ещё не обновлены; `data-validator` только если менялись `server/data/*.json`; `browser-checker` только если менялся UI; `config-helper` если менялись конфиги), что НЕ нужно и почему, и что делает человек (commit в ветке → `git switch main && git merge --no-ff batch/<N>-<slug>` → удалить ветку → чистый `main`);
  6. следующий шаг для планировщика: что передать в `plan` и какой батч планировать дальше.
- В отчёт `batch-<N>-for-planner.txt` переносить ВСЕ замечания `reviewer` — включая неблокирующие — с файлом/строкой и статусом: «исправлено» / «осознанно отложено» / «вопрос helper».
- В отчёт `plan-batch-<N>-for-helper.txt` включать все неблокирующие замечания и решения по ним; не ограничиваться строкой «APPROVE».
- Пользователь передаёт планировщику путь к файлу, а не копипастит текст отчёта.
- После разбора/планирования `plan` сохраняет результат для `helper` в `.opencode/artifacts/handoff/plan-batch-<N>-for-helper.txt` (или `plan-review-for-helper.txt`).
- Обязательные разделы файла для `helper`:
  1. что проверено (входной файл `batch-N-for-planner.txt`, `git status`/`git log`, `PLAN.md`, `REFACTOR_DECISIONS.md`);
  2. вердикт по предыдущему батчу (ок / замечания с файлом и строкой);
  3. план следующего батча: цель, ветка, файлы, шаги, проверки, риски, критерии Done, commit message;
  4. диспетчеризация: кого/что звать (`explorer`/`explore`, `build`, `reviewer`, `data-validator`, `config-helper`, `browser-checker`, `/audit`, `/sync-docs`) и что НЕ нужно;
  5. открытые вопросы/развилки для `helper` и человека.
- Пользователь передаёт `helper` путь к файлу, а не текст из чата.
- Fallback (если встроенный plan-режим не даёт писать в репозиторий): `plan` сохраняет отчёт в `%USERPROFILE%\.opencode\plan\plan-batch-<N>-for-helper.txt`; `helper` читает оттуда; при желании человек копирует его в `.opencode/artifacts/handoff/` командой `Copy-Item`.

## Браузер (OpenCode Browse)

- OpenCode Browse используется только для локальной визуальной проверки приложения: http://localhost:5173 (Vite) и http://localhost:5000 (API), при необходимости 127.0.0.1.
- Не открывать и не трогать личные/сторонние вкладки, не вводить учётные данные, не нажимать оплату/отправку форм на внешних сайтах.
- Для проверок запускать dev-серверы (yarn dev или yarn dev:client + yarn dev:server) и дожидаться готовности Vite; логи/артефакты не коммитить.
- Скриншоты и артефакты браузера сохранять в %TEMP% или .opencode/artifacts/ (игнорируется git), не добавлять их в репозиторий.
- В рамках браузерной проверки код не менять, если задача явно не просит; результат — список находок + скриншоты.
