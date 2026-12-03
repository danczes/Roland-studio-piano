export class PianoView {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.keyboardElement = null;
        this.keysMap = new Map();
        this.labelsMap = new Map();
        
        this.NOTE_NAMES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
        this.NOTE_NAMES_FLAT  = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
        
        this.init();
    }

    init() {
        this.keyboardElement = document.createElement('div');
        this.keyboardElement.className = 'piano-keyboard';
        
        const startNote = 21; // A0
        const endNote = 108;  // C8

        const blackNotesPattern = [1, 3, 6, 8, 10]; 
        const whiteKeyWidth = 26; 
        let whiteKeyCount = 0;
        const blackKeysToPosition = [];
        const labelsToPosition = [];

        for (let i = startNote; i <= endNote; i++) {
            const noteInOctave = i % 12;
            const isBlack = blackNotesPattern.includes(noteInOctave);

            const key = document.createElement('div');
            key.dataset.note = i;

            const label = document.createElement('div');
            label.className = 'key-label';
            label.innerText = this.NOTE_NAMES_SHARP[noteInOctave];

            if (isBlack) {
                key.className = 'black-key';
                blackKeysToPosition.push({ element: key, whiteLeftIndex: whiteKeyCount });
                labelsToPosition.push({ element: label, whiteLeftIndex: whiteKeyCount, isBlack: true });
            } else {
                key.className = 'white-key';
                labelsToPosition.push({ element: label, whiteLeftIndex: whiteKeyCount, isBlack: false });
                whiteKeyCount++;
            }

            this.keyboardElement.appendChild(key);
            this.keyboardElement.appendChild(label);
            
            this.keysMap.set(i, key);
            this.labelsMap.set(i, label);
        }

        const paddingLeft = 5; 
        
        blackKeysToPosition.forEach(item => {
            const leftPosition = paddingLeft + (item.whiteLeftIndex * whiteKeyWidth) - 8;
            item.element.style.left = `${leftPosition}px`;
        });

        labelsToPosition.forEach(item => {
            item.element.style.position = 'absolute';
            
            if (item.isBlack) {
                const leftPosition = paddingLeft + (item.whiteLeftIndex * whiteKeyWidth) - 8;
                item.element.style.left = `${leftPosition}px`;
                item.element.style.width = '16px'; 
            } else {
                const leftPosition = paddingLeft + (item.whiteLeftIndex * whiteKeyWidth);
                item.element.style.left = `${leftPosition}px`;
                item.element.style.width = `${whiteKeyWidth}px`; 
            }
            
            item.element.style.textAlign = 'center';
            item.element.style.top = '0px';           
            item.element.style.marginTop = '-5px';   
            item.element.style.pointerEvents = 'none'; 
        });

        this.container.appendChild(this.keyboardElement);
    }

    // Aktualizacja etykiet po przełączeniu # / ♭
    updateLabelsSign(preferredSign) {
        const pool = preferredSign === "flat" ? this.NOTE_NAMES_FLAT : this.NOTE_NAMES_SHARP;
        this.labelsMap.forEach((labelElement, noteMidi) => {
            labelElement.innerText = pool[noteMidi % 12];
        });
    }

    pressKey(noteNumber, preferredSign) {
        const key = this.keysMap.get(noteNumber);
        const label = this.labelsMap.get(noteNumber);
        if (key && label) {
            key.classList.add('active');
            label.classList.add('visible');
            
            // Opcjonalnie: upewnienie się, że etykieta jest poprawna w momencie wciśnięcia
            const pool = preferredSign === "flat" ? this.NOTE_NAMES_FLAT : this.NOTE_NAMES_SHARP;
            label.innerText = pool[noteNumber % 12];
        }
        this.onChange?.(noteNumber, true);
    }

    releaseKey(noteNumber) {
        const key = this.keysMap.get(noteNumber);
        const label = this.labelsMap.get(noteNumber);
        if (key && label) {
            key.classList.remove('active');
            label.classList.remove('visible');
        }
        this.onChange?.(noteNumber, false);
    }
}