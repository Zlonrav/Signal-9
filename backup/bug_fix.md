
1. Потенциальный софт-лок на странице «Энергоядро» (core.html + js/reactor.js)

• Суть: Игрок может зайти в core.html во время фазы охлаждения (WARNING, пока тикают 64 секунды), введя в консоли core (так как в terminal.js функция isModuleOnline('core') возвращает false в фазе охлаждения — это ок, но если он зайдёт туда после reset_core или успеет до перегрева, либо откроет core.html в момент перехода).
• Ещё важнее: если игрок зашёл в core.html, открыл help core, получил уравнения X + Y, Y + Z, X + Z и починил ядро прямо во время фазы охлаждения (если такое случится) или в reactor.js после syncCore() — в syncCore() удаляется s9_flag_temp_core_overheated, но не удаляется s9_flag_temp_core_timer_start.
• И обратная проблема: если игрок находится на core.html в фазе cooling (после reset_core, если бы он туда попал), sync.js через 64 секунды выставит s9_flag_temp_core_overheated = 'true', но reactor.js не обновит визуальное состояние coreState без перезагрузки страницы.

2. Несогласованность текстов статуса в tools.html

• В tools.html при переключении тумблера (mode-switch) статус ставится "НАРИСУЙТЕ ЭТАЛОННЫЙ ГЛИФ...", а при сбросе (resetBtn) или после таймера — "РИСУЙТЕ ЭТАЛОННЫЙ ГЛИФ...".
• Кроме того, в обработчике mode-switch.onchange при переключении обратно на «текст» сбрасывается readIndices = [], но если в этот момент шёл 3-секундный таймер успеха в обучении (isTrainingSuccessAnimating === true), то trainingToken не увеличивается и isTrainingSuccessAnimating не сбрасывается (в отличие от resetBtn). Если быстро переключить тумблер туда-сюда, старый таймер сработает и перезапишет statusLabel.

3. Несовпадение DWELL_LIMIT_BELLS в тексте и в коде (chronometer.html)

• В setOffsetBells:js
localStorage.setItem(RETURN_KEY, String(Date.now() + 1500 + DWELL_LIMIT_BELLS * BELL_MS));
Используйте код с осторожностью.
Здесь добавлено + 1500 мс на закрытие консоли. Но в updateChronometer() расчёт процента шкалы и оставшихся беллов идёт от totalMs = DWELL_LIMIT_BELLS * BELL_MS (44 130.9 мс), а remainMs в первые 1.5 секунды составляет 45 630.9 мс (> 100%).
• В итоге pct получается 103.4%, а remainBells = Math.ceil(remainMs / BELL_MS) показывает 35 БЕЛЛ (или 34 БЕЛЛ) вместо заявленных в справке 33 БЕЛЛ.

4. Баг локального дампа (id/easter.js) при открытии по file://

• В id/easter.js:js
const isLocalHost = ['localhost', '127.0.0.1'].includes(location.hostname)
    || location.hostname.endsWith('.local');
if (IS_LOCAL || isLocalHost) {
    window.location.href = '../map.html?cmd=' + encodeURIComponent(CMD);
    return;
}
Используйте код с осторожностью.
Когда игрок скачивает os_core.html (например, в папку Downloads) и открывает его локально (file:///C:/Users/.../Downloads/os_core.html), IS_LOCAL истинно, и относительный путь ../map.html поведёт в несуществующий file:///C:/Users/.../map.html вместо сервера станции (https://signal-9.ru). Относительный ../map.html должен работать только для isLocalHost (локального веб-сервера), а для IS_LOCAL (file://) нужен https://signal-9.ru....

5. Утечка памяти и лишний рендер в js/archive.js

• В archive.js в самом конце файла запускается setInterval(..., 1000) для обновления #timer, который никогда не очищается, и в renderArchiveGrid() при isCalibrated && !isFixed если phrases.length >= baseline + 2, каждую секунду (пока не пройдёт 1000 мс до location.reload()) заново ставится setTimeout(() => { location.reload(); }, 1000).
• Также на первой строке archive.js объявлена неиспользуемая константа const CYCLE_TIME_MS = 128000;.

6. Баг в js/cheats.js при вызове fix_telemetry с неверным аргументом

• Если ввести fix_telemetry foo (не -1 и не пусто), CheatManager.handleCommand не попадает ни в arg === '-1', ни в !arg, возвращается false, и terminal.js пишет "НЕИЗВЕСТНАЯ КОМАНДА" вместо подсказки по аргументам fix_telemetry.

7. Неиспользуемый код в js/os.js и os.html

• В js/os.js в функции switchLayer:js
const valLayer = document.getElementById('valLayer');
if (valLayer) valLayer.innerText = `${String(activeLayer).padStart(2,'0')} / 05`;
Используйте код с осторожностью.
Элемента #valLayer в os.html нет.
• При повторном открытии модального окна исходного кода (view --source) .modal-body сохраняет старую позицию прокрутки вместо сброса в начало (scrollTop = 0).

8. Избыточная загрузка скриптов в 404.html

• 404.html подключает js/loader.js, который грузит 11 модулей ядра (phrases.js на 40+ КБ, sync.js, terminal.js, journal.js, cheats.js), хотя на странице 404 консоль и журнал скрыты, а нужен только js/visual.js для фона.
