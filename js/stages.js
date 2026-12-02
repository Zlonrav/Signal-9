// js/stages.js
// js/stages.js — нумерация этапов прохождения.
// Каждый этап знает свои ключи: resetKeys удаляются при сбросе,
// doneKeys выставляются при «починке» (читы fix_*).
// Сброс этапа N каскадно удаляет N и все последующие этапы.

const S9_STAGES = [
    {
        id: 'login',
        title: 'Вход в систему',
        resetKeys: ['s9_flag_quest_access_granted'],
        doneKeys:  ['s9_flag_quest_access_granted']
    },
    {
        id: 'map',
        title: 'Карта топологии и языковой модуль',
        resetKeys: ['s9_flag_quest_map_visited', 's9_flag_quest_lang_human'],
        doneKeys:  ['s9_flag_quest_map_visited', 's9_flag_quest_lang_human']
    },
    {
        id: 'archive',
        title: 'Архив',
        resetKeys: [
            's9_flag_quest_archive_calibrated', 's9_flag_quest_archive_fixed',
            's9_data_phrases_data', 's9_data_archive_baseline_count',
            's9_flag_temp_archive_training',
            's9_flag_tech_read_success_archive', 's9_flag_tech_read_success_tools',
            's9_flag_quest_glyph_ХАБ', 's9_flag_quest_glyph_ГЛИФ',
            's9_flag_quest_glyph_ПУЛЬТ', 's9_flag_quest_glyph_СЕРВЕР',
            's9_flag_quest_glyph_КОНСОЛЬ'
        ],
        doneKeys:  ['s9_flag_quest_archive_calibrated', 's9_flag_quest_archive_fixed']
    },
    {
        id: 'os',
        title: 'Операционная система',
        resetKeys: [
            's9_flag_quest_os_captcha', 's9_flag_quest_os_fixed',
            's9_data_os_qubits_data', 's9_flag_tech_read_success_os'
        ],
        doneKeys:  ['s9_flag_quest_os_captcha', 's9_flag_quest_os_fixed']
    },
    {
        id: 'edr',
        title: 'EDR',
        resetKeys: ['s9_flag_quest_edr_os_passed', 's9_flag_temp_edr_os_trigger'],
        doneKeys:  ['s9_flag_quest_edr_os_passed']
    },
    {
        id: 'core',
        title: 'Энергоядро',
        resetKeys: [
            's9_flag_temp_core_overheated', 's9_flag_temp_core_timer_start',
            's9_flag_quest_core_fixed', 's9_flag_tech_read_success_core'
        ],
        doneKeys:  ['s9_flag_quest_core_fixed']
    },
    {
        id: 'telemetry',
        title: 'Модуль телеметрии',
        resetKeys: [
            's9_data_telemetry_ref', 's9_flag_tech_read_success_telemetry',
            's9_flag_quest_telemetry_calibrated', 's9_flag_temp_telemetry_autofix'
        ],
        doneKeys:  ['s9_flag_quest_telemetry_calibrated']
    }

];

function cascadeReset(stageId) {
    const idx = S9_STAGES.findIndex(s => s.id === stageId);
    if (idx === -1) return false;
    for (let i = idx; i < S9_STAGES.length; i++) {
        S9_STAGES[i].resetKeys.forEach(k => localStorage.removeItem(k));
    }
    return true;
}

window.S9_STAGES = S9_STAGES;
window.cascadeReset = cascadeReset;
function ensureStagesDone(stageId) {
    const idx = S9_STAGES.findIndex(s => s.id === stageId);
    if (idx === -1) return false;
    for (let i = 0; i <= idx; i++) {
        S9_STAGES[i].doneKeys.forEach(k => localStorage.setItem(k, 'true'));
    }
    return true;
}

window.ensureStagesDone = ensureStagesDone;

