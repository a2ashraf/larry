const DEFAULT_LIMIT = 20;
const EXTENDED_LIMIT = 40;

interface RateLimitEntry {
  count: number;
  date: string;
  extended: boolean;
}

// In-memory store (resets on cold start — acceptable for MVP)
const store = new Map<string, RateLimitEntry>();

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function getEntry(email: string): RateLimitEntry {
  const existing = store.get(email);
  const d = today();
  if (existing && existing.date === d) return existing;
  const entry: RateLimitEntry = { count: 0, date: d, extended: false };
  store.set(email, entry);
  return entry;
}

export function checkRateLimit(email: string): {
  allowed: boolean;
  remaining: number;
  limit: number;
  canRequestMore: boolean;
} {
  const entry = getEntry(email);
  const limit = entry.extended ? EXTENDED_LIMIT : DEFAULT_LIMIT;
  const remaining = Math.max(0, limit - entry.count);
  return {
    allowed: entry.count < limit,
    remaining,
    limit,
    canRequestMore: !entry.extended,
  };
}

export function incrementUsage(email: string): void {
  const entry = getEntry(email);
  entry.count++;
  store.set(email, entry);
}

export function requestMoreQueries(email: string): {
  granted: boolean;
  newLimit: number;
  remaining: number;
} {
  const entry = getEntry(email);
  if (entry.extended) {
    return {
      granted: false,
      newLimit: EXTENDED_LIMIT,
      remaining: Math.max(0, EXTENDED_LIMIT - entry.count),
    };
  }
  entry.extended = true;
  store.set(email, entry);
  return {
    granted: true,
    newLimit: EXTENDED_LIMIT,
    remaining: Math.max(0, EXTENDED_LIMIT - entry.count),
  };
}
