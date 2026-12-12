export const FALL_SPEED = 3;
export const FALL_ZONE_HEIGHT = 640;
export const OVERLAP = 56;
const NOTE_OFFSET_X = -1;
// screen.* nie zależy od ustawionego viewportu
const IS_PHONE = Math.min(screen.width, screen.height) < 600;

export class Visualizer {
    constructor(canvasId, pianoContainerId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.piano = document.getElementById(pianoContainerId);
        this.activeFallingNotes = [];
        this.upcomingNotes = [];
        this.keyMap = {};
        this.fallZoneHeight = FALL_ZONE_HEIGHT;
        this.overlap = OVERLAP;
        this.speed = FALL_SPEED;
        this.timeScale = 1;   // mnożnik tempa odtwarzania (1 = normalnie)
        this.paused = false;
        this.isPlaybackMode = false;
        this.noteColor = '#00d2ff';
        this.lastTime = 0;  // ← NOWE: do liczenia ruchu z czasu

        requestAnimationFrame(() => requestAnimationFrame(() => this.resize()));
        window.addEventListener('resize', () => this.resize());
    }

    // Ustawianie trybu odtwarzania
    setPlaybackMode(playing) {
        this.isPlaybackMode = playing;
        if (!playing) {
            this.clear();  // Wyczyść duszki gdy kończymy odtwarzanie
        }
    }

    // telefon: klawiatura ma się zmieścić pod górnym paskiem, reszta to strefa nut
    fitPhone() {
        if (!IS_PHONE) return;
        const wrapper = this.piano.parentElement;
        const main = this.piano.closest('.app-main-content');

        if (document.body.classList.contains('fs-mode')) {   // pełny ekran ma własny układ
            wrapper.style.removeProperty('margin-top');
            main.style.removeProperty('margin-top');
            return;
        }

        const TOP_BAR = 50;
        const pianoHeight = this.piano.getBoundingClientRect().height;
        this.fallZoneHeight = Math.max(100, Math.floor(window.innerHeight - TOP_BAR - pianoHeight));
        main.style.marginTop = TOP_BAR + 'px';
        wrapper.style.setProperty('margin-top', this.fallZoneHeight + 'px', 'important');
    }

    resize() {
        if (!this.piano) return;
        this.fitPhone();
        const pianoRect = this.piano.getBoundingClientRect();

        this.canvas.width = pianoRect.width;
        this.canvas.height = this.fallZoneHeight + this.overlap;

        this.canvas.style.position = 'absolute';
        this.canvas.style.top = `-${this.fallZoneHeight}px`;
        this.canvas.style.left = '0';
        this.canvas.style.width = pianoRect.width + 'px';
        this.canvas.style.height = (this.fallZoneHeight + this.overlap) + 'px';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '10';

        this.keyMap = {};
        const keys = this.piano.querySelectorAll('[data-note]');
        keys.forEach(key => {
            const keyRect = key.getBoundingClientRect();
            this.keyMap[key.dataset.note] = {
                x: keyRect.left - pianoRect.left,
                width: keyRect.width
            };
        });
    }

    getHitLine() {
        return this.fallZoneHeight + this.overlap;
    }

    queueUpcomingNote(note, durationMs, eventId) {
        // Tylko podczas odtwarzania
        if (!this.isPlaybackMode) return;

        const keyData = this.keyMap[note];
        if (!keyData) return;

        const durationPx = (durationMs / 1000) * this.speed * 60;

        this.upcomingNotes.push({
            note, eventId,
            ...keyData,
            x: keyData.x + NOTE_OFFSET_X,
            y: 0,
            height: durationPx
        });
    }

    addFallingNote(note) {
        if (!this.isPlaybackMode) return;

        const keyData = this.keyMap[note];
        if (!keyData) return;

        const hitLine = this.getHitLine();

        this.activeFallingNotes.push({
            note,
            x: keyData.x + NOTE_OFFSET_X,
            width: keyData.width,
            top: hitLine,
            bottom: hitLine,
            active: true
        });
    }

    addFallingNoteWithDuration(note, durationMs, eventId) {
        // Tylko podczas odtwarzania
        if (!this.isPlaybackMode) return;

        const keyData = this.keyMap[note];
        if (!keyData) return;

        const ghost = this.upcomingNotes.find(n => n.eventId === eventId);
        const durationPx = (durationMs / 1000) * this.speed * 60;

        const bottomStart = ghost ? ghost.y : this.getHitLine();
        const topStart = bottomStart - durationPx;

        this.activeFallingNotes.push({
            note, eventId,
            x: keyData.x + NOTE_OFFSET_X,
            width: keyData.width,
            top: topStart,
            bottom: bottomStart,
            active: false
        });

        this.upcomingNotes = this.upcomingNotes.filter(n => n.eventId !== eventId);
    }

    finalizeNote(note) {
        const n = [...this.activeFallingNotes].reverse().find(n => n.note === note && n.active);
        if (n) n.active = false;
    }

    clear() {
        this.activeFallingNotes = [];
        this.upcomingNotes = [];
    }

    drawNotes() {
        const hitLine = this.getHitLine();

        this.upcomingNotes.forEach(n => {
            const drawTop = Math.max(0, n.y - n.height);
            const drawBottom = Math.min(n.y, hitLine);
            const h = drawBottom - drawTop;
            if (h > 0) {
                this.ctx.fillStyle = this.noteColor;
                this.ctx.globalAlpha = 0.35;
                this.ctx.shadowColor = 'rgba(0,210,255,0.3)';
                this.ctx.shadowBlur = 8;
                this.ctx.beginPath();
                this.ctx.roundRect(n.x + 1, drawTop, n.width - 2, h, 3);
                this.ctx.fill();
                this.ctx.shadowBlur = 0;
                this.ctx.globalAlpha = 1.0;
            }
        });

        this.activeFallingNotes.forEach(n => {
            const drawTop = Math.max(0, n.top);
            const drawBottom = Math.min(n.bottom, hitLine);
            const h = drawBottom - drawTop;
            if (h > 0) {
                this.ctx.fillStyle = this.noteColor;
                this.ctx.shadowColor = 'rgba(0,210,255,0.6)';
                this.ctx.shadowBlur = 10;
                this.ctx.beginPath();
                this.ctx.roundRect(n.x + 1, drawTop, n.width - 2, h, 3);
                this.ctx.fill();
                this.ctx.shadowBlur = 0;
            }
        });
    }

    // ← ZMIENIONE: ruch zależny od czasu (taki sam na 60, 90 i 120 Hz)
    update(now = performance.now()) {
        const dt = this.lastTime ? Math.min(now - this.lastTime, 50) : 1000 / 60;
        this.lastTime = now;
        const step = this.speed * this.timeScale * (dt / (1000 / 60));  // = this.speed przy 60 FPS i timeScale = 1

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        const hitLine = this.getHitLine();

        if (this.paused) {
            this.drawNotes();
            return;
        }

        this.upcomingNotes.forEach(n => {
            n.y += step;
        });
        this.upcomingNotes = this.upcomingNotes.filter(n => n.y - n.height < hitLine);

        this.activeFallingNotes.forEach(n => {
            n.bottom += step;
            if (!n.active) {
                n.top += step;
            }
        });
        this.activeFallingNotes = this.activeFallingNotes.filter(n => n.top < hitLine);

        this.drawNotes();
    }
}
