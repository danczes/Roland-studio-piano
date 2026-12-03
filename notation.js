// notation.js - zakładka "Nuty": pięciolinia na żywo + nagrywanie do zapisu nutowego (metra, swing, artykulacja, dynamika, pedał sustain)

const ALLOWED = [16, 12, 8, 6, 4, 3, 2, 1]; // długości w szesnastkach (16 = cała nuta)
const ALIGN = { 16: 16, 12: 4, 8: 4, 6: 2, 4: 2, 3: 1, 2: 2, 1: 1 };

const TIME_SIGS = {
    '4/4': { beats: 4, beatType: 4, measureLen: 16, beamGroup: 4, countBeats: 4, countUnit: 4 },
    '3/4': { beats: 3, beatType: 4, measureLen: 12, beamGroup: 4, countBeats: 3, countUnit: 4 },
    '2/4': { beats: 2, beatType: 4, measureLen: 8,  beamGroup: 4, countBeats: 2, countUnit: 4 },
    '6/8': { beats: 6, beatType: 8, measureLen: 12, beamGroup: 6, countBeats: 2, countUnit: 6 },
};

const STYLES = {
    straight: 'Prosty',
    swing:    'Swing',
    natural:  'Naturalny',
};

const DUR = {
    16: { filled: false, stem: false, flags: 0, dots: 0 },
    12: { filled: false, stem: true,  flags: 0, dots: 1 },
    8:  { filled: false, stem: true,  flags: 0, dots: 0 },
    6:  { filled: true,  stem: true,  flags: 0, dots: 1 },
    4:  { filled: true,  stem: true,  flags: 0, dots: 0 },
    3:  { filled: true,  stem: true,  flags: 1, dots: 1 },
    2:  { filled: true,  stem: true,  flags: 1, dots: 0 },
    1:  { filled: true,  stem: true,  flags: 2, dots: 0 },
};

const LETTERS_SHARP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
const LETTERS_FLAT  = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
const BLACK = [1, 3, 6, 8, 10];

const CLEF_FONT = "'Segoe UI Symbol','Noto Music','Apple Symbols',serif";
const BASS_LIFT = 0.5;
const STAFF_GAP = 2.5;

const CSS = `
#notation-live, #notation-score { display: none; width: 100%; max-width: 1100px; box-sizing: border-box; }
.view-notes #notation-live, .view-notes #notation-score { display: block; }
.view-notes #notes-canvas { display: none !important; }
.view-notes .recorder-controls { display: none !important; }
.view-notes ~ #recordings-section { display: none !important; }
.view-notes #piano-wrapper { margin-top: 20px !important; }
.view-notes #chord-display { display: none !important; }

#notation-live { margin: 10px auto 0; display: none; }
.view-notes #notation-live { display: flex; justify-content: center; }
#notation-live canvas, .nt-score-box canvas { background: #16161a; border-radius: 12px; border: 1px solid #23232e; }

#notation-score { margin: 30px auto 40px; padding: 0 20px; }
.nt-toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 14px; }
.nt-toolbar label { font-size: 13px; color: #aaa; display: flex; align-items: center; gap: 6px; }
.nt-toolbar input[type=number], .nt-toolbar select { background: #0d0d11; color: #fff; border: 1px solid #2b2b36; border-radius: 6px; padding: 6px; }
.nt-toolbar input[type=number] { width: 58px; }
.nt-status { font-size: 13px; color: #00d2ff; }
.nt-small-btn { background: #0d0d11; color: #aaa; border: 1px solid #2b2b36; border-radius: 6px; padding: 8px 14px; cursor: pointer; font-size: 13px; }
.nt-small-btn:hover { background: #1a1a24; color: #fff; }
.nt-small-btn.on { color: #00d2ff; border-color: #00d2ff; }
.nt-score-box { overflow-x: auto; }

.nt-list { list-style: none; padding: 0; margin: 20px 0 0; display: flex; flex-direction: column; gap: 10px; }
.nt-item { background: #16161a; border: 1px solid #23232e; border-radius: 12px; padding: 12px 16px; }
.nt-item-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.nt-name { font-size: 15px; color: #fff; font-weight: 600; }
.nt-meta { font-size: 12px; color: #888; display: flex; gap: 12px; margin-top: 4px; flex-wrap: wrap; }
.nt-item-actions { display: flex; gap: 8px; }
.nt-item-body { margin-top: 14px; }
.nt-dl { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.nt-empty { color: #777; font-size: 14px; text-align: center; padding: 24px 0; list-style: none; }

.nt-seek { display: none; align-items: center; gap: 10px; margin-top: 10px; }
.nt-item.playing .nt-seek { display: flex; }
.nt-seek input { flex: 1; accent-color: #00d2ff; cursor: pointer; }
.nt-time { font-size: 12px; color: #888; font-variant-numeric: tabular-nums; }
`;

function velToDynamic(vel) {
    if (vel == null) return null;
    if (vel < 32)  return 'pp';
    if (vel < 52)  return 'p';
    if (vel < 72)  return 'mp';
    if (vel < 92)  return 'mf';
    if (vel < 112) return 'f';
    return 'ff';
}

const DYN_LEVEL = { pp: 0, p: 1, mp: 2, mf: 3, f: 4, ff: 5 };
const DYN_NAMES = ['pp', 'p', 'mp', 'mf', 'f', 'ff'];
const VEL_EDGES = [32, 52, 72, 92, 112];
const levelOf = v => VEL_EDGES.filter(e => v >= e).length;

// Zwraca Map: element (item) -> nazwa dynamiki, tylko tam, gdzie oznaczenie ma sens
function planDynamics(items, mLen) {
    const HYST = 6;          // margines nad/pod progiem, żeby zmienić poziom
    const NEED_SMALL = 3;    // ile kolejnych nut musi utrzymać nowy poziom (zmiana o 1)
    const NEED_BIG = 2;      // j.w. dla zmiany o >= 2 stopnie
    const MIN_GAP = mLen;    // min. odstęp między oznaczeniami (w szesnastkach)
    const WIN = 2;           // okno wygładzania: i-2 .. i+2

    const plan = new Map();
    const seq = [];
    let pos = 0;
    items.forEach(it => {
        if (!it.rest) seq.push({ it, pos });
        pos += it.len;
    });
    if (!seq.length) return plan;

    const vels = seq.map(x => x.it.vel || 80);
    const smooth = vels.map((_, i) => {
        let s = 0, c = 0;
        for (let k = Math.max(0, i - WIN); k <= Math.min(vels.length - 1, i + WIN); k++) { s += vels[k]; c++; }
        return s / c;
    });

    let cur = levelOf(smooth[0]);
    plan.set(seq[0].it, DYN_NAMES[cur]);
    let lastPos = seq[0].pos;
    let cand = cur, run = 0;

    for (let i = 1; i < seq.length; i++) {
        const v = smooth[i];
        let lv = levelOf(v);
        // histereza
        if (lv > cur && v < VEL_EDGES[cur] + HYST) lv = cur;
        if (lv < cur && v > VEL_EDGES[cur - 1] - HYST) lv = cur;

        if (lv === cur) { cand = cur; run = 0; continue; }

        if (lv === cand) run++; else { cand = lv; run = 1; }

        const need = Math.abs(lv - cur) >= 2 ? NEED_BIG : NEED_SMALL;
        if (run >= need && seq[i].pos - lastPos >= MIN_GAP) {
            plan.set(seq[i].it, DYN_NAMES[lv]);
            cur = lv;
            lastPos = seq[i].pos;
            cand = cur; run = 0;
        }
    }
    return plan;
}
function spell(midi, sign) {
    const pc = midi % 12;
    const oct = Math.floor(midi / 12) - 1;
    const letter = (sign === 'flat' ? LETTERS_FLAT : LETTERS_SHARP)[pc];
    return { midi, d: oct * 7 + letter, acc: BLACK.includes(pc) ? (sign === 'flat' ? '♭' : '♯') : '' };
}

function noteName(n) {
    const l = 'CDEFGAB'[n.d % 7];
    return l + (n.acc === '♯' ? '#' : n.acc === '♭' ? 'b' : '') + Math.floor(n.d / 7);
}

const yOf = (d, y30, ls) => y30 - (d - 30) * ls / 2 + (d < 28 ? STAFF_GAP * ls : 0);

function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

function setupCanvas(canvas, w, h, scale) {
    const s = scale || Math.max(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * s);
    canvas.height = Math.round(h * s);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(s, 0, 0, s, 0, 0);
    return ctx;
}

function drawStaves(ctx, x1, x2, y30, ls, color, clefColor) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    for (const base of [30, 18]) {
        for (let i = 0; i < 5; i++) {
            const y = Math.round(yOf(base + i * 2, y30, ls)) + 0.5;
            line(ctx, x1, y, x2, y);
        }
    }
    line(ctx, x1 + 0.5, yOf(38, y30, ls), x1 + 0.5, yOf(18, y30, ls));

    ctx.fillStyle = clefColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    drawClef(ctx, '𝄞', x1 + 8, yOf(32, y30, ls), 3.6, 2.0, ls);
    drawClef(ctx, '𝄢', x1 + 8, yOf(24, y30, ls) - BASS_LIFT * ls, 0.8, 2.0, ls);
}

