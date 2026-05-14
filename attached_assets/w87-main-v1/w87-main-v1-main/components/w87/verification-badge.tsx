"use client"

import { motion } from "framer-motion"

interface VerificationBadgeProps {
  size?: number
  className?: string
}

export function VerificationBadge({ size = 16, className = "" }: VerificationBadgeProps) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block ${className}`}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
    >
      {/* Geometric checkmark - hexagonal shape with inner check */}
      <path
        d="M12 2L21.5 7.5V16.5L12 22L2.5 16.5V7.5L12 2Z"
        fill="white"
        stroke="white"
        strokeWidth="1.5"
      />
      <motion.path
        d="M8 12L11 15L16 9"
        stroke="black"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ delay: 0.2, duration: 0.3 }}
      />
    </motion.svg>
  )
}
