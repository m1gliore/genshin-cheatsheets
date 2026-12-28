# Отчёт по анализу проекта `genshin-cheatsheets`

**Дата:** 27.12.2026
**Область анализа:** `client/`, `server/`, `shared/`, конфигурация сборки, данные `server/data/*.json`, ссылки на ассеты в `client/public/images/`.

**Как проверялось:**

- ручное чтение всех исходников и JSON-данных;
- `tsc --noEmit` для `client` и `server`, пробная сборка сервера `tsc -p server/tsconfig.json --outDir <temp>`;
- production-сборка клиента `vite build` (в temp-каталог) с анализом итогового CSS;
- `eslint .` в `client`;
- скрипт-валидация ссылочной целостности данных (id оружия/артефактов, пути к картинкам, дубликаты, допустимые значения enum);
- запуск `dataService` через `tsx`.

---

## 1. Сводка

| # | Приоритет | Проблема | Где |
|---|-----------|----------|-----|
| 1 | **P0** | Устаревшие сгенерированные файлы `shared/types.d.ts` ломают `tsc` и сборку сервера | `shared/`, `server/`, `client/` |
| 2 | **P1** | Геймплей «Митя» (команды, таланты, созвездия) полностью скопирован у «Водяницы» и противоречит его же заметкам | `server/data/characters.json` |
| 3 | **P1** | Динамический Tailwind-класс `hover:${...}` не попадает в CSS — hover-рамка «Лучшего оружия» не работает | `CardWeapons.tsx:25` |
| 4 | **P1** | Ключевая информация доступна только по hover-тултипу: недоступна с клавиатуры/на тач-устройствах, обрезается `overflow-hidden` | `Tooltip.tsx`, `CharacterCard.tsx`, `CardGameplay.tsx` |
| 5 | **P1** | ESLint не проверяет ни одного `.ts/.tsx`; сборка клиента не проверяет типы; нет скриптов `typecheck`/`build` в корне | `client/eslint.config.js:10`, `client/package.json:8` |
| 6 | **P1** | Нет рантайм-валидации JSON; ошибки данных «тихо» маскируются пустыми блоками и подменой элемента на Hydro | `dataService.ts`, `CardWeapons.tsx`, `CardArtifacts.tsx`, `CardProfile.tsx` |
| 7 | **P1** | Гонка таймеров и мигание при переключении персонажа | `App.tsx:62-78, 181-186` |
| 8 | **P2** | Общие типы не соответствуют реальным данным (`id` обязателен, но отсутствует везде; `image: string \| string[]`; нет типа оружия) | `shared/types.ts`, `weapons.json`, `artifacts.json` |
| 9 | **P2** | Пустые контейнеры талантов/созвездий при пустых массивах, `any`, неверная подпись «Важность», конфликт `transition-*` | `CardGameplay.tsx` |
| 10 | **P2** | Сервер: ошибки не логируются, синхронное чтение в обработчике запроса, кэш не инвалидируется, `tsx watch` не видит изменения JSON | `server/src/**` |
| 11 | **P2** | Захардкоженный порт в двух местах, открытый CORS, нет конфигурации окружения и API-base для production-сборки | `server/src/index.ts:6,9`, `vite.config.js:15` |
| 12 | **P2** | Мёртвый эндпоинт `/api/characters/:id`, клиент тянет все данные целиком | `apiRoutes.ts:8`, `App.tsx:38-60` |
| 13 | **P2** | Неиспользуемые зависимости, мёртвый CSS, устаревший `server/dist/index.js`, сгенерированные файлы в дереве исходников | `client/package.json`, `server/package.json`, `index.css`, `shared/`, `server/dist/` |
| 14 | **P3** | Кириллическая `с` в имени файла `сlaymore.png` и в путях к нему | `constants.ts:73,90` |
| 15 | **P3** | Доступность и мелочи: `lang="en"`, кнопки-иконки без имён, поиск без `trim`/нормализации `ё`, неработающий `memo`, README от шаблона Vite | `index.html`, `App.tsx`, карточки |
| 16 | **P3** | Спорные и несогласованные данные: `baseAtk: 620` у `sacrificer's_staff`, разнобой терминов (`HP%` / `Процент от HP`), неиспользуемое оружие `silver_light` | `server/data/*.json` |

---

## 2. Критические и высокоприоритетные проблемы

### P0-1. Устаревшие сгенерированные файлы в `shared/` ломают типизацию и сборку сервера

**Где:** `shared/types.ts` (строки 57–81) vs `shared/types.d.ts` (48 строк), `server/tsconfig.json:12-20`, `client/tsconfig.json:20-22`.

**Суть.** `shared` — composite-проект с `declaration: true` и `outDir` по умолчанию (то есть прямо в `shared/`). Рядом с `types.ts` лежат результаты прошлой сборки: `types.js`, `types.d.ts`, `types.d.ts.map`, `types.js.map`, `tsconfig.tsbuildinfo`. В `types.ts` уже добавлены `Weapon`, `Artifact`, `ArtifactBonus`, `WeaponsDict`, `ArtifactsDict`, а в `types.d.ts` их нет — файлы устарели.

`server` и `client` ссылаются на `../shared` через `references`, поэтому TypeScript использует **сгенерированный `types.d.ts`**, а не `types.ts`.

