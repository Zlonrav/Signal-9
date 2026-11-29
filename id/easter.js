(function () {
    // ═══ ЛОГ ЛОКАЛЬНОГО ДАМПА: только вне сервера станции ═══
    const IS_LOCAL = location.protocol === 'file:';

    const LINE_YOU = 'YOU MUST GET OUT OF THE MATRIX';
    const CMD = 'chrono --bttf id 3373';          // копируется только это
    const LINE_PREFIX = 'console ';               // видимая часть строки

    function insertLikeLog(box, afterNode, text, clickable) {
        const line = document.createElement('div');
        const ref = box.lastElementChild;
        if (ref && ref.className) line.className = ref.className;
        const refText = (ref && ref.textContent) || '';
        const usePrefix = /^>\s/.test(refText) ? '> ' : '';

        if (clickable) {
            // "console " обычным цветом + команда подсвечена
            line.innerHTML = '';
            const pre = document.createElement('span');
            pre.textContent = usePrefix + LINE_PREFIX;
            const cmd = document.createElement('span');
            cmd.textContent = CMD;
            cmd.style.cssText = [
                'background: rgba(0,242,255,0.12)',
                'border: 1px solid rgba(0,242,255,0.35)',
                'border-radius: 3px',
                'padding: 0 4px',
                'color: #9fe8ff'
            ].join(';');
            line.appendChild(pre);
            line.appendChild(cmd);

            line.style.cursor = 'pointer';
            line.title = 'КОПИРОВАТЬ И ОТКРЫТЬ КОНСОЛЬ';
            line.addEventListener('click', () => {
                copyText(CMD);
                line.innerHTML = '';
                const done = document.createElement('span');
                done.textContent = usePrefix + 'СКОПИРОВАНО. ОТПРАВЬ КОМАНДУ В КОНСОЛЬ.';
                line.appendChild(done);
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
        const btn = document.getElementById('console-toggle-btn');
        if (btn) btn.click();
        if (!command) return;

        // ПОДСТАВЬ СЮДА точный селектор поля ввода твоей консоли:
        const INPUT_SELECTORS = [
            '#console-input',
            '.console-input input',
            '#ingame-console input[type="text"]',
            '.console-panel input'
        ];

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

        let counter = 0;
        let threshold = 4 + Math.floor(Math.random() * 5); // 4–8 обычных строк
        let stage = 0; // 0 — ждём YOU, 1 — ждём console после разрыва

        const observer = new MutationObserver(muts => {
            muts.forEach(m => {
                m.addedNodes.forEach(node => {
                    if (node.nodeType !== 1) return;

                    if (stage === 0) {
                        counter++;
                        if (counter >= threshold) {
                            insertLikeLog(box, node, LINE_YOU, false);
                            stage = 1;
                            counter = 0;
                            threshold = 1 + (Math.random() < 0.5 ? 1 : 0); // 1–2 строки между
                        }
                    } else if (stage === 1) {
                        counter++;
                        if (counter >= threshold) {
                            insertLikeLog(box, node, LINE_CMD, true);
                            stage = 0;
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
        const logPoll = setInterval(() => {
            if (startLogWatch()) clearInterval(logPoll);
        }, 500);
    }
})();
