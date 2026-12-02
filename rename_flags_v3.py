#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Массовое переименование ключей localStorage (план Б, финальные имена s9_flag_/s9_data_).
v3: + шесть ключей, найденных контролем первого прогона; + фильтр ложных срабатываний
    контроля (s9_, за которым сразу кавычка — это префиксные проверки, не имена ключей).

Использование (из корня проекта):
    python rename_flags_v3.py            -- пробный прогон (ничего не пишет, только отчёт)
    python rename_flags_v3.py --apply    -- реально заменить в файлах
"""

import argparse
import io
import os
import re
import sys

# --- ТАБЛИЦА ЗАМЕН: старое имя -> новое имя (без кавычек) ---
RENAME = {
    # QUEST
    's9_access_granted':        's9_flag_quest_access_granted',
    's9_lang_human':            's9_flag_quest_lang_human',
    's9_map_visited':           's9_flag_quest_map_visited',
    's9_os_captcha':            's9_flag_quest_os_captcha',
    's9_edr_os_passed':         's9_flag_quest_edr_os_passed',
    's9_os_fixed':              's9_flag_quest_os_fixed',
    's9_archive_calibrated':    's9_flag_quest_archive_calibrated',
    's9_archive_fixed':         's9_flag_quest_archive_fixed',
    's9_telemetry_calibrated':  's9_flag_quest_telemetry_calibrated',
    's9_core_fixed':            's9_flag_quest_core_fixed',
    's9_edr_gateway_passed':    's9_flag_quest_edr_gateway_passed',
    's9_chrono_bttf':           's9_flag_quest_chrono_bttf',
    's9_salt_found':            's9_flag_quest_salt_found',
    # TEMP
    's9_archive_training':      's9_flag_temp_archive_training',
    's9_core_overheated':       's9_flag_temp_core_overheated',
    's9_core_timer_start':      's9_flag_temp_core_timer_start',
    's9_edr_os_trigger':        's9_flag_temp_edr_os_trigger',
    's9_edr_gateway_trigger':   's9_flag_temp_edr_gateway_trigger',
    # TECH
    's9_read_success_tools':    's9_flag_tech_read_success_tools',
    's9_read_success_archive':  's9_flag_tech_read_success_archive',
    's9_read_success_os':       's9_flag_tech_read_success_os',
    's9_read_success_telemetry':'s9_flag_tech_read_success_telemetry',
    's9_read_success_core':     's9_flag_tech_read_success_core',
    # DATA
    's9_os_qubits_data':        's9_data_os_qubits_data',
    's9_phrases_data':          's9_data_phrases_data',
    's9_telemetry_ref':         's9_data_telemetry_ref',
    's9_archive_baseline_count':'s9_data_archive_baseline_count',
    's9_chrono_offset':         's9_data_chrono_offset',
    's9_chrono_return_at':      's9_data_chrono_return_at',
    's9_edr_stats':             's9_data_edr_stats',
        # Заделы на будущее (сейчас неактивны, категория QUEST по умолчанию)
    's9_core_unlocked':    's9_flag_quest_core_unlocked',
    's9_os_move_unlocked': 's9_flag_quest_os_move_unlocked',
}

# Конкатенированные префиксы: 's9_glyph_' + w  ->  's9_flag_quest_glyph_' + w
PREFIX_RENAMES = [
    ("'s9_glyph_",  "'s9_flag_quest_glyph_"),
    ('"s9_glyph_',  '"s9_flag_quest_glyph_'),
]

# Расширения текстовых файлов, в которых ищем
TEXT_EXT = {'.js', '.html', '.htm', '.css', '.json', '.md', '.txt'}
# Папки, которые НЕ трогаем: резервные копии — исторические снимки, их не переименовываем
SKIP_DIRS = {'node_modules', '.git', 'dist', 'build', 'backup'}

# Контроль: после замены таких вхождений быть не должно.
# Исключения из контроля:
#   flag_/data_            — уже правильные имена;
#   сразу кавычка ('s9_' или "s9_") — префиксные проверки вида startsWith('s9_'), не имена ключей.
CONTROL_RE = re.compile(r"s9_(?!(flag_|data_|[\x27\x22]))")


def build_replacements():
    """Полный список (старое, новое) с учётом кавычек: 'имя' и "имя"."""
    pairs = []
    for old, new in RENAME.items():
        pairs.append(("'" + old + "'", "'" + new + "'"))
        pairs.append(('"' + old + '"', '"' + new + '"'))
    pairs.extend(PREFIX_RENAMES)
    # длинные раньше коротких — на случай пересечений (здесь их нет, но пусть будет)
    pairs.sort(key=lambda p: -len(p[0]))
    return pairs


def base_key(quoted):
    """Снимает кавычки с шаблона, чтобы считать статистику по имени целиком."""
    if quoted and quoted[0] in ('"', "'"):
        return quoted[1:-1]
    return quoted


def iter_files(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for name in filenames:
            if os.path.splitext(name)[1].lower() in TEXT_EXT:
                yield os.path.join(dirpath, name)


def main():
    ap = argparse.ArgumentParser(description='Массовое переименование флагов s9_*')
    ap.add_argument('--apply', action='store_true', help='реально записать изменения (по умолчанию пробный прогон)')
    ap.add_argument('--root', default='.', help='корень проекта (по умолчанию текущая папка)')
    args = ap.parse_args()

    pairs = build_replacements()
    stats = {old: 0 for old, _ in pairs}
    by_key = {}      # агрегированная статистика по имени без кавычек
    files_touched = 0
    leftovers = []   # (путь, фрагмент) вхождений под контрольной регуляркой

    for path in iter_files(args.root):
        try:
            # newline='' на чтении и записи: сохраняем родные переводы строк (CRLF не портим)
            with io.open(path, 'r', encoding='utf-8', newline='') as f:
                text = f.read()
        except (UnicodeDecodeError, OSError):
            continue

        original = text
        for old, new in pairs:
            n = text.count(old)
            if n:
                stats[old] += n
                by_key[base_key(old)] = by_key.get(base_key(old), 0) + n
                text = text.replace(old, new)

        if text != original:
            files_touched += 1
            if args.apply:
                with io.open(path, 'w', encoding='utf-8', newline='') as f:
                    f.write(text)

        # контрольный поиск: остатки старых имён.
        # В пробном прогоне это ожидаемо (замены ещё не применены),
        # в режиме --apply любые остатки требуют ручной проверки.
        for m in CONTROL_RE.finditer(text):
            snippet = text[m.start():m.start() + 50].split('\n')[0]
            leftovers.append((path, snippet))

    # --- ОТЧЁТ ---
    print('=' * 64)
    print('ОТЧЁТ ПО ЗАМЕНАМ' + (' (ПРИМЕНЕНО)' if args.apply else ' (ПРОБНЫЙ ПРОГОН, ничего не изменено)'))
    print('=' * 64)
    total = 0
    for old, new in pairs:
        if stats[old]:
            print(f'  {stats[old]:3} x  {old}  ->  {new}')
            total += stats[old]
    print('-' * 64)
    print(f'  Всего замен: {total}, файлов изменено: {files_touched}')

    # «не встретились» теперь по имени целиком (обе кавычки), а не по паре с кавычками
    unused = sorted(set(map(base_key, (o for o, _ in pairs))) - set(by_key))
    if unused:
        print()
        print('  ВНИМАНИЕ: эти имена не встретились ни разу (проверьте, что ключ реально не используется):')
        for u in unused:
            print(f'    - {u}')

    print()
    if leftovers:
        label = 'ожидаемо (пробный прогон)' if not args.apply else 'ТРЕБУЕТ РУЧНОЙ ПРОВЕРКИ'
        print(f'КОНТРОЛЬ [{label}]: вхождения s9_ вне flag_/data_:')
        seen = set()
        for path, snippet in leftovers:
            marker = (path, snippet)
            if marker in seen:
                continue
            seen.add(marker)
            print(f'    {path}: ...{snippet}...')
    else:
        print('КОНТРОЛЬ ПРОЙДЕН: вхождений s9_ вне flag_/data_ не найдено.')

    if not args.apply:
        print()
        print('Это был пробный прогон. Для реальной замены:  python rename_flags_v3.py --apply')


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    main()
