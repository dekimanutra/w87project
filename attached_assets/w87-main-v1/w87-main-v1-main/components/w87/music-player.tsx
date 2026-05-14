"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Play, Pause } from "lucide-react"

interface MusicPlayerProps {
  trackName: string
  artist: string
  duration?: string
  className?: string
}

export function MusicPlayer({ 
  trackName, 
  artist, 
  duration = "3:24",
  className = "" 
}: MusicPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [bars, setBars] = useState<number[]>([])
  
  useEffect(() => {
    // Generate random waveform bars
    setBars(Array.from({ length: 40 }, () => Math.random() * 0.7 + 0.3))
  }, [])
  
  useEffect(() => {
    if (!isPlaying) return
    
    const interval = setInterval(() => {
      setBars(prev => prev.map(() => Math.random() * 0.7 + 0.3))
    }, 150)
    
    return () => clearInterval(interval)
  }, [isPlaying])
  
  return (
    <div className={`bg-surface border border-border rounded-xl p-3 ${className}`}>
      <div className="flex items-center gap-3">
        <motion.button
          onClick={() => setIsPlaying(!isPlaying)}
          className="w-10 h-10 rounded-full bg-foreground text-background flex items-center justify-center shrink-0"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" fill="currentColor" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
          )}
        </motion.button>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm font-medium truncate">{trackName}</p>
            <span className="text-xs text-muted-foreground shrink-0">{duration}</span>
          </div>
          <p className="text-xs text-muted-foreground truncate">{artist}</p>
        </div>
      </div>
      
      {/* Waveform visualization */}
      <div className="flex items-center gap-0.5 h-8 mt-3">
        {bars.map((height, i) => (
          <motion.div
            key={i}
            className="flex-1 bg-foreground/60 rounded-full"
            initial={{ scaleY: height }}
            animate={{ 
              scaleY: isPlaying ? height : height * 0.5,
              opacity: isPlaying ? 1 : 0.5
            }}
            transition={{ duration: 0.15 }}
            style={{ 
              height: "100%",
              originY: "bottom"
            }}
          />
        ))}
      </div>
    </div>
  )
}
