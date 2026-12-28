# PLAN

## Батч 1 — клиент: логические баги (P2/P3)

- [ ] App.tsx: AbortController, ApiError, частичное состояние, retry
- [ ] App.tsx: поиск (trim, ё→е, ранжирование)
- [ ] App.tsx: aria-label на кнопки фильтров
- [ ] Tooltip.tsx: key по label, адаптивная ширина
- [ ] SafeImage.tsx: lazy/async (по согласованию)
- [ ] constants.ts: claymore.png, дубли iconPath/img, стили фильтров из App
- [ ] CardWeapons.tsx: убрать || Hydro, иконка по weaponType, key по id
- [ ] CardArtifacts.tsx: кортеж image, вынести дубль, key по label
- [ ] CardGameplay.tsx: length > 0, TeamCharacter, подпись «Приоритет», transition
- [ ] CardProfile.tsx: убрать fallback
- [ ] index.css: мёртвый CSS
- [ ] index.html: lang="ru", title
- [ ] vite.config.js: порт из env

## Батч 2 — сервер (framework-agnostic)

- [ ] dataService.ts: eager + zod + перечитывание по mtime
- [ ] config.ts: PORT, CORS_ORIGIN, DATA_DIR
- [ ] schemas/character.ts, schemas/weapon.ts, schemas/artifact.ts
- [ ] semantic checks: ссылки, файлы, дубли, чужие имена
- [ ] validate:data скрипт + тесты

## Батч 3 — сборка/зависимости/конфиг

- [ ] client/package.json: убрать autoprefixer/postcss, typescript явно, build = tsc -b && vite build
- [ ] корневые скрипты: build, typecheck, lint, test, validate:data
- [ ] .env.example, README
- [ ] CI: typecheck, lint, test, build, validate:data

## Батч 4 — данные/API

- [ ] Weapon.id/Artifact.id, baseAtk: string, image: [string, string], Weapon.type
- [ ] teams.json + ссылки, убрать копипаст gameplay
- [ ] терминология статов, silver_light, пометка sacrificer's_staff
- [ ] судьба /api/characters/:id

## Батч 5 — архитектура клиента

- [ ] useGameData, Sidebar/Filters, CharacterList, useCharacterSelection
- [ ] упростить анимацию (activeCharId + key + CSS)
- [ ] error boundary
- [ ] деплинк ?char=, a11y, тесты