function drawClef(ctx, glyph, x, yRef, topSp, botSp, ls) {
    ctx.font = `100px ${CLEF_FONT}`;
    const m = ctx.measureText(glyph);
    const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
    if (!asc && !desc) {
        ctx.font = `${ls * 4}px ${CLEF_FONT}`;
        ctx.fillText(glyph, x, yRef + ls);
        return;
    }
    const k = ((topSp + botSp) * ls) / (asc + desc);
    ctx.font = `${100 * k}px ${CLEF_FONT}`;
    ctx.fillText(glyph, x, yRef - topSp * ls + asc * k);
}

function stemUp(info) { return (info.lo + info.hi) / 2 < info.mid; }

function drawStem(ctx, info, flags, y30, ls, color) {
    const up = stemUp(info);
    const sx = up ? info.x + info.rx - 0.6 : info.x - info.rx + 0.6;
    const yLow = yOf(info.lo, y30, ls), yHigh = yOf(info.hi, y30, ls);
    const tip = up ? yHigh - ls * 3.3 : yLow + ls * 3.3;
    ctx.strokeStyle = color; ctx.lineWidth = 1.3;
    line(ctx, sx, up ? yLow : yHigh, sx, tip);
    for (let i = 0; i < flags; i++) {
        const dir = up ? 1 : -1;
        const fy = tip + dir * i * ls * 0.55;
        ctx.beginPath();
        ctx.moveTo(sx, fy);
        ctx.quadraticCurveTo(sx + ls * 0.3, fy + dir * ls * 0.8, sx + ls * 0.9, fy + dir * ls * 1.7);
        ctx.stroke();
    }
}

function drawBeamGroup(ctx, infos, y30, ls, color) {
    const avg = infos.reduce((s, i) => s + ((i.lo + i.hi) / 2 - i.mid), 0) / infos.length;
    const up = avg < 0;
    const th = ls * 0.5;
    let tip = up ? Infinity : -Infinity;
    infos.forEach(i => {
        tip = up ? Math.min(tip, yOf(i.hi, y30, ls) - ls * 3.3)
                 : Math.max(tip, yOf(i.lo, y30, ls) + ls * 3.3);
    });
    const xs = infos.map(i => up ? i.x + i.rx - 0.6 : i.x - i.rx + 0.6);

    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.3;
    infos.forEach((i, k) => {
        const y0 = up ? yOf(i.lo, y30, ls) : yOf(i.hi, y30, ls);
        line(ctx, xs[k], y0, xs[k], tip);
    });

    const by = up ? tip : tip - th;
    ctx.fillRect(xs[0] - 0.65, by, xs[xs.length - 1] - xs[0] + 1.3, th);

    const by2 = up ? by + th * 1.7 : by - th * 1.7;
    infos.forEach((i, k) => {
        if (i.flags < 2) return;
        const prev = infos[k - 1], next = infos[k + 1];
        if (next && next.flags >= 2) {
            ctx.fillRect(xs[k], by2, xs[k + 1] - xs[k], th);
        } else if (!(prev && prev.flags >= 2)) {
            const x1 = next ? xs[k] : xs[k] - ls * 1.1;
            ctx.fillRect(x1, by2, ls * 1.1, th);
        }
    });
}

