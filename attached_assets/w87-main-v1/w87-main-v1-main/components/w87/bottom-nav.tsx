"use client"

import { motion } from "framer-motion"
import { Home, Globe, Plus, MessageCircle, User } from "lucide-react"

type NavItem = "home" | "global" | "create" | "messages" | "profile"

interface BottomNavProps {
  active: NavItem
  onNavigate: (item: NavItem) => void
  className?: string
}

const navItems: { id: NavItem; icon: React.ElementType; label: string }[] = [
  { id: "home", icon: Home, label: "Home" },
  { id: "global", icon: Globe, label: "Global" },
  { id: "create", icon: Plus, label: "Create" },
  { id: "messages", icon: MessageCircle, label: "Messages" },
  { id: "profile", icon: User, label: "Profile" },
]

export function BottomNav({ active, onNavigate, className = "" }: BottomNavProps) {
  return (
    <nav 
      className={`fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-xl border-t border-border z-50 ${className}`}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = active === item.id
          const isCreate = item.id === "create"
          
          return (
            <motion.button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center p-2 rounded-xl transition-colors ${
                isCreate 
                  ? "bg-foreground text-background w-12 h-12 rounded-full" 
                  : isActive 
                    ? "text-foreground" 
                    : "text-muted-foreground hover:text-foreground/80"
              }`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              aria-label={item.label}
            >
              <Icon className={`${isCreate ? "w-5 h-5" : "w-6 h-6"}`} strokeWidth={isActive ? 2.5 : 2} />
              
              {isActive && !isCreate && (
                <motion.div
                  className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-foreground"
                  layoutId="navIndicator"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              
              {isActive && !isCreate && (
                <motion.div
                  className="absolute inset-0 rounded-xl"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    boxShadow: "0 0 20px rgba(255, 255, 255, 0.1)"
                  }}
                />
              )}
            </motion.button>
          )
        })}
      </div>
    </nav>
  )
}
