"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Mail, Lock, User } from "lucide-react"

type Tab = "connect" | "initialize"

export function AuthCard() {
  const [activeTab, setActiveTab] = useState<Tab>("connect")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [username, setUsername] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Handle authentication logic here
    console.log("[v0] Form submitted:", { activeTab, email, password, username })
  }

  return (
    <div className="w-full max-w-md">
      {/* Glassmorphism Card */}
      <div className="relative rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8">
        {/* Tabs */}
        <div className="flex mb-8 border-b border-white/10">
          <button
            onClick={() => setActiveTab("connect")}
            className={`flex-1 pb-4 text-sm font-medium tracking-wider uppercase transition-all duration-300 ${
              activeTab === "connect"
                ? "text-white border-b-2 border-white -mb-[1px]"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            Connect
          </button>
          <button
            onClick={() => setActiveTab("initialize")}
            className={`flex-1 pb-4 text-sm font-medium tracking-wider uppercase transition-all duration-300 ${
              activeTab === "initialize"
                ? "text-white border-b-2 border-white -mb-[1px]"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            Registration
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === "initialize" && (
              <motion.div
                key="username"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="relative">
                  <User className="absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
                  <input
                    type="text"
                    placeholder="@username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-transparent border-b border-white/20 py-3 pl-8 pr-4 text-white placeholder:text-white/30 focus:border-white focus:outline-none transition-colors duration-300"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <Mail className="absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-transparent border-b border-white/20 py-3 pl-8 pr-4 text-white placeholder:text-white/30 focus:border-white focus:outline-none transition-colors duration-300"
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent border-b border-white/20 py-3 pl-8 pr-4 text-white placeholder:text-white/30 focus:border-white focus:outline-none transition-colors duration-300"
            />
          </div>

          {/* Submit Button */}
          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full mt-8 py-3 px-6 bg-white text-black font-semibold rounded-full hover:bg-white/90 transition-colors duration-300"
          >
            {activeTab === "connect" ? "Connect" : "Register"}
          </motion.button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-4 mt-8">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-white/30 text-xs uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Google Auth Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="w-full mt-6 py-3 px-6 bg-transparent border border-white/20 text-white font-medium rounded-full hover:bg-white/5 hover:border-white/40 transition-all duration-300 flex items-center justify-center gap-3"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </motion.button>

        {/* Forgot Password Link (only for Connect) */}
        {activeTab === "connect" && (
          <p className="mt-6 text-center text-sm text-white/40">
            <button className="hover:text-white/60 transition-colors duration-300">
              Forgot credentials?
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
