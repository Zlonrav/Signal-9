// js/journal.js

// ==========================================
// ЧАСТЬ 1: БАЗА ТЕКСТОВ (fallback для login.html, template.html)
// ==========================================
const CHAT_DATABASE = {
    "login.html": [
        { q: "> ИНИЦИАЛИЗАЦИЯ ЯДРА", a: "ИНИЦИАЛИЗАЦИЯ ЗАВЕРШЕНА. СИСТЕМА ПОДДЕРЖКИ СТАНЦИИ «СИГНАЛ-9» АКТИВИРОВАНА. ДЛЯ УПРАВЛЕНИЯ СТАНЦИЕЙ ТРЕБУЕТСЯ АВТОРИЗАЦИЯ." },
        { q: "> АВТОРИЗАЦИЯ", a: "ДЛЯ АВТОРИЗАЦИИ ВВЕДИТЕ КЛЮЧ ДОСТУПА. ДЛЯ ПОЛУЧЕНИЯ ИНФОРМАЦИИ О КЛЮЧЕ ДОСТУПА, ВВЕДИТЕ В КОНСОЛИ КОМАНДУ <cmd>help login</cmd>." },
        { q: "> КОНСОЛЬ", a: "УПРАВЛЕНИЕ СИСТЕМОЙ ОСУЩЕСТВЛЯЕТСЯ ЧЕРЕЗ КОНСОЛЬ. ДЛЯ ОТКРЫТИЯ КОНСОЛИ ИСПОЛЬЗУЙТЕ КЛАВИШУ <cmd>«~»</cmd> (ТИЛЬДА) ИЛИ КНОПКУ <cmd>«>_»</cmd> В ПРАВОМ НИЖНЕМ УГЛУ ЭКРАНА. ВВЕДИТЕ <cmd>help</cmd> ДЛЯ ПОЛУЧЕНИЯ СПИСКА КОМАНД." }
    ],
    "template.html": [
        { q: "> ТЕСТОВЫЙ РЕЖИМ", a: "СИСТЕМА ГОТОВА К РАЗВЁРТЫВАНИЮ. ПРАВЫЙ БЛОК РАБОТАЕТ КОРРЕКТНО." },
    ]
};

