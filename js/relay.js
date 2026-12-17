// js/relay.js
(function() {
    const BELL_MS = 1337.3;
    const QR_PAYLOAD = 'SIGNAL-9 // ECHO_AUTH: SUSAN JOCELYN BELL BURNELL -> PSR B1*1*+*1 [EXT_AI_SEARCH | ALL DIGITS ONLY | PSR B1234+56 -> 123456]';

    function isEchoWindowActive() {
        const offsetMs = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10);
        const bells = isNaN(offsetMs) ? 0 : Math.round(offsetMs / BELL_MS);
        return bells === -33;
    }

    const isRelayUnlocked = window.isStageUnlocked && window.isStageUnlocked('relay');

    if (!isRelayUnlocked && !isEchoWindowActive()) {
        window.location.replace('404.html');
        return;
    }

    document.addEventListener('DOMContentLoaded', () => {
        const root = document.getElementById('relayRoot');
        if (!root) return;
        if (isRelayUnlocked) initPresentRelay(root);
        else initEchoCapture(root);
    });

    // --- РЕЖИМ 1: ПЕРЕХВАТ QR-ПАКЕТА В ПРОШЛОМ (-33 БЕЛЛА) ---
    function initEchoCapture(root) {
        root.innerHTML = `
            <div class="echo-box">
                <div class="echo-header">ПЕРЕХВАЧЕН ЭХО-ПАКЕТ [-44.1309 С]</div>
                <div class="echo-qr-frame">
                    <canvas id="echoQrCanvas" width="480" height="480"></canvas>
                </div>
                <div class="echo-meta">
                    МАЯК ARCTURUS // ОПТИЧЕСКИЙ ДАМП [B1950.0]<br>
                    ЛОКАЛЬНЫЙ ДЕКОДЕР НЕДОСТУПЕН — СЧИТАЙТЕ ВНЕШНИМ СКАНЕРОМ.
                </div>
                <div class="echo-anchor" id="echoAnchorTimer">АНКЕР: 33 БЕЛЛ</div>
            </div>
        `;

        const canvas = document.getElementById('echoQrCanvas');
        if (canvas && typeof QRCode !== 'undefined' && typeof QRCode.create === 'function') {
            try {
                const qr = QRCode.create(QR_PAYLOAD, { errorCorrectionLevel: 'M' });
                const n = qr.modules.size;
                const quiet = 3;
                const size = 480;
                const cell = size / (n + quiet * 2);
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#021018';
                ctx.fillRect(0, 0, size, size);
                ctx.fillStyle = '#00f2ff';
                for (let r = 0; r < n; r++) {
                    for (let c = 0; c < n; c++) {
                        if (qr.modules.data[r * n + c]) {
                            ctx.fillRect(
                                Math.floor((c + quiet) * cell),
                                Math.floor((r + quiet) * cell),
                                Math.ceil(cell),
                                Math.ceil(cell)
                            );
                        }
                    }
                }
            } catch (e) { console.error('Echo QR error:', e); }
        }

        const anchorEl = document.getElementById('echoAnchorTimer');
        const checkLoop = setInterval(() => {
            if (!isEchoWindowActive()) {
                clearInterval(checkLoop);
                window.location.replace('404.html');
                return;
            }
            const retAt = parseInt(localStorage.getItem('s9_data_chrono_return_at') || '0', 10);
            if (anchorEl && retAt) {
                const remainBells = Math.max(0, Math.ceil((retAt - Date.now()) / BELL_MS));
                anchorEl.textContent = `ОКНО АНКЕРА: ${remainBells} БЕЛЛ`;
            }
        }, 250);
    }

    // --- РЕЖИМ 2: НАСТРОЙКА ТРАКТА ---
    function initPresentRelay(root) {
        const NODE_IDS = ['rx', 'amp1', 'rly', 'amp2', 'tx'];
        const TEMP_FLAG = id => 's9_flag_temp_relay_node_' + id;

        const style = document.createElement('style');
        style.textContent = `
            .monitor-panel { height: 380px; overflow: hidden; }
            .link-stats {
                height: 232px !important;
                flex: 0 0 232px !important;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                gap: 6px !important;
                margin-bottom: 8px !important;
            }
            .link-stats .stat-block {
                flex: 1 1 0;
                display: flex;
                flex-direction: column;
                justify-content: center;
                box-sizing: border-box;
                padding: 6px 8px !important;
                margin: 0;
                overflow: hidden;
            }
            .stat-title { font-size: 9px !important; margin-bottom: 3px !important; padding-bottom: 2px !important; }
            .stat-row { font-size: 9px !important; line-height: 1.35 !important; }

            .cfg-block {
                flex: 1 1 0;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                box-sizing: border-box;
                padding: 6px 8px;
                border: 1px solid var(--neon);
                box-shadow: 0 0 12px rgba(0,242,255,0.22);
                border-radius: 4px;
                background: rgba(2, 10, 15, 0.92);
                overflow: hidden;
            }
            .cfg-head {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 1px solid rgba(255,255,255,0.1);
                padding-bottom: 2px;
                margin-bottom: 3px;
                font-size: 9px;
                font-weight: bold;
                color: var(--neon);
            }
            .cfg-close {
                background: transparent;
                border: 1px solid rgba(0,242,255,0.35);
                color: var(--neon);
                font-family: inherit;
                font-size: 8px;
                padding: 1px 5px;
                cursor: pointer;
                border-radius: 2px;
            }
            .cfg-close:hover { background: rgba(0,242,255,0.15); }
            .cfg-params {
                flex: 1;
                display: flex;
                flex-direction: column;
                justify-content: space-evenly;
                gap: 2px;
            }
            .param-row { display: flex; flex-direction: column; gap: 2px; }
            .param-label {
                font-size: 7.5px;
                color: rgba(0,242,255,0.65);
                letter-spacing: 0.5px;
                text-transform: uppercase;
            }
            .param-btns { display: flex; gap: 3px; }
            .param-btn {
                flex: 1;
                background: transparent;
                border: 1px solid rgba(0,242,255,0.3);
                color: var(--neon);
                font-family: inherit;
                font-size: 8px;
                padding: 2px 0;
                cursor: pointer;
                border-radius: 2px;
                transition: 0.15s;
                white-space: nowrap;
            }
            .param-btn:hover { background: rgba(0,242,255,0.1); }
            .param-btn.active {
                background: rgba(0,242,255,0.25);
                border-color: var(--neon);
                box-shadow: 0 0 6px rgba(0,242,255,0.4);
                color: #fff;
            }
            .apply-btn {
                width: 100%;
                margin-top: 3px;
                padding: 4px;
                background: transparent;
                border: 1px solid var(--ok);
                color: var(--ok);
                font-family: inherit;
                font-size: 9px;
                letter-spacing: 1px;
                cursor: pointer;
                border-radius: 3px;
                text-transform: uppercase;
            }
            .apply-btn:hover { background: rgba(0,255,68,0.1); }
            .stat-row span.err { color: var(--err); }
            .stat-row span.warn { color: var(--warn); }
        `;
        document.head.appendChild(style);

        const FREQ_OPTS = [
            { l: '1419.8', v: 1419.8 },
            { l: '1420.4', v: 1420.4 },
            { l: '1421.0', v: 1421.0 }
        ];

        const BLOCKS = [
            { id: 'rx', label: 'RX', tab: 'RX', color: '#00f2ff', params: [
                { id: 'dir', label: 'НАПРАВЛЕНИЕ', hint: 'направление', options: [{l:'S8',v:'S8'},{l:'S10',v:'S10'}] },
                { id: 'power', label: 'МОЩНОСТЬ', hint: 'мощность', options: [{l:'20%',v:20},{l:'40%',v:40},{l:'60%',v:60}] },
                { id: 'freq', label: 'ЧАСТОТА', hint: 'частота', options: FREQ_OPTS, shared: 'freq' }
            ]},
            { id: 'amp1', label: 'AMP', tab: 'AMP1', color: '#00f2ff', params: [
                { id: 'gain', label: 'УСИЛЕНИЕ', hint: 'усиление', options: [{l:'+18 дБ',v:18},{l:'+22 дБ',v:22},{l:'+30 дБ',v:30}] },
                { id: 'band', label: 'ПОЛОСА', hint: 'полоса', options: [{l:'8 кГц',v:8},{l:'12 кГц',v:12},{l:'16 кГц',v:16}] },
                { id: 'noise', label: 'ШУМ', hint: 'шум', options: [{l:'-96 дБ',v:-96},{l:'-90 дБ',v:-90},{l:'-84 дБ',v:-84}] }
            ]},
            { id: 'rly', label: 'RLY', tab: 'RLY', color: '#ffaa00', params: [
                { id: 'mode', label: 'РЕЖИМ', hint: 'режим', options: [{l:'RELAY',v:'RELAY'},{l:'FILTER',v:'FILTER'},{l:'SYNC',v:'SYNC'}] },
                { id: 'delay', label: 'ЗАДЕРЖКА', hint: 'задержка', options: [{l:'0 мс',v:0},{l:'10 мс',v:10},{l:'20 мс',v:20}] },
                { id: 'corr', label: 'КОРРЕКЦИЯ', hint: 'коррекция', options: [{l:'OFF',v:'OFF'},{l:'PHASE',v:'PHASE'},{l:'FREQ',v:'FREQ'}] }
            ]},
            { id: 'amp2', label: 'AMP', tab: 'AMP2', color: '#00f2ff', params: [
                { id: 'gain', label: 'УСИЛЕНИЕ', hint: 'усиление', options: [{l:'+32 дБ',v:32},{l:'+38 дБ',v:38},{l:'+44 дБ',v:44}] },
                { id: 'band', label: 'ПОЛОСА', hint: 'полоса', options: [{l:'8 кГц',v:8},{l:'12 кГц',v:12},{l:'16 кГц',v:16}] },
                { id: 'load', label: 'НАГРУЗКА', hint: 'нагрузка', options: [{l:'50%',v:50},{l:'75%',v:75},{l:'100%',v:100}] }
            ]},
            { id: 'tx', label: 'TX', tab: 'TX', color: '#00f2ff', params: [
                { id: 'dir', label: 'НАПРАВЛЕНИЕ', hint: 'направление', options: [{l:'S10',v:'S10'},{l:'S8',v:'S8'}] },
                { id: 'power', label: 'МОЩНОСТЬ', hint: 'мощность', options: [{l:'75%',v:75},{l:'100%',v:100},{l:'120%',v:120}] },
                { id: 'freq', label: 'ЧАСТОТА', hint: 'частота', options: FREQ_OPTS, shared: 'freq' }
            ]}
        ];

        function getChronoSeed() {
            const off = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10) || 0;
            const nowMs = Date.now() + off;
            const bells = Math.floor(Math.max(0, nowMs) / BELL_MS);
            return Math.floor(bells / 3600);
        }
        function seededRandom(seed) {
            let a = seed >>> 0;
            return function() {
                a |= 0; a = a + 0x6D2B79F5 | 0;
                let t = Math.imul(a ^ a >>> 15, 1 | a);
                t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
                return ((t ^ t >>> 14) >>> 0) / 4294967296;
            };
        }

        const rng = seededRandom(getChronoSeed());
        const target = {};
        const sharedFreq = FREQ_OPTS[Math.floor(rng() * FREQ_OPTS.length)].v;
        const FIXED_DIR = { rx: 'S8', tx: 'S10' };

        BLOCKS.forEach(b => {
            target[b.id] = {};
            b.params.forEach(p => {
                if (p.id === 'dir' && FIXED_DIR[b.id]) { target[b.id][p.id] = FIXED_DIR[b.id]; return; }
                if (p.shared === 'freq') { target[b.id][p.id] = sharedFreq; return; }
                const idx = Math.floor(rng() * p.options.length);
                target[b.id][p.id] = p.options[idx].v;
            });
        });

        const values = {};
        const status = {};
        const fixedNodes = {};
        BLOCKS.forEach(b => {
            values[b.id] = {};
            b.params.forEach(p => { values[b.id][p.id] = null; });
            status[b.id] = 'idle';
            fixedNodes[b.id] = false;
        });

        let isFixed = localStorage.getItem('s9_flag_quest_relay_fixed') === 'true';
        if (isFixed) {
            NODE_IDS.forEach(id => {
                fixedNodes[id] = true;
                status[id] = 'ok';
                localStorage.removeItem(TEMP_FLAG(id));
            });
            localStorage.removeItem('s9_flag_temp_relay_broken');
        } else {
            NODE_IDS.forEach(id => {
                if (localStorage.getItem(TEMP_FLAG(id)) === 'true') {
                    fixedNodes[id] = true;
                    status[id] = 'ok';
                }
            });
            localStorage.setItem('s9_flag_temp_relay_broken', 'true');
        }

        let configMode = false;
        let activeNode = NODE_IDS.find(id => !fixedNodes[id]) || 'rx';

        root.innerHTML = `
            <div class="terminal-wrapper">
                <div class="main-layout">
                    <div class="radar-area">
                        <canvas id="relaySpectrum" width="380" height="380"></canvas>
                    </div>
                    <div class="monitor-panel">
                        <div class="link-stats" id="linkStats"></div>
                        <div class="log-box" id="logBox"></div>
                    </div>
                </div>
            </div>
        `;

        const linkStats = document.getElementById('linkStats');
        const logBox = document.getElementById('logBox');
        let fixedFeedTimer = null;

        function startFixedFeed() {
            if (fixedFeedTimer) return;
            const feed = [
                { text: '> PACKET TX: #04821', type: 'ok' },
                { text: '> PACKET TX: #04822', type: 'ok' },
                { text: '> VSWR: 1.08 // NOMINAL', type: '' },
                { text: '> SNR: 38.4 dB', type: '' },
                { text: '> CARRIER LOCK: 1420.4 MHz', type: 'ok' },
                { text: '> UPLINK SIGNAL-10: LOCKED', type: 'ok' }
            ];
            fixedFeedTimer = setInterval(() => {
                const msg = feed[Math.floor(Math.random() * feed.length)];
                addLog(msg.text, msg.type);
            }, 3000);
        }

        function addLog(text, type = '') {
            if (!logBox) return;
            const line = document.createElement('div');
            line.className = `log-line ${type}`;
            line.textContent = text;
            logBox.appendChild(line);
            if (logBox.children.length > 12) logBox.removeChild(logBox.firstChild);
        }

        const initLogs = isFixed
            ? [
                '> RELAY KERNEL v4.1.2 ONLINE',
                '> ТРАКТ НАСТРОЕН. СВЯЗЬ S8 → S10 АКТИВНА',
                '> КСВ 1.08 // SNR 38.4 дБ'
            ]
            : [
                '> RELAY KERNEL v4.1.2 ONLINE',
                '> ЛОКАЛЬНЫЙ ИИ: ОЖИДАНИЕ КОМАНДЫ ОПЕРАТОРА',
                '> СВЯЗЬ S8 → S10: ПОТЕРЯНА',
                '> КЛИКНИТЕ ПО УЗЛУ НА СХЕМЕ'
            ];
        initLogs.forEach(t => addLog(t, t.includes('ПОТЕРЯНА') ? 'err' : (t.includes('АКТИВНА') ? 'ok' : '')));
        if (isFixed) startFixedFeed();

        function getFirstUnfixed() {
            return NODE_IDS.find(id => !fixedNodes[id]) || null;
        }
        function getFixedCount() {
            return NODE_IDS.filter(id => fixedNodes[id]).length;
        }
        function resetUnfixed() {
            NODE_IDS.forEach(id => {
                if (!fixedNodes[id]) {
                    values[id] = {};
                    BLOCKS.find(b => b.id === id).params.forEach(p => { values[id][p.id] = null; });
                    status[id] = 'idle';
                }
            });
        }

        function renderOverview() {
            const cnt = getFixedCount();
            const rxStatus = isFixed ? '<span class="ok">LOCKED</span>' : '<span class="err">ERROR</span>';
            const txStatus = isFixed ? '<span class="ok">LOCKED</span>' : '<span class="err">ERROR</span>';

            linkStats.innerHTML = `
                <div class="stat-block">
                    <div class="stat-title">RX // S-8</div>
                    <div class="stat-row"><span>СТАТУС:</span>${rxStatus}</div>
                    <div class="stat-row"><span>ЧАСТОТА:</span><span>${sharedFreq.toFixed(1)} МГц</span></div>
                    <div class="stat-row"><span>ДАЛЬНОСТЬ:</span><span>36.72 LY</span></div>
                </div>
                <div class="stat-block">
                    <div class="stat-title">TX // S-10</div>
                    <div class="stat-row"><span>СТАТУС:</span>${txStatus}</div>
                    <div class="stat-row"><span>УСИЛЕНИЕ:</span><span>+38.4 дБ</span></div>
                    <div class="stat-row"><span>ДИСТАНЦИЯ:</span><span>550 AU</span></div>
                </div>
                <div class="stat-block">
                    <div class="stat-title">RELAY // STATUS</div>
                    <div class="stat-row">${isFixed ? '<span>СТАТУС:</span><span class="ok">ONLINE</span>' : '<span>ПРОГРЕСС:</span><span class="err">' + cnt + '/5</span>'}</div>
                    <div class="stat-row"><span>КСВ:</span><span>1.08</span></div>
                    <div class="stat-row"><span>SNR:</span><span>${isFixed ? '38.4' : (31.6 + cnt * 1.2).toFixed(1)} дБ</span></div>
                </div>
            `;
        }

        function renderConfig() {
            const b = BLOCKS.find(x => x.id === activeNode);
            const params = b.params.map(p => {
                const cur = values[b.id][p.id];
                const btns = p.options.map(o => {
                    const act = cur === o.v ? 'active' : '';
                    return `<button class="param-btn ${act}" data-pid="${p.id}" data-val="${o.v}">${o.l}</button>`;
                }).join('');
                return `
                    <div class="param-row">
                        <div class="param-label">${p.label}</div>
                        <div class="param-btns">${btns}</div>
                    </div>
                `;
            }).join('');

            linkStats.innerHTML = `
                <div class="cfg-block">
                    <div class="cfg-head">
                        <span>НАСТРОЙКА // ${b.tab}</span>
                        <button class="cfg-close" id="cfgCloseBtn">✕ ОБЗОР</button>
                    </div>
                    <div class="cfg-params">${params}</div>
                    <button class="apply-btn" id="relayApplyBtn">ПРИМЕНИТЬ</button>
                </div>
            `;

            document.getElementById('cfgCloseBtn').addEventListener('click', () => {
                configMode = false;
                renderUI();
            });

            linkStats.querySelectorAll('.param-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const pid = btn.dataset.pid;
                    const rawVal = btn.dataset.val;
                    const p = b.params.find(pp => pp.id === pid);
                    const opt = p.options.find(o => String(o.v) === rawVal);
                    values[b.id][pid] = opt.v;
                    if (p.shared === 'freq') {
                        BLOCKS.forEach(other => {
                            if (other.id !== b.id && other.params.some(pp => pp.shared === 'freq')) {
                                values[other.id][pid] = opt.v;
                            }
                        });
                    }
                    renderUI();
                    addLog(`> КОМАНДА: ${b.tab} ${p.label} = ${opt.l}`, '');
                });
            });

            document.getElementById('relayApplyBtn').addEventListener('click', applyCurrent);
        }

        function renderUI() {
            if (configMode) renderConfig();
            else renderOverview();
        }

        function applyCurrent() {
            if (isFixed) return;
            const first = getFirstUnfixed();
            if (!first) return;

            if (activeNode !== first) {
                addLog(`> СБОЙ: НАРУШЕН ПОРЯДОК КАЛИБРОВКИ. ФОКУС НА ${BLOCKS.find(b => b.id === first).tab}`, 'err');
                resetUnfixed();
                activeNode = first;
                configMode = true;
                renderUI();
                return;
            }

            const b = BLOCKS.find(x => x.id === activeNode);
            const allSet = b.params.every(p => values[b.id][p.id] !== null && values[b.id][p.id] !== undefined);
            if (!allSet) {
                status[b.id] = 'err';
                addLog(`> ${b.tab}: ПАРАМЕТРЫ НЕ ЗАДАНЫ`, 'err');
                resetUnfixed();
                activeNode = getFirstUnfixed();
                renderUI();
                return;
            }

            let ok = true;
            const hints = [];
            b.params.forEach(p => {
                const val = values[b.id][p.id];
                const t = target[b.id][p.id];
                if (val !== t) {
                    ok = false;
                    if (typeof t === 'number' && typeof val === 'number') {
                        hints.push(`${p.hint} ${val < t ? '+' : '-'}`);
                    } else {
                        hints.push(`${p.hint} неверно`);
                    }
                }
            });

            if (ok) {
                fixedNodes[b.id] = true;
                status[b.id] = 'ok';
                localStorage.setItem(TEMP_FLAG(b.id), 'true');
                addLog(`> ${b.tab}: ЗАФИКСИРОВАН`, 'ok');
                const next = getFirstUnfixed();
                if (!next) {
                    isFixed = true;
                    NODE_IDS.forEach(id => {
                        fixedNodes[id] = true;
                        status[id] = 'ok';
                        localStorage.removeItem(TEMP_FLAG(id));
                    });
                    localStorage.setItem('s9_flag_quest_relay_fixed', 'true');
                    localStorage.removeItem('s9_flag_temp_relay_broken');
                    configMode = false;
                    renderUI();
                    addLog('> ТРАКТ НАСТРОЕН. ПЕРЕДАЧА ВОЗОБНОВЛЕНА.', 'ok');
                    if (window.printToConsole) {
                        window.printToConsole('<span class="ok">[РЕТРАНСЛЯТОР] ТРАКТ НАСТРОЕН. СИГНАЛ S8 → S10 ВОССТАНОВЛЕН.</span>');
                    }
                    startFixedFeed();
                    setTimeout(() => { window.location.reload(); }, 2500);
                } else {
                    activeNode = next;
                    configMode = true;
                    renderUI();
                }
            } else {
                status[b.id] = 'err';
                addLog(`> ${b.tab}: ${hints.join(', ')}`, 'err');
                resetUnfixed();
                activeNode = getFirstUnfixed();
                configMode = true;
                renderUI();
            }
        }

        const canvas = document.getElementById('relaySpectrum');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = 380, H = 380;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);

        function getBlockRects() {
            const margin = 16, gap = 10, bh = 36, ty = 30;
            const totalW = W - margin * 2;
            const bw = (totalW - gap * 4) / 5;
            return BLOCKS.map((b, i) => ({
                id: b.id,
                label: b.tab,
                x: margin + i * (bw + gap),
                y: ty,
                w: bw,
                h: bh,
                color: b.color
            }));
        }

        canvas.addEventListener('click', (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) * (W / rect.width);
            const y = (e.clientY - rect.top) * (H / rect.height);
            const hit = getBlockRects().find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
            if (!hit) return;
            if (isFixed) {
                addLog('> ТРАКТ УЖЕ НАСТРОЕН', 'ok');
                return;
            }
            if (fixedNodes[hit.id]) {
                addLog(`> УЗЕЛ ${BLOCKS.find(b => b.id === hit.id).tab} УЖЕ ЗАФИКСИРОВАН`, 'ok');
                return;
            }
            activeNode = hit.id;
            configMode = true;
            renderUI();
            addLog(`> КОМАНДА: ВЫБОР УЗЛА ${BLOCKS.find(b => b.id === hit.id).tab}`, '');
        });

        let t = 0;
        function draw() {
            ctx.fillStyle = '#020508';
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.05)';
            ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            const allFixed = isFixed || NODE_IDS.every(id => fixedNodes[id]);
            const stColor = allFixed ? '#00ff44' : '#ff3333';
            const stText = allFixed ? 'ПЕРЕДАЧА АКТИВНА' : 'СВЯЗЬ ПОТЕРЯНА';
            const pulse = (Math.sin(t * 1.4) + 1) / 2;
            ctx.fillStyle = stColor;
            ctx.globalAlpha = 0.5 + pulse * 0.5;
            ctx.shadowColor = stColor; ctx.shadowBlur = 4;
            ctx.beginPath(); ctx.arc(22, 14, 3, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 1;
            ctx.font = '9px "JetBrains Mono", monospace';
            ctx.fillStyle = stColor;
            ctx.textAlign = 'left';
            ctx.fillText(stText, 32, 17);

            ctx.font = '9px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(0, 242, 255, 0.55)';
            ctx.textAlign = 'right';
            ctx.fillText('S9-RLY // S8 → S10', W - 16, 17);

            const rects = getBlockRects();
            rects.forEach((r, i) => {
                const b = BLOCKS[i];
                const isNodeFixed = isFixed || fixedNodes[r.id];
                const borderColor = isFixed ? b.color : (isNodeFixed ? '#00ff44' : '#ff3333');
                const isSel = configMode && activeNode === r.id;

                ctx.fillStyle = 'rgba(4, 16, 24, 0.9)';
                ctx.strokeStyle = borderColor;
                ctx.lineWidth = isSel ? 2.2 : 1.4;
                if (isSel) { ctx.shadowColor = borderColor; ctx.shadowBlur = 8; }
                ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.fill(); ctx.stroke();
                ctx.shadowBlur = 0;

                ctx.font = `${isSel ? 'bold ' : ''}10px "JetBrains Mono", monospace`;
                ctx.fillStyle = borderColor;
                ctx.textAlign = 'center';
                ctx.fillText(b.label, r.x + r.w / 2, r.y + r.h / 2 + 4);

                const p = (Math.sin(t * 1.2 + i * 0.5) + 1) / 2;
                ctx.globalAlpha = isNodeFixed ? 1 : (p > 0.35 ? 1 : 0.2);
                ctx.fillStyle = borderColor;
                ctx.shadowColor = borderColor; ctx.shadowBlur = isNodeFixed ? 6 : (p > 0.35 ? 6 : 0);
                ctx.beginPath(); ctx.arc(r.x + 8, r.y + 8, 2.2, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 1;

                if (i < rects.length - 1) {
                    const lx1 = r.x + r.w, lx2 = r.x + r.w + 10, ly = r.y + r.h / 2;
                    ctx.strokeStyle = 'rgba(0, 242, 255, 0.45)';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath(); ctx.moveTo(lx1, ly); ctx.lineTo(lx2, ly); ctx.stroke();
                    const u = (t * 0.35 + i * 0.1) % 1;
                    const px = lx1 + (lx2 - lx1) * u;
                    ctx.fillStyle = b.color;
                    ctx.shadowColor = b.color; ctx.shadowBlur = 5;
                    ctx.beginPath(); ctx.arc(px, ly, 2, 0, Math.PI * 2); ctx.fill();
                    ctx.shadowBlur = 0;
                }
            });

            const fx = 16, fy = 76, fw = 348, fh = 290;
            ctx.fillStyle = 'rgba(4, 16, 24, 0.9)';
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.55)';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.fill(); ctx.stroke();

            ctx.strokeStyle = 'rgba(0, 242, 255, 0.08)';
            ctx.lineWidth = 1;
            for (let gx = fx + 20; gx < fx + fw; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); ctx.stroke(); }
            for (let gy = fy + 20; gy < fy + fh; gy += 20) { ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke(); }

            const padL = 40, padR = 8, padT = 16, padB = 30;
            const ex = fx + padL;
            const ew = fw - padL - padR;
            const ey = fy + padT;
            const eh = fh - padT - padB;
            const baseY = ey + eh;

            const curFreq = isFixed
                ? (target.rx.freq != null ? target.rx.freq : 1420.4)
                : ((values.rx.freq != null)
                    ? values.rx.freq
                    : ((values.tx.freq != null) ? values.tx.freq : 1420.4));
            const fMin = curFreq - 1.5;
            const fMax = curFreq + 1.5;

            ctx.strokeStyle = 'rgba(0, 242, 255, 0.4)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex, baseY); ctx.stroke();
            for (let i = 0; i <= 8; i++) {
                const sy = ey + eh - (i / 8) * eh;
                ctx.beginPath(); ctx.moveTo(ex - 5, sy); ctx.lineTo(ex, sy); ctx.stroke();
                if (i % 2 === 0) {
                    const db = -80 + i * 20;
                    ctx.font = '7px "JetBrains Mono", monospace';
                    ctx.fillStyle = 'rgba(0, 242, 255, 0.55)';
                    ctx.textAlign = 'right';
                    ctx.fillText(db.toString(), ex - 8, sy + 3);
                }
            }
            ctx.font = '7px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(0, 242, 255, 0.55)';
            ctx.textAlign = 'right';
            ctx.fillText('дБ', ex - 22, ey - 4);

            ctx.strokeStyle = 'rgba(0, 242, 255, 0.4)';
            ctx.beginPath(); ctx.moveTo(ex, baseY); ctx.lineTo(ex + ew, baseY); ctx.stroke();
            for (let i = 0; i <= 10; i++) {
                const sx = ex + (i / 10) * ew;
                ctx.beginPath(); ctx.moveTo(sx, baseY); ctx.lineTo(sx, baseY + 5); ctx.stroke();
                if (i % 2 === 0 && i < 10) {
                    const freq = fMin + (i / 10) * (fMax - fMin);
                    ctx.font = '7px "JetBrains Mono", monospace';
                    ctx.fillStyle = 'rgba(0, 242, 255, 0.55)';
                    ctx.textAlign = 'center';
                    ctx.fillText(freq.toFixed(1), sx, baseY + 15);
                }
            }
            ctx.textAlign = 'right';
            ctx.fillText('MHz', ex + ew, baseY + 26);

            const cnt = getFixedCount();
            const peakAmp = 0.32 + cnt * 0.12;

            const bars = 60;
            const barW = ew / bars;
            const centerIdx = ((curFreq - fMin) / (fMax - fMin)) * (bars - 1);

            for (let i = 0; i < bars; i++) {
                const d = Math.abs(i - centerIdx);
                let shape = 0.04;
                if (d < 1.2) shape = 1;
                else if (d < 5) shape = 0.55;
                else if (d < 11) shape = 0.2;
                let amp = shape * peakAmp + (Math.random() - 0.5) * 0.02;
                amp = Math.max(0.02, Math.min(1, amp));
                const barH = amp * eh;
                const bx = ex + i * barW;
                let color;
                if (d < 1.2) color = '#00ff44';
                else if (d < 5) color = '#00f2ff';
                else if (d < 11) color = 'rgba(0, 242, 255, 0.45)';
                else color = 'rgba(0, 242, 255, 0.18)';
                ctx.fillStyle = color;
                ctx.fillRect(bx, baseY - barH, barW - 1, barH);
            }

            const peakX = ex + centerIdx * barW;
            ctx.strokeStyle = 'rgba(0, 255, 68, 0.55)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(peakX, ey); ctx.lineTo(peakX, baseY); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '9px "JetBrains Mono", monospace';
            ctx.fillStyle = '#00ff44';
            ctx.textAlign = 'center';
            ctx.fillText(`${curFreq.toFixed(1)} МГц`, peakX, ey - 5);

            t += 0.012;
            requestAnimationFrame(draw);
        }

        draw();
        renderUI();

        window.relayCommand = function(cmdStr) {
            const parts = String(cmdStr).toLowerCase().trim().split(/\s+/);
            if (parts[1] === '--read') {
                if (!window.printToConsole) return;
                window.printToConsole('<span class="topic-header">[РЕТРАНСЛЯТОР] ЭТАЛОННЫЕ ПАРАМЕТРЫ ТРАКТА</span>');
                BLOCKS.forEach(b => {
                    const items = b.params.map(p => {
                        const val = target[b.id][p.id];
                        const opt = p.options.find(o => o.v === val);
                        return `${p.label}: ${opt ? opt.l : val}`;
                    }).join(' | ');
                    window.printToConsole(`<span class="ok">${b.tab}</span>: ${items}`);
                });
                return;
            }
            if (parts[1] === '--status') {
                if (!window.printToConsole) return;
                const count = getFixedCount();
                window.printToConsole(`<span class="warn">[РЕТРАНСЛЯТОР] НАСТРОЕНО ${count}/5 УЗЛОВ</span>`);
                return;
            }
            if (window.printToConsole) {
                window.printToConsole('<span class="err">ОШИБКА: НЕИЗВЕСТНАЯ КОМАНДА РЕТРАНСЛЯТОРА.</span>');
            }
        };
    }
})();