**Подтверждение (воспроизводится):**

```text
> npx tsc --noEmit -p client/tsconfig.json
client/src/App.tsx(15,3): error TS2305: Module '"@shared/types"' has no exported member 'ArtifactsDict'.
client/src/App.tsx(16,3): error TS2305: Module '"@shared/types"' has no exported member 'WeaponsDict'.
... (всего 8 ошибок)

> npx tsc --noEmit -p server/tsconfig.json
server/src/services/dataService.ts(3,21): error TS2305: Module '"@shared/types"' has no exported member 'ArtifactsDict'.
server/src/services/dataService.ts(3,36): error TS2305: Module '"@shared/types"' has no exported member 'WeaponsDict'.
```

- `yarn workspace server build` (`tsc`) завершается с кодом 2 (при этом JS всё равно эмитится, т.к. `noEmitOnError` не включён — сборка «падает», но оставляет артефакты).
- Если временно убрать `references` (свежие типы) — и клиент, и сервер проходят `tsc` без ошибок. То есть проблема именно в устаревших артефактах.

**Дополнительно:**

- `server/dist/index.js` — это старая версия сервера (только `GET /api/characters` и `/:id`, `require("../data/characters.json")`), не соответствующая текущему `src`. Запуск `node dist/index.js` без пересборки отдаёт другой API.
- `.gitignore` содержит `dist` и `node_modules`, но **не содержит** `*.tsbuildinfo`, `shared/types.js`, `shared/types.d.ts`, `shared/*.map` — сгенерированные файлы не игнорируются и попадают в дерево исходников.
- В окружении `node_modules` общий (yarn workspaces), отдельные `client/node_modules/.bin/*` указывают на корневой `node_modules` — это нормально для yarn v1, не ошибка.

**Почему это важно.** Любое изменение общих типов не доезжает до потребителей без ручной пересборки `shared`; `tsc`/`build` сервера «из коробки» красные; устаревшие `.js`/`.d.ts` в дереве исходников — источник трудноуловимых багов (см. раздел 4.1 про резолв `@shared/types` в Vite).

**Как исправить:**

1. Удалить из дерева `shared/types.js`, `shared/types.d.ts`, `shared/*.map`, `*.tsbuildinfo`, `server/dist/`; добавить их в `.gitignore`.
2. Собирать через `tsc -b` (build mode сам пересобирает `shared` перед `server`), а не `tsc -p`. В `server/package.json`: `"build": "tsc -b"`.
3. Либо вообще избавиться от эмита `shared`: сделать его чисто type-only (например, `emitDeclarationOnly` в `dist/` или отказаться от `references` и вынести общие типы в `shared` с `rootDir` выше — на выбор). Для type-only пакета `module: CommonJS` + `main: types.js` не нужны.

---

### P1-2. Данные «Митя» полностью скопированы у «Водяницы»

**Где:** `server/data/characters.json` — `mitya.gameplay` (строки 69–171) и `vodyanitsa.gameplay` (строки 203–305), заметки Митя (строки 61–68).

**Суть.** Блок `gameplay` у «Митя» байт-в-байт совпадает с блоком «Водяницы» (проверено программно: `JSON.stringify(mitya.gameplay) === JSON.stringify(vodyanitsa.gameplay)`):

- команды «Заморозка» (Водяница, Скирк, Фурина, Эскофье) и «Звёздное рассеивание» — при том что Митя, судя по заметкам, основной ДД/саб-ДД с упором в мастерство стихий;
- описание талантов: «Обеспечивает лечение и срезает резисты (Гидро, Крио, Анемо)», «Обычная атака — не используется»;
- созвездия: «…зависящий от максимального HP Водяницы», «…баффает макс. HP самой Водянице».

**Противоречие внутри одной карточки:** заметки Митя говорят «Приоритет талантов (ДД): Атака -> Ульта» и «Мастерство стихий: 400–500», а скопированный `gameplay` — «Элем. навык (E) — high, Обычная атака — low, не используется». Пользователь видит взаимоисключающие рекомендации.

**Почему это важно.** Это не косметика: карточка персонажа — основной контент приложения, и для Митя она целиком неверна. Ошибка не была поймана, потому что нет ни валидации, ни тестов данных (см. P1-6 и раздел 4.2).

**Как исправить:**

1. Заполнить реальный `gameplay` для Митя (или временно убрать блок, чтобы не показывать ложь).
2. Добавить проверки-«смоки» для данных: например, запрет упоминания имён/ID других персонажей в текстах команды/талантов/созвездий, уникальность блоков `gameplay`, сверка «приоритет талантов» из `notes` со структурой `talents`.
3. Нормализовать команды (общий справочник `teams` по id), чтобы одинаковые команды не копировались в каждый персонаж (см. раздел 4).

---

### P1-3. Динамический Tailwind-класс `hover:${elementData.theme.border}` не генерируется

**Где:** `client/src/components/CharacterCard/CardWeapons.tsx:25`

```tsx
className={`... hover:shadow-md hover:${elementData.theme.border} group`}
```

**Суть.** Tailwind v4 ищет классы статическим сканированием исходников. Строка `hover:${...}` не является кандидатом; в `constants.ts` есть только полные литералы `border-cyan-200`, `border-indigo-200`, …, но **не** `hover:border-cyan-200`.

