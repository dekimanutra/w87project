"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { ArrowLeft, Phone, Video, MoreVertical, Send, Mic, Smile, Camera } from "lucide-react"
import { UserAvatar } from "./user-avatar"
import { VerificationBadge } from "./verification-badge"
import { ChatMessage } from "./chat-message"

interface Message {
  id: string
  type: "text" | "voice" | "video-note"
  content?: string
  duration?: string
  timestamp: string
  isOwn: boolean
}

interface MessagesViewProps {
  chat: {
    user: {
      name: string
      username: string
      avatar?: string
      verified?: boolean
      isOnline?: boolean
    }
    messages: Message[]
  }
  onBack?: () => void
  className?: string
}

export function MessagesView({ chat, onBack, className = "" }: MessagesViewProps) {
  const [message, setMessage] = useState("")
  
  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background/80 backdrop-blur-xl">
        <motion.button
          onClick={onBack}
          className="p-1.5 -ml-1.5 rounded-full hover:bg-secondary"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>
        
        <div className="relative">
          <UserAvatar
            src={chat.user.avatar}
            alt={chat.user.name}
            size="md"
            hasStroke={false}
          />
          {chat.user.isOnline && (
            <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 ring-2 ring-background" />
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm truncate">{chat.user.name}</span>
            {chat.user.verified && <VerificationBadge size={14} />}
          </div>
          <span className="text-xs text-muted-foreground">
            {chat.user.isOnline ? "online" : "last seen recently"}
          </span>
        </div>
        
        <div className="flex items-center gap-1">
          <motion.button
            className="p-2 rounded-full hover:bg-secondary text-muted-foreground"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Phone className="w-5 h-5" />
          </motion.button>
          <motion.button
            className="p-2 rounded-full hover:bg-secondary text-muted-foreground"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Video className="w-5 h-5" />
          </motion.button>
          <motion.button
            className="p-2 rounded-full hover:bg-secondary text-muted-foreground"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <MoreVertical className="w-5 h-5" />
          </motion.button>
        </div>
      </div>
      
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {chat.messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            type={msg.type}
            content={msg.content}
            duration={msg.duration}
            timestamp={msg.timestamp}
            isOwn={msg.isOwn}
          />
        ))}
      </div>
      
      {/* Input */}
      <div className="px-4 py-3 border-t border-border bg-background">
        <div className="flex items-center gap-2">
          <motion.button
            className="p-2 rounded-full hover:bg-secondary text-muted-foreground shrink-0"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Camera className="w-5 h-5" />
          </motion.button>
          
          <div className="flex-1 relative">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Message"
              className="w-full bg-surface border border-border rounded-full px-4 py-2.5 pr-10 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground/30"
            />
            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <Smile className="w-5 h-5" />
            </button>
          </div>
          
          <motion.button
            className={`p-2.5 rounded-full shrink-0 ${
              message.trim() 
                ? "bg-foreground text-background" 
                : "bg-secondary text-muted-foreground"
            }`}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            {message.trim() ? (
              <Send className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
