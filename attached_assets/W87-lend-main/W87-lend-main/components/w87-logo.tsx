"use client"

import { motion } from "framer-motion"

export function W87Logo() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="logo-glow"
    >
      <h1 className="text-7xl md:text-8xl font-bold tracking-tighter text-white select-none">
        W87
      </h1>
    </motion.div>
  )
}
