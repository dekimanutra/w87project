"use client"

import { motion } from "framer-motion"
import { Settings, MoreHorizontal } from "lucide-react"
import { UserAvatar } from "./user-avatar"
import { VerificationBadge } from "./verification-badge"
import { LevelProgress } from "./level-progress"
import { MusicPlayer } from "./music-player"
import { GamificationBadge } from "./gamification-badge"

interface ProfileWallProps {
  user: {
    name: string
    username: string
    avatar?: string
    banner?: string
    bio: string
    verified?: boolean
    level: number
    levelProgress: number
    followers: number
    following: number
    posts: number
    badges: Array<"top-contributor" | "viral" | "rising-star" | "early-adopter">
    music?: {
      trackName: string
      artist: string
      duration: string
    }
  }
  className?: string
}

export function ProfileWall({ user, className = "" }: ProfileWallProps) {
  return (
    <motion.div
      className={`${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Banner */}
      <div className="relative h-44 bg-gradient-to-br from-muted to-muted-foreground/20 overflow-hidden">
        {user.banner ? (
          <img 
            src={user.banner} 
            alt="Profile banner" 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-secondary via-muted to-secondary" />
        )}
        
        {/* Banner overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
        
        {/* Action buttons */}
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <motion.button
            className="p-2 rounded-full bg-background/20 backdrop-blur-md text-foreground"
            whileHover={{ scale: 1.1, backgroundColor: "rgba(0,0,0,0.4)" }}
            whileTap={{ scale: 0.9 }}
          >
            <Settings className="w-5 h-5" />
          </motion.button>
          <motion.button
            className="p-2 rounded-full bg-background/20 backdrop-blur-md text-foreground"
            whileHover={{ scale: 1.1, backgroundColor: "rgba(0,0,0,0.4)" }}
            whileTap={{ scale: 0.9 }}
          >
            <MoreHorizontal className="w-5 h-5" />
          </motion.button>
        </div>
      </div>
      
      {/* Profile info */}
      <div className="px-4 -mt-12 relative">
        {/* Avatar */}
        <UserAvatar
          src={user.avatar}
          alt={user.name}
          size="xl"
          hasStroke
          className="mb-3"
        />
        
        {/* Level progress */}
        <LevelProgress
          level={user.level}
          progress={user.levelProgress}
          className="mb-4"
        />
        
        {/* Name and verification */}
        <div className="flex items-center gap-2 mb-1">
          <h1 className="text-xl font-bold">{user.name}</h1>
          {user.verified && <VerificationBadge size={18} />}
        </div>
        
        <p className="text-muted-foreground text-sm mb-3">@{user.username}</p>
        
        {/* Bio */}
        <p className="text-sm leading-relaxed mb-4">{user.bio}</p>
        
        {/* Stats */}
        <div className="flex items-center gap-6 mb-4">
          <Stat value={user.posts} label="Posts" />
          <Stat value={user.followers} label="Followers" />
          <Stat value={user.following} label="Following" />
        </div>
        
        {/* Badges */}
        {user.badges.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {user.badges.map((badge) => (
              <GamificationBadge key={badge} type={badge} />
            ))}
          </div>
        )}
        
        {/* Profile Music */}
        {user.music && (
          <MusicPlayer
            trackName={user.music.trackName}
            artist={user.music.artist}
            duration={user.music.duration}
            className="mb-4"
          />
        )}
        
        {/* Follow button */}
        <motion.button
          className="w-full py-2.5 rounded-full bg-foreground text-background font-semibold text-sm"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          Follow
        </motion.button>
      </div>
    </motion.div>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  const formatted = value >= 1000 
    ? `${(value / 1000).toFixed(1)}K` 
    : value.toString()
  
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-semibold">{formatted}</span>
      <span className="text-muted-foreground text-sm">{label}</span>
    </div>
  )
}
