import { useState, useRef, useEffect } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetPost,
  useGetPostReplies,
  useReplyToPost,
  useDeletePost,
  useLikePost,
  getGetPostQueryKey,
  getGetPostRepliesQueryKey,
  Post,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { ThreadItem } from "@/components/thread-reply";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Repeat2,
  Share2,
  Trash2,
  Loader2,
  Send,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

function AvatarCircle({
  src,
  name,
  size = "md",
}: {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims: Record<string, string> = {
    sm: "w-7 h-7 text-xs",
    md: "w-9 h-9 text-sm",
    lg: "w-10 h-10 text-sm",
  };
  return (
    <div
      className={`${dims[size]} rounded-full bg-secondary border border-border/50 overflow-hidden shrink-0 flex items-center justify-center`}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className="font-bold text-muted-foreground">
          {name[0]?.toUpperCase()}
        </span>
      )}
    </div>
  );
}

function PostSkeleton() {
  return (
    <div className="animate-pulse px-4 pt-5 pb-4 space-y-3">
      <div className="flex gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-3.5 w-28 bg-secondary rounded" />
          <div className="h-3 w-20 bg-secondary/60 rounded" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-secondary rounded w-full" />
        <div className="h-4 bg-secondary rounded w-5/6" />
        <div className="h-4 bg-secondary rounded w-3/4" />
      </div>
    </div>
  );
}

interface FeaturedPostProps {
  post: Post;
  currentUserId?: string;
  onDelete: () => void;
  onReply: () => void;
}

