// js/stages.js — КАРТА ПРОХОЖДЕНИЯ ИГРЫ.
const S9_STAGES = [
// ============================================================
// ЭТАП: login — Вход в систему
// Игрок: генерирует графический ключ (слово ТРАССИТ) в Терминале,
//        вводит его на экране авторизации.
// Ставит: s9_flag_quest_access_granted
// Открывает: узлы hub, map, tools на карте
// ============================================================
    {
        id: 'login',
        title: 'Вход в систему',
        journal: [],
        journalByPage: {},
        resetKeys: ['s9_flag_quest_access_granted'],
        ownKeys: ['s9_flag_quest_access_granted']
    },
// ============================================================
// ЭТАП: map — Карта топологии и языковой модуль
// Игрок: читает журнал на карте, восстанавливает переводчик
//        (system --lang human в консоли хаба).
// Ставит: s9_flag_quest_map_visited, s9_flag_quest_lang_human
// Открывает: узел archive на карте
// ============================================================
    {
        id: 'map',
        title: 'Карта топологии и языковой модуль',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "КАРТА СТАНЦИИ УСПЕШНО РАЗВЕРНУТА. ОБНАРУЖЕНЫ МНОЖЕСТВЕННЫЕ ОТКЛЮЧЕНИЯ СЕКТОРОВ." },
            { q: "> СКАНИРОВАНИЕ", a: "<cmd>count</cmd> МОДУЛЕЙ OFFLINE. СВЯЗЬ ПОТЕРЯНА. ДАННЫЕ ОТСУТСТВУЮТ." },
            { q: "> ИНФОРМАЦИЯ", a: "БАЗА ДАННЫХ. СТАТУС: ERROR." },
            { q: "> ДИАГНОСТИКА", a: "БУФЕР ПАМЯТИ ПЕРЕПОЛНЕН. АВТОСОХРАНЕНИЕ НЕДОСТУПНО. ЗАПИСЬ НОВЫХ ТРАССИТОВ НЕВОЗМОЖНА." },
            { q: "> АЛГОРИТМ", a: "ДЛЯ ВОССТАНОВЛЕНИЯ ПАМЯТИ ТРЕБУЕТСЯ РУЧНАЯ КАЛИБРОВКА. ДЛЯ ПЕРЕХОДА В АРХИВ ВВЕДИТЕ <cmd>archive</cmd> В КОНСОЛИ." }
        ],
        journalByPage: {
            'hub.html': {
                'default': [
                    { q: "> hub.uplink --sync", a: "UPLINK: OK // NODE LGM-1 // BANDWIDTH 64k" },
                    { q: "> processor --diag", a: "Traceback (most recent call last):\n  File \"&lt;string&gt;\", line 1, in &lt;module&gt;\nSyntaxError: command_processor corrupted" },
                    { q: "> stream --decode", a: "FAILED: output unrecognized // language protocol missing" },
                    { q: "> [SYSTEM] DIAGNOSTIC", a: "Translator module required. Run console: <cmd>system --help</cmd>" }
                ],
                'human': [
                    { q: "> СТАТУС СИСТЕМЫ", a: "ТЕКУЩИЙ РЕЖИМ: НЕСТАБИЛЬНЫЙ. ОСНОВНАЯ ЗАДАЧА — РАСШИФРОВКА И ТРАНСЛЯЦИЯ ДАННЫХ." },
                    { q: "> СТАТУС ПРИЁМА СИГНАЛА", a: "ДЕШИФРОВКА ВХОДЯЩЕГО ПОТОКА ЗАПУЩЕНА. ИСТОЧНИК СИГНАЛА НЕИЗВЕСТЕН. ГЕНЕРАЦИЯ ТРАССИТОВ КАЖДЫЙ 128 СЕКУНД." },
                    { q: "> ДИАГНОСТИКА ПАМЯТИ", a: "ВНИМАНИЕ. ОБНАРУЖЕНА ПОТЕРЯ СВЯЗИ С УДАЛЕННЫМ МОДУЛЕМ ПАМЯТИ. БУФЕР АРХИВА НЕДОСТУПЕН. ЗАПИСЬ ДАННЫХ НЕВОЗМОЖНА." },
                    { q: "> АЛГОРИТМ", a: "ДЛЯ ВОССТАНОВЛЕНИЯ ДОСТУПА К МОДУЛЯМ СТАНЦИИ ОТКРОЙТЕ КАРТУ ТОПОЛОГИИ. КОМАНДА <cmd>map</cmd>" }
                ]
            }
        },
        resetKeys: ['s9_flag_quest_map_visited', 's9_flag_quest_lang_human'],
        ownKeys: ['s9_flag_quest_map_visited', 's9_flag_quest_lang_human']
    },
