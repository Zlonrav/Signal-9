// js/core.js
function update() {
    if (typeof PHRASES === 'undefined') return;
    const now = Date.now();
    const isHuman = localStorage.getItem('s9_flag_quest_lang_human') === 'true'; // ПРОВЕРКА ЯЗЫКА

    const timeSec = Math.floor(now / 1000);
    const timeLeft = CYCLE_TIME - (timeSec % CYCLE_TIME);
    const timePassed = timeSec % CYCLE_TIME;
    const phraseIndex = Math.floor((timeSec / CYCLE_TIME) % PHRASES.length);

    const phraseContainer = document.getElementById('currentPhrase');

    // --- ПОДМЕНА ТАЙМЕРА ---
    if (document.getElementById('timer')) {
        if (isHuman) {
            document.getElementById('timer').innerText = `ПРИЁМ СИГНАЛА: ${timeLeft} сек`;
        } else {
            document.getElementById('timer').innerText = `signal_timer: ${timeLeft}s`;
        }
    }
    // -----------------------

        updateMetaData(now, false, timePassed, phraseIndex);

    if (isSignalLoss) return;

    if (!phraseContainer.dataset.index || phraseContainer.dataset.index === "ERROR_MODE") renderPhrase(phraseContainer, phraseIndex);

    if (timeLeft <= 1 || timePassed === 0) {
        phraseContainer.classList.add('wave-transition');
        document.body.classList.add('signal-glitch');
        if (phraseContainer.dataset.index != phraseIndex) renderPhrase(phraseContainer, phraseIndex);
    } else {
        phraseContainer.classList.remove('wave-transition', 'signal-glitch');
        document.body.classList.remove('signal-glitch');
    }

    if (timeLeft <= 1.5 && timeLeft > 0) phraseContainer.classList.add('fade-out');
    else phraseContainer.classList.remove('fade-out');

    const units = document.querySelectorAll('.glyph-unit');
    const words = PHRASES[phraseIndex].split(' ');
    const timePerGlyph = TOTAL_DECRYPT_TIME / words.length;

    units.forEach((unit, idx) => {
        const word = unit.dataset.wordActual, label = unit.querySelector('.glyph-label');
        if (!label) return;

        // --- ЭФФЕКТ СБОЯ ЯЗЫКА ---
        if (!isHuman) {
            unit.style.filter = "hue-rotate(" + Math.random() * 360 + "deg) brightness(1.5)";
            unit.style.transform = `translate(${Math.random()*4-2}px, ${Math.random()*4-2}px)`;
            label.innerHTML = `<span class="char-noise" style="color:#ff3333;">ERR_DATA</span>`;
            return; 
        } else {
            unit.style.filter = "none";
            unit.style.transform = "none";
        }
        // -------------------------

        const revealStart = idx * timePerGlyph;
        let html = "";
        
        // Получаем текст для вывода (правильный или зашифрованный)
        const displayWord = getWrongLabel(word);
        
        if (timePassed < revealStart) {
            html = `<span class="char-noise">${getNoise(14)}</span>`;
            unit.classList.remove('done', 'pulse-trigger');
        } else if (timePassed >= (revealStart + timePerGlyph)) {
            html = `<span class="char-fixed">${displayWord}</span>`;
            if (!unit.classList.contains('done')) unit.classList.add('done', 'pulse-trigger');
        } else {
            const progress = (timePassed - revealStart) / timePerGlyph;
            const revealCount = Math.floor(displayWord.length * progress);
            html = `<span class="char-fixed">${displayWord.substring(0, revealCount)}</span><span class="char-noise">${getNoise(Math.max(14, displayWord.length) - revealCount)}</span>`;
            unit.classList.remove('done', 'pulse-trigger');
        }
        if (label.innerHTML !== html) label.innerHTML = html;
    });
}

setInterval(update, 30);
update();
