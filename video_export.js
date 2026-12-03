// video_export.js - eksport sesji z zakładki Record do pliku wideo (MP4, a gdy przeglądarka nie umie: WebM)
//
// Ten moduł MUSI być importowany jako pierwszy w app.js. Na starcie podpina "podsłuch" pod
// AudioContext, żeby dało się nagrać dźwięk samplera bez zmian w piano_sampler.js.

// ---------- podsłuch audio ----------
let tapCtx = null;
let tapDest = null;

(() => {
    const ADN = window.AudioDestinationNode;
    if (!ADN || !window.AudioNode) return;
    const origConnect = AudioNode.prototype.connect;
    const origDisconnect = AudioNode.prototype.disconnect;

    AudioNode.prototype.connect = function (target) {
        const res = origConnect.apply(this, arguments);
        try {
            if (target instanceof ADN) {
                if (!tapCtx && typeof target.context.createMediaStreamDestination === 'function') {
                    tapDest = target.context.createMediaStreamDestination();
                    tapCtx = target.context;
                }
                if (tapCtx && target.context === tapCtx) origConnect.call(this, tapDest);
            }
        } catch (e) { /* podsłuch nie może psuć dźwięku w aplikacji */ }
        return res;
    };

    AudioNode.prototype.disconnect = function (target) {
        const res = origDisconnect.apply(this, arguments);
        try {
            if (target instanceof ADN && tapCtx && target.context === tapCtx) origDisconnect.call(this, tapDest);
        } catch (e) { /* ignoruj */ }
        return res;
    };
})();

// ---------- wymiary (jak w style.css i visualizer.js) ----------
const FALL_H = 640;                  // strefa spadania
const OVERLAP = 56;                  // nachodzenie płótna nut na klawiaturę
const HIT = FALL_H + OVERLAP;        // linia uderzenia
const PAD = 30;                      // padding #piano-container
const KB_PAD = 5;                    // padding .piano-keyboard (lewo/prawo)
const WHITE_W = 26, WHITE_H = 160;
const BLACK_W = 16, BLACK_H = 100;
const KB_W = KB_PAD * 2 + 52 * WHITE_W;                  // 52 białe klawisze
const W = KB_W + PAD * 2;                                // 1422
const CONT_H = PAD + 8 + 20 + WHITE_H + 5 + PAD;         // wysokość #piano-container
const H = Math.ceil((FALL_H + CONT_H) / 2) * 2;          // parzysta wysokość dla H.264
const KEY_Y = FALL_H + PAD + 8 + 20;                     // góra klawiszy
const FPS = 60;
const LEAD_MS = 40;   // przy nagrywaniu z pianina wysyłamy MIDI trochę wcześniej (opóźnienie USB), żeby dźwięk trafił w obraz
const TAIL_MS = 1500;                                    // wybrzmiewanie na końcu

const KEYS = {};
(() => {
    let wc = 0;
    for (let n = 21; n <= 108; n++) {
        if ([1, 3, 6, 8, 10].includes(n % 12)) {
            KEYS[n] = { black: true, x: PAD + KB_PAD + wc * WHITE_W - 8, w: BLACK_W };
        } else {
            KEYS[n] = { black: false, x: PAD + KB_PAD + wc * WHITE_W, w: WHITE_W };
            wc++;
        }
    }
})();

const NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NAMES_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// ---------- sesja -> nuty i pedał ----------
function buildTimeline(session) {
    const evs = [...(session.events || [])].sort((a, b) => a.timestamp - b.timestamp);
    const open = {}, notes = [], pedal = [];
    evs.forEach(e => {
        if (e.type === 'noteOn') {
            (open[e.note] = open[e.note] || []).push({ start: e.timestamp, vel: e.velocity || 80 });
        } else if (e.type === 'noteOff') {
            const o = open[e.note] && open[e.note].shift();
            if (o) notes.push({ note: e.note, start: o.start, end: Math.max(e.timestamp, o.start + 1), vel: o.vel });
        } else if (e.type === 'sustain') {
            const down = e.velocity !== 0;
            const last = pedal[pedal.length - 1];
            if (!last || last.down !== down) pedal.push({ t: e.timestamp, down });
        }
    });
    Object.keys(open).forEach(n => open[n].forEach(o =>
        notes.push({ note: +n, start: o.start, end: o.start + 300, vel: o.vel })));
    const valid = notes.filter(n => KEYS[n.note]).sort((a, b) => a.start - b.start);
    return { notes: valid, pedal };
}

