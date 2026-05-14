"use client"

import { motion } from "framer-motion"

interface LevelProgressProps {
  level: number
  progress: number
  className?: string
}

export function LevelProgress({ level, progress, className = "" }: LevelProgressProps) {
  return (
    <div className={`w-full ${className}`}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-foreground/80">
          Level {level}
        </span>
        <span className="text-xs text-muted-foreground">
          {progress}% to Next Rank
        </span>
      </div>
      <div className="h-1 w-full bg-border rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-foreground rounded-full neon-pulse"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{
            boxShadow: "0 0 8px rgba(255, 255, 255, 0.5), 0 0 16px rgba(255, 255, 255, 0.2)"
          }}
        />
      </div>
    </div>
  )
}
