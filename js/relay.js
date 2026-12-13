// js/relay.js
(function() {
    const BELL_MS = 1337.3;
    const QR_PAYLOAD = 'SIGNAL-9 // ECHO_AUTH: SUSAN JOCELYN BELL BURNELL -> PSR B1*1*+*1 [EXT_AI_SEARCH | ALL DIGITS ONLY | PSR B1234+56 -> 123456]';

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
        const root = document.getElementById('relayRoot');
        if (!root) return;

        if (isSaltFound) {
            initPresentRelay(root);
        } else {
            initEchoCapture(root);
        }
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
            } catch (e) {
                console.error('Echo QR error:', e);
            }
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

    // --- РЕЖИМ 2: РАБОЧИЙ ПЕЛЕНГАТОР МАЯКОВ В НАСТОЯЩЕМ ---
    function initPresentRelay(root) {
        root.innerHTML = `
            <div class="terminal-wrapper">
                <div class="main-layout">
                    <div class="radar-area">
                        <canvas id="beaconRadar" width="380" height="380"></canvas>
                    </div>
                    <div class="monitor-panel">
                        <div class="link-stats">
                            <div class="stat-block">
                                <div class="stat-title">UPLINK // SIGNAL-9</div>
                                <div class="stat-row"><span>СТАТУС:</span><span class="ok">LOCKED</span></div>
                                <div class="stat-row"><span>ЗАДЕРЖКА:</span><span>76.2 Ч</span></div>
                                <div class="stat-row"><span>ДИСТАНЦИЯ:</span><span>550 AU</span></div>
                            </div>
                            <div class="stat-block">
                                <div class="stat-title">BEACON // ARCTURUS</div>
                                <div class="stat-row"><span>ЧАСТОТА:</span><span>1420.4 МГц</span></div>
                                <div class="stat-row"><span>АЗИМУТ:</span><span>14h16m</span></div>
                                <div class="stat-row"><span>ДАЛЬНОСТЬ:</span><span>36.72 LY</span></div>
                            </div>
                            <div class="stat-block">
                                <div class="stat-title">ECHO BUFFER</div>
                                <div class="stat-row"><span>КЛЮЧ:</span><span class="ok">VERIFIED</span></div>
                                <div class="stat-row"><span>СИНХРО:</span><span class="ok">ACTIVE</span></div>
                            </div>
                        </div>
                        <div class="log-box" id="logBox"></div>
                    </div>
                </div>
            </div>
        `;

        const logBox = document.getElementById('logBox');
        function addLog(text, type = '') {
            if (!logBox) return;
            const line = document.createElement('div');
            line.className = `log-line ${type}`;
            line.textContent = text;
            logBox.appendChild(line);
            if (logBox.children.length > 14) logBox.removeChild(logBox.firstChild);
        }

        [
            { text: '> RELAY KERNEL v4.1.2 ONLINE', type: 'ok' },
            { text: '> BEACON ARCTURUS: LOCKED', type: 'ok' },
            { text: '> CARRIER: 1420.4 MHz [HI-LINE]', type: '' },
            { text: '> S0 UPLINK: DELAY 76.2h', type: '' },
            { text: '> ECHO SALT: VERIFIED', type: 'ok' },
            { text: '> LISTENING DEEP SPACE...', type: '' }
        ].forEach(m => addLog(m.text, m.type));

        const feed = [
            { text: '> BEACON ARCTURUS: PING 36.72 LY', type: 'ok' },
            { text: '> LGM-1 PULSE: 1.3373s NOMINAL', type: '' },
            { text: '> POLARIS AXIS: ALIGNED', type: '' },
            { text: '> S0 TELEMETRY: CARRIER STABLE', type: 'ok' },
            { text: '> SIRIUS ANTIPODE: STANDBY', type: '' }
        ];
        setInterval(() => {
            const msg = feed[Math.floor(Math.random() * feed.length)];
            addLog(msg.text, msg.type);
        }, 3000);

        const canvas = document.getElementById('beaconRadar');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = 380, H = 380, cx = W / 2, cy = H / 2, maxR = 165;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);

        const beacons = [
            { code: '01 POLARIS',    angle: -Math.PI / 2, dist: 0.55, align: 'left' },
            { code: '02 FORMALHAUT', angle: Math.PI,      dist: 0.42, align: 'right', dy: -8 },
            { code: '03 LGM-1',      angle: 0.55,         dist: 0.88, align: 'right', dy: 12 },
            { code: '04 ARCTURUS',   angle: 0,            dist: 0.48, align: 'left',  dy: -8, active: true },
            { code: '05 SIRIUS',     angle: -2.4,         dist: 0.35, align: 'right' },
            { code: '06 HADAR',      angle: Math.PI / 2,  dist: 0.62, align: 'left' }
        ];

        let sweep = 0;
        function drawRadar() {
            ctx.fillStyle = '#020508';
            ctx.fillRect(0, 0, W, H);

            // Концентрические кольца
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.14)';
            ctx.lineWidth = 1;
            [0.25, 0.5, 0.75, 1].forEach(k => {
                ctx.beginPath();
                ctx.arc(cx, cy, maxR * k, 0, Math.PI * 2);
                ctx.stroke();
            });

            // Оси
            ctx.beginPath();
            ctx.moveTo(cx - maxR, cy); ctx.lineTo(cx + maxR, cy);
            ctx.moveTo(cx, cy - maxR); ctx.lineTo(cx, cy + maxR);
            ctx.stroke();

            // Луч сканирования
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
            grad.addColorStop(0, 'rgba(0, 242, 255, 0.18)');
            grad.addColorStop(1, 'rgba(0, 242, 255, 0.02)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, maxR, sweep - 0.35, sweep);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = 'rgba(0, 242, 255, 0.65)';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(sweep) * maxR, cy + Math.sin(sweep) * maxR);
            ctx.stroke();

            // Центр (Куб)
            ctx.fillStyle = '#00f2ff';
            ctx.beginPath();
            ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
            ctx.fill();

            // Маяки и чёткие подписи
            ctx.lineJoin = 'round';
            beacons.forEach(b => {
                const bx = Math.round(cx + Math.cos(b.angle) * (maxR * b.dist));
                const by = Math.round(cy + Math.sin(b.angle) * (maxR * b.dist));

                ctx.fillStyle = b.active ? '#00ff44' : '#00f2ff';
                ctx.beginPath();
                ctx.arc(bx, by, b.active ? 4.5 : 3, 0, Math.PI * 2);
                ctx.fill();

                const isRight = b.align === 'right';
                const tx = bx + (isRight ? -7 : 7);
                const ty = by + (b.dy !== undefined ? b.dy : 3);

                ctx.font = `${b.active ? 'bold ' : ''}10px "JetBrains Mono", monospace`;
                ctx.textAlign = isRight ? 'right' : 'left';
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#020508';
                ctx.strokeText(b.code, tx, ty);

                ctx.fillStyle = b.active ? '#00ff44' : 'rgba(0, 242, 255, 0.9)';
                ctx.fillText(b.code, tx, ty);
            });
            ctx.textAlign = 'left';

            sweep = (sweep + 0.015) % (Math.PI * 2);
            requestAnimationFrame(drawRadar);
        }

        drawRadar();
    }
})();

