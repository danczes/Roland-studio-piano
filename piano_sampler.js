// piano_sampler.js — sampler z wyborem brzmienia + pedał sustain
const SEMI = { C: 0, Ds: 3, Fs: 6, A: 9 };

// Salamander: A0, potem C/D#/F#/A w oktawach 1-7, na końcu C8
function salamanderList() {
    const list = [{ midi: 21, file: 'A0' }];
    for (let oct = 1; oct <= 7; oct++) {
        for (const [name, semi] of Object.entries(SEMI)) {
            list.push({ midi: (oct + 1) * 12 + semi, file: `${name}${oct}` });
        }
    }
    list.push({ midi: 108, file: 'C8' });
    return list;
}

// Soundfont GM: pliki nazwane C4, Db4, D4... — bierzemy co 3. półton
const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
function gmList() {
    const list = [];
    for (let midi = 24; midi <= 108; midi += 3) {
        list.push({ midi, file: FLAT[midi % 12] + (Math.floor(midi / 12) - 1) });
    }
    return list;
}

const GM = 'https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/';

export const INSTRUMENTS = {
    piano:  { name: 'Fortepian',        base: 'https://tonejs.github.io/audio/salamander/', list: salamanderList, ext: 'mp3', gain: 1.0 },
    epiano: { name: 'Pianino elektryczne', base: GM + 'electric_piano_1-mp3/',   list: gmList, ext: 'mp3', gain: 0.9 },
    organ:  { name: 'Organy',           base: GM + 'church_organ-mp3/',          list: gmList, ext: 'mp3', gain: 0.8 },
    guitar: { name: 'Gitara',           base: GM + 'acoustic_guitar_nylon-mp3/', list: gmList, ext: 'mp3', gain: 1.0 },
    strings:{ name: 'Smyczki',          base: GM + 'string_ensemble_1-mp3/',     list: gmList, ext: 'mp3', gain: 0.8 },
};

export class PianoSampler {
    constructor() {
        this.ctx = null;
        this.master = null;
        this.banks = {};            // id -> [{ midi, buffer }]
        this.loading = {};          // id -> Promise
        this.current = 'piano';
        this.voices = new Map();
        this.sustained = new Set();
        this.sustain = false;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.master = this.ctx.createGain();
            this.master.gain.value = 0.9;
            this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this._load(this.current);
    }

    async setInstrument(id) {
        if (!INSTRUMENTS[id]) return;
        this.stopAll();
        this.current = id;
        await this.init();
    }

    _load(id) {
        if (this.loading[id]) return this.loading[id];
        const inst = INSTRUMENTS[id];
        this.loading[id] = (async () => {
            const results = await Promise.all(inst.list().map(async ({ midi, file }) => {
                try {
                    const res = await fetch(`${inst.base}${file}.${inst.ext}`);
                    if (!res.ok) throw new Error(res.status);
                    const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
                    return { midi, buffer: buf };
                } catch (e) {
                    console.warn('Nie wczytano próbki', id, file, e);
                    return null;
                }
            }));
            this.banks[id] = results.filter(Boolean).sort((a, b) => a.midi - b.midi);
        })();
        return this.loading[id];
    }

    _nearest(note) {
        let best = null;
        for (const s of this.banks[this.current] || []) {
            if (!best || Math.abs(s.midi - note) < Math.abs(best.midi - note)) best = s;
        }
        return best;
    }

    noteOn(note, velocity = 90) {
        this.init();
        const sample = this._nearest(note);
        if (!sample) return;

        this._release(note, 0.05);
        this.sustained.delete(note);

        const src = this.ctx.createBufferSource();
        src.buffer = sample.buffer;
        src.playbackRate.value = Math.pow(2, (note - sample.midi) / 12);

        const gain = this.ctx.createGain();
        gain.gain.value = Math.pow(Math.max(velocity, 1) / 127, 1.6) * INSTRUMENTS[this.current].gain;
        src.connect(gain).connect(this.master);
        src.start();

        const voice = { src, gain };
        this.voices.set(note, voice);
        src.onended = () => {
            if (this.voices.get(note) === voice) this.voices.delete(note);
            this.sustained.delete(note);
        };
    }

    noteOff(note) {
        if (!this.voices.has(note)) return;
        if (this.sustain) this.sustained.add(note);
        else this._release(note, 0.3);
    }

    setSustain(on) {
        this.sustain = on;
        if (!on) {
            for (const n of this.sustained) this._release(n, 0.3);
            this.sustained.clear();
        }
    }

    stopNote(note) {
        this.sustained.delete(note);
        this._release(note, 0.05);
    }

    stopAll() {
        for (const n of [...this.voices.keys()]) this.stopNote(n);
    }

    _release(note, time) {
        const v = this.voices.get(note);
        if (!v) return;
        this.voices.delete(note);
        const t = this.ctx.currentTime;
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setValueAtTime(v.gain.gain.value, t);
        v.gain.gain.setTargetAtTime(0, t, time / 4);
        try { v.src.stop(t + time + 0.1); } catch (e) {}
    }
}