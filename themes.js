// themes.js - motywy kolorystyczne
// Aby dodać motyw: dopisz wpis do THEMES (zmienne kolorów) - reszta działa sama.

export const THEMES = {
    default: { label: 'Klasyczny', accent: '#00d2ff' },
    sunset: {
        label: 'Zachód słońca', accent: '#ff7a59',
        vars: {
            bg: '#1a1020', panel: '#2a1830', panel2: '#38203f', border: '#4d2a55',
            text: '#fff1e8', muted: '#c9a3b8', accent: '#ff7a59', accent2: '#ffb347',
            keyTop: '#ffb347', keyBottom: '#ff4e6a', keyBed: '#120a16', keyStrip: '#7a1f3d'
        }
    },
    forest: {
        label: 'Las', accent: '#4ade80',
        vars: {
            bg: '#0e1a14', panel: '#15281e', panel2: '#1d3629', border: '#2a4a38',
            text: '#e8f5ec', muted: '#8fb59f', accent: '#4ade80', accent2: '#a3e635',
            keyTop: '#6ee7a0', keyBottom: '#15803d', keyBed: '#08110c', keyStrip: '#14532d'
        }
    },
    ice: {
        label: 'Lód (jasny)', accent: '#2563eb',
        vars: {
            bg: '#eaf0f8', panel: '#ffffff', panel2: '#f1f5fb', border: '#cdd8e8',
            text: '#16213a', muted: '#5b6b88', accent: '#2563eb', accent2: '#0ea5e9',
            keyTop: '#60a5fa', keyBottom: '#1d4ed8', keyBed: '#1b2638', keyStrip: '#1e3a8a'
        }
    }
};

const css = Object.entries(THEMES)
    .filter(([, t]) => t.vars)
    .map(([id, t]) => `body.theme-${id} {${Object.entries(t.vars)
        .map(([k, v]) => `--${k}:${v};`).join('')}}`)
    .join('\n');

const SHARED = `
body[class*="theme-"] { background: var(--bg); color: var(--text); }

/* górny pasek */
body[class*="theme-"] .top-navigation-bar { background: var(--panel); border-bottom-color: var(--border); }
body[class*="theme-"] .app-logo { color: var(--muted); }
body[class*="theme-"] .accidentals-toggle { background: var(--bg); border-color: var(--border); }
body[class*="theme-"] .toggle-btn { color: var(--muted); }
body[class*="theme-"] .toggle-btn.active { background: var(--panel2); color: var(--accent); text-shadow: none; }
body[class*="theme-"] .info-icon-btn,
body[class*="theme-"] .settings-gear.in-nav { background: var(--panel2); border-color: var(--border); color: var(--accent); }
body[class*="theme-"] .info-icon-btn:hover,
body[class*="theme-"] .settings-gear.in-nav:hover { background: var(--accent); border-color: var(--accent); color: var(--bg); }
body[class*="theme-"] #speed-slider { background: var(--border); }
body[class*="theme-"] #speed-slider::-webkit-slider-thumb { background: var(--accent); box-shadow: 0 0 6px var(--accent); }

/* akord */
body[class*="theme-"] #chord-display { color: var(--text); text-shadow: 0 0 15px var(--accent); }

/* pianino */
body[class*="theme-"] #piano-container { background: var(--panel); }
body[class*="theme-"] .piano-keyboard { background: var(--keyBed); border-top-color: var(--keyStrip); }
body[class*="theme-"] .white-key.active { background: linear-gradient(to bottom, var(--keyTop) 0%, var(--keyBottom) 100%); border-color: var(--keyBottom); }
body[class*="theme-"] .black-key.active { background: linear-gradient(to bottom, var(--keyTop) 0%, var(--keyBottom) 100%); border-color: var(--keyBottom); box-shadow: 0 0 10px var(--keyTop); }
body[class*="theme-"] .key-label { color: var(--accent); }
body[class*="theme-"] #sustain-pedal.active { background: linear-gradient(to bottom, var(--keyTop) 0%, var(--keyBottom) 100%); box-shadow: 0 0 15px var(--keyTop); }

/* przyciski */
body[class*="theme-"] .play-btn { background: var(--panel2); color: var(--accent); border-color: var(--border); }
body[class*="theme-"] .play-btn:hover,
body[class*="theme-"] .play-btn.playing { background: var(--accent); color: var(--bg); box-shadow: 0 0 14px var(--accent); }
body[class*="theme-"] .stop-btn { background: var(--panel2); color: var(--muted); border-color: var(--border); }

/* sesje */
body[class*="theme-"] #recordings-section { background: var(--panel); border-color: var(--border); }
body[class*="theme-"] #recordings-section h3 { color: var(--muted); }
body[class*="theme-"] #recordings-list li { background: var(--panel2); border-left-color: var(--border); }
body[class*="theme-"] #recordings-list li:hover { background: var(--panel2); border-left-color: var(--accent); }
body[class*="theme-"] #recordings-list .session-name { color: var(--text); }
body[class*="theme-"] #recordings-list .session-meta { color: var(--muted); }
body[class*="theme-"] .session-tools .ctrl-btn { background: var(--panel2); border-color: var(--border); color: var(--muted); }

/* menu boczne */
body[class*="theme-"] .side-menu { background: var(--panel); color: var(--text); }
body[class*="theme-"] .menu-header { background: var(--panel2); }
body[class*="theme-"] .menu-logo,
body[class*="theme-"] .menu-toggle-btn:hover { color: var(--accent); }
body[class*="theme-"] .menu-toggle-btn { color: var(--text); }
body[class*="theme-"] .menu-item { color: var(--muted); }
body[class*="theme-"] .menu-item:hover { color: var(--text); }
body[class*="theme-"] .menu-item.active { background: var(--panel2); color: var(--accent); }

/* ustawienia */
body[class*="theme-"] .settings-panel { background: var(--panel); color: var(--text); border-color: var(--border); }
body[class*="theme-"] .settings-panel h3 { color: var(--accent); }
body[class*="theme-"] .settings-row { border-top-color: var(--border); }
body[class*="theme-"] .s-desc { color: var(--muted); }
body[class*="theme-"] .s-switch input:checked + .s-slider { background: var(--accent); }
body[class*="theme-"] .s-select { background: var(--panel2); color: var(--text); border-color: var(--border); }

/* zakładka Nuty */
body[class*="theme-"] #notation-live canvas,
body[class*="theme-"] .nt-score-box canvas { background: var(--panel); border-color: var(--border); }
body[class*="theme-"] .nt-toolbar label { color: var(--muted); }
body[class*="theme-"] .nt-status { color: var(--accent); }
`;

let styleEl = null;

export function applyTheme(id, visualizer) {
    if (!THEMES[id]) id = 'default';
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.textContent = css + SHARED;
        document.head.appendChild(styleEl);
    }
    [...document.body.classList].filter(c => c.startsWith('theme-'))
        .forEach(c => document.body.classList.remove(c));
    if (id !== 'default') document.body.classList.add('theme-' + id);

    // kolor spadających nut
    if (visualizer) visualizer.noteColor = THEMES[id].accent;
}