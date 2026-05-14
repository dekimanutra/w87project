"use client"

import { motion } from "framer-motion"
import { FeedPost } from "./feed-post"

interface ThreadReply {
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
}

interface ThreadBranchProps {
  parentPost: ThreadReply
  replies: ThreadReply[]
  className?: string
}

export function ThreadBranch({ parentPost, replies, className = "" }: ThreadBranchProps) {
  return (
    <motion.div
      className={`${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <FeedPost
        {...parentPost}
        hasReplies={replies.length > 0}
      />
      
      {replies.map((reply, index) => (
        <FeedPost
          key={reply.id}
          {...reply}
          isReply
          hasReplies={index < replies.length - 1}
        />
      ))}
    </motion.div>
  )
}
