"use client"

import { motion } from "framer-motion"
import { Trophy, Flame, Star, Zap } from "lucide-react"

type BadgeType = "top-contributor" | "viral" | "rising-star" | "early-adopter"

interface GamificationBadgeProps {
  type: BadgeType
  className?: string
}

const badgeConfig = {
  "top-contributor": {
    icon: Trophy,
    label: "Top Contributor",
    gradient: "from-amber-500/20 to-orange-500/20",
    border: "border-amber-500/30",
    iconColor: "text-amber-400"
  },
  "viral": {
    icon: Flame,
    label: "Viral Post",
    gradient: "from-red-500/20 to-pink-500/20",
    border: "border-red-500/30",
    iconColor: "text-red-400"
  },
  "rising-star": {
    icon: Star,
    label: "Rising Star",
    gradient: "from-cyan-500/20 to-blue-500/20",
    border: "border-cyan-500/30",
    iconColor: "text-cyan-400"
  },
  "early-adopter": {
    icon: Zap,
    label: "Early Adopter",
    gradient: "from-green-500/20 to-emerald-500/20",
    border: "border-green-500/30",
    iconColor: "text-green-400"
  }
}

export function GamificationBadge({ type, className = "" }: GamificationBadgeProps) {
  const config = badgeConfig[type]
  const Icon = config.icon
  
  return (
    <motion.div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r ${config.gradient} border ${config.border} ${className}`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.05 }}
    >
      <Icon className={`w-3 h-3 ${config.iconColor}`} />
      <span className="text-xs font-medium text-foreground/90">{config.label}</span>
    </motion.div>
  )
}
