export class SessionRecorder {
    constructor() {
        this.recording = false;
        this.events = [];
        this.startTime = 0;
    }

    start() {
        this.recording = true;
        this.events = [];
        this.startTime = performance.now();
    }

    recordEvent(type, note, velocity) {
        if (!this.recording) return;
        const timestamp = performance.now() - this.startTime;
        this.events.push({ type, note, velocity, timestamp });
    }

    stop() {
        this.recording = false;
        return this.events;
    }

    saveSession(name) {
        const sessions = SessionRecorder.getSessions();
        sessions.push({
            id: Date.now(),
            name: name || "Sesja " + new Date().toLocaleTimeString(),
            timestamp: Date.now(),
            events: this.events
        });
        SessionRecorder.setSessions(sessions);
    }

    static getSessions() {
        try {
            const data = localStorage.getItem('piano_sessions');
            return data ? JSON.parse(data) : [];
        } catch { return []; }
    }

    // jedyny punkt zapisu: localStorage + zaplanowanie synchronizacji z chmurą
    static setSessions(list) {
        localStorage.setItem('piano_sessions', JSON.stringify(list));
        window.cloud?.scheduleSync();
    }

    static deleteSession(id) {
        SessionRecorder.setSessions(SessionRecorder.getSessions().filter(s => s.id !== id));
    }
}