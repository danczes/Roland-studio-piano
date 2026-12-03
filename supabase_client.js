const SUPABASE_URL = 'https://bpnyrcyczahpsasnggwb.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gRNuMK2FGlqnDCKkBUlVrQ_tj2XvznF';
window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const KEY = 'piano_sessions';
const fp = s => `${s.name}|${s.timestamp}|${(s.events || []).length}`;
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

function sessionStats(s) {
    const ev = s.events || [];
    const noteCount = ev.filter(e => e.type === 'noteOn').length;
    const first = ev[0]?.timestamp || 0;
    const last = ev[ev.length - 1]?.timestamp || 0;
    return { note_count: noteCount, duration_ms: Math.max(0, Math.round(last - first)) };
}

window.cloud = {
    known: new Map(),
    timer: null,
    busy: false,

    async user() {
        const { data: { session } } = await supabaseClient.auth.getSession();
        return session?.user ?? null;
    },

    async signIn(email) {
        const { error } = await supabaseClient.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: location.origin + location.pathname }
        });
        if (error) throw error;
    },

    async signOut() {
        await supabaseClient.auth.signOut();
        this.known.clear();
    },

    async pullAndMerge() {
        if (!(await this.user())) return;
        const { data, error } = await supabaseClient.from('sessions').select('*').order('ts');
        if (error) throw error;

        this.known = new Map();
        const byId = new Map(readLocal().map(s => [s.id, s]));

        data.forEach(r => {
            const id = Number(r.id);
            if (r.deleted) { byId.delete(id); return; }
            const s = { id, name: r.name, timestamp: Number(r.ts), events: r.events };
            this.known.set(id, fp(s));
            if (!byId.has(id)) byId.set(id, s);
        });

        const merged = [...byId.values()].sort((a, b) => a.timestamp - b.timestamp);
        localStorage.setItem(KEY, JSON.stringify(merged));
        window.renderRecordings?.();
        await this.syncUp();
    },

    scheduleSync() {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.syncUp().catch(console.error), 1500);
    },

    async syncUp() {
        if (this.busy) return;
        const user = await this.user();
        if (!user) return;
        this.busy = true;
        try {
            const local = readLocal();
            const localIds = new Set(local.map(s => s.id));
            const now = new Date().toISOString();

            for (const s of local.filter(s => this.known.get(s.id) !== fp(s))) {
                const { error } = await supabaseClient.from('sessions').upsert({
                    user_id: user.id,
                    id: s.id,
                    name: s.name || 'Sesja',
                    ts: s.timestamp || Date.now(),
                    events: s.events || [],
                    ...sessionStats(s),
                    deleted: false,
                    updated_at: now
                }, { onConflict: 'user_id,id' });
                if (error) throw error;
                this.known.set(s.id, fp(s));
            }

            const del = [...this.known.keys()].filter(id => !localIds.has(id));
            if (del.length) {
                const { error } = await supabaseClient.from('sessions')
                    .update({ deleted: true, events: [], updated_at: now })
                    .in('id', del);
                if (error) throw error;
                del.forEach(id => this.known.delete(id));
            }
        } finally {
            this.busy = false;
        }
    }
};

supabaseClient.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        window.cloud.pullAndMerge().catch(console.error);
    }
    window.updateAuthUI?.();
});