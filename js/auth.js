// js/auth.js
(function() {
    // --- ГЕНЕРАЦИЯ УНИКАЛЬНОГО ID СИСТЕМЫ ---
    if (!localStorage.getItem('s9_data_system_id')) {
        let hexId = '';
        const chars = '0123456789abcdef';
        for (let i = 0; i < 12; i++) {
            hexId += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        localStorage.setItem('s9_data_system_id', '0x' + hexId);
    }

    const hasAccess = localStorage.getItem('s9_flag_quest_access_granted') === 'true';
    const path = window.location.pathname;

    const isLoginPage = path.includes('login.html');
    const isToolsPage = path.includes('tools.html');
    const isEdrPage = path.includes('edr.html');

    // Стандартная проверка авторизации
    if (!hasAccess && !isLoginPage && !isToolsPage) {
        window.location.replace('login.html');
    }
    
    if (hasAccess && isLoginPage) {
        window.location.replace('index.html');
    }

    // Проверка «тюрьмы» EDR
    const isEdrLocked = localStorage.getItem('s9_flag_temp_edr_os_trigger') === 'true' || localStorage.getItem('s9_flag_temp_edr_gateway_trigger') === 'true';
    
    // Если EDR заблокирован, а игрок пытается открыть любую страницу, кроме EDR и логина — возвращаем его
    if (isEdrLocked && !isEdrPage && !isLoginPage) {
        window.location.replace('edr.html');
        return;
    }

    // Route guard: порядок этапов
    const page = path.split('/').pop() || 'index.html';

    const routeRequirements = {
        'archive.html':     () => localStorage.getItem('s9_flag_quest_lang_human') === 'true'
                                && localStorage.getItem('s9_flag_quest_map_visited') === 'true',
        'os.html':          () => localStorage.getItem('s9_flag_quest_archive_fixed') === 'true',
        'core.html':        () => localStorage.getItem('s9_flag_temp_core_overheated') === 'true' || localStorage.getItem('s9_flag_quest_core_fixed') === 'true',
        'telemetry.html':   () => localStorage.getItem('s9_flag_quest_core_fixed') === 'true',
        'chronometer.html': () => localStorage.getItem('s9_flag_quest_chrono_bttf') === 'true',
        'gateway.html':     () => localStorage.getItem('s9_flag_quest_edr_gateway_passed') === 'true'
    };

    if (routeRequirements[page] && !routeRequirements[page]()) {
        window.location.replace('404.html');
    }
})();
