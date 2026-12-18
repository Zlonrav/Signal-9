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
        'archive.html':     () => window.isStageUnlocked && window.isStageUnlocked('archive'),
        'os.html':          () => window.isStageUnlocked && window.isStageUnlocked('os'),
        'core.html':        () => window.isStageUnlocked && window.isStageUnlocked('core'),
        'telemetry.html':   () => window.isStageUnlocked && window.isStageUnlocked('telemetry'),
        'chronometer.html': () => localStorage.getItem('s9_flag_quest_chrono_bttf') === 'true',
        'gateway.html':     () => localStorage.getItem('s9_flag_quest_edr_gateway_passed') === 'true',
        'relay.html':       () => {
            if (window.isStageUnlocked && window.isStageUnlocked('relay')) return true;
            const off = parseInt(localStorage.getItem('s9_data_chrono_offset') || '0', 10);
            return !isNaN(off) && Math.round(off / 1337.3) === -33;
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        if (routeRequirements[page] && !routeRequirements[page]()) {
            window.location.replace('404.html');
        }
    });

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
            <div class="shield-container">
                <div class="shield-base">
                    <div class="grid-bg"></div>
                    <div class="rotator">
                        <div class="bracket b2"></div>
                        <div class="bracket b4"></div>
                    </div>
                    <div class="shield-text">
                        <h2>СИСТЕМА ЗАБЛОКИРОВАНА</h2>
                        <p>ОБНАРУЖЕНО КРИТИЧЕСКОЕ ЗАРАЖЕНИЕ СЕКТОРА EDR.<br>ТРЕБУЕТСЯ РУЧНАЯ ОЧИСТКА.</p>
                    </div>
                </div>
            </div>
        `;
        
        // Добавляем плашку только после загрузки DOM
        if (document.body) {
            document.body.appendChild(overlay);
        } else {
            document.addEventListener('DOMContentLoaded', () => document.body.appendChild(overlay));
        }
    }
})();
