import { useState } from "react";
import { Link } from "wouter";
import { Heart, MessageCircle, Repeat2, Share2, MoreHorizontal, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Post,
  useLikePost,
  useRepostPost,
  useDeletePost,
  getGetFeedQueryKey,
  getGetUserPostsQueryKey,
  getGetUserRepostsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

interface PostCardProps {
  post: Post;
  currentUserId?: string;
  showThreadLine?: boolean;
  onReply?: (postId: string, authorUsername: string) => void;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

interface ActionButtonProps {
  icon: React.ElementType;
  count?: number;
  active?: boolean;
  activeColor?: string;
  fill?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  label: string;
  disabled?: boolean;
}

function ActionButton({ icon: Icon, count, active, activeColor, fill, onClick, label, disabled }: ActionButtonProps) {
  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors hover:bg-secondary/60 ${
        active ? activeColor ?? "text-foreground" : "text-muted-foreground/60"
      } disabled:opacity-50`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.88 }}
    >
      <Icon className="w-4 h-4" fill={fill ? "currentColor" : "none"} />
      {count !== undefined && count > 0 && (
        <span className="text-xs tabular-nums">{formatCount(count)}</span>
      )}
    </motion.button>
  );
}

export function PostCard({ post, currentUserId, showThreadLine = false, onReply }: PostCardProps) {
  const queryClient = useQueryClient();
  const likeMutation = useLikePost();
  const repostMutation = useRepostPost();
  const deleteMutation = useDeletePost();

  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [reposted, setReposted] = useState(post.isReposted ?? false);
  const [repostCount, setRepostCount] = useState(post.repostCount ?? 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwn = !!currentUserId && currentUserId === post.author.id;

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    setLiked(v => !v);
    setLikeCount(c => liked ? c - 1 : c + 1);
    likeMutation.mutate(
      { id: post.id },
      {
        onSuccess: (d) => { setLiked(d.liked); setLikeCount(d.likeCount); },
        onError: () => { setLiked(post.isLiked); setLikeCount(post.likeCount); },
      }
    );
  };

  const handleRepost = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    setReposted(v => !v);
    setRepostCount(c => reposted ? c - 1 : c + 1);
    repostMutation.mutate(
      { id: post.id },
      {
        onSuccess: (d) => {
          setReposted(d.reposted);
          setRepostCount(d.repostCount);
          queryClient.invalidateQueries({ queryKey: ["feed"] });
          queryClient.invalidateQueries({ queryKey: getGetUserPostsQueryKey(post.author.username) });
          queryClient.invalidateQueries({ queryKey: getGetUserRepostsQueryKey(post.author.username) });
        },
        onError: () => {
          setReposted(post.isReposted ?? false);
          setRepostCount(post.repostCount ?? 0);
        },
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
          queryClient.invalidateQueries({ queryKey: getGetUserPostsQueryKey(post.author.username) });
          setMenuOpen(false);
        },
      }
    );
  };

  const timeAgo = (() => {
    try { return formatDistanceToNow(new Date(post.createdAt), { addSuffix: false }); } catch { return ""; }
  })();

  // Compact time: "2h", "3d"
  const shortTime = timeAgo
    .replace(" minutes", "m").replace(" minute", "m")
    .replace(" hours", "h").replace(" hour", "h")
    .replace(" days", "d").replace(" day", "d")
    .replace(" months", "mo").replace(" month", "mo")
    .replace("about ", "").replace("less than a m", "<1m")
    .trim();

  return (
    <article
      className="relative flex gap-3 px-4 py-3 border-b border-border hover:bg-secondary/[0.15] transition-colors cursor-pointer"
      onClick={() => window.location.href = `/post/${post.id}`}
      data-testid={`card-post-${post.id}`}
    >
      {/* Left column: avatar + optional thread line */}
      <div className="flex flex-col items-center shrink-0">
        <Link
          href={`/profile/${post.author.username}`}
          className="block"
          onClick={e => e.stopPropagation()}
        >
          <div className="w-10 h-10 rounded-full bg-secondary border border-border/60 overflow-hidden hover:border-foreground/30 transition-colors">
            {post.author.avatarUrl ? (
              <img
                src={post.author.avatarUrl}
                alt={post.author.username}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <span className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">
                {post.author.username[0].toUpperCase()}
              </span>
            )}
          </div>
        </Link>
        {/* Thread connector line */}
        {(showThreadLine || post.replyCount > 0) && (
          <div className="flex-1 w-0.5 bg-border mt-2 min-h-[20px] rounded-full" />
        )}
      </div>

      {/* Right column */}
      <div className="flex-1 min-w-0 pb-1">
        {/* Header: Name · @handle · time | more menu */}
        <div className="flex items-start justify-between mb-0.5">
          <div className="flex items-center gap-1 min-w-0 flex-wrap">
            <Link
              href={`/profile/${post.author.username}`}
              className="font-semibold text-sm text-foreground hover:underline truncate"
              onClick={e => e.stopPropagation()}
            >
              {post.author.displayName || post.author.username}
            </Link>
            <span className="text-muted-foreground/50 text-sm">·</span>
            <span className="text-muted-foreground/50 text-sm truncate">
              @{post.author.username}
            </span>
            <span className="text-muted-foreground/50 text-sm">·</span>
            <span className="text-muted-foreground/50 text-sm shrink-0">{shortTime}</span>
          </div>

          {/* More menu */}
          {isOwn && (
            <div className="relative shrink-0 ml-1">
              <motion.button
                onClick={e => { e.preventDefault(); e.stopPropagation(); setMenuOpen(v => !v); setConfirmDelete(false); }}
                className="p-1 rounded-full text-muted-foreground/40 hover:text-muted-foreground hover:bg-secondary/50 transition-all"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <MoreHorizontal className="w-4 h-4" />
              </motion.button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className="absolute right-0 top-7 bg-card border border-border rounded-2xl shadow-2xl py-1 w-40 z-30"
                    onClick={e => e.stopPropagation()}
                  >
                    <button
                      onClick={handleDelete}
                      disabled={deleteMutation.isPending}
                      className={`flex items-center gap-2 w-full px-4 py-2.5 text-sm transition-colors ${
                        confirmDelete
                          ? "text-destructive bg-destructive/10 font-semibold"
                          : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {confirmDelete ? "Confirm delete" : "Delete post"}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Content */}
        <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap break-words mb-3">
          {post.content}
        </p>

        {/* Image */}
        {post.imageUrl && (
          <div className="mb-3 rounded-2xl overflow-hidden border border-border/50">
            <img
              src={post.imageUrl}
              alt="Post image"
              className="w-full h-auto max-h-72 object-cover"
              loading="lazy"
            />
          </div>
        )}

        {/* Action row */}
        <div className="flex items-center gap-1 -ml-3">
          <ActionButton
            icon={MessageCircle}
            count={post.replyCount}
            onClick={e => { e.preventDefault(); e.stopPropagation(); onReply?.(post.id, post.author.username); }}
            label="Reply"
          />
          <ActionButton
            icon={Repeat2}
            count={repostCount}
            active={reposted}
            activeColor="text-emerald-400"
            fill={reposted}
            label="Repost"
            onClick={handleRepost}
            disabled={repostMutation.isPending}
          />
          <ActionButton
            icon={Heart}
            count={likeCount}
            active={liked}
            activeColor="text-rose-500"
            fill={liked}
            onClick={handleLike}
            label="Like"
            data-testid={`button-like-${post.id}`}
          />
          <ActionButton
            icon={Share2}
            label="Share"
            onClick={e => { e.preventDefault(); e.stopPropagation(); }}
          />
        </div>
      </div>
    </article>
  );
}
