// js/cheats.js — ИНСТРУМЕНТЫ РАЗРАБОТЧИКА И СОХРАНЕНИЯ.
//
// КАК ЗАВИСИТ ОТ stages.js:
// Все читы, которые "чинят" квесты (fix_archive, fix_os, fix_telemetry и т.д.),
// используют `ensureStagesDone('id')` из stages.js.
// Это гарантирует, что вместе с текущим квестом выставляются все флаги 
// предыдущих этапов, и игра не ломается из-за пропущенного шага.
//
// ЛОГИКА СБРОСОВ (reset_...):
// Используют `cascadeReset('id')` из stages.js, чтобы удалить флаги текущего
// квеста и всех последующих (каскадный сброс).
//
// СИСТЕМА СОХРАНЕНИЙ (save/load):
// Использует сжатие LZString и жестко заданный список флагов (FLAG_LIST).
// Если в `stages.js` добавляется новый флаг, его нужно добавить в FLAG_LIST,
// иначе он не попадет в сохранение.
(function() {
    if (window.CHEATS_INITIALIZED) return;
    window.CHEATS_INITIALIZED = true;

    // ==========================================
    // УЛЬТРА-КОМПАКТНЫЙ УПАКОВЩИК СОХРАНЕНИЙ (V3.1)
    // ==========================================
    const EPOCH_BASE_SEC = 1767225600; // 01.01.2026 00:00:00 UTC

    // Фиксированный список всех булевых флагов (новые добавлять СТРОГО в конец!)
    const FLAG_LIST = [
        's9_flag_quest_access_granted',
        's9_flag_quest_lang_human',
        's9_flag_quest_map_visited',
        's9_flag_quest_archive_calibrated',
        's9_flag_quest_archive_fixed',
        's9_flag_quest_salt_found',
        's9_flag_quest_os_login_id',
        's9_flag_quest_os_fixed',
        's9_flag_quest_os_move_unlocked',
        's9_flag_quest_edr_os_passed',
        's9_flag_quest_edr_gateway_passed',
        's9_flag_quest_core_fixed',
        's9_flag_quest_telemetry_calibrated',
        's9_flag_quest_chrono_bttf',
        's9_flag_tech_read_success_tools',
        's9_flag_tech_read_success_archive',
        's9_flag_tech_read_success_os',
        's9_flag_tech_read_success_core',
        's9_flag_tech_read_success_telemetry',
        's9_flag_temp_core_overheated',
        's9_flag_quest_relay_fixed'
    ];

    // Ключи, которые обрабатываются отдельно или намеренно не сохраняются
    const HANDLED_OR_IGNORED_KEYS = new Set([
        ...FLAG_LIST,
        's9_data_system_id',
        's9_data_archive_baseline_count',
        's9_data_edr_virus_count',
        's9_data_edr_last_visit',
        's9_data_chrono_offset',
        's9_data_chrono_return_at',
        's9_flag_temp_core_timer_start',
        's9_data_phrases_data',
        's9_data_telemetry_ref',
        's9_data_edr_stats',
        's9_flag_temp_relay_broken',
        's9_flag_temp_relay_node_rx',
        's9_flag_temp_relay_node_amp1',
        's9_flag_temp_relay_node_rly',
        's9_flag_temp_relay_node_amp2',
        's9_flag_temp_relay_node_tx',
        // Намеренно не сохраняем:
        's9_data_os_qubits_data',
        's9_data_current_face',
        's9_data_current_top'
    ]);

    const packTs = ms => {
        if (ms === null || ms === undefined || ms === '') return 0;
        const n = parseInt(ms, 10);
        if (isNaN(n)) return 0;
        return (Math.round(n / 1000) - EPOCH_BASE_SEC).toString(36);
    };

    const unpackTs = val => {
        if (val === 0 || val === '0' || val === null || val === undefined || val === '') return null;
        const sec = parseInt(String(val), 36);
        if (isNaN(sec)) return null;
        return String((sec + EPOCH_BASE_SEC) * 1000);
    };
	
	
    function ensurePrevStagesDone(stageId) {
        const stages = window.S9_STAGES || [];
        const idx = stages.findIndex(s => s.id === stageId);
        if (idx > 0) {
            ensureStagesDone(stages[idx - 1].id);
        }
        // Открываем грани текущего этапа (unlockFaces)
        if (idx !== -1 && stages[idx].unlockFaces) {
            stages[idx].unlockFaces.forEach(faceId => {
                localStorage.setItem('s9_flag_face_unlocked_' + faceId, 'true');
            });
        }
    }

    // Чанковая упаковка флагов (блоки по 30 бит -> защита от лимита 53 бит)
    function packFlagsMask() {
        const chunks = [];
        for (let offset = 0; offset < FLAG_LIST.length; offset += 30) {
            let chunk = 0;
            const limit = Math.min(30, FLAG_LIST.length - offset);
            for (let bit = 0; bit < limit; bit++) {
                if (localStorage.getItem(FLAG_LIST[offset + bit]) === 'true') {
                    chunk |= (1 << bit);
                }
            }
            chunks.push(chunk.toString(36));
        }
        return chunks.join('.');
    }

    function unpackFlagsMask(maskStr, setFn) {
        const chunks = String(maskStr).split('.');
        chunks.forEach((chunkStr, chunkIdx) => {
            const chunk = parseInt(chunkStr, 36) || 0;
            const offset = chunkIdx * 30;
            const limit = Math.min(30, FLAG_LIST.length - offset);
            for (let bit = 0; bit < limit; bit++) {
                if ((chunk & (1 << bit)) !== 0) {
                    setFn(FLAG_LIST[offset + bit], 'true');
                }
            }
        });
    }

    function createCompactSave(printFn) {
        const flagsMask = packFlagsMask();
        const glyphs = [];
        const faces = [];
        const extra = {};
        const unknownKeys = [];
        const skippedTempKeys = [];

        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k.startsWith('s9_')) continue;

            const v = localStorage.getItem(k);

            if (k.startsWith('s9_flag_quest_glyph_')) {
                if (v === 'true') glyphs.push(k.slice(20));
                continue;
            }
            if (k.startsWith('s9_flag_face_unlocked_')) {
                if (v === 'true') faces.push(k.slice(22));
                continue;
            }
            if (HANDLED_OR_IGNORED_KEYS.has(k)) continue;

            if (k.startsWith('s9_flag_temp_')) {
                skippedTempKeys.push(k);
                continue;
            }

            extra[k] = v === 'true' ? 1 : (v === 'false' ? 0 : v);
            unknownKeys.push(k);
        }

        if (typeof printFn === 'function') {
            unknownKeys.forEach(uk => {
                printFn(`<span class="warn">[DEV] КЛЮЧ "${uk}" НЕ В БАЗЕ АЛИАСОВ (СОХРАНЁН КАК ЕСТЬ).</span>`);
            });
            skippedTempKeys.forEach(tk => {
                printFn(`<span class="warn">[DEV] TEMP-ФЛАГ "${tk}" ПРОПУЩЕН (НЕ В БАЗЕ).</span>`);
            });
        }

        let phrases = null;
        const rawPhrases = localStorage.getItem('s9_data_phrases_data');
        if (rawPhrases) {
            try {
                phrases = JSON.parse(rawPhrases).map(p => {
                    const plain = (typeof s9IsPlain === 'function' && !s9IsPlain(p.text)) ? s9Dec(p.text) : p.text;
                    const idx = (typeof PHRASES !== 'undefined') ? PHRASES.indexOf(plain) : -1;
                    return [idx !== -1 ? idx : plain, packTs(p.timestamp)];
                });
            } catch (e) {}
        }

        let telem = null;
        const rawTelem = localStorage.getItem('s9_data_telemetry_ref');
        if (rawTelem) {
            try {
                let t = null;
                if (typeof s9GetTelemetryRef === 'function') {
                    t = s9GetTelemetryRef();
                } else {
                    const dec = rawTelem.charAt(0) === '{' ? rawTelem : (typeof s9Dec === 'function' ? s9Dec(rawTelem) : rawTelem);
                    t = JSON.parse(dec);
                }
                if (t && typeof t.freq === 'number') {
                    telem = [t.freq, t.phase, t.amp, t.offset];
                }
            } catch (e) {}
        }

        let edrStats = null;
        const rawEdr = localStorage.getItem('s9_data_edr_stats');
        if (rawEdr) {
            try {
                const s = JSON.parse(rawEdr);
                edrStats = [s.scanned || 0, s.threats || 0, s.cleared || 0, packTs(s.last_seen)];
            } catch (e) {}
        }

        const payload = [
            3,
            flagsMask,
            localStorage.getItem('s9_data_system_id') || '',
            parseInt(localStorage.getItem('s9_data_archive_baseline_count') || '0', 10),
            parseInt(localStorage.getItem('s9_data_edr_virus_count') || '0', 10),
            packTs(localStorage.getItem('s9_data_edr_last_visit')),
            parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10),
            packTs(localStorage.getItem('s9_data_chrono_return_at')),
            packTs(localStorage.getItem('s9_flag_temp_core_timer_start')),
            glyphs,
            faces,
            phrases,
            telem,
            edrStats,
            Object.keys(extra).length ? extra : null
        ];

        return LZString.compressToBase64(JSON.stringify(payload));
    }

    function restoreCompactSave(payload) {
        const [
            , flagsMask, sysId, baseCount, virusCount,
            edrVisitTs, chronoOff, chronoRetTs, coreTimerTs,
            glyphs, faces, phrases, telem, edrStats, extra
        ] = payload;

        let count = 0;
        const set = (k, v) => {
            if (v !== null && v !== undefined && v !== '') {
                localStorage.setItem(k, String(v));
                count++;
            }
        };

        unpackFlagsMask(flagsMask, set);

        set('s9_data_system_id', sysId);
        if (baseCount) set('s9_data_archive_baseline_count', baseCount);
        if (virusCount) set('s9_data_edr_virus_count', virusCount);
        set('s9_data_edr_last_visit', unpackTs(edrVisitTs));
        if (chronoOff) set('s9_data_chrono_offset', chronoOff);
        set('s9_data_chrono_return_at', unpackTs(chronoRetTs));
        set('s9_flag_temp_core_timer_start', unpackTs(coreTimerTs));

        if (Array.isArray(glyphs)) glyphs.forEach(w => set('s9_flag_quest_glyph_' + w, 'true'));
        if (Array.isArray(faces)) faces.forEach(f => set('s9_flag_face_unlocked_' + f, 'true'));

        if (Array.isArray(phrases)) {
            const restoredPhrases = phrases.map(([idxOrText, ts]) => {
                const plain = (typeof idxOrText === 'number' && typeof PHRASES !== 'undefined')
                    ? PHRASES[idxOrText]
                    : String(idxOrText);
                return {
                    timestamp: Number(unpackTs(ts)) || Date.now(),
                    text: typeof s9Enc === 'function' ? s9Enc(plain) : plain,
                    words: plain.split(' ').map(w => typeof s9Enc === 'function' ? s9Enc(w) : w)
                };
            });
            set('s9_data_phrases_data', JSON.stringify(restoredPhrases));
        }

        if (Array.isArray(telem) && telem.length === 4) {
            const obj = JSON.stringify({ freq: telem[0], phase: telem[1], amp: telem[2], offset: telem[3] });
            set('s9_data_telemetry_ref', typeof s9Enc === 'function' ? s9Enc(obj) : obj);
        } else if (localStorage.getItem('s9_flag_quest_telemetry_calibrated') === 'true') {
            const defaultRef = JSON.stringify({ freq: 30, phase: 0, amp: 80, offset: 0 });
            set('s9_data_telemetry_ref', typeof s9Enc === 'function' ? s9Enc(defaultRef) : defaultRef);
        }

        if (Array.isArray(edrStats)) {
            set('s9_data_edr_stats', JSON.stringify({
                scanned: edrStats[0],
                threats: edrStats[1],
                cleared: edrStats[2],
                last_seen: Number(unpackTs(edrStats[3])) || Date.now()
            }));
        }

        if (extra && typeof extra === 'object') {
            for (const [k, v] of Object.entries(extra)) {
                if (!k.startsWith('s9_')) continue;
                const val = v === 1 ? 'true' : (v === 0 ? 'false' : v);
                set(k, val);
            }
        }

        if (localStorage.getItem('s9_flag_quest_os_fixed') === 'true') {
            healQubitsIfExist();
            count++;
        }

        return count;
    }

    function healQubitsIfExist() {
        let currentQubits = JSON.parse(localStorage.getItem('s9_data_os_qubits_data') || 'null');
        
        if (currentQubits) {
            for (let l = 1; l <= 5; l++) {
                for (let r = 1; r <= 5; r++) {
                    for (let c = 1; c <= 5; c++) {
                        if (currentQubits[l]?.[r]?.[c] && currentQubits[l][r][c].state !== 'locked') {
                            currentQubits[l][r][c].state = 'active';
                        }
                    }
                }
            }
            localStorage.setItem('s9_data_os_qubits_data', JSON.stringify(currentQubits));
        } else {
            const cleanQubits = {};
            for (let l = 1; l <= 5; l++) {
                cleanQubits[l] = {};
                for (let r = 1; r <= 5; r++) {
                    cleanQubits[l][r] = {};
                    for (let c = 1; c <= 5; c++) {
                        cleanQubits[l][r][c] = { state: 'active' };
                    }
                }
            }
            
            const pool = [];
            for (let l = 1; l <= 5; l++) for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) pool.push({l, r, c});
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [pool[i], pool[j]] = [pool[j], pool[i]];
            }
            for (let i = 0; i < 25; i++) {
                const p = pool.pop();
                cleanQubits[p.l][p.r][p.c].state = 'locked';
            }
            
            localStorage.setItem('s9_data_os_qubits_data', JSON.stringify(cleanQubits));
        }
    }

    window.healQubitsIfExist = healQubitsIfExist;

    window.copyLastSave = function() {
        if (!window._lastSaveCode) return;
        navigator.clipboard.writeText(window._lastSaveCode).then(() => {
            const btn = document.getElementById('copy-save-btn');
            if (btn) {
                btn.innerText = '✅ СКОПИРОВАНО';
                btn.style.color = '#00ff44';
                btn.style.borderColor = '#00ff44';
                setTimeout(() => {
                    btn.innerText = '📋 КОПИРОВАТЬ';
                    btn.style.color = '#00f2ff';
                    btn.style.borderColor = '#00f2ff';
                }, 2000);
            }
        });
    };

    window.CheatManager = {
        state: 'IDLE',

        handleCommand: function(cmd, print) {
            if (cmd.toLowerCase() === 'save') {
                const base64Str = createCompactSave(print);
                const now = new Date();
                const dateStr = now.toLocaleDateString('ru-RU') + ' ' + now.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
                
                window._lastSaveCode = `LOAD <!-- ${dateStr} -->\n${base64Str}\n<!-- /${dateStr} -->`;
                const displayCode = `LOAD &lt;!-- ${dateStr} --&gt;<br>${base64Str}<br>&lt;!-- /${dateStr} --&gt;`;

                print('<span class="ok">[СИСТЕМА] ПРОГРЕСС СОХРАНЕН.</span>');
                print(`
                    <div style="margin-top: 10px; background: rgba(0,0,0,0.3); border: 1px solid #333; border-radius: 4px; padding: 10px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                            <span style="color: #888; font-size: 11px;">КОД ДЛЯ СОХРАНЕНИЯ:</span>
                            <button id="copy-save-btn" onclick="window.copyLastSave()" style="background: transparent; border: 1px solid #00f2ff; color: #00f2ff; padding: 4px 10px; cursor: pointer; border-radius: 3px; font-family: inherit; font-size: 10px; transition: 0.3s;">📋 КОПИРОВАТЬ</button>
                        </div>
                        <div class="console-save-scroll" style="user-select: text; word-break: break-all; color: #00f2ff; background: #000; padding: 8px; border: 1px solid rgba(0, 242, 255, 0.2); font-size: 11px; max-height: 100px; overflow-y: auto;">
                            ${displayCode}
                        </div>
                    </div>
                `);
                return true;
            }

            if (cmd.toLowerCase().startsWith('load ')) {
                let rawInput = cmd.substring(5).trim(); 
                rawInput = rawInput.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, '');

                try {
                    let jsonStr = LZString.decompressFromBase64(rawInput);
                    if (!jsonStr) {
                        jsonStr = decodeURIComponent(escape(atob(rawInput)));
                    }
                    const parsed = JSON.parse(jsonStr);
                    
                    if (typeof parsed === 'object' && parsed !== null) {
                        const keysToRemove = [];
                        for (let i = 0; i < localStorage.length; i++) {
                            const key = localStorage.key(i);
                            if (key.startsWith('s9_')) keysToRemove.push(key);
                        }
                        keysToRemove.forEach(k => localStorage.removeItem(k));

                        let count = 0;
                        if (Array.isArray(parsed) && parsed[0] === 3) {
                            count = restoreCompactSave(parsed);
                        } else {
                            for (const [key, value] of Object.entries(parsed)) {
                                if (key.startsWith('s9_')) {
                                    localStorage.setItem(key, value);
                                    count++;
                                }
                            }
                        }
                        
                        print(`<span class="ok">[СИСТЕМА] ЗАГРУЖЕНО ${count} ПЕРЕМЕННЫХ. ПЕРЕЗАГРУЗКА...</span>`);
                        setTimeout(() => location.reload(), 2000);
                        return true;
                    } else {
                        print('<span class="err">[ОШИБКА] НЕВЕРНЫЙ ФОРМАТ ДАННЫХ.</span>');
                    }
                } catch (e) {
                    print('<span class="err">[ОШИБКА] НЕВЕРНЫЙ КОД СОХРАНЕНИЯ. ПРОВЕРЬТЕ, ЧТО СТРОКА СКОПИРОВАНА ПОЛНОСТЬЮ.</span>');
                    console.error(e);
                }
                return true;
            }

            if (this.state === 'CONFIRM_CLEAR') {
                if (cmd.toLowerCase() === 'y' || cmd.toLowerCase() === 'yes') {
                    localStorage.clear();
                    print('<span class="ok">[ЧИТ] ПАМЯТЬ УСПЕШНО ОЧИЩЕНА. ПЕРЕЗАГРУЗКА...</span>');
                    setTimeout(() => location.reload(), 1500);
                    this.state = 'IDLE';
                    return true;
                } else if (cmd.toLowerCase() === 'n' || cmd.toLowerCase() === 'no') {
                    print('<span class="err">[ЧИТ] ОПЕРАЦИЯ ОТМЕНЕНА.</span>');
                    this.state = 'IDLE';
                    return true;
                } else {
                    print('<span class="warn">ВВЕДИТЕ Y ИЛИ N.</span>');
                    return true;
                }
            }

            // --- ЧИТ ДЛЯ ЯЗЫКА ---
            if (cmd.toLowerCase() === 'fix_lang') {
                localStorage.setItem('s9_flag_quest_lang_human', 'true');
                print('<span class="ok">[ЧИТ] ЯЗЫКОВОЙ МОДУЛЬ ПРИНУДИТЕЛЬНО ЗАГРУЖЕН. ПЕРЕЗАГРУЗКА...</span>');
                setTimeout(() => location.reload(), 1000);
                return true;
            }

            // --- ЧИТ ДЛЯ АРХИВА (ЧАСТИЧНАЯ ПОЧИНКА) ---
            if (cmd.toLowerCase() === 'fix_archive') {
                ensurePrevStagesDone('archive');
                localStorage.removeItem('s9_flag_quest_archive_calibrated');
                localStorage.removeItem('s9_flag_quest_archive_fixed');
                localStorage.removeItem('s9_flag_tech_read_success_archive');
                localStorage.removeItem('s9_flag_tech_read_success_tools');
                localStorage.setItem('s9_flag_temp_archive_training', 'true');
                
                const learnedWords = ["ХАБ", "ГЛИФ", "ПУЛЬТ", "СЕРВЕР"];
                learnedWords.forEach(w => localStorage.setItem('s9_flag_quest_glyph_' + w, 'true'));
                localStorage.removeItem('s9_flag_quest_glyph_КОНСОЛЬ');
                
                print('<span class="ok">[ЧИТ] 4 ЭТАЛОННЫХ ТРАССИТА ИЗУЧЕНЫ. ОСТАЛОСЬ ВВЕСТИ И НАРИСОВАТЬ "КОНСОЛЬ".</span>');
                setTimeout(() => { window.location.href = 'tools.html'; }, 1500);
                return true; 
            }

            // --- ЧИТ ДЛЯ СБРОСА АРХИВА ---
            if (cmd.toLowerCase() === 'reset_archive') {
                cascadeReset('archive');
                print('<span class="ok">[ЧИТ] АРХИВ И ВСЕ ПОСЛЕДУЮЩИЕ ЭТАПЫ СБРОШЕНЫ.</span>');
                setTimeout(() => { location.reload(); }, 1500);
                return true;
            }

            // --- ЧИТ: ТОЛЬКО КАЛИБРОВКА АРХИВА ---
            if (cmd.toLowerCase() === 'calibrate_archive') {
                ensurePrevStagesDone('archive');
                localStorage.removeItem('s9_data_phrases_data');
                localStorage.removeItem('s9_flag_quest_archive_fixed');
                localStorage.removeItem('s9_flag_temp_archive_training');
                localStorage.removeItem('s9_flag_tech_read_success_archive');
                localStorage.removeItem('s9_flag_tech_read_success_tools');
                localStorage.setItem('s9_flag_tech_read_success_tools', 'true');
                const words = ["ХАБ", "ГЛИФ", "ПУЛЬТ", "СЕРВЕР", "КОНСОЛЬ"];
                const now = Date.now();
                const phrasesData = [{
                    text: s9Enc(words.join(' ')),
                    words: words.map(w => s9Enc(w)),
                    timestamp: now
                }];
                localStorage.setItem('s9_data_phrases_data', JSON.stringify(phrasesData));
                localStorage.setItem('s9_flag_quest_archive_calibrated', 'true');
                localStorage.setItem('s9_data_archive_baseline_count', '1');
                print('<span class="ok">[ЧИТ] ОБУЧЕНИЕ ПРОЙДЕНО. В ПАМЯТИ 1 БАЗОВАЯ ФРАЗА.</span>');
                setTimeout(() => { window.location.href = 'archive.html'; }, 1500);
                return true; 
            }

            // --- ЧИТ ДЛЯ СБРОСА ОС ---
            if (cmd.toLowerCase() === 'reset_os') {
                cascadeReset('os');
                print('<span class="ok">[ЧИТ] ОС И ВСЕ ПОСЛЕДУЮЩИЕ ЭТАПЫ СБРОШЕНЫ.</span>');
                setTimeout(() => { location.reload(); }, 1500);
                return true;
            }
            
            // --- ЧИТ: СБРОС ДО ЖЕЛТОГО ЯДРА (ПЕРИОД ОХЛАЖДЕНИЯ) ---
            if (cmd.toLowerCase() === 'reset_core') {
                cascadeReset('core');
                print('<span class="ok">[ЧИТ] СТАТУС ЯДРА СБРОШЕН ДО WARNING (ЖЕЛТЫЙ). ПЕРЕХОД НА КАРТУ...</span>');
                setTimeout(() => { window.location.href = 'index.html'; }, 1500);
                return true;
            }

            // Сделайте функцию глобальной сразу после её объявления в cheats.js:
            // window.healQubitsIfExist = healQubitsIfExist;

            // --- ЧИТ: ПОЧИНКА ЭНЕРГОЯДРА ---
            if (cmd.toLowerCase() === 'fix_core') {
                ensureStagesDone('core');
                print('<span class="ok">[ЧИТ] ЭНЕРГОЯДРО СТАБИЛИЗИРОВАНО. ВЫРАБОТКА 100%. ПЕРЕХОД НА КАРТУ...</span>');
                setTimeout(() => { window.location.href = 'index.html'; }, 1500);
                return true;
            }

            // --- ЧИТ ДЛЯ СБРОСА ТЕЛЕМЕТРИИ ---
            if (cmd.toLowerCase() === 'reset_telemetry') {
                cascadeReset('telemetry');
                if (typeof window.cheatResetTelemetry === 'function') {
                    window.cheatResetTelemetry();
                }
                print('<span class="ok">[ЧИТ] ТЕЛЕМЕТРИЯ И ВСЕ ПОСЛЕДУЮЩИЕ ЭТАПЫ СБРОШЕНЫ. ГЕНЕРАЦИЯ НОВЫХ ВОЛН...</span>');
                setTimeout(() => { location.reload(); }, 1500);
                return true;
            }

            if (cmd.toLowerCase().startsWith('fix_telemetry')) {
                const arg = cmd.split(' ')[1];

                if (arg === '-1') {
                    if (typeof window.cheatFixTelemetryExcept === 'function') {
                        ensurePrevStagesDone('telemetry');
                        window.cheatFixTelemetryExcept();
                        print('<span class="ok">[ЧИТ] ВОЛНЫ СИНХРОНИЗИРОВАНЫ, КРОМЕ RED FREQ.</span>');
                    } else {
                        print('<span class="err">[ЧИТ] МОДУЛЬ ТЕЛЕМЕТРИИ НЕ АКТИВЕН. ПЕРЕЙДИТЕ НА СТРАНИЦУ ТЕЛЕМЕТРИИ.</span>');
                    }
                    return true;
                }

                if (!arg) {
                    if (typeof window.cheatFixTelemetry === 'function') {
                        ensureStagesDone('telemetry');
                        window.cheatFixTelemetry();
                        if (window.getTelemetryReference) {
                            localStorage.setItem('s9_data_telemetry_ref', s9Enc(JSON.stringify(window.getTelemetryReference())));
                        }
                        print('<span class="ok">[ЧИТ] ВОЛНЫ СИНХРОНИЗИРОВАНЫ С ЭТАЛОНОМ. ПЕРЕЗАГРУЗКА...</span>');
                        setTimeout(() => { location.reload(); }, 1500);
                    } else {
                        ensurePrevStagesDone('telemetry');
                        localStorage.setItem('s9_flag_temp_telemetry_autofix', 'true');
                        print('<span class="ok">[ЧИТ] АВТОПОЧИНКА ЗАПУЩЕНА. ПЕРЕХОД НА ТЕЛЕМЕТРИЮ...</span>');
                        setTimeout(() => { window.location.href = 'telemetry.html'; }, 1500);
                    }
                    return true;
                }

                print('<span class="err">[ЧИТ] НЕВЕРНЫЙ АРГУМЕНТ. ИСПОЛЬЗУЙТЕ: fix_telemetry ИЛИ fix_telemetry -1</span>');
                return true;
            }

            // --- ЧИТ ДЛЯ СОЛИ И РЕТРАНСЛЯТОРА ---
            if (cmd.toLowerCase() === 'fix_salt') {
                ensureStagesDone('salt');
                print('<span class="ok">[ЧИТ] КЛЮЧ ВЕРИФИКАЦИИ (191921) ПРИМЕНЁН. АРХИВ И РЕТРАНСЛЯТОР РАЗБЛОКИРОВАНЫ.</span>');
                setTimeout(() => { window.location.href = 'archive.html'; }, 1500);
                return true;
            }

            if (cmd.toLowerCase() === 'reset_salt') {
                cascadeReset('salt');
                print('<span class="ok">[ЧИТ] ЭТАП ВЕРИФИКАЦИИ И РЕТРАНСЛЯТОР СБРОШЕНЫ.</span>');
                setTimeout(() => { location.reload(); }, 1500);
                return true;
            }

            // --- ЧИТ: ПОЧИНКА РЕТРАНСЛЯТОРА ---
            if (cmd.toLowerCase() === 'fix_relay') {
                ensureStagesDone('relay');
                localStorage.setItem('s9_flag_quest_relay_fixed', 'true');
                localStorage.removeItem('s9_flag_temp_relay_broken');
                ['rx', 'amp1', 'rly', 'amp2', 'tx'].forEach(id => {
                    localStorage.removeItem('s9_flag_temp_relay_node_' + id);
                });
                print('<span class="ok">[ЧИТ] РЕТРАНСЛЯТОР ПОЧИНЕН. ТРАКТ S8 → S10 ВОССТАНОВЛЕН.</span>');
                setTimeout(() => { window.location.href = 'relay.html'; }, 1500);
                return true;
            }

            // --- ЧИТ: СБРОС РЕТРАНСЛЯТОРА ---
            if (cmd.toLowerCase() === 'reset_relay') {
                cascadeReset('relay');
                localStorage.removeItem('s9_flag_temp_relay_broken');
                ['rx', 'amp1', 'rly', 'amp2', 'tx'].forEach(id => {
                    localStorage.removeItem('s9_flag_temp_relay_node_' + id);
                });
                print('<span class="ok">[ЧИТ] РЕТРАНСЛЯТОР СБРОШЕН.</span>');
                setTimeout(() => { location.reload(); }, 1500);
                return true;
            }

            // --- ЧИТ ДЛЯ ОС (С УЧЕТОМ EDR) ---
            if (cmd.toLowerCase() === 'fix_os') {
                const edrPassed = localStorage.getItem('s9_flag_quest_edr_os_passed') === 'true';
                ensurePrevStagesDone('os');
                
                if (edrPassed) {
                    ensureStagesDone('os');
                    print('<span class="ok">[ЧИТ] КУБИТЫ ПЕРЕКАЛИБРОВАНЫ. ОС ПОЧИНЕНА.</span>');
                    setTimeout(() => { window.location.href = 'os.html'; }, 1500);
                } else {
                    localStorage.setItem('s9_flag_temp_edr_os_trigger', 'true');
                    print('<span class="err">[ЧИТ] ВЫЗВАН СБОЙ. ПЕРЕХОД В EDR ДЛЯ ПРОВЕРКИ ЛОГИКИ.</span>');
                    setTimeout(() => { window.location.href = 'edr.html'; }, 1500);
                }
                return true; 
            }

            // --- НОВЫЙ ЧИТ ДЛЯ EDR (ЭМУЛЯЦИЯ ПРОХОЖДЕНИЯ) ---
            if (cmd.toLowerCase() === 'fix_edr') {
                ensureStagesDone('edr');
                print('<span class="ok">[ЧИТ] EDR ПРОЙДЕН. ОС ПОЧИНЕНА.</span>');
                setTimeout(() => { window.location.href = 'os.html'; }, 1500);
                return true;
            }


            // --- ЧИТ: ПРОМОТКА ВРЕМЕНИ EDR (ТЕСТ ВИРУСОВ) ---
            if (cmd.toLowerCase().startsWith('skip_edr_time')) {
                const mins = parseInt(cmd.split(' ')[1], 10);
                if (!isNaN(mins)) {
                    const lastVisit = parseInt(localStorage.getItem('s9_data_edr_last_visit') || Date.now().toString(), 10);
                    const newVisit = lastVisit - (mins * 60 * 1000);
                    localStorage.setItem('s9_data_edr_last_visit', newVisit.toString());
                    
                    print(`<span class="ok">[ЧИТ] ВРЕМЯ EDR СДВИНУТО НАЗАД НА ${mins} МИНУТ. ВИРУСЫ ОБНОВЯТСЯ ПРИ ПЕРЕХОДЕ В EDR.</span>`);
                    setTimeout(() => { window.location.href = 'edr.html'; }, 1000);
                } else {
                    print('<span class="err">[ЧИТ] УКАЖИТЕ КОЛИЧЕСТВО МИНУТ. ПРИМЕР: <cmd>skip_edr_time 4320</cmd> (3 СУТОК).</span>');
                }
                return true;
            }

            // --- ЧИТ: РАЗБЛОКИРОВКА ГРАНЕЙ КУБА ---
            if (cmd.toLowerCase().startsWith('unlock_face ')) {
                const args = cmd.split(' ');
                let faceNum = args[1];
                
                if (faceNum === 'all') {
                    for (let i = 1; i <= 6; i++) {
                        const faceId = String(i).padStart(2, '0');
                        localStorage.setItem('s9_flag_face_unlocked_' + faceId, 'true');
                    }
                    print('<span class="ok">[ЧИТ] ВСЕ ГРАНИ (01-06) РАЗБЛОКИРОВАНЫ.</span>');
                } else if (faceNum && !isNaN(faceNum)) {
                    faceNum = String(parseInt(faceNum, 10)).padStart(2, '0');
                    if (['01', '02', '03', '04', '05', '06'].includes(faceNum)) {
                        localStorage.setItem('s9_flag_face_unlocked_' + faceNum, 'true');
                        print(`<span class="ok">[ЧИТ] ГРАНЬ ${faceNum} РАЗБЛОКИРОВАНА.</span>`);
                    } else {
                        print('<span class="err">[ЧИТ] ГРАНИ С ТАКИМ ID НЕ СУЩЕСТВУЕТ (01-06).</span>');
                    }
                } else {
                    print('<span class="err">[ЧИТ] УКАЖИТЕ ID ГРАНИ (1-6) ИЛИ ALL. ПРИМЕР: unlock_face 1</span>');
                }
                
                if (typeof window.S9_MAP !== 'undefined' && typeof window.S9_MAP.unlockFace === 'function') {
                    if (faceNum !== 'all' && faceNum) {
                        window.S9_MAP.unlockFace(faceNum.padStart(2, '0'));
                    } else if (faceNum === 'all') {
                        window.S9_MAP.setFace(localStorage.getItem('s9_data_current_face') || '03');
                    }
                }
                return true;
            }

            // --- ЧИТ: БЛОКИРОВКА ГРАНЕЙ КУБА ---
            if (cmd.toLowerCase().startsWith('lock_face ')) {
                const args = cmd.split(' ');
                let faceNum = args[1];

                if (faceNum === 'all') {
                    for (let i = 1; i <= 6; i++) {
                        const faceId = String(i).padStart(2, '0');
                        if (faceId === '03') continue;
                        localStorage.removeItem('s9_flag_face_unlocked_' + faceId);
                    }
                    print('<span class="ok">[ЧИТ] ВСЕ ГРАНИ (01-06, КРОМЕ СТАРТОВОЙ 03) ЗАБЛОКИРОВАНЫ.</span>');
                } else if (faceNum && !isNaN(faceNum)) {
                    faceNum = String(parseInt(faceNum, 10)).padStart(2, '0');
                    if (faceNum === '03') {
                        print('<span class="err">[ЧИТ] СТАРТОВАЯ ГРАНЬ 03 НЕ БЛОКИРУЕТСЯ.</span>');
                    } else if (['01', '02', '04', '05', '06'].includes(faceNum)) {
                        localStorage.removeItem('s9_flag_face_unlocked_' + faceNum);
                        print(`<span class="ok">[ЧИТ] ГРАНЬ ${faceNum} ЗАБЛОКИРОВАНА.</span>`);
                    } else {
                        print('<span class="err">[ЧИТ] ГРАНИ С ТАКИМ ID НЕ СУЩЕСТВУЕТ (01-06).</span>');
                    }
                } else {
                    print('<span class="err">[ЧИТ] УКАЖИТЕ ID ГРАНИ (1-6) ИЛИ ALL. ПРИМЕР: lock_face 1</span>');
                }

                if (typeof window.S9_MAP !== 'undefined' && typeof window.S9_MAP.setFace === 'function') {
                    window.S9_MAP.setFace(localStorage.getItem('s9_data_current_face') || '03');
                }
                return true;
            }

            // --- ЧИТ: СБРОС КУБА ДО ДЕФОЛТА ---
            if (cmd.toLowerCase() === 'reset_cube') {
                localStorage.removeItem('s9_data_current_face');
                localStorage.removeItem('s9_data_current_top');
                print('<span class="ok">[ЧИТ] ПОЛОЖЕНИЕ КУБА СБРОШЕНО НА ГРАНЬ 03 (LGM-1).</span>');
                setTimeout(() => { location.reload(); }, 1000);
                return true;
            }

            // Очистка памяти
            if (cmd.toLowerCase() === 'clear_memory') {
                print('<span class="warn">ВНИМАНИЕ: ВЕСЬ ПРОГРЕСС ИГРЫ БУДЕТ УДАЛЕН. ПОДТВЕРДИТЕ (Y/N)</span>');
                this.state = 'CONFIRM_CLEAR';
                return true; 
            }

            return false; 
        }
    };
})();