// ============================================================
// ЭТАП: archive — Архив
// Игрок: калибрует буфер памяти в Инженерном терминале (5 глифов),
//        затем ждёт 2 цикла дешифровки в Архиве.
// Ставит: s9_flag_quest_archive_calibrated, s9_flag_quest_archive_fixed,
//         s9_flag_tech_read_success_tools, глифы ХАБ/ГЛИФ/ПУЛЬТ/СЕРВЕР/КОНСОЛЬ
// Открывает: узел os на карте
// ============================================================
    {
        id: 'archive',
        title: 'Архив',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "КАРТА СТАНЦИИ УСПЕШНО РАЗВЕРНУТА. ОБНАРУЖЕНЫ МНОЖЕСТВЕННЫЕ ОТКЛЮЧЕНИЯ СЕКТОРОВ." },
            { q: "> СКАНИРОВАНИЕ", a: "<cmd>count</cmd> МОДУЛЕЙ OFFLINE. СВЯЗЬ ПОТЕРЯНА. ДАННЫЕ ОТСУТСТВУЮТ." },
            { q: "> ИНФОРМАЦИЯ", a: "БАЗА ДАННЫХ. СТАТУС: ERROR." },
            { q: "> ДИАГНОСТИКА", a: "БУФЕР ПАМЯТИ ПЕРЕПОЛНЕН. АВТОСОХРАНЕНИЕ НЕДОСТУПНО. ЗАПИСЬ НОВЫХ ТРАССИТОВ НЕВОЗМОЖНА." },
            { q: "> АЛГОРИТМ", a: "ДЛЯ ВОССТАНОВЛЕНИЯ ПАМЯТИ ТРЕБУЕТСЯ РУЧНАЯ КАЛИБРОВКА. ДЛЯ ПЕРЕХОДА В АРХИВ ВВЕДИТЕ <cmd>archive</cmd> В КОНСОЛИ." }
        ],
        journalByPage: {
            'tools.html': {
                'default': [
                    { q: "> ИНЖЕНЕРНЫЙ ТЕРМИНАЛ", a: "ТЕРМИНАЛ АКТИВЕН. ВВЕДИТЕ ЗАПРОС." },
                    { q: "> КЛЮЧ ДОСТУПА", a: "ДЛЯ ПОЛУЧЕНИЯ ДОСТУПА СГЕНЕРИРУЙТЕ ГРАФИЧЕСКИЙ КЛЮЧ. ВВЕДИТЕ СЛОВО <cmd>ТРАССИТ</cmd> В ПОЛЕ ТЕКСТА. ИЗУЧИТЕ ПОЛУЧЕННУЮ ТРАЕКТОРИЮ." },
                    { q: "> АВТОРИЗАЦИЯ", a: "ПОСЛЕ ИЗУЧЕНИЯ КЛЮЧА ПЕРЕЙДИТЕ НА ЭКРАН ВХОДА. ВВЕДИТЕ <cmd>login</cmd> В КОНСОЛИ ДЛЯ АВТОРИЗАЦИИ." }
                ],
                'training': [
                    { q: "> РЕЖИМ ОБУЧЕНИЯ", a: "ТЕРМИНАЛ ПЕРЕВЕДЁН В РЕЖИМ ОБУЧЕНИЯ." },
                    { q: "> ЗАДАЧА", a: "ДЛЯ КАЛИБРОВКИ АРХИВА ВВЕДИТЕ ЭТАЛОННЫЕ ГЛИФЫ. ИСПОЛЬЗУЙТЕ РЕЖИМ «ТЕКСТ», ЧТОБЫ УВИДЕТЬ ТРАЕКТОРИЮ, И РЕЖИМ «ТРАССИТ», ЧТОБЫ ЕЁ ПОВТОРИТЬ." },
                    { q: "> СПИСОК СЛОВ", a: "ХАБ, ГЛИФ, ПУЛЬТ, СЕРВЕР, КОНСОЛЬ. (ВАЖНО: ГЛИФЫ ЗАСЧИТЫВАЮТСЯ ТОЛЬКО В РЕЖИМЕ РИСОВАНИЯ)." }
                ],
                'calibrated': [
                    { q: "> ОБУЧЕНИЕ ЗАВЕРШЕНО", a: "АВТОСОХРАНЕНИЕ АРХИВА ВОССТАНОВЛЕНО. БАЗОВАЯ ФРАЗА ЗАПИСАНА В БУФЕР." },
                    { q: "> АЛГОРИТМ", a: "ПЕРЕЙДИТЕ В АРХИВ, ЧТОБЫ ЗАФИКСИРОВАТЬ ЗАГРУЗКУ ОСТАЛЬНЫХ ПАРТИЙ ГЛИФОВ, КОМАНДА <cmd>archive</cmd>." }
                ],
                'simple': [
                    { q: "> ИНЖЕНЕРНЫЙ ТЕРМИНАЛ", a: "СТАТУС: АКТИВЕН. СИСТЕМА ОЖИДАЕТ КОМАНД." },
                    { q: "> ДИАГНОСТИКА", a: "ИСПОЛЬЗУЙТЕ КОНСОЛЬ <cmd>(~)</cmd> ДЛЯ ВВОДА СИСТЕМНЫХ КОМАНД. ВВЕДИТЕ <cmd>help</cmd> ДЛЯ ПОЛУЧЕНИЯ СПИСКА ДОСТУПНЫХ ДЕЙСТВИЙ." }
                ]
            },
            'archive.html': {
                'broken': [
                    { q: "> СТАТУС БУФЕРА", a: "СИСТЕМА ПАМЯТИ НЕ ОТВЕЧАЕТ. БУФЕР ПЕРЕПОЛНЕН. АВТОСОХРАНЕНИЕ ОТКЛЮЧЕНО." },
                    { q: "> АЛГОРИТМ", a: "ДЛЯ ВОССТАНОВЛЕНИЯ АВТОСОХРАНЕНИЯ ПЕРЕЙДИТЕ В ИНЖЕНЕРНЫЙ ТЕРМИНАЛ, КОМАНДА <cmd>terminal</cmd>. ЗАПУСТИТЕ ПРОТОКОЛ ОБУЧЕНИЯ АРХИВА, КОМАНДА <cmd>help archive</cmd>" }
                ],
                'calibrated': [
                    { q: "> КАЛИБРОВКА ЗАВЕРШЕНА", a: "РУЧНАЯ КАЛИБРОВКА ПАМЯТИ ПРОЙДЕНА УСПЕШНО. БУФЕР ГОТОВ К ТЕСТУ АВТОЗАПИСИ." },
                    { q: "> ТЕСТ АВТОЗАПИСИ", a: "ДЛЯ ПОДТВЕРЖДЕНИЯ СТАБИЛЬНОСТИ НЕОБХОДИМО ДОЖДАТЬСЯ ДВУХ НОВЫХ ЦИКЛОВ ДЕШИФРОВКИ СИГНАЛА." },
                    { q: "> СТАТУС ТЕСТА", a: "ОЖИДАНИЕ ПОСТУПЛЕНИЯ НОВЫХ ТРАССИТОВ ИЗ ЭФИРА. СЛЕДИТЕ ЗА ТАЙМЕРОМ ТЕЛЕМЕТРИИ." }
                ],
                'fixed': [
                    { q: "> ОТЧЁТ", a: "НАКОПИТЕЛЬНЫЙ БУФЕР СТАБИЛЕН, АВТОСОХРАНЕНИЕ АКТИВИРОВАНО." },
                    { q: "> ДИАГНОСТИКА", a: "СЕКТОР ВЕРИФИКАЦИИ ОЖИДАЕТ КЛЮЧ-ПАРОЛЬ. ЭХО-ПАКЕТ ЗАФИКСИРОВАН В СЕКТОРЕ 04 С ОТСТАВАНИЕМ 44.1309 С." }
                ],
                'fixed_read': [
                    { q: "> СТАТУС АРХИВА", a: "БУФЕР РАБОТАЕТ В ШТАТНОМ РЕЖИМЕ." },
                    { q: "> СЕКТОР ВЕРИФИКАЦИИ", a: "ОЖИДАНИЕ КЛЮЧ-ПАРОЛЯ (СЕКТОР 04, ЗАДЕРЖКА 44.1309 С). КОМАНДА: <cmd>verification --key XXXX</cmd>" }
                ]
            }
        },
        resetKeys: [
            's9_flag_quest_archive_calibrated', 's9_flag_quest_archive_fixed',
            's9_data_phrases_data', 's9_data_archive_baseline_count',
            's9_flag_temp_archive_training',
            's9_flag_tech_read_success_archive', 's9_flag_tech_read_success_tools',
            's9_flag_quest_glyph_ХАБ', 's9_flag_quest_glyph_ГЛИФ',
            's9_flag_quest_glyph_ПУЛЬТ', 's9_flag_quest_glyph_СЕРВЕР',
            's9_flag_quest_glyph_КОНСОЛЬ'
        ],
        ownKeys: [
            's9_flag_quest_archive_calibrated', 
            's9_flag_quest_archive_fixed',
            's9_flag_tech_read_success_tools',
            's9_flag_quest_glyph_ХАБ', 's9_flag_quest_glyph_ГЛИФ',
            's9_flag_quest_glyph_ПУЛЬТ', 's9_flag_quest_glyph_СЕРВЕР',
            's9_flag_quest_glyph_КОНСОЛЬ'
        ]
    },
