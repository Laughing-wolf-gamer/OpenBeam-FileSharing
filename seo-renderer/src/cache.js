export class HtmlCache {
    constructor(ttl = 60000, max = 500) { this.ttl = ttl; this.max = max; this.entries = new Map(); this.pending = new Map(); this.generation = 0; }
    clear() { this.generation++; this.entries.clear(); this.pending.clear(); }
    async get(key, load) {
        const hit = this.entries.get(key);
        if (hit && hit.until > Date.now()) return hit.value;
        if (this.pending.has(key)) return this.pending.get(key);
        const generation = this.generation;
        const pending = Promise.resolve().then(load).then(value => {
            if (generation === this.generation && value.status === 200) {
                if (this.entries.size >= this.max) this.entries.delete(this.entries.keys().next().value);
                this.entries.set(key, { value, until: Date.now() + this.ttl });
            }
            return value;
        }).finally(() => { if (this.pending.get(key) === pending) this.pending.delete(key); });
        this.pending.set(key, pending);
        return pending;
    }
}
