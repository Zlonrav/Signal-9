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

    // --- ТЮРЬМА ВИРУСОВ EDR ---
    const isEdrFull = localStorage.getItem('s9_flag_temp_edr_full') === 'true';
    
    // Если вирусов полный бак, а мы не на EDR и не на логине
    if (isEdrFull && page !== 'edr.html' && !isLoginPage) {
        // Создаем плашку
        const overlay = document.createElement('div');
        overlay.id = 'edr-lockdown-overlay';
        overlay.style.cssText = `
            position: fixed; inset: 0; background: rgba(15, 2, 2, 0.95); 
            backdrop-filter: blur(5px); z-index: 9999999; 
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            font-family: 'JetBrains Mono', monospace; color: #ff3333; text-align: center;
        `;
        overlay.innerHTML = `
            <h1 style="font-family: 'Play', sans-serif; font-size: 32px; letter-spacing: 5px; text-shadow: 0 0 20px #ff3333; margin-bottom: 20px;">
                СИСТЕМА ЗАБЛОКИРОВАНА
            </h1>
            <p style="font-size: 14px; letter-spacing: 2px; margin-bottom: 40px; opacity: 0.8;">
                ОБНАРУЖЕНО КРИТИЧЕСКОЕ ЗАРАЖЕНИЕ СЕКТОРА EDR.<br>ТРЕБУЕТСЯ РУЧНАЯ ОЧИСТКА.
            </p>
            <button onclick="window.location.href='edr.html'" style="
                background: transparent; border: 1px solid #ff3333; color: #ff3333;
                padding: 15px 30px; font-family: inherit; font-size: 16px; font-weight: bold;
                letter-spacing: 2px; cursor: pointer; transition: 0.3s;
                box-shadow: 0 0 15px rgba(255,51,51,0.2);
            " onmouseover="this.style.background='rgba(255,51,51,0.1)'" onmouseout="this.style.background='transparent'">
                ПЕРЕЙТИ В EDR
            </button>
        `;
        
        // Добавляем плашку только после загрузки DOM
        if (document.body) {
            document.body.appendChild(overlay);
        } else {
            document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
        }
    }
})();
