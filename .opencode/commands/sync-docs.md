---
description: 'Синхронизирует PLAN.md и SESSION_LOG.md с текущим состоянием кода'
model: opencode-go/glm-5.3-flash#low
---

Прочитай `git diff --stat` и `git status --short`.
Обнови `PLAN.md`: отметь `[x]` только те пункты, которые реально закрыты в коде и проходят проверки.
Добавь запись в `SESSION_LOG.md` по шаблону:

## YYYY-MM-DD — батч N: короткий заголовок (до ~60 символов)

- Сделано: 2–4 буллета по делу
- Осталось: 1–2 буллета
- Проверки: typecheck / lint / test / build / validate:data / format:check — зелёные (или что упало)

Не трогай `CODE_REVIEW.md`. Не коммить.
