"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Play, Pause } from "lucide-react"

interface ChatMessageProps {
  type: "text" | "voice" | "video-note"
  content?: string
  duration?: string
  timestamp: string
  isOwn?: boolean
  className?: string
}

export function ChatMessage({
  type,
  content,
  duration = "0:15",
  timestamp,
  isOwn = false,
  className = ""
}: ChatMessageProps) {
  return (
    <motion.div
      className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-3 ${className}`}
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      {type === "text" && (
        <TextMessage content={content || ""} timestamp={timestamp} isOwn={isOwn} />
      )}
      {type === "voice" && (
        <VoiceMessage duration={duration} timestamp={timestamp} isOwn={isOwn} />
      )}
      {type === "video-note" && (
        <VideoNote timestamp={timestamp} isOwn={isOwn} />
      )}
    </motion.div>
  )
}

function TextMessage({ 
  content, 
  timestamp, 
  isOwn 
}: { 
  content: string
  timestamp: string
  isOwn: boolean 
}) {
  return (
    <div 
      className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${
        isOwn 
          ? "bg-foreground text-background rounded-br-sm" 
          : "bg-surface border border-border rounded-bl-sm"
      }`}
    >
      <p className="text-sm leading-relaxed">{content}</p>
      <span className={`text-[10px] mt-1 block ${isOwn ? "text-background/60" : "text-muted-foreground"}`}>
        {timestamp}
      </span>
    </div>
  )
}

function VoiceMessage({ 
  duration, 
  timestamp, 
  isOwn 
}: { 
  duration: string
  timestamp: string
  isOwn: boolean 
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [bars, setBars] = useState<number[]>([])
  
  useEffect(() => {
    setBars(Array.from({ length: 24 }, () => Math.random() * 0.6 + 0.4))
  }, [])
  
  useEffect(() => {
    if (!isPlaying) return
    const interval = setInterval(() => {
      setBars(prev => prev.map(() => Math.random() * 0.6 + 0.4))
    }, 120)
    return () => clearInterval(interval)
  }, [isPlaying])
  
  return (
    <div 
      className={`flex items-center gap-3 px-3 py-2 rounded-2xl min-w-[180px] ${
        isOwn 
          ? "bg-foreground text-background rounded-br-sm" 
          : "bg-surface border border-border rounded-bl-sm"
      }`}
    >
      <motion.button
        onClick={() => setIsPlaying(!isPlaying)}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
          isOwn ? "bg-background text-foreground" : "bg-foreground text-background"
        }`}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5" fill="currentColor" />
        ) : (
          <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" />
        )}
      </motion.button>
      
      <div className="flex-1">
        <div className="flex items-end gap-0.5 h-6">
          {bars.map((height, i) => (
            <motion.div
              key={i}
              className={`w-1 rounded-full ${isOwn ? "bg-background/60" : "bg-foreground/60"}`}
              animate={{ 
                height: isPlaying ? `${height * 100}%` : `${height * 50}%`,
              }}
              transition={{ duration: 0.1 }}
            />
          ))}
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className={`text-[10px] ${isOwn ? "text-background/60" : "text-muted-foreground"}`}>
            {duration}
          </span>
          <span className={`text-[10px] ${isOwn ? "text-background/60" : "text-muted-foreground"}`}>
            {timestamp}
          </span>
        </div>
      </div>
    </div>
  )
}

function VideoNote({ 
  timestamp, 
  isOwn 
}: { 
  timestamp: string
  isOwn: boolean 
}) {
  const [isPlaying, setIsPlaying] = useState(false)
  
  return (
    <div className="flex flex-col items-center">
      <motion.button
        onClick={() => setIsPlaying(!isPlaying)}
        className="relative w-40 h-40 rounded-full overflow-hidden ring-2 ring-foreground/30"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        {/* Simulated video note with gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-muted to-muted-foreground/30" />
        
        {/* Play overlay */}
        {!isPlaying && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center bg-background/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="w-12 h-12 rounded-full bg-foreground/80 flex items-center justify-center">
              <Play className="w-5 h-5 text-background ml-0.5" fill="currentColor" />
            </div>
          </motion.div>
        )}
        
        {/* Recording indicator */}
        {isPlaying && (
          <motion.div
            className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1"
            animate={{ opacity: [1, 0.5, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
          >
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-xs font-medium text-foreground">Playing</span>
          </motion.div>
        )}
      </motion.button>
      
      <span className={`text-[10px] mt-2 ${isOwn ? "text-muted-foreground" : "text-muted-foreground"}`}>
        {timestamp}
      </span>
    </div>
  )
}
