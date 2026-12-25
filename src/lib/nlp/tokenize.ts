/**
 * Tokenizer + lightweight stemmer.
 * Deliberately dependency-free so the whole NLP pipeline is readable end to end.
 */

export const STOPWORDS = new Set(
  `a about above after again against all am an and any are aren as at be because been before being below between both but by can cannot could couldn did didn do does doesn doing don down during each few for from further had hadn has hasn have haven having he her here hers herself him himself his how i if in into is isn it its itself just ll me more most mustn my myself no nor not now of off on once only or other ought our ours ourselves out over own re s same shan she should shouldn so some such t than that the their theirs them themselves then there these they this those through to too under until up ve very was wasn we were weren what when where which while who whom why will with won would wouldn you your yours yourself yourselves
said says say saying new news also may might per according via get got one two many much even still yet since like use used using make made way ways first last next big small high low around within without across among toward towards back front part parts case cases day days week weeks month months year years time times people person man woman men women
read watch live video videos subscribe newsletter newsletters podcast podcasts click share shared follow follows sign email copyright rights reserved image images photo photos gallery picture pictures update updates updated breaking exclusive report reports reporter journalists journalist article articles page website site web content media outlet story stories hour hours minute minutes version`
    .split(/\s+/)
    .filter(Boolean),
);

/** Compact rule-based stemmer (Porter-flavoured, good enough for topical clustering). */
export function stem(word: string): string {
  let w = word;
  if (w.length <= 3) return w;
  // Keep -is / -sis words intact (crisis, analysis, basis) — stripping them reads badly.
  if (w.length > 4 && /(sis|is)$/.test(w)) return w;
  // Latin plurals that must not go through the -ies -> -y rule.
  if (/^(species|series|superficies)$/.test(w)) return w;

  if (w.endsWith("sses")) w = w.slice(0, -2);
  else if (w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.endsWith("ves")) w = w.slice(0, -3) + "f";
  else if (/(s|x|z|ch|sh)es$/.test(w)) w = w.slice(0, -2);
  else if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us")) w = w.slice(0, -1);

  if (w.length > 5) {
    if (w.endsWith("ational")) return w.slice(0, -7) + "ate";
    if (w.endsWith("ization")) return w.slice(0, -7) + "ize";
    if (w.endsWith("fulness")) return w.slice(0, -7) + "ful";
    if (w.endsWith("ousness")) return w.slice(0, -7) + "ous";
    if (w.endsWith("iveness")) return w.slice(0, -7) + "ive";
    if (w.endsWith("biliti")) return w.slice(0, -6) + "ble";
    if (w.endsWith("aliti")) return w.slice(0, -5) + "al";
    if (w.endsWith("ement")) return w.slice(0, -5);
    if (w.endsWith("ities")) return w.slice(0, -5) + "ity";
  }
  if (w.length > 4) {
    if (w.endsWith("ness")) return w.slice(0, -4);
    if (w.endsWith("ing")) return dedouble(w.slice(0, -3));
    if (w.endsWith("ely")) return w.slice(0, -3);
    if (w.endsWith("ly")) return w.slice(0, -2);
  }
  if (w.length > 4 && w.endsWith("ed")) return dedouble(w.slice(0, -2));
  return w;
}

function dedouble(w: string): string {
  if (/(bb|dd|gg|ll|mm|nn|pp|rr|ss|tt|ck)$/.test(w) && w.length > 4) {
    const cut = w.slice(0, -1);
    if (cut.endsWith("ck")) return cut.slice(0, -2);
    return cut;
  }
  return w;
}

/** Strip HTML, collapse entities, drop anything that is not a letter. */
export function cleanText(input: string): string {
  return (input || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|[a-z]+);/gi, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/['\u2019\u2018]/g, "")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Two-letter tokens we deliberately keep because they carry topical signal. */
const SHORT_WHITELIST = new Set(["ai", "uk", "eu", "un", "ev"]);

export function tokenize(input: string): string[] {
  const clean = cleanText(input).toLowerCase();
  const raw = clean.split(/[^a-z0-9]+/).filter(Boolean);
  const out: string[] = [];
  for (const tok of raw) {
    const t = tok;
    if (t.length > 24) continue;
    if (t.length < 3 && !SHORT_WHITELIST.has(t)) continue;
    if (/^\d+$/.test(t)) continue;
    if (STOPWORDS.has(t)) continue;
    const s = stem(t);
    if (s.length < 3 || STOPWORDS.has(s)) continue;
    out.push(s);
  }
  return out;
}

/**
 * Light markup stripper for text that will be *shown* to the reader.
 * Unlike cleanText() this keeps punctuation, quotes and apostrophes intact.
 */
export function normalizeForDisplay(input: string): string {
  return (input || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    // Zero-width and invisible formatting characters leak in from some feeds.
    .replace(/[\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060\uFEFF]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([.!?])\1{1,}/g, "$1")
    .replace(/\.\s*\./g, ".")
    .trim();
}

/** Sentence splitter used by the extractive summariser. */
export function splitSentences(text: string): string[] {
  const clean = normalizeForDisplay(text);
  if (!clean) return [];
  const parts = clean
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=["'(A-Z0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts;
}