**Подтверждение.** В собранном CSS (`vite build`):

| Класс | В CSS |
|-------|-------|
| `hover\:border-cyan-200` | ❌ нет |
| `hover\:border-indigo-200` / `-red-` / `-purple-` / `-teal-` / `-green-` | ❌ нет |
| `hover\:border-amber-200` | ✅ есть (случайно — этот литерал встречается в `CardArtifacts.tsx:23`) |
| `border-cyan-200` | ✅ есть (литерал в `constants.ts`) |

**Результат.** При наведении на карточку «Лучшее оружие» цвет рамки не меняется ни для одной стихии (кроме случайного amber). Остальные динамические классы (`theme.dot`, `theme.glow`, `theme.lightBg`, `theme.icon`, `theme.textHover`, `theme.border` в `CardWeapons.tsx:72`) работают, потому что это полные литералы из `constants.ts`.

**Как исправить.** Хранить в `ELEMENTS_CONFIG.theme` полные имена классов, включая вариант:

```ts
theme: { border: 'border-cyan-200', borderHover: 'hover:border-cyan-200', ... }
```

…и подставлять `elementData.theme.borderHover` целиком. Либо статическая map-функция `getHoverBorder(element)` с полными литералами. Проверять — поиском по собранному CSS.

---

### P1-4. Тултипы — единственный носитель важной информации, но они недоступны без мыши и обрезаются

**Где:** `client/src/components/ui/Tooltip.tsx`, `client/src/components/CharacterCard/CharacterCard.tsx:15,18`, `CardGameplay.tsx:59-74, 94-121, 145-161`, `CardWeapons.tsx:35-82, 95-118`, `CardArtifacts.tsx:30-73, 80-121`.

**Суть.**

1. **Только hover.** Показ завязан на `group-hover:opacity-100 group-hover:visible` (строки 38–39). Нет `group-focus-within`, триггеры — обычные `div` без `tabIndex` и без `aria-describedby`; контент скрыт через `visibility: hidden` (`invisible`), то есть исключён из дерева доступности. На тач-устройствах `:hover` ненадёжен/не срабатывает — описания созвездий, бонусы артефактов, пассивки оружия, роли в командах и описания талантов **невозможно прочитать**. При этом это основные данные приложения.
2. **Обрезание.** Тултип — `position: absolute`, ширина фиксированная `w-80` (320px), позиционируется относительно триггера и не порталится. Его предки обрезают overflow:
   - корень `CharacterCard`: `overflow-hidden` (`CharacterCard.tsx:15`);
   - правая колонка: `overflow-y-auto overflow-x-hidden` (`CharacterCard.tsx:18`).
   На узких экранах (< 768px) доступная ширина правой колонки — это ширина окна минус `p-8` (64px) у контентной области и `p-6` (48px) у самой карточки, т.е. уже при окне 400px она меньше 320px; центрированный тултип `position="bottom"` в `CardWeapons` выходит за левый/правый край и режется `overflow-x-hidden`. Тултипы `align="left"` в `CardGameplay` у правых элементов (аватары команд, созвездия) выходят за правую границу на узких экранах. Вертикально тултипы у нижней/верхней кромки скролл-контейнера тоже подрезаются его границами.
3. **Мелочи:** `key={i}` для `stats` (`Tooltip.tsx:51`); нет `role="tooltip"`; `w-80` не адаптируется.

**Как исправить.** Взять готовый примитив (Radix Tooltip / Headless UI / Ark) с порталом, `fixed`-позиционированием и авто-флипом, либо: рендер через `createPortal` в `document.body`, расчёт позиции + flip/shift, показ по `focus-visible` и по клику/тапу. Как продуктовое улучшение — не прятать ключевую информацию (бонусы сетов, эффекты созвездий) в тултипы, а показывать инлайн или в раскрывающихся секциях.

---

### P1-5. ESLint не проверяет TS/TSX, а сборка клиента не проверяет типы

**Где:** `client/eslint.config.js:10`, `client/package.json:8`, корневой `package.json`, корневой `tsconfig.json`.

**Суть и подтверждение.**

- В `eslint.config.js` единственный блок с `files: ['**/*.{js,jsx}']`. `typescript-eslint` не подключён.
  - `eslint src` → `You are linting "src", but all of the files matching the glob pattern "src" are ignored` (exit 2);
  - `eslint src/App.tsx` → `File ignored because no matching configuration was supplied`;
  - `eslint .` → exit 0, проверяются только `vite.config.js` и `eslint.config.js`.
  Итог: `yarn workspace client lint` — фикция, весь `src/**/*.ts(x)` не линтится. Поэтому, например, `(char: any)` в `CardGameplay.tsx:57`, неиспользуемые `catch (error)` и т.п. не ловятся.
- `client/package.json`: `"build": "vite build"` — без `tsc`. `vite` типы не проверяет.
- Корневой `tsconfig.json` ссылается только на `shared` и `server`; `client` в solution-сборку не входит.
- В корне нет скриптов `build`, `typecheck`, `lint`, `test`; у сервера нет `start` для продакшена.

**Как исправить.**