// ==========================================
// ЧАСТЬ 2: ДВИЖОК ЖУРНАЛА
// ==========================================
(function() {
    if (window.journalLoaded) return;
    window.journalLoaded = true;

    window.currentChatStep = 0;
    let isTyping = false;
	let lastCoreStatus = 'WAIT';

    function getStageTexts(stageId, pageKey, stateKey) {
        const stage = (window.S9_STAGES || []).find(s => s.id === stageId);
        if (!stage || !stage.journalByPage || !stage.journalByPage[pageKey]) return null;
        const block = stage.journalByPage[pageKey];
        return block[stateKey] || block['default'] || null;
    }

    function getActiveData() {
        const page = window.location.pathname.split('/').pop() || 'index.html';
        const isLoginPage = page === 'login.html';
        const isHuman = isLoginPage || localStorage.getItem('s9_flag_quest_lang_human') === 'true';
        const stages = window.S9_STAGES || [];

        // --- КАРТА (index.html) ---
        if (page === 'index.html') {
            if (!isHuman) {
                const sysId = localStorage.getItem('s9_data_system_id') || '0x000000000000';
                return [
                    { q: "> auth.verify_access(SIGNAL_9)", a: "STATUS_OK: ACCESS_GRANTED" },
                    { q: "> \"type\": self.__name__,", a: "DigitalBeing" },
                    { q: "> \"id\": self.__id__,", a: sysId },
                    { q: "> \"status\": self.is_alive(),", a: "True" },
                    { q: "> \"context\": sys.argv[0],", a: "SIGNAL-9 // CORE_TERMINAL" },
                    { q: "> [SYSTEM]", a: "Traceback (most recent call last):\n  File \"&lt;string&gt;\", line 1, in &lt;module&gt;\nAttributeError: 'DigitalBeing' object has no attribute 'human_lang'" },
                    { q: "> [SYSTEM] FATAL", a: "Language module missing. Run console: <cmd>system --help</cmd>" }
                ];
            }
            const current = window.getCurrentStage ? window.getCurrentStage() : null;
            if (current && current.id === 'core' && localStorage.getItem('s9_flag_temp_core_overheated') === 'true') {
                return current.journalOverheated || current.journal || [];
            }
            if (current && current.journal && current.journal.length) return current.journal;
            return [];
        }

        // --- ХАБ (hub.html) ---
        if (page === 'hub.html') {
            const stage = stages.find(s => s.id === 'map');
            if (!stage || !stage.journalByPage || !stage.journalByPage['hub.html']) {
                return [{ q: "> СИСТЕМА", a: "ИНФОРМАЦИЯ ОТСУТСТВУЕТ." }];
            }
            const block = stage.journalByPage['hub.html'];
            return block[isHuman ? 'human' : 'default'] || block['default'];
        }

        // --- ИНЖЕНЕРНЫЙ ТЕРМИНАЛ (tools.html) ---
        if (page === 'tools.html') {
            const isAccessGranted = localStorage.getItem('s9_flag_quest_access_granted') === 'true';
            if (!isAccessGranted) return getStageTexts('archive', 'tools.html', 'default');
            const isTraining = localStorage.getItem('s9_flag_temp_archive_training') === 'true';
            const isCalibrated = localStorage.getItem('s9_flag_quest_archive_calibrated') === 'true';
            const isSuccessRead = localStorage.getItem('s9_flag_tech_read_success_tools') === 'true';
            if (isTraining) return getStageTexts('archive', 'tools.html', 'training');
            if (isCalibrated && !isSuccessRead) return getStageTexts('archive', 'tools.html', 'calibrated');
            return getStageTexts('archive', 'tools.html', 'simple');
        }

        // --- АРХИВ (archive.html) ---
        if (page === 'archive.html') {
            const isCalibrated = localStorage.getItem('s9_flag_quest_archive_calibrated') === 'true';
            const isFixed = localStorage.getItem('s9_flag_quest_archive_fixed') === 'true';
            const isSuccessRead = localStorage.getItem('s9_flag_tech_read_success_archive') === 'true';
            if (!isCalibrated && !isFixed) return getStageTexts('archive', 'archive.html', 'broken');
            if (isCalibrated && !isFixed) return getStageTexts('archive', 'archive.html', 'calibrated');
            if (isFixed) return getStageTexts('archive', 'archive.html', isSuccessRead ? 'fixed_read' : 'fixed');
            return [];
        }

        // --- ОС (os.html) ---
        if (page === 'os.html') {
            const isCaptchaPassed = localStorage.getItem('s9_flag_quest_os_login_id') === 'true';
            if (!isCaptchaPassed) return getStageTexts('os', 'os.html', 'default');

            const qubitsData = JSON.parse(localStorage.getItem('s9_data_os_qubits_data') || '{}');
            let broken = 0, warning = 0, ent = 0;
            if (qubitsData && qubitsData[1]) {
                for (let l = 1; l <= 5; l++) for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) {
                    const state = qubitsData[l]?.[r]?.[c]?.state;
                    if (state === 'broken') broken++;
                    if (state === 'warning') warning++;
                    if (state === 'entangled') ent++;
                }
            }
            if (broken === 0 && warning === 0 && ent === 0) {
                return [{ q: "> ОС СТАБИЛЬНА", a: "ВСЕ КУБИТЫ В РАБОЧЕМ СОСТОЯНИИ." }];
            }
            const msgs = [];
            msgs.push({ q: "> ЯДРО РАЗБЛОКИРОВАНО", a: `ОБНАРУЖЕНА ДЕКОГЕРЕНЦИЯ: ${broken} СЛОМАННЫХ, ${warning} В ПРЕДУПРЕЖДЕНИИ, ${ent} ЗАПУТАННЫХ.` });
            if (broken > 0) msgs.push({ q: "> СЛОМАННЫЕ", a: "ИСПОЛЬЗУЙТЕ <cmd>os --reset qubit LxRxCx</cmd>." });
            if (warning > 0) msgs.push({ q: "> ВАРНИНГ", a: "ИСПОЛЬЗУЙТЕ <cmd>os --warn qubit LxRxCx</cmd> ДЛЯ СТАБИЛИЗАЦИИ." });
            if (ent > 0) msgs.push({ q: "> ЗАПУТАННЫЕ", a: "ИСПОЛЬЗУЙТЕ <cmd>os --entangle LxRxCx LxRxCx</cmd>." });
            return msgs;
        }

        // --- ТЕЛЕМЕТРИЯ (telemetry.html) ---
        if (page === 'telemetry.html') {
            const isFixed = localStorage.getItem('s9_flag_quest_telemetry_calibrated') === 'true';
            const isSuccessRead = localStorage.getItem('s9_flag_tech_read_success_telemetry') === 'true';
            if (isFixed) return getStageTexts('telemetry', 'telemetry.html', isSuccessRead ? 'fixed_read' : 'fixed');
            return getStageTexts('telemetry', 'telemetry.html', 'default');
        }

        // --- ЯДРО (core.html) ---
        if (page === 'core.html') {
            const isFixed = localStorage.getItem('s9_flag_quest_core_fixed') === 'true';
            const isSuccessRead = localStorage.getItem('s9_flag_tech_read_success_core') === 'true';
            if (isFixed) return getStageTexts('core', 'core.html', isSuccessRead ? 'fixed_read' : 'fixed');
            return getStageTexts('core', 'core.html', 'default');
        }

        // --- РЕТРАНСЛЯТОР (relay.html) ---
        if (page === 'relay.html') {
            const isSaltFound = localStorage.getItem('s9_flag_quest_salt_found') === 'true';
            if (!isSaltFound) {
                return getStageTexts('salt', 'relay.html', 'default');
            }
            const isRelayFixed = localStorage.getItem('s9_flag_quest_relay_fixed') === 'true';
            return getStageTexts('relay', 'relay.html', isRelayFixed ? 'fixed' : 'default');
        }

        return CHAT_DATABASE[page] || [{ q: "> СИСТЕМА", a: "ИНФОРМАЦИЯ ДЛЯ ЭТОЙ СТРАНИЦЫ ОТСУТСТВУЕТ." }];
    }

    function playTypeSound() {
        if (typeof audioCtx === 'undefined' || !audioCtx || (typeof isMuted !== 'undefined' && isMuted)) return;
        try {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(12000 + Math.random() * 800, audioCtx.currentTime);
            g.gain.setValueAtTime(0.008, audioCtx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.01);
            osc.connect(g).connect(masterGain);
            osc.start(); osc.stop(audioCtx.currentTime + 0.01);
        } catch(e) {}
    }

    function typeHtmlText(element, htmlText, onComplete) {
        element.innerHTML = ''; 
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlText;
        const nodes = Array.from(tempDiv.childNodes);
        let nodeIndex = 0;
        let charIndex = 0;
        let currentWrapper = null;
        let currentNodeText = '';

        function typeNextChar() {
            if (nodeIndex >= nodes.length) {
                if (onComplete) onComplete();
                return;
            }

            const node = nodes[nodeIndex];
            if (!currentWrapper) {
                if (node.nodeType === Node.TEXT_NODE) {
                    currentWrapper = document.createElement('span');
                    element.appendChild(currentWrapper);
                } else if (node.nodeName.toLowerCase() === 'cmd') {
                    currentWrapper = document.createElement('span');
                    currentWrapper.className = 'cmd-text';
                    element.appendChild(currentWrapper);
                } else {
                    nodeIndex++;
                    typeNextChar();
                    return;
                }
                currentNodeText = node.textContent;
                charIndex = 0;
            }

            if (charIndex < currentNodeText.length) {
                const char = currentNodeText[charIndex];
                currentWrapper.textContent += char;
                if (char !== " ") playTypeSound();
                charIndex++;
                setTimeout(typeNextChar, 30);
            } else {
                nodeIndex++;
                currentWrapper = null;
                typeNextChar();
            }
        }
        if (nodes.length > 0) typeNextChar();
        else if (onComplete) onComplete();
    }

    window.updateQuestion = function() {
        const qField = document.getElementById('quest-field');
        const aField = document.getElementById('answer-field');
        const container = document.querySelector('.chat-system');
        if (!qField || !aField) return;

        let page = window.location.pathname.split('/').pop() || 'index.html';
        
        if (page === 'archive.html') {
            const isFixed = localStorage.getItem('s9_flag_quest_archive_fixed') === 'true';
            if (window.lastArchiveFixedState !== isFixed) {
                window.currentChatStep = 0;
                window.lastArchiveFixedState = isFixed;
            }
        }

        if (page === 'tools.html') {
            const toolsState = [
                localStorage.getItem('s9_flag_temp_archive_training') === 'true' ? 'T' : '-',
                localStorage.getItem('s9_flag_quest_archive_calibrated') === 'true' ? 'C' : '-',
                localStorage.getItem('s9_flag_tech_read_success_tools') === 'true' ? 'R' : '-'
            ].join('');
            if (window.lastToolsChatState !== toolsState) {
                window.currentChatStep = 0;
                window.lastToolsChatState = toolsState;
            }
        }

        if (page === 'index.html') {
            const coreOverheated = localStorage.getItem('s9_flag_temp_core_overheated') === 'true';
            const coreFixed = localStorage.getItem('s9_flag_quest_core_fixed') === 'true';
            let status = 'WAIT';
            if (coreOverheated && !coreFixed) status = 'ERROR';
            if (coreFixed) status = 'FIXED';

            if (lastCoreStatus !== status) {
                window.currentChatStep = 0;
                lastCoreStatus = status;
            }
        }

        const data = getActiveData();

        if (window.currentChatStep < data.length) {
            aField.innerText = "";
            qField.innerText = data[window.currentChatStep].q.replace(/<\/?cmd>/g, ''); 
            qField.style.opacity = "1";
            qField.style.cursor = "pointer";
            if (container) container.classList.remove('chat-fade-out');
            isTyping = false;
        } else {
        if (page === 'index.html') {
            if (window.startCoreCoolingTimer) window.startCoreCoolingTimer();
            if (window.isCoreCooling && window.isCoreCooling()) {
                const timerStart = localStorage.getItem('s9_flag_temp_core_timer_start');
                const remainingMs = Math.max(0, 64000 - (Date.now() - parseInt(timerStart, 10)));

                qField.innerText = "> ОХЛАЖДЕНИЕ ЯДРА";
                aField.innerHTML = `<span id="cooling-timer">ОСТАЛОСЬ ВРЕМЕНИ: ${(remainingMs / 1337.3).toFixed(4)} БЕЛЛ</span>`;

                qField.style.cursor = "default";
                return;
            }
        }

            qField.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: space-between; opacity: 0.7;">
                    <span>> ЖУРНАЛ ПРОЧИТАН</span>
                    <button onclick="resetChat()" style="
                        background: rgba(0, 242, 255, 0.05); 
                        border: 1px solid rgba(0, 242, 255, 0.4); 
                        color: var(--neon); 
                        font-family: 'JetBrains Mono', monospace; 
                        font-size: 9px; 
                        padding: 4px 8px; 
                        cursor: pointer; 
                        text-transform: uppercase; 
                        letter-spacing: 1px;
                        transition: background 0.3s ease, box-shadow 0.3s ease;

                    " onmouseover="this.style.background='rgba(0, 242, 255, 0.2)'; this.style.boxShadow='0 0 10px var(--neon)'" 
                       onmouseout="this.style.background='rgba(0, 242, 255, 0.05)'; this.style.boxShadow='none'">
                        [ ОБНОВИТЬ ]
                    </button>
                </div>
            `;
            aField.innerHTML = "";
            qField.style.cursor = "default";
        }
    };

    window.resetChat = function() {
        window.currentChatStep = 0;
        window.updateQuestion();
    };

        window.handleChatClick = function() {
        const data = getActiveData();
        if (isTyping || window.currentChatStep >= data.length) return;
        
        isTyping = true;
        const aField = document.getElementById('answer-field');
        const text = data[window.currentChatStep].a;

        typeHtmlText(aField, text, () => {
            setTimeout(() => {
                window.currentChatStep++;

                let page = window.location.pathname.split('/').pop() || 'index.html';
                
                // --- УСТАНОВКА ФЛАГОВ ПРОЧТЕНИЯ ---
                if (window.currentChatStep === data.length) {
                    if (page === 'tools.html' && localStorage.getItem('s9_flag_quest_archive_calibrated') === 'true') localStorage.setItem('s9_flag_tech_read_success_tools', 'true');
                    if (page === 'archive.html' && localStorage.getItem('s9_flag_quest_archive_fixed') === 'true') localStorage.setItem('s9_flag_tech_read_success_archive', 'true');
                    if (page === 'os.html' && localStorage.getItem('s9_flag_quest_os_fixed') === 'true') localStorage.setItem('s9_flag_tech_read_success_os', 'true');
                    if (page === 'telemetry.html' && localStorage.getItem('s9_flag_quest_telemetry_calibrated') === 'true') localStorage.setItem('s9_flag_tech_read_success_telemetry', 'true');
                    if (page === 'core.html' && localStorage.getItem('s9_flag_quest_core_fixed') === 'true') localStorage.setItem('s9_flag_tech_read_success_core', 'true');
                }
                // ----------------------------------

                if (page === 'index.html' && window.currentChatStep === data.length) {
                    if (localStorage.getItem('s9_flag_quest_lang_human') !== 'true') {
                        window.dispatchEvent(new CustomEvent('autoOpenConsole'));
                    }
                }

                // Журнал карты дочитан — фиксируем визит на карту.
                // Старт таймера охлаждения ЗДЕСЬ НЕ ВЫПОЛНЯЕТСЯ:
                // он происходит в updateQuestion в момент показа строки
                // "ОСТАЛОСЬ ВРЕМЕНИ", чтобы отсчёт не шёл раньше.
                if (page === 'index.html' && window.currentChatStep === data.length) {
                    localStorage.setItem('s9_flag_quest_map_visited', 'true');
                }

                isTyping = false; // ВАЖНО: Сбрасываем флаг печати
                window.updateQuestion();
            }, 2000);
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', window.updateQuestion);
    } else {
        window.updateQuestion();
    }

    // ===== ЖУРНАЛ: КНОПКА СВЕРТЫВАНИЯ (≤759px) =====
    (function() {
        const chat = document.querySelector('.chat-system');
        const quest = document.getElementById('quest-field');
        const answer = document.getElementById('answer-field');
        // 404: журнал пустой — кнопка не нужна
        if (!chat || !quest || !answer) return;

        const btn = document.createElement('button');
        btn.id = 'journal-toggle-btn';
        btn.textContent = '>|';
        btn.addEventListener('click', () => {
            const isOpen = chat.classList.toggle('open');
            btn.classList.remove('has-new');
            // Меняем иконку: если открыто — крестик, если закрыто — стрелка
            btn.textContent = isOpen ? '✕' : '>|';
            btn.classList.toggle('open-state', isOpen);
        });
        document.body.appendChild(btn);

        // Показ/скрытие кнопки и панели управляет CSS-медиазапрос.
        // При ресайзе на десктоп (>759px) принудительно закрываем чат
        // и убираем класс кнопки, чтобы она скрылась.
        window.addEventListener('resize', () => {
            if (window.innerWidth > 759) {
                chat.classList.remove('open');
                btn.classList.remove('open-state');
                btn.textContent = '>|';
            }
        });

        // Индикатор: квест-текст обновился при закрытой панели.
        // Первый рендер при загрузке страницы «новым» не считается.
        const bootTime = Date.now();
        new MutationObserver(() => {
            if (!chat.classList.contains('open') &&
                window.innerWidth <= 759 &&
                quest.textContent.trim() !== '' &&
                Date.now() - bootTime > 1500) {
                btn.classList.add('has-new');
            }
        }).observe(quest, { childList: true, characterData: true, subtree: true });
    })();


})();