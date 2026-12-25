import { round, type Vector } from "./tfidf";
import { stem } from "./tokenize";

/**
 * Topic taxonomy.
 *
 * Clusters are *discovered* bottom-up by the algorithm; this taxonomy only supplies
 * a human-readable label for a discovered cluster. We score a cluster centroid against
 * each topic's seed lexicon and pick the best match above a confidence floor, otherwise
 * we fall back to an abstractive-style label built from the cluster's own top terms.
 */
export interface TopicDef {
  topic: string;
  short: string;
  accent: string;
  seeds: Record<string, number>;
}

export const TAXONOMY: TopicDef[] = [
  {
    topic: "Artificial Intelligence",
    short: "AI",
    accent: "#F2A33C",
    seeds: {
      ai: 3, artificial: 2.4, intelligence: 2, model: 1.8, chatbot: 2.6, openai: 3, anthropic: 3,
      llm: 3, generative: 2.6, neural: 2, algorithm: 1.6, nvidia: 2, chip: 1.4, compute: 1.4,
      deepseek: 3, gemini: 2.4, automation: 1.6, dataset: 1.4, agent: 1.4, prompt: 1.8,
    },
  },
  {
    topic: "Climate & Environment",
    short: "Climate",
    accent: "#7CC576",
    seeds: {
      climate: 3, carbon: 2.6, emission: 2.6, warm: 1.8, weather: 1.8, flood: 2.2, drought: 2.4,
      wildfire: 2.6, renewable: 2.4, solar: 2, wind: 1.6, ocean: 1.8, ice: 1.6, pollution: 2.2,
      deforestation: 2.6, greenhouse: 2.8, cop: 1.4, heatwave: 2.4, storm: 1.4, environment: 2,
    },
  },
  {
    topic: "Geopolitics & Conflict",
    short: "Conflict",
    accent: "#E5674E",
    seeds: {
      war: 3, military: 2.4, troops: 2.4, ceasefire: 3, nato: 2.6, russia: 2.2, ukrain: 2.6,
      israel: 2.2, gaza: 2.6, missile: 2.4, drone: 2, sanction: 2.2, defence: 1.8, defense: 1.8,
      attack: 1.6, border: 1.6, strike: 1.6, kremlin: 2.6, putin: 2.4, hostage: 2.2, soldier: 2,
    },
  },
  {
    topic: "Business & Markets",
    short: "Markets",
    accent: "#C6D94F",
    seeds: {
      market: 2.4, stock: 2.2, investor: 2.4, economy: 2.2, inflation: 2.8, rate: 1.4, fed: 2,
      earnings: 2.6, revenue: 2, ceo: 1.8, trade: 1.8, tariff: 2.8, dollar: 1.8, bank: 2,
      gdp: 2.8, merger: 2.6, startup: 1.8, bond: 2.2, retail: 1.6, layoffs: 2.4, ipo: 2.6,
    },
  },
  {
    topic: "Health & Medicine",
    short: "Health",
    accent: "#5FD3C4",
    seeds: {
      health: 2.4, disease: 2.4, cancer: 2.8, drug: 2, vaccine: 2.8, patient: 2.2, medical: 2.2,
      fda: 2.6, hospital: 2.4, virus: 2, treatment: 2.2, nhs: 2.2, outbreak: 2.6, clinical: 2,
      mental: 1.6, obesity: 2.6, trial: 1.4, therapy: 2, mortality: 2.2, who: 1.2,
    },
  },
  {
    topic: "Science & Space",
    short: "Science",
    accent: "#8FB8FF",
    seeds: {
      space: 2.6, nasa: 3, rocket: 2.8, planet: 2.4, star: 1.6, telescope: 3, orbit: 2.4,
      research: 1.4, scientist: 2, physics: 2.4, quantum: 2.8, mars: 2.8, satellite: 2.4,
      spacex: 3, moon: 2.2, astronomy: 3, genome: 2.8, fossil: 2, discovery: 1.8,
    },
  },
  {
    topic: "Cybersecurity & Privacy",
    short: "Cyber",
    accent: "#D98CB3",
    seeds: {
      cyber: 3, hack: 2.6, ransomware: 3.2, breach: 2.6, privacy: 2.4, vulnerability: 2.8,
      phishing: 3.2, encrypt: 2.4, malware: 3.2, attacker: 1.8, exploit: 1.8, leak: 1.2,
      espionage: 2.6, ddos: 3.2, security: 0.5, data: 0.4, cyberattack: 3.2,
    },
  },
  {
    topic: "Politics & Policy",
    short: "Politics",
    accent: "#E8C468",
    seeds: {
      election: 2.8, president: 1.8, congress: 2.6, senate: 2.6, vote: 2, campaign: 2.2,
      bill: 2, government: 1.8, minister: 2.2, parliament: 2.6, policy: 1.8, court: 1.8,
      trump: 2.4, white: 1.2, lawmaker: 2.6, democrat: 2.2, republican: 2.2, poll: 1.8,
      mayor: 2.2, coalition: 1.8,
    },
  },
  {
    topic: "Technology & Gadgets",
    short: "Tech",
    accent: "#9AA7FF",
    seeds: {
      apple: 2.2, google: 2, smartphone: 2.8, app: 1.8, device: 2, software: 2, hardware: 2.2,
      browser: 2.4, tech: 1.6, meta: 1.8, amazon: 1.8, microsoft: 2, semiconduct: 2.4,
      cloud: 1.8, platform: 1.4, network: 1.4, gadget: 2.8, ev: 1.6, electric: 1.6, tesla: 2.4,
    },
  },
  {
    topic: "Culture & Entertainment",
    short: "Culture",
    accent: "#F08A5D",
    seeds: {
      film: 2.6, movie: 2.6, music: 2.4, album: 2.6, artist: 2, festival: 2.4, book: 1.8,
      tv: 1.8, series: 1.6, celebrity: 2.8, hollywood: 3, award: 2, theatre: 2.6, oscar: 3,
      stream: 1.6, fashion: 2.4, museum: 2.4, art: 1.8,
    },
  },
  {
    topic: "Sport",
    short: "Sport",
    accent: "#6FCF97",
    seeds: {
      match: 2.2, team: 1.6, player: 2, goal: 2.2, league: 2.4, cup: 2.2, season: 1.8,
      coach: 2.4, tournament: 2.6, olympic: 3, cricket: 3, football: 2.6, tennis: 3,
      formula: 2, premier: 2, athlete: 2.6, stadium: 2.4, fifa: 3, wimbledon: 3,
    },
  },
  {
    topic: "Society & Justice",
    short: "Society",
    accent: "#B6A6E8",
    seeds: {
      police: 2.4, crime: 2.4, trial: 2.2, judge: 2.4, protest: 2.6, immigration: 2.6,
      school: 1.8, housing: 2.2, community: 1.6, rights: 1.8, court: 1.8, refugee: 2.8,
      migrant: 2.6, prison: 2.6, verdict: 2.8, asylum: 2.8, union: 1.6, strike: 1.8,
      explosion: 2.6, blast: 2.4, arrest: 2.4, injured: 2, missing: 1.4, victim: 2.2,
      funera: 2.4, mourn: 2.4, vigi: 2.2,
    },
  },
];

