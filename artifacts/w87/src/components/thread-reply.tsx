import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { Heart, MessageCircle, Repeat2, Share2, MoreHorizontal, Trash2, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import {
  Post,
  useLikePost,
  useDeletePost,
  useGetPostReplies,
  useReplyToPost,
  getGetPostRepliesQueryKey,
  getGetPostQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

function shortTime(createdAt: string): string {
  try {
    const t = formatDistanceToNow(new Date(createdAt), { addSuffix: false });
    return t
      .replace(" minutes", "m").replace(" minute", "m")
      .replace(" hours", "h").replace(" hour", "h")
      .replace(" days", "d").replace(" day", "d")
      .replace(" months", "mo").replace(" month", "mo")
      .replace("about ", "").replace("less than a m", "<1m")
      .trim();
  } catch { return ""; }
}

function AvatarCircle({ src, name, size = "md" }: { src?: string | null; name: string; size?: "sm" | "md" }) {
  const dim = size === "md" ? "w-9 h-9" : "w-7 h-7";
  const text = size === "md" ? "text-sm" : "text-xs";
  return (
    <div className={`${dim} rounded-full bg-secondary border border-border/50 overflow-hidden shrink-0 flex items-center justify-center`}>
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className={`${text} font-bold text-muted-foreground`}>{name[0]?.toUpperCase()}</span>
      )}
    </div>
  );
}

interface InlineComposerProps {
  parentPostId: string;
  replyingToUsername: string;
  currentUser: { avatarUrl?: string | null; displayName: string };
  onDone: () => void;
  autoFocus?: boolean;
}

