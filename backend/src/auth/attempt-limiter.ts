// shortcut: counts live in this process's memory (a restart clears them); move them
// to the database if the API ever runs as more than one instance.
export class AttemptLimiter {
  private entries = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private max: number,
    private windowMs: number,
  ) {}

  // Counts one attempt. False once the key has used up its attempts for this window.
  allow(key: string, now = Date.now()): boolean {
    let entry = this.entries.get(key);
    if (!entry || now >= entry.resetAt) {
      // Keys come from outside, so drop expired ones before the map grows large.
      if (this.entries.size >= 10_000) {
        for (const [k, e] of this.entries) {
          if (now >= e.resetAt) this.entries.delete(k);
        }
      }
      entry = { count: 0, resetAt: now + this.windowMs };
      this.entries.set(key, entry);
    }
    entry.count += 1;
    return entry.count <= this.max;
  }

  reset(key: string) {
    this.entries.delete(key);
  }
}
