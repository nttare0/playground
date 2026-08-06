import { promises as fs } from "node:fs";
import path from "node:path";
import { Provider, StoreShape, UsageStat } from "./types";

/**
 * Tiny append/replace JSON store for runtime state (providers, usage, keys).
 * Good enough for a single-instance demo; writes are serialized through a
 * promise chain so concurrent requests don't clobber each other.
 */

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

/**
 * Real-mode default team. Three Google Gemini members, one per key supplied via
 * environment. If the keys aren't present, the team starts empty and you add
 * members in Admin. (No simulation fallback in real mode.)
 */
type MemberDef = {
  key?: string;
  name: string;
  model: string;
  color: string;
  tagline: string;
  temperature: number;
};

const MEMBER_DEFS: MemberDef[] = [
  {
    name: "Atlas",
    model: "gemini-2.5-pro",
    color: "#4285F4",
    tagline: "Synthesizer — reconciles the team into one decisive answer",
    temperature: 0.4,
  },
  {
    name: "Nova",
    model: "gemini-2.5-flash",
    color: "#8b5cf6",
    tagline: "Architect — designs robust structure and owns the contract",
    temperature: 0.6,
  },
  {
    name: "Echo",
    model: "gemini-2.0-flash",
    color: "#f97316",
    tagline: "Critic — finds edge cases, risks, and weak assumptions",
    temperature: 0.3,
  },
];

const ENV_KEYS = [
  process.env.GEMINI_API_KEY_1,
  process.env.GEMINI_API_KEY_2,
  process.env.GEMINI_API_KEY_3,
];

function defaultProviders(): Provider[] {
  const now = Date.now();
  return MEMBER_DEFS.map((def, i) => ({
    id: `gemini-${i + 1}`,
    name: def.name,
    type: "gemini" as const,
    model: def.model,
    apiKey: ENV_KEYS[i],
    baseUrl: undefined,
    color: def.color,
    tagline: def.tagline,
    enabled: Boolean(ENV_KEYS[i]),
    temperature: def.temperature,
    createdAt: now,
  })).filter((p) => p.apiKey);
}

function emptyStore(): StoreShape {
  return { providers: [], usage: {} };
}

function ensureUsage(store: StoreShape, providerId: string): UsageStat {
  if (!store.usage[providerId]) {
    store.usage[providerId] = {
      providerId,
      requests: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      lastUsed: 0,
      errors: 0,
    };
  }
  return store.usage[providerId];
}

// Serialize reads/writes.
let chain: Promise<unknown> = Promise.resolve();
const enqueue = <T>(fn: () => Promise<T>): Promise<T> => {
  const run = chain.then(fn, fn);
  // Keep the chain alive even if this run rejects.
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
};

let cache: StoreShape | null = null;

async function load(): Promise<StoreShape> {
  if (cache) return cache;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const raw = await fs.readFile(STORE_FILE, "utf8");
    cache = { ...emptyStore(), ...(JSON.parse(raw) as StoreShape) };
  } catch {
    // First boot — seed defaults from environment.
    const seeded = emptyStore();
    seeded.providers = defaultProviders();
    for (const p of seeded.providers) ensureUsage(seeded, p.id);
    cache = seeded;
    await persist(seeded);
  }
  return cache;
}

async function persist(store: StoreShape): Promise<void> {
  cache = store;
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    STORE_FILE,
    JSON.stringify(store, null, 2),
    "utf8",
  );
}

export const store = {
  get: (): Promise<StoreShape> => enqueue(() => load()),

  /** Return providers with secrets stripped for client delivery. */
  getProvidersSafe: async (): Promise<Provider[]> => {
    const s = await load();
    return s.providers.map(({ apiKey, ...rest }) => ({
      ...rest,
      hasKey: Boolean(apiKey),
      apiKey: apiKey ? "••••••" : undefined,
    })) as Provider[];
  },

  getProvider: async (id: string): Promise<Provider | undefined> => {
    const s = await load();
    return s.providers.find((p) => p.id === id);
  },

  getEnabledProviders: async (): Promise<Provider[]> => {
    const s = await load();
    return s.providers.filter((p) => p.enabled);
  },

  addProvider: (provider: Provider): Promise<Provider> =>
    enqueue(async () => {
      const s = await load();
      s.providers.push(provider);
      ensureUsage(s, provider.id);
      await persist(s);
      return provider;
    }),

  updateProvider: (
    id: string,
    patch: Partial<Provider>,
  ): Promise<Provider | null> =>
    enqueue(async () => {
      const s = await load();
      const idx = s.providers.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      // Empty apiKey in a patch means "keep existing".
      if (patch.apiKey === "") delete patch.apiKey;
      s.providers[idx] = { ...s.providers[idx], ...patch, id };
      await persist(s);
      return s.providers[idx];
    }),

  removeProvider: (id: string): Promise<boolean> =>
    enqueue(async () => {
      const s = await load();
      const before = s.providers.length;
      s.providers = s.providers.filter((p) => p.id !== id);
      delete s.usage[id];
      await persist(s);
      return s.providers.length < before;
    }),

  recordUsage: (
    providerId: string,
    delta: Partial<Pick<UsageStat, "requests" | "inputTokens" | "outputTokens" | "costUsd" | "errors">>,
  ): Promise<void> =>
    enqueue(async () => {
      const s = await load();
      const u = ensureUsage(s, providerId);
      u.requests += delta.requests ?? 0;
      u.inputTokens += delta.inputTokens ?? 0;
      u.outputTokens += delta.outputTokens ?? 0;
      u.costUsd += delta.costUsd ?? 0;
      u.errors += delta.errors ?? 0;
      u.lastUsed = Date.now();
      await persist(s);
    }),

  getUsage: async (): Promise<Record<string, UsageStat>> => {
    const s = await load();
    // Ensure every provider has a stat row.
    for (const p of s.providers) ensureUsage(s, p.id);
    return s.usage;
  },
};
