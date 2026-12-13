// js/sync.js
(function() {
    if (window.SYNC_INITIALIZED) return;
    window.SYNC_INITIALIZED = true;

    window.globalPhraseIndex = 0;

    setInterval(() => {
        if (typeof PHRASES === 'undefined') return;
        
        const now = Date.now();
        const timeSec = Math.floor(now / 1000);
        const timePassed = timeSec % CYCLE_TIME;
        const phraseIndex = Math.floor((timeSec / CYCLE_TIME) % PHRASES.length);
        
        window.globalPhraseIndex = phraseIndex;

        // АВТОСОХРАНЕНИЕ ЦЕЛЫХ ФРАЗ
        if (localStorage.getItem('s9_flag_quest_archive_calibrated') === 'true') {
            if (window.lastSavedPhrase !== phraseIndex && timePassed >= TOTAL_DECRYPT_TIME) {
                window.lastSavedPhrase = phraseIndex; 
                
                let phrases = [];
                const data = localStorage.getItem('s9_data_phrases_data');
                if (data) {
                    phrases = JSON.parse(data).map(p => ({
                        timestamp: p.timestamp,
                        text: s9IsPlain(p.text) ? p.text : s9Dec(p.text),
                        words: p.words.map(w => s9IsPlain(w) ? w : s9Dec(w))
                    }));
                }
                
                const currentPhraseText = PHRASES[phraseIndex];
                const exists = phrases.some(p => p.text === currentPhraseText);

                if (!exists) {
                    const words = currentPhraseText.split(' '); 
                    phrases.push({ 
                        text: currentPhraseText,
                        words: words, 
                        timestamp: Date.now() 
                    });

                    if (phrases.length > 10) {
                        const isArchiveFixed = localStorage.getItem('s9_flag_quest_archive_fixed') === 'true';
                        
                        if (!isArchiveFixed) {
                            const manualPhrases = phrases.slice(0, 2);
                            const newestPhrases = phrases.slice(-8);
                            phrases = [...manualPhrases, ...newestPhrases];
                        } else {
                            phrases = phrases.slice(phrases.length - 10);
                        }
                    }

                    const encrypted = phrases.map(p => ({
                        timestamp: p.timestamp,
                        text: s9Enc(p.text),
                        words: p.words.map(w => s9Enc(w))
                    }));
                    localStorage.setItem('s9_data_phrases_data', JSON.stringify(encrypted));
                }
            }
        }

        // Глобальный автовозврат анкера (если игрок ушёл с chronometer.html)
        const page = window.location.pathname.split('/').pop() || 'index.html';
        if (page !== 'chronometer.html') {
            const offset = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10);
            const retAt = parseInt(localStorage.getItem('s9_data_chrono_return_at') || '0', 10);
            if (offset !== 0 && retAt && Date.now() >= retAt) {
                localStorage.setItem('s9_data_chrono_offset', '0');
                localStorage.removeItem('s9_data_chrono_return_at');
                if (window.S9_MAP && typeof window.S9_MAP.setFace === 'function') {
                    window.S9_MAP.setFace(localStorage.getItem('s9_data_current_face') || '03');
                }
                if (typeof window.updateQuestion === 'function') {
                    window.updateQuestion();
                }
            }
        }
    }, 1000); 

	// ТАЙМЕР ОХЛАЖДЕНИЯ ЯДРА ПЕРЕНЕСЕН В journal.js
})();
