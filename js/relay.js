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

    // --- РЕЖИМ 2: РАБОЧИЙ РЕТРАНСЛЯТОР В НАСТОЯЩЕМ (D3: ТРАКТ + СПЕКТР IN/OUT) ---
    function initPresentRelay(root) {
        root.innerHTML = `
            <div class="terminal-wrapper">
                <div class="main-layout">
                    <div class="radar-area">
                        <canvas id="relaySpectrum" width="380" height="380"></canvas>
                    </div>
                    <div class="monitor-panel">
                        <div class="link-stats">
                            <div class="stat-block">
                                <div class="stat-title">RX // SIGNAL-8</div>
                                <div class="stat-row"><span>СТАТУС:</span><span class="ok">LOCKED</span></div>
                                <div class="stat-row"><span>ЧАСТОТА:</span><span>1420.4 МГц</span></div>
                                <div class="stat-row"><span>ДАЛЬНОСТЬ:</span><span>36.72 LY</span></div>
                            </div>
                            <div class="stat-block">
                                <div class="stat-title">TX // SIGNAL-10</div>
                                <div class="stat-row"><span>СТАТУС:</span><span class="ok">LOCKED</span></div>
                                <div class="stat-row"><span>УСИЛЕНИЕ:</span><span>+38.4 дБ</span></div>
                                <div class="stat-row"><span>ДИСТАНЦИЯ:</span><span>550 AU</span></div>
                            </div>
                            <div class="stat-block">
                                <div class="stat-title">RELAY // STATUS</div>
                                <div class="stat-row"><span>КСВ:</span><span class="ok">1.08</span></div>
                                <div class="stat-row"><span>SNR:</span><span class="ok">31.6 дБ</span></div>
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
            { text: '> RX: SIGNAL-8 // LOCKED', type: 'ok' },
            { text: '> TX: SIGNAL-10 // LOCKED', type: 'ok' },
            { text: '> CARRIER: 1420.4 MHz [HI-LINE]', type: '' },
            { text: '> GAIN: +38.4 dB // NOMINAL', type: '' },
            { text: '> STREAM: ACTIVE', type: 'ok' }
        ].forEach(m => addLog(m.text, m.type));

        const feed = [
            { text: '> PACKET TX: #04821', type: 'ok' },
            { text: '> PACKET TX: #04822', type: 'ok' },
            { text: '> VSWR: 1.08 // NOMINAL', type: '' },
            { text: '> SNR: 31.6 dB', type: '' },
            { text: '> CARRIER LOCK: 1420.4 MHz', type: 'ok' }
        ];
        setInterval(() => {
            const msg = feed[Math.floor(Math.random() * feed.length)];
            addLog(msg.text, msg.type);
        }, 3000);

        const canvas = document.getElementById('relaySpectrum');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = 380, H = 380;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);

        function draw(t) {
            // Фон + бледная сетка
            ctx.fillStyle = '#020508';
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.05)';
            ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            // Статус сверху
            const pulse = (Math.sin(t * 1.4) + 1) / 2;
            ctx.fillStyle = `rgba(0, 255, 68, ${0.5 + pulse * 0.5})`;
            ctx.shadowColor = '#00ff44'; ctx.shadowBlur = 4;
            ctx.beginPath(); ctx.arc(24, 14, 3, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            ctx.font = '9px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(0, 255, 68, 0.85)';
            ctx.textAlign = 'left';
            ctx.fillText('ПЕРЕДАЧА АКТИВНА', 34, 17);

            // Тракт (компактный, 5 блоков)
            const blocks = [
                { id: 'RX',  color: '#00f2ff' },
                { id: 'AMP', color: '#00f2ff' },
                { id: 'RLY', color: '#ffaa00' },
                { id: 'AMP', color: '#00ff44' },
                { id: 'TX',  color: '#00ff44' }
            ];
            const gap = 10;
            const bw = (348 - gap * 4) / 5;
            const bh = 38;
            const ty = 26;

            blocks.forEach((b, i) => {
                const bx = 16 + i * (bw + gap);
                ctx.fillStyle = 'rgba(4, 16, 24, 0.9)';
                ctx.strokeStyle = b.color;
                ctx.lineWidth = 1.4;
                ctx.beginPath(); ctx.rect(bx, ty, bw, bh); ctx.fill(); ctx.stroke();

                ctx.font = '10px "JetBrains Mono", monospace';
                ctx.fillStyle = b.color;
                ctx.textAlign = 'center';
                ctx.fillText(b.id, bx + bw / 2, ty + bh / 2 + 4);

                const p = (Math.sin(t * 1.2 + i * 0.5) + 1) / 2;
                ctx.globalAlpha = p > 0.35 ? 1 : 0.2;
                ctx.fillStyle = b.color;
                ctx.shadowColor = b.color; ctx.shadowBlur = p > 0.35 ? 6 : 0;
                ctx.beginPath(); ctx.arc(bx + 8, ty + 8, 2.2, 0, Math.PI * 2); ctx.fill();
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 1;

                if (i < blocks.length - 1) {
                    const lx1 = bx + bw, lx2 = bx + bw + gap, ly = ty + bh / 2;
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

            // Рамка спектра
            const fx = 16, fy = 72, fw = 348, fh = 298;
            ctx.fillStyle = 'rgba(4, 16, 24, 0.9)';
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.55)';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.fill(); ctx.stroke();

            // Внутренняя сетка
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.08)';
            ctx.lineWidth = 1;
            for (let gx = fx + 20; gx < fx + fw; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); ctx.stroke(); }
            for (let gy = fy + 20; gy < fy + fh; gy += 20) { ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke(); }

            // Область графика
            const padL = 40, padR = 8, padT = 16, padB = 30;
            const ex = fx + padL;
            const ew = fw - padL - padR;
            const ey = fy + padT;
            const eh = fh - padT - padB;
            const baseY = ey + eh;

            // Ось Y (дБ)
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

            // Ось X (МГц)
            ctx.strokeStyle = 'rgba(0, 242, 255, 0.4)';
            ctx.beginPath(); ctx.moveTo(ex, baseY); ctx.lineTo(ex + ew, baseY); ctx.stroke();
            for (let i = 0; i <= 10; i++) {
                const sx = ex + (i / 10) * ew;
                ctx.beginPath(); ctx.moveTo(sx, baseY); ctx.lineTo(sx, baseY + 5); ctx.stroke();
                if (i % 2 === 0) {
                    const freq = 1418 + i * 0.5;
                    ctx.font = '7px "JetBrains Mono", monospace';
                    ctx.fillStyle = 'rgba(0, 242, 255, 0.55)';
                    ctx.textAlign = 'center';
                    ctx.fillText(freq.toFixed(1), sx, baseY + 15);
                }
            }
            ctx.textAlign = 'right';
            ctx.fillText('MHz', ex + ew, baseY + 26);

            // Спектр (60 столбцов)
            const bars = 60;
            const barW = ew / bars;
            const center = bars / 2;

            // IN (тусклый, синий)
            for (let i = 0; i < bars; i++) {
                const d = Math.abs(i - center);
                let amp = 0.04;
                if (d < 1.2) amp = 0.55;
                else if (d < 5) amp = 0.3 + Math.sin(i * 0.9 + t) * 0.04;
                else if (d < 11) amp = 0.12 + Math.sin(i * 1.3 + t * 0.5) * 0.03;
                amp = Math.max(0.02, Math.min(1, amp));
                const barH = amp * eh * 0.5;
                const bx = ex + i * barW;
                ctx.fillStyle = d < 1.2 ? 'rgba(0, 242, 255, 0.75)' : (d < 5 ? 'rgba(0, 242, 255, 0.45)' : 'rgba(0, 242, 255, 0.15)');
                ctx.fillRect(bx, baseY - barH, barW - 1, barH);
            }

            // OUT (яркий, зелёный, поверх IN)
            for (let i = 0; i < bars; i++) {
                const d = Math.abs(i - center);
                let amp = 0.04;
                if (d < 1.2) amp = 0.95;
                else if (d < 5) amp = 0.5 + Math.sin(i * 0.9 + t) * 0.06;
                else if (d < 11) amp = 0.18 + Math.sin(i * 1.3 + t * 0.5) * 0.04;
                amp += (Math.random() - 0.5) * 0.02;
                amp = Math.max(0.02, Math.min(1, amp));
                const barH = amp * eh;
                const bx = ex + i * barW;
                ctx.fillStyle = d < 1.2 ? '#00ff44' : (d < 5 ? '#00f2ff' : (d < 11 ? 'rgba(0, 242, 255, 0.45)' : 'rgba(0, 242, 255, 0.18)'));
                ctx.fillRect(bx, baseY - barH, barW - 1, barH);
            }

            // Пик несущей
            const peakX = ex + center * barW;
            ctx.strokeStyle = 'rgba(0, 255, 68, 0.55)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(peakX, ey); ctx.lineTo(peakX, baseY); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '9px "JetBrains Mono", monospace';
            ctx.fillStyle = '#00ff44';
            ctx.textAlign = 'center';
            ctx.fillText('1420.4 MHz', peakX, ey - 5);

            // Легенда IN / OUT
            ctx.font = '8px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(0, 242, 255, 0.75)';
            ctx.fillRect(ex + 4, ey + 6, 10, 5);
            ctx.textAlign = 'left';
            ctx.fillText('IN', ex + 18, ey + 12);
            ctx.fillStyle = '#00ff44';
            ctx.fillRect(ex + 44, ey + 6, 10, 5);
            ctx.fillText('OUT', ex + 58, ey + 12);
        }

        let t = 0;
        function loop() {
            draw(t);
            t += 0.012;
            requestAnimationFrame(loop);
        }
        loop();
    }
})();