- Подключить `typescript-eslint` (flat config), добавить `files: ['**/*.{ts,tsx}']`, включить `react-hooks` правила.
- `"build": "tsc -b && vite build"` для клиента (и отдельный `typecheck`).
- В корень: `"typecheck": "tsc -b"`, `"lint": "yarn workspace client lint && ..."`, `"build": "..."`.
- Серверу — `"build": "tsc -b"`, `"start": "node dist/index.js"`.

---

### P1-6. Нет валидации данных; ошибки данных «тихо» деградируют UI

**Где:** `server/src/services/dataService.ts:12,18,30,37`; `CardWeapons.tsx:16,18-19,34`; `CardArtifacts.tsx:16-17,29,76`; `CardProfile.tsx:15,17`.

**Суть.**

- `JSON.parse(fs.readFileSync(...)) as Character[] / as ArtifactsDict / as WeaponsDict` — единственная «проверка». Общие типы существуют только на этапе компиляции; ссылки `bestWeaponId`, `altWeaponIds`, `bestArtifactId`, `altArtifactId`, `element`, `weaponType` не проверяются нигде.
- UI маскирует битые данные:
  - нет `bestWeapon` → карточка «Лучшее оружие» с заголовком и пустым телом (`bestWeapon &&`, строка 34);
  - нет id в `altWeaponIds` → `.filter(Boolean)` молча выбрасывает (строка 19);
  - нет артефакта → пустой блок «Сеты артефактов» (`CardArtifacts.tsx:16-17,29,76`);
  - неизвестная стихия → `ELEMENTS_CONFIG[element] || ELEMENTS_CONFIG.Hydro` подставляет **Гидро** (`CardProfile.tsx:15`, `CardWeapons.tsx:16`), то есть карточка показывает заведомо ложные цвета/иконки вместо ошибки.
- Показательный факт: все 60 id оружия, 17 id артефактов и все пути к картинкам сейчас валидны (проверено скриптом) — но поймать ошибку вроде P1-2 или опечатку в id нечем.

**Как исправить.**

- Схемы (zod/typebox/JSON Schema) в `shared`, общие для сервера, скрипта проверки и тестов; валидировать при загрузке на старте сервера и падать с понятной ошибкой (fail fast), а не отдавать 500 на каждый запрос.
- Скрипт `validate:data` (± тест), проверяющий также перекрёстные ссылки и наличие файлов картинок; запускать в CI и перед build.
- Явные пустые состояния в UI («Данные не найдены»), убрать подмену элемента на Hydro (оставить явную ошибку/`Unknown`).

---

### P1-7. Гонка таймеров при переключении персонажа

**Где:** `client/src/App.tsx:62-78` (эффект перехода), `App.tsx:181-186` (обработчик клика).

```tsx
onClick={() => {
  if (activeChar?.id !== char.id) {
    setIsTransitioning(false);
    setShowContent(false);
    setTimeout(() => setActiveChar(char), 150); // ← таймер нигде не хранится и не отменяется
  }
}}
```

**Суть.**

- Таймер из обработчика клика не сохраняется и не очищается: при быстрых кликах по A → B создаются два таймера; оба срабатывают, `activeChar` успевает стать A (карточка A монтируется и запускает свою анимацию), затем B — визуальное мигание/лишний рендер. При размонтировании компонента таймер тоже не очищается.
- Клик по **текущему** активному персонажу в течение 150 мс после клика по другому игнорируется (`activeChar?.id === char.id`), но отложенное переключение на другого всё равно произойдёт — последнее действие пользователя («остаться на текущем») не выполняется.
- `CharacterCard` размонтируется на каждом переключении (`showContent &&`, строка 217), поэтому сбрасывается состояние `SafeImage` (повторные запросы к битым картинкам), скролл и т.п.
- `memo` на `CardProfile/CardWeapons/CardArtifacts/CardGameplay` из-за постоянного ремаунта не даёт эффекта.

**Как исправить.** Один `useRef` с таймером и очисткой в `useEffect`/`useCallback`; либо вообще отказаться от ручной машины состояний `isTransitioning`/`showContent`: хранить `activeCharId`, рендерить карточку с `key={activeCharId}` и CSS-анимацией появления. Хранить id, а не объект `Character`.

---

## 3. Логические ошибки среднего и низкого уровня

### Клиент

**`client/src/App.tsx`**

- Загрузка (38–60): нет `AbortController`/флага отмены; в dev `StrictMode` дважды выполняет эффект (двойной набор запросов); ошибки — строки (`Promise.reject("Ошибка персонажей")`), в UI выводится «Ошибка: Ошибка персонажей»; нет повтора; падение любого из трёх запросов кладёт весь экран (нет частичного состояния). P2.
- Поиск (82–84): нет `trim()`, нет нормализации `ё → е` (запрос «алеша» не найдёт «Алёша», « алёша » — ничего), ищет только по `name`. P3.
- Лишние приведения `id as ElementType` / `id as WeaponType` (145, 158) — `ElementFilter.id` и `WeaponFilter.id` уже типизированы. P3.
- Кнопки фильтра оружия (155–171) без `title`/`aria-label`; у кнопок стихий `title={id}` на английском, `alt={id}`. P2 (a11y).
- `useDeferredValue`/`useMemo` на списке из 15 элементов — безвредно, но бессмысленно. P3.

**`client/src/components/ui/Tooltip.tsx`**