function pickFormat() {
    const mp4 = [
        'video/mp4;codecs=avc1.64002A,mp4a.40.2',
        'video/mp4;codecs=avc1.640028,mp4a.40.2',
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4'
    ];
    const webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (const m of mp4) if (MediaRecorder.isTypeSupported(m)) return { mime: m, ext: 'mp4' };
    for (const m of webm) if (MediaRecorder.isTypeSupported(m)) return { mime: m, ext: 'webm' };
    return { mime: '', ext: 'webm' };
}

// ---------- rysowanie klatki ----------
function makeRenderer(ctx, notes, analyzer, sign, speed) {
    const pxMs = speed * 60 / 1000;
    const preview = HIT / pxMs;
    const names = sign === 'flat' ? NAMES_FLAT : NAMES_SHARP;

    const grad = (y0, y1, stops) => {
        const g = ctx.createLinearGradient(0, y0, 0, y1);
        stops.forEach(([p, c]) => g.addColorStop(p, c));
        return g;
    };
    const gW  = grad(KEY_Y, KEY_Y + WHITE_H, [[0, '#ffffff'], [0.9, '#f0f0f0'], [1, '#e0e0e0']]);
    const gWA = grad(KEY_Y, KEY_Y + WHITE_H, [[0, '#00d2ff'], [1, '#0066ff']]);
    const gB  = grad(KEY_Y, KEY_Y + BLACK_H, [[0, '#2c2c2c'], [1, '#111111']]);
    const gBA = grad(KEY_Y, KEY_Y + BLACK_H, [[0, '#0099ff'], [1, '#0033aa']]);

    return function draw(tv, pedalDown) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';

        // tło strony, obudowa i korpus klawiatury
        ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#1e1e1e'; ctx.beginPath(); ctx.roundRect(0, FALL_H, W, CONT_H, 12); ctx.fill();
        ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.roundRect(PAD, FALL_H + PAD, KB_W, 8 + 20 + WHITE_H + 5, 4); ctx.fill();
        ctx.fillStyle = '#551111'; ctx.fillRect(PAD, FALL_H + PAD, KB_W, 8);

        // które klawisze są wciśnięte
        const pressed = new Set();
        for (const n of notes) {
            if (n.start > tv) break;
            if (tv < n.end) pressed.add(n.note);
        }

        // białe klawisze
        for (let n = 21; n <= 108; n++) {
            const k = KEYS[n];
            if (k.black) continue;
            const on = pressed.has(n);
            ctx.fillStyle = on ? gWA : gW;
            ctx.beginPath(); ctx.roundRect(k.x, KEY_Y, k.w, WHITE_H, [0, 0, 4, 4]); ctx.fill();
            ctx.strokeStyle = on ? '#0055cc' : '#bbbbbb';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(k.x + 0.5, KEY_Y);
            ctx.lineTo(k.x + 0.5, KEY_Y + WHITE_H - 0.5);
            ctx.lineTo(k.x + k.w - 0.5, KEY_Y + WHITE_H - 0.5);
            ctx.lineTo(k.x + k.w - 0.5, KEY_Y);
            ctx.stroke();
        }

        // czarne klawisze
        for (let n = 21; n <= 108; n++) {
            const k = KEYS[n];
            if (!k.black) continue;
            const on = pressed.has(n);
            ctx.shadowColor = on ? 'rgba(0,153,255,0.7)' : 'rgba(0,0,0,0.4)';
            ctx.shadowBlur = on ? 10 : 5;
            ctx.shadowOffsetX = on ? 0 : 2;
            ctx.shadowOffsetY = on ? 0 : 3;
            ctx.fillStyle = on ? gBA : gB;
            ctx.beginPath(); ctx.roundRect(k.x, KEY_Y, k.w, BLACK_H, [0, 0, 3, 3]); ctx.fill();
            ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.shadowColor = 'transparent';
            ctx.strokeStyle = on ? '#002288' : '#000000';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.roundRect(k.x + 0.5, KEY_Y + 0.5, k.w - 1, BLACK_H - 1, [0, 0, 3, 3]); ctx.stroke();
        }

        // etykiety nad wciśniętymi klawiszami
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#00ffcc';
        pressed.forEach(n => {
            const k = KEYS[n];
            ctx.fillText(names[n % 12], k.x + k.w / 2, FALL_H + PAD + 8 - 5 + 13);
        });

        // spadające nutki (nad klawiaturą, jak płótno w aplikacji)
        for (const n of notes) {
            if (n.start - preview > tv) break;
            const k = KEYS[n.note];
            const bottom = HIT + (tv - n.start) * pxMs;
            const top = bottom - (n.end - n.start) * pxMs;
            const dt = Math.max(0, top), db = Math.min(bottom, HIT);
            const h = db - dt;
            if (h <= 0) continue;
            const ghost = tv < n.start;
            ctx.fillStyle = '#00d2ff';
            ctx.globalAlpha = ghost ? 0.35 : 1;
            ctx.shadowColor = ghost ? 'rgba(0,210,255,0.3)' : 'rgba(0,210,255,0.6)';
            ctx.shadowBlur = ghost ? 8 : 10;
            ctx.beginPath(); ctx.roundRect(k.x, dt, k.w - 2, h, 3); ctx.fill();
        }
        ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; ctx.globalAlpha = 1;

        // nazwa akordu (prawy górny róg, jak w Record)
        if (analyzer && pressed.size) {
            let chord = '';
            try { chord = analyzer.analyze([...pressed].sort((a, b) => a - b), sign) || ''; } catch (e) { /* brak akordu */ }
            if (chord) {
                ctx.font = 'bold 22px "Segoe UI", sans-serif';
                const tw = ctx.measureText(chord).width;
                const bw = tw + 32, bh = 40, bx = W - 30 - bw, by = 20;
                ctx.fillStyle = 'rgba(22,22,26,0.75)';
                ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 8); ctx.fill();
                ctx.strokeStyle = '#2b2b36'; ctx.lineWidth = 1; ctx.stroke();
                ctx.fillStyle = '#00ffcc';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(chord, bx + bw / 2, by + bh / 2 + 1);
            }
        }

        // wskaźnik pedału (lewy górny róg)
        ctx.fillStyle = 'rgba(22,22,26,0.75)';
        ctx.beginPath(); ctx.roundRect(30, 20, 84, 30, 8); ctx.fill();
        ctx.strokeStyle = pedalDown ? '#00d2ff' : '#2b2b36'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        ctx.fillStyle = pedalDown ? '#00d2ff' : '#555566';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('PEDAŁ', 72, 36);
    };
}

