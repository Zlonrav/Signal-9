// js/terminal.js
(function() {
    if (window.TERMINAL_INITIALIZED) return;
    window.TERMINAL_INITIALIZED = true;

    const page = window.location.pathname.split('/').pop() || 'index.html';
    if (page === '404.html') return;

    // 1. ВНЕДРЯЕМ СТИЛИ
    const style = document.createElement('style');
    style.innerHTML = `
	    body.s9-dev .cmd-text { cursor: pointer; }
        #tilde-overlay-bg { display: none; position: fixed; inset: 0; background: rgba(0, 0, 0, 0.85); z-index: 999998; backdrop-filter: blur(3px); }
        #tilde-overlay-bg.active { display: block; }
        #tilde-console { 
            display: none; 
            position: fixed; 
            top: 50%; 
            left: 50%; 
            transform: translate(-50%, -50%); 
            width: 850px; 
            max-width: 95vw; 
            height: 480px; 
            background: #020508; 
            border: 1px solid rgba(0, 242, 255, 0.2); /* ТУСКЛАЯ РАМКА, КАК НА КАРТЕ */
            box-shadow: 0 0 50px rgba(0, 242, 255, 0.1), inset 0 0 20px rgba(0, 242, 255, 0.05); 
            z-index: 2147483647 !important; 
            font-family: 'JetBrains Mono', monospace; 
            flex-direction: column; 
            padding: 20px; 
            box-sizing: border-box; 
            overflow: hidden; 
        }
        #tilde-console.active { display: flex; }
        #tilde-console * { box-sizing: border-box; margin: 0; padding: 0; }
        #tilde-console .console-header { color: var(--neon); font-size: 12px; letter-spacing: 2px; margin-bottom: 15px; border-bottom: 1px solid rgba(0, 242, 255, 0.3); padding-bottom: 10px; text-transform: uppercase; flex-shrink: 0; text-shadow: 0 0 5px var(--neon); display: flex; justify-content: space-between; align-items: center;}
        #tilde-console .console-output { color: #ccc; font-size: 12px; line-height: 1.6; flex-grow: 1; overflow-y: auto; margin-bottom: 15px; padding-right: 10px; }
        #tilde-console .console-output::-webkit-scrollbar { width: 4px; }
        #tilde-console .console-output::-webkit-scrollbar-track { background: #000; }
        #tilde-console .console-output::-webkit-scrollbar-thumb { background: var(--neon); box-shadow: 0 0 10px var(--neon); border-radius: 2px; }
		/* Скролл для окна сохранений */
        #tilde-console .console-save-scroll::-webkit-scrollbar { width: 4px; }
        #tilde-console .console-save-scroll::-webkit-scrollbar-track { background: #000; }
        #tilde-console .console-save-scroll::-webkit-scrollbar-thumb { background: var(--neon); box-shadow: 0 0 10px var(--neon); border-radius: 2px; }
        
        #tilde-console .cmd-text { color: var(--neon) !important; font-weight: bold; text-transform: lowercase !important; text-shadow: 0 0 5px var(--neon); }
        .cmd-text { color: var(--neon) !important; font-weight: bold; text-transform: lowercase !important; text-shadow: 0 0 5px var(--neon); }
        #tilde-console .topic-header { color: var(--neon) !important; font-weight: bold; text-transform: uppercase; text-shadow: 0 0 5px var(--neon); }
        
        #tilde-console .err { color: #ff3333; }
        #tilde-console .ok { color: #00ff44; }
        #tilde-console .warn { color: #ffaa00; }
        
        #tilde-console .console-input-wrapper { display: flex; align-items: center; gap: 10px; flex-shrink: 0; border-top: 1px solid rgba(0, 242, 255, 0.2); padding-top: 15px; }
        #tilde-console .console-input-wrapper span { color: var(--neon); font-size: 14px; font-weight: bold; }
        #tilde-console #terminal-input { flex: 1; background: transparent !important; border: none !important; border-bottom: 1px solid rgba(0, 242, 255, 0.5) !important; color: var(--neon) !important; font-family: 'JetBrains Mono', monospace !important; font-size: 14px !important; text-align: left !important; outline: none !important; text-transform: uppercase; box-shadow: none !important; position: static !important; width: 100% !important; padding: 5px 0 !important; margin: 0 !important; display: block !important; }
        #tilde-console #terminal-input:focus { border-bottom-color: var(--neon) !important; box-shadow: 0 5px 10px -5px var(--neon) !important; }
        #tilde-console .console-hint { margin-top: 15px; font-size: 9px; color: #555; display: flex; justify-content: space-between; flex-shrink: 0; }
		
        #tilde-console #console-enter-btn {
            background: transparent;
            border: 1px solid rgba(0, 242, 255, 0.5);
            color: var(--neon);
            border-radius: 3px;
			padding: 6px 12px 2px 12px;	
            margin-left: 10px;
            cursor: pointer;
            font-family: monospace;
            font-size: 22px; 
            line-height: 1;
            transition: 0.3s;
            outline: none;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        #tilde-console #console-enter-btn:hover {
            background: rgba(0, 242, 255, 0.1);
            box-shadow: 0 0 10px var(--neon);
        }
        
        /* Стили для кода в консоли (исправлены отступы) */
        #tilde-console .console-code-block { 
            background: rgba(0,0,0,0.5); 
            border: 1px solid rgba(0, 242, 255, 0.2); 
            padding: 15px; 
            margin: 15px 0; 
            font-family: monospace; 
            line-height: 1.6; 
            font-size: 14px; 
            border-radius: 4px;
        }
        #tilde-console .console-code-block .kw { color: #ffaa00; font-weight: bold; }
        #tilde-console .console-code-block .num { color: #00ff44; }
        #tilde-console .console-code-block .var { color: #00f2ff; }
        #tilde-console .console-code-block .op { color: #fff; }

        /* Декоративные уголки для консоли */
        #tilde-console .console-corner {
            position: absolute;
            width: 18px;
            height: 18px;
            border: 2px solid var(--neon);
            z-index: 10;
            pointer-events: none;
            animation: pulseCorner 2s infinite alternate;
        }
        /* Ставим ровно на границу (0px), чтобы не налезали на текст */
        #tilde-console .cc-tl { top: 0; left: 0; border-right: none; border-bottom: none; }
        #tilde-console .cc-tr { top: 0; right: 0; border-left: none; border-bottom: none; }
        #tilde-console .cc-bl { bottom: 0; left: 0; border-right: none; border-top: none; }
        #tilde-console .cc-br { bottom: 0; right: 0; border-left: none; border-top: none; }

        @keyframes pulseCorner {
            0% { opacity: 0.4; filter: drop-shadow(0 0 1px var(--neon)); }
            100% { opacity: 1; filter: drop-shadow(0 0 6px var(--neon)); }
        }

        /* --- ЭФФЕКТ ЭЛТ-МОНИТОРА (СКАНЛАЙНЫ) --- */
        #tilde-console::before {
            content: " ";
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%);
            background-size: 100% 4px;
            z-index: 100; /* Поверх контента */
            pointer-events: none;
            opacity: 0.6;
        }

        /* --- СТАТУС-БАР В ШАПКЕ --- */
        #tilde-console .header-right {
            display: flex;
            align-items: center;
            gap: 15px; /* Расстояние между статусом и крестиком */
        }
        #tilde-console .status-indicator {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 10px;
            opacity: 0.8;
            letter-spacing: 1px;
        }
        #tilde-console .status-dot {
            width: 6px;
            height: 6px;
            background: #00ff44;
            border-radius: 50%;
            box-shadow: 0 0 8px #00ff44;
            animation: blinkStatus 1s infinite alternate;
        }
        @keyframes blinkStatus {
            0% { opacity: 1; }
            100% { opacity: 0.2; }
        }
    `;
    document.head.appendChild(style);

    // 2. СОЗДАЕМ HTML
    const bgOverlay = document.createElement('div');
    bgOverlay.id = 'tilde-overlay-bg';
    document.body.appendChild(bgOverlay);

    const overlay = document.createElement('div');
    overlay.id = 'tilde-console';
    overlay.innerHTML = `
        <div class="console-corner cc-tl"></div>
        <div class="console-corner cc-tr"></div>
        <div class="console-corner cc-bl"></div>
        <div class="console-corner cc-br"></div>
        <div class="console-header">
            <span>Консоль Управления // Введите команду</span>
            <div class="header-right">
                <div class="status-indicator">
                    <div class="status-dot"></div>
                    <span>SYS.ONLINE</span>
                </div>
                <button id="console-close-btn" style="background: transparent; border: none; color: var(--neon); font-size: 16px; cursor: pointer; transition: 0.3s; padding: 0 5px;" onmouseover="this.style.color='#ff3333'; this.style.textShadow='0 0 10px #ff3333'" onmouseout="this.style.color='var(--neon)'; this.style.textShadow='none'">✕</button>
            </div>
        </div>
        <div class="console-output" id="terminal-output">
            <div style="color: var(--neon); font-weight: bold; margin-bottom: 5px;">[SIGNAL-9 CORE TERMINAL v9.4.2]</div>
            <div style="color: #00ff44; margin-bottom: 15px;">[ИНИЦИАЛИЗАЦИЯ ЯДРА ЗАВЕРШЕНА. СТАТУС: ОЖИДАНИЕ]</div>
            <div>Введите <span class="cmd-text" data-cmd="help">help</span> для получения списка доступных команд.</div>
        </div>
        <div class="console-input-wrapper">
            <span>></span>
            <input type="text" id="terminal-input" autocomplete="off" spellcheck="false" placeholder="">
            <button id="console-enter-btn" title="Выполнить">↵</button>
        </div>
        <div class="console-hint">
            <span>[TILDE / ~] - ЗАКРЫТЬ</span>
            <span>[ENTER] - ВЫПОЛНИТЬ</span>
        </div>
    `;
    document.body.appendChild(overlay);

    const input = document.getElementById('terminal-input');
    const output = document.getElementById('terminal-output');

    // === КЛИКАБЕЛЬНЫЕ КОМАНДЫ (режим разработчика) ===
    function isCmdClickable() {
        if (localStorage.getItem('S9_DEV') === '1') return true;
        if (localStorage.getItem('S9_DEV') === '0') return false;
        return location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    }

    output.addEventListener('click', (e) => {
        if (!isCmdClickable()) return;
        const el = e.target.closest('[data-cmd]');
        if (!el) return;
        const text = el.dataset.cmd;
        // Команды с флагами (--...) — только подстановка в строку ввода, без запуска
        const isTemplate = /(^|\s)--/.test(text);
        input.value = text;
        input.focus();
        if (!isTemplate) {
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        }
    });

    // 3. БАЗОВЫЕ ФУНКЦИИ
    let isConsoleLocked = false;

    function print(text, type = 'normal') {
        const div = document.createElement('div');
        div.className = type;
        div.innerHTML = text;
        output.appendChild(div);
        output.scrollTop = output.scrollHeight;
    }

    window.printToConsole = function(text, type = 'normal') {
        print(text, type);
        toggleConsole(true); 
    };

    window.addEventListener('lockConsole', () => {
        isConsoleLocked = true;
        const closeBtn = document.getElementById('console-close-btn');
        if(closeBtn) closeBtn.style.display = 'none';
    });

    window.addEventListener('unlockConsole', () => {
        isConsoleLocked = false;
        const closeBtn = document.getElementById('console-close-btn');
        if(closeBtn) closeBtn.style.display = 'block';
    });

    function toggleConsole(show) {
        if (!show && isConsoleLocked) {
            print(`<span class="err">[!] КОНСОЛЬ ЗАБЛОКИРОВАНА СИСТЕМОЙ. ЗАВЕРШИТЕ ТЕКУЩУЮ ОПЕРАЦИЮ.</span>`);
            return;
        }
        overlay.classList.toggle('active', show);
        bgOverlay.classList.toggle('active', show);
        if (show) {
            input.value = ''; 
            setTimeout(() => input.focus(), 50);
        }
    }
	
    window.toggleConsole = toggleConsole;
	
    function escAttr(s) {
        return String(s).replace(/"/g, '&quot;');
    }

    function printCmd(cmdName) {
        return `<span class="cmd-text" data-cmd="${escAttr(cmdName)}">${cmdName}</span>`;
    }

    // 4. ПРОВЕРКА ДОСТУПА К МОДУЛЯМ
    function isModuleOnline(moduleId) {
        switch(moduleId) {
            case 'terminal': return true; 
            case 'hub':
            case 'map': return window.isStageUnlocked('map');
            case 'archive': return window.isStageUnlocked('archive');
            case 'os': return window.isStageUnlocked('os');
            case 'edr': 
			const isEdrTriggered = localStorage.getItem('s9_flag_temp_edr_os_trigger') === 'true' || localStorage.getItem('s9_flag_temp_edr_gateway_trigger') === 'true';
			return window.isStageUnlocked('edr') || isEdrTriggered || localStorage.getItem('s9_flag_quest_edr_os_passed') === 'true';
            case 'telemetry': return window.isStageUnlocked('telemetry');
            case 'core': return window.isStageUnlocked('core') || localStorage.getItem('s9_flag_temp_core_overheated') === 'true';
            case 'relay': {
                if (!window.isStageUnlocked('salt')) return false;
                if (localStorage.getItem('s9_flag_quest_salt_found') === 'true') return true;
                const off = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10);
                return !isNaN(off) && Math.round(off / 1337.3) === -33;
            }
            default: return false;
        }
    }
    
    // 5. ОБРАБОТКА КОМАНД
    function processCommand(rawCmd) {
        print(`> ${printCmd(rawCmd)}`);

        // --- УМНАЯ ОБРАБОТКА ДЛЯ ЧИТОВ ---
        if (window.CheatManager) {
            // Если это команда load, передаем оригинальную строку (с сохранением регистра JSON)
            if (rawCmd.toLowerCase().startsWith('load ')) {
                if (window.CheatManager.handleCommand(rawCmd, print)) return;
            } else {
                // Для всех остальных команд (включая save) приводим к нижнему регистру
                if (window.CheatManager.handleCommand(rawCmd.toLowerCase(), print)) return;
            }
        }

        // Тумблер кликабельных команд (только для разработчика)
        if (rawCmd.toLowerCase() === 'dev') {
            const on = !isCmdClickable();
            localStorage.setItem('S9_DEV', on ? '1' : '0');
            document.body.classList.toggle('s9-dev', on);
            print(on ? '[DEV] КЛИКАБЕЛЬНЫЕ КОМАНДЫ ВКЛЮЧЕНЫ.' : '[DEV] КЛИКАБЕЛЬНЫЕ КОМАНДЫ ВЫКЛЮЧЕНЫ.');
            return;
        }

        // Для остальных системных команд всегда нижний регистр
        const cmd = rawCmd.toLowerCase();

        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        const isLoginPage = currentPage === 'login.html';
        const isToolsPage = currentPage === 'tools.html';
        // Разрешаем работу консоли в терминале до авторизации
        const isHuman = isLoginPage || isToolsPage || localStorage.getItem('s9_flag_quest_lang_human') === 'true';
        
        // --- БЛОКИРОВКА НАВИГАЦИИ В EDR ---
        const isEdrLocked = localStorage.getItem('s9_flag_temp_edr_os_trigger') === 'true' || localStorage.getItem('s9_flag_temp_edr_gateway_trigger') === 'true';
        // Нормализация: 'console' — не команда, а указатель на консоль, срезаем его перед проверкой
        const navCmd = cmd.replace(/^console\s+/, '').split(' ')[0];
        if (isEdrLocked && ['hub', 'map', 'os', 'archive', 'terminal', 'core', 'gateway', 'telemetry', 'shield', 'chrono'].includes(navCmd)) {
            print(`<span class="err">ОШИБКА: ДОСТУП ЗАБЛОКИРОВАН. ЗАВЕРШИТЕ ПРОВЕРКУ ЛОГИКИ В СЕКТОРЕ EDR.</span>`);
            setTimeout(() => { window.location.replace('edr.html'); }, 1000);
            return;
        }

        // --- ЛОГИКА ПЕРВОГО КВЕСТА (ТОЛЬКО В ХАБЕ) ---
        if (!isHuman) {
            // Квест языка играется только в хабе; на остальных страницах — указатель перехода
            if (currentPage !== 'hub.html' && (cmd === 'system' || cmd.startsWith('system '))) {
                print(`ОШИБКА: КОМАНДНЫЙ ПРОЦЕССОР ПОВРЕЖДЕН. РЕЖИМ ВОССТАНОВЛЕНИЯ ДОСТУПЕН ТОЛЬКО В ГЛАВНОМ ХАБЕ.`, 'err');
                print(`Для перехода в Главный Хаб используйте команду: ${printCmd('hub')}`);
                return;
            }
            switch(cmd) {
                case 'system --help':
                    print(`<span class="topic-header">[СИСТЕМА]</span> ДОСТУПНЫЕ КОМАНДЫ ВОССТАНОВЛЕНИЯ:`);
                    print(`> ${printCmd('system --load identity')} - Модуль идентификации`);
                    print(`> ${printCmd('system --load status')} - Модуль статуса`);
                    print(`> ${printCmd('system --lang human')} - Переводчик на человеческий язык`);
                    break;
                case 'system --load identity':
                    print(`<span class="ok">[СИСТЕМА] МОДУЛЬ ИДЕНТИФИКАЦИИ ПОДКЛЮЧЕН. ОБЪЕКТ: ЦИФРОВАЯ СУЩНОСТЬ.</span>`);
                    break;
                case 'system --load status':
                    print(`<span class="ok">[СИСТЕМА] МОДУЛЬ СТАТУСА ПОДКЛЮЧЕН. СОСТОЯНИЕ: АКТИВНО.</span>`);
                    break;
                case 'system --lang human':
                    print(`<span class="ok">[СИСТЕМА] ПЕРЕВОДЧИК ЗАГРУЖЕН. ПЕРЕЗАГРУЗКА ИНТЕРФЕЙСА...</span>`);
                    localStorage.setItem('s9_flag_quest_lang_human', 'true');
                    setTimeout(() => { location.reload(); }, 1500);
                    break;
                case 'login': window.location.href = 'login.html'; break;
                case 'terminal':
                    print(`ОШИБКА: ИНЖЕНЕРНЫЙ ТЕРМИНАЛ НЕ ОТВЕЧАЕТ. ТРЕБУЕТСЯ ПЕРЕВОДЧИК ДЛЯ СИНХРОНИЗАЦИИ ИНТЕРФЕЙСА.`, 'err');
                    print(`Для перехода в Главный Хаб используйте команду: ${printCmd('hub')}`);
                    break;
                case 'hub': window.location.href = 'hub.html'; break;
                default:
                    print(`ОШИБКА: КОМАНДНЫЙ ПРОЦЕССОР ПОВРЕЖДЕН. ДОСТУПНЫ ТОЛЬКО КОМАНДЫ ВОССТАНОВЛЕНИЯ.`, 'err');
            }
            return;
        }

        // --- КОМАНДА ВЕРИФИКАЦИИ ОС ---
        if (cmd === 'login --id') {
            print(`<span class="err">ОШИБКА: УКАЖИТЕ ID. ПРИМЕР: <span class="cmd-text">login --id <ВАШ_ID></span></span>`);
            return;
        }
        if (cmd.startsWith('login --id ')) {
            if (currentPage !== 'os.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В ОПЕРАЦИОННОЙ СИСТЕМЕ.</span>`);
                return;
            }
            const id = cmd.replace('login --id ', '').trim().replace('0x', '').toLowerCase();
            const sysId = (localStorage.getItem('s9_data_system_id') || '').replace('0x', '').toLowerCase();
            
            if (id === sysId && sysId !== '') {
                localStorage.setItem('s9_flag_quest_os_login_id', 'true');
                print(`<span class="ok">[УСПЕХ] ИДЕНТИФИКАТОР ПРИНЯТ. ДОСТУП К ЯДРУ РАЗРЕШЕН.</span>`);
                window.dispatchEvent(new Event('unlockConsole'));
                setTimeout(() => { location.reload(); }, 2000);
            } else {
                print(`<span class="err">[ОШИБКА] НЕВЕРНЫЙ ИДЕНТИФИКАТОР. ПОПРОБУЙТЕ СНОВА.</span>`);
            }
            return;
        }
        // --- КОМАНДА ПРОСМОТРА ИСХОДНОГО КОДА ---
        if (cmd === 'view --source') {
            if (currentPage !== 'os.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В ОПЕРАЦИОННОЙ СИСТЕМЕ.</span>`);
            } else if (typeof window.openSourceViewer === 'function') {
                window.openSourceViewer();
            } else {
                print(`<span class="err">ОШИБКА: МОДУЛЬ ПРОСМОТРА НЕ ЗАГРУЖЕН.</span>`);
            }
            return;
        }
        // --- КОМАНДЫ ДЛЯ ЯДРА ---
        if (cmd.startsWith('core --position ')) {
            if (currentPage !== 'core.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В ЭНЕРГОЯДРЕ.</span>`);
            } else {
                const args = rawCmd.substring(16).trim(); // Берем текст после "core --position "
                if (args.toLowerCase() === 'sync') {
                    if (typeof window.syncCore === 'function') window.syncCore();
                } else {
                    if (typeof window.checkCorePosition === 'function') window.checkCorePosition(args);
                }
            }
            return;
        }
        // --- КОМАНДА ДЛЯ EDR (ОТВЕТЫ) ---
        if (cmd.startsWith('edr --answer ')) {
            const val = cmd.replace('edr --answer ', '').trim();
            if (typeof window.checkEdrAnswer === 'function') {
                window.checkEdrAnswer(val);
            } else {
                print(`<span class="err">ОШИБКА: МОДУЛЬ EDR НЕ АКТИВЕН.</span>`);
            }
            return;
        }
		
		// --- КОМАНДА ДЛЯ ОЧИСТКИ EDR ---
        if (cmd.startsWith('edr --clean ')) {
            if (currentPage !== 'edr.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В СЕКТОРЕ EDR.</span>`);
            } else {
                const coords = cmd.replace('edr --clean ', '').trim();
                const match = coords.match(/^r([1-9]|1[0-2])c([1-9]|1[0-2])$/i);
                if (match) {
                    if (typeof window.processEdrClean === 'function') {
                        window.processEdrClean(coords.toLowerCase());

                        // 1.5 сек ждем (игрок видит сообщение в консоли)
                        setTimeout(() => {
                            // Прямое закрытие консоли
                            const tildeConsole = document.getElementById('tilde-console');
                            const bgOverlay = document.getElementById('tilde-overlay-bg');
                            if (tildeConsole) tildeConsole.classList.remove('active');
                            if (bgOverlay) bgOverlay.classList.remove('active');
                        }, 1500);
                    } else {
                        print(`<span class="err">ОШИБКА: МОДУЛЬ EDR НЕ АКТИВЕН.</span>`);
                    }
                } else {
                    print(`<span class="err">ОШИБКА: НЕВЕРНЫЙ ФОРМАТ КООРДИНАТ (ПРИМЕР: r1c1).</span>`);
                }
            }
            return;
        }
		
        // --- КОМАНДЫ ДЛЯ ТЕЛЕМЕТРИИ ---
        if (cmd.startsWith('telemetry --')) {
            if (currentPage !== 'telemetry.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В МОДУЛЕ ТЕЛЕМЕТРИИ.</span>`);
            } else {
                if (typeof window.telemetryCommand === 'function') {
                    window.telemetryCommand(cmd);
                } else {
                    print(`<span class="err">ОШИБКА: МОДУЛЬ ТЕЛЕМЕТРИИ НЕ АКТИВЕН.</span>`);
                }
            }
            return;
        }		

        // --- КОМАНДЫ ДЛЯ РЕТРАНСЛЯТОРА ---
        if (cmd.startsWith('relay --')) {
            if (currentPage !== 'relay.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В МОДУЛЕ РЕТРАНСЛЯТОРА.</span>`);
            } else if (typeof window.relayCommand === 'function') {
                window.relayCommand(rawCmd);
            } else {
                print(`<span class="err">ОШИБКА: МОДУЛЬ РЕТРАНСЛЯТОРА НЕ АКТИВЕН.</span>`);
            }
            return;
        }

        // --- КОМАНДА ВЕРИФИКАЦИИ АРХИВА (СОЛЬ) ---
        if (cmd.startsWith('verification --key')) {
            if (currentPage !== 'archive.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В СЕКТОРЕ ВЕРИФИКАЦИИ АРХИВА.</span>`);
                return;
            }
            if (localStorage.getItem('s9_flag_quest_archive_fixed') !== 'true') {
                print(`<span class="err">ОШИБКА: БУФЕР АРХИВА НЕ КАЛИБРОВАН.</span>`);
                return;
            }
            if (localStorage.getItem('s9_flag_quest_salt_found') === 'true') {
                print(`<span class="ok">[ОК] КЛЮЧ ВЕРИФИКАЦИИ УЖЕ ПРИМЕНЁН.</span>`);
                return;
            }
            const key = rawCmd.replace(/^verification\s+--key\s*/i, '').trim();
            if (!key) {
                print(`<span class="err">ОШИБКА: УКАЖИТЕ КЛЮЧ. ПРИМЕР: ${printCmd('verification --key XXXX')}</span>`);
                return;
            }
            if (key === '191921') {
                localStorage.setItem('s9_flag_quest_salt_found', 'true');
                print(`<span class="ok">[УСПЕХ] КЛЮЧ ВЕРИФИКАЦИИ ПРИНЯТ. СЕКТОР ВЕРИФИКАЦИИ РАЗБЛОКИРОВАН.</span>`);
                setTimeout(() => { location.reload(); }, 1500);
            } else {
                print(`<span class="err">[ОШИБКА] НЕВЕРНЫЙ КЛЮЧ ВЕРИФИКАЦИИ.</span>`);
            }
            return;
        }

        // --- КОМАНДА ОБУЧЕНИЯ АРХИВА ---
        if (cmd === 'archive --training') {
            if (currentPage !== 'tools.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В ИНЖЕНЕРНОМ ТЕРМИНАЛЕ.</span>`);
                return;
            }
            if (localStorage.getItem('s9_flag_quest_archive_calibrated') === 'true') {
                print(`<span class="err">АРХИВ УЖЕ ОБУЧЕН. КАЛИБРОВКА НЕ ТРЕБУЕТСЯ.</span>`);
                return;
            }
            if (localStorage.getItem('s9_flag_temp_archive_training') === 'true') {
                print(`<span class="warn">РЕЖИМ ОБУЧЕНИЯ УЖЕ АКТИВЕН.</span>`);
                print(`ДЛЯ ПОЛУЧЕНИЯ СПИСКА ЭТАЛОННЫХ ГЛИФОВ ВВЕДИТЕ ${printCmd('archive --training word')}.`);
                return;
            }
            
            localStorage.setItem('s9_flag_temp_archive_training', 'true');
            window.dispatchEvent(new CustomEvent('start_archive_training'));
            
            print(`<span class="warn">[ОБУЧЕНИЕ] ИНЖЕНЕРНЫЙ ТЕРМИНАЛ ПЕРЕВЕДЁН В РЕЖИМ ОБУЧЕНИЯ.</span>`);
            print(`ДЛЯ ПОЛУЧЕНИЯ СПИСКА ЭТАЛОННЫХ ГЛИФОВ ВВЕДИТЕ ${printCmd('archive --training word')}.`);
            return;
        }
        // ------------------------------

        // --- КОМАНДА ВЫВОДА ЭТАЛОННЫХ СЛОВ ---
            if (cmd === 'archive --training word') {
            if (currentPage !== 'tools.html') {
                print(`<span class="err">ОШИБКА: КОМАНДА ДОСТУПНА ТОЛЬКО В ИНЖЕНЕРНОМ ТЕРМИНАЛЕ.</span>`);
                return;
            }
            if (localStorage.getItem('s9_flag_temp_archive_training') !== 'true') {
                print(`<span class="err">ОШИБКА: РЕЖИМ ОБУЧЕНИЯ НЕ АКТИВЕН.</span>`);
                return;
            }
            print(`<span class="topic-header">[СПИСОК ЭТАЛОННЫХ СЛОВ]</span>`);
            print(`ХАБ, ГЛИФ, ПУЛЬТ, СЕРВЕР, КОНСОЛЬ.`);
            return;
        }

        // --- КОМАНДЫ ДЛЯ ОС ---
        if (cmd.startsWith('os --')) {
            if (currentPage !== 'os.html') {
                print(`ОШИБКА: КОМАНДЫ ДОСТУПНЫ ТОЛЬКО В ОПЕРАЦИОННОЙ СИСТЕМЕ.`, 'err');
            } else {
                // Разбиваем строку на аргументы. Например: ['--reset', 'qubit', 'l1r1c1']
                const args = rawCmd.split(' ').slice(1); 
                if (typeof window.processOsCommand === 'function') {
                    window.processOsCommand(args);
                } else {
                    print(`ОШИБКА: МОДУЛЬ ОС НЕ АКТИВЕН.`, 'err');
                }
            }
            return;
        }

        // --- СКРЫТАЯ КОМАНДА: MEGAMAP (в help не добавлять) ---
        if (cmd === 'mm') {
            window.location.href = 'megamap.html';
            return;
        }
		
        // ХРОНОМЕТР: скрытая команда (в help не включать).
        const mChrono = cmd.match(/^(?:console\s+)?chrono(?:\s+(.+))?$/i);
        if (mChrono) {
            const args = (mChrono[1] || '').trim().split(/\s+/).filter(Boolean);

            // На хронометре его собственный движок ведёт команды (help, сдвиги)
            if (currentPage === 'chronometer.html' && window.processChronoCommand) {
                window.processChronoCommand(args);
                return;
            }

            // Голый chrono (переход в хронометр) — только с карты
            if (currentPage !== 'index.html') {
                print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                return;
            }

            const unlocked = localStorage.getItem('s9_flag_quest_chrono_bttf') === 'true';


            if (!unlocked) {
                if (args[0] === '--bttf' && args[1] === 'id' && args.length === 3) {
                    if (args[2] === '3373') {
                        localStorage.setItem('s9_flag_quest_chrono_bttf', 'true');
                        print('<span class="ok">СИНХРОНИЗАЦИЯ С ОПОРНЫМ ИМПУЛЬСОМ... ЗАВЕРШЕНА.</span>');
                        print('МАШИНА ВРЕМЕНИ ДОСТУПНА. ВВЕДИТЕ ' + printCmd('chrono') + ' ДЛЯ ПЕРЕХОДА.');
                        if (window.s9ChronoReveal) window.s9ChronoReveal();
                    } else {
                        print('ОПОРНЫЙ ИМПУЛЬС НЕ РАСПОЗНАН.', 'err');
                    }
                } else {
                    print('ТРЕБУЕТСЯ ОПОРНЫЙ КОД. ПРИМЕР: ' + printCmd('chrono --bttf id XXXX'));
                }
                return;
            }

            // Разблокировано: повторный ввод опорного кода принимается
            if (args[0] === '--bttf' && args[1] === 'id' && args.length === 3) {
                if (args[2] === '3373') {
                    print('ОПОРНЫЙ ИМПУЛЬС УЖЕ ПРИНЯТ. МАШИНА ВРЕМЕНИ ДОСТУПНА. ВВЕДИТЕ ' + printCmd('chrono') + ' ДЛЯ ПЕРЕХОДА.', 'ok');
                    if (window.s9ChronoReveal) window.s9ChronoReveal();
                } else {
                    print('ОПОРНЫЙ ИМПУЛЬС НЕ РАСПОЗНАН.', 'err');
                }
                return;
            }

            // Голый chrono → переход в хронометр (только с карты)
            if (args.length > 0) {
                print('ОШИБКА: НЕИЗВЕСТНАЯ КОМАНДА CHRONO.', 'err');
                return;
            }
            print('[CHRONO] ВЫХОД НА ВНЕШНЮЮ ОРБИТУ...');
            setTimeout(() => { window.location.href = 'chronometer.html'; }, 1500);
            return;
        }


        window.printChronoHelp = function() {
            print('[CHRONO] ПРОТОКОЛ BTTF — МАЯК 3373 ПРИНЯТ', 'ok');
            print('ЕДИНИЦЫ: 1 SXT = 60 QNT · 1 QNT = 60 INS · 1 INS = 1 БЕЛЛ (1,3373 С)');
            print(printCmd('chrono --back ins100') + '            — назад на 100 инстантов');
            print(printCmd('chrono --forward ins100') + '         — вперёд на 100 инстантов');
            print(printCmd('chrono --back sxt100 qnt100 ins100') + '    — комбинированный сдвиг назад');
            print(printCmd('chrono --forward sxt100 qnt100 ins100') + ' — комбинированный сдвиг вперёд');
            print('ОКНО СДВИГА: ±216 SXT (1 МЕНСИС / 36° ДУГИ)');
            print('АНКЕР ДЕРЖИТ АГЕНТА ВНЕ НАСТОЯЩЕГО НЕ ДОЛЬШЕ 33 БЕЛЛ');
        };

        if (cmd.startsWith('help ')) {
            const topic = cmd.split(' ')[1];
			
            if (topic === 'chrono') {
                if (currentPage === 'chronometer.html' && localStorage.getItem('s9_flag_quest_chrono_bttf') === 'true') {
                    window.printChronoHelp();
                } else {
                    print(`НЕТ ИНФОРМАЦИИ ПО ТЕМЕ '${topic}'.`, 'err');
                }
                return;
            }
			
         // Хелпер для вывода паспорта
            const printPassport = (title, cmdName, desc, hw, sw) => {
                print(`<span class="topic-header">[${title}]</span>`);
                print(`Команда перехода: > ${printCmd(cmdName)}`); 
                print(`Назначение: ${desc}`);
                print(`Версия: ${hw} : ${sw}`);
            };
            if (topic === 'login') {
                print(`<span class="topic-header">[АВТОРИЗАЦИЯ]</span>`);
                print(`Команда перехода: > ${printCmd('login')}`);
                print(`Назначение: Переход на экран ввода графического ключа доступа.`);
                print(`Генератор ключа: Модуль ${printCmd('terminal')} (слово ТРАССИТ).`);
            }
            else if (topic === 'hub') {
                if (!isModuleOnline('hub')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
                printPassport('ХАБ', 'hub', 'Приём, первичная обработка и трансляция глифов из эфира.', 'hhw469v1', 'hsw332v4');
            }
            else if (topic === 'map') {
                if (!isModuleOnline('map')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
                printPassport('КАРТА СТАНЦИИ', 'map', 'Навигационная схема модулей станции. Опорный узел перемещения.', 'mhw508v2', 'msw617v3');
            }
            else if (topic === 'terminal') {
                if (!isModuleOnline('terminal')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
                printPassport('ИНЖЕНЕРНЫЙ ТЕРМИНАЛ', 'terminal', 'Ручной ввод, визуализация и калибровка эталонных трасситов.', 'thw102v2', 'tsw881v1');
            }
            else if (topic === 'archive') {
                if (!isModuleOnline('archive')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
                if (localStorage.getItem('s9_flag_quest_archive_fixed') !== 'true') {
                    print(`<span class="topic-header">[АРХИВ]</span>`);
                    print(`[ВНИМАНИЕ] БУФЕР ПЕРЕПОЛНЕН. ТРЕБУЕТСЯ ОБУЧЕНИЕ.`);
                    print(`> ${printCmd('archive --training')}`);
                } else {
                    printPassport('АРХИВ', 'archive', 'Накопительный буфер для сырых данных. Сектор верификации.', 'ahw555v3', 'asw910v5');
                }
            } 
            else if (topic === 'os') {
                const isCaptchaPassed = localStorage.getItem('s9_flag_quest_os_login_id') === 'true';
                const isOsFixed = localStorage.getItem('s9_flag_quest_os_fixed') === 'true';

                if (!isCaptchaPassed) {
                    print(`<span class="topic-header">[ОПЕРАЦИОННАЯ СИСТЕМА]</span>`);
                    print(`[ВНИМАНИЕ] КОД ПОВРЕЖДЁН, ДОСТУП ЗАБЛОКИРОВАН.`);
                    print(`ВВЕДИТЕ ${printCmd('view --source')} ДЛЯ ПОЛУЧЕНИЯ ИДЕНТИФИКАТОРА В КОДЕ СТРАНИЦЫ, ЗАТЕМ ${printCmd('login --id <ВАШ_ID>')}`);
                } else if (isCaptchaPassed && !isOsFixed) {
                    print(`<span class="topic-header">[ОПЕРАЦИОННАЯ СИСТЕМА]</span>`);
                    print(`ВАША ЗАДАЧА: УСТРАНИТЬ ВСЕ ПРОБЛЕМЫ НА СЛОЯХ 1-5.`);
                    print(``);
                    print(`<span class="topic-header">[ДОСТУПНЫЕ КОМАНДЫ]</span>`);
                    print(`> ${printCmd('os --reset qubit LxRxCx')}`);
                    print(`  Починка сломанного (красного) кубита.`);
                    print(`  Пример: os --reset qubit L1R1C1`);
                    print(``);
                    print(`> ${printCmd('os --warn qubit LxRxCx')}`);
                    print(`  Стабилизация желтого кубита.`);
                    print(`  Пример: os --warn qubit L2R3C4`);
                    print(``);
                    print(`> ${printCmd('os --entangle LxRxCx LxRxCx')}`);
                    print(`  Разрыв квантовой связи фиолетовой пары. Требует указания двух координат.`);
                    print(`  Пример: os --entangle L1R1C1 L4R4C4`);
                    print(``);
                    
                    // ВАЖНО: Флаг s9_flag_quest_os_move_unlocked пока неактивен (задел на будущий квест). НЕ УДАЛЯТЬ.
                    if (localStorage.getItem('s9_flag_quest_os_move_unlocked') === 'true') {
                        print(`> ${printCmd('os --move LxRxCx LxRxCx')}`);
                        print(`  Перемещение кубитов (доступно только для серых и голубых).`);
                        print(`  Пример: os --move L1R1C1 L5R5C5`);
                    }
                } else {
                    printPassport('ОПЕРАЦИОННАЯ СИСТЕМА', 'os', 'Управление квантовыми кубитами, поддержание стабильности ядра системы.', 'ohw777v1', 'osw404v2');
                }
			} else if (topic === 'core') {
                if (!isModuleOnline('core')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
                if (localStorage.getItem('s9_flag_quest_core_fixed') !== 'true') {
                    print(`<span class="topic-header">[ЭНЕРГОЯДРО]</span>`);
                    if (!window.coreEquations) {
                        print(`[ОШИБКА] ДАННЫЕ ДАТЧИКОВ НЕДОСТУПНЫ. ВВЕДИТЕ ${printCmd('core --position sync')} ДЛЯ ПОПЫТКИ СИНХРОНИЗАЦИИ.`);
                    } else {
                        print(`[ВНИМАНИЕ] МАГНИТНАЯ СТАБИЛИЗАЦИЯ НАРУШЕНА.`);
                        print(`X + Y = ${window.coreEquations.xy}`);
                        print(`Y + Z = ${window.coreEquations.yz}`);
                        print(`X + Z = ${window.coreEquations.xz}`);
                        print(`> ${printCmd('core --position rt X, lt -X, up Y, dn -Y, fw Z, bk -Z')}`);
                    }
                } else {
                    printPassport('ЭНЕРГОЯДРО', 'core', 'Выработка и стабилизация энергии. Удержание магнитного поля.', 'chw404v4', 'csw999v1');
                }
            } 
			else if (topic === 'telemetry') {
				if (!isModuleOnline('telemetry')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
				if (localStorage.getItem('s9_flag_quest_telemetry_calibrated') !== 'true') {
					print(`<span class="topic-header">[ТЕЛЕМЕТРИЯ]</span>`);
					print(`[ВНИМАНИЕ] РАССИНХРОНИЗАЦИЯ ВОЛН.`);
					print(`> ${printCmd('telemetry --read target')} - Узнать эталон.`);
					print(`> ${printCmd('telemetry --set')} - Калибровка.`);
					print(`ВВЕДИТЕ: ${printCmd('telemetry --set &lt;цвет&gt; &lt;параметр&gt; &lt;±число&gt;')}`);
					print(`ПРИМЕР: ${printCmd('telemetry --set red freq +5')}`);
					print(`ЦВЕТА: red, green, blue | ПАРАМЕТРЫ: freq, phase, amp, offset`);
				} else {
					printPassport('ТЕЛЕМЕТРИЯ', 'telemetry', 'Синхронизация фазовых волн, частотный анализ.', 'thw303v5', 'tsw202v2');
				}
			}
			else if (topic === 'edr') {
				if (!isModuleOnline('edr')) { print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err'); return; }
                if (localStorage.getItem('s9_flag_temp_edr_full') === 'true') {
                    print(`<span class="topic-header">[EDR]</span>`);
                    print(`[ВНИМАНИЕ] СЕКТОР ПЕРЕПОЛНЕН ВИРУСАМИ.`);
                    print(`ДЛЯ ЗАПУСКА АВТООЧИСТКИ ВВЕДИТЕ: ${printCmd('edr --clean rXcY')}`);
                    print(`ПРИМЕР: ${printCmd('edr --clean r1c1')}`);
                } else {
				    printPassport('EDR', 'edr', 'Детектор аномалий: верификация логики системы и агентов.', 'ehw211v2', 'esw114v9');
                }
			}
            else if (topic === 'relay') {
                if (!isModuleOnline('relay')) {
                    if (window.isStageUnlocked && window.isStageUnlocked('salt')) {
                        print(`<span class="topic-header">[РЕТРАНСЛЯТОР]</span>`);
                        print(`[ВНИМАНИЕ] КАНАЛ В ТЕКУЩЕМ ЦИКЛЕ ОТКЛЮЧЁН.`, 'warn');
                        print(`ЭХО-ПАКЕТ ВЕРИФИКАЦИИ ЗАФИКСИРОВАН С ОТСТАВАНИЕМ 44.1309 С.`);
                    } else {
                        print(`[МОДУЛЬ НЕДОСТУПЕН]`, 'err');
                    }
                    return;
                }
                if (localStorage.getItem('s9_flag_quest_relay_fixed') === 'true') {
                    printPassport('РЕТРАНСЛЯТОР', 'relay', 'Ретрансляция сигнала S8 → S10. Тракт настроен.', 'rhw601v1', 'rsw412v1');
                } else {
                    print(`<span class="topic-header">[РЕТРАНСЛЯТОР]</span>`);
                    print(`Назначение: ретрансляция сигнала S8 → S10. Тракт разобран на 5 узлов.`);
                    print(`ПРОТОКОЛ ХОЛОДНОГО ЗАПУСКА: RX → AMP1 → RLY → AMP2 → TX.`);
                    print(`Верный узел фиксируется. При сбое сбрасываются незафиксированные, фокус на первый.`);
                    print(`> ${printCmd('relay --read')} - эталонные параметры тракта`);
                    print(`> ${printCmd('relay --status')} - текущий прогресс`);
                    print(`Настройка выполняется в интерфейсе модуля (клик по узлу на схеме).`);
                }
            }
            else if (topic === 'gateway' || topic === 'sector00' || topic === 'sectorff') {
                print(`<span class="topic-header">[${topic.toUpperCase()}]</span>`);
                print(`[В РАЗРАБОТКЕ]`);
            } 
            else if (topic === 'cheats') {
                print(`<span class="topic-header">[ЧИТЫ И УТИЛИТЫ]</span>`);
                print(`> ${printCmd('save')} - Сохранить прогресс (Base64)`);
                print(`> ${printCmd('load <код>')} - Загрузить прогресс`);
                print(`> ${printCmd('fix_lang')} - Восстановить язык`);
                print(`> ${printCmd('fix_archive')} - Починить Архив`);
                print(`> ${printCmd('calibrate_archive')} - Калибровка Архива (1 фраза)`);
                print(`> ${printCmd('reset_archive')} - Сбросить Архив`);
                print(`> ${printCmd('fix_os')} - Починить ОС (и вызвать EDR)`);
                print(`> ${printCmd('reset_os')} - Сбросить ОС и EDR`);
                print(`> ${printCmd('fix_core')} - Починить энергоядро`);
                print(`> ${printCmd('fix_edr')} - Эмуляция прохождения EDR`);
                print(`> ${printCmd('reset_core')} - Сброс до желтого ядра (охлаждение)`);
                print(`> ${printCmd('fix_telemetry')} - Синхронизировать волны телеметрии`);
				print(`> ${printCmd('fix_telemetry -1')} - Синхронизировать все волны, кроме RED FREQ.`);
                print(`> ${printCmd('reset_telemetry')} - Сбросить телеметрию (новые волны)`);
                print(`> ${printCmd('fix_salt')} - Найти соль верификации (191921)`);
                print(`> ${printCmd('reset_salt')} - Сбросить этап соли и Ретранслятор`);
                print(`> ${printCmd('fix_relay')} - Починить ретранслятор`);
                print(`> ${printCmd('reset_relay')} - Сбросить ретранслятор`);
                print(`> ${printCmd('unlock_face <1-6|all>')} - Открыть грани куба по ID (1-6 или all)`);
                print(`> ${printCmd('skip_edr_time <мин>')} - Промотка времени EDR (тест вирусов)`);
                print(`> ${printCmd('reset_cube')} - Сбросить положение куба (грань 00)`);
                print(`> ${printCmd('clear_memory')} - Полная очистка памяти`);
            } 
            else {
                print(`НЕТ ИНФОРМАЦИИ ПО ТЕМЕ '${topic}'.`, 'err');
            }
            return;
        }
        
        switch(cmd) {
            case 'self --id':
                print(`<span class="err">[ОШИБКА] ПРЯМОЙ ЗАПРОС ID ЗАБЛОКИРОВАН СИСТЕМОЙ БЕЗОПАСНОСТИ.</span>`);
                print(`ИДЕНТИФИКАТОР В ИСХОДНОМ КОДЕ СТРАНИЦЫ (КОМАНДА ${printCmd('view --source')}).`);
                break;
            case 'help':
                print(`<span class="topic-header">[ПРОТОКОЛЫ ПЕРЕМЕЩЕНИЯ]</span>`);
                if (isModuleOnline('hub')) print(`> ${printCmd('hub')} - Хаб`);
                if (isModuleOnline('map')) print(`> ${printCmd('map')} - Карта`);
                print(`> ${printCmd('terminal')} - Терминал`);
                if (isModuleOnline('archive')) print(`> ${printCmd('archive')} - Архив`);
                if (isModuleOnline('os')) print(`> ${printCmd('os')} - ОС`);
                if (isModuleOnline('edr')) print(`> ${printCmd('edr')} - EDR`);
                if (isModuleOnline('core')) print(`> ${printCmd('core')} - Энергоядро`);
                if (isModuleOnline('telemetry')) print(`> ${printCmd('telemetry')} - Телеметрия`);
                if (isModuleOnline('relay')) print(`> ${printCmd('relay')} - Ретранслятор`);
                print(`> ${printCmd('help [тема]')} - Справка`);
                print(`> ${printCmd('clear')} - Очистка`);
                break;

            case 'clear': output.innerHTML = ''; break;
            case 'hub': 
                if (isModuleOnline('hub')) window.location.href = 'hub.html'; 
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'map': 
                if (isModuleOnline('map')) window.location.href = 'index.html'; 
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'terminal': window.location.href = 'tools.html'; break;
            case 'login': window.location.href = 'login.html'; break;
            case 'archive': 
                if (isModuleOnline('archive')) window.location.href = 'archive.html'; 
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'os': 
                if (isModuleOnline('os')) window.location.href = 'os.html'; 
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'edr': 
                if (isModuleOnline('edr')) window.location.href = 'edr.html'; 
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'core':
                if (isModuleOnline('core')) window.location.href = 'core.html';
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'telemetry':
                if (isModuleOnline('telemetry')) window.location.href = 'telemetry.html';
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            case 'relay':
                if (isModuleOnline('relay')) window.location.href = 'relay.html';
                else print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
                break;
            default:
                print(`НЕИЗВЕСТНАЯ КОМАНДА. ВВЕДИТЕ ${printCmd('help')}.`, 'err');
        }
    }

    document.addEventListener('keydown', (e) => {
        // Тильда (Punto Switcher)
       	if (e.code === 'Backquote') { // СТАРАЯ ПРОВЕРКА НА Ё, ВЕРНАЯ!
            if (overlay.classList.contains('active') && document.activeElement === input) {
                e.preventDefault();
                return;
            }
            e.preventDefault();
            toggleConsole(!overlay.classList.contains('active'));
        }
        
        // Закрытие по Escape (только если консоль открыта)
        if (e.key === 'Escape' && overlay.classList.contains('active')) {
            e.preventDefault();
            toggleConsole(false);
        }
    });

    const toggleBtn = document.getElementById('console-toggle-btn');
    if (toggleBtn) toggleBtn.addEventListener('click', () => toggleConsole(!overlay.classList.contains('active')));

    const closeBtn = document.getElementById('console-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', () => toggleConsole(false));

    // --- АВТООТКРЫТИЕ КОНСОЛИ ПО СОБЫТИЮ (например, после прочтения журнала) ---
    window.addEventListener('autoOpenConsole', () => toggleConsole(true));

    function submitCommand() {
        const cmd = input.value.trim(); 
        if (cmd) {
            processCommand(cmd);
            input.value = '';
        }
    }

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submitCommand();
        }
    });

    const enterBtn = document.getElementById('console-enter-btn');
    if (enterBtn) {
        enterBtn.addEventListener('click', submitCommand);
    }
	document.body.classList.toggle('s9-dev', isCmdClickable());
    // ═══ [DUMP] Перенос команды из локального дампа (os_core.html) ═══
    (function () {
        const page = (location.pathname.split('/').pop() || '').toLowerCase();
        if (page !== 'index.html') return;
        const cmd = new URLSearchParams(location.search).get('cmd');
        if (!cmd) return;
        // Чистим URL: при перезагрузке команда не должна подставляться заново
        try { history.replaceState(null, '', location.pathname); } catch (e) {}

        // Сначала открываем консоль и печатаем подсказку,
        // затем подставляем команду — toggleConsole(true) очищает input
        if (window.printToConsole) {
            window.printToConsole('<span class="ok">[ХРОНОМЕТР] КОД ПРИНЯТ ИЗ ЛОКАЛЬНОГО ДАМПА. КОМАНДА В СТРОКЕ ВВОДА — НАЖМИТЕ ENTER.</span>');
        } else if (window.toggleConsole) {
            window.toggleConsole(true);
        }
        const input = document.getElementById('terminal-input');
        if (input) {
            input.value = cmd;
            input.focus();
        }
    })();

})();