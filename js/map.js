// js/map.js
(function() {

    // Грани куба — lor.md §2, синхронизировано с calibration.js S9_FACES
    const S9_FACE_NAMES = {
        '00': 'LGM-1',
        '01': 'POLARIS',
        '02': 'ARCTURUS',
        '03': 'FORMALHAUT',
        '04': 'HADAR',
        '05': 'SIRIUS',
    };

    // Текущая грань хранится между сессиями. Поворот — window.S9_MAP.rotateFace(dir).
    let CURRENT_FACE = localStorage.getItem('s9_data_current_face') || '00';

    // ===== ГЕОМЕТРИЯ КУБА =====
    // Грани как нормали в системе куба (lor.md §2: 00↔05, 01↔04, 02↔03):
    // 00 — перед, 05 — зад, 01 — верх, 04 — низ, 02 — право, 03 — лево.
    const S9_FACE_VEC = {
        '00': [0, 0, 1], '05': [0, 0, -1],
        '01': [0, 1, 0], '04': [0, -1, 0],
        '02': [1, 0, 0], '03': [-1, 0, 0],
    };
    const OPP_FACE = { '00': '05', '05': '00', '01': '04', '04': '01', '02': '03', '03': '02' };

    // Ориентация куба: не только видимая грань, но и какая сверху —
    // от неё зависят боковые соседи. У куба 24 ориентации, статичной
    // таблицей на 6 граней они не покрываются.
    function defaultTopFor(face) {
        return { '01': '05', '04': '00', '05': '04' }[face] || '01';
    }
    let CURRENT_TOP = localStorage.getItem('s9_data_current_top') || defaultTopFor(CURRENT_FACE);
    // Защита от битой пары (top не может быть самой гранью или её противоположностью).
    if (CURRENT_TOP === CURRENT_FACE || OPP_FACE[CURRENT_TOP] === CURRENT_FACE) {
        CURRENT_TOP = defaultTopFor(CURRENT_FACE);
    }

    // Пустая грань: 9 offline-плиток, связей нет.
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
            node.id === 'archive' ? localStorage.getItem('s9_flag_quest_lang_human') !== 'true' :
            node.id === 'os'      ? localStorage.getItem('s9_flag_quest_archive_fixed') !== 'true' :
            node.id === 'core'    ? localStorage.getItem('s9_flag_quest_os_fixed') !== 'true' :
            false;
        if (hidden) {
            const code = S9_SECTOR_CODES[node.id];
            return isHuman ? `СЕКТОР\n[${code}]` : `SECTOR\n[${code}]`;
        }
        return isHuman ? node.title : (node.rawTitle || node.title);
    }

    // Грани куба (lor.md §2): 00 LGM-1 — текущая карта, 01–05 — созданы пустыми.
    const MAP_FACES = {
        '00': {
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
        '01': { nodes: emptyNodes(), links: [] },
        '02': { nodes: emptyNodes(), links: [] },
        '03': { nodes: emptyNodes(), links: [] },
        '04': { nodes: emptyNodes(), links: [] },
        '05': { nodes: emptyNodes(), links: [] },
    };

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
        return faceId === '00' || localStorage.getItem('s9_flag_face_unlocked_' + faceId) === 'true';
    }

    // Заголовок страницы: имя грани вместо статичного «СЕКТОР 07».
    // Элемент ищем по тексту (разметка шапки может меняться): берём самый короткий
    // заголовочный элемент, содержащий «СИСТЕМА ТОПОЛОГИИ» — он и есть заголовок.
    function updateFaceTitle() {
        const el = document.getElementById('sector-title');
        if (!el) return;
        const name = S9_FACE_NAMES[CURRENT_FACE] || 'СЕКТОР 07';
        if (localStorage.getItem('s9_flag_quest_lang_human') === 'true') {
            el.textContent = 'СИСТЕМА ТОПОЛОГИИ // ' + name;
            el.style.textTransform = '';
        } else {
            el.textContent = 'topology.system // ' + name.toLowerCase();
            el.style.textTransform = 'lowercase';
        }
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
        localStorage.setItem('s9_data_current_face', CURRENT_FACE);
        localStorage.setItem('s9_data_current_top', CURRENT_TOP);
        MAP_DATA = MAP_FACES[CURRENT_FACE];
        buildMap();
        updateFaceTitle();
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
            return localStorage.getItem('s9_flag_quest_lang_human') === 'true' ? 'ONLINE' : 'OFFLINE';
        }

        if (node.type === 'always') return 'ONLINE';

        if (node.type === 'archive') {
            if (localStorage.getItem('s9_flag_quest_lang_human') !== 'true') return 'OFFLINE';
            return localStorage.getItem('s9_flag_quest_archive_fixed') === 'true' ? 'ONLINE' : 'ERROR';
        }

        if (node.id === 'core') {
            const osFixed = localStorage.getItem('s9_flag_quest_os_fixed') === 'true';
            if (!osFixed) return 'OFFLINE'; // Ядро не может быть онлайн, пока ОС не починена

            const isOverheated = localStorage.getItem('s9_flag_temp_core_overheated') === 'true';
            const isFixed = localStorage.getItem('s9_flag_quest_core_fixed') === 'true';

            if (isFixed) return 'ONLINE';
            if (isOverheated) return 'ERROR';
            return 'WARNING'; // Желтый статус (период охлаждения)
        }

        if (node.type === 'os') {
            const isArchiveFixed = localStorage.getItem('s9_flag_quest_archive_fixed') === 'true';
            if (!isArchiveFixed) return 'OFFLINE';
            return localStorage.getItem('s9_flag_quest_os_fixed') === 'true' ? 'ONLINE' : 'ERROR';
        }

        // Проверка флагов для остальных
        if (node.id === 'telemetry') {
            const coreFixed = localStorage.getItem('s9_flag_quest_core_fixed') === 'true';
            if (!coreFixed) return 'OFFLINE'; // Нельзя войти, пока Ядро не починено
            
            const isTelemetryFixed = localStorage.getItem('s9_flag_quest_telemetry_calibrated') === 'true';
            return isTelemetryFixed ? 'ONLINE' : 'ERROR'; // Красный, пока не синхронизировали
        }
        if (node.id === 'edr' && localStorage.getItem('s9_flag_quest_os_fixed') === 'true') return 'ONLINE';
        //if (node.id === 'gateway' && localStorage.getItem('s9_flag_quest_core_unlocked') === 'true') return 'ONLINE';
        
        return 'OFFLINE';
    }
    // Карта всегда видна целиком: масштабируем контейнер 1200x850 под экран.
    // #display центрирует через flex, scale сжимает вокруг центра — сдвигов не будет.
    // Карта всегда видна целиком: масштабируем контейнер 1200x850 под экран.
    // Масштабируем вокруг левого верхнего угла и синхронно сжимаем layout-бокс:
    // без этого контейнер остаётся 1200px в потоке, выпирает за вьюпорт и ломает
    // центрирование (пустая полоса справа + горизонтальный скролл).
    // Карта масштабируется под экран, но плитки не сжимаются ниже минимума.
    // MIN_TILE — минимальная видимая ширина плитки (px): при Mobile-плитке 210px
    // и MIN_TILE=150 видимый размер не опустится ниже 150 (масштаб ~0.714).
    // Если экран уже, чем 1200 * MIN_SCALE — карта перестаёт влезать: включается
    // прокрутка (см. media-блок style.css).
    const MIN_TILE = 150;

    // Карта сжимается под экран целиком: масштаб = меньшее из отношений
    // вьюпорта к размерам сетки 1200x850. Только вниз (до 1), без увеличения.
    // Масштабируем вокруг левого верхнего угла и синхронно сжимаем layout-бокс:
    // без этого контейнер остаётся 1200px в потоке, выпирает за вьюпорт и ломает
    // центрирование (пустая полоса справа + горизонтальный скролл).
    function fitMapToScreen() {
        const cont = document.getElementById('mapContainer');
        if (!cont) return;
        const MAP_W = 1200, MAP_H = 850;
        const vw = document.documentElement.clientWidth;
        const vh = document.documentElement.clientHeight;
        const s = Math.min(1, vw / MAP_W, vh / MAP_H);
        cont.style.transformOrigin = '0 0';
        cont.style.transform = 'scale(' + s + ')';
        cont.style.width = Math.floor(MAP_W * s) + 'px';
        cont.style.height = Math.floor(MAP_H * s) + 'px';
    }


    let wasMobile = window.matchMedia('(max-width: 768px)').matches;
    window.addEventListener('resize', () => {
        const m = window.matchMedia('(max-width: 768px)').matches;
        if (m !== wasMobile) { wasMobile = m; buildMap(); }
        fitMapToScreen();
    });

    function buildMap() {
        const svg = document.getElementById('mapLines');
        const nodesContainer = document.getElementById('mapNodes');
        if (!svg || !nodesContainer) return;
        const isHuman = localStorage.getItem('s9_flag_quest_lang_human') === 'true';

        svg.innerHTML = '';
        nodesContainer.innerHTML = '';

        // Рисуем линии
        MAP_DATA.links.forEach(link => {
            const source = MAP_DATA.nodes.find(n => n.id === link.s);
            const target = MAP_DATA.nodes.find(n => n.id === link.t);
            if (!source || !target) return;

            const sourceStatus = getNodeStatus(source);
            const targetStatus = getNodeStatus(target);
            
            // Логика состояний линии
            let lineClass = 'link-locked'; // По умолчанию тусклая
            let isActive = false;

            // Если хотя бы один узел OFFLINE, линия должна быть тусклой (или скрытой), независимо от ERROR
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

            const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            g.setAttribute('class', lineClass);

            const bgLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            bgLine.setAttribute('x1', source.x); bgLine.setAttribute('y1', source.y);
            bgLine.setAttribute('x2', target.x); bgLine.setAttribute('y2', target.y);
            bgLine.setAttribute('class', 'link-bg');
            g.appendChild(bgLine);

            if (isActive) {
                const flowLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                flowLine.setAttribute('x1', source.x); flowLine.setAttribute('y1', source.y);
                flowLine.setAttribute('x2', target.x); flowLine.setAttribute('y2', target.y);
                flowLine.setAttribute('class', 'link-flow');
                flowLine.style.animationDelay = `${Math.random() * -20}s`;
                g.appendChild(flowLine);
            }
            svg.appendChild(g);
        });

        // Рисуем узлы
        MAP_DATA.nodes.forEach(node => {
            const status = getNodeStatus(node);
            
            let isClickable = (status !== 'OFFLINE' && status !== 'WARNING');
            if (node.id === 'archive' && localStorage.getItem('s9_flag_quest_map_visited') !== 'true') {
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
            
            // ДОБАВЛЯЕМ КЛАСС, ЕСЛИ УЗЕЛ НЕКЛИКАБЕЛЕН
            let cssClass = 'map-node ';
            if (status === 'ONLINE') cssClass += 'unlocked';
            else if (status === 'ERROR') cssClass += 'error-node';
            else if (status === 'WARNING') cssClass += 'warning-node'; /* Добавили желтый статус */
            else cssClass += 'locked'; 
            
            if (!isClickable) cssClass += ' no-pointer'; // <--- ВОТ ЭТА СТРОКА

            el.className = cssClass;
            // ... дальше идет el.innerHTML ...
            el.setAttribute('data-id', node.id);
            el.style.left = `${node.x}px`;
            el.style.top = `${node.y}px`;

            const displayTitle = nodeDisplayTitle(node, isHuman);
            const formattedTitle = displayTitle.replace(/\n/g, '<br>');

            const wordForGlyph = displayTitle.split('\n')[0].replace(/\[.*?\]/g, '').trim();
            const glyphSVG = createSVG(getPath(wordForGlyph));

                    // ... (здесь заканчивается цикл MAP_DATA.nodes.forEach) ...
            
            el.innerHTML = `
                <div class="node-glyph">${glyphSVG}</div>
                <div class="node-title">${formattedTitle}</div>
                <div class="node-status">${status}</div>
            `;
            nodesContainer.appendChild(el);
        }); // <--- КОНЕЦ ЦИКЛА MAP_DATA.nodes.forEach

        // --- Кнопки поворота куба: 4 тонких треугольника по сторонам ---
        // Позиции в системе координат карты (как у узлов), а не за краем контейнера.
        // Отступ стрелок от плиток: считаем от сетки карты, чтобы был одинаковым со всех сторон.
        // Половина плитки зависит от брейкпоинта: 65 (плитка 130px) или 105 (плитка 210px, ≤768px).
        const HALF = window.matchMedia('(max-width: 768px)').matches ? 105 : 65;
        // Края зоны плиток: верх 200-HALF, низ 650+HALF, лево 350-HALF, право 850+HALF.
        const BTN_GAP = 18;                 // отступ от края зоны плиток
        const BTN_GAP_X = 8;                // поправка для повернутых (лево/право): глиф при rotate(90)
                                            // нависает над плиткой другой частью — придвигаем ближе
        const BTN_HW = 55, BTN_HH = 25;     // половины кнопки 110x50
        // Дельты 30/40 у левого/правого якоря — старая подгонка под повернутый глиф, сохранены.
        const FACE_BTNS = {
            up:    { x: 600, y: (200 - HALF) - BTN_GAP - BTN_HH },
            down:  { x: 600, y: (650 + HALF) + BTN_GAP + BTN_HH },
            left:  { x: (350 - HALF) + 30 - BTN_GAP - BTN_GAP_X - BTN_HW, y: 425 },
            right: { x: (850 + HALF) - 40 + BTN_GAP + BTN_GAP_X + BTN_HW, y: 425 },
        };

        ['up', 'down', 'left', 'right'].forEach(dir => {
            const btn = document.createElement('button');
            btn.className = 'face-btn face-btn-' + dir;
            btn.textContent = '\uFE3F'; // U+FE3F, направление — через rotate в CSS

            btn.style.left = FACE_BTNS[dir].x + 'px';
            btn.style.top = FACE_BTNS[dir].y + 'px';

            const target = faceNav()[dir];
            if (target && isFaceUnlocked(target)) {
                btn.onclick = () => rotateFace(dir);
            } else {
                btn.disabled = true;
                btn.classList.add('no-pointer');
            }
            nodesContainer.appendChild(btn);
        });


        // --- Декоративный прямоугольник для Телеметрии ---


        const telemetryNode = MAP_DATA.nodes.find(n => n.id === 'telemetry');
        if (telemetryNode) {
            const decor = document.createElement('div');
            decor.className = 'decor-rect';
            
            // Вычисляем позицию: 
            // От центра Телеметрии (x) отнимаем половину её ширины (65), 
            // отнимаем отступ (5) и отнимаем половину ширины нашего прямоугольника (7).
            const decorX = telemetryNode.x - 65 - 5 - 7;
            const decorY = telemetryNode.y; // Выравниваем по вертикали

            decor.style.left = `${decorX}px`;
            decor.style.top = `${decorY}px`;
            
            nodesContainer.appendChild(decor);
        }
        // ------------------------------------------------

    } // <--- КОНЕЦ ФУНКЦИИ buildMap

    document.addEventListener('DOMContentLoaded', () => { buildMap(); updateFaceTitle(); fitMapToScreen(); });
	
})();