- `stats.map((s, i) => <div key={i}>)` (51) — индекс как ключ.
- `w-80` фиксирован, нет адаптива; только hover (см. P1-4).

**`client/src/components/ui/SafeImage.tsx`**

- Логика `failedSrc === src` корректна (сброс при смене `src`). Мелочи: нет `loading="lazy"`/`decoding="async"`.

**`client/src/config/constants.ts`**

- Кириллическая `с` в `сlaymore.png` (строки 73 и 90); на диске файл тоже с кириллической `с` (U+0441), поэтому сейчас работает, но путь хрупкий: percent-encoding в URL, проблемы с регистронезависимыми ФС/инструментами, легко перепутать с латинской `c` при правках. Переименовать в `claymore.png`. P3.
- Дублирование: `ELEMENTS_CONFIG[*].iconPath` повторяет `ELEMENT_FILTERS[*].img`; `WEAPON_TYPES_CONFIG[*].iconPath` повторяет `WEAPON_FILTERS[*].img`; стили фильтров оружия захардкожены в `App.tsx:159-169`, а не берутся из конфига. Добавление стихии/типа оружия требует правок в 2–3 местах. P3.
- `Claymore` и `Polearm` в качестве `DefaultIcon` используют `Sword` (косметика fallback-иконки). P3.

**`client/src/components/CharacterCard/CardWeapons.tsx`**

- `ELEMENTS_CONFIG[element] || ELEMENTS_CONFIG.Hydro` (16) — см. P1-6.
- `hover:${elementData.theme.border}` (25) — см. P1-3.
- Иконка `Sword` для строки базовой атаки у всех типов оружия, включая катализаторы и луки (67). Косметика. P3.
- `key={idx}` для альтернатив (94) — лучше `weapon.id`/id из `altWeaponIds`. P3.
- Отсутствующее лучшее оружие → пустая карточка (34), отсутствующие альтернативы → тихо пропадают (19) — см. P1-6.

**`client/src/components/CharacterCard/CardArtifacts.tsx`**

- `Array.isArray(image)` предполагает ровно 2 элемента и обращается к `image[1]` без проверки длины (39–58, 88–107). Сейчас спасает только проверка `!src` в `SafeImage`. Тип `string | string[]` не гарантирует пару. P2.
- Почти полное дублирование разметки блока «Лучший выбор» и «Альтернатива» (29–74 vs 76–123) — вынести в компонент с `variant`. P2 (сопровождаемость).
- `key={idx}` для `subStats` (159). P3.
- `altArtifactId` с несуществующим id → альтернатива молча скрыта (17, 76). P2.

**`client/src/components/CharacterCard/CardGameplay.tsx`**

- Пустые массивы: для `talents` (85) и `constellations` (137) проверяется только истинность массива, а не `length > 0` (в отличие от `teams`, строка 45). При `[]` рисуется пустая карточка с заголовком. Аналогично `notes?.map` (26) при пустом массиве — пустой зелёный блок; `?.` избыточен, `notes` обязателен. P2.
- `(char: any, charIdx: number)` (57) — тип `TeamCharacter` уже есть в `shared/types.ts`, но не импортирован. P2.
- `stats={[{ label: "Важность", value: talent.desc }]}` (96): подпись «Важность», а выводится описание (`desc`); реальный приоритет (`high/medium/low`) передан только цветом и в тексте не показан. P2.
- Строка 65: одновременно `transition-colors` и `transition-transform` на одном элементе — в сгенерированном CSS `transition-transform` идёт позже и перекрывает `transition-colors` (проверено по собранному CSS), поэтому смена цвета рамки при hover происходит без анимации. Оставить один `transition`/`transition-all`. P3.
- `cursor-pointer` на некликабельных аватарах (65). P3.
- Избыточная проверка `gameplay?.talents &&` внутри уже проверенного `gameplay &&` (123). P3.
- `key={idx}` для команд, участников, талантов (51, 57, 91). P3.

**`client/src/components/CharacterCard/CardProfile.tsx`**

- Молчаливые fallback'и `|| ELEMENTS_CONFIG.Hydro` и `|| WEAPON_TYPES_CONFIG.Sword` (15, 17) — маскируют ошибки данных. P2.

**`client/src/index.css`**

- `.animate-fade-in-up` и `@keyframes fadeInUp` (43–56) нигде не используются — мёртвый CSS (проверено поиском по `src`). P3.
- Комментарий к `.tooltip-scrollbar` говорит «для тултипов», а класс применяется к списку персонажей в сайдбаре (`App.tsx:176`); тултипы используют Tailwind-утилиты `scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent` (`Tooltip.tsx:47`), которые в v4 действительно генерируются (проверено). Переименовать класс/поправить комментарий. P3.

**`client/index.html`**

- `<html lang="en">` при русскоязычном интерфейсе (строка 2); `<title>genshin-cheatsheets</title>` (7). P3.

**`client/vite.config.js`**

- Целевой порт прокси захардкожен `http://localhost:5000` (15) и дублирует `PORT` сервера. P2 (см. раздел 4.3).

### Сервер

**`server/src/services/dataService.ts`**

