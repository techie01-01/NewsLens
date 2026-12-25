"use client";

import { useEffect, useState } from "react";
import {
  IconBookmark,
  IconClose,
  IconExternal,
  IconSpark,
  IconTag,
} from "@/components/Icons";
import { Button, Chip, Meter, TopicDot, timeAgo } from "@/components/ui";
import type { ArticleDTO, SimilarArticleDTO } from "@/lib/types";

interface Detail {
  similar: SimilarArticleDTO[];
  siblings: { id: number; title: string }[];
  clusterKeywords: { term: string; score: number }[];
}

export function ArticleDrawer({
  article,
  saved,
  onClose,
  onOpenArticle,
  onFeedback,
}: {
  article: ArticleDTO | null;
  saved: boolean;
  onClose: () => void;
  onOpenArticle: (id: number) => void;
  onFeedback: (id: number, kind: "save" | "unsave") => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!article) return;
    let cancelled = false;
    setLoading(true);
    setDetail(null);
    fetch(`/api/articles/${article.id}`)
      .then((response) => response.json())
      .then((payload) => {
        if (cancelled || !payload.ok) return;
        setDetail({
          similar: payload.similar as SimilarArticleDTO[],
          siblings: payload.siblings as { id: number; title: string }[],
          clusterKeywords: (payload.cluster?.keywords ?? []) as { term: string; score: number }[],
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [article?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!article) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="close article"
        onClick={onClose}
        className="absolute inset-0 bg-ink-950/78 backdrop-blur-[2px]"
      />
      <aside className="animate-slidein relative flex h-full w-full max-w-[560px] flex-col border-l border-line bg-ink-900 shadow-[-24px_0_60px_rgba(0,0,0,0.55)]">
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Chip color={article.accent}>
                <TopicDot color={article.accent} size={6} />
                {article.topic}
              </Chip>
              <span className="label-xs">cluster #{article.clusterId ?? "—"}</span>
            </div>
            <p className="mt-2 text-[11.5px] text-muted">
              {article.sourceName} · {timeAgo(article.publishedAt)} · {article.wordCount} words
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-line p-1.5 text-muted transition-colors hover:border-[#4a4238] hover:text-bone"
            aria-label="close"
          >
            <IconClose size={15} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <h2 className="font-display text-[26px] leading-[1.15] font-semibold tracking-tight text-bone">
            {article.title}
          </h2>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant={saved ? "primary" : "ghost"}
              onClick={() => onFeedback(article.id, saved ? "unsave" : "save")}
            >
              <IconBookmark size={14} />
              {saved ? "Saved to reading list" : "Save for later"}
            </Button>
            {article.link && article.link !== "#" && (
              <a
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-850 px-3 py-1.5 text-[12px] font-medium text-muted transition-colors hover:border-[#4a4238] hover:text-bone"
              >
                <IconExternal size={14} />
                Open at source
              </a>
            )}
          </div>

          <section className="panel-inset mt-5 p-4">
            <div className="flex items-center gap-2">
              <IconSpark size={14} className="text-ember" />
              <p className="label-xs">extractive summary (generated)</p>
            </div>
            <p className="mt-2.5 text-[13.5px] leading-[1.7] text-bone/90">
              {article.summary || "No summary could be generated — the feed supplied no body text."}
            </p>
          </section>

          <section className="mt-5">
            <p className="label-xs">document tf-idf keywords</p>
            <div className="mt-2 grid gap-1.5">
              {article.keywords.slice(0, 8).map((keyword) => (
                <div
                  key={keyword.term}
                  className="grid grid-cols-[92px_1fr_44px] items-center gap-2"
                >
                  <span className="num truncate text-[11.5px] text-bone/85">{keyword.term}</span>
                  <Meter value={Math.min(1, keyword.score * 5.5)} color={article.accent} height={3} />
                  <span className="num text-right text-[10.5px] text-faint">
                    {keyword.score.toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-6">
            <div className="flex items-center gap-2">
              <IconTag size={13} className="text-mint" />
              <p className="label-xs">cluster vocabulary ({detail?.clusterKeywords.length ?? 0} terms)</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(detail?.clusterKeywords ?? article.keywords).slice(0, 12).map((keyword) => (
                <Chip key={keyword.term} color="#5fd3c4">
                  {keyword.term}
                </Chip>
              ))}
            </div>
          </section>

          <section className="mt-6">
            <p className="label-xs">nearest neighbours in tf-idf space</p>
            <div className="mt-2 space-y-1.5">
              {loading && (
                <p className="text-[12px] text-faint">computing cosine similarities…</p>
              )}
              {detail?.similar.length === 0 && !loading && (
                <p className="text-[12px] text-faint">
                  No other article in the corpus is close to this one — it is a genuine singleton.
                </p>
              )}
              {detail?.similar.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenArticle(item.id)}
                  className="group flex w-full items-start gap-3 rounded-lg border border-line-soft bg-ink-850 px-3 py-2 text-left transition-colors hover:border-line"
                >
                  <TopicDot color={item.accent} size={6} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] text-bone/90 group-hover:text-bone">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-[10.5px] text-faint">
                      {item.sourceName} · {item.topic}
                    </span>
                  </span>
                  <span className="num shrink-0 text-[11px] text-mint">
                    cos {item.score.toFixed(3)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {detail && detail.siblings.length > 0 && (
            <section className="mt-6">
              <p className="label-xs">
                other coverage in the same cluster ({detail.siblings.length})
              </p>
              <ul className="mt-2 space-y-1">
                {detail.siblings.slice(0, 6).map((sibling) => (
                  <li key={sibling.id}>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(sibling.id)}
                      className="w-full truncate py-1 text-left text-[12px] text-muted transition-colors hover:text-ember"
                    >
                      → {sibling.title}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
