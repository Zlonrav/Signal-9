// ═══ ОС ЛОКАЛЬНОГО ДАМПА (os_core.html): декоративный рабочий стол ═══
// Верификация, повреждения кубитов и команды отключены —
// страница скачивается игроком и работает вне сервера станции.
// Дамп принимается системой только под оригинальным именем файла.
(function () {
    document.addEventListener('DOMContentLoaded', () => {
        const grid = document.getElementById('qubitGrid');
        const logBox = document.getElementById('logBox');
        const desktop = document.getElementById('os-desktop');
        const tabsContainer = document.getElementById('layerTabs');
        const gridWrapper = document.getElementById('gridWrapper');
        if (!grid || !logBox || !desktop) return;

        let activeLayer = 1;
        let isAnimating = false;

        // --- ВЕРИФИКАЦИЯ ИМЕНИ ФАЙЛА ---
        const shield = document.getElementById('os-shield-overlay');
		const isLocalDump = ['file:', 'content:', 'blob:'].includes(location.protocol);
		const fileName = (location.pathname.split('/').pop() || '').toLowerCase();

		if (fileName !== 'os_core.html' && !isLocalDump) {
            if (shield) {
                shield.style.display = 'flex';
                const h = shield.querySelector('h2');
                const p = shield.querySelector('p');
                if (h) h.textContent = 'ДОСТУП ЗАБЛОКИРОВАН';
                if (p) p.textContent = 'ОШИБКА ИМЕНИ ФАЙЛА';
            }
            desktop.style.display = 'none';
            return;
        }

        // --- ЛОГИ ---
        function addLog(text, type = '') {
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

        // --- РАЗБЛОКИРОВКА (без верификации) ---
        if (shield) shield.style.display = 'none';
        desktop.style.display = 'flex';

        initDesktop();

        // --- РАБОЧИЙ СТОЛ: все кубиты активны ---
        function initDesktop() {
            renderTabs();
            renderGrid();
            startMonitorLoop();
        }

        function renderTabs() {
            tabsContainer.innerHTML = '';
            for (let l = 1; l <= 5; l++) {
                const tab = document.createElement('div');
                tab.className = 'layer-tab';
                if (l === activeLayer) tab.classList.add('active');
                tab.innerHTML = `L${l}<div class="status-dot dot-clean"></div>`;
                tab.onclick = () => switchLayer(l);
                tabsContainer.appendChild(tab);
            }
        }

        function renderGrid() {
            grid.innerHTML = '';
            for (let r = 1; r <= 5; r++) {
                for (let c = 1; c <= 5; c++) {
                    const el = document.createElement('div');
                    el.className = 'qubit';
                    grid.appendChild(el);
                }
            }
        }

        // --- АНИМАЦИЯ ПЕРЕХОДА ---
        function switchLayer(target) {
            if (isAnimating || target === activeLayer) return;

            isAnimating = true;
            const isForward = target > activeLayer;

            gridWrapper.className = `grid-wrapper ${isForward ? 'anim-out-past' : 'anim-out-future'}`;

            setTimeout(() => {
                activeLayer = target;
                renderGrid();
                renderTabs();
                gridWrapper.className = `grid-wrapper ${isForward ? 'anim-in-future' : 'anim-in-past'}`;

                setTimeout(() => {
                    gridWrapper.className = 'grid-wrapper';
                    isAnimating = false;
                }, 600);
            }, 600);
        }

        // --- МОНИТОРИНГ ---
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
            // Перемешиваем журнал: при каждом открытии дампа лента другая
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
