(function () {
    // ═══ ЛОГ ЛОКАЛЬНОГО ДАМПА: только вне сервера станции ═══
	const DUMP_PROTOS = ['file:', 'content:', 'blob:'];
	const fileName = (location.pathname.split('/').pop() || '').toLowerCase();
	const IS_LOCAL = DUMP_PROTOS.includes(location.protocol)
		&& (location.protocol !== 'file:' || fileName === 'os_core.html');


    const LINE_YOU = 'YOU MUST GET OUT OF THE MATRIX';
    const CMD = 'chrono --bttf id 3373';          // копируется только это
    const LINE_PREFIX = 'console ';               // видимая часть строки

    // Ритм пасхалки: паузы между появлением строк и минимум между YOU и console
    const MIN_GAP_MS = 4000;          // минимум между YOU и console
    const INSERT_DELAY_MIN = 1200;    // пауза перед вставкой после набора порога
    const INSERT_DELAY_MAX = 2200;

    // Класс выделенных строк журнала (как у "DATA STREAM RECEIVED").
    // Если в стилях есть такой класс — впиши его имя, подсветка станет журнальной.
    const LOG_HIGHLIGHT_CLASS = '';

    function insertLikeLog(box, afterNode, text, clickable) {
        const line = document.createElement('div');
        line.dataset.s9Easter = '1'; // метка: обсервер не считает свои строки
        const ref = box.lastElementChild;
        if (ref && ref.className) line.className = ref.className;
        const refText = (ref && ref.textContent) || '';
        const usePrefix = /^>\s/.test(refText) ? '> ' : '';

        if (clickable) {
            // "console " обычным цветом потока + команда подсвечена как в журнале
            const pre = document.createElement('span');
            pre.textContent = usePrefix + LINE_PREFIX;
            const cmd = document.createElement('span');
            cmd.textContent = CMD;
            if (LOG_HIGHLIGHT_CLASS) {
                cmd.className = LOG_HIGHLIGHT_CLASS;
            } else {
                cmd.style.color = '#00f2ff';
                cmd.style.textShadow = '0 0 8px rgba(0,242,255,0.6)';
            }
            line.appendChild(pre);
            line.appendChild(cmd);

            line.style.cursor = 'pointer';
            //line.title = 'КОПИРОВАТЬ И ОТКРЫТЬ КОНСОЛЬ';
            line.addEventListener('click', () => {
                copyText(CMD);
                line.textContent = usePrefix + 'console chrono --bttf id 3373';
                const isLocalHost = ['localhost', '127.0.0.1'].includes(location.hostname)
                    || location.hostname.endsWith('.local');
				if (IS_LOCAL || isLocalHost) {
					if (location.protocol === 'file:') {
						// Десктоп: своя распакованная папка — относительный путь валиден
						window.location.href = '../index.html?cmd=' + encodeURIComponent(CMD);
					} else {
						// content:/blob: — пути '..' не существует, открываем станцию напрямую
						window.location.href = 'https://signal-9.ru/index.html?cmd=' + encodeURIComponent(CMD);
					}
					return;
				}
                openIngameConsole(CMD);
            });
        } else {
            line.textContent = usePrefix + text;
        }

        if (afterNode && afterNode.parentNode === box) {
            box.insertBefore(line, afterNode.nextSibling);
        } else {
            box.appendChild(line);
        }
    }

    // Буфер обмена: file:// не всегда даёт navigator.clipboard — есть запасной путь
    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
        } else {
            fallbackCopy(text);
        }
    }
    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
    }

    // Открываем консоль кликом по кнопке >_ и заливаем команду в строку ввода
    function openIngameConsole(command) {
		if (window.toggleConsole) {
			window.toggleConsole(true);
		} else {
			const btn = document.getElementById('console-toggle-btn');
			if (btn) btn.click();
		}
        if (!command) return;

        const INPUT_SELECTORS = ['#terminal-input'];

        // Консоль могла только что открыться — ждём появления поля ввода
        let attempts = 0;
        const poll = setInterval(() => {
            attempts++;
            let input = null;
            for (const sel of INPUT_SELECTORS) {
                input = document.querySelector(sel);
                if (input) break;
            }
            if (input) {
                clearInterval(poll);
                input.value = command;
                input.focus();
            } else if (attempts > 20) { // ~2 секунды — сдаёмся, команда уже в буфере
                clearInterval(poll);
            }
        }, 100);
    }

    function startLogWatch() {
        const box = document.getElementById('logBox');
        if (!box) return false;

        let stage = 0; // 0 — ждём YOU, 1 — ждём console после разрыва
        let counter = 0;
        let threshold = 4 + Math.floor(Math.random() * 5); // 4–8 обычных строк
        let lastYouAt = 0;
        let pending = null; // запланированная отложенная вставка

        function scheduleInsert(isYou, extraDelay) {
            const delay = (extraDelay || 0)
                + INSERT_DELAY_MIN
                + Math.random() * (INSERT_DELAY_MAX - INSERT_DELAY_MIN);
            pending = setTimeout(() => {
                pending = null;
                if (isYou) {
                    insertLikeLog(box, box.lastElementChild, LINE_YOU, false);
                    stage = 1;
                    counter = 0;
                    threshold = 1 + (Math.random() < 0.5 ? 1 : 0); // 1–2 строки между
                    lastYouAt = Date.now();
                } else {
                    insertLikeLog(box, box.lastElementChild, '', true);
                    stage = 0;
                    counter = 0;
                    threshold = 4 + Math.floor(Math.random() * 5);
                }
            }, delay);
        }

        const observer = new MutationObserver(muts => {
            // Вставка уже запланирована — поток не считаем
            if (pending) return;

            // Свои вставки игнорируем. Пачка чужих строк за один тик = 1 строка
            const foreign = muts.some(m =>
                [...m.addedNodes].some(n =>
                    n.nodeType === 1 && !(n.dataset && n.dataset.s9Easter === '1')
                )
            );
            if (!foreign) return;

            counter++;

            if (stage === 0) {
                if (counter >= threshold) scheduleInsert(true, 0);
            } else if (stage === 1) {
                if (counter >= threshold) {
                    // console выйдет не раньше чем через MIN_GAP_MS после YOU
                    const wait = Math.max(0, MIN_GAP_MS - (Date.now() - lastYouAt));
                    scheduleInsert(false, wait);
                }
            }
        });

        observer.observe(box, { childList: true });
        return true;
    }

    if (IS_LOCAL) {
        // [DUMP] Локальная копия: языковые модули загружены с дампом
        localStorage.setItem('s9_flag_quest_lang_human', 'true');

        const logPoll = setInterval(() => {
            if (startLogWatch()) clearInterval(logPoll);
        }, 500);
    }
})();
