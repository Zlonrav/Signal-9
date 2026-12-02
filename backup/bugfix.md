В stages.js нет упоминания о chronometer.html

# БАГФИКС — 02.12.2026

Пометка «сверить» — правка написана по описанию бага, имена переменных/элементов нужно сверить с реальным кодом файла.

---

## 1. chronometer.html (~строка 443) — SyntaxError в playPulsarBeep()

**Было:**
```js
gain.gain exponentialRampToValueAtTime(0.0001, window.audioCtx.currentTime + 0.045);
```

**Стало:**
```js
gain.gain.exponentialRampToValueAtTime(0.0001, window.audioCtx.currentTime + 0.045);
```

**Проверка:** перезагрузка `chronometer.html`, консоль чистая, время тикает, календарь строится, команда `chrono` отвечает.

---

## 2. js/terminal.js — отсутствует слушатель autoOpenConsole

В конец IIFE `terminal.js` (top-level, после инициализации консоли):

```js
// --- АВТООТКРЫТИЕ КОНСОЛИ ПО СОБЫТИЮ (например, после прочтения журнала) ---
window.addEventListener('autoOpenConsole', () => {
    if (typeof toggleConsole === 'function') toggleConsole(true); // сверить имя функции с terminal.js
});
```

Связка с багом 4: easter.js больше НЕ вешает этот слушатель (там он был недостижим), открывает консоль уже целевая страница.

**Проверка:** на `index.html` прочитать журнал → консоль открывается сама.

---

## 3. cheats.js + terminal.js — справка и повторный fix_telemetry

### 3а. terminal.js, блок справки `help cheats` (сверить текст блока)

Добавить в список подсказок строки:

```
fix_core                 — починка энергоядра
fix_edr                  — эмуляция прохождения EDR
fix_telemetry            — синхронизация волн телеметрии
```

### 3б. cheats.js — сброс технического флага при повторном вызове

**Было:**
```js
			if (cmd.toLowerCase().startsWith('fix_telemetry')) {
				ensureStagesDone('core');
				const arg = cmd.split(' ')[1];
```

**Стало:**
```js
			if (cmd.toLowerCase().startsWith('fix_telemetry')) {
				ensureStagesDone('core');
				localStorage.removeItem('s9_flag_tech_read_success_telemetry');
				const arg = cmd.split(' ')[1];
```

**Проверка:** `help cheats` показывает обе команды; повторный `fix_telemetry` перечитывает эталон, а не молчит.

---

## 4. id/easter.js — мёртвый код в клике и локальный хост

**Было:**
```js
if (IS_LOCAL) {
    window.location.href = 'https://signal-9.ru' + encodeURIComponent(CMD);
    window.addEventListener('autoOpenConsole', () => toggleConsole(true)); // недостижимо и ошибочно
    return;
}
```

**Стало:**
```js
const isLocalHost = ['localhost', '127.0.0.1'].includes(location.hostname)
    || location.hostname.endsWith('.local');
if (IS_LOCAL || isLocalHost) {
    window.location.href = '../map.html?cmd=' + encodeURIComponent(CMD);
    return;
}
```

Слушатель `autoOpenConsole` убран — теперь он один и живёт в terminal.js (баг 2).

**Сверить:** что `map.html`/terminal.js парсит параметр `?cmd=` и исполняет команду после открытия консоли; если нет — добавить разбор параметра рядом с слушателем из бага 2.

**Проверка:** на локальном хосте ввести `console chrono --bttf id 3373` → переход на карту, консоль открыта, команда исполнена.

---

## 5. js/edr.js — двойной ввод перескакивает уровни

Идея: на время паузы между уровнями правильного ответа не существует.

**Было** (в checkEdrAnswer, ветка верного ответа):
```js
setTimeout(() => generateLevel(currentLevel), 1000);
```

**Стало:**
```js
correctAnswer = null; // блокируем повторный ввод до генерации нового уровня
setTimeout(() => generateLevel(currentLevel), 1000);
```

Плюс в начале checkEdrAnswer — выход, если ответа нет:

```js
if (correctAnswer === null || correctAnswer === undefined) return;
```

