export interface SourceSeed {
  name: string;
  url: string;
  publisher: string;
  region: string;
  trustWeight: number;
}

/**
 * The fixed set of feeds the prototype pulls from.
 * Chosen to give topical variety (world, business, tech, science, climate, sport)
 * and publisher variety so clustering has to reconcile near-duplicate coverage.
 */
export const SOURCE_SEEDS: SourceSeed[] = [
  {
    name: "BBC News — World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    publisher: "BBC",
    region: "Global",
    trustWeight: 0.86,
  },
  {
    name: "BBC News — Technology",
    url: "https://feeds.bbci.co.uk/news/technology/rss.xml",
    publisher: "BBC",
    region: "Global",
    trustWeight: 0.84,
  },
  {
    name: "BBC News — Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    publisher: "BBC",
    region: "UK",
    trustWeight: 0.84,
  },
  {
    name: "NYT — World",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
    publisher: "The New York Times",
    region: "Global",
    trustWeight: 0.88,
  },
  {
    name: "NYT — Technology",
    url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml",
    publisher: "The New York Times",
    region: "US",
    trustWeight: 0.88,
  },
  {
    name: "The Guardian — World",
    url: "https://www.theguardian.com/world/rss",
    publisher: "The Guardian",
    region: "Global",
    trustWeight: 0.82,
  },
  {
    name: "The Guardian — Environment",
    url: "https://www.theguardian.com/uk/environment/rss",
    publisher: "The Guardian",
    region: "UK",
    trustWeight: 0.82,
  },
  {
    name: "Al Jazeera — All",
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    publisher: "Al Jazeera",
    region: "MENA",
    trustWeight: 0.74,
  },
  {
    name: "Ars Technica",
    url: "https://feeds.arstechnica.com/arstechnica/index",
    publisher: "Ars Technica",
    region: "US",
    trustWeight: 0.8,
  },
  {
    name: "The Verge",
    url: "https://www.theverge.com/rss/index.xml",
    publisher: "The Verge",
    region: "US",
    trustWeight: 0.76,
  },
  {
    name: "NPR — News",
    url: "https://feeds.npr.org/1001/rss.xml",
    publisher: "NPR",
    region: "US",
    trustWeight: 0.85,
  },
  {
    name: "Phys.org",
    url: "https://phys.org/rss-feed/",
    publisher: "Phys.org",
    region: "Global",
    trustWeight: 0.72,
  },
];