// ---------- okno z postępem ----------
function makeOverlay(canvas, onCancel) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,.88);display:flex;' +
        'flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#fff;' +
        'font-family:"Segoe UI",system-ui,sans-serif;padding:20px;box-sizing:border-box;';
    canvas.style.cssText = 'max-width:90vw;max-height:58vh;border-radius:12px;border:1px solid #23232e;';
    const title = document.createElement('div');
    title.style.cssText = 'font-size:16px;font-weight:600;';
    title.textContent = '🎬 Eksportuję wideo… 0%';
    const barBox = document.createElement('div');
    barBox.style.cssText = 'width:min(480px,80vw);height:8px;background:#2b2b36;border-radius:4px;overflow:hidden;';
    const bar = document.createElement('div');
    bar.style.cssText = 'height:100%;width:0;background:#00d2ff;';
    barBox.appendChild(bar);
    const hint = document.createElement('div');
    hint.style.cssText = 'font-size:13px;color:#aaa;text-align:center;';
    hint.textContent = 'Zostaw tę kartę na wierzchu do końca. Eksport trwa tyle, ile sesja.';
    const cancel = document.createElement('button');
    cancel.textContent = 'Anuluj';
    cancel.style.cssText = 'background:#0d0d11;color:#ff6b6b;border:1px solid #ff6b6b;border-radius:6px;' +
        'padding:8px 18px;cursor:pointer;font-size:14px;';
    cancel.addEventListener('click', onCancel);
    el.append(canvas, title, barBox, hint, cancel);
    document.body.appendChild(el);
    return {
        set(p) {
            const pc = Math.max(0, Math.min(1, p));
            bar.style.width = (pc * 100).toFixed(1) + '%';
            title.textContent = `🎬 Eksportuję wideo… ${Math.round(pc * 100)}%`;
        },
        close() { el.remove(); }
    };
}

const safeName = s => (s || 'sesja').replace(/[^\w\-ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]+/g, '_');