Финальный переход в os.html (через 2000 мс) обработать так же: обнулить correctAnswer перед таймером. `generateLevel` обязан присваивать новый `correctAnswer` (сверить, что так и есть).

**Проверка:** ответить верно и быстро нажать Enter второй раз в течение секунды — уровень не перескакивает.

---

## 6. tools.html — статус «НЕ РАСПОЗНАНО» залипает при переключении тумблера

В обработчике переключения режима (текст ↔ трассит, сверить id элементов):

**Стало** (добавить в конец обработчика):
```js
const statusLabel = document.getElementById('status-label'); // сверить id
if (statusLabel) {
    statusLabel.innerText = '';
    statusLabel.classList.remove('err');
}
```

Если при переключении должен сбрасываться и рисунок/введённый текст — сбросить там же (сверить, что режим обучения от этого не ломается).

**Проверка:** сценарий из бага: обучающий режим → ввести текст → трассит → ошибка → текст → снова трассит — статус пустой, не красный.

---

## 7. telemetry.html + js/telemetry.js — пропорции canvas и пустой fillText

### 7а. telemetry.html (CSS)

**Было:** canvas растянут в `.visual-area` (примерно `width: 100%; height: 100%`), пропорции 390x500 ломаются.

**Стало:**
```css
#canvas {
    display: block;
    margin: 0 auto;
    /* без width/height в CSS — рендер в нативных 390x500 */
}
```

Если визуальная зона должна заполняться целиком — альтернатива: тянуть только по ширине, `height: auto`.

### 7б. js/telemetry.js — render()

**Было:**
```js
            if (isSolved) {
                ctx.fillStyle = '#00ff44';
                ctx.font = '16px Michroma';
                ctx.textAlign = 'center';
                ctx.fillText('', W/2, 30);
                ctx.textAlign = 'left';
            }
```

**Стало:** блок удалить целиком — рисует пустую строку, эффекта ноль.

**Проверка:** волны не сплющены; при решённой телеметрии в консоли нет ошибок.

---

## 8. login.html — сломана плавная анимация ключа

**Было** (в updateReadStatus):
```js
window.renderSmoothPath('readPath', readIndices, true);
pathElem.setAttribute('d', pathData);
```

**Стало:**
```js
window.renderSmoothPath('readPath', readIndices, true);
// setAttribute('d', pathData) убран: перезаписывал анимацию статичной линией
```

Если линия до анимации должна существовать — ставить `d` ДО вызова renderSmoothPath, не после.

**Проверка:** ввести ключ — линия рисуется плавно, а не появляется мгновенно.

---

## 9. js/os.js + os.html — мёртвый #valLayer и скролл модалки

### 9а. os.js — switchLayer

Удалить блок поиска `#valLayer` (getElementById('valLayer') и всё, что с ним связано). Если удаление затрагивает ветку переключения слоёв — проверить, что остальные слои переключаются как раньше.

### 9б. os.js — view --source

В момент наполнения `.modal-body` перед показом окна добавить:

```js
modalBody.scrollTop = 0; // сверить имя переменной/элемента
```

**Проверка:** повторный `view --source` открывает файл с начала, а не с прежней прокрутки; переключение слоёв в ОС работает.

---

## 10. 404.html — лишняя загрузка ядра

В `404.html` оставить из скриптов только необходимое (по описанию — js/visual.js и его зависимости, если есть). Удалить теги `script` для sync.js, terminal.js, journal.js и остальных скриптов ядра.

**Сверить:** если visual.js обращается к чему-то из других скриптов (audioCtx, общие утилиты) — консоль покажет ReferenceError; вернуть только тот скрипт, на который ругнётся.

**Проверка:** открыть несуществующий URL → звёздное небо работает, в Network грузится 1–2 скрипта вместо 11.

---

## Порядок проверки после всех правок

1. Жёсткий регресс: `chronometer.html`, `telemetry.html`, `login.html`, `os.html`, `404.html` — консоль чистая на каждой.
2. Цепочка: журнал на index → автооткрытие консоли; easter-команда на локальном хосте; EDR — двойной Enter.
3. `save` → `load` после правок.