function InlineComposer({ parentPostId, replyingToUsername, currentUser, onDone, autoFocus }: InlineComposerProps) {
  const [content, setContent] = useState(`@${replyingToUsername} `);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const replyMutation = useReplyToPost();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [autoFocus]);

  const handleSubmit = () => {
    if (!content.trim()) return;
    replyMutation.mutate(
      { id: parentPostId, data: { content: content.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetPostRepliesQueryKey(parentPostId) });
          queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(parentPostId) });
          onDone();
        },
      }
    );
  };

  const canReply = content.trim().length > 0 && content.trim() !== `@${replyingToUsername}`;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.18 }}
      className="overflow-hidden"
    >
      <div className="flex gap-2.5 px-4 py-3 bg-secondary/20 border-t border-border/30">
        <AvatarCircle src={currentUser.avatarUrl} name={currentUser.displayName} size="sm" />
        <div className="flex-1 min-w-0">
          <textarea
            ref={textareaRef}
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder={`Reply to @${replyingToUsername}...`}
            rows={2}
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/40 resize-none focus:outline-none leading-relaxed"
          />
          <div className="flex justify-end gap-2 mt-1">
            <button
              onClick={onDone}
              className="text-xs text-muted-foreground px-3 py-1 rounded-full hover:bg-secondary transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!canReply || replyMutation.isPending}
              className="text-xs font-semibold px-4 py-1 rounded-full bg-foreground text-background disabled:opacity-40 transition-all flex items-center gap-1.5"
            >
              {replyMutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
              Reply
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

interface NestedRepliesProps {
  parentPostId: string;
  currentUserId?: string;
  currentUser?: { avatarUrl?: string | null; displayName: string };
  depth: number;
}

function NestedReplies({ parentPostId, currentUserId, currentUser, depth }: NestedRepliesProps) {
  const { data: replies, isLoading } = useGetPostReplies(parentPostId, {
    query: {
      queryKey: getGetPostRepliesQueryKey(parentPostId),
      refetchInterval: 20_000,
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-3">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
        <span className="text-xs text-muted-foreground">Loading replies…</span>
      </div>
    );
  }

  if (!replies?.length) {
    return (
      <div className="px-4 py-3 text-xs text-muted-foreground/50">No replies yet.</div>
    );
  }

  return (
    <div>
      {replies.map((reply, idx) => (
        <ThreadItem
          key={reply.id}
          post={reply}
          currentUserId={currentUserId}
          currentUser={currentUser}
          showLineAbove={idx === 0}
          showLineBelow={idx < replies.length - 1}
          depth={depth}
          isLast={idx === replies.length - 1}
        />
      ))}
    </div>
  );
}

export interface ThreadItemProps {
  post: Post;
  currentUserId?: string;
  currentUser?: { avatarUrl?: string | null; displayName: string };
  showLineAbove?: boolean;
  showLineBelow?: boolean;
  depth?: number;
  isLast?: boolean;
}

export function ThreadItem({
  post,
  currentUserId,
  currentUser,
  showLineAbove = false,
  showLineBelow = false,
  depth = 0,
  isLast = true,
}: ThreadItemProps) {
  const queryClient = useQueryClient();
  const likeMutation = useLikePost();
  const deleteMutation = useDeletePost();

  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [replyCount, setReplyCount] = useState(post.replyCount);
  const [replyingHere, setReplyingHere] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwn = !!currentUserId && currentUserId === post.author.id;
  const hasReplies = replyCount > 0;
  const maxDepth = 3;

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const wasLiked = liked;
    setLiked(v => !v);
    setLikeCount(c => wasLiked ? c - 1 : c + 1);
    likeMutation.mutate(
      { id: post.id },
      {
        onSuccess: (d) => { setLiked(d.liked); setLikeCount(d.likeCount); },
        onError: () => { setLiked(post.isLiked); setLikeCount(post.likeCount); },
      }
    );
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    deleteMutation.mutate(
      { id: post.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["feed"] });
          setMenuOpen(false);
        },
      }
    );
  };

  const handleReplyDone = () => {
    setReplyingHere(false);
    setReplyCount(c => c + 1);
    setExpanded(true);
  };

  const indentPx = depth * 36;

  return (
    <div style={{ paddingLeft: indentPx }}>
      <div className="flex gap-0 relative">
        {/* Left connector column */}
        <div className="flex flex-col items-center w-12 shrink-0 pt-3">
          {/* Line above avatar */}
          {showLineAbove && (
            <div className="w-0.5 h-3 bg-border/40 mb-0.5" />
          )}
          {!showLineAbove && <div className="h-0" />}

          {/* Avatar */}
          <Link href={`/profile/${post.author.username}`} onClick={e => e.stopPropagation()}>
            <AvatarCircle src={post.author.avatarUrl} name={post.author.displayName || post.author.username} />
          </Link>

          {/* Line below avatar — shown when there are replies below in chain */}
          {(showLineBelow || (hasReplies && expanded) || replyingHere) && (
            <div className="w-0.5 flex-1 bg-border/40 mt-0.5 min-h-[24px]" />
          )}
        </div>

        {/* Content */}
        <div
          className="flex-1 min-w-0 pt-3 pb-1 pr-3 cursor-pointer"
          onClick={() => window.location.href = `/post/${post.id}`}
        >
          {/* Author row */}
          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
            <Link
              href={`/profile/${post.author.username}`}
              className="font-semibold text-sm text-foreground hover:underline leading-tight"
              onClick={e => e.stopPropagation()}
            >
              {post.author.displayName || post.author.username}
            </Link>
            <span className="text-muted-foreground/50 text-xs">@{post.author.username}</span>
            <span className="text-muted-foreground/50 text-xs">·</span>
            <span className="text-muted-foreground/50 text-xs shrink-0">{shortTime(post.createdAt)}</span>

            {/* Delete menu */}
            {isOwn && (
              <div className="relative ml-auto" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => { setMenuOpen(v => !v); setConfirmDelete(false); }}
                  className="p-1 rounded-full text-muted-foreground/40 hover:text-muted-foreground hover:bg-secondary/50 transition-all"
                >
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: -4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: -4 }}
                      transition={{ duration: 0.1 }}
                      className="absolute right-0 top-7 bg-card border border-border rounded-2xl shadow-2xl py-1 w-36 z-30"
                    >
                      <button
                        onClick={handleDelete}
                        disabled={deleteMutation.isPending}
                        className={`flex items-center gap-2 w-full px-3 py-2 text-xs transition-colors ${
                          confirmDelete
                            ? "text-destructive bg-destructive/10 font-semibold"
                            : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                        {confirmDelete ? "Confirm" : "Delete"}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Content */}
          <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap break-words mb-2">
            {post.content}
          </p>

          {/* Image */}
          {post.imageUrl && (
            <div className="mb-2 rounded-xl overflow-hidden border border-border/50">
              <img src={post.imageUrl} alt="" className="w-full h-auto max-h-52 object-cover" loading="lazy" />
            </div>
          )}

          {/* Action row */}
          <div className="flex items-center gap-0 -ml-2.5" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setReplyingHere(v => !v)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-secondary/60 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {replyCount > 0 && <span className="text-xs tabular-nums">{formatCount(replyCount)}</span>}
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-secondary/60 transition-colors">
              <Repeat2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleLike}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-colors ${
                liked ? "text-rose-500" : "text-muted-foreground/60 hover:text-rose-400 hover:bg-rose-500/10"
              }`}
            >
              <Heart className="w-3.5 h-3.5" fill={liked ? "currentColor" : "none"} />
              {likeCount > 0 && <span className="text-xs tabular-nums">{formatCount(likeCount)}</span>}
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-muted-foreground/60 hover:text-foreground hover:bg-secondary/60 transition-colors">
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* View replies expander */}
          {hasReplies && depth < maxDepth && (
            <button
              onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}
              className="mt-1 mb-1 flex items-center gap-1.5 text-xs text-primary/80 hover:text-primary font-medium transition-colors"
            >
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {expanded ? "Hide" : `View ${formatCount(replyCount)}`} {replyCount === 1 ? "reply" : "replies"}
            </button>
          )}
        </div>
      </div>

      {/* Inline reply composer */}
      <AnimatePresence>
        {replyingHere && currentUser && (
          <InlineComposer
            key="composer"
            parentPostId={post.id}
            replyingToUsername={post.author.username}
            currentUser={currentUser}
            onDone={handleReplyDone}
            autoFocus
          />
        )}
      </AnimatePresence>

      {/* Nested replies */}
      <AnimatePresence>
        {expanded && depth < maxDepth && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-l-2 border-border/30 ml-6"
          >
            <NestedReplies
              parentPostId={post.id}
              currentUserId={currentUserId}
              currentUser={currentUser}
              depth={depth + 1}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
