// js/relay.js
(function() {
    const BELL_MS = 1337.3;

    function isEchoWindowActive() {
        const offsetMs = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10);
        const bells = isNaN(offsetMs) ? 0 : Math.round(offsetMs / BELL_MS);
        return bells === -33;
    }

    const isUnlocked = window.isStageUnlocked && window.isStageUnlocked('salt');
    const isSaltFound = localStorage.getItem('s9_flag_quest_salt_found') === 'true';

    // Доступен только при сдвиге -33 белла ИЛИ в настоящем после находки соли
    if (!isUnlocked || (!isSaltFound && !isEchoWindowActive())) {
        window.location.replace('404.html');
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const panel = document.getElementById('relayPanel');
        if (!panel) return;

        function renderRelay() {
            const saltDone = localStorage.getItem('s9_flag_quest_salt_found') === 'true';
            if (saltDone) {
                panel.innerHTML = `
                    <div class="relay-tag">КАНАЛ ДАЛЬНЕЙ СВЯЗИ // АКТИВЕН</div>
                    <div class="relay-sub">
                        КЛЮЧ ВЕРИФИКАЦИИ ПРИМЕНЁН.<br>
                        СИНХРОНИЗАЦИЯ С ТЕКУЩИМ ЦИКЛОМ УСТАНОВЛЕНА.<br>
                        ОЖИДАНИЕ ВХОДЯЩИХ ДИРЕКТИВ...
                    </div>
                `;
                return;
            }

            if (!isEchoWindowActive()) {
                window.location.replace('404.html');
                return;
            }

            panel.innerHTML = `
                <div class="relay-tag">ПЕРЕХВАЧЕН ЭХО-ПАКЕТ [-44.1309 С]</div>
                <div class="relay-key-box">191921</div>
                <div class="relay-sub">
                    КЛЮЧ ВЕРИФИКАЦИИ АРХИВА.<br>
                    ВЕРНИТЕСЬ В НАСТОЯЩЕЕ И ВВЕДИТЕ В СЕКТОРЕ ВЕРИФИКАЦИИ.
                </div>
            `;
        }

        renderRelay();
        setInterval(renderRelay, 500);
    });
})();
