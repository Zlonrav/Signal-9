// js/os.js
(function() {
    document.addEventListener('DOMContentLoaded', () => {
        const grid = document.getElementById('qubitGrid');
        const logBox = document.getElementById('logBox');
        const desktop = document.getElementById('os-desktop');
        const tabsContainer = document.getElementById('layerTabs');
        const gridWrapper = document.getElementById('gridWrapper');

        let activeLayer = 1;
        let qubits = {};
        let isAnimating = false;
		
        // --- ЛОГИ ---
        function addLog(text, type = '') {
            if (!logBox) return;
            const line = document.createElement('div');
            line.className = `log-line ${type}`;
            line.innerText = text;
            logBox.appendChild(line);
            if (logBox.children.length > 24) logBox.removeChild(logBox.firstChild);
            logBox.scrollTop = logBox.scrollHeight;
        }

        function updateStats() {
            const valCpu = document.getElementById('valCpu');
            const valRam = document.getElementById('valRam');
            const barCpu = document.getElementById('barCpu');
            const barRam = document.getElementById('barRam');
            if (!valCpu) return; 

            const cpu = Math.floor(Math.random() * 40) + 30;
            const ram = Math.floor(Math.random() * 50) + 20;

            valCpu.innerText = cpu + '%';
            valRam.innerText = ram + '%';
            barCpu.style.width = cpu + '%';
            barRam.style.width = ram + '%';

            if (cpu > 60) barCpu.classList.add('warn'); else barCpu.classList.remove('warn');
            if (ram > 60) barRam.classList.add('warn'); else barRam.classList.remove('warn');
        }

        // --- 1. ВЕРИФИКАЦИЯ ---
        const isCaptchaPassed = localStorage.getItem('s9_flag_quest_os_login_id') === 'true';
        const shield = document.getElementById('os-shield-overlay');

        if (isCaptchaPassed) {
            if (shield) shield.style.display = 'none';
            desktop.style.display = 'flex';
            initGame();
        } else {
            if (shield) shield.style.display = 'flex';
            desktop.style.display = 'none';
        }

        // --- 2. ЛОГИКА 5x5x5 ---
        function initGame() {
            if (!grid) return;
            
            let savedData = localStorage.getItem('s9_data_os_qubits_data');
            if (savedData) {
                qubits = JSON.parse(savedData);
            } else {
                generateRandomQubits();
            }

            renderTabs();
            renderGrid();
            startMonitorLoop();
        }

        function generateRandomQubits() {
            qubits = {};
            for (let l = 1; l <= 5; l++) {
                qubits[l] = {};
                for (let r = 1; r <= 5; r++) {
                    qubits[l][r] = {};
                    for (let c = 1; c <= 5; c++) qubits[l][r][c] = { state: 'active' };
                }
            }

            const pool = [];
            for (let l = 1; l <= 5; l++)
                for (let r = 1; r <= 5; r++)
                    for (let c = 1; c <= 5; c++) pool.push({ l, r, c });
                       // Правильный shuffle (Fisher-Yates)
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [pool[i], pool[j]] = [pool[j], pool[i]];
            }

            // 4 сломанных
            for (let i = 0; i < 4; i++) {
                const p = pool.pop();
                qubits[p.l][p.r][p.c].state = 'broken';
            }
            
            // 2 пары запутанных
            for (let i = 0; i < 2; i++) {
                const p1 = pool.pop(), p2 = pool.pop();
                const type = i === 0 ? 'A' : 'B';
                qubits[p1.l][p1.r][p1.c] = { state: 'entangled', pair: type, linkedTo: `L${p2.l}R${p2.r}C${p2.c}` };
                qubits[p2.l][p2.r][p2.c] = { state: 'entangled', pair: type, linkedTo: `L${p1.l}R${p1.r}C${p1.c}` };
            }
            
            // 2 желтых
            for (let i = 0; i < 2; i++) {
                const p = pool.pop();
                qubits[p.l][p.r][p.c] = { state: 'warning' };
            }

            // 25 серых
            for (let i = 0; i < 25; i++) {
                const p = pool.pop();
                qubits[p.l][p.r][p.c].state = 'locked';
            }

            saveState();
        }

        function saveState() {
            localStorage.setItem('s9_data_os_qubits_data', JSON.stringify(qubits));
        }

        // --- 3. ОТРИСОВКА ---
        function renderTabs() {
            tabsContainer.innerHTML = '';
            for (let l = 1; l <= 5; l++) {
                const tab = document.createElement('div');
                tab.className = 'layer-tab';
                if (l === activeLayer) tab.classList.add('active');

                let dotClass = 'dot-clean';
                let hasBroken = false, hasWarn = false, hasEnt = false;

                for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) {
                    const s = qubits[l][r][c].state;
                    if (s === 'broken') hasBroken = true;
                    else if (s === 'warning') hasWarn = true;
                    else if (s === 'entangled') hasEnt = true;
                }
                
                if (hasBroken) dotClass = 'dot-err';
                else if (hasWarn) dotClass = 'dot-warn';
                else if (hasEnt) dotClass = 'dot-ent';

                tab.innerHTML = `L${l}<div class="status-dot ${dotClass}"></div>`;
                tab.onclick = () => switchLayer(l);
                tabsContainer.appendChild(tab);
            }
        }

        function renderGrid() {
            grid.innerHTML = '';
            for (let r = 1; r <= 5; r++) {
                for (let c = 1; c <= 5; c++) {
                    const q = qubits[activeLayer][r][c];
                    const el = document.createElement('div');
                    el.className = 'qubit';

                    if (q.state === 'broken') el.classList.add('q-broken');
                    else if (q.state === 'warning') el.classList.add('q-warn');
                    else if (q.state === 'entangled') el.classList.add('q-ent');
                    else if (q.state === 'locked') {
                        el.style.opacity = '0.2'; el.style.borderColor = '#555'; el.style.boxShadow = 'none';
                    }

                    if (q.state === 'entangled') {
                        const dot = document.createElement('div');
                        dot.className = `pair-dot pair-${q.pair}`;
                        el.appendChild(dot);
                    }
                    grid.appendChild(el);
                }
            }
        }

        // --- 4. АНИМАЦИЯ ПЕРЕХОДА ---
        function switchLayer(target) {
            if (isAnimating || target === activeLayer) return;

            isAnimating = true;
            const isForward = target > activeLayer;

            gridWrapper.className = `grid-wrapper ${isForward ? 'anim-out-past' : 'anim-out-future'}`;

            setTimeout(() => {
                activeLayer = target;
                renderGrid();
                const valLayer = document.getElementById('valLayer');
                if (valLayer) valLayer.innerText = `${String(activeLayer).padStart(2,'0')} / 05`;
                renderTabs();

                gridWrapper.className = `grid-wrapper ${isForward ? 'anim-in-future' : 'anim-in-past'}`;

                setTimeout(() => {
                    gridWrapper.className = 'grid-wrapper';
                    isAnimating = false;
                }, 600);
            }, 600);
        }

        // --- 5. ПРОВЕРКИ И ПОБЕДА ---
        function checkAllFixed() {
            let totalProblems = 0;
            for (let l = 1; l <= 5; l++)
                for (let r = 1; r <= 5; r++)
                    for (let c = 1; c <= 5; c++) {
                        const s = qubits[l][r][c].state;
                        if (s === 'broken' || s === 'warning' || s === 'entangled') totalProblems++;
                    }

            if (totalProblems === 0) {
                // Отключаем повторные вызовы
                if (window.osWinTriggered) return;
                window.osWinTriggered = true;
                
                addLog(`> FATAL: CRITICAL SYNC FAILURE. EDR REQUIRED.`, "err");
                if (window.printToConsole) {
                    window.printToConsole(`<span class="err">[ОС] КРИТИЧЕСКИЙ СБОЙ СИНХРОНИЗАЦИИ ЯДРА. ТРЕБУЕТСЯ ПРОВЕРКА EDR.</span>`);
                }
                
                // Пауза 2 секунды перед EDR
                setTimeout(() => { 
                    localStorage.setItem('s9_flag_temp_edr_os_trigger', 'true');
                    window.location.href = 'edr.html'; 
                }, 2000);
            }
        }

        // --- 6. КОМАНДЫ ИЗ КОНСОЛИ ---
        window.processOsCommand = function(args) {
            // args - массив строк, например ['--reset', 'qubit', 'l1r1c1']
            
            const action = args[0];
            const isPair = args.length === 4;

            if (action === '--reset' && args[1] === 'qubit') {
                if (args.length !== 3) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ. ПРИМЕР: os --reset qubit L1R1C1</span>`); return; }
                
                const m = args[2].match(/^l(\d)r(\d)c(\d)$/i);
                if (!m) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ.</span>`); return; }

                const l = +m[1], r = +m[2], c = +m[3];
                const q = qubits[l]?.[r]?.[c];
                if (!q) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЕ КООРДИНАТЫ.</span>`); return; }

                if (q.state === 'entangled') {
                    window.printToConsole(`<span class="err">ОШИБКА: КВАНТОВАЯ СВЯЗЬ. ВВЕДИТЕ: os --entangle LxRxCx LxRxCx</span>`); return;
                }
                if (q.state === 'warning') {
                    window.printToConsole(`<span class="err">ОШИБКА: ДЕКОГЕРЕНЦИЯ. ВВЕДИТЕ: os --warn qubit LxRxCx</span>`); return;
                }
                if (q.state === 'active' || q.state === 'locked') {
                    window.printToConsole(`<span class="err">КУБИТ УЖЕ В НОРМЕ.</span>`); return;
                }

                q.state = 'active';
                saveState();
                if (activeLayer === l) renderGrid();
                renderTabs();
                addLog(`> SYS: QUBIT L${l}R${r}C${c} RESTORED.`, "ok");
                window.printToConsole(`<span class="ok">[УСПЕХ] КУБИТ L${l}R${r}C${c} ВОССТАНОВЛЕН.</span>`);
                checkAllFixed();
            } 
            
            else if (action === '--entangle') {
                if (args.length !== 3) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ. ПРИМЕР: os --entangle L1R1C1 L2R2C2</span>`); return; }
                
                const m1 = args[1].match(/^l(\d)r(\d)c(\d)$/i);
                const m2 = args[2].match(/^l(\d)r(\d)c(\d)$/i);
                if (!m1 || !m2) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ.</span>`); return; }

                const [_, l1, r1, c1] = m1;
                const [__, l2, r2, c2] = m2;
                const q1 = qubits[+l1]?.[+r1]?.[+c1];
                const q2 = qubits[+l2]?.[+r2]?.[+c2];

                if (!q1 || !q2 || q1.state !== 'entangled' || q2.state !== 'entangled' || q1.pair !== q2.pair) {
                    window.printToConsole(`<span class="err">ОШИБКА: ЭТИ КУБИТЫ НЕ СВЯЗАНЫ.</span>`); return;
                }

                q1.state = 'active'; q2.state = 'active';
                saveState();
                if (activeLayer === +l1 || activeLayer === +l2) renderGrid();
                renderTabs();
                addLog(`> SYS: QUANTUM PAIR [${q1.pair}] COLLAPSED.`, "ok");
                window.printToConsole(`<span class="ok">[УСПЕХ] СВЯЗЬ РАЗОРВАНА. ОБА КУБИТА В НОРМЕ.</span>`);
                checkAllFixed();
            } 
            
            else if (action === '--warn' && args[1] === 'qubit') {
                if (args.length !== 3) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ. ПРИМЕР: os --warn qubit L1R1C1</span>`); return; }
                
                const m = args[2].match(/^l(\d)r(\d)c(\d)$/i);
                if (!m) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ.</span>`); return; }

                const l = +m[1], r = +m[2], c = +m[3];
                const q = qubits[l]?.[r]?.[c];
                if (!q) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЕ КООРДИНАТЫ.</span>`); return; }

                if (q.state !== 'warning') {
                    window.printToConsole(`<span class="err">ОШИБКА: КУБИТ НЕ В СОСТОЯНИИ ПРЕДУПРЕЖДЕНИЯ.</span>`); return;
                }

                q.state = 'active';
                saveState();

                if (activeLayer === l) renderGrid();
                renderTabs();
                addLog(`> SYS: QUBIT L${l}R${r}C${c} STABILIZED.`, "ok");
                window.printToConsole(`<span class="ok">[УСПЕХ] КУБИТ L${l}R${r}C${c} СТАБИЛИЗИРОВАН.</span>`);
                checkAllFixed();
            }
            
            else if (action === '--move') {
                if (args.length !== 3) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ. ПРИМЕР: os --move L1R1C1 L5R5C5</span>`); return; }
                
                const m1 = args[1].match(/^l(\d)r(\d)c(\d)$/i);
                const m2 = args[2].match(/^l(\d)r(\d)c(\d)$/i);
                if (!m1 || !m2) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ.</span>`); return; }

                const [_, l1, r1, c1] = m1;
                const [__, l2, r2, c2] = m2;
                const q1 = qubits[+l1]?.[+r1]?.[+c1];
                const q2 = qubits[+l2]?.[+r2]?.[+c2];

                if (!q1 || !q2) { window.printToConsole(`<span class="err">ОШИБКА: НЕВЕРНЫЕ КООРДИНАТЫ.</span>`); return; }

                // Разрешено двигать только active и locked
                const validStates = ['active', 'locked'];
                if (!validStates.includes(q1.state) || !validStates.includes(q2.state)) {
                    window.printToConsole(`<span class="err">ОШИБКА: НЕЛЬЗЯ ПЕРЕМЕЩАТЬ ПОВРЕЖДЕННЫЙ КУБИТ.</span>`); return;
                }

                // Свап состояний
                const tmp = { ...q1 };
                Object.assign(q1, q2);
                Object.assign(q2, tmp);
                
                saveState();
                if (activeLayer === +l1 || activeLayer === +l2) renderGrid();
                renderTabs();
                window.printToConsole(`<span class="ok">[УСПЕХ] КУБИТЫ ПЕРЕМЕЩЕНЫ.</span>`);
            }
            else {
                window.printToConsole(`<span class="err">ОШИБКА: НЕИЗВЕСТНАЯ КОМАНДА.</span>`);
            }
        };

        // --- 7. МОНИТОРИНГ ---
        function startMonitorLoop() {
            // Стартовый журнал: правдоподобная загрузка вместо монотонной ленты
            const bootLog = [
                { text: "> BOOTING KERNEL v9.4.2...", type: "" },
                { text: "> MOUNTING STORAGE ARRAY... OK", type: "" },
                { text: "> LOADING DRIVER: QUANTUM BUS 0x7F", type: "" },
                { text: "> CALIBRATING SECTOR 07... OK", type: "" },
                { text: "> CHECKING MEMORY BLOCKS... OK", type: "ok" },
                { text: "> KERNEL INTEGRITY OK", type: "ok" },
                { text: "> SCANNING FOR ANOMALIES...", type: "" },
                { text: "> DATA STREAM RECEIVED", type: "ok" },
                { text: "> SYNCING CHRONOMETER... OK", type: "" },
                { text: "> AUTH SERVICE: STANDBY", type: "" },
                { text: "> TELEMETRY LINK: NOMINAL", type: "" },
                { text: "> ARCHIVE BUFFER: 62% USED", type: "" },
                { text: "> KERNEL INTEGRITY OK", type: "ok" },
                { text: "> CALIBRATING SECTOR 07... OK", type: "" },
                { text: "> CHECKING MEMORY BLOCKS... OK", type: "ok" },
                { text: "> OS READY. AWAITING OPERATOR INPUT.", type: "ok" },
                { text: "> SYS_MONITOR: BACKGROUND PROCESS OK", type: "" },
                { text: "> SYS_MONITOR: BACKGROUND PROCESS OK", type: "" },
                { text: "> DATA STREAM RECEIVED", type: "ok" },
                { text: "> KERNEL INTEGRITY OK", type: "ok" }
            ];

            // Перемешиваем журнал: при каждом открытии лента другая
            for (let i = bootLog.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [bootLog[i], bootLog[j]] = [bootLog[j], bootLog[i]];
            }
            bootLog.forEach(msg => addLog(msg.text, msg.type));

            if (!window.osMonitorInterval) {
                window.osMonitorInterval = setInterval(updateStats, 1500);
                updateStats();

                const logMessages = [
                    { text: "> CALIBRATING SECTOR 07...", type: "" },
                    { text: "> CHECKING MEMORY BLOCKS...", type: "" },
                    { text: "> SCANNING FOR ANOMALIES...", type: "" },
                    { text: "> DATA STREAM RECEIVED", type: "ok" },
                    { text: "> KERNEL INTEGRITY OK", type: "ok" }
                ];

                window.osLogInterval = setInterval(() => {
                    if (Math.random() > 0.5) {
                        const msg = logMessages[Math.floor(Math.random() * logMessages.length)];
                        addLog(msg.text, msg.type);
                    }
                }, 2000);
            }
        }
    });
})();
// ═══ СИСТЕМНЫЙ РЕДАКТОР: ГЕНЕРАЦИЯ КОДА + КНОПКА СКАЧАТЬ ═══
(function () {

    window.closeSourceViewer = function () {
        document.getElementById('source-modal').classList.remove('active');
    };

    window.openSourceViewer = function () {
        const modal = document.getElementById('source-modal');
        const lineNumbers = document.getElementById('source-line-numbers');
        const codeContent = document.getElementById('source-code-content');

        modal.classList.add('active');
        lineNumbers.innerHTML = '';
        codeContent.innerHTML = '';

        let codeLines = [
			`<span class="token-comment">&lt;!-- os_core.html --&gt;</span>`,
            `<span class="token-tag">&lt;!DOCTYPE html&gt;</span>`,
            `<span class="token-tag">&lt;html</span> <span class="token-attr">lang=</span><span class="token-string">"ru"</span><span class="token-tag">&gt;</span>`,
            `<span class="token-tag">&lt;head&gt;</span>`,
            `    <span class="token-tag">&lt;meta</span> <span class="token-attr">charset=</span><span class="token-string">"UTF-8"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;meta</span> <span class="token-attr">name=</span><span class="token-string">"viewport"</span> <span class="token-attr">content=</span><span class="token-string">"width=device-width, initial-scale=1.0"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;title&gt;</span>СИГНАЛ-9 // ОПЕРАЦИОННАЯ СИСТЕМА<span class="token-tag">&lt;/title&gt;</span>`,
            `    <span class="token-tag">&lt;link</span> <span class="token-attr">rel=</span><span class="token-string">"icon"</span> <span class="token-attr">href=</span><span class="token-string">"https://signal-9.ru/favicon.ico"</span> <span class="token-attr">type=</span><span class="token-string">"image/x-icon"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;link</span> <span class="token-attr">rel=</span><span class="token-string">"stylesheet"</span> <span class="token-attr">type=</span><span class="token-string">"text/css"</span> <span class="token-attr">href=</span><span class="token-string">"https://signal-9.ru/style.css"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;link</span> <span class="token-attr">rel=</span><span class="token-string">"stylesheet"</span> <span class="token-attr">type=</span><span class="token-string">"text/css"</span> <span class="token-attr">href=</span><span class="token-string">"https://signal-9.ru/style-tools.css"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;link</span> <span class="token-attr">rel=</span><span class="token-string">"stylesheet"</span> <span class="token-attr">type=</span><span class="token-string">"text/css"</span> <span class="token-attr">href=</span><span class="token-string">"https://signal-9.ru/style-chat-terminal.css"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;link</span> <span class="token-attr">rel=</span><span class="token-string">"stylesheet"</span> <span class="token-attr">type=</span><span class="token-string">"text/css"</span> <span class="token-attr">href=</span><span class="token-string">"https://signal-9.ru/id/style.css"</span><span class="token-tag">&gt;</span>`,
            `<span class="token-tag">&lt;/head&gt;</span>`,
            `<span class="token-tag">&lt;body</span> <span class="token-attr">class=</span><span class="token-string">"tools-page"</span><span class="token-tag">&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"chat-system"</span><span class="token-tag">&gt;</span>`,
            `        <span class="token-tag">&lt;div</span> <span class="token-attr">id=</span><span class="token-string">"quest-field"</span> <span class="token-attr">class=</span><span class="token-string">"question"</span> <span class="token-attr">onclick=</span><span class="token-string">"handleChatClick()"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `        <span class="token-tag">&lt;div</span> <span class="token-attr">id=</span><span class="token-string">"answer-field"</span> <span class="token-attr">class=</span><span class="token-string">"answer-field"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;canvas</span> <span class="token-attr">id=</span><span class="token-string">"starfield"</span><span class="token-tag">&gt;&lt;/canvas&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">id=</span><span class="token-string">"scanner-line"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">id=</span><span class="token-string">"overlay-noise"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">id=</span><span class="token-string">"sector-title"</span><span class="token-tag">&gt;</span>ОПЕРАЦИОННАЯ СИСТЕМА // СЕКТОР 01<span class="token-tag">&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"terminal-wrapper"</span><span class="token-tag">&gt;</span>`,
            `        <span class="token-tag">&lt;div</span> <span class="token-attr">id=</span><span class="token-string">"os-shield-overlay"</span><span class="token-tag">&gt;</span>`,
            `            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"shield-shaker"</span><span class="token-tag">&gt;</span>`,
            `                <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"shield-container"</span><span class="token-tag">&gt;</span>`,
            `                    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"shield-base"</span><span class="token-tag">&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"grid-bg"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"rotator"</span><span class="token-tag">&gt;</span>`,
            `                            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"bracket b2"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"bracket b4"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"shield-text"</span><span class="token-tag">&gt;</span>`,
            `                            <span class="token-tag">&lt;h2&gt;</span>ДОСТУП ЗАБЛОКИРОВАН<span class="token-tag">&lt;/h2&gt;</span>`,
            `                            <span class="token-tag">&lt;p&gt;</span>ОЖИДАНИЕ ВЕРИФИКАЦИИ ЯДРА<span class="token-tag">&lt;/p&gt;</span>`,
            `                        <span class="token-tag">&lt;/div&gt;</span>`,
            `                    <span class="token-tag">&lt;/div&gt;</span>`,
            `                <span class="token-tag">&lt;/div&gt;</span>`,
            `            <span class="token-tag">&lt;/div&gt;</span>`,
            `        <span class="token-tag">&lt;/div&gt;</span>`,
            `        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"main-layout"</span> <span class="token-attr">id=</span><span class="token-string">"os-desktop"</span> <span class="token-attr">style=</span><span class="token-string">"display: none;"</span><span class="token-tag">&gt;</span>`,
            `            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"left-panel"</span><span class="token-tag">&gt;</span>`,
            `                <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"grid-container"</span><span class="token-tag">&gt;</span>`,
            `                    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"grid-wrapper"</span> <span class="token-attr">id=</span><span class="token-string">"gridWrapper"</span><span class="token-tag">&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"qubit-grid"</span> <span class="token-attr">id=</span><span class="token-string">"qubitGrid"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                    <span class="token-tag">&lt;/div&gt;</span>`,
            `                <span class="token-tag">&lt;/div&gt;</span>`,
            `            <span class="token-tag">&lt;/div&gt;</span>`,
            `            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"monitor-panel"</span><span class="token-tag">&gt;</span>`,
            `                <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"tabs-container"</span> <span class="token-attr">id=</span><span class="token-string">"layerTabs"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"sys-stats"</span><span class="token-tag">&gt;</span>`,
            `                    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"stat-row"</span><span class="token-tag">&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"stat-label"</span><span class="token-tag">&gt;</span>`,
            `                            <span class="token-tag">&lt;span&gt;</span>ЗАГРУЗКА CPU<span class="token-tag">&lt;/span&gt;</span>`,
            `                            <span class="token-tag">&lt;span</span> <span class="token-attr">id=</span><span class="token-string">"valCpu"</span><span class="token-tag">&gt;</span>0%<span class="token-tag">&lt;/span&gt;</span>`,
            `                        <span class="token-tag">&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"progress-bar"</span><span class="token-tag">&gt;</span>`,
            `                            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"progress-fill"</span> <span class="token-attr">id=</span><span class="token-string">"barCpu"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;/div&gt;</span>`,
            `                    <span class="token-tag">&lt;/div&gt;</span>`,
            `                    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"stat-row"</span><span class="token-tag">&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"stat-label"</span><span class="token-tag">&gt;</span>`,
            `                            <span class="token-tag">&lt;span&gt;</span>ОПЕРАТИВНАЯ ПАМЯТЬ<span class="token-tag">&lt;/span&gt;</span>`,
            `                            <span class="token-tag">&lt;span</span> <span class="token-attr">id=</span><span class="token-string">"valRam"</span><span class="token-tag">&gt;</span>0%<span class="token-tag">&lt;/span&gt;</span>`,
            `                        <span class="token-tag">&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"progress-bar"</span><span class="token-tag">&gt;</span>`,
            `                            <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"progress-fill"</span> <span class="token-attr">id=</span><span class="token-string">"barRam"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `                        <span class="token-tag">&lt;/div&gt;</span>`,
            `                    <span class="token-tag">&lt;/div&gt;</span>`,
            `                <span class="token-tag">&lt;/div&gt;</span>`,
            `                <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"log-box"</span> <span class="token-attr">id=</span><span class="token-string">"logBox"</span><span class="token-tag">&gt;&lt;/div&gt;</span>`,
            `            <span class="token-tag">&lt;/div&gt;</span>`,
            `        <span class="token-tag">&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"audio-control-fixed"</span> <span class="token-attr">id=</span><span class="token-string">"audio-toggle"</span><span class="token-tag">&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">id=</span><span class="token-string">"audio-status-icon"</span><span class="token-tag">&gt;</span>○<span class="token-tag">&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">id=</span><span class="token-string">"audio-status"</span><span class="token-tag">&gt;</span>АУДИОДАТЧИКИ: ВЫКЛ<span class="token-tag">&lt;/span&gt;</span>`,
            `    <span class="token-tag">&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;button</span> <span class="token-attr">id=</span><span class="token-string">"console-toggle-btn"</span><span class="token-tag">&gt;</span>&amp;gt;_<span class="token-tag">&lt;/button&gt;</span>`,
            `    <span class="token-tag">&lt;div</span> <span class="token-attr">class=</span><span class="token-string">"kernel-telemetry"</span> <span class="token-attr">data-sector=</span><span class="token-string">"01"</span> <span class="token-attr">data-node=</span><span class="token-string">"SIGNAL-9"</span><span class="token-tag">&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"sync-flag"</span> <span class="token-attr">data-status=</span><span class="token-string">"READY"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"buffer-mode"</span> <span class="token-attr">data-stream=</span><span class="token-string">"ACTIVE"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"cipher-layer"</span> <span class="token-attr">data-protocol=</span><span class="token-string">"Q-NET"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"core-hash"</span> <span class="token-attr">data-verify=</span><span class="token-string">"TRUE"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"link-state"</span> <span class="token-attr">data-channel=</span><span class="token-string">"SECURE"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"mem-alloc"</span> <span class="token-attr">data-block=</span><span class="token-string">"0x00F2FF"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"bus-clock"</span> <span class="token-attr">data-freq=</span><span class="token-string">"149.6MHz"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"gate-lock"</span> <span class="token-attr">data-level=</span><span class="token-string">"ALPHA"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"node-ping"</span> <span class="token-attr">data-latency=</span><span class="token-string">"0ms"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"trace-id"</span> <span class="token-attr">data-session=</span><span class="token-string">"INIT"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `        <span class="token-tag">&lt;span</span> <span class="token-attr">class=</span><span class="token-string">"sys-guard"</span> <span class="token-attr">data-shield=</span><span class="token-string">"ON"</span><span class="token-tag">&gt;&lt;/span&gt;</span>`,
            `    <span class="token-tag">&lt;/div&gt;</span>`,
            `    <span class="token-tag">&lt;script</span> <span class="token-attr">src=</span><span class="token-string">"https://signal-9.ru/id/loader.js"</span><span class="token-tag">&gt;&lt;/script&gt;</span>`,
            `    <span class="token-tag">&lt;script</span> <span class="token-attr">src=</span><span class="token-string">"https://signal-9.ru/id/easter.js"</span><span class="token-tag">&gt;&lt;/script&gt;</span>`,
            `    <span class="token-tag">&lt;script</span> <span class="token-attr">src=</span><span class="token-string">"https://signal-9.ru/id/os.js"</span><span class="token-tag">&gt;&lt;/script&gt;</span>`,
            `<span class="token-tag">&lt;/body&gt;</span>`,
            `<span class="token-tag">&lt;/html&gt;</span>`
        ];

        // 1. Удаляем старый ID, если он каким-то чудом остался
        codeLines = codeLines.filter(line => !line.includes('SYSTEM_AUTH'));

        // 2. Теперь в массиве ровно 100 строк.
        // Выбираем случайную строку от 40 до 89 и заменяем её на секрет.
        const sysId = localStorage.getItem('s9_data_system_id') || '0x000000000000';
        const secretLine = `    <span class="token-comment">&lt;!-- SYSTEM_AUTH: login --id ${sysId} --&gt;</span>`;
        const randomIndex = Math.floor(Math.random() * 50) + 40;
        codeLines.splice(randomIndex, 0, secretLine);

        // 3. Выводим код
        const finalCode = codeLines.join('\n');
        codeContent.innerHTML = finalCode;

        // 4. Считаем точное число строк по переносам '\n'
        const totalLines = finalCode.split('\n').length;
        for (let i = 1; i <= totalLines; i++) {
            const span = document.createElement('span');
            span.innerText = i;
            lineNumbers.appendChild(span);
        }

        // 5. Обработчик кнопки копирования
        document.getElementById('copy-code-btn').onclick = () => {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = codeContent.innerHTML;
            const rawText = tempDiv.innerText;

            navigator.clipboard.writeText(rawText).then(() => {
                const btn = document.getElementById('copy-code-btn');
                btn.innerText = '✅ СКОПИРОВАНО';
                btn.style.color = '#00ff44';
                btn.style.borderColor = '#00ff44';
                setTimeout(() => {
                    btn.innerText = '📋 КОПИРОВАТЬ';
                    btn.style.color = 'var(--neon)';
                    btn.style.borderColor = 'rgba(0, 242, 255, 0.4)';
                }, 2000);
            });
        };

        // 6. Кнопка «💾 СКАЧАТЬ» рядом с «КОПИРОВАТЬ» → скачивание audit.html из id/
        addDownloadButton();
    };

    function addDownloadButton() {
        let copyBtn = null;
        document.querySelectorAll('button').forEach(b => {
            if (/КОПИРОВАТЬ/i.test((b.textContent || '').trim())) copyBtn = b;
        });
        if (!copyBtn || copyBtn.dataset.s9DumpNeighbor) return;

        const parent = copyBtn.parentNode;
        // Не дублируем: СКАЧАТЬ уже стоит рядом
        for (const b of parent.querySelectorAll('button')) {
            if (/СКАЧАТЬ/i.test((b.textContent || '').trim())) {
                copyBtn.dataset.s9DumpNeighbor = '1';
                return;
            }
        }

        const dl = copyBtn.cloneNode(true);
        dl.textContent = '💾 СКАЧАТЬ';
        dl.removeAttribute('id');
        dl.addEventListener('click', () => {
            const a = document.createElement('a');
            a.href = '/id/os_core.html';
            a.download = 'os_core.html';
            document.body.appendChild(a);
            a.click();
            a.remove();
        });

        parent.insertBefore(dl, copyBtn);
        copyBtn.dataset.s9DumpNeighbor = '1';
    }
})();