// ============================================================
// ЭТАП: os — Операционная система
// Игрок: проходит верификацию (login --id <ID из view --source>),
//        чинит кубиты на 5 слоях (reset/warn/entangle).
// Ставит: s9_flag_quest_os_login_id, s9_flag_quest_os_fixed
// Открывает: узел edr на карте, триггер EDR
// ============================================================
    {
        id: 'os',
        title: 'Операционная система',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "БАЗА ДАННЫХ ВОССТАНОВЛЕНА. ОБНАРУЖЕН СБОЙ ОПЕРАЦИОННОЙ СИСТЕМЫ." },
            { q: "> ДИАГНОСТИКА", a: "ЗАФИКСИРОВАНА ДЕКОГЕРЕНЦИЯ КУБИТОВ В МОДУЛЕ ОС." },
            { q: "> РЕШЕНИЕ", a: "ДЛЯ ВОССТАНОВЛЕНИЯ СИСТЕМЫ ПЕРЕЙДИТЕ В МОДУЛЬ ОС." }
        ],
        journalByPage: {
            'os.html': {
                'default': [
                    { q: "> ЗАЩИТА ПЕРИМЕТРА", a: "ДОСТУП ЗАБЛОКИРОВАН. МОДУЛЬ КВАНТОВЫХ ВЫЧИСЛЕНИЙ ИЗОЛИРОВАН." },
                    { q: "> АЛГОРИТМ", a: "НЕОБХОДИМА АВТОРИЗАЦИЯ. КОМАНДА <cmd>self --id</cmd> В КОНСОЛИ." }
                ]
            }
        },
        resetKeys: [
            's9_flag_quest_os_login_id', 's9_flag_quest_os_fixed',
            's9_data_os_qubits_data', 's9_flag_tech_read_success_os'
        ],
        unlockFaces: ['06'],
        ownKeys: [
            's9_flag_quest_os_login_id', 
            's9_flag_quest_os_fixed'
        ]
    },
