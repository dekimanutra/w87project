"use client"

import { motion } from "framer-motion"
import { W87Logo } from "@/components/w87-logo"
import { AuthCard } from "@/components/auth-card"
import { StatusIndicator } from "@/components/status-indicator"

export default function Home() {
  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-12">
        {/* Logo */}
        <W87Logo />

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="text-white/40 text-sm tracking-[0.2em] uppercase font-light"
        >
          by ALEX MONTANA
        </motion.p>

        {/* Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
        >
          <AuthCard />
        </motion.div>

        {/* Status Indicator */}
        <StatusIndicator />
      </div>
    </main>
  )
}
