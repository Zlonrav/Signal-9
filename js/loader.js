// js/loader.js
(function() {
    const scripts = [
        "https://cdnjs.cloudflare.com/ajax/libs/lz-string/1.4.4/lz-string.min.js",
        "js/phrases.js",
        "js/config.js",
		"js/stages.js",
        "js/glyph.js",
        "js/audio.js",
        "js/visual.js",
        "js/ui.js",
        "js/journal.js",  
        "js/terminal.js",
        "js/cheats.js",
        "js/sync.js" 
    ];
    scripts.forEach(src => {
        document.write(`<script src="${src}"></script>`);
    });
   // console.log("SYSTEM: Все модули ядра загружены.");
})();