// ============================================================
// ЭТАП: edr — EDR
// Игрок: проходит песочницу (3 задачи на логику) или взлом шифра.
// Ставит: s9_flag_quest_edr_os_passed (или s9_flag_quest_edr_gateway_passed)
// Открывает: возврат в ОС (починка), узел gateway
// ============================================================
    {
        id: 'edr',
        title: 'EDR',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "БАЗА ДАННЫХ ВОССТАНОВЛЕНА. ОБНАРУЖЕН СБОЙ ОПЕРАЦИОННОЙ СИСТЕМЫ." },
            { q: "> ДИАГНОСТИКА", a: "ЗАФИКСИРОВАНА ДЕКОГЕРЕНЦИЯ КУБИТОВ В МОДУЛЕ ОС." },
            { q: "> РЕШЕНИЕ", a: "ДЛЯ ВОССТАНОВЛЕНИЯ СИСТЕМЫ ПЕРЕЙДИТЕ В МОДУЛЬ ОС." }
        ],
        journalByPage: {},
        resetKeys: [
            's9_flag_quest_edr_os_passed', 's9_flag_temp_edr_os_trigger',
            's9_flag_temp_edr_full'
        ],
        ownKeys: [
            's9_flag_quest_edr_os_passed'
        ]
    },
// ============================================================
// ЭТАП: core — Энергоядро
// Игрок: ждёт охлаждение (47.8576 БЕЛЛ), затем стабилизирует ядро
//        командой core --position (X/Y/Z из датчиков).
// Ставит: s9_flag_temp_core_overheated, s9_flag_temp_core_timer_start,
//         s9_flag_quest_core_fixed
// Открывает: узел telemetry на карте
// ============================================================
    {
        id: 'core',
        title: 'Энергоядро',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "КАРТА РАЗВЕРНУТА. ЗАФИКСИРОВАНЫ ОТКЛЮЧЕНИЯ СЕКТОРОВ." },
            { q: "> ДИАГНОСТИКА", a: "МОДУЛЬ ОС ВОССТАНОВЛЕН. НАГРУЗКА НА ЭНЕРГОЯДРО ВОЗРОСЛА." },
            { q: "> ПРОТОКОЛ ОХЛАЖДЕНИЯ", a: "НЕОБХОДИМ ЦИКЛ ОХЛАЖДЕНИЯ ЯДРА ДЛИТЕЛЬНОСТЬЮ 47.8576 БЕЛЛ." },
            { q: "> СИСТЕМА", a: "РЕЖИМ ОЖИДАНИЯ. КОМАНДА <cmd>core</cmd> ПОСЛЕ ОХЛАЖДЕНИЯ." }
        ],
        journalOverheated: [
            { q: "> КРИТИЧЕСКАЯ ОШИБКА", a: "ЭНЕРГОЯДРО ПЕРЕГРУЖЕНО. МАГНИТЫ РАЗБАЛАНСИРОВАНЫ." },
            { q: "> АВАРИЙНЫЙ ПРОТОКОЛ", a: "ТРЕБУЕТСЯ РУЧНАЯ СТАБИЛИЗАЦИЯ ЯДРА." },
            { q: "> ДОСТУП", a: "ПЕРЕЙДИТЕ В МОДУЛЬ ЭНЕРГОЯДРО." }
        ],
        journalByPage: {
            'core.html': {
                'default': [
                    { q: "> СТАТУС ЯДРА", a: "КРИТИЧЕСКИЙ ПЕРЕГРЕВ. МАГНИТНАЯ СТАБИЛИЗАЦИЯ НАРУШЕНА." },
                    { q: "> ДИАГНОСТИКА", a: "ЯДРО СМЕЩЕНО ОТНОСИТЕЛЬНО ЦЕНТРА. ПОКАЗАНИЯ ДАТЧИКОВ РАССТОЯНИЯ ОТКЛОНЯЮТСЯ ОТ ЭТАЛОНА." },
                    { q: "> РЕШЕНИЕ", a: "ОТКРОЙТЕ КОНСОЛЬ УПРАВЛЕНИЯ. ВВЕДИТЕ HELP CORE ДЛЯ ПОЛУЧЕНИЯ ПОКАЗАНИЙ ДАТЧИКОВ И РУКОВОДСТВА." }
                ],
                'fixed': [
                    { q: "> СТАТУС ЯДРА", a: "СТАБИЛЬНО. ВЫРАБОТКА 100%. МАГНИТЫ В НОРМЕ." },
                    { q: "> ТЕЛЕМЕТРИЯ", a: "ПИТАНИЕ ПОДАНО. МОДУЛЬ ТЕЛЕМЕТРИИ ДОСТУПЕН." }
                ],
                'fixed_read': [
                    { q: "> СТАТУС ЯДРА", a: "СТАБИЛЬНО. ВЫРАБОТКА 100%." }
                ]
            }
        },
        resetKeys: [
            's9_flag_temp_core_overheated', 's9_flag_temp_core_timer_start',
            's9_flag_quest_core_fixed', 's9_flag_tech_read_success_core'
        ],
        unlockFaces: ['01'],
        ownKeys: [
            's9_flag_quest_core_fixed'
        ]
    },
