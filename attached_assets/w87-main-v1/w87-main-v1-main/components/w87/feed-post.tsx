"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Heart, MessageCircle, Repeat2, Share, MoreHorizontal } from "lucide-react"
import { UserAvatar } from "./user-avatar"
import { VerificationBadge } from "./verification-badge"

interface FeedPostProps {
  id: string
  author: {
    name: string
    username: string
    avatar?: string
    verified?: boolean
  }
  content: string
  timestamp: string
  likes: number
  reposts: number
  replies: number
  hasReplies?: boolean
  isReply?: boolean
  className?: string
}

export function FeedPost({
  author,
  content,
  timestamp,
  likes: initialLikes,
  reposts: initialReposts,
  replies,
  hasReplies = false,
  isReply = false,
  className = ""
}: FeedPostProps) {
  const [liked, setLiked] = useState(false)
  const [reposted, setReposted] = useState(false)
  const [likes, setLikes] = useState(initialLikes)
  const [reposts, setReposts] = useState(initialReposts)
  
  const handleLike = () => {
    setLiked(!liked)
    setLikes(prev => liked ? prev - 1 : prev + 1)
  }
  
  const handleRepost = () => {
    setReposted(!reposted)
    setReposts(prev => reposted ? prev - 1 : prev + 1)
  }
  
  return (
    <motion.article
      className={`relative flex gap-3 px-4 py-3 border-b border-border ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Thread line for replies */}
      {isReply && (
        <div className="absolute left-[34px] -top-3 w-0.5 h-3 bg-border" />
      )}
      
      <div className="flex flex-col items-center">
        <UserAvatar 
          src={author.avatar} 
          alt={author.name} 
          size="md"
          hasStroke={false}
        />
        {/* Thread line for nested conversations */}
        {hasReplies && (
          <div className="flex-1 w-0.5 bg-border mt-2 min-h-[20px]" />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-semibold text-sm truncate">{author.name}</span>
            {author.verified && <VerificationBadge size={14} />}
            <span className="text-muted-foreground text-sm">@{author.username}</span>
            <span className="text-muted-foreground text-sm">·</span>
            <span className="text-muted-foreground text-sm">{timestamp}</span>
          </div>
          
          <motion.button
            className="p-1.5 rounded-full hover:bg-secondary/50 text-muted-foreground"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <MoreHorizontal className="w-4 h-4" />
          </motion.button>
        </div>
        
        <p className="text-foreground text-sm leading-relaxed mb-3 whitespace-pre-wrap">
          {content}
        </p>
        
        {/* Action buttons */}
        <div className="flex items-center gap-1 -ml-2">
          <ActionButton
            icon={MessageCircle}
            count={replies}
            onClick={() => {}}
            label="Reply"
          />
          <ActionButton
            icon={Repeat2}
            count={reposts}
            active={reposted}
            activeColor="text-green-400"
            onClick={handleRepost}
            label="Repost"
          />
          <ActionButton
            icon={Heart}
            count={likes}
            active={liked}
            activeColor="text-red-400"
            fill={liked}
            onClick={handleLike}
            label="Like"
          />
          <ActionButton
            icon={Share}
            onClick={() => {}}
            label="Share"
          />
        </div>
      </div>
    </motion.article>
  )
}

interface ActionButtonProps {
  icon: React.ElementType
  count?: number
  active?: boolean
  activeColor?: string
  fill?: boolean
  onClick: () => void
  label: string
}

function ActionButton({ 
  icon: Icon, 
  count, 
  active, 
  activeColor,
  fill,
  onClick,
  label
}: ActionButtonProps) {
  return (
    <motion.button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors hover:bg-secondary/50 ${
        active ? activeColor : "text-muted-foreground"
      }`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.9 }}
      aria-label={label}
    >
      <Icon 
        className="w-4 h-4" 
        fill={fill ? "currentColor" : "none"}
      />
      {count !== undefined && count > 0 && (
        <span className="text-xs">{formatCount(count)}</span>
      )}
    </motion.button>
  )
}

function formatCount(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}
