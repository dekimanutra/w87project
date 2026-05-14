"use client"

import { motion } from "framer-motion"
import Image from "next/image"

interface UserAvatarProps {
  src?: string
  alt: string
  size?: "sm" | "md" | "lg" | "xl"
  hasStroke?: boolean
  className?: string
}

const sizeMap = {
  sm: 32,
  md: 40,
  lg: 56,
  xl: 96,
}

export function UserAvatar({ 
  src, 
  alt, 
  size = "md", 
  hasStroke = true,
  className = "" 
}: UserAvatarProps) {
  const pixelSize = sizeMap[size]
  
  return (
    <motion.div
      className={`relative rounded-full ${hasStroke ? "ring-2 ring-white" : ""} ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={pixelSize}
          height={pixelSize}
          className="rounded-full object-cover"
        />
      ) : (
        <div 
          className="w-full h-full rounded-full bg-gradient-to-br from-muted to-muted-foreground/20 flex items-center justify-center text-foreground font-semibold"
          style={{ fontSize: pixelSize * 0.4 }}
        >
          {alt.charAt(0).toUpperCase()}
        </div>
      )}
    </motion.div>
  )
}
