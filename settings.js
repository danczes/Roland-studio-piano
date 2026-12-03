// settings.js - panel ustawień aplikacji
// Aby dodać nowe ustawienie, dopisz obiekt do tablicy SETTINGS_DEFINITIONS.
import { THEMES, applyTheme } from './themes.js';

const STORAGE_KEY = 'piano_settings';

const SETTINGS_DEFINITIONS = [
    {
        key: 'showNoteNames',
        label: 'Pokaż dźwięki',
        description: 'Wyświetla nazwy dźwięków (C, D, E...) na wszystkich klawiszach',
        type: 'toggle',
        default: false,
        apply: (value, ctx) => {
            ctx.pianoView.container.classList.toggle('show-all-labels', value);
        }
    },
    {
        key: 'theme',
        label: 'Motyw',
        description: 'Kolory całej aplikacji',
        type: 'choice',
        options: Object.entries(THEMES).map(([id, t]) => ({ value: id, label: t.label })),
        default: 'default',
        apply: (value, ctx) => applyTheme(value, ctx.visualizer)
    }
];

const BLACK_NOTES = [1, 3, 6, 8, 10];

const CSS = `
.settings-gear {
    position: fixed; top: 5px; right: 64px; z-index: 10000;
    width: 40px; height: 40px; border-radius: 50%;
    border: 1px solid rgba(255,255,255,0.15);
    background: rgba(30,30,30,0.9); color: #ddd;
    font-size: 22px; line-height: 1; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: transform .3s, background .2s;
}
.settings-gear:hover { background: rgba(60,60,60,0.95); transform: rotate(45deg); }

.settings-gear.in-nav {
    position: static;
    width: 32px; height: 32px;
    font-size: 18px;
    background: #1e1e24;
    border: 1px solid #3b3b4d;
    color: #4dadf7;
    z-index: auto;
}
.settings-gear.in-nav:hover {
    background: #ff922b;
    border-color: #ff922b;
    color: #fff;
}

.settings-panel {
    position: fixed; top: 56px; right: 20px; z-index: 10000;
    width: 300px; padding: 16px; border-radius: 12px;
    background: #1e1e1e; color: #eee;
    border: 1px solid rgba(255,255,255,0.12);
    box-shadow: 0 8px 30px rgba(0,0,0,0.6);
    font-family: inherit; display: none;
}
.settings-panel.open { display: block; }
.settings-panel h3 { margin: 0 0 12px; font-size: 16px; color: #ffd700; }
.settings-row {
    display: flex; align-items: center; justify-content: space-between;
    gap: 12px; padding: 10px 0; border-top: 1px solid rgba(255,255,255,0.08);
}
.settings-row .s-text { flex: 1; }
.settings-row .s-label { font-size: 14px; }
.settings-row .s-desc { font-size: 11px; color: #999; margin-top: 2px; }

.s-switch { position: relative; width: 44px; height: 24px; flex-shrink: 0; }
.s-switch input { opacity: 0; width: 0; height: 0; }
.s-slider {
    position: absolute; inset: 0; background: #555; border-radius: 24px;
    cursor: pointer; transition: background .2s;
}
.s-slider::before {
    content: ''; position: absolute; width: 18px; height: 18px;
    left: 3px; top: 3px; background: #fff; border-radius: 50%;
    transition: transform .2s;
}
.s-switch input:checked + .s-slider { background: #00d2ff; }
.s-switch input:checked + .s-slider::before { transform: translateX(20px); }

.s-select {
    background: #2a2a2a; color: #eee; border: 1px solid #555;
    border-radius: 6px; padding: 6px 8px; font-size: 13px; cursor: pointer;
}

/* Etykiety dźwięków widoczne na stałe */
.show-all-labels .key-label {
    opacity: 1 !important;
    visibility: visible !important;
    transform: none !important;
    font-size: 10px;
    z-index: 5;
}
.show-all-labels .key-label.label-white {
    top: auto !important;
    bottom: 18px;
    margin-top: 0 !important;
    color: #333 !important;
}
.show-all-labels .key-label.label-black {
    top: 100px !important;
    margin-top: 0 !important;
    color: #ddd !important;
    font-size: 8px;
}
`;