function FeaturedPost({ post, currentUserId, onDelete, onReply }: FeaturedPostProps) {
  const likeMutation = useLikePost();
  const deleteMutation = useDeletePost();
  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [replyCount] = useState(post.replyCount);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwn = !!currentUserId && currentUserId === post.author.id;

  const handleLike = () => {
    const wasLiked = liked;
    setLiked((v) => !v);
    setLikeCount((c) => (wasLiked ? c - 1 : c + 1));
    likeMutation.mutate(
      { id: post.id },
      {
        onSuccess: (d) => { setLiked(d.liked); setLikeCount(d.likeCount); },
        onError: () => { setLiked(post.isLiked); setLikeCount(post.likeCount); },
      }
    );
  };

  const handleDelete = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    deleteMutation.mutate({ id: post.id }, { onSuccess: onDelete });
  };

  const fullDate = (() => {
    try {
      return format(new Date(post.createdAt), "h:mm a · MMM d, yyyy");
    } catch {
      return "";
    }
  })();

  return (
    <div className="px-4 pt-4 pb-0">
      {/* Author */}
      <div className="flex items-center gap-3 mb-4">
        <Link href={`/profile/${post.author.username}`}>
          <AvatarCircle src={post.author.avatarUrl} name={post.author.displayName || post.author.username} size="lg" />
        </Link>
        <div className="flex-1 min-w-0">
          <Link href={`/profile/${post.author.username}`} className="font-bold text-sm hover:underline block leading-tight">
            {post.author.displayName || post.author.username}
          </Link>
          <span className="text-muted-foreground/60 text-sm">@{post.author.username}</span>
        </div>
        {isOwn && (
          <button
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className={`p-2 rounded-full transition-colors ${
              confirmDelete
                ? "text-destructive bg-destructive/10"
                : "text-muted-foreground/50 hover:text-destructive hover:bg-destructive/10"
            }`}
          >
            {deleteMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Content */}
      <p className="text-[1.05rem] text-foreground/90 leading-relaxed whitespace-pre-wrap break-words mb-4">
        {post.content}
      </p>

      {/* Image */}
      {post.imageUrl && (
        <div className="mb-4 rounded-2xl overflow-hidden border border-border/50">
          <img
            src={post.imageUrl}
            alt="Post image"
            className="w-full h-auto max-h-80 object-cover"
          />
        </div>
      )}

      {/* Timestamp */}
      <div className="text-sm text-muted-foreground/60 pb-3 border-b border-border/50">
        {fullDate}
      </div>

      {/* Engagement counts */}
      {(likeCount > 0 || replyCount > 0) && (
        <div className="flex items-center gap-5 py-3 border-b border-border/50 text-sm">
          {replyCount > 0 && (
            <span>
              <span className="font-bold text-foreground">{formatCount(replyCount)}</span>
              <span className="text-muted-foreground ml-1">{replyCount === 1 ? "Reply" : "Replies"}</span>
            </span>
          )}
          {likeCount > 0 && (
            <span>
              <span className="font-bold text-foreground">{formatCount(likeCount)}</span>
              <span className="text-muted-foreground ml-1">{likeCount === 1 ? "Like" : "Likes"}</span>
            </span>
          )}
        </div>
      )}

      {/* Action row */}
      <div className="flex items-center justify-around py-1 border-b border-border/50">
        <button
          onClick={onReply}
          className="flex items-center justify-center w-10 h-10 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-secondary/60 transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
        </button>
        <button className="flex items-center justify-center w-10 h-10 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-secondary/60 transition-colors">
          <Repeat2 className="w-5 h-5" />
        </button>
        <button
          onClick={handleLike}
          className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
            liked ? "text-rose-500" : "text-muted-foreground/60 hover:text-rose-400 hover:bg-rose-500/10"
          }`}
        >
          <Heart className="w-5 h-5" fill={liked ? "currentColor" : "none"} />
        </button>
        <button className="flex items-center justify-center w-10 h-10 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-secondary/60 transition-colors">
          <Share2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

export default function PostDetailPage() {
  const [, params] = useRoute("/post/:id");
  const postId = params?.id || "";
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const currentUserId = user?.id;
  const currentUser = {
    displayName:
      user?.user_metadata?.displayName ||
      user?.user_metadata?.username ||
      user?.email?.split("@")[0] ||
      "You",
    avatarUrl: user?.user_metadata?.avatarUrl || null,
  };

  const [replyContent, setReplyContent] = useState("");
  const [composerFocused, setComposerFocused] = useState(false);

  const { data: post, isLoading: isPostLoading } = useGetPost(postId, {
    query: {
      enabled: !!postId,
      queryKey: getGetPostQueryKey(postId),
    },
  });

  const { data: replies, isLoading: isRepliesLoading } = useGetPostReplies(postId, {
    query: {
      enabled: !!postId,
      queryKey: getGetPostRepliesQueryKey(postId),
      refetchInterval: 15_000,
    },
  });

  const replyMutation = useReplyToPost();

  const handleReply = () => {
    if (!replyContent.trim()) return;
    replyMutation.mutate(
      { id: postId, data: { content: replyContent.trim() } },
      {
        onSuccess: () => {
          setReplyContent("");
          setComposerFocused(false);
          queryClient.invalidateQueries({ queryKey: getGetPostRepliesQueryKey(postId) });
          queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
        },
      }
    );
  };

  const focusComposer = () => {
    composerRef.current?.focus();
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleDelete = () => {
    window.history.back();
  };

  if (isPostLoading) {
    return (
      <div className="flex-1 flex flex-col">
        <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border h-14 flex items-center px-3">
          <button
            onClick={() => window.history.back()}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-secondary transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-bold text-base ml-3">Thread</h1>
        </header>
        <PostSkeleton />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-muted-foreground p-8">
        <p className="font-bold text-lg">Post not found</p>
        <p className="text-sm text-center">This thread may have been deleted.</p>
      </div>
    );
  }

  const replyList = replies ?? [];
  const canPost = replyContent.trim().length > 0;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Sticky header */}
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border h-14 flex items-center px-3 shrink-0">
        <button
          onClick={() => window.history.back()}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-secondary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-base ml-3">Thread</h1>
      </header>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto pb-24">

        {/* Parent post context — if this is a reply */}
        {post.parentId && (
          <div className="relative">
            <div className="flex gap-0">
              <div className="flex flex-col items-center w-12 shrink-0 pt-3 pb-0">
                <div className="w-9 h-9 rounded-full bg-secondary border border-border/50 shrink-0 flex items-center justify-center">
                  <span className="text-xs text-muted-foreground">…</span>
                </div>
                <div className="w-0.5 flex-1 bg-border/40 mt-0.5 min-h-[24px]" />
              </div>
              <div className="flex-1 pt-3 pb-2 pr-4">
                <Link
                  href={`/post/${post.parentId}`}
                  className="text-sm text-muted-foreground/70 hover:text-primary transition-colors"
                >
                  ← View parent post
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Main featured post */}
        <FeaturedPost
          post={post}
          currentUserId={currentUserId}
          onDelete={handleDelete}
          onReply={focusComposer}
        />

        {/* Inline reply composer */}
        <div className="px-4 py-3 border-b border-border/50">
          <div className="flex gap-3 items-start">
            <AvatarCircle src={currentUser.avatarUrl} name={currentUser.displayName} size="md" />
            <div className="flex-1 min-w-0">
              <textarea
                ref={composerRef}
                value={replyContent}
                onChange={e => setReplyContent(e.target.value)}
                onFocus={() => setComposerFocused(true)}
                onBlur={() => setComposerFocused(replyContent.length > 0)}
                placeholder={`Reply to @${post.author.username}…`}
                rows={composerFocused || replyContent.length > 0 ? 3 : 1}
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/40 resize-none focus:outline-none leading-relaxed transition-all"
              />
              <AnimatePresence>
                {(composerFocused || replyContent.length > 0) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex justify-end pt-2">
                      <button
                        onClick={handleReply}
                        disabled={!canPost || replyMutation.isPending}
                        className="flex items-center gap-1.5 px-5 py-1.5 rounded-full text-sm font-semibold bg-foreground text-background disabled:opacity-40 transition-all"
                      >
                        {replyMutation.isPending ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Reply
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Replies section */}
        {isRepliesLoading ? (
          <div className="space-y-0">
            {[0, 1, 2].map(i => (
              <div key={i} className="flex gap-0 animate-pulse px-0 py-3">
                <div className="w-12 flex flex-col items-center pt-0">
                  <div className="w-9 h-9 rounded-full bg-secondary/60 mx-auto" />
                </div>
                <div className="flex-1 pr-4 space-y-1.5 pt-1">
                  <div className="h-3 w-24 bg-secondary/60 rounded" />
                  <div className="h-3.5 w-full bg-secondary/40 rounded" />
                  <div className="h-3.5 w-3/4 bg-secondary/40 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : replyList.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground/50 text-sm">
            No replies yet. Be the first to reply.
          </div>
        ) : (
          <div>
            {/* Reply count header */}
            <div className="px-4 py-2.5 flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {formatCount(replyList.length)} {replyList.length === 1 ? "Reply" : "Replies"}
              </span>
              <div className="flex-1 h-px bg-border/30" />
            </div>

            {/* Thread reply list */}
            {replyList.map((reply, idx) => (
              <motion.div
                key={reply.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04, duration: 0.2 }}
              >
                <ThreadItem
                  post={reply}
                  currentUserId={currentUserId}
                  currentUser={currentUser}
                  showLineAbove={false}
                  showLineBelow={idx < replyList.length - 1}
                  depth={0}
                  isLast={idx === replyList.length - 1}
                />
                {idx < replyList.length - 1 && (
                  <div className="border-b border-border/20 ml-12" />
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
