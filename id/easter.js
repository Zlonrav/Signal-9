// id/easter.js
(function () {
    // ═══ ПАСХАЛКА 1: СЛОИ КУБИТОВ — ID 3373 ═══
    // Индексы ячеек сетки 5×5 (нумерация по строкам, 0–24)
    const PATTERNS = {
        1: [0,1,5,10,15,20,1,21,  2,3,4,7,9,12,14,17,19,22,23,24], // ID
        2: [6,7,8,11,12,13,18,21,22,23],                           // 3
        3: [6,7,8,11,12,13,18,21,22,23],                           // 3
        4: [6,7,8,13,17,21],                                       // 7
        5: [6,7,8,11,12,13,18,21,22,23]                            // 3
    };

    const css = document.createElement('style');
    css.textContent = `
        .s9-easter-cell { filter: brightness(1.8); }
        .s9-easter-cell::after {
            content: ''; position: absolute; inset: 0;
            box-shadow: 0 0 10px 2px rgba(0,242,255,0.55);
            animation: s9easterPulse 0.9s ease-in-out infinite;
        }
        @keyframes s9easterPulse { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
    `;
    document.head.appendChild(css);

    let currentLayer = 1;

    function applyPattern() {
        const grid = document.getElementById('qubitGrid');
        if (!grid) return;
        const cells = grid.children;
        const set = PATTERNS[currentLayer] || [];
        for (let i = 0; i < cells.length; i++) {
            cells[i].classList.toggle('s9-easter-cell', set.indexOf(i) !== -1);
        }
    }

    function readActiveLayer() {
        const tabs = document.getElementById('layerTabs');
        if (!tabs) return;
        // Ищем активный таб по распространённым признакам; если не нашли — L1
        const nodes = tabs.querySelectorAll('*');
        for (const n of nodes) {
            const cls = (n.className || '') + '';
            if (/active|selected|current/i.test(cls)) {
                const m = (n.textContent || '').match(/L\s*(\d)/i);
                if (m) { currentLayer = parseInt(m[1], 10); applyPattern(); return; }
            }
        }
        applyPattern();
    }

    // Переключение табов — перехватываем клики без правок os.js
    document.addEventListener('click', e => {
        if (!e.target.closest) return;
        const tab = e.target.closest('#layerTabs *');
        if (tab) {
            const m = (tab.textContent || '').match(/L\s*(\d)/i);
            if (m) currentLayer = parseInt(m[1], 10);
        }
        // класс «active» вешает os.js — применяем паттерн после его обработки
        setTimeout(readActiveLayer, 30);
    });

    // Сетка может перерисовываться — следим и переприменяем
    const gridObserver = new MutationObserver(readActiveLayer);
    const gridPoll = setInterval(() => {
        const grid = document.getElementById('qubitGrid');
        if (grid) { gridObserver.observe(grid, { childList: true }); clearInterval(gridPoll); readActiveLayer(); }
    }, 400);
    setInterval(readActiveLayer, 1000); // страховка от смены слоя средствами os.js

    // ═══ ПАСХАЛКА 2: ЛОГ ЛОКАЛЬНОГО ДАМПА ═══
    // Срабатывает ТОЛЬКО вне сервера станции (file://). На signal-9.ru — никогда.
    const IS_LOCAL = location.protocol === 'file:';

    const LINE_YOU = 'YOU MUST GET OUT OF THE MATRIX';
    const LINE_CMD = 'console chrono --bttf id 3373';

    function insertLikeLog(box, afterNode, text) {
        const line = document.createElement('div');
        const ref = box.lastElementChild;
        if (ref && ref.className) line.className = ref.className;
        const refText = (ref && ref.textContent) || '';
        line.textContent = /^>\s/.test(refText) ? '> ' + text : text;
        if (afterNode && afterNode.parentNode === box) {
            box.insertBefore(line, afterNode.nextSibling);
        } else {
            box.appendChild(line);
        }
    }

    function startLogWatch() {
        const box = document.getElementById('logBox');
        if (!box) return false;

        let counter = 0;
        let threshold = 4 + Math.floor(Math.random() * 5); // 4–8 обычных строк
        let phase = 0;          // 0 — ждём пару, 1 — после YOU
        let gap = 0;            // сколько обычных строк между YOU и console

        const observer = new MutationObserver(muts => {
            muts.forEach(m => {
                m.addedNodes.forEach(node => {
                    if (node.nodeType !== 1) return;

                    if (phase === 0) {
                        counter++;
                        if (counter >= threshold) {
                            insertLikeLog(box, node, LINE_YOU);
                            phase = 1;
                            gap = 1 + (Math.random() < 0.5 ? 1 : 0); // 1–2 строки между
                        }
                    } else {
                        gap--;
                        if (gap <= 0) {
                            insertLikeLog(box, node, LINE_CMD);
                            phase = 0;
                            counter = 0;
                            threshold = 4 + Math.floor(Math.random() * 5);
                        }
                    }
                });
            });
        });
        observer.observe(box, { childList: true });
        return true;
    }

    if (IS_LOCAL) {
        // logBox появляется после входа в ОС — ждём его
        const logPoll = setInterval(() => {
            if (startLogWatch()) clearInterval(logPoll);
        }, 500);
    }
})();