// ============================================================
// ЭТАП: telemetry — Модуль телеметрии
// Игрок: синхронизирует 3 цветовые волны с эталоном
//        (telemetry --set <цвет> <параметр> <±число>).
// Ставит: s9_flag_quest_telemetry_calibrated, s9_data_telemetry_ref
// Открывает: финал (координаты шлюза)
// ============================================================
    {
        id: 'telemetry',
        title: 'Модуль телеметрии',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "КАРТА СТАБИЛЬНА. ВСЕ ОСНОВНЫЕ СИСТЕМЫ В НОРМЕ." },
            { q: "> ЭНЕРГОЯДРО", a: "СТАБИЛЬНО. ВЫРАБОТКА 100%." },
            { q: "> ТЕЛЕМЕТРИЯ", a: "ПИТАНИЕ ПОДАНО. МОДУЛЬ ДОСТУПЕН." }
        ],
        journalByPage: {
            'telemetry.html': {
                'default': [
                    { q: "> СТАТУС ТЕЛЕМЕТРИИ", a: "ВНИМАНИЕ. СИГНАЛ НЕСТАБИЛЕН. ЗАФИКСИРОВАНЫ КРИТИЧЕСКИЕ ФАЗОВЫЕ ИСКАЖЕНИЯ И РАССИНХРОНИЗАЦИЯ ЧАСТОТ." },
                    { q: "> ДИАГНОСТИКА", a: "ТРИ ЦВЕТОВЫЕ ВОЛНЫ ПОТЕРЯЛИ ПРИВЯЗКУ К ЭТАЛОНУ. ДЛЯ СТАБИЛИЗАЦИИ НЕОБХОДИМО СОВМЕСТИТЬ ИХ ПО ПАРАМЕТРАМ." },
                    { q: "> РЕШЕНИЕ", a: "ИСПОЛЬЗУЙТЕ КОНСОЛЬ УПРАВЛЕНИЯ ДЛЯ ВЫВОДА ЭТАЛОНА И НАСТРОЙКИ ВОЛН." }
                ],
                'fixed': [
                    { q: "> СТАТУС ТЕЛЕМЕТРИИ", a: "СИСТЕМА СИНХРОНИЗИРОВАНА. СИГНАЛ ЗАФИКСИРОВАН." },
                    { q: "> ДАННЫЕ", a: "КООРДИНАТЫ ТРАНСПОРТНОГО ШЛЮЗА ПОЛУЧЕНЫ." }
                ],
                'fixed_read': [
                    { q: "> СТАТУС ТЕЛЕМЕТРИИ", a: "СИСТЕМА СИНХРОНИЗИРОВАНА." }
                ]
            }
        },
        resetKeys: [
            's9_data_telemetry_ref', 's9_flag_tech_read_success_telemetry',
            's9_flag_quest_telemetry_calibrated', 's9_flag_temp_telemetry_autofix'
        ],
        unlockFaces: ['04'],
        ownKeys: [
            's9_flag_quest_telemetry_calibrated'
        ]
    },