export const FALLBACK_TOPIC = "World & Briefs";

export interface LabelResult {
  topic: string;
  label: string;
  confidence: number;
  accent: string;
}

/**
 * Seed lexicons are written in plain English and stemmed at load time so they
 * always match the stemmed terms that come out of the vectoriser.
 */
const STEMMED_SEEDS: { topic: TopicDef; entries: [string, number][] }[] = TAXONOMY.map((def) => ({
  topic: def,
  entries: Object.entries(def.seeds).map(([term, weight]) => [stem(term), weight] as [string, number]),
}));

export function labelCluster(center: Vector, terms: { term: string; score: number }[]): LabelResult {
  const total = [...center.values()].reduce((a, b) => a + b, 0) || 1;
  const topTerms = terms.slice(0, 4).map((t) => prettify(t.term));
  let best: { def: TopicDef; score: number } | null = null;

  for (const { topic: def, entries } of STEMMED_SEEDS) {
    let score = 0;
    for (const [seedTerm, weight] of entries) {
      const direct = center.get(seedTerm);
      if (direct) {
        score += (direct / total) * weight * 10;
        continue;
      }
      if (seedTerm.length >= 5) {
        const prefix = seedTerm.slice(0, 5);
        for (const [term, value] of center) {
          if (term.startsWith(prefix)) {
            score += (value / total) * weight * 4;
            break;
          }
        }
      }
    }
    if (!best || score > best.score) best = { def, score };
  }

  const confidence = best ? round(Math.min(1, best.score / 1.5), 3) : 0;

  if (!best || best.score < 0.05) {
    return {
      topic: FALLBACK_TOPIC,
      label: topTerms.slice(0, 2).join(" & ") || FALLBACK_TOPIC,
      confidence: 0,
      accent: "#9A938A",
    };
  }

  const label = confidence >= 0.2 ? best.def.topic : `${best.def.short} · ${topTerms.slice(0, 2).join(", ")}`;

  return { topic: best.def.topic, label, confidence, accent: best.def.accent };
}

/** Turn a stemmed term back into something presentable. */
export function prettify(term: string): string {
  const irregular: Record<string, string> = {
    ai: "AI", llm: "LLM", gaza: "Gaza", nasa: "NASA", spacex: "SpaceX", deepseek: "DeepSeek",
    openai: "OpenAI", uk: "UK", eu: "EU", un: "UN", gdp: "GDP", ceo: "CEO", fda: "FDA",
    nhs: "NHS", ev: "EV", ukraine: "Ukraine", russia: "Russia", israel: "Israel",
    trump: "Trump", putin: "Putin", nato: "NATO", fifa: "FIFA", oscar: "Oscar",
    hacker: "hackers", ransomware: "ransomware", chatbot: "chatbots", specy: "species",
  };
  const word = irregular[term];
  return word ? word : term.charAt(0).toUpperCase() + term.slice(1);
}

export const ACCENT_BY_TOPIC: Record<string, string> = Object.fromEntries(
  TAXONOMY.map((t) => [t.topic, t.accent]),
);
ACCENT_BY_TOPIC[FALLBACK_TOPIC] = "#9A938A";

export function accentFor(topic: string): string {
  return ACCENT_BY_TOPIC[topic] ?? "#9A938A";
}