- Синхронное `readFileSync` в обработке первого запроса — блокирует event loop (для мелких файлов терпимо, но данные статичны — логичнее загрузить на старте). P2.
- `JSON.parse` без валидации и без типа возврата (12); `as`-приведения (18, 30, 37). P1-6.
- Кэш никогда не инвалидируется; `tsx watch` следит за импортированными модулями, а JSON читается через `fs` — правки в `server/data/*.json` в dev не подхватываются до ручного перезапуска. P2.
- Путь `path.join(__dirname, '../../data', filename)` корректен и для `src/services` (tsx), и для `dist/services` (tsc) — проверено. OK.

**`server/src/controllers/apiController.ts`**

- Четыре однотипных `try/catch`; `catch (error)` — переменная не используется, ошибка нигде не логируется: при битом JSON или исключении в сервисе клиент получает 500 без сообщения, а в консоли — тишина. P2.
- `req.params.id as string` (16) — приведение избыточно. P3.
- Стоит вынести обработку ошибок в централизованный error-middleware (и логировать), а обработчики сделать компактными.

**`server/src/index.ts`**

- `const PORT = 5000` (6) — не читается `process.env.PORT`; нет обработки ошибки `listen` (EADDRINUSE). P2.
- `app.use(cors())` (9) — открыто для любых origin; для same-origin/Vite-proxy развёртывания не нужно, для продакшена лучше ограничить origin. P2.
- `app.use(express.json())` (10) — не используется (нет POST/PUT). P3.
- Нет обработчика 404 для `/api/*` (Express вернёт HTML) и нет экспорта `app` отдельно от `listen` — тестировать неудобно. P2.
- Слои `routes → controllers → services` — хорошая структура, замечание только к обвязке. OK.

### Сборка, зависимости, конфигурация

- `client/package.json`: неиспользуемые `autoprefixer` и `postcss` (Tailwind v4 подключён через `@tailwindcss/vite`, PostCSS-конфига в проекте нет); `typescript` не объявлен в клиенте и берётся из корня (hoisting) — при отдельной установке `client` типчек сломается. P3.
- `server/package.json`: неиспользуемые `nodemon` и `ts-node` (используется `tsx`). P3.
- `client` `build` без `tsc`, `server` `build` = `tsc` вместо `tsc -b` — см. P1-5 и P0-1. P1.
- Production-клиент делает `fetch("/api/...")` (`App.tsx:40-46`) — работает только через Vite dev-proxy или внешний reverse-proxy; нет `VITE_API_URL`/base URL, нет инструкции по деплою. P2.
- `README.md` — дефолтный README шаблона Vite на английском: ни запуска, ни архитектуры, ни формата данных, ни API. P2.
- Нет тестов, CI, `.env.example`, Prettier/EditorConfig. P2.

---

## 4. Архитектурные замечания

### 4.1. Пакет `shared`: типы, сборка, алиасы

- Пакет задуман как общий, но фактически содержит только типы. При этом он настроен как компилируемый CommonJS-пакет (`module: CommonJS`, `main: types.js`, `types: types.d.ts`, `composite: true`) и складывает результаты сборки рядом с исходником (`shared/types.js`, `.d.ts`, карты). Это первопричина P0-1.
- **Двойная семантика спецификатора `@shared/types`:**
  - в `tsconfig` это `paths`-алиас на файл `../shared/types` (TS при отсутствии references берёт `types.ts`);
  - в `node_modules` это workspace-пакет `@shared/types` (symlink `node_modules/@shared/types -> shared`) с `main: types.js`/`types: types.d.ts`.
  В Vite алиас `@shared` → `../shared`; порядок расширений Vite по умолчанию — `.mjs, .js, .mts, .ts, …` (проверено в `node_modules/vite/dist/node/chunks/node.js`), то есть **`.js` имеет приоритет над `.ts`**. Сейчас все импорты из `@shared/types` — type-only и вырезаются esbuild/TS при компиляции, поэтому «прокатывает». Но как только из `shared` появится **любой runtime-импорт** (константа, enum, функция, zod-схема), Vite молча подключит устаревший `shared/types.js` (пустую CommonJS-заглушку), а `tsc` при этом будет проверять `types.ts` — классическая ловушка.
- **Рекомендация:** один канонический способ импорта. Либо `shared` — чисто типы (без JS-эмита, импорт через `paths`/алиас на `.ts`, package.json без `main`), либо полноценный workspace-пакет, который собирается в `dist/` и импортируется по имени пакета (`@shared/types`), а сырые `.js/.d.ts` в `shared/` удаляются. Смешивать оба способа не стоит.

### 4.2. Модель данных и контент

- **Типы ≠ данные:**
  - `Weapon.id` (`shared/types.ts:58`) и `Artifact.id` (`:72`) обязательны, но отсутствуют у **всех** 60 оружий и 17 артефактов (проверено: 0/60 и 0/17). Поля не используются — либо убрать из типов, либо добавить в данные (и тогда использовать как ключ/`key` в списках).
  - `Weapon.baseAtk: string | number` (`:61`) — в данных всегда строка; объединение только размывает тип.
  - `Artifact.image: string | string[]` (`:75`) не описывает контракт «ровно 2 картинки», который зашит в `CardArtifacts`. Лучше `image: string` + `image2?: string` или кортеж `[string, string]`.
  - Нет `Weapon.type` — невозможно проверить, что персонажу-катализатору не назначен лук (и наоборот); данные о типе оружия нигде не хранятся.
  - `Character.gameplay?` необязателен, и он есть только у 2 из 15 персонажей — раздел «Геймплей и синергия» отсутствует у 13 карточек. Нужно либо заполнить данные, либо явно предусмотреть заглушку/скрытие пустого раздела (сейчас он просто не рендерится, что ок).
  - `Character.notes` содержит текстовые «Приоритет талантов: …», дублирующие структурированные `gameplay.talents[].priority` (и, как видно на Митя, противоречащие им). Оставить один источник истины.
  - Формы данных несогласованы: `characters` — массив, `weapons`/`artifacts` — словари по id.
  - `TeamCharacter` не связан с `Character` по id (только `name` + `image`), поэтому команды нельзя валидировать/линковать.
