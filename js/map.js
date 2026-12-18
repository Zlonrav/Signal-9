// js/map.js
(function() {

    // Грани куба — lor.md §2, синхронизировано с calibration.js S9_FACES
    const S9_FACE_NAMES = {
        '01': 'POLARIS',
        '02': 'FORMALHAUT',
        '03': 'LGM-1',
        '04': 'ARCTURUS',
        '05': 'SIRIUS',
        '06': 'HADAR',
    };

    // Текущая грань хранится между сессиями. Поворот — window.S9_MAP.rotateFace(dir).
    let CURRENT_FACE = localStorage.getItem('s9_data_current_face') || '03';

    // ===== ГЕОМЕТРИЯ КУБА =====
	
    // Одноразовая миграция нумерации граней на построчную (западную) схему
//     (function migrateFaceIds() {
//         if (localStorage.getItem('s9_data_face_scheme') === 'west-v2') return;
//         const MAP = { '00': '03', '02': '04', '03': '02', '04': '06' };
        // Сначала читаем все старые значения, потом пишем новые — иначе коллизия 02↔04
//         const unlocked = {};
//         Object.keys(MAP).forEach(old => {
//             const v = localStorage.getItem('s9_flag_face_unlocked_' + old);
//             if (v !== null) unlocked[MAP[old]] = v;
//             localStorage.removeItem('s9_flag_face_unlocked_' + old);
//         });
//         Object.keys(unlocked).forEach(k => localStorage.setItem('s9_flag_face_unlocked_' + k, unlocked[k]));
//         const face = localStorage.getItem('s9_data_current_face');
//         const top = localStorage.getItem('s9_data_current_top');
//         if (face && MAP[face]) localStorage.setItem('s9_data_current_face', MAP[face]);
//         if (top && MAP[top]) localStorage.setItem('s9_data_current_top', MAP[top]);
//         localStorage.setItem('s9_data_face_scheme', 'west-v2');
//     })();
	
    // Грани как нормали в системе куба (lor.md §2: 00↔05, 01↔04, 02↔03):
    // 00 — перед, 05 — зад, 01 — верх, 04 — низ, 02 — право, 03 — лево.
    const S9_FACE_VEC = {
        '03': [0, 0, 1], '05': [0, 0, -1],
        '01': [0, 1, 0], '06': [0, -1, 0],
        '04': [1, 0, 0], '02': [-1, 0, 0],
    };
    const OPP_FACE = { '01': '06', '06': '01', '02': '04', '04': '02', '03': '05', '05': '03' };

    // Ориентация куба: не только видимая грань, но и какая сверху —
    // от неё зависят боковые соседи. У куба 24 ориентации, статичной
    // таблицей на 6 граней они не покрываются.
    function defaultTopFor(face) {
        // Для каждой грани свой корректный верх
        // (для 00 — 01, для 04 — 00, для 05 — 04 и т.д.)
        return { '01': '05', '05': '06', '06': '03' }[face] || '01';
    }
    let CURRENT_TOP = defaultTopFor(CURRENT_FACE); // Принудительно ставим эталонный верх
    localStorage.setItem('s9_data_current_top', CURRENT_TOP); // И сохраняем его

    // Пустая грань: 9 offline-плиток, связей нет.
    // x/y больше не пиксели, а место в сетке 3x3: колонки 350/600/850, ряды 200/425/650.
    // CSS переводит их в grid-линии (см. buildMap), сами значения менять не нужно.
    function emptyNodes() {
        const cells = [
            [350, 200], [600, 200], [850, 200],
            [350, 425], [600, 425], [850, 425],
            [350, 650], [600, 650], [850, 650],
        ];
        return cells.map((c, i) => ({
            id: 'off' + i, title: 'НЕАКТИВНО\n[—]', rawTitle: 'INACTIVE\n[—]', x: c[0], y: c[1], url: '#', type: 'offline'
        }));
    }
    // Обезличенные адреса модулей: имя открывается только после прохождения
    // предыдущего квеста (арка: lang_human → архив → ОС → ядро).
    const S9_SECTOR_CODES = { os: '0x3E', archive: '0x7C', core: '0xB9' };

    function nodeDisplayTitle(node, isHuman) {
        const hidden =
            node.id === 'archive' ? !window.isStageUnlocked('archive') :
            node.id === 'os'      ? !window.isStageUnlocked('os') :
            node.id === 'core'    ? !window.isStageUnlocked('core') :
            false;
        if (hidden) {
            const code = S9_SECTOR_CODES[node.id];
            return isHuman ? `СЕКТОР\n[${code}]` : `SECTOR\n[${code}]`;
        }
        return isHuman ? node.title : (node.rawTitle || node.title);
    }

    // Грани куба (lor.md §2, западная схема): 03 LGM-1 — стартовая карта, остальные — созданы пустыми.
    const MAP_FACES = {
        '03': { // ГРАНЬ 03: LGM-1 (Фронт / Лицевая - Главный Хаб)
            nodes: [
                { id: 'os', title: 'ОПЕРАЦИОННАЯ\nСИСТЕМА', rawTitle: 'OS\nKERNEL', x: 600, y: 200, url: 'os.html', type: 'os' },
                { id: 'hub', title: 'ГЛАВНЫЙ\nХАБ', rawTitle: 'MAIN\nHUB', x: 600, y: 425, url: 'hub.html', type: 'always' },
                { id: 'core', title: 'ЭНЕРГОЯДРО', rawTitle: 'POWER\nCORE', x: 600, y: 650, url: 'core.html', type: 'offline' },

                { id: 'block01', title: 'СЕКТОР\n[0x0A]', rawTitle: 'SECTOR\n[0x0A]', x: 350, y: 200, url: '#', type: 'offline' },
                { id: 'archive', title: 'БАЗА\nДАННЫХ', rawTitle: 'DATA\nBASE', x: 350, y: 425, url: 'archive.html', type: 'archive' },
                { id: 'block02', title: 'СЕКТОР\n[0xF1]', rawTitle: 'SECTOR\n[0xF1]', x: 350, y: 650, url: '#', type: 'offline' },

                { id: 'sector00', title: 'СЕКТОР\n[0x00]', rawTitle: 'SECTOR\n[0x00]', x: 850, y: 200, url: '#', type: 'offline' },
                { id: 'tools', title: 'ИНЖЕНЕРНЫЙ\nТЕРМИНАЛ', rawTitle: 'ENG\nTERMINAL', x: 850, y: 425, url: 'tools.html', type: 'always' },
                { id: 'sectorff', title: 'СЕКТОР\n[0xFF]', rawTitle: 'SECTOR\n[0xFF]', x: 850, y: 650, url: '#', type: 'offline' },
            ],
            links: [
                { s: 'hub', t: 'os' }, { s: 'hub', t: 'tools' },
                { s: 'hub', t: 'core' }, { s: 'hub', t: 'archive' },
            ]
        },

        '01': { // ГРАНЬ 01: POLARIS (Верхняя грань) — модуль Телеметрии
            nodes: [
                ...emptyNodes().filter(n => n.x !== 600 || n.y !== 425), 
                { id: 'telemetry', title: 'МОДУЛЬ\nТЕЛЕМЕТРИИ', rawTitle: 'TELEMETRY\nMODULE', x: 600, y: 425, url: 'telemetry.html', type: 'offline' }
            ],
            links: [],
        },

        '02': { nodes: emptyNodes(), links: [] }, // ГРАНЬ 02: FORMALHAUT (Левая грань)

        '04': { // ГРАНЬ 04: ARCTURUS (Правая грань) — Ретранслятор
            nodes: [
                ...emptyNodes().filter(n => n.x !== 600 || n.y !== 425),
                { id: 'relay', title: 'РЕТРАНСЛЯТОР', rawTitle: 'RELAY', x: 600, y: 425, url: 'relay.html', type: 'offline' }
            ],
            links: [],
        },

        '05': { nodes: emptyNodes(), links: [] }, // ГРАНЬ 05: SIRIUS (Задняя грань)

        '06': { // ГРАНЬ 06: HADAR (Нижняя грань) — сектор EDR
            nodes: [
                ...emptyNodes().filter(n => n.x !== 600 || n.y !== 425),
                { id: 'edr', title: 'СЕКТОР\nEDR', rawTitle: 'EDR\nSECTOR', x: 600, y: 425, url: 'edr.html', type: 'always' }
            ],
            links: [],
        },
    };

    // Экспорт данных и логики обезличивания для megamap.html
    window.S9_MAP_FACES = MAP_FACES;
    window.S9_NODE_DISPLAY = nodeDisplayTitle;
    window.S9_FACE_NAMES = S9_FACE_NAMES;
    window.S9_NODE_STATUS = getNodeStatus;

    // Активная грань: buildMap и getNodeStatus работают с MAP_DATA без изменений.
    let MAP_DATA = MAP_FACES[CURRENT_FACE];



    // ===== МЕХАНИКА ГРАНЕЙ =====
    // Кнопка = поворот куба на 90° в сторону: после поворота видимой становится грань, которая была в ту сторону.
    // Раскладка: 00 спереди, 01 сверху, 04 снизу, 02 справа, 03 слева, 05 сзади (за 00 — двойной поворот).
    // Сходится с lor.md §2: 00↔05 (исток), 01↔04 (ось), 02↔03 (стражи).
    function faceOfVec(v) {
        return Object.keys(S9_FACE_VEC).find(f =>
            S9_FACE_VEC[f][0] === v[0] && S9_FACE_VEC[f][1] === v[1] && S9_FACE_VEC[f][2] === v[2]);
    }
    function crossVec(a, b) {
        return [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
    }

    // Соседи видимой грани при текущей ориентации (front, top).
    function faceNav() {
        const F = S9_FACE_VEC[CURRENT_FACE], T = S9_FACE_VEC[CURRENT_TOP];
        return {
            up: CURRENT_TOP,
            down: OPP_FACE[CURRENT_TOP],
            right: faceOfVec(crossVec(T, F)),
            left: faceOfVec(crossVec(F, T)),
        };
    }

    function isFaceUnlocked(faceId) {
        return faceId === '03' || localStorage.getItem('s9_flag_face_unlocked_' + faceId) === 'true';
    }

	// Заголовок страницы: имя грани вместо статичного «СЕКТОР 07».
	function updateFaceTitle() {
		const page = location.pathname.split('/').pop() || 'index.html'; // работает только на index.html
		if (page !== 'index.html') return;
		const el = document.getElementById('sector-title');
		if (!el) return;
		const human = localStorage.getItem('s9_flag_quest_lang_human') === 'true';
		const name = S9_FACE_NAMES[CURRENT_FACE] || 'ADV';
		el.innerHTML = human
			? '<span class="title-full">СИСТЕМА ТОПОЛОГИИ</span><span class="title-short">ТОПОЛОГИЯ</span><span class="title-code"> // </span>' + name
			: '<span class="title-full">topology.system</span><span class="title-short">topology</span><span class="title-code"> // </span>' + name.toLowerCase();
		el.style.textTransform = human ? '' : 'lowercase';
	}

    function setFace(faceId) {
        if (!MAP_FACES[faceId]) return;
        localStorage.setItem('s9_data_current_face', faceId);
        CURRENT_FACE = faceId;
        MAP_DATA = MAP_FACES[CURRENT_FACE];
        buildMap();
        updateFaceTitle();
    }

    // Поворот в сторону: dir = 'up' | 'down' | 'left' | 'right'.
    // Если целевая грань закрыта — перехода нет.
    function rotateFace(dir) {
        const target = faceNav()[dir];
        if (!target || !isFaceUnlocked(target)) return;
        if (dir === 'right') CURRENT_FACE = faceNav().right;   // верх не меняется
        if (dir === 'left')  CURRENT_FACE = faceNav().left;    // верх не меняется
        if (dir === 'up')    { const old = CURRENT_FACE; CURRENT_FACE = CURRENT_TOP; CURRENT_TOP = OPP_FACE[old]; }
        if (dir === 'down')  { const old = CURRENT_TOP; CURRENT_TOP = CURRENT_FACE; CURRENT_FACE = OPP_FACE[old]; }
        
        // Защита от "застревания": если верх стал некорректным, сбрасываем его
        if (CURRENT_TOP === CURRENT_FACE || OPP_FACE[CURRENT_TOP] === CURRENT_FACE || !S9_FACE_VEC[CURRENT_TOP]) {
            CURRENT_TOP = defaultTopFor(CURRENT_FACE);
        }

        localStorage.setItem('s9_data_current_face', CURRENT_FACE);
        localStorage.setItem('s9_data_current_top', CURRENT_TOP);
        MAP_DATA = MAP_FACES[CURRENT_FACE];
        buildMap();
        updateFaceTitle();

        // Запускаем мигание диода (с небольшой задержкой, чтобы не совпадало с перерисовкой)
        flashFaceDiode(CURRENT_FACE);
    }

    // Мигание диода количеством вспышек, равным номеру грани (00 = 6)
    function flashFaceDiode(faceId) {
        // Мигает теперь сама кнопка, а не иконка
        const btn = document.getElementById('audio-toggle');
        const icon = document.getElementById('audio-status-icon');
        if (!btn || !icon) return;

        // Построчная нумерация: 01 = 1 миг, ..., 06 = 6 мигов
        let flashCount = parseInt(faceId, 10);
        if (!flashCount || flashCount < 1 || flashCount > 6) flashCount = 1;

        // Сбрасываем предыдущие таймеры
        if (window._faceFlashTimeout) clearTimeout(window._faceFlashTimeout);

        // Определяем класс в зависимости от состояния звука
        const isAudioOn = !window.isMuted && !!window.audioCtx;
        const flashClass = isAudioOn ? 'face-flash-green' : 'face-flash-neon';

        btn.classList.remove('face-flash-green', 'face-flash-neon');
        void btn.offsetWidth;

        if (flashCount > 0) {
            let current = 0;
            const doFlash = () => {
                btn.classList.remove('face-flash-green', 'face-flash-neon');
                void btn.offsetWidth;
                btn.classList.add(flashClass);

                // Ненавязчивый писк при каждом миге (если звук включен)
                if (isAudioOn && window.audioCtx) {
                    try {
                        const osc = window.audioCtx.createOscillator();
                        const gain = window.audioCtx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(600, window.audioCtx.currentTime);
                        gain.gain.setValueAtTime(0.02, window.audioCtx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.0001, window.audioCtx.currentTime + 0.15);
                        osc.connect(gain).connect(window.audioCtx.destination);
                        osc.start();
                        osc.stop(window.audioCtx.currentTime + 0.15);
                    } catch(e) {}
                }

                current++;
                if (current < flashCount) {
                    window._faceFlashTimeout = setTimeout(doFlash, 500); // Пауза 800мс для четкости
                }
            };
            // Первая вспышка с задержкой после анимации перехода
            window._faceFlashTimeout = setTimeout(doFlash, 400);
        }
    }

    // Триггер открытия: вызывает будущий квест (сейчас ниоткуда не вызывается).
    // После установки флага карта перерисовывается: кнопки поворота подхватывают новые цели.
    function unlockFace(faceId) {
        if (MAP_FACES[faceId]) {
            localStorage.setItem('s9_flag_face_unlocked_' + faceId, 'true');
            buildMap();
        }
    }

    window.S9_MAP = { setFace, isFaceUnlocked, rotateFace, unlockFace };

    function getNodeStatus(node) {

        // Инженерный терминал не отвечает до починки переводчика
        if (node.id === 'tools') {
            return window.isStageUnlocked('map') ? 'ONLINE' : 'OFFLINE';
        }

        if (node.type === 'always') return 'ONLINE';

        if (node.type === 'archive') {
            if (!window.isStageUnlocked('archive')) return 'OFFLINE';
            return localStorage.getItem('s9_flag_quest_archive_fixed') === 'true' ? 'ONLINE' : 'ERROR';
        }

        if (node.id === 'core') {
            if (!window.isStageUnlocked('core')) return 'OFFLINE';

            const isOverheated = localStorage.getItem('s9_flag_temp_core_overheated') === 'true';
            const isFixed = localStorage.getItem('s9_flag_quest_core_fixed') === 'true';

            if (isFixed) return 'ONLINE';
            if (isOverheated) return 'ERROR';
            return 'WARNING'; // Желтый статус (период охлаждения)
        }

        if (node.type === 'os') {
            if (!window.isStageUnlocked('os')) return 'OFFLINE';
            return localStorage.getItem('s9_flag_quest_os_fixed') === 'true' ? 'ONLINE' : 'ERROR';
        }

        // Проверка флагов для остальных
        if (node.id === 'telemetry') {
            if (!window.isStageUnlocked('telemetry')) return 'OFFLINE';

            const isTelemetryFixed = localStorage.getItem('s9_flag_quest_telemetry_calibrated') === 'true';
            return isTelemetryFixed ? 'ONLINE' : 'ERROR'; // Красный, пока не синхронизировали
        }
        if (node.id === 'edr') {
    // EDR доступен, если ОС взломана (верификация пройдена), но ещё не починена,
    // либо если есть активный триггер EDR.
    const isTriggered = localStorage.getItem('s9_flag_temp_edr_os_trigger') === 'true' || localStorage.getItem('s9_flag_temp_edr_gateway_trigger') === 'true';
    if (window.isStageUnlocked('edr') || isTriggered || localStorage.getItem('s9_flag_quest_edr_os_passed') === 'true' || localStorage.getItem('s9_flag_quest_edr_gateway_passed') === 'true') {
        return localStorage.getItem('s9_flag_quest_edr_os_passed') === 'true' ? 'ONLINE' : 'ERROR';
    }
    return 'OFFLINE';
}

        if (node.id === 'relay') {
            if (!window.isStageUnlocked('salt')) return 'OFFLINE';
            if (localStorage.getItem('s9_flag_quest_salt_found') === 'true') {
                return localStorage.getItem('s9_flag_quest_relay_fixed') === 'true' ? 'ONLINE' : 'ERROR';
            }
            const offsetMs = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10);
            const bells = isNaN(offsetMs) ? 0 : Math.round(offsetMs / 1337.3);
            return bells === -33 ? 'ONLINE' : 'OFFLINE';
        }

        return 'OFFLINE';
    }

    // Масштаб карты под экран.
    // ≤1080px: размером управляет CSS (медиа-блок в style.css) — инлайн-масштаб
    // здесь вреден: он умножится на CSS-масштаб и даст двойное сжатие/расползание.
    // >1080px: контейнер жмётся до сетки (fit-content), масштаб считаем от его
    // фактического размера, а не от фиксированных констант.
    function fitMapToScreen() {
        const cont = document.getElementById('mapContainer');
        if (!cont) return;
        if (window.matchMedia('(max-width: 1080px)').matches) {
            cont.style.transform = '';
            cont.style.transformOrigin = '';
            return;
        }
        const w = cont.offsetWidth || 1;
        const h = cont.offsetHeight || 1;
        const s = Math.min(1, window.innerWidth / w, window.innerHeight / h);
        cont.style.transformOrigin = 'center center';
        cont.style.transform = 'scale(' + s + ')';
    }

    // Перестраиваем всегда: линии и декор привязаны к фактической раскладке,
    // при изменении размера плиток (брейкпоинты CSS) координаты пересчитываются.
    window.addEventListener('resize', () => { buildMap(); fitMapToScreen(); });

    function buildMap() {
        const svg = document.getElementById('mapLines');
        const nodesContainer = document.getElementById('mapNodes');
        if (!svg || !nodesContainer) return;
        const isHuman = localStorage.getItem('s9_flag_quest_lang_human') === 'true';

        svg.innerHTML = '';
        nodesContainer.innerHTML = '';

        // Позиция в сетке 3x3 из координат данных: колонки 350/600/850, ряды 200/425/650.
        // В разметке сетка 5x5: плитки в колонках/рядах 2–4, крайние треки — под стрелки.
        const col = x => Math.round((x - 350) / 250) + 1;
        const row = y => Math.round((y - 200) / 225) + 1;

        // --- 1. Узлы: позицию задаёт CSS-сетка ---
        const nodeEls = {};
        MAP_DATA.nodes.forEach(node => {
            const status = getNodeStatus(node);

            let isClickable = (status !== 'OFFLINE' && status !== 'WARNING');
            if (node.id === 'archive' && !window.isStageUnlocked('archive')) {
                isClickable = false;
            }

            const el = document.createElement(isClickable ? 'a' : 'div');
            if (isClickable) {
                if (node.id === 'gateway') {
                    // Если шлюз разблокирован, проверяем пройден ли EDR
                    if (localStorage.getItem('s9_flag_quest_edr_gateway_passed') === 'true') {
                        el.href = 'gateway.html';
                    } else {
                        // Если не пройден - ставим триггер и ведем на взлом
                        el.onclick = (e) => {
                            e.preventDefault();
                            localStorage.setItem('s9_flag_temp_edr_gateway_trigger', 'true');
                            window.location.href = 'edr.html';
                        };
                    }
                } else {
                    el.href = node.url;
                }
            }

            let cssClass = 'map-node ';
            if (status === 'ONLINE') cssClass += 'unlocked';
            else if (status === 'ERROR') cssClass += 'error-node';
            else if (status === 'WARNING') cssClass += 'warning-node';
            else cssClass += 'locked';

            if (!isClickable) cssClass += ' no-pointer';

            el.className = cssClass;
            el.setAttribute('data-id', node.id);
            el.style.gridColumn = String(col(node.x) + 1);
            el.style.gridRow = String(row(node.y) + 1);

            const displayTitle = nodeDisplayTitle(node, isHuman);
            const formattedTitle = displayTitle.replace(/\n/g, '<br>');

            const wordForGlyph = displayTitle.split('\n')[0].replace(/\[.*?\]/g, '').trim();
            const glyphSVG = createSVG(getPath(wordForGlyph));

            el.innerHTML = `
                <div class="node-glyph">${glyphSVG}</div>
                <div class="node-title">${formattedTitle}</div>
                <div class="node-status">${status}</div>
            `;
            nodesContainer.appendChild(el);
            nodeEls[node.id] = el;
        });

        // --- 2. Линии: координаты берём из фактической раскладки сетки ---
        // Центр плитки относительно #mapNodes (offsetParent — сам контейнер).
        // Так линии всегда следуют за плитками при любом размере и брейкпоинте.
        const center = id => {
            const el = nodeEls[id];
            return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 };
        };
        MAP_DATA.links.forEach(link => {
            const source = MAP_DATA.nodes.find(n => n.id === link.s);
            const target = MAP_DATA.nodes.find(n => n.id === link.t);
            if (!source || !target) return;

            const sourceStatus = getNodeStatus(source);
            const targetStatus = getNodeStatus(target);

            // Логика состояний линии
            let lineClass = 'link-locked'; // По умолчанию тусклая
            let isActive = false;

            // Если хотя бы один узел OFFLINE, линия должна быть тусклой, независимо от ERROR
            if (sourceStatus === 'OFFLINE' || targetStatus === 'OFFLINE') {
                lineClass = 'link-locked';
                isActive = false;
            } else if (sourceStatus === 'ERROR' || targetStatus === 'ERROR') {
                lineClass = 'link-error';
                isActive = true;
            } else if (sourceStatus === 'ONLINE' && targetStatus === 'ONLINE') {
                lineClass = 'link-active';
                isActive = true;
            } else if (sourceStatus === 'WARNING' || targetStatus === 'WARNING') {
                lineClass = 'link-locked'; // Или можно сделать желтую линию, если хочешь
                isActive = true;
            }

            const a = center(source.id), b = center(target.id);

            const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('class', lineClass);

            const bgLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            bgLine.setAttribute('x1', a.x); bgLine.setAttribute('y1', a.y);
            bgLine.setAttribute('x2', b.x); bgLine.setAttribute('y2', b.y);
            bgLine.setAttribute('class', 'link-bg');
            g.appendChild(bgLine);

            if (isActive) {
                const flowLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                flowLine.setAttribute('x1', a.x); flowLine.setAttribute('y1', a.y);
                flowLine.setAttribute('x2', b.x); flowLine.setAttribute('y2', b.y);
                flowLine.setAttribute('class', 'link-flow');
                flowLine.style.animationDelay = `${Math.random() * -20}s`;
                g.appendChild(flowLine);
            }
            svg.appendChild(g);
        });

        // --- 3. Кнопки поворота куба: 4 стрелки в крайних клетках сетки 5x5 ---
        // Крайние треки сетки нулевые: стрелка центрируется на линии зазора,
        // расстояние до плитки определяет сам gap (см. --gap-col/--gap-row в CSS).
        const FACE_CELLS = { up: [3, 1], down: [3, 5], left: [1, 3], right: [5, 3] };
        ['up', 'down', 'left', 'right'].forEach(dir => {
            const btn = document.createElement('button');
            btn.className = 'face-btn face-btn-' + dir;
            btn.textContent = '\uFE3F'; // U+FE3F, направление — через rotate в CSS

            btn.style.gridColumn = String(FACE_CELLS[dir][0]);
            btn.style.gridRow = String(FACE_CELLS[dir][1]);

            const target = faceNav()[dir];
            if (target && isFaceUnlocked(target)) {
                btn.onclick = () => rotateFace(dir);
            } else {
                btn.disabled = true;
                btn.classList.add('no-pointer');
            }
            nodesContainer.appendChild(btn);
        });
    }

    document.addEventListener('DOMContentLoaded', () => { buildMap(); updateFaceTitle(); fitMapToScreen(); });
    // Размеры окна в заглушке «отказ видеоканала»: обновляются live при ресайзе.
})();