// ---------- wybór źródła dźwięku ----------
// Zwraca { mode: 'sampler' } albo { mode: 'device', deviceId }, albo null przy anulowaniu.
export async function pickAudioSource(midiManager) {
    const sampler = { mode: 'sampler' };
    // bez podłączonego pianina dźwięk i tak generuje sampler z aplikacji
    if (!(midiManager.isOnline && midiManager.outputs)) return sampler;

    let devices = [];
    try {
        const tmp = await navigator.mediaDevices.getUserMedia({ audio: true }); // potrzebne, żeby poznać nazwy urządzeń
        tmp.getTracks().forEach(t => t.stop());
        devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
    } catch (e) {
        alert('Nie mogę odczytać urządzeń audio (brak zgody lub brak obsługi). Użyję dźwięku z aplikacji.');
        return sampler;
    }
    if (!devices.length) return sampler;

    return new Promise(resolve => {
        const el = document.createElement('div');
        el.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(0,0,0,.88);display:flex;' +
            'align-items:center;justify-content:center;font-family:"Segoe UI",system-ui,sans-serif;padding:20px;box-sizing:border-box;';
        const box = document.createElement('div');
        box.style.cssText = 'background:#16161a;border:1px solid #23232e;border-radius:12px;padding:22px;' +
            'max-width:520px;width:100%;color:#fff;display:flex;flex-direction:column;gap:12px;';
        const h = document.createElement('div');
        h.style.cssText = 'font-size:16px;font-weight:600;';
        h.textContent = '🎧 Skąd wziąć dźwięk do filmu?';
        const p = document.createElement('div');
        p.style.cssText = 'font-size:13px;color:#aaa;line-height:1.5;';
        p.textContent = 'Pianino jest podłączone, więc gra własnym brzmieniem. Jeśli widzisz na liście jego wejście audio ' +
            '(zwykle w nazwie jest Roland lub USB Audio), wybierz je: sesja zagra się na pianinie i nagra razem z filmem. ' +
            'Podczas eksportu nie dotykaj klawiszy.';
        box.append(h, p);

        const options = [{ mode: 'sampler', label: 'Dźwięk z aplikacji (sampler)' }]
            .concat(devices.map((d, i) => ({ mode: 'device', deviceId: d.deviceId, label: d.label || `Urządzenie audio ${i + 1}` })));
        const pre = options.findIndex(o => o.mode === 'device' && /roland|usb audio|piano/i.test(o.label));
        let chosen = pre >= 0 ? pre : 0;

        options.forEach((o, i) => {
            const row = document.createElement('label');
            row.style.cssText = 'display:flex;align-items:center;gap:10px;font-size:14px;cursor:pointer;';
            const r = document.createElement('input');
            r.type = 'radio'; r.name = 'vx-src'; r.checked = i === chosen;
            r.style.accentColor = '#00d2ff';
            r.addEventListener('change', () => { chosen = i; });
            const t = document.createElement('span');
            t.textContent = o.label;
            row.append(r, t);
            box.appendChild(row);
        });

        const btns = document.createElement('div');
        btns.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;margin-top:6px;';
        const mk = (txt, color) => {
            const b = document.createElement('button');
            b.textContent = txt;
            b.style.cssText = `background:#0d0d11;color:${color};border:1px solid ${color};border-radius:6px;padding:8px 18px;cursor:pointer;font-size:14px;`;
            return b;
        };
        const cancel = mk('Anuluj', '#ff6b6b');
        const ok = mk('Start', '#00d2ff');
        const done = v => { el.remove(); resolve(v); };
        cancel.addEventListener('click', () => done(null));
        ok.addEventListener('click', () => {
            const o = options[chosen];
            done(o.mode === 'device' ? { mode: 'device', deviceId: o.deviceId } : sampler);
        });
        btns.append(cancel, ok);
        box.appendChild(btns);
        el.appendChild(box);
        document.body.appendChild(el);
    });
}

