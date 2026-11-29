// js/chrono.js
(function () {
    if (window.s9ChronoReveal) return;
	
    // Отъезд карты и переход в хронометр (вызывается из терминала)
    window.s9ChronoDepart = function () {
        document.querySelectorAll(MAP_AREA_SELECTOR).forEach(el => el.classList.add('chrono-zoom'));
        setTimeout(() => { window.location.href = 'chronometer.html'; }, 1500);
    };


    const MAP_AREA_SELECTOR = '#mainFrame, .main-frame'; // сверить с map.js

    window.s9ChronoReveal = function () {
        if (document.getElementById('s9-chrono-beacon')) {
            if (window.printToConsole) window.printToConsole('[ХРОНОМЕТР] МАЯК УЖЕ НА ОРБИТЕ. КЛИКНИ ПО НЕМУ.');
            return;
        }

        document.querySelectorAll(MAP_AREA_SELECTOR).forEach(el => el.classList.add('chrono-zoom'));

        const node = document.createElement('div');
        node.id = 's9-chrono-beacon';
        node.title = 'ХРОНОМЕТР';
        document.body.appendChild(node);

        const hint = document.createElement('div');
        hint.id = 's9-chrono-hint';
        hint.textContent = 'ХРОНОМЕТР // PSR B1919+21';
        document.body.appendChild(hint);

        let clicked = false;
        node.addEventListener('click', () => {
            if (clicked) return;
            clicked = true;
            localStorage.setItem('s9_chrono_discovered', '1');
            window.location.href = 'chronometer.html';
        });

        if (window.printToConsole) {
            const unlocked = localStorage.getItem('s9_chrono_bttf') === '1';
            window.printToConsole('[ХРОНОМЕТР] ПЕРЕХОД НА ВНЕШНЮЮ ОРБИТУ...');
            window.printToConsole(unlocked
                ? '[ХРОНОМЕТР] МАШИНА ВРЕМЕНИ ДОСТУПНА. СДВИГ АГЕНТА: 0 БЕЛЛ.'
                : '[ХРОНОМЕТР] ОТСЧЁТ ВЕДЁТ PSR B1919+21.');
        }
    };

    const css = document.createElement('style');
    css.textContent = `
        .main-frame, #mainFrame {
            transition: transform 1.6s cubic-bezier(.2,.7,.2,1), opacity 1.6s ease, filter 1.6s ease;
            transform-origin: 50% 50%;
        }
        .chrono-zoom { transform: scale(0.5); opacity: 0.3; filter: blur(2px) brightness(0.5); }
        #s9-chrono-beacon {
            position: fixed; left: 50%; top: 16%;
            width: 74px; height: 74px; margin-left: -37px;
            border-radius: 50%;
            border: 1px solid rgba(0,242,255,0.6);
            background: radial-gradient(circle, rgba(0,242,255,0.25), rgba(0,10,16,0.9) 70%);
            cursor: pointer; z-index: 900; opacity: 0;
            animation: s9chronoIn 1.2s ease forwards, s9chronoPulse 1.3373s ease-in-out infinite;
        }
        @keyframes s9chronoIn { to { opacity: 1; } }
        @keyframes s9chronoPulse {
            0%, 100% { box-shadow: 0 0 18px rgba(0,242,255,0.3), inset 0 0 12px rgba(0,242,255,0.2); }
            50%      { box-shadow: 0 0 42px rgba(0,242,255,0.75), inset 0 0 26px rgba(0,242,255,0.45); }
        }
        #s9-chrono-hint {
            position: fixed; left: 50%; top: calc(16% + 82px);
            transform: translateX(-50%);
            font-family: 'JetBrains Mono', monospace;
            font-size: 10px; letter-spacing: 3px; color: var(--neon, #00f2ff);
            text-shadow: 0 0 10px rgba(0,242,255,0.7);
            z-index: 900; opacity: 0;
            animation: s9chronoIn 1.4s 0.6s ease forwards;
        }
    `;
    document.head.appendChild(css);
})();
