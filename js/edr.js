// js/edr.js
(function() {
    const content = document.getElementById('edrContent');
    const terminalWrapper = document.querySelector('.terminal-wrapper'); // Наш контейнер-рамка
	
    // --- СИСТЕМА РЕПЛИКАЦИИ ВИРУСОВ ---
    const CYCLE_MINUTES = 30;
    const CYCLE_MS = CYCLE_MINUTES * 60 * 1000;
    
    function updateVirusCount() {
        let count = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);
        const lastVisit = parseInt(localStorage.getItem('s9_data_edr_last_visit') || Date.now().toString(), 10);
        
        const timePassed = Date.now() - lastVisit;
        const cyclesPassed = Math.floor(timePassed / CYCLE_MS);
        
        if (cyclesPassed > 0) {
            count = Math.min(144, count + cyclesPassed);
            localStorage.setItem('s9_data_edr_virus_count', count.toString());
            localStorage.setItem('s9_data_edr_last_visit', Date.now().toString());
        }
        
        // Если 144 — ставим флаг тюрьмы
        if (count >= 144) {
            localStorage.setItem('s9_flag_temp_edr_full', 'true');
        } else {
            localStorage.removeItem('s9_flag_temp_edr_full');
        }
    }
    
    updateVirusCount();

    // --- ГЛОБАЛЬНАЯ СТАТИСТИКА (ДЛЯ СИНХРОНИЗАЦИИ) ---
    let stats = { scanned: 0, threats: 0, cleared: 0, last_seen: 0 };
    let lastSave = 0;
    
    function saveStats(force = false) {
        const now = Date.now();
        if (!force && now - lastSave < 5000) return;
        lastSave = now;
        stats.last_seen = now;
        localStorage.setItem('s9_data_edr_stats', JSON.stringify(stats));
    }
    
    function formatNumber(num) {
        if (num < 1000) return String(num);
        if (num < 10000) return (num / 1000).toFixed(1).replace('.', ',') + 'k';
        const k = Math.round(num / 1000);
        if (k < 1000) return k + 'k';
        if (num < 10000000) return (num / 1000000).toFixed(1).replace('.', ',') + 'm';
        const m = Math.round(num / 1000000);
        if (m < 1000) return m + 'm';
        const b = num / 1000000000;
        if (b < 10) return b.toFixed(1).replace('.', ',') + 'b';
        return Math.round(b) + 'b';
    }

    window.processEdrClean = function(coord) {
        // Защита от спама командой, пока идет каскадная очистка
        if (window.s9_edr_cleaning) return;

        let count = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);
        if (count < 144) {
            window.printToConsole(`<span class="err">ОШИБКА: СЕКТОР НЕ ПЕРЕПОЛНЕН. АВТООЧИСТКА РАБОТАЕТ.</span>`);
            return;
        }
        
        window.s9_edr_cleaning = true; // Включаем флаг блокировки

        const shieldGrid = document.getElementById('shieldGrid');
        const m = coord.match(/r(\d+)c(\d+)/i);
        let targetCell = null;

        // 1. Мгновенно чистим указанную ячейку
        if (shieldGrid && m) {
            const r = parseInt(m[1], 10) - 1;
            const c = parseInt(m[2], 10) - 1;
            const idx = r * 12 + c;
            targetCell = shieldGrid.children[idx];

            if (targetCell) {
                targetCell.classList.remove('threat');
                targetCell.classList.add('cleared');
                // Возвращаем в нормальное состояние через 1.5 сек
                setTimeout(() => targetCell.classList.remove('cleared'), 1500);
            }
        }

        // 2. Меняем счетчик в памяти
        localStorage.setItem('s9_data_edr_virus_count', '143');
        localStorage.removeItem('s9_flag_temp_edr_full');
        localStorage.setItem('s9_data_edr_last_visit', Date.now().toString());
        
        // Загружаем глобальную статистику
        try {
            const saved = JSON.parse(localStorage.getItem('s9_data_edr_stats') || 'null');
            if (saved && typeof saved.scanned === 'number') stats = saved;
        } catch (e) {}

        stats.cleared++;
        stats.threats = stats.cleared + 143;
        saveStats();
        
        const elCleared = document.getElementById('cnt-cleared');
        const elThreats = document.getElementById('cnt-threats');
        if (elCleared) elCleared.innerText = formatNumber(stats.cleared);
        if (elThreats) elThreats.innerText = formatNumber(stats.threats);

        window.printToConsole(`<span class="ok">[EDR] ЯЧЕЙКА ${coord.toUpperCase()} ОЧИЩЕНА. АВТООЧИСТКА ВОЗОБНОВЛЕНА.</span>`);

        // 3. Запускаем плавное уничтожение остальных вирусов (с рандомной задержкой)
        setTimeout(() => {
            if (!shieldGrid) return;
            const remainingThreats = shieldGrid.querySelectorAll('.shield-cell.threat');
            
            remainingThreats.forEach((cell) => {
                const delay = 1500 + Math.floor(Math.random() * 2000);
                setTimeout(() => {
                    // Визуальная очистка
                    cell.classList.remove('threat');
                    cell.classList.add('cleared');
                    setTimeout(() => cell.classList.remove('cleared'), 1000);

                    // Уменьшаем счетчик вирусов в памяти
                    let vc = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);
                    if (vc > 0) {
                        vc--;
                        localStorage.setItem('s9_data_edr_virus_count', Math.max(0, vc).toString());
                    }

                    // Обновляем глобальную статистику
                    stats.cleared++;
                    stats.threats = stats.cleared + vc; 
                    saveStats();

                    if (elCleared) elCleared.innerText = formatNumber(stats.cleared);
                    if (elThreats) elThreats.innerText = formatNumber(stats.threats);

                    // Добавляем лог
                    const logBox = document.getElementById('logBox');
                    if (logBox) {
                        const line = document.createElement('div');
                        line.className = 'log-line ok';
                        line.innerText = `> PID: THREAT NEUTRALIZED.`;
                        logBox.appendChild(line);
                        if (logBox.children.length > 35) logBox.removeChild(logBox.firstChild);
                    }
                }, delay);
            });
            setTimeout(() => { window.s9_edr_cleaning = false; }, 6000);
        }, 2000); // Ждем, пока консоль закроется
    };
    
    const osPassed = localStorage.getItem('s9_flag_quest_edr_os_passed') === 'true';
    const gatewayPassed = localStorage.getItem('s9_flag_quest_edr_gateway_passed') === 'true';
    const osTrigger = localStorage.getItem('s9_flag_temp_edr_os_trigger') === 'true';
    const gatewayTrigger = localStorage.getItem('s9_flag_temp_edr_gateway_trigger') === 'true';

    if (window.edrScanInterval) clearInterval(window.edrScanInterval);
    if (window.edrLogInterval) clearInterval(window.edrLogInterval);

    if (osTrigger) {
        startSandbox();
    } 
    else if (gatewayTrigger) {
        startMastermind();
    } 
    else {
        if (osPassed && gatewayPassed) {
            initShieldVisual(false);
        } else if (osPassed || gatewayPassed) {
            initShieldVisual(true, osPassed ? 'ОС' : 'ШЛЮЗ');
        } else {
            window.location.replace('404.html');
        }
    }

    // ==========================================
    // ЛОГИКА ПЕСОЧНИЦЫ (ЧЕРЕЗ КОНСОЛЬ)
    // ==========================================
    function startSandbox() {
        // ПОЛНОСТЬЮ СКРЫВАЕМ РАМКУ И КОНТЕНТ, ЧТОБЫ НЕ МЕШАЛИ КОНСОЛИ
        if (terminalWrapper) terminalWrapper.style.display = 'none';
        if (content) content.style.display = 'none';

        let currentLevel = 1;
        let errorCount = 0;
        let correctAnswer = 0;

        // Блокируем консоль и открываем её
        setTimeout(() => {
            if (window.printToConsole) {
                window.printToConsole(`<span class="warn">[EDR] ЗАПУЩЕНА ПЕСОЧНИЦА. ВСЕ ОТВЕТЫ ВВОДИТЕ В КОНСОЛИ.</span>`);
                window.dispatchEvent(new Event('lockConsole'));
                generateLevel(1);
            }
        }, 500);

        const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

        function generateLevel(level) {
            errorCount = 0;
            let codeHtml = '';
            
            if (level === 1) {
                const startX = rand(3, 10); // Расширено
                const addVal = rand(2, 8);  // Расширено
                const multVal = rand(2, 4); // Расширено
                const loops = rand(2, 4);   // Случайное число циклов
                
                let ans = startX;
                for(let i=0; i<loops; i++) { ans += addVal; ans *= multVal; }
                correctAnswer = ans;

                codeHtml = `
                    <div class="console-code-block">
                        <span class="kw">LET</span> <span class="var">X</span> <span class="op">=</span> <span class="num">${startX}</span><br>
                        <span class="kw">LOOP</span> <span class="num">${loops}</span> TIMES:<br>
                        &nbsp;&nbsp;<span class="var">X</span> <span class="op">=</span> <span class="var">X</span> <span class="op">+</span> <span class="num">${addVal}</span><br>
                        &nbsp;&nbsp;<span class="var">X</span> <span class="op">=</span> <span class="var">X</span> <span class="op">*</span> <span class="num">${multVal}</span><br>
                        <span class="kw">PRINT</span> <span class="var">X</span>
                    </div>
                `;
            } 
            else if (level === 2) {
                const startX = rand(5, 15);    // Расширено
                const addVal = rand(3, 9);     // Расширено
                const threshold = rand(20, 35); // Расширено
                const loops = rand(2, 4);      // Случайное число циклов
                
                let ans = startX;
                for(let i=0; i<loops; i++) { ans += addVal; if (ans > threshold) ans *= 2; }
                correctAnswer = ans;

                codeHtml = `
                    <div class="console-code-block">
                        <span class="kw">LET</span> <span class="var">X</span> <span class="op">=</span> <span class="num">${startX}</span><br>
                        <span class="kw">LOOP</span> <span class="num">${loops}</span> TIMES:<br>
                        &nbsp;&nbsp;<span class="var">X</span> <span class="op">=</span> <span class="var">X</span> <span class="op">+</span> <span class="num">${addVal}</span><br>
                        &nbsp;&nbsp;<span class="kw">IF</span> <span class="var">X</span> <span class="op">></span> <span class="num">${threshold}</span>:<br>
                        &nbsp;&nbsp;&nbsp;&nbsp;<span class="var">X</span> <span class="op">=</span> <span class="var">X</span> <span class="op">*</span> <span class="num">2</span><br>
                        <span class="kw">PRINT</span> <span class="var">X</span>
                    </div>
                `;
            } 
            else if (level === 3) {
                const startX = rand(2, 6);
                const startY = rand(10, 20);
                const multVal = rand(2, 4);
                const loops = rand(2, 4);
                
                let x = startX, y = startY;
                for(let i=0; i<loops; i++) {
                    x *= multVal;
                    if (x > 20) y += x;
                    else if (x > 10) y *= 2;
                    else y -= 3;
                }
                correctAnswer = y;

                codeHtml = `
                    <div class="console-code-block">
                        <span class="kw">LET</span> <span class="var">X</span> <span class="op">=</span> <span class="num">${startX}</span><br>
                        <span class="kw">LET</span> <span class="var">Y</span> <span class="op">=</span> <span class="num">${startY}</span><br>
                        <span class="kw">LOOP</span> <span class="num">${loops}</span> TIMES:<br>
                        &nbsp;&nbsp;<span class="var">X</span> <span class="op">=</span> <span class="var">X</span> <span class="op">*</span> <span class="num">${multVal}</span><br>
                        &nbsp;&nbsp;<span class="kw">IF</span> <span class="var">X</span> <span class="op">></span> <span class="num">20</span>:<br>
                        &nbsp;&nbsp;&nbsp;&nbsp;<span class="var">Y</span> <span class="op">=</span> <span class="var">Y</span> <span class="op">+</span> <span class="var">X</span><br>
                        &nbsp;&nbsp;<span class="kw">ELSE IF</span> <span class="var">X</span> <span class="op">></span> <span class="num">10</span>:<br>
                        &nbsp;&nbsp;&nbsp;&nbsp;<span class="var">Y</span> <span class="op">=</span> <span class="var">Y</span> <span class="op">*</span> <span class="num">2</span><br>
                        &nbsp;&nbsp;<span class="kw">ELSE</span>:<br>
                        &nbsp;&nbsp;&nbsp;&nbsp;<span class="var">Y</span> <span class="op">=</span> <span class="var">Y</span> <span class="op">-</span> <span class="num">3</span><br>
                        <span class="kw">PRINT</span> <span class="var">Y</span>
                    </div>
                `;
            }

            // Выводим в консоль
            if (window.printToConsole) {
                window.printToConsole(`<span class="topic-header">[EDR] ЭТАП ${level} / 3</span>`);
                window.printToConsole(codeHtml);
                window.printToConsole(`ВВЕДИТЕ РЕЗУЛЬТАТ: <span class="cmd-text">edr --answer <ЧИСЛО></span>`);
            }
        }

        // Экспортируем функцию для консоли
        window.checkEdrAnswer = function(val) {
            if (correctAnswer === null || correctAnswer === undefined) return;
            const num = parseInt(val, 10);
            
            if (num === correctAnswer) {
                if (window.printToConsole) window.printToConsole(`<span class="ok">> ЛОГИКА ПОДТВЕРЖДЕНА.</span>`);
                
                if (currentLevel < 3) {
                    currentLevel++;
                    correctAnswer = null;
                    setTimeout(() => generateLevel(currentLevel), 1000);
                } else {
                    localStorage.setItem('s9_flag_quest_edr_os_passed', 'true');
                    localStorage.removeItem('s9_flag_temp_edr_os_trigger');
                    localStorage.setItem('s9_flag_quest_os_fixed', 'true');
                    localStorage.setItem('s9_flag_face_unlocked_06', 'true');
                    if (window.S9_MAP && typeof window.S9_MAP.setFace === 'function') {
                        window.S9_MAP.setFace(localStorage.getItem('s9_data_current_face') || '03');
                    }
                    
                    // Лечим текущую структуру кубитов, сохраняя позиции серых
                    let currentQubits = JSON.parse(localStorage.getItem('s9_data_os_qubits_data') || 'null');
                    if (currentQubits) {
                        for (let l = 1; l <= 5; l++) {
                            for (let r = 1; r <= 5; r++) {
                                for (let c = 1; c <= 5; c++) {
                                    if (currentQubits[l]?.[r]?.[c] && currentQubits[l][r][c].state !== 'locked') {
                                        currentQubits[l][r][c].state = 'active';
                                    }
                                }
                            }
                        }
                        localStorage.setItem('s9_data_os_qubits_data', JSON.stringify(currentQubits));
                    }

                    if (window.printToConsole) window.printToConsole(`<span class="ok">> ВСЕ ТЕСТЫ ПРОЙДЕНЫ. ВОЗВРАТ В ОС...</span>`);
                    window.dispatchEvent(new Event('unlockConsole'));
                    correctAnswer = null;
                    setTimeout(() => { window.location.href = 'os.html'; }, 2000);
                }
            } else {
                errorCount++;
                if (window.printToConsole) window.printToConsole(`<span class="err">> ОШИБКА ${errorCount}/3.</span>`);

                if (errorCount >= 3) {
                    if (window.printToConsole) window.printToConsole(`<span class="warn">> СБРОС ПАМЯТИ. ГЕНЕРАЦИЯ НОВОГО ЗАДАНИЯ...</span>`);
                    setTimeout(() => generateLevel(currentLevel), 1500);
                }
            }
        };
    }

    // ==========================================
    // ЛОГИКА ВЗЛОМА ШИФРА (Возвращаем рамку)
    // ==========================================
    function startMastermind() {
        if (terminalWrapper) terminalWrapper.style.display = 'flex';
        if (content) content.style.display = 'flex';

        const targetCode = Array.from({length: 5}, () => Math.floor(Math.random() * 10)).join('');
        content.innerHTML = `
            <div style="margin-bottom: 15px; color: var(--neon); text-align:center; font-size: 12px; line-height: 1.5;">
                > ДОСТУП К ШЛЮЗУ ЗАБЛОКИРОВАН.<br>
                > ПОДБЕРИТЕ 5-ЗНАЧНЫЙ КОД.<br>
            </div>
            <div class="mm-logs" id="mmLogs" style="width: 100%; max-width: 320px; height: 120px; overflow-y: auto; border: 1px solid rgba(0,242,255,0.2); padding: 10px; font-size: 11px; margin-bottom: 15px; text-align: left; font-family: monospace; background: rgba(0,0,0,0.5);">> СИСТЕМА ГОТОВА К ВВОДУ...</div>
            <div class="mm-inputs" id="mmInputs" style="display: flex; gap: 8px; justify-content: center; margin-bottom: 15px;">
                <input type="text" maxlength="1" oninput="moveFocus(this)" style="width: 35px; height: 45px; background: transparent; border: 1px solid var(--neon); color: var(--neon); font-size: 20px; text-align: center; font-family: monospace; outline: none;"><input type="text" maxlength="1" oninput="moveFocus(this)" style="width: 35px; height: 45px; background: transparent; border: 1px solid var(--neon); color: var(--neon); font-size: 20px; text-align: center; font-family: monospace; outline: none;"><input type="text" maxlength="1" oninput="moveFocus(this)" style="width: 35px; height: 45px; background: transparent; border: 1px solid var(--neon); color: var(--neon); font-size: 20px; text-align: center; font-family: monospace; outline: none;"><input type="text" maxlength="1" oninput="moveFocus(this)" style="width: 35px; height: 45px; background: transparent; border: 1px solid var(--neon); color: var(--neon); font-size: 20px; text-align: center; font-family: monospace; outline: none;"><input type="text" maxlength="1" oninput="moveFocus(this)" style="width: 35px; height: 45px; background: transparent; border: 1px solid var(--neon); color: var(--neon); font-size: 20px; text-align: center; font-family: monospace; outline: none;">
            </div>
            <button id="mmBtn" class="mobile-btn" style="display: block; background: transparent; border: 1px solid var(--neon); color: var(--neon); padding: 10px 20px; font-family: 'JetBrains Mono', monospace; font-size: 12px; cursor: pointer;">ПРОВЕРИТЬ</button>
        `;
        window.moveFocus = (el) => { if (el.value.length === 1 && el.nextElementSibling) el.nextElementSibling.focus(); };

        const checkCode = () => {
            const inputs = document.querySelectorAll('#mmInputs input');
            let guess = ''; inputs.forEach(i => guess += i.value);
            if (guess.length !== 5) return;

            let exact = 0, wrongPos = 0;
            let targetArr = targetCode.split(''), guessArr = guess.split('');
            for(let i=0; i<5; i++) { if (guessArr[i] === targetArr[i]) { exact++; targetArr[i] = null; guessArr[i] = null; } }
            for(let i=0; i<5; i++) { if (guessArr[i] !== null) { const idx = targetArr.indexOf(guessArr[i]); if (idx !== -1) { wrongPos++; targetArr[idx] = null; } } }

            const log = document.getElementById('mmLogs');
            log.innerHTML += `<div>> ВВОД: ${guess} | <span style="color:#00ff44">ТОЧНО: ${exact}</span> | <span style="color:#ffaa00">НЕ ТАМ: ${wrongPos}</span></div>`;
            log.scrollTop = log.scrollHeight;

            if (exact === 5) {
                localStorage.setItem('s9_flag_quest_edr_gateway_passed', 'true');
                localStorage.removeItem('s9_flag_temp_edr_gateway_trigger');
                content.innerHTML = `<h2 style="color: #00ff44;">ШЛЮЗ РАЗБЛОКИРОВАН</h2><p>Возврат на Карту...</p>`;
                setTimeout(() => { window.location.href = 'index.html'; }, 2000);
            } else {
                inputs.forEach(i => i.value = '');
                inputs[0].focus();
            }
        };

        document.getElementById('mmBtn').onclick = checkCode;
        document.querySelectorAll('#mmInputs input').forEach((inp, idx, arr) => {
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (idx < 4 && inp.value.length === 1) arr[idx+1].focus(); else checkCode();
                }
            });
        });

        setTimeout(() => document.querySelector('#mmInputs input').focus(), 100);
    }

    // ==========================================
    // РАБОЧИЙ РЕЖИМ (ЩИТ) - Возвращаем рамку
    // ==========================================
    function initShieldVisual(isPartial = false, moduleName = '') {
        if (terminalWrapper) terminalWrapper.style.display = 'flex';
        if (content) content.style.display = 'flex';

        content.innerHTML = `
            <div class="main-layout">
                <div class="shield-wrapper">
                    <div class="shield-shape" id="shieldGrid"></div>
                </div>
                <div class="side-panel">
                    <div class="counters">
                        <div class="counter-box">
                            <div class="counter-label">ПРОВЕРЕНО</div>
                            <div class="counter-value" id="cnt-scanned">0</div>
                        </div>
                        <div class="counter-box">
                            <div class="counter-label">УГРОЗЫ</div>
                            <div class="counter-value" id="cnt-threats">0</div>
                        </div>
                        <div class="counter-box">
                            <div class="counter-label">УСТРАНЕНО</div>
                            <div class="counter-value" id="cnt-cleared">0</div>
                        </div>
                    </div>
                    <div class="log-container">
                        <div class="log-box" id="logBox"></div>
                    </div>
                </div>
            </div>
        `;

        const grid = document.getElementById('shieldGrid');
        const logBox = document.getElementById('logBox');
        
        const elScanned = document.getElementById('cnt-scanned');
        const elThreats = document.getElementById('cnt-threats');
        const elCleared = document.getElementById('cnt-cleared');

        // --- СЧЁТЧИКИ С СОХРАНЕНИЕМ: НЕ СБРАСЫВАЮТСЯ ПРИ ПОВТОРНОМ ВИЗИТЕ ---
        try {
            const saved = JSON.parse(localStorage.getItem('s9_data_edr_stats') || 'null');
            if (saved && typeof saved.scanned === 'number') {
                stats = { scanned: saved.scanned, threats: saved.threats || 0, cleared: saved.cleared || 0, last_seen: saved.last_seen || 0 };
            }
        } catch (e) {}

        // --- ФОНОВЫЙ ДОГОН: ПОКА ОПЕРАТОРА НЕ БЫЛО, СИСТЕМА СКАНИРОВАЛА В 10 РАЗ МЕДЛЕННЕЕ ---
        if (stats.last_seen) {
            const elapsedSec = Math.min((Date.now() - stats.last_seen) / 1000, 86400);
            const bgScans = Math.floor(elapsedSec * 0.2);    // 2 скана/сек в активе → 0.2/сек в фоне
            const bgThreats = Math.floor(elapsedSec * 0.008); // 4% на тик 500мс → 0.008/сек в фоне
            stats.scanned += bgScans;
            stats.threats += bgThreats;
            stats.cleared += bgThreats; // в фоне угрозы гасятся автосистемой
            if (bgScans > 0) {
                addLog(`> ФОНОВЫЙ ЦИКЛ: +${formatNumber(bgScans)} ПРОВЕРОК, +${formatNumber(bgThreats)} УГРОЗ`, 'ok');
            }
        }
        stats.last_seen = Date.now();

        if (!localStorage.getItem('s9_data_edr_stats')) {
            saveStats(true); // флаг первого посещения
        }

        window.addEventListener('beforeunload', () => {
            stats.last_seen = Date.now();
            localStorage.setItem('s9_data_edr_stats', JSON.stringify(stats));
        });
		

        // Восстанавливаем значения на экране
        elScanned.innerText = formatNumber(stats.scanned);
        elThreats.innerText = formatNumber(stats.threats);
        elCleared.innerText = formatNumber(stats.cleared);


        const cells = [];
        const cols = 12, rows = 12;
        let currentVirusCount = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);

        for (let i = 0; i < cols * rows; i++) {
            const cell = document.createElement('div');
            cell.className = 'shield-cell';
            grid.appendChild(cell);
            cells.push(cell);
        }

        // --- СИНХРОНИЗАЦИЯ СЧЕТЧИКОВ ---
        // Общее число угроз всегда должно быть равно: (устранено) + (текущие вирусы на экране)
        stats.threats = stats.cleared + currentVirusCount;
        elThreats.innerText = formatNumber(stats.threats);
        saveStats(true);

        // РИСУЕМ ВИРУСЫ ИЗ СОХРАНЕНИЯ (ПЕРЕМЕШИВАНИЕМ)
        let carryover = currentVirusCount;
        const availableCells = [...cells].sort(() => Math.random() - 0.5);
        let cellIdx = 0;

        while (carryover > 0 && cellIdx < availableCells.length) {
            const cell = availableCells[cellIdx++];
            carryover--;
            cell.classList.add('threat');
            const idx = cells.indexOf(cell);
            const r = Math.floor(idx / cols) + 1;
            const c = (idx % cols) + 1;
            addLog(`> PID ${Math.floor(Math.random()*9000)+1000}: WARNING! THREAT AT [${r},${c}]`, 'warn');
            
            // Если вирусов 144, мы НЕ запускаем таймеры уничтожения. Они должны остаться висеть.
            if (currentVirusCount < 144) {
                setTimeout(() => {
                    cell.classList.remove('threat');
                    cell.classList.add('cleared');
                    stats.cleared++;
                    elCleared.innerText = formatNumber(stats.cleared);
                    saveStats();
                    addLog(`> PID: THREAT NEUTRALIZED.`, 'ok');
                    
                    let vc = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);
                    if (vc > 0) {
                        vc--;
                        localStorage.setItem('s9_data_edr_virus_count', vc.toString());
                    }
                    
                    setTimeout(() => cell.classList.remove('cleared'), 1000);
                }, 1500 + Math.floor(Math.random() * 2000));
            }
        }

        // Если система переполнена, выводим предупреждение в консоль
        if (currentVirusCount >= 144) {
            if (window.printToConsole) {
                window.printToConsole(`<span class="err">[КРИТИЧЕСКАЯ ОШИБКА] СЕКТОР EDR ПЕРЕПОЛНЕН. АВТООЧИСТКА ОСТАНОВЛЕНА. ВВЕДИТЕ: edr --clean rXcY</span>`);
            }
        }


        function addLog(text, type = '') {
            const line = document.createElement('div');
            line.className = `log-line ${type}`;
            line.innerText = text;
            logBox.appendChild(line);
            if (logBox.children.length > 35) logBox.removeChild(logBox.firstChild);
        }

        // Стартовый журнал: правдоподобная загрузка модуля безопасности
        const bootLog = [
            { text: "> BOOTING EDR KERNEL v2.1.4...", type: "" },
            { text: "> MOUNTING SIGNATURE DATABASE... OK", type: "" },
            { text: "> INITIALIZING HEURISTIC ENGINE... OK", type: "" },
            { text: "> SCANNING BOOT SECTORS... CLEAN", type: "ok" },
            { text: "> QUARANTINE PROTOCOL: STANDBY", type: "" },
            { text: "> REAL-TIME PROTECTION: ACTIVE", type: "ok" },
            { text: "> FIREWALL RULES: LOADED", type: "" },
            { text: "> SANDBOXING READY", type: "ok" },
            { text: "> NETWORK GATEWAY: PING OK", type: "" },
            { text: "> MEMORY BLOCK 0x4F2A: CLEAN", type: "ok" },
            { text: "> CHECKING INTEGRITY: SYS_CORE.DLL", type: "" },
            { text: "> CHECKING HASH SIGNATURES...", type: "" },
            { text: "> ALL SYSTEMS SECURE", type: "ok" },
            { text: "> SYS_MONITOR: BACKGROUND OK", type: "" },
            { text: "> SYS_MONITOR: BACKGROUND OK", type: "" },
            { text: "> SCANNING KERNEL SPACE... 100%", type: "ok" },
            { text: "> VERIFYING THREAT INTELLIGENCE... OK", type: "" },
            { text: "> EDR AGENT: ONLINE", type: "ok" },
            { text: "> AWAITING OPERATOR INPUT...", type: "" },
            { text: "> SYS_MONITOR: BACKGROUND OK", type: "" },
            { text: "> DATA STREAM RECEIVED", type: "ok" },
            { text: "> KERNEL INTEGRITY OK", type: "ok" },
            { text: "> SCANNING KERNEL SPACE... 100%", type: "ok" },
            { text: "> ALL SYSTEMS SECURE", type: "ok" },
            { text: "> SYS_MONITOR: BACKGROUND OK", type: "" }
        ];

        // Перемешиваем журнал при каждом открытии, чтобы лента была живой
        for (let i = bootLog.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bootLog[i], bootLog[j]] = [bootLog[j], bootLog[i]];
        }
        bootLog.forEach(msg => addLog(msg.text, msg.type));

        window.edrScanInterval = setInterval(() => {
            const currentVirusCount = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);

            // Если вирусов 144 — автоочистка стопорится
            if (currentVirusCount >= 144) return;

            const idx = Math.floor(Math.random() * cells.length);
            const cell = cells[idx];

            if (!cell.classList.contains('threat') && !cell.classList.contains('cleared')) {
                cell.classList.add('scanning');
                setTimeout(() => cell.classList.remove('scanning'), 100);
                stats.scanned++;
                elScanned.innerText = formatNumber(stats.scanned);
                saveStats();
            }

            if (Math.random() > 0.96) {
                const threatIdx = Math.floor(Math.random() * cells.length);
                const threatCell = cells[threatIdx];

                if (!threatCell.classList.contains('threat') && !threatCell.classList.contains('cleared') && !threatCell.classList.contains('scanning')) {
                    threatCell.classList.add('threat');
                    stats.threats++;
                    elThreats.innerText = formatNumber(stats.threats);
                    saveStats();

                    const r = Math.floor(threatIdx / cols) + 1;
                    const c = (threatIdx % cols) + 1;

                    addLog(`> PID ${Math.floor(Math.random()*9000)+1000}: WARNING! THREAT AT [${r},${c}]`, 'warn');

                    setTimeout(() => {
                        threatCell.classList.remove('threat');
                        threatCell.classList.add('cleared');
                        stats.cleared++;
                        elCleared.innerText = formatNumber(stats.cleared);
                        saveStats();
                        addLog(`> PID: THREAT NEUTRALIZED.`, 'ok');
                        
                        // Уменьшаем счетчик вирусов, но не ниже 0
                        let vc = parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10);
                        if (vc > 0) {
                            vc--;
                            localStorage.setItem('s9_data_edr_virus_count', vc.toString());
                        }

                        setTimeout(() => threatCell.classList.remove('cleared'), 1000);
                    }, 1500);
                }
            }
        }, 250);

        window.edrLogInterval = setInterval(() => {
            if (Math.random() > 0.6) {
                const messages = [
                    "> SCANNING KERNEL SPACE... 100%",
                    "> CHECKING INTEGRITY: SYS_CORE.DLL",
                    "> MEMORY BLOCK 0x4F2A: CLEAN",
                    "> NETWORK GATEWAY: PING OK",
                    "> CHECKING HASH SIGNATURES...",
                    "> ALL SYSTEMS SECURE"
                ];
                addLog(messages[Math.floor(Math.random() * messages.length)]);
            }
        }, 1000);
    }
})();