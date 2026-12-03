export const CHORD_DICTIONARY = {
    // ==========================================
    // 1. DWUDŹWIĘKI (PEŁNA PALETA INTERWAŁÓW)
    // ==========================================
    "1":  { name: "Sekunda mała", suffix: "(m2)", display: "flat" },    // np. C Db
    "2":  { name: "Sekunda wielka", suffix: "(2)", display: "sharp" },   // np. C D
    "3":  { name: "Tercja mała", suffix: "(m3)", display: "flat" },     // np. C Eb
    "4":  { name: "Tercja wielka", suffix: "(3)", display: "sharp" },    // np. C E
    "5":  { name: "Kwarta czysta", suffix: "(4)", display: "sharp" },    // np. C F
    "6":  { name: "Tryton", suffix: "(dim5)", display: "flat" },        // np. C Gb
    "7":  { name: "Powerchord", suffix: "5", display: "sharp" },         // Zostaje czyste C5 (bez nawiasu)
    "8":  { name: "Seksta mała", suffix: "(m6)", display: "flat" },      // np. C Ab (Zamiast aug5)
    "9":  { name: "Seksta wielka", suffix: "(6)", display: "sharp" },    // np. C A
    "10": { name: "Septyma mała", suffix: "(7)", display: "flat" },      // np. C Bb
    "11": { name: "Septyma wielka", suffix: "(maj7)", display: "sharp" },// np. C B

    // ==========================================
    // 2. TRÓJDŹWIĘKI PODSTAWOWE
    // ==========================================
    "4,7": { name: "major", suffix: "", display: "sharp" },        // C E G
    "3,7": { name: "minor", suffix: "m", display: "flat" },        // C Eb G
    "3,6": { name: "dim", suffix: "dim", display: "flat" },        // C Eb Gb (Zmniejszony)
    "4,8": { name: "aug", suffix: "aug", display: "sharp" },       // C E G# (Zwiększony)

    // ==========================================
    // 3. AKORDY ZAWIESZONE I DODANE (SUS / ADD)
    // ==========================================
    "2,4": { name: "add2(no5)", suffix: "add2(no5)", display: "sharp" }, // C D E -> Cadd2(no5) naprawione!
    "2,7": { name: "sus2", suffix: "sus2", display: "sharp" },     // C D G
    "5,7": { name: "sus4", suffix: "sus4", display: "sharp" },     // C F G
    "2,4,7": { name: "add2", suffix: "add2", display: "sharp" },   // C D E G -> Cadd2
    "2,3,7": { name: "madd2", suffix: "m(add2)", display: "flat" }, // C D Eb G -> Cm(add2)
    "4,5,7": { name: "add4", suffix: "add4", display: "sharp" },   // C E F G -> Cadd4
    "3,5,7": { name: "madd4", suffix: "m(add4)", display: "flat" }, // C Eb F G -> Cm(add4)
    "4,7,14": { name: "add9", suffix: "add9", display: "sharp" },  // Gdy wpadnie w jednej oktawie: 2,4,7
    "2,4,7,9": { name: "6/9", suffix: "6/9", display: "sharp" },   // C D E G A
    "2,7,9": { name: "6/9_vamp", suffix: "6/9(no3)", display: "sharp" }, // C D G A (Piękne gospelowe otwarcie)
    "2,3": { name: "add2(no5)", suffix: "add2(no5)", display: "sharp" }, // D-E-F (C=0, D=2, E=3)

    // ==========================================
    // 4. AKORDY SEKSTOWE (6)
    // ==========================================
    "4,7,9": { name: "6", suffix: "6", display: "sharp" },         // C E G A -> C6
    "3,7,9": { name: "m6", suffix: "m6", display: "flat" },        // C Eb G A -> Cm6

    // ==========================================
    // 5. AKORDY SEPTYMOWE Z KWINTĄ (PEŁNE)
    // ==========================================
    "4,7,10": { name: "7", suffix: "7", display: "flat" },         // C E G Bb (Dominantowy)
    "4,7,11": { name: "maj7", suffix: "maj7", display: "sharp" },   // C E G B (Wielka septyma)
    "3,7,10": { name: "m7", suffix: "m7", display: "flat" },       // C Eb G Bb (Mała septyma)
    "3,7,11": { name: "m(maj7)", suffix: "m(maj7)", display: "sharp" }, // C Eb G B (Molowy z wielką septymą)
    "3,6,10": { name: "m7b5", suffix: "m7b5", display: "flat" },   // C Eb Gb Bb (Półzmniejszony)
    "3,6,9": { name: "dim7", suffix: "dim7", display: "flat" },    // C Eb Gb Bbb (Zmniejszony)
    "5,7,10": { name: "7sus4", suffix: "7sus4", display: "flat" }, // C F G Bb
    "2,7,10": { name: "7sus2", suffix: "7sus2", display: "sharp" }, // C D G Bb
    "4,8,10": { name: "7#5", suffix: "7(#5)", display: "sharp" },  // C E G# Bb (Zwiększony septymowy)
    "4,6,10": { name: "7b5", suffix: "7(b5)", display: "flat" },   // C E Gb Bb

    // ==========================================
    // 6. GOSPEL/JAZZ SHELL VOICINGS (SEPTYMY BEZ KWINTY - no5)
    // ==========================================
    "3,10": { name: "minor 7th (no 5th)", suffix: "m7", display: "flat" },      // C Eb Bb (np. Twoje D F C)
    "4,10": { name: "dominant 7th (no 5th)", suffix: "7", display: "flat" },    // C E Bb
    "4,11": { name: "major 7th (no 5th)", suffix: "maj7", display: "sharp" },   // C E B
    "3,11": { name: "minor/major 7th (no 5th)", suffix: "m(maj7)", display: "sharp" }, // C Eb B
    "5,10": { name: "7sus4 (no 5th)", suffix: "7sus4", display: "flat" },       // C F Bb
    "2,10": { name: "7sus2 (no 5th)", suffix: "7sus2", display: "sharp" },      // C D Bb
    "3,9":  { name: "diminished 7th (no 5th)", suffix: "dim7", display: "flat" }, // C Eb A

    // ==========================================
    // 6b. MODERN SHELL VOICINGS (SEPTYMY BEZ TERCJI - no3)
    // ==========================================
    "7,9":  { name: "6th chord (no 3rd)", suffix: "6(no3)", display: "sharp" },        // C G A -> C6(no3) lub Am7/C
    "7,10": { name: "dominant 7th (no 3rd)", suffix: "7(no3)", display: "flat" },      // C G Bb
    "7,11": { name: "major 7th (no 3rd)", suffix: "maj7(no3)", display: "sharp" },    // C G B (To co uratowało nas przy A# F A!)

    // ==========================================
    // 7. AKORDY NONOWE (9)
    // ==========================================
    "2,4,7,10": { name: "9", suffix: "9", display: "flat" },        // C D E G Bb
    "2,4,7,11": { name: "maj9", suffix: "maj9", display: "sharp" },  // C D E G B
    "2,3,7,10": { name: "m9", suffix: "m9", display: "flat" },      // C D Eb G Bb
    "1,4,7,10": { name: "7b9", suffix: "7(b9)", display: "flat" },   // C Db E G Bb
    "3,4,7,10": { name: "7#9", suffix: "7(#9)", display: "sharp" },  // C D# E G Bb (Hendrix Chord)
    "1,3,7,10": { name: "m9b5", suffix: "m9b5", display: "flat" },  // C Db Eb G Bb
    "2,4,8,10": { name: "9#5", suffix: "9(#5)", display: "sharp" },  // C D E G# Bb
    "2,4,6,10": { name: "9b5", suffix: "9(b5)", display: "flat" },  // C D E Gb Bb

    // ==========================================
    // 8. AKORDY UNDECYMOWE (11)
    // ==========================================
    "2,5,7,10": { name: "11", suffix: "11", display: "flat" },      // C D F G Bb (Dominant 11)
    "2,4,6,7,11": { name: "maj9#11", suffix: "maj9(#11)", display: "sharp" }, // C D E F# G B (Lidyjski klasyk)
    "2,4,6,10,11": { name: "9#11", suffix: "9(#11)", display: "sharp" }, // C D E F# Bb B
    "3,5,7,10": { name: "m11", suffix: "m11", display: "sharp" },   // C Eb F G Bb (Pełne m11)
    "2,3,5,7,10": { name: "m11_rich", suffix: "m11", display: "sharp" }, // C D Eb F G Bb (Bogate m11 z noną)
    "3,5,10": { name: "minor 11th", suffix: "m11" },

    // ==========================================
    // 9. AKORDY TREDECYMOWE (13)
    // ==========================================
    "4,9,10": { name: "13_jazz", suffix: "13", display: "flat" },   // C E Bb A (Szybki trójdźwiękowy jazzowy układ)
    "4,7,9,10": { name: "13_no9", suffix: "13", display: "flat" },  // C E G Bb A
    "2,4,7,9,10": { name: "13_full", suffix: "13", display: "flat" }, // C D E G A Bb
    "2,4,7,9,11": { name: "maj13", suffix: "maj13", display: "sharp" }, // C D E G A B
    "3,7,9,10": { name: "m13", suffix: "m13", display: "flat" },    // C Eb G Bb A

    // ==========================================
    // 10. ZAAWANSOWANE VOICINGI ALTEROWANE (ALTERED)
    // ==========================================
    "1,4,8,10": { name: "7alt_b9#5", suffix: "7(alt)", display: "flat" }, // C Db E G# Bb
    "3,4,8,10": { name: "7alt_#9#5", suffix: "7(alt)", display: "sharp" }, // C D# E G# Bb
    "1,4,6,10": { name: "7alt_b9b5", suffix: "7(alt)", display: "flat" }  // C Db E Gb Bb
};