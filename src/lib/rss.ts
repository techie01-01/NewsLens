import { XMLParser } from "fast-xml-parser";

export interface FeedItem {
  guid: string;
  title: string;
  link: string;
  body: string;
  publishedAt: Date | null;
  imageUrl: string | null;
}

export interface FeedResult {
  ok: boolean;
  items: FeedItem[];
  message: string;
  channelTitle: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  trimValues: true,
  removeNSPrefix: true,
  isArray: (name) => ["item", "entry"].includes(name),
});

function firstString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return firstString(value[0]);
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if ("#text" in obj) return firstString(obj["#text"]);
    if ("_" in obj) return firstString(obj["_"]);
    if ("@_href" in obj) return firstString(obj["@_href"]);
  }
  return "";
}

function firstLink(value: unknown): string {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const link = firstLink(entry);
      if (link) return link;
    }
    return "";
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const rel = typeof obj["@_rel"] === "string" ? obj["@_rel"] : "";
    if (rel && rel !== "alternate") return "";
    if (typeof obj["@_href"] === "string") return obj["@_href"];
    if ("#text" in obj) return firstString(obj["#text"]);
  }
  return firstString(value);
}

function extractImage(item: Record<string, unknown>): string | null {
  const candidates: unknown[] = [
    item.enclosure,
    item.content,
    item.thumbnail,
    item.group,
    item["media_content"],
  ];
  for (const candidate of candidates) {
    const list = Array.isArray(candidate) ? candidate : [candidate];
    for (const entry of list) {
      if (!entry) continue;
      const url =
        typeof entry === "object"
          ? firstString((entry as Record<string, unknown>)["@_url"])
          : firstString(entry);
      if (url && /^https?:\/\//.test(url) && !url.includes("podcast")) return url;
      if (entry && typeof entry === "object") {
        const nested = extractImage(entry as Record<string, unknown>);
        if (nested) return nested;
      }
    }
  }
  const description = firstString(item.description) || firstString(item.summary);
  const match = description.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (match) return match[1];
  return null;
}

function parseDate(value: string): Date | null {
  if (!value) return null;
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return null;
  const date = new Date(ts);
  // Guard against feeds that publish absurd future/past timestamps.
  const year = date.getUTCFullYear();
  if (year < 2000 || year > 2100) return null;
  return date;
}

export function parseFeed(xml: string, sourceUrl: string): FeedResult {
  try {
    const parsed = parser.parse(xml) as Record<string, unknown>;
    const root = (parsed.rss ?? parsed.feed ?? parsed["rdf:RDF"] ?? parsed.RDF ?? parsed) as Record<
      string,
      unknown
    >;
    const channel = (root.channel ?? root) as Record<string, unknown>;
    const channelTitle = firstString(channel.title) || sourceUrl;
    const rawItems = (channel.item ?? root.entry ?? root.item ?? []) as unknown[];

    const items: FeedItem[] = [];
    for (const raw of rawItems) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const title = decodeEntities(firstString(item.title)).replace(/\s+/g, " ").trim();
      if (!title) continue;
      const link = decodeEntities(firstLink(item.link) || firstString(item.id));
      const description = firstString(item.description) || firstString(item.summary);
      const encoded =
        firstString(item["content:encoded"]) || firstString(item.encoded) || firstString(item.content);
      const body = stripHtml(`${description} ${encoded}`.replace(/\s+/g, " ")).trim();
      const published =
        parseDate(firstString(item.pubDate)) ??
        parseDate(firstString(item.published)) ??
        parseDate(firstString(item.updated)) ??
        parseDate(firstString(item.date));
      const guid =
        firstString(item.guid) ||
        firstString(item.id) ||
        link ||
        `${sourceUrl}#${title}`.slice(0, 400);

      items.push({
        guid: guid.slice(0, 600),
        title: title.slice(0, 500),
        link: link || "#",
        body: body.slice(0, 4000),
        publishedAt: published,
        imageUrl: extractImage(item),
      });
    }

    return { ok: true, items, message: `${items.length} items parsed`, channelTitle };
  } catch (error) {
    return {
      ok: false,
      items: [],
      message: `Parse error: ${error instanceof Error ? error.message : "unknown"}`,
      channelTitle: sourceUrl,
    };
  }
}

export function decodeEntities(input: string): string {
  return (input || "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;|&ndash;/gi, "-")
    .replace(/&hellip;/gi, "...")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
    .trim();
}

export function stripHtml(input: string): string {
  return (input || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, ". ")
    .replace(/<\/p>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;|&ndash;/gi, "-")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchFeed(url: string, timeoutMs = 9000): Promise<FeedResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; NewsLensPrototype/1.0; +https://github.com/local/newslens)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
      },
      cache: "no-store",
    });
    if (!response.ok) {
      return { ok: false, items: [], message: `HTTP ${response.status}`, channelTitle: url };
    }
    const xml = await response.text();
    return parseFeed(xml, url);
  } catch (error) {
    const reason =
      error instanceof Error
        ? error.name === "AbortError"
          ? "timeout"
          : error.message
        : "network error";
    return { ok: false, items: [], message: reason, channelTitle: url };
  } finally {
    clearTimeout(timer);
  }
}
