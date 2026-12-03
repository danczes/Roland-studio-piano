import { PianoSampler } from './piano_sampler.js';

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
        const inputs = midiAccess.inputs.values();
        let hasInputs = false;

        for (let input of inputs) {
            input.onmidimessage = (message) => this.handleMidiMessage(message);
            this.showStatus(`Połączono z: ${input.name}`);
            hasInputs = true;
        }

        if (hasInputs) {
            this.isOnline = true;
        } else {
            this.showStatus("Nie wykryto urządzeń. Podłącz Rolanda.");
        }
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
            for (let output of this.outputs.values()) {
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
        if (led) {
            led.className = '';
            if (text.includes("Połączono")) led.classList.add('connected');
            else if (text.includes("Nie wykryto")) led.classList.add('disconnected');
        }
    }
}