function drawGroup(ctx, x, notes, o, y30, ls, color, defer) {
    if (!notes.length) return null;
    const rx = ls * 0.66, ry = ls * 0.47;
    const sorted = [...notes].sort((a, b) => a.d - b.d);
    const lo = sorted[0].d, hi = sorted[sorted.length - 1].d;
    const treble = sorted[0].midi >= 60;
    const bottom = treble ? 30 : 18, top = treble ? 38 : 26, mid = treble ? 34 : 22;

    const flip = sorted.map(() => false);
    for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].d - sorted[i - 1].d === 1 && !flip[i - 1]) flip[i] = true;
    }
    const anyFlip = flip.some(Boolean);

    ctx.strokeStyle = color; ctx.lineWidth = 1.2;
    const lx1 = x - rx - 4, lx2 = x + rx + 4 + (anyFlip ? 2 * rx : 0);
    for (let L = bottom - 2; L >= lo; L -= 2) line(ctx, lx1, yOf(L, y30, ls), lx2, yOf(L, y30, ls));
    for (let L = top + 2; L <= hi; L += 2) line(ctx, lx1, yOf(L, y30, ls), lx2, yOf(L, y30, ls));

    sorted.forEach((n, i) => {
        const nx = x + (flip[i] ? 2 * rx - 1 : 0);
        const ny = yOf(n.d, y30, ls);
        ctx.beginPath();
        ctx.ellipse(nx, ny, rx, ry, -0.35, 0, Math.PI * 2);
        if (o.filled) { ctx.fillStyle = color; ctx.fill(); }
        else { ctx.lineWidth = 1.7; ctx.strokeStyle = color; ctx.stroke(); }
        if (o.dots) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(nx + rx + 5, ny + (n.d % 2 === 0 ? -ls / 2 : 0), 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    const placed = [];
    ctx.font = `${ls * 2.2}px 'Segoe UI Symbol', serif`;
    ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [...sorted].reverse().forEach(n => {
        if (!n.acc) return;
        let col = 0;
        while (placed.some(p => p.col === col && Math.abs(p.d - n.d) < 6)) col++;
        placed.push({ d: n.d, col });
        ctx.fillText(n.acc, x - rx - 3 - col * ls * 0.9, yOf(n.d, y30, ls));
    });
    ctx.textAlign = 'left';

    const info = { x, rx, lo, hi, mid, flags: o.flags };
    if (o.stem && !(defer && o.flags > 0)) drawStem(ctx, info, o.flags, y30, ls, color);
    return info;
}

function drawRest(ctx, x, len, y30, ls, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.6;
    for (const mid of [34, 22]) {
        const ym = yOf(mid, y30, ls);
        if (len === 16) {
            ctx.fillRect(x - 6, yOf(mid + 2, y30, ls), 12, ls * 0.5);
        } else if (len === 8 || len === 12) {
            ctx.fillRect(x - 6, ym - ls * 0.5, 12, ls * 0.5);
        } else if (len === 4 || len === 6) {
            ctx.beginPath();
            ctx.moveTo(x - 2, ym - ls * 1.3);
            ctx.lineTo(x + 3, ym - ls * 0.6);
            ctx.lineTo(x - 3, ym + ls * 0.1);
            ctx.lineTo(x + 2, ym + ls * 0.8);
            ctx.stroke();
        } else {
            line(ctx, x + 3, ym - ls * 0.8, x - 2, ym + ls * 0.9);
            ctx.beginPath(); ctx.arc(x - 3, ym - ls * 0.5, 2, 0, Math.PI * 2); ctx.fill();
            if (len === 1) { ctx.beginPath(); ctx.arc(x - 5, ym + ls * 0.1, 2, 0, Math.PI * 2); ctx.fill(); }
        }
        if (len === 12 || len === 6 || len === 3) {
            ctx.beginPath(); ctx.arc(x + 10, ym - ls * 0.25, 1.8, 0, Math.PI * 2); ctx.fill();
        }
    }
}

const L = { ls: 10, marginX: 20, clefW: 72, unitPx: 12.5 };
const measureWidthFor = mLen => Math.max(150, Math.round(32 + mLen * L.unitPx));
const scoreW = boxW => Math.max(600, Math.min(1100, (boxW || 900) - 40));
const perLineFor = (boxW, mW) => Math.max(1, Math.floor((scoreW(boxW) - 2 * L.marginX - L.clefW) / mW));

const SCORES_KEY = 'piano_notation_scores';
const SESSIONS_KEY = 'piano_sessions';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeName = s => (s || 'nuty').replace(/[^\w\-ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+/g, '_');
const fmtTime = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};

export class Notation {
    constructor(analyzer) {
        this.analyzer = analyzer;
        this.sign = 'sharp';
        this.visible = false;
        this.pressed = new Set();

        this.pedalDown = false;
        this.pedalEvents = [];
        this.playPedal = false;

        this.state = 'idle'; // idle | count | rec
        this.bpm = 100;
        this.timeSig = '4/4';
        this.style = 'straight';
        this.grid = 1;
        this.showDynamics = true;
        this.metronome = true;
        this.t0 = null;
        this.notes = [];
        this.open = {};
        this.timer = null;
        this.audioCtx = null;

        this.scoreCache = {};
        this.openIds = new Set();
        this.player = null;
        this.hooks = null;
        this.seekDrag = false;

        this.injectStyles();
        this.buildMenuItem();
        this.buildUI();
        this.drawLive();
        this.renderList();
    }

    injectStyles() {
        const s = document.createElement('style');
        s.textContent = CSS;
        document.head.appendChild(s);
    }

    buildMenuItem() {
        const nav = document.querySelector('.menu-nav') || document.querySelector('.side-menu');
        if (!nav) return;
        const btn = document.createElement('button');
        btn.className = 'menu-item';
        btn.dataset.view = 'notes';
        btn.innerHTML = '<span class="menu-icon">🎼</span><span class="menu-label">Nuty</span>';
        nav.appendChild(btn);
    }

    buildUI() {
        const main = document.querySelector('.app-main-content') || document.body;

        this.liveWrap = document.createElement('div');
        this.liveWrap.id = 'notation-live';
        this.liveCanvas = document.createElement('canvas');
        this.liveWrap.appendChild(this.liveCanvas);
        this.followCanvas = document.createElement('canvas');
        this.followCanvas.style.display = 'none';
        this.liveWrap.appendChild(this.followCanvas);
        this.LIVE_W = 520; this.LIVE_H = 310 + STAFF_GAP * 10; this.LIVE_LS = 10;
        this.liveCtx = setupCanvas(this.liveCanvas, this.LIVE_W, this.LIVE_H);

        const pw = document.getElementById('piano-wrapper');
        if (pw && pw.parentNode) pw.parentNode.insertBefore(this.liveWrap, pw);
        else main.appendChild(this.liveWrap);

        this.scoreWrap = document.createElement('div');
        this.scoreWrap.id = 'notation-score';
        this.scoreWrap.innerHTML = `
            <div class="nt-toolbar">
                <button class="ctrl-btn record-btn" id="nt-rec"><span class="btn-icon">⏺</span><span class="btn-label">Nagraj do nut</span></button>
                <label>Metrum
                    <select id="nt-timesig">
                        <option value="4/4" selected>4/4</option>
                        <option value="3/4">3/4</option>
                        <option value="6/8">6/8</option>
                        <option value="2/4">2/4</option>
                    </select>
                </label>
                <label>Tempo <input type="number" id="nt-bpm" min="30" max="240" value="100"> BPM</label>
                <label>Styl
                    <select id="nt-style">
                        <option value="straight" selected>Prosty (równy)</option>
                        <option value="swing">Swing (nierówne ósemki)</option>
                        <option value="natural">Naturalny (artykulacja)</option>
                    </select>
                </label>
                <label>Siatka
                    <select id="nt-grid">
                        <option value="4">ćwierćnuty</option>
                        <option value="2" >ósemki</option>
                        <option value="1" selected>szesnastki</option>
                    </select>
                </label>
                <label><input type="checkbox" id="nt-dyn" checked> Dynamika</label>
                <label><input type="checkbox" id="nt-metro" checked> Metronom</label>
                <span class="nt-status" id="nt-status">Ustaw metrum, styl oraz tempo i kliknij Nagraj.</span>
            </div>
            <ul class="nt-list" id="nt-list"></ul>
        `;
        main.appendChild(this.scoreWrap);

        this.btnRec = this.scoreWrap.querySelector('#nt-rec');
        this.timeSigInput = this.scoreWrap.querySelector('#nt-timesig');
        this.bpmInput = this.scoreWrap.querySelector('#nt-bpm');
        this.styleInput = this.scoreWrap.querySelector('#nt-style');
        this.gridInput = this.scoreWrap.querySelector('#nt-grid');
        this.dynInput = this.scoreWrap.querySelector('#nt-dyn');
        this.metroInput = this.scoreWrap.querySelector('#nt-metro');
        this.statusEl = this.scoreWrap.querySelector('#nt-status');
        this.listEl = this.scoreWrap.querySelector('#nt-list');

        this.btnRec.addEventListener('click', () => this.state === 'idle' ? this.start() : this.stop());

        this.listEl.addEventListener('click', (e) => {
            const btn = e.target.closest('button[data-act]');
            if (!btn) return;
            const li = btn.closest('.nt-item');
            const id = +li.dataset.id;
            const act = btn.dataset.act;
            if (act === 'toggle') this.toggleItem(li, id);
            else if (act === 'rename') this.renameScore(id);
            else if (act === 'del') this.deleteScore(id);
            else if (act === 'png') this.exportPNG(id);
            else if (act === 'xml') this.exportMusicXML(id);
            else if (act === 'pdf') this.exportPDF(id);
            else if (act === 'play') this.play(id);
            else if (act === 'stop') this.stopPlayback();
        });

        this.listEl.addEventListener('pointerdown', (e) => {
            if (e.target.matches('.nt-seek input')) this.seekDrag = true;
        });
        this.listEl.addEventListener('input', (e) => {
            if (!e.target.matches('.nt-seek input')) return;
            e.target.closest('.nt-seek').querySelector('[data-r="cur"]').textContent = fmtTime(+e.target.value);
        });
        this.listEl.addEventListener('change', (e) => {
            if (!e.target.matches('.nt-seek input')) return;
            this.seekDrag = false;
            this.seekTo(+e.target.value);
        });
    }

    setStatus(t) { this.statusEl.textContent = t; }

    // ===== zapis lokalny =====
    loadScores() {
        try { return JSON.parse(localStorage.getItem(SCORES_KEY)) || []; }
        catch { return []; }
    }

    saveScores(list) {
        try { localStorage.setItem(SCORES_KEY, JSON.stringify(list)); }
        catch (e) { console.error(e); alert('Nie udało się zapisać nagrania (pamięć przeglądarki pełna?).'); }
    }

    getScoreData(id) { return this.loadScores().find(s => s.id === id); }

    getMeasures(s) {
        if (!this.scoreCache[s.id]) {
            this.scoreCache[s.id] = this.transcribe(
                s.notes,
                s.bpm,
                s.grid,
                s.pedal,
                s.timeSig || '4/4',
                s.style || 'straight',
                s.showDynamics !== false
            );
        }
        return this.scoreCache[s.id];
    }

    duration(s) {
        return Math.max(0, ...s.notes.map(n => n.end));
    }

    renameScore(id) {
        const scores = this.loadScores();
        const s = scores.find(x => x.id === id);
        if (!s) return;
        const name = prompt('Nowy tytuł:', s.name);
        if (name === null) return;
        const trimmed = name.trim();
        if (!trimmed) return;
        s.name = trimmed;
        this.saveScores(scores);
        if (s.sessionId) this.updateSession(s.sessionId, x => { x.name = trimmed; });
        this.renderList();
    }

    deleteScore(id) {
        if (!confirm('Czy na pewno chcesz usunąć to nagranie? (zniknie też z zakładki Record)')) return;
        const s = this.getScoreData(id);
        if (s && s.sessionId) this.removeSession(s.sessionId);
        this.removeScore(id);
    }

    removeScore(id) {
        if (this.player && this.player.id === id) this.stopPlayback();
        this.saveScores(this.loadScores().filter(s => s.id !== id));
        delete this.scoreCache[id];
        this.openIds.delete(id);
        this.renderList();
    }

    // ===== powiązanie z sesjami z Record =====
    updateSession(sid, fn) {
        try {
            const list = JSON.parse(localStorage.getItem(SESSIONS_KEY)) || [];
            const s = list.find(x => x.id === sid);
            if (!s) return;
            fn(s);
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
        } catch (e) { console.error(e); }
    }

    removeSession(sid) {
        try {
            const list = (JSON.parse(localStorage.getItem(SESSIONS_KEY)) || []).filter(x => x.id !== sid);
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
        } catch (e) { console.error(e); }
    }

    // wołane z app.js, gdy ktoś zmieni nazwę / usunie sesję w Record
    renameLinkedScore(sid, name) {
        const scores = this.loadScores();
        const s = scores.find(x => x.sessionId === sid);
        if (!s) return;
        s.name = name;
        this.saveScores(scores);
        this.renderList();
    }

    removeLinkedScore(sid) {
        const s = this.loadScores().find(x => x.sessionId === sid);
        if (s) this.removeScore(s.id);
    }

    hasScoreFor(sid) {
        return this.loadScores().some(s => s.sessionId === sid);
    }

    // Record -> Nuty: zamienia sesję na zapis nutowy
    importSession(session) {
        const bpmAns = prompt('Tempo nagrania (BPM):', this.bpmInput.value || 100);
        if (bpmAns === null) return false;
        const bpm = Math.min(240, Math.max(30, parseInt(bpmAns) || 100));

        const evs = [...(session.events || [])].sort((a, b) => a.timestamp - b.timestamp);
        const open = {}, notes = [], pedal = [];
        const lastT = evs.length ? evs[evs.length - 1].timestamp : 0;

        evs.forEach(e => {
            if (e.type === 'noteOn') {
                open[e.note] = { start: e.timestamp, vel: e.velocity || 80 };
            } else if (e.type === 'noteOff' && open[e.note]) {
                const o = open[e.note];
                notes.push({ note: e.note, start: o.start, end: Math.max(e.timestamp, o.start + 1), vel: o.vel });
                delete open[e.note];
            } else if (e.type === 'sustain') {
                const down = e.velocity !== 0;
                const last = pedal[pedal.length - 1];
                if (!last || last.down !== down) pedal.push({ t: e.timestamp, down });
            }
        });
        Object.keys(open).forEach(n => {
            const o = open[n];
            notes.push({ note: +n, start: o.start, end: Math.max(lastT, o.start + 1), vel: o.vel });
        });
        if (!notes.length) { alert('Ta sesja nie zawiera nut.'); return false; }

        // zapis zaczyna się od pierwszej nuty
        const shift = Math.min(...notes.map(n => n.start));
        const style = this.styleInput.value || 'straight';
        const scores = this.loadScores();
        scores.push({
            id: Date.now(),
            sessionId: session.id,
            name: session.name || 'Z nagrania',
            timestamp: Date.now(),
            bpm,
            timeSig: this.timeSigInput.value || '4/4',
            style,
            grid: style === 'swing' ? 2 : +this.gridInput.value,
            showDynamics: this.dynInput.checked,
            notes: notes.map(n => ({
                note: n.note,
                start: Math.round(n.start - shift),
                end: Math.round(n.end - shift),
                vel: n.vel
            })),
            pedal: pedal
                .map(p => ({ t: Math.max(0, Math.round(p.t - shift)), down: p.down }))
                .filter((p, i) => !(i === 0 && !p.down))
        });
        this.saveScores(scores);
        this.renderList();
        return true;
    }

    renderList() {
        const scores = this.loadScores();
        if (!scores.length) {
            this.listEl.innerHTML = '<li class="nt-empty">🎼 Nagraj swój pierwszy zapis nutowy!</li>';
            return;
        }
        this.listEl.innerHTML = [...scores].reverse().map(s => {
            const open = this.openIds.has(s.id);
            const dur = this.duration(s);
            const ts = s.timeSig || '4/4';
            const st = STYLES[s.style] || STYLES.straight;
            const date = new Date(s.timestamp).toLocaleDateString('pl-PL', {
                day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
            });
            return `
            <li class="nt-item" data-id="${s.id}">
                <div class="nt-item-head">
                    <div>
                        <div class="nt-name">${esc(s.name)}</div>
                        <div class="nt-meta">
                            <span>📅 ${date}</span>
                            <span>🎹 ${s.notes.length} nut</span>
                            <span>🎼 ${ts}</span>
                            <span>♩ ${s.bpm} BPM</span>
                            <span>🎵 ${st}</span>
                        </div>
                    </div>
                    <div class="nt-item-actions">
                        <button class="nt-small-btn" data-act="play" title="Odtwórz">▶</button>
                        <button class="nt-small-btn" data-act="stop" title="Stop" hidden>⏹</button>
                        <button class="nt-small-btn" data-act="toggle">${open ? 'Ukryj nuty' : 'Pokaż nuty'}</button>
                        <button class="nt-small-btn" data-act="rename" title="Zmień tytuł">✎</button>
                        <button class="nt-small-btn" data-act="del" title="Usuń">✕</button>
                    </div>
                </div>
                <div class="nt-seek">
                    <span class="nt-time" data-r="cur">00:00</span>
                    <input type="range" min="0" max="${dur}" value="0" step="10">
                    <span class="nt-time">${fmtTime(dur)}</span>
                </div>
                <div class="nt-item-body" ${open ? '' : 'hidden'}>
                    <div class="nt-dl">
                        <button class="nt-small-btn" data-act="png">⬇ PNG</button>
                        <button class="nt-small-btn" data-act="xml">⬇ MusicXML</button>
                        <button class="nt-small-btn" data-act="pdf">⬇ PDF</button>
                    </div>
                    <div class="nt-score-box"><canvas></canvas></div>
                </div>
            </li>`;
        }).join('');
        this.redrawOpen();
        this.updatePlayUI();
    }

    toggleItem(li, id) {
        const body = li.querySelector('.nt-item-body');
        const btn = li.querySelector('[data-act="toggle"]');
        if (this.openIds.has(id)) {
            this.openIds.delete(id);
            body.hidden = true;
            btn.textContent = 'Pokaż nuty';
        } else {
            this.openIds.add(id);
            body.hidden = false;
            btn.textContent = 'Ukryj nuty';
            this.drawItem(li);
        }
    }

    drawItem(li) {
        const s = this.getScoreData(+li.dataset.id);
        if (!s) return;
        const box = li.querySelector('.nt-score-box');
        this.renderScore(li.querySelector('canvas'), this.getMeasures(s), { boxW: box.clientWidth });
    }

    redrawOpen() {
        if (!this.visible) return;
        this.listEl.querySelectorAll('.nt-item').forEach(li => {
            if (this.openIds.has(+li.dataset.id)) this.drawItem(li);
        });
    }

    // ===== odtwarzanie =====
    play(id) {
        if (this.state !== 'idle') return;
        const p = this.player;
        if (p && p.id === id) {
            if (p.state === 'playing') this.pausePlayback();
            else this.runPlayback(p.t);
            return;
        }
        this.stopPlayback();
        const s = this.getScoreData(id);
        if (!s || !this.hooks) return;

        const events = [];
        s.notes.forEach(n => {
            events.push({ t: n.start, on: true, note: n.note });
            events.push({ t: n.end, on: false, note: n.note });
        });
        (s.pedal || []).forEach(e => events.push({ t: e.t, pedal: true, down: e.down }));
        const prio = e => e.pedal ? 1 : e.on ? 2 : 0;
        events.sort((a, b) => a.t - b.t || prio(a) - prio(b));

        const measures = this.getMeasures(s);
        this.player = {
            id, events, idx: 0, total: this.duration(s), state: 'playing', t: 0, startWall: 0, raf: null,
            measures, bpm: s.bpm, page: -1, base: null, fctx: null, info: null, boxW: 0
        };
        this.showFollow(measures.length > 0);
        this.runPlayback(0);
    }

    runPlayback(from) {
        const p = this.player;
        if (!p) return;
        p.state = 'playing';
        p.idx = p.events.findIndex(e => e.t >= from);
        if (p.idx < 0) p.idx = p.events.length;
        p.startWall = performance.now() - from;

        let pd = false;
        for (const e of p.events) { if (e.t >= from) break; if (e.pedal) pd = e.down; }
        this.playPedal = pd;
        if (this.hooks && this.hooks.pedal) this.hooks.pedal(pd);

        const frame = () => {
            const el = performance.now() - p.startWall;
            while (p.idx < p.events.length && p.events[p.idx].t <= el) {
                const e = p.events[p.idx++];
                if (e.pedal) {
                    this.playPedal = e.down;
                    if (this.hooks.pedal) this.hooks.pedal(e.down);
                }
                else if (e.on) this.hooks.on(e.note);
                else this.hooks.off(e.note);
            }
            this.setSeekUI(el);
            this.drawFollow(el);
            if (p.idx >= p.events.length && el >= p.total) { this.stopPlayback(); return; }
            p.raf = requestAnimationFrame(frame);
        };
        p.raf = requestAnimationFrame(frame);
        this.drawFollow(from);
        this.updatePlayUI();
    }

    pausePlayback() {
        const p = this.player;
        if (!p || p.state !== 'playing') return;
        cancelAnimationFrame(p.raf);
        p.t = performance.now() - p.startWall;
        p.state = 'paused';
        this.hooks.stopAll();
        this.releasePedal();
        this.pressed.clear();
        if (this.visible) this.drawLive();
        this.drawFollow(p.t);
        this.updatePlayUI();
    }

    seekTo(T) {
        const p = this.player;
        if (!p) return;
        cancelAnimationFrame(p.raf);
        this.hooks.stopAll();
        this.releasePedal();
        this.pressed.clear();
        if (this.visible) this.drawLive();
        if (p.state === 'playing') this.runPlayback(T);
        else { p.t = T; this.setSeekUI(T); this.drawFollow(T); }
    }

    stopPlayback() {
        const p = this.player;
        if (!p) return;
        cancelAnimationFrame(p.raf);
        this.player = null;
        this.showFollow(false);
        if (this.hooks) { this.hooks.stopAll(); this.releasePedal(); }
        this.pressed.clear();
        if (this.visible) this.drawLive();
        this.updatePlayUI();
    }

    setSeekUI(t) {
        const p = this.player;
        if (!p || this.seekDrag) return;
        const li = this.listEl.querySelector(`.nt-item[data-id="${p.id}"]`);
        if (!li) return;
        li.querySelector('.nt-seek input').value = Math.min(t, p.total);
        li.querySelector('[data-r="cur"]').textContent = fmtTime(t);
    }

    updatePlayUI() {
        const p = this.player;
        this.listEl.querySelectorAll('.nt-item').forEach(li => {
            const active = !!p && +li.dataset.id === p.id;
            const playing = active && p.state === 'playing';
            li.classList.toggle('playing', active);
            const btn = li.querySelector('[data-act="play"]');
            btn.textContent = playing ? '⏸' : '▶';
            btn.classList.toggle('on', playing);
            li.querySelector('[data-act="stop"]').hidden = !active;
            if (!active) {
                li.querySelector('.nt-seek input').value = 0;
                li.querySelector('[data-r="cur"]').textContent = '00:00';
            }
        });
        if (p && p.state === 'paused') this.setSeekUI(p.t);
    }

    showFollow(on) {
        this.followCanvas.style.display = on ? 'block' : 'none';
        this.liveCanvas.style.display = on ? 'none' : '';
    }

    drawFollow(t) {
        const p = this.player;
        if (!p || !p.measures || !p.measures.length) return;
        const ms = p.measures;
        const mLen = ms.measureLen || 16;
        const mW = measureWidthFor(mLen);
        const unit = 60000 / p.bpm / 4;
        const pos = Math.max(0, (t - (ms.off || 0)) / unit);
        const mIdx = Math.min(ms.length - 1, Math.floor(pos / mLen));
        const frac = Math.min(mLen, pos - mIdx * mLen);

        const boxW = this.liveWrap.clientWidth || 900;
        const perLine = perLineFor(boxW, mW);
        const curLine = Math.floor(mIdx / perLine);

        if (p.page !== curLine || p.boxW !== boxW) {
            p.base = p.base || document.createElement('canvas');
            p.info = this.renderScore(p.base, ms, { boxW, lineFrom: curLine, lineTo: curLine + 2 });
            if (!p.info) return;
            p.fctx = setupCanvas(this.followCanvas, p.info.W, p.info.H);
            p.page = curLine;
            p.boxW = boxW;
        }

        const { W, H, y30First, unitPx } = p.info;
        const ctx = p.fctx;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(p.base, 0, 0, W, H);

        if (this.playPedal) {
            ctx.fillStyle = '#00d2ff';
            ctx.font = 'italic bold 14px "Segoe UI", serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            ctx.fillText('Ped.', 8, H - 8);
        }

        const x = L.marginX + L.clefW + (mIdx - curLine * perLine) * mW + 16 + frac * unitPx;
        ctx.strokeStyle = '#00d2ff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.85;
        line(ctx, x, yOf(40, y30First, L.ls), x, yOf(16, y30First, L.ls));
        ctx.globalAlpha = 1;
    }

    // ===== API wywoływane z app.js =====
    setSign(sign) {
        if (sign === this.sign) return;
        this.sign = sign;
        if (this.visible) { this.drawLive(); this.redrawOpen(); }
    }

    setVisible(v) {
        this.visible = v;
        if (v) { this.drawLive(); this.redrawOpen(); }
        else {
            this.stopPlayback();
            if (this.state !== 'idle') this.stop();
        }
    }

    pedal(down) {
        down = !!down;
        if (down === this.pedalDown) return;
        this.pedalDown = down;
        if (this.visible) this.drawLive();
        if (this.state === 'idle' || this.t0 === null) return;
        const t = performance.now() - this.t0;
        if (t < 0) return;
        this.pedalEvents.push({ t: Math.round(t), down });
    }

    releasePedal() {
        this.playPedal = false;
        if (this.hooks && this.hooks.pedal) this.hooks.pedal(false);
    }

    noteOn(note, velocity = 80) {
        this.pressed.add(note);
        if (this.visible) this.drawLive();
        if (this.state === 'idle') return;

        const now = performance.now();
        if (this.t0 === null) {
            this.t0 = now;
            if (this.pedalDown) this.pedalEvents.push({ t: 0, down: true });
        }
        const t = now - this.t0;
        if (this.state === 'count' && t < -(60000 / this.bpm) * 0.25) return;
        this.open[note] = { start: Math.max(0, t), vel: velocity || 80 };
    }

    noteOff(note) {
        this.pressed.delete(note);
        if (this.visible) this.drawLive();
        if (this.open[note] !== undefined && this.t0 !== null) {
            const t = performance.now() - this.t0;
            const entry = this.open[note];
            this.notes.push({
                note,
                start: entry.start,
                end: Math.max(t, entry.start + 1),
                vel: entry.vel
            });
            delete this.open[note];
        }
    }

    // ===== nagrywanie =====
    getCtx() {
        if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
        return this.audioCtx;
    }

    click(accent) {
        const ctx = this.getCtx();
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = accent ? 1500 : 1000;
        g.gain.setValueAtTime(0.2, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        o.connect(g); g.connect(ctx.destination);
        o.start(); o.stop(ctx.currentTime + 0.06);
    }

    start() {
        this.stopPlayback();
        this.bpm = Math.min(240, Math.max(30, parseInt(this.bpmInput.value) || 100));
        this.timeSig = this.timeSigInput.value || '4/4';
        this.style = this.styleInput.value || 'straight';
        this.grid = this.style === 'swing' ? 2 : +this.gridInput.value;
        this.showDynamics = this.dynInput.checked;
        this.metronome = this.metroInput.checked;

        this.notes = []; this.open = {}; this.t0 = null; this.pedalEvents = [];
        this.btnRec.innerHTML = '<span class="btn-icon">⏹</span><span class="btn-label">Stop</span>';
        this.btnRec.classList.add('recording');

        if (!this.metronome) {
            this.state = 'rec';
            this.setStatus('Graj... (nagrywanie zacznie się od pierwszej nuty)');
            return;
        }

        const ts = TIME_SIGS[this.timeSig] || TIME_SIGS['4/4'];
        this.state = 'count';
        const beat = (60000 / this.bpm) * (ts.countUnit / 4);
        const start = performance.now();
        this.t0 = start + ts.countBeats * beat;
        let k = 0;
        const tick = () => {
            if (this.state === 'idle') return;
            this.click(k % ts.countBeats === 0);
            if (k < ts.countBeats) this.setStatus(`Odliczanie (${this.timeSig}): ${ts.countBeats - k}`);
            else {
                this.state = 'rec';
                this.setStatus('Nagrywam... (Stop, gdy skończysz)');
                if (this.pedalDown && !this.pedalEvents.length) this.pedalEvents.push({ t: 0, down: true });
            }
            k++;
            this.timer = setTimeout(tick, Math.max(0, start + k * beat - performance.now()));
        };
        tick();
    }

    stop() {
        clearTimeout(this.timer);
        this.state = 'idle';
        const endT = this.t0 === null ? 0 : performance.now() - this.t0;
        for (const n of Object.keys(this.open)) {
            const entry = this.open[n];
            this.notes.push({
                note: +n,
                start: entry.start,
                end: Math.max(endT, entry.start + 1),
                vel: entry.vel
            });
        }
        this.open = {};

        const lastP = this.pedalEvents[this.pedalEvents.length - 1];
        if (lastP && lastP.down) this.pedalEvents.push({ t: Math.round(Math.max(endT, 0)), down: false });

        this.btnRec.innerHTML = '<span class="btn-icon">⏺</span><span class="btn-label">Nagraj do nut</span>';
        this.btnRec.classList.remove('recording');

        if (!this.notes.length) {
            this.pedalEvents = [];
            this.setStatus('Nie nagrano żadnych nut.');
            return;
        }

        const defName = `Nuty ${new Date().toLocaleTimeString()}`;
        const answer = prompt('Podaj nazwę nagrania:', defName);

        // Anuluj -> odrzucamy nagranie, nic nie zapisujemy
        if (answer === null) {
            this.notes = []; this.pedalEvents = [];
            this.setStatus('Anulowano, nagranie nie zostało zapisane.');
            return;
        }
        const name = answer.trim() || defName;

        const scoreId = Date.now();
        const sessionId = scoreId + 1;

        const scores = this.loadScores();
        scores.push({
            id: scoreId,
            sessionId,
            name,
            timestamp: Date.now(),
            bpm: this.bpm,
            timeSig: this.timeSig,
            style: this.style,
            grid: this.grid,
            showDynamics: this.showDynamics,
            notes: this.notes.map(n => ({
                note: n.note,
                start: Math.round(n.start),
                end: Math.round(n.end),
                vel: n.vel || 80
            })),
            pedal: this.pedalEvents
        });
        this.saveScores(scores);
        this.saveAsSession(name, sessionId);

        this.notes = []; this.pedalEvents = [];
        this.setStatus(`Zapisano „${name}” (także w zakładce Record).`);
        this.renderList();
    }

    // Zapisuje surowe nagranie (bez kwantyzacji) w formacie sesji z zakładki Record
    saveAsSession(name, sessionId) {
        const events = [];
        this.notes.forEach(n => {
            const start = Math.max(0, Math.round(n.start));
            const end = Math.max(start + 1, Math.round(n.end));
            events.push({ type: 'noteOn',  note: n.note, velocity: n.vel || 80, timestamp: start });
            events.push({ type: 'noteOff', note: n.note, velocity: 0,           timestamp: end });
        });
        this.pedalEvents.forEach(e => {
            events.push({
                type: 'sustain', note: 64,
                velocity: e.down ? 64 : 0,
                timestamp: Math.max(0, Math.round(e.t))
            });
        });
        // przy tym samym czasie: najpierw noteOff, potem sustain, potem noteOn
        const prio = e => e.type === 'noteOff' ? 0 : e.type === 'sustain' ? 1 : 2;
        events.sort((a, b) => a.timestamp - b.timestamp || prio(a) - prio(b));

        try {
            const sessions = JSON.parse(localStorage.getItem(SESSIONS_KEY)) || [];
            sessions.push({
                id: sessionId,
                name,
                timestamp: Date.now(),
                events
            });
            localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
        } catch (e) { console.error(e); }
    }

    // ===== zamiana nagrania na takty =====
    transcribe(notes, bpm, grid, pedal, timeSig = '4/4', style = 'straight', showDynamics = true) {
        const ts = TIME_SIGS[timeSig] || TIME_SIGS['4/4'];
        const mLen = ts.measureLen;
        const g = style === 'swing' ? 2 : (grid || 2);
        const unit = 60000 / bpm / 4; // 1 szesnastka w ms
        const gridMs = unit * g;

        const sorted = [...notes].sort((a, b) => a.start - b.start);
        const CHORD_MS = Math.min(50, gridMs * 0.4);
        const clusters = [];
        for (const n of sorted) {
            const c = clusters[clusters.length - 1];
            if (c && n.start - c.first <= CHORD_MS) c.list.push(n);
            else clusters.push({ first: n.start, list: [n] });
        }
        clusters.forEach(c => {
            c.start = c.list.reduce((s, n) => s + n.start, 0) / c.list.length;
            const ends = c.list.map(n => n.end).sort((a, b) => a - b);
            c.end = ends[Math.floor(ends.length / 2)];
            c.midis = [...new Set(c.list.map(n => n.note))];
            c.vel = Math.round(c.list.reduce((s, n) => s + (n.vel || 80), 0) / c.list.length);
        });

        // Dla swingu druga ósemka w parze przesuwa się z +2 szesnastek na ~+2.67 (triola 2:1)
        const quantizeSixteenths = (tMs, offsetMs) => {
            const raw16 = Math.max(0, (tMs - offsetMs) / unit);
            if (style === 'swing') {
                const beatIdx = Math.floor(raw16 / 4);
                const inBeat = raw16 - beatIdx * 4;
                const d0 = Math.abs(inBeat - 0);
                const dSwing = Math.abs(inBeat - 2.67);
                const dNext = Math.abs(inBeat - 4);
                if (d0 <= dSwing && d0 <= dNext) return beatIdx * 4;
                if (dSwing <= dNext) return beatIdx * 4 + 2;
                return (beatIdx + 1) * 4;
            }
            return Math.max(0, Math.round(raw16 / g)) * g;
        };

        const snapSmart = (raw16) => {
            if (raw16 <= 0) return 0;
            if (style === 'swing') {
                const beatIdx = Math.floor(raw16 / 4);
                const inBeat = raw16 - beatIdx * 4;
                const d0 = Math.abs(inBeat - 0);
                const dSwing = Math.abs(inBeat - 2.67);
                const dNext = Math.abs(inBeat - 4);
                if (d0 <= dSwing && d0 <= dNext) return beatIdx * 4;
                if (dSwing <= dNext) return beatIdx * 4 + 2;
                return (beatIdx + 1) * 4;
            }

            // Jeśli wybrano szesnastki (grid === 1), sprawdzamy czy uderzenie jest blisko ósemki lub ćwierćnuty
            if (g === 1) {
                const nearQuarter = Math.round(raw16 / 4) * 4;
                if (Math.abs(raw16 - nearQuarter) <= 0.45) return nearQuarter;

                const nearEighth = Math.round(raw16 / 2) * 2;
                if (Math.abs(raw16 - nearEighth) <= 0.35) return nearEighth;

                return Math.round(raw16);
            }

            return Math.round(raw16 / g) * g;
        };

        const errAt = off => clusters.reduce((s, c) => {
            const raw16 = (c.start - off) / unit;
            if (style === 'swing') {
                const inBeat = ((raw16 % 4) + 4) % 4;
                const d = Math.min(Math.abs(inBeat - 0), Math.abs(inBeat - 2.67), Math.abs(inBeat - 4));
                return s + d / 2;
            }
            const x = (c.start - off) / gridMs;
            return s + Math.abs(x - Math.round(x));
        }, 0);

        const err0 = errAt(0);
        let off = 0, best = err0;
        for (let o = -gridMs / 2; o <= gridMs / 2; o += 3) {
            const e = errAt(o);
            if (e < best) { best = e; off = o; }
        }
        if (best > err0 * 0.85) off = 0;

        // pedał: przedziały w szesnastkach od początku utworu
        const pedalIv = [];
        let ps = null;
        [...(pedal || [])].sort((a, b) => a.t - b.t).forEach(e => {
            const u = Math.max(0, (e.t - off) / unit);
            if (e.down) { if (ps === null) ps = u; }
            else if (ps !== null) { if (u > ps) pedalIv.push({ a: ps, b: u }); ps = null; }
        });
        if (ps !== null) pedalIv.push({ a: ps, b: Infinity });

        // Wydłużanie końca nuty do momentu puszczenia pedału sustain (maks. +16 szesnastek od początku)
        const extendEndWithPedal = (start16, end16) => {
            let effEnd = end16;
            for (const iv of pedalIv) {
                const overlaps = iv.a <= effEnd + 0.5 && iv.b > start16;
                if (overlaps) {
                    const targetEnd = isFinite(iv.b) ? Math.max(effEnd, iv.b) : Math.max(effEnd, start16 + 8);
                    effEnd = Math.min(start16 + 16, targetEnd);
                }
            }
            return effEnd;
        };

        const slots = new Map();
        clusters.forEach(c => {
            const rawStart16 = Math.max(0, (c.start - off) / unit);
            const rawEnd16 = Math.max(rawStart16 + 0.25, (c.end - off) / unit);
            const effEnd16 = extendEndWithPedal(rawStart16, rawEnd16);

            const s = g === 1 ? snapSmart(rawStart16) : quantizeSixteenths(c.start, off);
            const dur16 = Math.max(0.25, effEnd16 - rawStart16);

            let played;
            if (dur16 >= 12) played = 16;
            else if (dur16 >= 7) played = 8;
            else if (dur16 >= 3.3) played = 4;
            else if (dur16 >= 1.55) played = 2;
            else if (style === 'natural') played = Math.max(1, Math.round(dur16));
            else played = g === 1 ? Math.max(1, Math.round(dur16)) : Math.max(g, Math.round(dur16 / g) * g);

            const o = slots.get(s);
            if (o) {
                c.midis.forEach(m => { if (!o.notes.includes(m)) o.notes.push(m); });
                o.played = Math.max(o.played, played);
                o.vel = Math.max(o.vel, c.vel);
            } else {
                slots.set(s, { s, notes: [...c.midis], played, vel: c.vel });
            }
        });
        const onsets = [...slots.values()].sort((a, b) => a.s - b.s);

        const rawItems = [];
        let pos = 0;
        onsets.forEach((o, i) => {
            const gap = o.s - pos;
            if (gap > 0) {
                const prev = rawItems[rawItems.length - 1];
                // maleńka luka po nucie -> wydłuż nutę zamiast wstawiać pauzę
                if (gap <= 1 && prev && !prev.rest && style !== 'natural' && ALLOWED.includes(prev.len + gap)) {
                    prev.len += gap;
                    pos += gap;
                } else {
                    rawItems.push({ rest: true, len: gap });
                }
            }
            const next = i + 1 < onsets.length ? onsets[i + 1].s : null;
            let len = o.played;

            if (next !== null) {
                const ioi = next - o.s;
                if (style === 'natural') {
                    len = Math.min(len, ioi);
                } else {
                    if (len >= ioi * 0.6) len = ioi;
                    len = Math.min(len, ioi);
                }
            }
            rawItems.push({ rest: false, notes: o.notes, len, vel: o.vel });
            pos = o.s + len;
        });

        // Scalanie sąsiednich pauz, żeby np. 4 pauzy po 1 szesnastce zamieniły się w jedną pauzę ćwierćnutową (4)
        const items = [];
        for (const it of rawItems) {
            const prev = items[items.length - 1];
            if (it.rest && prev && prev.rest) {
                prev.len += it.len;
            } else {
                items.push({ ...it });
            }
        }

        // Dopasowanie wartości rytmicznych z uwzględnieniem podziału metrum
        const fits = (v, p, take) => {
            if (v > take) return false;
            if (p % ALIGN[v] !== 0) return false;
            if (timeSig === '6/8') {
                if (p > 0 && p < 6 && p + v > 6) return false;
                if (v === 8) return false;
            } else if (timeSig === '4/4') {
                if (p > 0 && p < 8 && p + v > 8) return false;
            }
            return true;
        };

        const measures = [];
        let p = 0;
        const dynPlan = showDynamics ? planDynamics(items, mLen) : new Map();

        for (const it of items) {
            let remaining = it.len;
            let firstPiece = true;
            while (remaining > 0) {
                const posIn = p % mLen;
                let take = Math.min(remaining, mLen - posIn);
                while (take > 0) {
                    const curPos = p % mLen;
                    const piece = ALLOWED.find(v => fits(v, curPos, take)) || 1;
                    const m = Math.floor(p / mLen);
                    const dyn = (!it.rest && firstPiece) ? (dynPlan.get(it) || null) : null;

                    (measures[m] = measures[m] || []).push({
                        pos: curPos,
                        dur: piece,
                        rest: it.rest,
                        notes: it.notes,
                        tie: false,
                        dyn
                    });
                    p += piece; take -= piece; remaining -= piece;
                    firstPiece = false;
                    if (!it.rest && remaining > 0) measures[m][measures[m].length - 1].tie = true;
                }
            }
        }
        measures.off = off;
        measures.pedal = pedalIv;
        measures.timeSig = timeSig;
        measures.measureLen = mLen;
        measures.beamGroup = ts.beamGroup;
        measures.style = style;
        return measures;
    }

    // ===== rysowanie na żywo =====
    drawLive() {
        const ctx = this.liveCtx, ls = this.LIVE_LS, W = this.LIVE_W;
        const y30 = 20 + (57 - 30) * ls / 2;
        ctx.clearRect(0, 0, W, this.LIVE_H);
        drawStaves(ctx, 20, W - 20, y30, ls, '#8a8a99', '#cfcfe0');

        const spelled = [...this.pressed].sort((a, b) => a - b).map(m => spell(m, this.sign));
        const treble = spelled.filter(n => n.midi >= 60);
        const bass = spelled.filter(n => n.midi < 60);
        const o = { filled: true, stem: false, flags: 0, dots: 0 };
        drawGroup(ctx, W / 2, treble, o, y30, ls, '#00d2ff');
        drawGroup(ctx, W / 2, bass, o, y30, ls, '#00d2ff');

        if (spelled.length) {
            const chord = this.analyzer
                ? this.analyzer.analyze([...this.pressed].sort((a, b) => a - b), this.sign)
                : '';

            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';

            if (chord) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 30px "Segoe UI", sans-serif';
                ctx.fillText(chord, W / 2, 8);
            }

            ctx.fillStyle = '#00d2ff';
            ctx.font = 'bold 13px "Segoe UI", sans-serif';
            ctx.fillText(spelled.map(noteName).join('  '), W / 2, chord ? 48 : 14);
            ctx.textAlign = 'left';
        }

        if (this.pedalDown) {
            ctx.fillStyle = '#00d2ff';
            ctx.font = 'italic bold 16px "Segoe UI", serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            ctx.fillText('Ped.', 24, this.LIVE_H - 12);
        }
    }

    // ===== eksport =====
    download(href, filename) {
        const a = document.createElement('a');
        a.href = href; a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
    }

    exportPNG(id) {
        const s = this.getScoreData(id);
        if (!s) return;
        const c = document.createElement('canvas');
        this.renderScore(c, this.getMeasures(s), { dark: false, scale: 3 });
        this.download(c.toDataURL('image/png'), safeName(s.name) + '.png');
    }

    exportPDF(id) {
        const s = this.getScoreData(id);
        if (!s) return;
        const c = document.createElement('canvas');
        this.renderScore(c, this.getMeasures(s), { dark: false, scale: 3 });
        const w = window.open('', '_blank');
        if (!w) { alert('Zezwól na wyskakujące okna.'); return; }
        w.document.write(`<html><head><title>${esc(s.name)}</title></head><body style="margin:0">
            <img src="${c.toDataURL('image/png')}" style="width:100%" onload="window.print()"></body></html>`);
        w.document.close();
    }

    exportMusicXML(id) {
        const sc = this.getScoreData(id);
        if (!sc) return;
        const score = this.getMeasures(sc);
        const bpm = sc.bpm;
        const tsKey = score.timeSig || sc.timeSig || '4/4';
        const ts = TIME_SIGS[tsKey] || TIME_SIGS['4/4'];
        const mLen = ts.measureLen;

        const TYPE = { 16: ['whole', 0], 12: ['half', 1], 8: ['half', 0], 6: ['quarter', 1],
                       4: ['quarter', 0], 3: ['eighth', 1], 2: ['eighth', 0], 1: ['16th', 0] };

        const pitch = (midi) => {
            const s = spell(midi, this.sign);
            const alter = s.acc === '♯' ? 1 : s.acc === '♭' ? -1 : 0;
            return `<pitch><step>${'CDEFGAB'[s.d % 7]}</step>${alter ? `<alter>${alter}</alter>` : ''}<octave>${Math.floor(s.d / 7)}</octave></pitch>`;
        };

        const entryXml = (e, staff, tieStop) => {
            const [type, dots] = TYPE[e.dur];
            const midis = e.rest ? [] : e.notes.filter(n => staff === 1 ? n >= 60 : n < 60).sort((a, b) => a - b);
            const common = `<duration>${e.dur}</duration>`;
            const tail = `<voice>${staff}</voice><type>${type}</type>${'<dot/>'.repeat(dots)}<staff>${staff}</staff>`;
            const dynXml = (staff === 1 && e.dyn)
                ? `<direction placement="below"><direction-type><dynamics><${e.dyn}/></dynamics></direction-type><staff>1</staff></direction>`
                : '';
            if (!midis.length) return `${dynXml}<note><rest/>${common}${tail}</note>`;
            return dynXml + midis.map((m, i) => {
                const ties = (tieStop ? '<tie type="stop"/>' : '') + (e.tie ? '<tie type="start"/>' : '');
                const tied = (tieStop ? '<tied type="stop"/>' : '') + (e.tie ? '<tied type="start"/>' : '');
                return `<note>${i ? '<chord/>' : ''}${pitch(m)}${common}${ties}${tail}${tied ? `<notations>${tied}</notations>` : ''}</note>`;
            }).join('');
        };

        // dzieli pauzę o długości len (zaczynającą się na pozycji start) na "ładne" wartości
        const splitRest = (start, len) => {
            const out = [];
            let pos = start, rem = len;
            while (rem > 0) {
                const v = ALLOWED.find(v => {
                    if (v > rem || pos % ALIGN[v] !== 0) return false;
                    if (tsKey === '6/8') {
                        if (v === 8) return false;
                        if (pos > 0 && pos < 6 && pos + v > 6) return false;
                    } else if (tsKey === '4/4') {
                        if (pos > 0 && pos < 8 && pos + v > 8) return false;
                    }
                    return true;
                }) || 1;
                out.push({ pos, dur: v });
                pos += v; rem -= v;
            }
            return out;
        };

        // buduje XML jednej pięciolinii, scalając kolejne pauzy w jedną
        const staffXml = (entries, staff, startTie) => {
            let out = '', t = startTie, run = null, pos = 0;
            const flush = () => {
                if (!run) return;
                splitRest(run.start, run.len).forEach(r => {
                    const [type, dots] = TYPE[r.dur];
                    out += `<note><rest/><duration>${r.dur}</duration><voice>${staff}</voice><type>${type}</type>${'<dot/>'.repeat(dots)}<staff>${staff}</staff></note>`;
                });
                run = null;
            };
            entries.forEach(e => {
                const has = !e.rest && e.notes.some(n => staff === 1 ? n >= 60 : n < 60);
                if (!has) {
                    if (staff === 1 && e.dyn) {
                        flush();
                        out += `<direction placement="below"><direction-type><dynamics><${e.dyn}/></dynamics></direction-type><staff>1</staff></direction>`;
                    }
                    if (!run) run = { start: pos, len: 0 };
                    run.len += e.dur;
                    t = false;
                } else {
                    flush();
                    out += entryXml(e, staff, t);
                    t = e.tie;
                }
                pos += e.dur;
            });
            flush();
            return { xml: out, tie: t };
        };

        const pedXml = [];
        const addPed = (u, type) => {
            let um = Math.round(u), m = Math.floor(um / mLen), o = um % mLen;
            if (m >= score.length) { m = score.length - 1; o = mLen; }
            const on = type === 'start';
            (pedXml[m] = pedXml[m] || []).push(
                `<direction placement="below"><direction-type><pedal type="${type}" line="yes"/></direction-type>` +
                `<offset>${o}</offset><staff>2</staff><sound damper-pedal="${on ? 'yes' : 'no'}"/></direction>`);
        };
        (score.pedal || []).forEach(iv => {
            const b = isFinite(iv.b) ? iv.b : score.length * mLen;
            if (Math.round(b) <= Math.round(iv.a)) return;
            addPed(iv.a, 'start'); addPed(b, 'stop');
        });

        let prevTie = false;
        const measuresXml = score.map((meas, mi) => {
            const entries = [...(meas || [])];
            let used = entries.reduce((s, e) => s + e.dur, 0);
            while (used < mLen) {
                const d = ALLOWED.find(v => v <= mLen - used);
                entries.push({ rest: true, dur: d, notes: [], tie: false });
                used += d;
            }
            let xml = `<measure number="${mi + 1}">`;
            if (mi === 0) {
                xml += `<attributes><divisions>4</divisions><key><fifths>0</fifths></key>
                    <time><beats>${ts.beats}</beats><beat-type>${ts.beatType}</beat-type></time><staves>2</staves>
                    <clef number="1"><sign>G</sign><line>2</line></clef>
                    <clef number="2"><sign>F</sign><line>4</line></clef></attributes>
                    <direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit>
                    <per-minute>${bpm}</per-minute></metronome></direction-type><sound tempo="${bpm}"/></direction>`;
            }
            xml += (pedXml[mi] || []).join('');
            const startTie = prevTie;
            const s1 = staffXml(entries, 1, startTie);
            const s2 = staffXml(entries, 2, startTie);
            xml += s1.xml;
            xml += `<backup><duration>${mLen}</duration></backup>`;
            xml += s2.xml;
            prevTie = s2.tie;
            return xml + '</measure>';
        }).join('');

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 3.1 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="3.1">
<work><work-title>${esc(sc.name)}</work-title></work>
<part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
<part id="P1">${measuresXml}</part></score-partwise>`;

        const blob = new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml' });
        const url = URL.createObjectURL(blob);
        this.download(url, safeName(sc.name) + '.musicxml');
        URL.revokeObjectURL(url);
    }

    // ===== rysowanie zapisu =====
    renderScore(canvas, measures, opts = {}) {
        const { dark = true, scale, boxW, lineFrom = 0, lineTo } = opts;
        if (!measures || !measures.length) return null;

        const tsKey = measures.timeSig || '4/4';
        const ts = TIME_SIGS[tsKey] || TIME_SIGS['4/4'];
        const mLen = measures.measureLen || ts.measureLen;
        const beamGroup = measures.beamGroup || ts.beamGroup;

        const W = scoreW(boxW);
        const { ls, marginX, clefW } = L;
        const measureW = measureWidthFor(mLen);
        const perLine = perLineFor(boxW, measureW);
        const lines = Math.ceil(measures.length / perLine);
        const lf = lineFrom, lt = Math.min(lines, lineTo ?? lines);

        let minD = 100, maxD = 0;
        measures.forEach(m => (m || []).forEach(e => {
            if (!e.rest) e.notes.forEach(n => {
                const s = spell(n, this.sign);
                minD = Math.min(minD, s.d); maxD = Math.max(maxD, s.d);
            });
        }));
        const topD = Math.max(46, maxD + 3), botD = Math.min(10, minD - 3);
        const sysH = (topD - botD) * ls / 2 + 36 + STAFF_GAP * ls;
        const H = (lt - lf) * sysH + 20;

        const ctx = setupCanvas(canvas, W, H, scale);
        if (!dark) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
        const lineC = dark ? '#8a8a99' : '#555', noteC = dark ? '#e8e8f0' : '#111';
        const dynC = dark ? '#00d2ff' : '#006699';
        const unitPx = (measureW - 32) / mLen;

        for (let li = lf; li < lt; li++) {
            const y30 = (li - lf) * sysH + 22 + (topD - 30) * ls / 2;
            const lineMeasures = measures.slice(li * perLine, (li + 1) * perLine);
            const x1 = marginX;
            const x2 = x1 + clefW + lineMeasures.length * measureW;

            drawStaves(ctx, x1, x2, y30, ls, lineC, noteC);

            if (li === 0) {
                ctx.fillStyle = noteC;
                ctx.font = `bold ${ls * 2.5}px 'Segoe UI', sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                const tx = x1 + 54;
                ctx.fillText(String(ts.beats), tx, yOf(36, y30, ls));
                ctx.fillText(String(ts.beatType), tx, yOf(32, y30, ls));
                ctx.fillText(String(ts.beats), tx, yOf(24, y30, ls));
                ctx.fillText(String(ts.beatType), tx, yOf(20, y30, ls));
                ctx.textAlign = 'left';

                if (measures.style === 'swing') {
                    ctx.fillStyle = dynC;
                    ctx.font = 'italic bold 12px "Segoe UI", sans-serif';
                    ctx.textBaseline = 'alphabetic';
                    ctx.fillText('Swing (♪ = ♩³♪)', x1 + clefW + 6, yOf(38, y30, ls) - 16);
                }
            }

            lineMeasures.forEach((meas, k) => {
                meas = meas || [];
                const mIndex = li * perLine + k;
                const mx = x1 + clefW + k * measureW;

                if (k === 0) {
                    ctx.fillStyle = '#666'; ctx.font = '10px sans-serif';
                    ctx.textBaseline = 'alphabetic';
                    ctx.fillText(String(mIndex + 1), mx + 4, yOf(38, y30, ls) - 14);
                }

                const cur = { t: [], b: [] };
                const curBeat = { t: -1, b: -1 };
                const flush = (key) => {
                    const gr = cur[key];
                    if (gr.length === 1) drawStem(ctx, gr[0], gr[0].flags, y30, ls, noteC);
                    else if (gr.length > 1) drawBeamGroup(ctx, gr, y30, ls, noteC);
                    cur[key] = [];
                };

                meas.forEach(e => {
                    const x = mx + 16 + e.pos * unitPx;
                    if (e.rest) { flush('t'); flush('b'); drawRest(ctx, x, e.dur, y30, ls, noteC); return; }

                    const spelled = e.notes.map(n => spell(n, this.sign));
                    const o = DUR[e.dur];
                    const beat = Math.floor(e.pos / beamGroup);
                    const parts = { t: spelled.filter(n => n.midi >= 60), b: spelled.filter(n => n.midi < 60) };

                    for (const key of ['t', 'b']) {
                        if (!parts[key].length) { flush(key); continue; }
                        const beamable = o.flags > 0;
                        if (!beamable || beat !== curBeat[key]) flush(key);
                        const info = drawGroup(ctx, x, parts[key], o, y30, ls, noteC, true);
                        if (beamable && info) { cur[key].push(info); curBeat[key] = beat; }
                    }

                    if (e.dyn) {
                        ctx.fillStyle = dynC;
                        ctx.font = `italic bold ${ls * 1.45}px Georgia, serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        // rysujemy dynamikę pomiędzy pięcioliniami (w przestrzeni C4)
                        ctx.fillText(e.dyn, x, yOf(28, y30, ls) + (STAFF_GAP * ls) / 2);
                        ctx.textAlign = 'left';
                    }

                    if (e.tie) {
                        const x2t = Math.min(x + e.dur * unitPx, mx + measureW - 6);
                        ctx.strokeStyle = noteC; ctx.lineWidth = 1.2;
                        spelled.forEach(n => {
                            const ny = yOf(n.d, y30, ls) + ls * 0.6;
                            ctx.beginPath();
                            ctx.moveTo(x + 4, ny);
                            ctx.quadraticCurveTo((x + x2t) / 2, ny + 8, x2t - 4, ny);
                            ctx.stroke();
                        });
                    }
                });
                flush('t'); flush('b');

                ctx.strokeStyle = lineC; ctx.lineWidth = 1;
                const bx = mx + measureW;
                line(ctx, bx + 0.5, yOf(38, y30, ls), bx + 0.5, yOf(18, y30, ls));
                if (mIndex === measures.length - 1) {
                    ctx.lineWidth = 3;
                    line(ctx, bx + 3, yOf(38, y30, ls), bx + 3, yOf(18, y30, ls));
                }
            });

            // nawias pedału pod pięciolinią basową
            const pedalIv = measures.pedal || [];
            if (pedalIv.length && lineMeasures.length) {
                const nM = lineMeasures.length;
                const sa = li * perLine * mLen, sb = sa + nM * mLen;
                const py = yOf(botD, y30, ls) + 8, tick = ls * 0.8;
                const xAt = u => {
                    const loc = u - sa;
                    const k = Math.max(0, Math.min(nM - 1, Math.floor(loc / mLen)));
                    return x1 + clefW + k * measureW + 16 + (loc - k * mLen) * unitPx;
                };
                ctx.strokeStyle = noteC; ctx.fillStyle = noteC; ctx.lineWidth = 1.2;
                pedalIv.forEach((iv, idx) => {
                    const a = Math.max(iv.a, sa), b = Math.min(iv.b, sb);
                    if (b <= a) return;
                    const xa = xAt(a), xb = xAt(b);
                    ctx.beginPath();
                    ctx.moveTo(xa, py - (iv.a >= sa ? tick : 0));
                    ctx.lineTo(xa, py);
                    ctx.lineTo(xb, py);
                    ctx.lineTo(xb, py - (iv.b <= sb ? tick : 0));
                    ctx.stroke();
                    if (idx === 0 && iv.a >= sa) {
                        ctx.font = `italic bold ${ls * 1.3}px serif`;
                        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
                        ctx.fillText('Ped.', xa + 4, py + ls * 1.3);
                    }
                });
            }
        }
        return { W, H, perLine, lines, y30First: 22 + (topD - 30) * ls / 2, unitPx };
    }
}
