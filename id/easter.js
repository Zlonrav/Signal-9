(function () {
    // ═══ ЛОГ ЛОКАЛЬНОГО ДАМПА: только вне сервера станции ═══
    const IS_LOCAL = location.protocol === 'file:';

    // Пары строк: каждая пара подряд, между парами разрыв 1–2 строки лога
    const PAIR_YOU = ['YOU MUST GET OUT', 'OF THE MATRIX'];
    const PAIR_CMD = ['console chrono', '--bttf id 3373'];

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
        let stage = 0; // 0 — ждём пару YOU, 1 — разрыв после YOU, 2 — ждём пару console

        const observer = new MutationObserver(muts => {
            muts.forEach(m => {
                m.addedNodes.forEach(node => {
                    if (node.nodeType !== 1) return;

                    if (stage === 0) {
                        counter++;
                        if (counter >= threshold) {
                            insertLikeLog(box, node, PAIR_YOU[0]);
                            insertLikeLog(box, box.lastElementChild, PAIR_YOU[1]);
                            stage = 1;
                            counter = 0;
                            threshold = 1 + (Math.random() < 0.5 ? 1 : 0); // 1–2 строки между парами
                        }
                    } else if (stage === 1) {
                        counter++;
                        if (counter >= threshold) {
                            insertLikeLog(box, node, PAIR_CMD[0]);
                            insertLikeLog(box, box.lastElementChild, PAIR_CMD[1]);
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
        // logBox появляется после входа в ОС — ждём его
        const logPoll = setInterval(() => {
            if (startLogWatch()) clearInterval(logPoll);
        }, 500);
    }
})();
