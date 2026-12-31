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

## Батчи 7–10 (запланированы)

- [ ] Батч 7 — typecheck server/tests + type-only imports
- [ ] Батч 8 — mobile drawer + pushState-история выбора
- [ ] Батч 9 — Playwright E2E smoke
- [ ] Батч 10 — GET /health (liveness)