- **Дублирование контента:** команды целиком копируются в `gameplay` каждого персонажа (см. P1-2 — копия сразу разошлась с оригиналом). Нормализация (справочник `teams` + ссылки) уберёт дублирование и даст возможность проверять целостность.
- **Контент и ассеты разнесены по пакетам:** JSON в `server/data`, картинки в `client/public/images`. Добавление персонажа требует синхронных правок в двух пакетах и нескольких файлах без какого-либо инструмента. Варианты: перенести контент в общий `content/`/`data/` в корне, или оставить как есть, но добавить валидатор, который проверяет и JSON, и наличие файлов.
- **Терминология:** `subStats` смешивает «HP%» и «Процент от HP», в `weapons.json` — «22,1%» и «22.1%». Стоит нормализовать (и лучше вынести статы в enum-справочник).
- **Неиспользуемое оружие:** `silver_light` не указан ни у одного персонажа. Не ошибка, но мёртвая запись (либо забыли добавить в сборки).
- **Подозрительное значение:** `sacrificer's_staff` — `baseAtk: "620"`, единственное значение вне стандартных тиров (401, 454, 510, 565, 608, 674, 741), и `bonusStat: "Шанс крит. попадания 9.2%"`. Похоже на опечатку/вымышленные данные — проверить по источнику.

### 4.3. API и сервер

- `/api/characters/:id` (`apiRoutes.ts:8`, `getCharacter`, `getCharacterById`) клиентом не используется: `App.tsx` тянет сразу `/api/characters`, `/api/artifacts`, `/api/weapons` и фильтрует локально. При этом `/api/characters` отдаёт и полные `gameplay`-блоки, которые списку не нужны. Для текущих объёмов (30 + 47 + 18 КБ) это не проблема производительности, но контракт API размыт. Варианты: (а) список — облегчённые `CharacterSummary`, детали — по `/characters/:id` при выборе; (б) оставить как есть, но задокументировать и не поддерживать мёртвый эндпоинт.
- Данные загружаются лениво при первом запросе, а не на старте; ошибка чтения/парсинга не видна в логах и повторяется на каждом запросе (кэш остаётся `null`). Лучше: загрузка + валидация на старте (fail fast), в dev — возможность перечитать файл.
- `app` создаётся и сразу слушает порт в одном модуле — нельзя импортировать для интеграционных тестов (supertest). Разделить `app.ts` и `server.ts`.
- Конфигурация: порт, CORS-origin, путь к данным — через env с дефолтами; в dev-прокси Vite — тот же env/переменная.
- Обработка ошибок: централизованный error-middleware + логирование; сейчас `catch` глотает ошибку.

### 4.4. Клиентская архитектура

- `App.tsx` (234 строки) смешивает загрузку данных, фильтрацию, машину состояний анимации и вёрстку сайдбара/контента. Стоит разнести: `useGameData()` (загрузка + ошибки + ретрай), `Sidebar`/`Filters`, `CharacterList`, `useCharacterSelection()`.
- Машина анимации на `isTransitioning` + `showContent` + трёх `setTimeout` (10/50/150 мс) хрупкая (P1-7). Достаточно `key={activeCharId}` + CSS-анимация появления или `framer-motion`; хранить `activeCharId: string | null`, а объект персонажа получать через `useMemo`/`find`.
- Нет error boundary: любое исключение рендера (например, неожиданная форма артефакта) даёт белый экран.
- `CharacterCard` размонтирует содержимое при каждом переключении — `memo` на дочерних компонентах бесполезен; при желании сохранять состояние (скролл, ошибки картинок) — не размонтировать, а менять пропсы.
- Нет маршрутизации/деплинков: выбранный персонаж не отражается в URL, перезагрузка страницы сбрасывает выбор; для справочника это полезная фича (`?char=valeriy` или `/characters/valeriy`).
- Стили как данные (`constants.ts` с Tailwind-классами + конкатенация в рантайме) хрупкие (P1-3). Если оставлять подход — хранить только полные литералы (включая варианты `hover:`/`group-hover:`), либо перейти на CSS-переменные/`data-*` атрибуты.
- Доступность: `lang="en"`, hover-only тултипы, иконочные кнопки без доступных имён, `cursor-pointer`/hover-эффекты на некликабельных `div`, контраст `text-slate-400` на тёмном фоне стоит проверить.
- Тестирование: нет ни одного теста (юнит, компонентные, API, данных). Минимум — тесты валидации данных и пары компонентов (например, `CardWeapons` при отсутствующем оружии, фильтрация в `App`).