export class Settings {
    constructor(pianoView, visualizer) {
        this.pianoView = pianoView;
        this.visualizer = visualizer;
        this.values = this.load();

        this.injectStyles();
        this.tagLabels();
        this.buildUI();
        this.applyAll();
    }

    // wszystko, co ustawienia mogą zmieniać, przekazujemy w jednym obiekcie
    get ctx() {
        return { pianoView: this.pianoView, visualizer: this.visualizer };
    }

    load() {
        let saved = {};
        try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (e) {}
        const values = {};
        SETTINGS_DEFINITIONS.forEach(def => {
            values[def.key] = saved[def.key] !== undefined ? saved[def.key] : def.default;
        });
        return values;
    }

    save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
    }

    get(key) {
        return this.values[key];
    }

    set(key, value) {
        this.values[key] = value;
        this.save();
        const def = SETTINGS_DEFINITIONS.find(d => d.key === key);
        if (def) def.apply(value, this.ctx);
    }

    applyAll() {
        SETTINGS_DEFINITIONS.forEach(def =>
            def.apply(this.values[def.key], this.ctx)
        );
    }

    // Oznacza etykiety jako białe/czarne, żeby można je było inaczej ustawić w CSS
    tagLabels() {
        this.pianoView.labelsMap.forEach((label, midi) => {
            label.classList.add(BLACK_NOTES.includes(midi % 12) ? 'label-black' : 'label-white');
        });
    }

    injectStyles() {
        const style = document.createElement('style');
        style.textContent = CSS;
        document.head.appendChild(style);
    }

    buildUI() {
        const gear = document.createElement('button');
        gear.className = 'settings-gear';
        gear.title = 'Ustawienia';
        gear.innerHTML = '⚙';

        const panel = document.createElement('div');
        panel.className = 'settings-panel';
        panel.innerHTML = '<h3>Ustawienia</h3>';

        SETTINGS_DEFINITIONS.forEach(def => {
            const row = document.createElement('div');
            row.className = 'settings-row';

            const text = `
                <div class="s-text">
                    <div class="s-label">${def.label}</div>
                    ${def.description ? `<div class="s-desc">${def.description}</div>` : ''}
                </div>`;

            if (def.type === 'choice') {
                row.innerHTML = `
                    ${text}
                    <select class="s-select">
                        ${def.options.map(o =>
                            `<option value="${o.value}" ${this.values[def.key] === o.value ? 'selected' : ''}>${o.label}</option>`
                        ).join('')}
                    </select>`;
                row.querySelector('select').addEventListener('change', (e) => {
                    this.set(def.key, e.target.value);
                });
            } else {
                row.innerHTML = `
                    ${text}
                    <label class="s-switch">
                        <input type="checkbox" ${this.values[def.key] ? 'checked' : ''}>
                        <span class="s-slider"></span>
                    </label>`;
                row.querySelector('input').addEventListener('change', (e) => {
                    this.set(def.key, e.target.checked);
                });
            }

            panel.appendChild(row);
        });

        gear.addEventListener('click', (e) => {
            e.stopPropagation();
            panel.classList.toggle('open');
        });
        panel.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', () => panel.classList.remove('open'));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') panel.classList.remove('open');
        });

        const navRight = document.querySelector('.nav-right');
        if (navRight) {
            gear.classList.add('in-nav');
            navRight.style.gap = '10px';
            navRight.insertBefore(gear, navRight.firstChild); // zębatka po lewej od "!"
        } else {
            document.body.appendChild(gear);
        }
        document.body.appendChild(panel);
    }
}