// ---------- główna funkcja ----------
// opts: { speed, sign, analyzer, midiManager }
export async function exportSessionVideo(session, opts) {
    const { speed = 3, sign = 'sharp', analyzer = null, midiManager, source = { mode: 'sampler' } } = opts;
    if (typeof MediaRecorder === 'undefined') {
        throw new Error('Ta przeglądarka nie umie nagrywać wideo. Użyj Chrome, Edge lub Safari.');
    }
    const { notes, pedal } = buildTimeline(session);
    if (!notes.length) throw new Error('Sesja nie zawiera nut.');

    const pxMs = speed * 60 / 1000;
    const preview = HIT / pxMs;
    const tStart = notes[0].start - preview;  // pierwsza nutka zaczyna spadać od razu
    const lastEnd = Math.max(
        ...notes.map(n => n.end),
        pedal.length ? pedal[pedal.length - 1].t : 0
    );
    const tEnd = lastEnd + TAIL_MS;

    // zdarzenia dla samplera
    const ev = [];
    notes.forEach(n => {
        ev.push({ t: n.start, k: 'on', note: n.note, vel: n.vel });
        ev.push({ t: n.end, k: 'off', note: n.note });
    });
    pedal.forEach(p => ev.push({ t: p.t, k: 'ped', down: p.down }));
    const prio = e => e.k === 'off' ? 0 : e.k === 'ped' ? 1 : 2;
    ev.sort((a, b) => a.t - b.t || prio(a) - prio(b));

    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const draw = makeRenderer(ctx, notes, analyzer, sign, speed);
    draw(tStart, false);

    const fmt = pickFormat();
    const stream = canvas.captureStream(FPS);
    let hasAudio = false;
    let micStream = null;
    const useDevice = source && source.mode === 'device';
    if (useDevice) {
        // dźwięk z pianina (USB Audio / karta dźwiękowa), bez obróbki
        micStream = await navigator.mediaDevices.getUserMedia({
            audio: { deviceId: { exact: source.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
        micStream.getAudioTracks().forEach(t => { stream.addTrack(t); hasAudio = true; });
    } else if (tapDest && tapCtx) {
        try { await tapCtx.resume(); } catch (e) { /* ignoruj */ }
        tapDest.stream.getAudioTracks().forEach(t => { stream.addTrack(t); hasAudio = true; });
    }

    const recOpts = { videoBitsPerSecond: 8000000, audioBitsPerSecond: 192000 };
    if (fmt.mime) recOpts.mimeType = fmt.mime;
    const rec = new MediaRecorder(stream, recOpts);
    const chunks = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise(res => { rec.onstop = res; });

    let cancelled = false;
    const ui = makeOverlay(canvas, () => { cancelled = true; });
    let timer = 0, raf = 0, pedalDown = false;

    try {
        rec.start(1000);
        const t0 = performance.now();
        const tvNow = () => tStart + (performance.now() - t0);
        let ei = 0;

        // dźwięk: pętla co kilka ms, niezależna od rysowania
        const lead = useDevice ? LEAD_MS : 0;
        timer = setInterval(() => {
            const tv = tvNow() + lead;
            while (ei < ev.length && ev[ei].t <= tv) {
                const e = ev[ei++];
                if (useDevice) {
                    // gramy na prawdziwym pianinie przez MIDI
                    if (e.k === 'on') midiManager.sendMidiMessage(144, e.note, e.vel);
                    else if (e.k === 'off') midiManager.sendMidiMessage(128, e.note, 0);
                    else midiManager.sendMidiMessage(176, 64, e.down ? 127 : 0);
                } else {
                    if (e.k === 'on') midiManager.startNoteAudio(e.note, e.vel);
                    else if (e.k === 'off') midiManager.releaseNoteAudio(e.note);
                    else midiManager.setSustain(e.down);
                }
                if (e.k === 'ped') pedalDown = e.down;
            }
        }, 5);

        await new Promise(resolve => {
            const frame = () => {
                const tv = tvNow();
                draw(tv, pedalDown);
                ui.set((tv - tStart) / (tEnd - tStart));
                if (cancelled || tv >= tEnd) { resolve(); return; }
                raf = requestAnimationFrame(frame);
            };
            raf = requestAnimationFrame(frame);
        });
    } finally {
        clearInterval(timer);
        cancelAnimationFrame(raf);
        [...new Set(notes.map(n => n.note))].forEach(n => midiManager.stopNoteAudio(n));
        midiManager.setSustain(false);
        if (useDevice) {
            [...new Set(notes.map(n => n.note))].forEach(n => midiManager.sendMidiMessage(128, n, 0));
            midiManager.sendMidiMessage(176, 64, 0);
            midiManager.sendMidiMessage(176, 123, 0);   // All Notes Off
        }
        if (rec.state !== 'inactive') rec.stop();
        await stopped;
        stream.getVideoTracks().forEach(t => t.stop());
        if (micStream) micStream.getTracks().forEach(t => t.stop());
        ui.close();
    }

    if (cancelled) return { cancelled: true };

    const blob = new Blob(chunks, { type: (fmt.mime || 'video/webm').split(';')[0] });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName(session.name)}.${fmt.ext}`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);

    return { cancelled: false, ext: fmt.ext, hasAudio };
}