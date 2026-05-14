import { useCallback, useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { getFeed } from "@workspace/api-client-react";
import { PostCard } from "@/components/post-card";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, Loader2 } from "lucide-react";

type FeedTab = "foryou" | "latest";

const LIMIT = 15;

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function PostSkeleton() {
  return (
    <div className="flex gap-3 px-4 py-3 border-b border-border animate-pulse">
      <Skeleton className="w-10 h-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-2 pt-0.5">
        <div className="flex gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-8" />
        </div>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <div className="flex gap-5 pt-1">
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-8" />
        </div>
      </div>
    </div>
  );
}

// ─── Home page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const { user } = useAuth();
  const [feedTab, setFeedTab] = useState<FeedTab>("foryou");
  const sentinelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [freshCount, setFreshCount] = useState(0);

  const userId = user?.id;

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["feed", feedTab],
    queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
      getFeed({ cursor: pageParam, limit: LIMIT }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    refetchInterval: feedTab === "latest" ? 20_000 : 30_000,
    staleTime: 10_000,
  });

  const allPosts = data?.pages.flatMap((p) => p.posts) ?? [];

  // IntersectionObserver for infinite scroll
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  // Track new posts quietly
  useEffect(() => {
    if (data?.pages[0]?.posts.length) setFreshCount(0);
  }, [data?.pages[0]?.posts.length]);

  const handleTabChange = (tab: FeedTab) => {
    if (tab === feedTab) return;
    setFeedTab(tab);
  };

  return (
    <div className="flex-1 flex flex-col relative pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-black/90 backdrop-blur-xl border-b border-border">
        {/* W87 wordmark */}
        <div className="flex items-center justify-center h-12 px-4 relative">
          <motion.h1
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xl font-black tracking-tight text-foreground"
          >
            W87
          </motion.h1>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="absolute right-4 p-2 rounded-full text-muted-foreground/50 hover:text-muted-foreground transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching && !isFetchingNextPage ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-t border-border/60">
          {(["foryou", "latest"] as FeedTab[]).map((tab) => {
            const label = tab === "foryou" ? "For You" : "Latest";
            const active = feedTab === tab;
            return (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={`flex-1 py-3 text-sm font-semibold tracking-wide transition-colors relative ${
                  active ? "text-foreground" : "text-muted-foreground/50 hover:text-muted-foreground"
                }`}
              >
                {label}
                {active && (
                  <motion.div
                    layoutId="feedTabLine"
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-0.5 rounded-full bg-foreground"
                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={feedTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {isLoading ? (
              <>
                {[1, 2, 3, 4, 5].map((i) => <PostSkeleton key={i} />)}
              </>
            ) : allPosts.length > 0 ? (
              <>
                {allPosts.map((post, i) => (
                  <motion.div
                    key={`${post.id}-${feedTab}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.025, 0.15) }}
                  >
                    <PostCard post={post} currentUserId={userId} />
                  </motion.div>
                ))}

                {/* Infinite scroll sentinel */}
                <div ref={sentinelRef} className="h-4" />

                {/* Loading more indicator */}
                {isFetchingNextPage && (
                  <div className="flex justify-center py-6">
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground/40" />
                  </div>
                )}

                {/* End of feed */}
                {!hasNextPage && allPosts.length > 0 && (
                  <div className="flex flex-col items-center py-10 gap-1 text-muted-foreground/40">
                    <div className="w-px h-8 bg-border" />
                    <p className="text-xs">You're all caught up</p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
                <div className="w-14 h-14 rounded-full bg-secondary/50 flex items-center justify-center">
                  <svg className="w-6 h-6 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 01-.923 1.785A5.969 5.969 0 006 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337z" />
                  </svg>
                </div>
                <p className="text-sm">No posts yet.</p>
                <p className="text-xs text-muted-foreground/50">Tap <span className="font-semibold text-foreground/60">+</span> below to create the first one.</p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