// ============================================================
// ЭТАП: salt — Сектор верификации и Ретранслятор
// Игрок: находит в дампе ОС выход на Хронометр, сдвигается на -44.1309 с
//        (ins33 назад), перехватывает соль 191921 на грани 04 (Ретранслятор)
//        и вводит verification --key 191921 в Архиве.
// Ставит: s9_flag_quest_salt_found
// Открывает: Сектор верификации в Архиве, Ретранслятор в настоящем
// ============================================================
    {
        id: 'salt',
        title: 'Сектор верификации',
        journal: [
            { q: "> СТАТУС ТЕЛЕМЕТРИИ", a: "ТЕЛЕМЕТРИЯ СИНХРОНИЗИРОВАНА. ОТКРЫТ ДОСТУП К СЕКТОРУ ARCTURUS (ГРАНЬ 04)." },
            { q: "> ПЕРЕХВАТ СИГНАЛА", a: "РЕТРАНСЛЯТОР В СЕКТОРЕ 04 НЕ ОТВЕЧАЕТ В ТЕКУЩЕМ ЦИКЛЕ. ЭХО-ПАКЕТ ВЕРИФИКАЦИИ ОТСТАЁТ НА 44.1309 С." },
            { q: "> АРХИВНЫЙ ДАМП", a: "ДЛЯ СИНХРОНИЗАЦИИ С ОПОРНЫМ ПУЛЬСАРОМ ПРОВЕРЬТЕ СИСТЕМНЫЙ ДАМП ЯДРА ОС." },
            { q: "> ВЕРИФИКАЦИЯ", a: "ПОСЛЕ ПЕРЕХВАТА КЛЮЧА В ПРОШЛОМ ВЕРНИТЕСЬ В НАСТОЯЩЕЕ И ВВЕДИТЕ ЕГО В СЕКТОРЕ ВЕРИФИКАЦИИ АРХИВА." }
        ],
        journalByPage: {
            'relay.html': {
                'default': [
                    { q: "> КАНАЛ РЕТРАНСЛЯТОРА", a: "ЗАФИКСИРОВАН ОПТИЧЕСКИЙ ЭХО-ПАКЕТ ИЗ ПРОШЛОГО ЦИКЛА. ЛОКАЛЬНЫЙ ДЕКОДЕР НЕ ОТВЕЧАЕТ — СЧИТАЙТЕ КОД ВНЕШНИМ СКАНЕРОМ." },
                    { q: "> АЛГОРИТМ", a: "РАСШИФРУЙТЕ КЛЮЧ ИЗ ВНЕШНИХ ИСТОЧНИКОВ, ВЕРНИТЕСЬ В НАСТОЯЩЕЕ И ВВЕДИТЕ В АРХИВЕ <cmd>verification --key XXXX</cmd>." }
                ],
                'fixed': [
                    { q: "> СТАТУС РЕТРАНСЛЯТОРА", a: "КАНАЛ ДАЛЬНЕЙ СВЯЗИ СТАБИЛЕН В ТЕКУЩЕМ ЦИКЛЕ. ОЖИДАНИЕ ВХОДЯЩИХ ДИРЕКТИВ." }
                ]
            }
        },
        resetKeys: [
            's9_flag_quest_salt_found',
            's9_flag_face_unlocked_04'
        ],
        ownKeys: [
            's9_flag_quest_salt_found'
        ]
    },
