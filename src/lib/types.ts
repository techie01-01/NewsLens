export interface KeywordDTO {
  term: string;
  score: number;
}

export interface ArticleDTO {
  id: number;
  title: string;
  link: string;
  summary: string;
  topic: string;
  accent: string;
  clusterId: number | null;
  clusterLabel: string;
  sourceId: number | null;
  sourceName: string;
  publisher: string;
  publishedAt: string | null;
  wordCount: number;
  keywords: KeywordDTO[];
  imageUrl: string | null;
  read: boolean;
}

export interface ClusterDTO {
  id: number;
  label: string;
  topic: string;
  accent: string;
  size: number;
  share: number;
  cohesion: number;
  separation: number;
  keywords: KeywordDTO[];
  sourceMix: { name: string; count: number }[];
  headline: string;
  latestAt: string | null;
  articleIds: number[];
}

export interface RecommendationDTO {
  rank: number;
  score: number;
  breakdown: {
    interest: number;
    keyword: number;
    freshness: number;
    quality: number;
    diversity: number;
  };
  matchedTerms: string[];
  article: ArticleDTO;
}

export interface ProfileDTO {
  id: number;
  name: string;
  role: string;
  blurb: string;
  interests: Record<string, number>;
  keywordBoosts: string[];
  rankingWeights: { relevance: number; freshness: number; quality: number; diversity: number };
  feedbackCount: number;
}

export interface SourceDTO {
  id: number;
  name: string;
  publisher: string;
  region: string;
  enabled: boolean;
  lastStatus: string;
  lastMessage: string;
  lastItems: number;
  lastFetchedAt: string | null;
  trustWeight: number;
  articleCount: number;
}

export interface RunDTO {
  id: number;
  mode: string;
  startedAt: string;
  durationMs: number;
  sourcesAttempted: number;
  sourcesOk: number;
  sourcesFailed: number;
  itemsFetched: number;
  itemsNew: number;
  corpusSize: number;
  vocabularySize: number;
  clustersFormed: number;
  avgCohesion: number;
  notes: string[];
}

export interface TopicStatDTO {
  topic: string;
  accent: string;
  count: number;
  interest: number;
  share: number;
}

export interface SimilarArticleDTO {
  id: number;
  title: string;
  score: number;
  sourceName: string;
  topic: string;
  accent: string;
}

export interface SourceMatrixDTO {
  topics: { topic: string; accent: string }[];
  rows: { id: number; name: string; publisher: string; counts: number[]; total: number }[];
  maxCell: number;
}

export interface StateDTO {
  run: RunDTO | null;
  sources: SourceDTO[];
  clusters: ClusterDTO[];
  articles: ArticleDTO[];
  recommendations: RecommendationDTO[];
  profile: ProfileDTO | null;
  topicStats: TopicStatDTO[];
  sourceMatrix: SourceMatrixDTO;
  corpusTokens: number;
  savedCount: number;
  savedIds: number[];
}
