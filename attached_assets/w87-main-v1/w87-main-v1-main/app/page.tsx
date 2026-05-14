"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { BottomNav } from "@/components/w87/bottom-nav"
import { FeedPost } from "@/components/w87/feed-post"
import { ThreadBranch } from "@/components/w87/thread-branch"
import { ProfileWall } from "@/components/w87/profile-wall"
import { MessagesView } from "@/components/w87/messages-view"
import { CreatePost } from "@/components/w87/create-post"

type NavItem = "home" | "global" | "create" | "messages" | "profile"

// Mock data
const mockPosts = [
  {
    id: "1",
    author: {
      name: "Sarah Chen",
      username: "sarahc",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah",
      verified: true,
    },
    content: "Just shipped the new feature we've been working on for months! The team absolutely crushed it. 🚀\n\nCan't wait to see what you all think.",
    timestamp: "2h",
    likes: 847,
    reposts: 124,
    replies: 56,
  },
  {
    id: "2",
    author: {
      name: "Alex Rivera",
      username: "alexr",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=alex",
      verified: false,
    },
    content: "The future of social media is decentralized. We're building something different here at W87.",
    timestamp: "4h",
    likes: 1243,
    reposts: 298,
    replies: 89,
  },
]

const mockThread = {
  parentPost: {
    id: "t1",
    author: {
      name: "Jordan Mills",
      username: "jmills",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=jordan",
      verified: true,
    },
    content: "Hot take: AI will enhance creativity, not replace it. The tools we're building empower artists to do more, not less.",
    timestamp: "6h",
    likes: 2341,
    reposts: 567,
    replies: 234,
  },
  replies: [
    {
      id: "t2",
      author: {
        name: "Maya Patel",
        username: "mayap",
        avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=maya",
        verified: false,
      },
      content: "Completely agree. It's like saying cameras replaced painters. They didn't – they just created a new art form.",
      timestamp: "5h",
      likes: 421,
      reposts: 45,
      replies: 12,
    },
    {
      id: "t3",
      author: {
        name: "Chris Wong",
        username: "cwong",
        avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=chris",
        verified: true,
      },
      content: "The key is keeping humans in the loop. AI as a collaborator, not a replacement.",
      timestamp: "4h",
      likes: 189,
      reposts: 23,
      replies: 8,
    },
  ],
}

const mockProfile = {
  name: "You",
  username: "me",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=me",
  bio: "Building the future, one commit at a time. W87 early adopter. Currently working on something new.",
  verified: true,
  level: 14,
  levelProgress: 87,
  followers: 12400,
  following: 891,
  posts: 342,
  badges: ["top-contributor", "early-adopter"] as const,
  music: {
    trackName: "Midnight City",
    artist: "M83",
    duration: "4:03",
  },
}

const mockChat = {
  user: {
    name: "Sarah Chen",
    username: "sarahc",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah",
    verified: true,
    isOnline: true,
  },
  messages: [
    {
      id: "m1",
      type: "text" as const,
      content: "Hey! Did you see the new feature drop?",
      timestamp: "10:30 AM",
      isOwn: false,
    },
    {
      id: "m2",
      type: "text" as const,
      content: "Yes! It looks amazing. Great work!",
      timestamp: "10:32 AM",
      isOwn: true,
    },
    {
      id: "m3",
      type: "voice" as const,
      duration: "0:15",
      timestamp: "10:33 AM",
      isOwn: false,
    },
    {
      id: "m4",
      type: "video-note" as const,
      timestamp: "10:35 AM",
      isOwn: true,
    },
    {
      id: "m5",
      type: "text" as const,
      content: "Can't wait to show the rest of the team!",
      timestamp: "10:36 AM",
      isOwn: false,
    },
  ],
}

const globalPosts = [
  {
    id: "g1",
    author: {
      name: "Tech Weekly",
      username: "techweekly",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=tech",
      verified: true,
    },
    content: "Breaking: W87 reaches 10 million active users worldwide. The platform's unique approach to social networking is resonating with Gen Z.",
    timestamp: "1h",
    likes: 5621,
    reposts: 1243,
    replies: 432,
  },
  {
    id: "g2",
    author: {
      name: "Digital Trends",
      username: "digitaltrends",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=digital",
      verified: true,
    },
    content: "The gamification elements in W87 are setting new standards for user engagement. Levels, badges, and profile music – it's like MySpace met the future.",
    timestamp: "3h",
    likes: 3211,
    reposts: 567,
    replies: 189,
  },
]

export default function W87App() {
  const [activeNav, setActiveNav] = useState<NavItem>("home")
  const [showCreatePost, setShowCreatePost] = useState(false)
  
  const handleNavigate = (item: NavItem) => {
    if (item === "create") {
      setShowCreatePost(true)
    } else {
      setActiveNav(item)
    }
  }
  
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="flex items-center justify-center h-14 px-4">
          <motion.h1 
            className="text-xl font-bold tracking-tight"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            W87
          </motion.h1>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="pb-20">
        <AnimatePresence mode="wait">
          {activeNav === "home" && (
            <motion.div
              key="home"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              {mockPosts.map((post) => (
                <FeedPost key={post.id} {...post} />
              ))}
              
              {/* Thread example */}
              <div className="border-t-4 border-border" />
              <ThreadBranch 
                parentPost={mockThread.parentPost}
                replies={mockThread.replies}
              />
            </motion.div>
          )}
          
          {activeNav === "global" && (
            <motion.div
              key="global"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="px-4 py-3 border-b border-border">
                <h2 className="font-semibold">Global Feed</h2>
                <p className="text-xs text-muted-foreground">Trending worldwide</p>
              </div>
              {globalPosts.map((post) => (
                <FeedPost key={post.id} {...post} />
              ))}
            </motion.div>
          )}
          
          {activeNav === "messages" && (
            <motion.div
              key="messages"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="h-[calc(100vh-3.5rem-5rem)]"
            >
              <MessagesView 
                chat={mockChat}
                onBack={() => setActiveNav("home")}
              />
            </motion.div>
          )}
          
          {activeNav === "profile" && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              <ProfileWall user={mockProfile} />
              
              {/* User's posts */}
              <div className="mt-6 border-t border-border">
                <div className="px-4 py-3 border-b border-border">
                  <h2 className="font-semibold">Posts</h2>
                </div>
                {mockPosts.map((post) => (
                  <FeedPost 
                    key={post.id} 
                    {...post}
                    author={{
                      ...mockProfile,
                      username: mockProfile.username,
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      {/* Bottom Navigation */}
      <BottomNav 
        active={activeNav} 
        onNavigate={handleNavigate}
      />
      
      {/* Create Post Modal */}
      <CreatePost
        isOpen={showCreatePost}
        onClose={() => setShowCreatePost(false)}
        user={mockProfile}
      />
    </div>
  )
}