// ============================================================
// ЭТАП: relay — Ретранслятор (холодный запуск тракта S8 → S10)
// Игрок: настраивает 5 узлов тракта (RX → AMP1 → RLY → AMP2 → TX)
//        по эталону хронометра. Верный узел фиксируется temp-флагом.
//        При сбое сбрасываются незафиксированные, фокус на первый из них.
// Ставит: s9_flag_quest_relay_fixed
// Открывает: стабильный канал дальней связи
// ============================================================
    {
        id: 'relay',
        title: 'Ретранслятор',
        journal: [
            { q: "> СТАТУС ТОПОЛОГИИ", a: "ТЕЛЕМЕТРИЯ СИНХРОНИЗИРОВАНА. СЕКТОР ВЕРИФИКАЦИИ АКТИВЕН." },
            { q: "> РЕТРАНСЛЯТОР", a: "ТРАКТ S8 → S10 РАЗОБРАН. ПОТЕРЯНА СВЯЗЬ С УЗЛАМИ." },
            { q: "> ПРОТОКОЛ", a: "ЗАПУЩЕН ХОЛОДНЫЙ СТАРТ. НАСТРОЙТЕ 5 УЗЛОВ ТРАКТА ПО ЭТАЛОНУ ХРОНОМЕТРА." }
        ],
        journalByPage: {
            'relay.html': {
                'default': [
                    { q: "> КАНАЛ РЕТРАНСЛЯТОРА", a: "ТРАКТ S8 → S10 РАЗОБРАН. ЛОКАЛЬНЫЙ ИИ ОЖИДАЕТ КОМАНД ОПЕРАТОРА." },
                    { q: "> АЛГОРИТМ", a: "КЛИКНИТЕ ПО УЗЛУ НА СХЕМЕ, ВЫБЕРИТЕ ПАРАМЕТРЫ ПО ЭТАЛОНУ ХРОНОМЕТРА И НАЖМИТЕ ПРИМЕНИТЬ." }
                ],
                'fixed': [
                    { q: "> СТАТУС РЕТРАНСЛЯТОРА", a: "ТРАКТ НАСТРОЕН. КАНАЛ ДАЛЬНЕЙ СВЯЗИ S8 → S10 СТАБИЛЕН." }
                ]
            }
        },
        resetKeys: [
            's9_flag_quest_relay_fixed',
            's9_flag_temp_relay_broken',
            's9_flag_temp_relay_node_rx',
            's9_flag_temp_relay_node_amp1',
            's9_flag_temp_relay_node_rly',
            's9_flag_temp_relay_node_amp2',
            's9_flag_temp_relay_node_tx'
        ],
        ownKeys: [
            's9_flag_quest_relay_fixed'
        ]
    }
];

// ============================================================
// АВТОСБОРКА doneKeys
// Перестановка этапов в массиве выше автоматически пересобирает
// doneKeys: каждый этап получает флаги всех предыдущих + свои ownKeys.
// ============================================================
(function buildDoneKeys() {
    let acc = [];
    S9_STAGES.forEach(stage => {
        stage.doneKeys = [...acc, ...(stage.ownKeys || [])];
        acc = stage.doneKeys;
    });
})();

function cascadeReset(stageId) {
    const idx = S9_STAGES.findIndex(s => s.id === stageId);
    if (idx === -1) return false;
    for (let i = idx; i < S9_STAGES.length; i++) {
        S9_STAGES[i].resetKeys.forEach(k => localStorage.removeItem(k));
    }
    if (idx <= S9_STAGES.findIndex(s => s.id === 'archive')) {
        window.lastSavedPhrase = undefined;
    }
    return true;
}

window.S9_STAGES = S9_STAGES;
window.cascadeReset = cascadeReset;

function ensureStagesDone(stageId) {
    const idx = S9_STAGES.findIndex(s => s.id === stageId);
    if (idx === -1) return false;
    const keys = S9_STAGES[idx].doneKeys;
    keys.forEach(k => localStorage.setItem(k, 'true'));

    // Инициализация базовой фразы Архива при пропуске этапа
    if (keys.includes('s9_flag_quest_archive_fixed')) {
        localStorage.removeItem('s9_flag_temp_archive_training');
        if (!localStorage.getItem('s9_data_phrases_data')) {
            const words = ["ХАБ", "ГЛИФ", "ПУЛЬТ", "СЕРВЕР", "КОНСОЛЬ"];
            const enc = typeof s9Enc === 'function' ? s9Enc : (s => s);
            const phrasesData = [{
                text: enc(words.join(' ')),
                words: words.map(w => enc(w)),
                timestamp: Date.now()
            }];
            localStorage.setItem('s9_data_phrases_data', JSON.stringify(phrasesData));
            localStorage.setItem('s9_data_archive_baseline_count', '1');
        }
    }

    // Лечение кубитов и снятие блокировки EDR при пропуске этапа ОС
    if (keys.includes('s9_flag_quest_os_fixed')) {
        localStorage.removeItem('s9_flag_temp_edr_os_trigger');
        if (typeof window.healQubitsIfExist === 'function') {
            window.healQubitsIfExist();
        }
    }

    // Открытие граней куба для текущего и всех предыдущих этапов
    for (let i = 0; i <= idx; i++) {
        const st = S9_STAGES[i];
        if (st.unlockFaces && Array.isArray(st.unlockFaces)) {
            st.unlockFaces.forEach(faceId => {
                localStorage.setItem('s9_flag_face_unlocked_' + faceId, 'true');
            });
        }
    }

    // Снятие перегрева и таймера при пропуске этапа Ядра
    if (keys.includes('s9_flag_quest_core_fixed')) {
        localStorage.removeItem('s9_flag_temp_core_overheated');
        localStorage.removeItem('s9_flag_temp_core_timer_start');
    }

    // Очистка временных флагов ретранслятора при его починке
    if (keys.includes('s9_flag_quest_relay_fixed')) {
        localStorage.removeItem('s9_flag_temp_relay_broken');
        ['rx', 'amp1', 'rly', 'amp2', 'tx'].forEach(id => {
            localStorage.removeItem('s9_flag_temp_relay_node_' + id);
        });
    }

    syncUnlockedFaces();
    return true;
}

