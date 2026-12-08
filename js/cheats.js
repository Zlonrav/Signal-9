// js/cheats.js
(function() {
    if (window.CHEATS_INITIALIZED) return;
    window.CHEATS_INITIALIZED = true;

    // Вспомогательная функция для "лечения" кубитов без потери позиций серых
    function healQubitsIfExist() {
        let currentQubits = JSON.parse(localStorage.getItem('s9_data_os_qubits_data') || 'null');
        
        if (currentQubits) {
            // Если сетка уже есть, просто лечим поврежденные кубиты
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
            // Если сетки нет (игрок еще не заходил в ОС), генерируем новую с перемешиванием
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
            
            // Расставляем 25 серых кубитов в случайные места (Фишер-Йетс)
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
            // --- СОХРАНЕНИЕ ПРОГРЕССА (В BASE64 С ДАТОЙ) ---
            if (cmd.toLowerCase() === 'save') {
                const saveData = {};
                for (let i = 0; i < localStorage.length; i++) {
                    const key = localStorage.key(i);
                    if (key.startsWith('s9_')) {
                        saveData[key] = localStorage.getItem(key);
                    }
                }
                const jsonStr = JSON.stringify(saveData);
                const base64Str = LZString.compressToBase64(jsonStr); 
                
                const now = new Date();
                const dateStr = now.toLocaleDateString('ru-RU') + ' ' + now.toLocaleTimeString('ru-RU', {hour: '2-digit', minute:'2-digit'});
                
                window._lastSaveCode = `<!-- ${dateStr} -->\n${base64Str}\n<!-- /${dateStr} -->`;
                const displayCode = `&lt;!-- ${dateStr} --&gt;<br>${base64Str}<br>&lt;!-- /${dateStr} --&gt;`;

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

            // --- ЗАГРУЗКА ПРОГРЕССА (ИЗ BASE64 С ОЧИСТКОЙ ОТ КОММЕНТАРИЕВ) ---
            if (cmd.toLowerCase().startsWith('load ')) {
                let rawInput = cmd.substring(5).trim(); 
                rawInput = rawInput.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, '');

                try {
                    // Пытаемся распаковать LZString. Если не выходит — пробуем старый Base64.
                    let jsonStr = LZString.decompressFromBase64(rawInput);
                    if (!jsonStr) {
                        jsonStr = decodeURIComponent(escape(atob(rawInput)));
                    }
                    const saveData = JSON.parse(jsonStr);
                    
                    if (typeof saveData === 'object' && saveData !== null) {
                        const keysToRemove = [];
                        for (let i = 0; i < localStorage.length; i++) {
                            const key = localStorage.key(i);
                            if (key.startsWith('s9_')) keysToRemove.push(key);
                        }
                        keysToRemove.forEach(k => localStorage.removeItem(k));

                        let count = 0;
                        for (const [key, value] of Object.entries(saveData)) {
                            if (key.startsWith('s9_')) {
                                localStorage.setItem(key, value);
                                count++;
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
                ensureStagesDone('map');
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
                ensureStagesDone('map');
                localStorage.removeItem('s9_data_phrases_data');
                localStorage.removeItem('s9_flag_quest_archive_fixed');
                localStorage.removeItem('s9_flag_temp_archive_training');
                localStorage.removeItem('s9_flag_tech_read_success_archive');
                localStorage.removeItem('s9_flag_tech_read_success_tools');
                localStorage.setItem('s9_flag_tech_read_success_tools', 'true'); // терминал сразу в нейтрал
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

			// --- ЧИТ: ПОЧИНКА ЭНЕРГОЯДРА ---
			if (cmd.toLowerCase() === 'fix_core') {
				ensureStagesDone('core');
				localStorage.removeItem('s9_flag_temp_core_overheated');
				localStorage.removeItem('s9_flag_temp_core_timer_start');
				localStorage.removeItem('s9_flag_tech_read_success_core');
				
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
				ensureStagesDone('core');
				localStorage.removeItem('s9_flag_tech_read_success_telemetry');
				const arg = cmd.split(' ')[1];

				if (arg === '-1') {
					if (typeof window.cheatFixTelemetryExcept === 'function') {
						window.cheatFixTelemetryExcept();
						print('<span class="ok">[ЧИТ] ВОЛНЫ СИНХРОНИЗИРОВАНЫ, КРОМЕ RED FREQ.</span>');
					} else {
						print('<span class="err">[ЧИТ] МОДУЛЬ ТЕЛЕМЕТРИИ НЕ АКТИВЕН. ПЕРЕЙДИТЕ НА СТРАНИЦУ ТЕЛЕМЕТРИИ.</span>');
					}
					return true;
				}

				if (!arg) {
					localStorage.setItem('s9_flag_quest_telemetry_calibrated', 'true');
					if (typeof window.cheatFixTelemetry === 'function') {
						window.cheatFixTelemetry();
						if (window.getTelemetryReference) {
							localStorage.setItem('s9_data_telemetry_ref', s9Enc(JSON.stringify(window.getTelemetryReference())));
						}
						print('<span class="ok">[ЧИТ] ВОЛНЫ СИНХРОНИЗИРОВАНЫ С ЭТАЛОНОМ. ПЕРЕЗАГРУЗКА...</span>');
						setTimeout(() => { location.reload(); }, 1500);
					} else {
						localStorage.setItem('s9_flag_temp_telemetry_autofix', 'true');
						print('<span class="ok">[ЧИТ] ВОЛНЫ СИНХРОНИЗИРОВАНЫ С ЭТАЛОНОМ. ПЕРЕХОД НА ТЕЛЕМЕТРИЮ...</span>');
						setTimeout(() => { window.location.href = 'telemetry.html'; }, 1500);
					}
					return true;
				}
			}


            // --- ЧИТ ДЛЯ ОС (С УЧЕТОМ EDR) ---

            if (cmd.toLowerCase() === 'fix_os') {
                ensureStagesDone('os'); // ранние этапы + os_captcha
                localStorage.removeItem('s9_flag_quest_os_fixed');
                
                healQubitsIfExist(); // Лечим кубиты, сохраняя позиции серых

                const edrPassed = localStorage.getItem('s9_flag_quest_edr_os_passed') === 'true';
                
                if (edrPassed) {
                    localStorage.removeItem('s9_flag_temp_edr_os_trigger');
                    localStorage.setItem('s9_flag_quest_os_fixed', 'true');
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
                localStorage.removeItem('s9_flag_temp_edr_os_trigger');
                localStorage.setItem('s9_flag_quest_os_fixed', 'true'); // <--- ДОБАВЛЕНА ЭТА СТРОКА
                
                healQubitsIfExist(); // Лечим кубиты, сохраняя позиции серых

                print('<span class="ok">[ЧИТ] EDR ПРОЙДЕН. ОС ПОЧИНЕНА.</span>');
                setTimeout(() => { window.location.href = 'os.html'; }, 1500);
                return true;
            }

            // --- ЧИТ: ПРОМОТКА ВРЕМЕНИ EDR (ТЕСТ ВИРУСОВ) ---
            if (cmd.toLowerCase().startsWith('skip_edr_time')) {
                const mins = parseInt(cmd.split(' ')[1], 10);
                if (!isNaN(mins)) {
                    // Отматываем время последнего визита назад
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
                    for (let i = 1; i <= 5; i++) {
                        const faceId = String(i).padStart(2, '0');
                        localStorage.setItem('s9_flag_face_unlocked_' + faceId, 'true');
                    }
                    print('<span class="ok">[ЧИТ] ВСЕ ГРАНИ (01-05) РАЗБЛОКИРОВАНЫ.</span>');
                } else if (faceNum && !isNaN(faceNum)) {
                    faceNum = String(parseInt(faceNum, 10)).padStart(2, '0');
                    if (['01', '02', '03', '04', '05'].includes(faceNum)) {
                        localStorage.setItem('s9_flag_face_unlocked_' + faceNum, 'true');
                        print(`<span class="ok">[ЧИТ] ГРАНЬ ${faceNum} РАЗБЛОКИРОВАНА.</span>`);
                    } else {
                        print('<span class="err">[ЧИТ] ГРАНИ С ТАКИМ ID НЕ СУЩЕСТВУЕТ (01-05).</span>');
                    }
                } else {
                    print('<span class="err">[ЧИТ] УКАЖИТЕ ID ГРАНИ (1-5) ИЛИ ALL. ПРИМЕР: unlock_face 1</span>');
                }
                
                // Если мы сейчас на карте, принудительно обновляем её вид
                if (typeof window.S9_MAP !== 'undefined' && typeof window.S9_MAP.unlockFace === 'function') {
                    if (faceNum !== 'all' && faceNum) {
                        window.S9_MAP.unlockFace(faceNum.padStart(2, '0'));
                    } else if (faceNum === 'all') {
                        window.S9_MAP.setFace(localStorage.getItem('s9_data_current_face') || '00');
                    }
                }
                return true;
            }

            // --- ЧИТ: СБРОС КУБА ДО ДЕФОЛТА ---
            if (cmd.toLowerCase() === 'reset_cube') {
                localStorage.removeItem('s9_data_current_face');
                localStorage.removeItem('s9_data_current_top');
                print('<span class="ok">[ЧИТ] ПОЛОЖЕНИЕ КУБА СБРОШЕНО НА ГРАНЬ 00 (LGM-1).</span>');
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
