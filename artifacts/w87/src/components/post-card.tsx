import { useState } from "react";
import { Link } from "wouter";
import { Heart, MessageSquare, Repeat } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Post, useLikePost, getGetFeedQueryKey, getGetPostQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";

interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  const queryClient = useQueryClient();
  const likeMutation = useLikePost();
  const [isLikedLocally, setIsLikedLocally] = useState(post.isLiked);
  const [likeCountLocally, setLikeCountLocally] = useState(post.likeCount);

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Optimistic update
    setIsLikedLocally(!isLikedLocally);
    setLikeCountLocally(prev => isLikedLocally ? prev - 1 : prev + 1);
    
    likeMutation.mutate({ id: post.id }, {
      onSuccess: (data) => {
        setIsLikedLocally(data.liked);
        setLikeCountLocally(data.likeCount);
      },
      onError: () => {
        // Revert
        setIsLikedLocally(post.isLiked);
        setLikeCountLocally(post.likeCount);
      }
    });
  };

  return (
    <Link href={`/post/${post.id}`} className="block border-b border-border p-4 hover:bg-card/50 transition-colors" data-testid={`card-post-${post.id}`}>
      <div className="flex gap-3">
        <Link href={`/profile/${post.author.username}`} className="shrink-0" onClick={e => e.stopPropagation()}>
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-border">
            {post.author.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.author.username} className="w-full h-full object-cover" />
            ) : (
              <span className="text-sm font-bold text-muted-foreground">{post.author.username[0].toUpperCase()}</span>
            )}
          </div>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline justify-between mb-1">
            <Link href={`/profile/${post.author.username}`} className="font-semibold text-foreground hover:underline truncate" onClick={e => e.stopPropagation()}>
              {post.author.displayName || post.author.username}
            </Link>
            <span className="text-xs text-muted-foreground shrink-0 ml-2">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </span>
          </div>
          <p className="text-foreground/90 whitespace-pre-wrap break-words text-sm leading-relaxed mb-3">
            {post.content}
          </p>
          {post.imageUrl && (
            <div className="mb-3 rounded-lg overflow-hidden border border-border">
              <img src={post.imageUrl} alt="Post content" className="w-full h-auto max-h-80 object-cover" />
            </div>
          )}
          <div className="flex items-center gap-6 text-muted-foreground">
            <button 
              onClick={handleLike} 
              className={`flex items-center gap-1.5 text-xs transition-colors group ${isLikedLocally ? 'text-accent drop-shadow-[0_0_5px_rgba(59,130,246,0.5)]' : 'hover:text-foreground'}`}
              data-testid={`button-like-${post.id}`}
            >
              <motion.div whileTap={{ scale: 0.8 }}>
                <Heart className={`w-4 h-4 ${isLikedLocally ? 'fill-current' : ''}`} />
              </motion.div>
              <span>{likeCountLocally > 0 ? likeCountLocally : ''}</span>
            </button>
            <div className="flex items-center gap-1.5 text-xs hover:text-foreground transition-colors">
              <MessageSquare className="w-4 h-4" />
              <span>{post.replyCount > 0 ? post.replyCount : ''}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}