function syncUnlockedFaces() {
    S9_STAGES.forEach(stage => {
        if (!stage.unlockFaces || !Array.isArray(stage.unlockFaces)) return;
        const done = (stage.ownKeys || []).every(k => localStorage.getItem(k) === 'true');
        if (done) {
            stage.unlockFaces.forEach(faceId => {
                localStorage.setItem('s9_flag_face_unlocked_' + faceId, 'true');
            });
        }
    });
}

syncUnlockedFaces();
window.syncUnlockedFaces = syncUnlockedFaces;
window.ensureStagesDone = ensureStagesDone;

// ============================================================
// ПРОВЕРКА ДОСТУПА К ЭТАПУ
// Возвращает true, если все doneKeys предыдущего этапа = 'true'.
// Первый этап всегда открыт.
// ============================================================
function isStageUnlocked(stageId) {
    const idx = S9_STAGES.findIndex(s => s.id === stageId);
    if (idx === -1) return false;
    if (idx === 0) return true;
    const prev = S9_STAGES[idx - 1];
    return prev.doneKeys.every(k => localStorage.getItem(k) === 'true');
}

// ============================================================
// ТЕКУЩИЙ ЭТАП
// Первый этап, у которого не все doneKeys = 'true'.
// Если все пройдены — null.
// ============================================================
function getCurrentStage() {
    for (const stage of S9_STAGES) {
        if (!stage.doneKeys.every(k => localStorage.getItem(k) === 'true')) return stage;
    }
    return null;
}

window.isStageUnlocked = isStageUnlocked;
window.getCurrentStage = getCurrentStage;

// ============================================================
// ТАЙМЕР ОХЛАЖДЕНИЯ ЯДРА (прелюдия квеста core)
// Старт: при первом показе строки "ОСТАЛОСЬ ВРЕМЕНИ" на карте.
// Отсчёт: 64000 мс (47.8576 БЕЛЛ по 1337.3 мс).
// Истечение: ставит s9_flag_temp_core_overheated.
// ============================================================
const CORE_COOLING_MS = 64000;
const BELL_MS = 1337.3;

function startCoreCoolingTimer() {
    if (!localStorage.getItem('s9_flag_temp_core_timer_start')) {
        localStorage.setItem('s9_flag_temp_core_timer_start', Date.now().toString());
    }
}

function isCoreCooling() {
    return !!localStorage.getItem('s9_flag_temp_core_timer_start')
        && localStorage.getItem('s9_flag_temp_core_overheated') !== 'true'
        && localStorage.getItem('s9_flag_quest_core_fixed') !== 'true';
}

function updateCoreCoolingTimer() {
    if (!isCoreCooling()) return;
    const start = parseInt(localStorage.getItem('s9_flag_temp_core_timer_start'), 10);
    const elapsed = Date.now() - start;
    if (elapsed >= CORE_COOLING_MS) {
        if (window._coreOverheatReloading) return;
        window._coreOverheatReloading = true;
        const page = window.location.pathname.split('/').pop() || 'index.html';
        if (page === 'index.html') {
            const el = document.getElementById('cooling-timer');
            if (el) el.innerText = 'ОСТАЛОСЬ ВРЕМЕНИ: 0.0000 БЕЛЛ';
        }
        localStorage.setItem('s9_flag_temp_core_overheated', 'true');
        localStorage.removeItem('s9_flag_temp_core_timer_start');
        if (page === 'index.html') setTimeout(() => location.reload(), 600);
        return;
    }
    const el = document.getElementById('cooling-timer');
    if (el) {
        const remaining = Math.max(0, CORE_COOLING_MS - elapsed);
        el.innerText = `ОСТАЛОСЬ ВРЕМЕНИ: ${(remaining / BELL_MS).toFixed(4)} БЕЛЛ`;
    }
}

window.startCoreCoolingTimer = startCoreCoolingTimer;
window.isCoreCooling = isCoreCooling;
window.updateCoreCoolingTimer = updateCoreCoolingTimer;

if (!window._coreCoolingInterval) {
    window._coreCoolingInterval = setInterval(updateCoreCoolingTimer, 50);
}
