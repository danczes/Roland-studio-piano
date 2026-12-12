import { PianoSampler } from './piano_sampler.js';

// porty, które telefon zgłasza sam, bez pianina
const IGNORED_PORTS = /\bMS\W*[1-4]\b/i;
const isRealPort = p => p.state === 'connected' && !IGNORED_PORTS.test(p.name || '');

export class MidiManager {
    constructor(onNoteOn, onNoteOff, onSustainChange) {
        this.onNoteOn = onNoteOn;
        this.onNoteOff = onNoteOff;
        this.onSustainChange = onSustainChange;
        this.outputs = null;
        this.currentSustainState = null;
        this.isOnline = false;

        // fortepian z próbek (fallback, gdy nie ma podłączonego MIDI)
        this.sampler = new PianoSampler();
        this.sampler.init(); // zaczyna pobierać próbki od razu
        const wake = () => this.sampler.init(); // wznawia audio po pierwszym geście
        window.addEventListener('pointerdown', wake, { once: true });
        window.addEventListener('keydown', wake, { once: true });

        this.init();
    }

    setInstrument(id) {
        return this.sampler.setInstrument(id);
    }

    startNoteAudio(note, velocity) {
        this.sampler.noteOn(note, velocity);
    }

    // twarde ucięcie nuty (stop / pauza / przewijanie)
    stopNoteAudio(note) {
        this.sampler.stopNote(note);
    }

    // puszczenie klawisza: z wciśniętym pedałem dźwięk zostaje i naturalnie wybrzmiewa
    releaseNoteAudio(note) {
        this.sampler.noteOff(note);
    }

    setSustain(down) {
        this.sampler.setSustain(down);
    }

    // twarde wyciszenie wszystkiego (stop / pauza)
    resetSustain() {
        this.sampler.setSustain(false);
    }

    init() {
        this.showStatus("Nie wykryto urządzeń."); // na start: niepołączony
        if (navigator.requestMIDIAccess) {
            navigator.requestMIDIAccess()
                .then(midiAccess => this.setupMidi(midiAccess),
                      () => this.showStatus("Brak dostępu do MIDI."));
        } else {
            this.showStatus("Twoja przeglądarka nie obsługuje Web MIDI API.");
        }
    }

    setupMidi(midiAccess) {
        this.outputs = midiAccess.outputs;
        midiAccess.onstatechange = () => this.refreshInputs(midiAccess); // kabel wpięty/wypięty
        this.refreshInputs(midiAccess);
    }

    refreshInputs(midiAccess) {
        const inputs = [...midiAccess.inputs.values()].filter(isRealPort);
        inputs.forEach(i => i.onmidimessage = m => this.handleMidiMessage(m));
        this.isOnline = inputs.length > 0;
        this.showStatus(this.isOnline
            ? `Połączono z: ${inputs.map(i => i.name).join(', ')}`
            : "Nie wykryto urządzeń. Podłącz Rolanda.");
    }

    handleMidiMessage(message) {
        const command = message.data[0];
        const note = message.data[1];
        const velocity = message.data[2];

        if (command === 144 && velocity > 0) {
            this.onNoteOn(note, velocity);
            notation.noteOn(note, velocity);
        } else if (command === 128 || (command === 144 && velocity === 0)) {
            this.onNoteOff(note);
            notation.noteOff(note);
        } else if (command === 176 && note === 64) {
            const isPressed = velocity >= 64;
            if (this.currentSustainState !== isPressed) {
                this.currentSustainState = isPressed;
                this.onSustainChange(isPressed);
            }
        }
    }

    sendMidiMessage(type, note, velocity) {
        if (type === 176 && note === 64) this.setSustain(velocity >= 64);

        if (this.isOnline && this.outputs) {
            // Roland sam obsługuje pedał, gdy dostanie CC 64
            for (let output of [...this.outputs.values()].filter(isRealPort)) {
                output.send([type, note, velocity]);
            }
        } else {
            if (type === 144 && velocity > 0) {
                this.startNoteAudio(note, velocity);
            } else if (type === 128 || (type === 144 && velocity === 0)) {
                this.releaseNoteAudio(note);
            }
        }
    }

    showStatus(text) {
        const led = document.getElementById('status-led');
        if (led) led.className = text.startsWith("Połączono") ? 'connected' : 'disconnected';

        const box = document.getElementById('status-indicator');
        if (box) {
            box.title = text;
            box.onclick = () => alert(`${text}\n(wersja 3)`); // na telefonie: stuknij lampkę
        }
    }
}
