"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Image, Film, Mic, MapPin, AtSign } from "lucide-react"
import { UserAvatar } from "./user-avatar"

interface CreatePostProps {
  isOpen: boolean
  onClose: () => void
  user: {
    name: string
    avatar?: string
  }
  className?: string
}

export function CreatePost({ isOpen, onClose, user, className = "" }: CreatePostProps) {
  const [content, setContent] = useState("")
  
  const handleSubmit = () => {
    if (!content.trim()) return
    // Handle post creation
    setContent("")
    onClose()
  }
  
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          
          {/* Modal */}
          <motion.div
            className={`fixed inset-x-0 bottom-0 bg-background border-t border-border rounded-t-3xl z-50 ${className}`}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            style={{ maxHeight: "85vh" }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1 rounded-full bg-border" />
            </div>
            
            {/* Header */}
            <div className="flex items-center justify-between px-4 pb-3 border-b border-border">
              <motion.button
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-secondary"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <X className="w-5 h-5" />
              </motion.button>
              
              <span className="font-semibold">New Post</span>
              
              <motion.button
                onClick={handleSubmit}
                disabled={!content.trim()}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-opacity ${
                  content.trim()
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground"
                }`}
                whileHover={content.trim() ? { scale: 1.05 } : {}}
                whileTap={content.trim() ? { scale: 0.95 } : {}}
              >
                Post
              </motion.button>
            </div>
            
            {/* Content */}
            <div className="px-4 py-4">
              <div className="flex gap-3">
                <UserAvatar
                  src={user.avatar}
                  alt={user.name}
                  size="md"
                  hasStroke={false}
                />
                
                <div className="flex-1">
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="What's happening?"
                    className="w-full bg-transparent resize-none text-foreground placeholder:text-muted-foreground focus:outline-none text-base leading-relaxed min-h-[120px]"
                    autoFocus
                  />
                </div>
              </div>
            </div>
            
            {/* Actions */}
            <div className="flex items-center gap-1 px-4 pb-6 border-t border-border pt-3">
              <ActionIcon icon={Image} label="Add image" />
              <ActionIcon icon={Film} label="Add video" />
              <ActionIcon icon={Mic} label="Record audio" />
              <ActionIcon icon={MapPin} label="Add location" />
              <ActionIcon icon={AtSign} label="Mention someone" />
              
              <div className="flex-1" />
              
              <span className={`text-xs ${content.length > 280 ? "text-destructive" : "text-muted-foreground"}`}>
                {content.length}/280
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function ActionIcon({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <motion.button
      className="p-2.5 rounded-full hover:bg-secondary text-muted-foreground"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      aria-label={label}
    >
      <Icon className="w-5 h-5" />
    </motion.button>
  )
}