---

## 5. Проверено и ошибкой не является

Чтобы отделить реальные проблемы от ложных срабатываний:

- **Одинаковый `skillEffect` у `summit_shaper` и `memory_of_dust`** — это одна и та же пассивка серии «Золотое величество» (Golden Majesty) у оружия с щитами; дублирование корректно.
- **Одинаковый `skillEffect` у `favonius_lance`, `favonius_warbow`, `favonius_codex`** — общая пассивка серии «Фавоний»; корректно.
- **Две записи «2 части» в `2_atk_pieces` и `2_em_pieces`** — намеренное представление сборки 2+2; дублирование бонуса корректно (хотя подписи в тултипе можно уточнить).
- **Ссылочная целостность:** все `bestWeaponId`, `altWeaponIds`, `bestArtifactId`, `altArtifactId` существуют в соответствующих словарях; все пути к картинкам (персонажи, оружие, артефакты, аватары команд, иконки статов/стихий/типов оружия) ведут на существующие файлы; все `element`, `weaponType`, `rarity`, `priority`, `constellations[].level` — валидные значения; дублей id персонажей нет; `bestWeaponId` не входит в `altWeaponIds`; у всех персонажей по 4 альтернативы.
- **`vite build` проходит:** JS 256.45 KB (gzip 78.60 KB), CSS 50.94 KB (gzip 8.88 KB).
- **Типизация клиента и сервера чистая** при актуальных типах `shared` (проверено с временным конфигом без `references`).
- **`dataService` работает под `tsx`**, путь `__dirname/../../data` корректен и для dev, и для будущего собранного `dist/services`.
- **`SafeImage`** корректно сбрасывает ошибку при смене `src` (паттерн `failedSrc === src`), fallback-иконка работает.

---

## 6. Рекомендуемый план работ

**P0 — сразу**

1. Убрать из дерева сгенерированные файлы (`shared/types.js`, `types.d.ts`, `*.map`, `*.tsbuildinfo`, `server/dist/`), дополнить `.gitignore`; перевести сборку на `tsc -b` (или сделать `shared` чисто type-only); добавить корневые скрипты `typecheck`, `build`, `lint`.
2. Исправить данные Митя (или временно скрыть `gameplay`); добавить валидатор данных и запускать его в скриптах/CI.

**P1 — в ближайшую итерацию**

3. Починить ESLint (TS/TSX + `typescript-eslint`) и добавить `tsc` в сборку клиента.
4. Исправить динамический Tailwind-класс hover-рамки (P1-3).
5. Переделать тултипы (портал, focus/touch, flip) или вынести ключевую информацию в инлайн-блоки.
6. Валидация данных на старте сервера + явные пустые состояния вместо Hydro/`filter(Boolean)`; убрать `any`.
7. Исправить таймеры переключения персонажа.

**P2 — планово**

8. Привести типы `shared` в соответствие данным (`id`, кортеж картинок, тип оружия, `baseAtk: string`), нормализовать команды и «приоритет талантов».
9. Env-конфиг (`PORT`, `CORS_ORIGIN`, `VITE_API_URL`), логирование и централизованная обработка ошибок, загрузка данных на старте, разделение `app`/`listen`, 404-JSON для API.
10. Пустые массивы в `CardGameplay`, подписи тултипов, `transition-*`, `lang="ru"`, aria-label, error boundary, README с инструкцией запуска и описанием архитектуры/данных.
11. Решить судьбу `/api/characters/:id` и контракта API (summary + details или документировать текущий).

**P3 — по возможности**

12. Удалить неиспользуемые зависимости (`autoprefixer`, `postcss`, `nodemon`, `ts-node`), мёртвый CSS, переименовать `сlaymore.png` → `claymore.png`, почистить терминологию данных, проверить `sacrificer's_staff`, добавить тесты и CI.

---

## 7. Приложение: команды для воспроизведения

```powershell
# 1. Ошибки типизации из-за устаревшего shared/types.d.ts
npx tsc --noEmit -p client/tsconfig.json     # 8 x TS2305
npx tsc --noEmit -p server/tsconfig.json     # 2 x TS2305

# 2. Сборка сервера падает (код возврата 2), но эмитит JS
npx tsc -p server/tsconfig.json --outDir <temp>

# 3. ESLint не видит TS/TSX
cd client
node ..\node_modules\eslint\bin\eslint.js src          # "all of the files ... are ignored"
node ..\node_modules\eslint\bin\eslint.js src\App.tsx  # "File ignored because no matching configuration"
node ..\node_modules\eslint\bin\eslint.js .            # exit 0, проверяются только js-конфиги

# 4. Сборка клиента и проверка CSS на отсутствие hover:border-*
cd client
node ..\node_modules\vite\bin\vite.js build --outDir <temp> --emptyOutDir
# в <temp>/assets/*.css: нет hover\:border-cyan-200 (и др.), есть hover\:border-amber-200
```

Проверка данных (идея для скрипта `validate:data`): для каждого персонажа — существование `bestWeaponId`, всех `altWeaponIds`, `bestArtifactId`, `altArtifactId`, файлов картинок (включая аватары команд), валидность enum-полей, отсутствие дубликатов `gameplay` и упоминаний чужих имён в блоках персонажа.
