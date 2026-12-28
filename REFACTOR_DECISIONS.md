# Refactor decisions

## 2026-12-27
- Валидатор: A2+ — zod в `server/src/schemas`, семантические проверки своим кодом.
  `shared` остаётся type-only. Схемы типизировать через `shared`: `z.ZodType<Character>`.
- Поиск: B1 с ранжированием (name > русский label стихии/оружия > notes).
- Частичное состояние: C1 + дедуп запросов для StrictMode (AbortController + in-flight).
- `sacrificer's_staff`: D1 — оставить 620/9.2% до подтверждения источника, пометка в README.
- `gameplay` / `notes`: E1 — оставить как есть, валидатор запрещает дублирование внутри персонажа.
- Справочник статов: F1 — канонический список в валидаторе + разбор составных строк.
- Деплинк: `?char=<id>` без роутера. Ремаунт `CharacterCard` по `key` оставляем.
- ESLint для `server/shared`: H — добавляем, flat config, переносимый.
- Сервер мигрирует на Nest.js: сервисы/схемы/config framework-agnostic;
  Express-обвязку не трогаем.