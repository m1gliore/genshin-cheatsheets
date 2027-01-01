# PLAN

## Батч 1 — клиент: логические баги (P2/P3)

- [x] App.tsx: AbortController, ApiError, частичное состояние, retry
- [x] App.tsx: поиск (trim, ё→е, ранжирование)
- [x] App.tsx: aria-label на кнопки фильтров
- [x] Tooltip.tsx: key по label, адаптивная ширина
- [x] SafeImage.tsx: lazy/async (по согласованию)
- [x] constants.ts: claymore.png, дубли iconPath/img, стили фильтров из App
- [x] CardWeapons.tsx: убрать || Hydro, иконка по weaponType, key по id
- [x] CardArtifacts.tsx: кортеж image, вынести дубль, key по label
- [x] CardGameplay.tsx: length > 0, TeamCharacter, подпись «Приоритет», transition
- [x] CardProfile.tsx: убрать fallback
- [x] index.css: мёртвый CSS
- [x] index.html: lang="ru", title
- [x] vite.config.js: порт из env

## Батч 2 — сервер (framework-agnostic)

- [x] dataService.ts: eager + zod + перечитывание по mtime
- [x] config.ts: PORT, CORS_ORIGIN, DATA_DIR, PUBLIC_DIR, CHECK_IMAGES_ON_START
- [x] schemas/character.ts, schemas/weapon.ts, schemas/artifact.ts
- [x] semantic checks: ссылки, файлы, дубли, чужие имена
- [x] validate:data скрипт + тесты

## Батч 3 — сборка/зависимости/конфиг

- [x] client/package.json: убрать autoprefixer/postcss, typescript явно, build = tsc --noEmit && vite build
- [x] корневые скрипты: build, typecheck, lint, test, validate:data
- [x] .env.example, README
- [x] CI: typecheck, lint, test, build, validate:data

## Батч 4 — данные/API

- [x] Weapon.id/Artifact.id, baseAtk: string, image: [string, string], Weapon.type
- [x] teams.json + ссылки, убрать копипаст gameplay
- [x] терминология статов, silver_light, пометка sacrificer's_staff
- [x] судьба /api/characters/:id

## Батч 5 — архитектура клиента

- [x] useGameData
- [x] Sidebar/Filters, CharacterList, useCharacterSelection
- [x] упростить анимацию (activeCharId + key + CSS)
- [x] error boundary
- [x] a11y, тесты
- [x] деплинк ?char=

## Батч 6 — регистрация решений (docs-only)

- [x] REFACTOR_DECISIONS.md: решения по поиску, контенту и будущему этапу БД
- [x] .opencode/checklists/ui-smoke.md: «меч» → «одноручное»

## Батч 7 — typecheck server/tests + type-only imports

- [x] server/package.json: скрипт `typecheck:tests` (`tsc --noEmit -p tests/tsconfig.json`)
- [x] package.json: корневой `typecheck` дополнить `yarn workspace server typecheck:tests`
- [x] client/eslint.config.js: правило `@typescript-eslint/consistent-type-imports` (`error`, `type-imports`, `separate-type-imports`)
- [x] client/src/config/constants.ts, ui/SafeImage.tsx, CharacterCard.tsx, CardWeapons.tsx, CardProfile.tsx, CardGameplay.tsx, CardArtifacts.tsx: value-импорты типов → `import type`
- [x] AGENTS.md, README.md: актуализировать описание `yarn typecheck` и `yarn lint`
- [x] REFACTOR_DECISIONS.md: запись «инженерный baseline (батч 7)»
- [x] Проверки: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build`, `yarn validate:data` — зелёные; `yarn format:check` падает на pre-existing `.opencode/agents/helper.md` (вне списка файлов батча)
- [x] PLAN.md и SESSION_LOG.md: отметить батч 7 после проверок

## Батч 8 — mobile drawer + pushState-история выбора

- [x] Mobile drawer на < 768px: кнопка с `aria-expanded`/`aria-controls`, закрытие по Escape/выбору/крестику/backdrop, возврат фокуса, блокировка прокрутки фона, `h-dvh`; desktop без изменений
- [x] Сайдбар: адаптивное поведение вместо жёстких 320px на узком viewport
- [x] История выбора: `pushState` + корректные back/forward (`popstate`) вместо одного `replaceState`
- [x] Тесты хука выбора и интеграционные тесты App
- [x] Проверки + `/browser-check` (узкий viewport, `?char=`, back/forward)
- [x] Обновить PLAN.md и SESSION_LOG.md

## Батч 9 — Playwright E2E smoke

- [x] Playwright + 8 групп S1–S8 (загрузка/карточка, `?char=`/история, поиск, фильтры, mobile drawer, tooltip, частичная ошибка + retry, консоль), только Chromium, без сценария «меч»
- [x] Скрипт запуска в package.json (`test:e2e`, `test:e2e:install`, `typecheck:e2e`) + шаг CI
- [x] Обновить README/PLAN.md/SESSION_LOG.md
- [x] Проверки: typecheck, lint, test, build, validate:data, format:check, Playwright (два прогона подряд)

## Батч 10 — GET /health (liveness)

- [x] Роут `/health` (liveness) + тест API
- [x] Описание в README
- [x] Проверки и обновление PLAN.md/SESSION_LOG.md

## Статус плана

- [x] Батчи 6–10 закрыты
