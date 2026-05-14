import { useState } from "react";
import { Link } from "wouter";
import { Heart, MessageSquare, Trash2, MoreHorizontal } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Post,
  useLikePost,
  useDeletePost,
  getGetFeedQueryKey,
  getGetUserPostsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

interface PostCardProps {
  post: Post;
  currentUserId?: string;
}

export function PostCard({ post, currentUserId }: PostCardProps) {
  const queryClient = useQueryClient();
  const likeMutation = useLikePost();
  const deleteMutation = useDeletePost();
  const [isLikedLocally, setIsLikedLocally] = useState(post.isLiked);
  const [likeCountLocally, setLikeCountLocally] = useState(post.likeCount);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwn = !!currentUserId && currentUserId === post.author.id;

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsLikedLocally(!isLikedLocally);
    setLikeCountLocally(prev => isLikedLocally ? prev - 1 : prev + 1);
    likeMutation.mutate(
      { id: post.id },
      {
        onSuccess: data => {
          setIsLikedLocally(data.liked);
          setLikeCountLocally(data.likeCount);
        },
        onError: () => {
          setIsLikedLocally(post.isLiked);
          setLikeCountLocally(post.likeCount);
        },
      }
    );
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    deleteMutation.mutate(
      { id: post.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
          queryClient.invalidateQueries({
            queryKey: getGetUserPostsQueryKey(post.author.username),
          });
          setMenuOpen(false);
        },
      }
    );
  };

  const timeAgo = (() => {
    try {
      return formatDistanceToNow(new Date(post.createdAt), { addSuffix: true });
    } catch {
      return "";
    }
  })();

  return (
    <Link
      href={`/post/${post.id}`}
      className="block p-4 hover:bg-card/40 transition-colors"
      data-testid={`card-post-${post.id}`}
    >
      <div className="flex gap-3">
        {/* Avatar */}
        <Link
          href={`/profile/${post.author.username}`}
          className="shrink-0"
          onClick={e => e.stopPropagation()}
        >
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-border/60 hover:border-primary/40 transition-colors">
            {post.author.avatarUrl ? (
              <img
                src={post.author.avatarUrl}
                alt={post.author.username}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold text-muted-foreground">
                {post.author.username[0].toUpperCase()}
              </span>
            )}
          </div>
        </Link>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Name row */}
          <div className="flex items-start justify-between gap-2 mb-1">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <Link
                href={`/profile/${post.author.username}`}
                className="font-semibold text-sm text-foreground hover:text-primary transition-colors truncate"
                onClick={e => e.stopPropagation()}
              >
                {post.author.displayName || post.author.username}
              </Link>
              <span className="text-xs text-muted-foreground/60 font-mono shrink-0">
                @{post.author.username}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-xs text-muted-foreground/50">{timeAgo}</span>
              {isOwn && (
                <div className="relative">
                  <button
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      setMenuOpen(v => !v);
                      setConfirmDelete(false);
                    }}
                    className="p-1 rounded-full text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/50 transition-all ml-1"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: -4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute right-0 top-8 bg-card border border-border rounded-xl shadow-2xl py-1 w-36 z-20"
                      >
                        <button
                          onClick={handleDelete}
                          disabled={deleteMutation.isPending}
                          className={`flex items-center gap-2 w-full px-3 py-2 text-sm transition-colors ${
                            confirmDelete
                              ? "text-destructive bg-destructive/10 font-semibold"
                              : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {confirmDelete ? "Tap to confirm" : "Delete post"}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>

          {/* Post text */}
          <p className="text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed mb-3">
            {post.content}
          </p>

          {/* Image */}
          {post.imageUrl && (
            <div className="mb-3 rounded-2xl overflow-hidden border border-border/60">
              <img
                src={post.imageUrl}
                alt="Post image"
                className="w-full h-auto max-h-72 object-cover"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-5 text-muted-foreground/60">
            {/* Like */}
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 text-xs transition-all group ${
                isLikedLocally
                  ? "text-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.5)]"
                  : "hover:text-rose-400"
              }`}
              data-testid={`button-like-${post.id}`}
            >
              <motion.div whileTap={{ scale: 0.7 }} transition={{ type: "spring", stiffness: 400 }}>
                <Heart className={`w-4 h-4 ${isLikedLocally ? "fill-current" : ""}`} />
              </motion.div>
              {likeCountLocally > 0 && (
                <span className="tabular-nums">{likeCountLocally}</span>
              )}
            </button>

            {/* Reply */}
            <div className="flex items-center gap-1.5 text-xs hover:text-foreground/70 transition-colors">
              <MessageSquare className="w-4 h-4" />
              {post.replyCount > 0 && (
                <span className="tabular-nums">{post.replyCount}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
