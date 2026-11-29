(function () {
    // ═══ ЛОГ ЛОКАЛЬНОГО ДАМПА: только вне сервера станции ═══
    const IS_LOCAL = location.protocol === 'file:';

    const LINE_YOU = 'YOU MUST GET OUT OF THE MATRIX';
    const LINE_CMD = 'console chrono --bttf id 3373';

    function insertLikeLog(box, afterNode, text, clickable) {
        const line = document.createElement('div');
        const ref = box.lastElementChild;
        if (ref && ref.className) line.className = ref.className;
        const refText = (ref && ref.textContent) || '';
        line.textContent = /^>\s/.test(refText) ? '> ' + text : text;

        if (clickable) {
            line.style.cursor = 'pointer';
            line.title = 'СКОПИРОВАТЬ КОМАНДУ';
            line.addEventListener('click', () => {
                copyText(LINE_CMD);
                line.textContent = '> СКОПИРОВАНО. ОТКРОЙ КОНСОЛЬ СТАНЦИИ.';
                openIngameConsole();
            });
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

    // Открываем консоль на странице, как по кнопке >_
    function openIngameConsole() {
        const btn = document.getElementById('console-toggle-btn');
        if (btn) btn.click();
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
