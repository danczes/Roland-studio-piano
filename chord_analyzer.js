import { CHORD_DICTIONARY } from './chord_dictionary.js';

export class ChordAnalyzer {
    constructor() {
        this.NOTE_LABELS_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
        this.NOTE_LABELS_FLAT  = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
    }

    evaluateRootCandidate(sortedNotes, rootMidiValue) {
        const rawIntervals = sortedNotes
            .map(note => note - rootMidiValue)
            .filter(interval => interval > 0);

        const extendedIntervals = rawIntervals.map(i => i % 12 === 0 ? 12 : i);
        let cleanExtended = [...new Set(extendedIntervals)];
        if (cleanExtended.length > 1 && cleanExtended.includes(12)) {
            cleanExtended = cleanExtended.filter(i => i !== 12);
        }
        cleanExtended.sort((a, b) => a - b);
        const extendedKey = cleanExtended.join(",");

        const tightIntervals = rawIntervals.map(i => i % 12 === 0 ? 12 : i % 12);
        let cleanTight = [...new Set(tightIntervals)];
        if (cleanTight.length > 1 && cleanTight.includes(12)) {
            cleanTight = cleanTight.filter(i => i !== 12);
        }
        cleanTight.sort((a, b) => a - b);
        const tightKey = cleanTight.join(",");

        if (CHORD_DICTIONARY[extendedKey]) return CHORD_DICTIONARY[extendedKey];
        if (CHORD_DICTIONARY[tightKey]) return CHORD_DICTIONARY[tightKey];
        
        return null;
    }

    evaluateInversionCandidate(uniquePitchClasses, rootPitchClass) {
        let intervals = uniquePitchClasses.map(pitch => {
            let interval = pitch - rootPitchClass;
            if (interval < 0) interval += 12;
            return interval === 0 ? 12 : interval;
        });

        let cleanTight = [...new Set(intervals)];
        if (cleanTight.length > 1 && cleanTight.includes(12)) {
            cleanTight = cleanTight.filter(i => i !== 12);
        }
        cleanTight.sort((a, b) => a - b);
        const tightKey = cleanTight.join(",");

        if (CHORD_DICTIONARY[tightKey]) return CHORD_DICTIONARY[tightKey];
        return null;
    }

    analyze(activeNotesArray, preferredSign) {
        if (activeNotesArray.length === 0) return "";
        
        const currentLabelsPool = preferredSign === "flat" ? this.NOTE_LABELS_FLAT : this.NOTE_LABELS_SHARP;
        const sortedNotes = [...activeNotesArray].sort((a, b) => a - b);
        const bassNoteMidi = sortedNotes[0];
        const bassNotePitchClass = bassNoteMidi % 12;
        const uniquePitchClasses = [...new Set(sortedNotes.map(n => n % 12))];

        if (uniquePitchClasses.length === 1) {
            return `${currentLabelsPool[bassNotePitchClass]}1`;
        }

        let foundChordInfo = null;
        let detectedRootPitchClass = null;

        foundChordInfo = this.evaluateRootCandidate(sortedNotes, bassNoteMidi);
        if (foundChordInfo) {
            detectedRootPitchClass = bassNotePitchClass;
        } else {
            for (let rootCandidate of uniquePitchClasses) {
                if (rootCandidate === bassNotePitchClass) continue;
                const result = this.evaluateInversionCandidate(uniquePitchClasses, rootCandidate);
                if (result) {
                    foundChordInfo = result;
                    detectedRootPitchClass = rootCandidate;
                    break;
                }
            }
        }

        if (foundChordInfo && detectedRootPitchClass !== null) {
            const finalLabels = currentLabelsPool;
            const rootName = finalLabels[detectedRootPitchClass];
            const finalBassLabel = finalLabels[bassNotePitchClass];
            const chordName = foundChordInfo.name === "major" ? rootName : `${rootName}${foundChordInfo.suffix}`;
            
            if (detectedRootPitchClass !== bassNotePitchClass) {
                return `${chordName} / ${finalBassLabel}`;
            }
            return chordName;
        }

        const rawNotes = uniquePitchClasses.map(n => currentLabelsPool[n]);
        return rawNotes.join(" ");
    }
}