import { useState, useRef, useCallback } from "react";
import {
  useGetFeed,
  useCreatePost,
  getGetFeedQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  ImagePlus,
  Smile,
  X,
  Loader2,
  Send,
  RefreshCw,
} from "lucide-react";

// ─── Emoji picker ─────────────────────────────────────────────────────────────

const EMOJI_ROWS = [
  ["😀","😂","🥹","😍","🥰","😎","🤩","🙃","🤔","😮","😢","😭","😡","🥲","😤"],
  ["🤣","😱","🤯","🥺","😴","🤗","🫡","💀","😤","🫠","🤬","😝","😜","🤪","🙄"],
  ["🔥","❤️","💯","👍","👎","🙏","👏","🎉","✨","💪","🫶","⭐","💫","🌟","💥"],
  ["🎊","🏆","👑","💎","🚀","🌈","🦋","🌸","🍀","⚡","🎯","🎵","🎶","💡","🔮"],
];

function EmojiPicker({ onSelect, onClose }: { onSelect: (e: string) => void; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.15 }}
      className="absolute bottom-full left-0 mb-2 bg-card border border-border rounded-2xl shadow-2xl p-3 z-50 w-72"
    >
      <div className="flex justify-between items-center mb-2 px-1">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">Emoji</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {EMOJI_ROWS.map((row, i) => (
        <div key={i} className="flex gap-0.5">
          {row.map(emoji => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelect(emoji)}
              className="text-lg w-9 h-9 flex items-center justify-center rounded-lg hover:bg-secondary transition-colors"
            >
              {emoji}
            </button>
          ))}
        </div>
      ))}
    </motion.div>
  );
}

// ─── Composer bottom sheet ────────────────────────────────────────────────────

function Composer({
  open,
  onClose,
  avatarUrl,
  displayName,
}: {
  open: boolean;
  onClose: () => void;
  avatarUrl?: string | null;
  displayName: string;
}) {
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const createPost = useCreatePost();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const MAX = 280;
  const charsLeft = MAX - content.length;
  const canPost = content.trim().length > 0 && charsLeft >= 0;

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image must be under 5MB", variant: "destructive" });
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return null;
    setUploading(true);
    try {
      const ext = imageFile.name.split(".").pop() || "jpg";
      const path = `posts/${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("post-images")
        .upload(path, imageFile, { upsert: false });
      if (error) {
        if (error.message?.toLowerCase().includes("bucket")) {
          toast({ title: "Image bucket not set up", description: "Create a 'post-images' bucket in Supabase to enable image posts.", variant: "destructive" });
          return null;
        }
        throw error;
      }
      const { data } = supabase.storage.from("post-images").getPublicUrl(path);
      return data.publicUrl;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!canPost) return;
    let imageUrl: string | null = null;
    if (imageFile) {
      imageUrl = await uploadImage();
    }
    createPost.mutate(
      { data: { content: content.trim(), imageUrl } },
      {
        onSuccess: () => {
          setContent("");
          clearImage();
          setShowEmoji(false);
          queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
          onClose();
        },
        onError: () => toast({ title: "Failed to post", variant: "destructive" }),
      }
    );
  };

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) { setContent(c => c + emoji); return; }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const next = content.slice(0, start) + emoji + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.selectionStart = el.selectionEnd = start + emoji.length;
      el.focus();
    }, 0);
  };

  const isPosting = createPost.isPending || uploading;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 z-40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 380 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl border-t border-border shadow-2xl max-w-[480px] mx-auto"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            <div className="px-4 pt-2 pb-2">
              {/* Header */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-base">New Post</h2>
                <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {/* Author row */}
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary border border-border overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm font-bold text-muted-foreground">
                      {displayName[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold mb-1">{displayName}</p>
                  <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    placeholder="What's happening?"
                    maxLength={MAX + 20}
                    autoFocus
                    rows={4}
                    className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/50 text-sm leading-relaxed resize-none focus:outline-none"
                  />
                </div>
              </div>

              {/* Image preview */}
              <AnimatePresence>
                {imagePreview && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-2 ml-13 relative overflow-hidden"
                  >
                    <div className="ml-[52px] relative inline-block">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="max-h-52 rounded-xl border border-border object-cover"
                      />
                      <button
                        type="button"
                        onClick={clearImage}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 border border-white/20 flex items-center justify-center hover:bg-black/90 transition-colors"
                      >
                        <X className="w-3.5 h-3.5 text-white" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Divider */}
              <div className="h-px bg-border/50 my-3" />

              {/* Toolbar */}
              <div className="flex items-center justify-between relative">
                <div className="flex items-center gap-1 relative">
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="p-2 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                  >
                    <ImagePlus className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmoji(v => !v)}
                    className={`p-2 rounded-full transition-all ${showEmoji ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-primary/10"}`}
                  >
                    <Smile className="w-5 h-5" />
                  </button>
                  <AnimatePresence>
                    {showEmoji && (
                      <EmojiPicker onSelect={insertEmoji} onClose={() => setShowEmoji(false)} />
                    )}
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-3">
                  {/* Char counter */}
                  <span className={`text-xs font-mono tabular-nums ${charsLeft < 20 ? charsLeft < 0 ? "text-destructive" : "text-yellow-500" : "text-muted-foreground/60"}`}>
                    {charsLeft}
                  </span>
                  {/* Radial progress ring */}
                  <svg className="w-5 h-5 -rotate-90" viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="8" fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
                    <circle
                      cx="10" cy="10" r="8" fill="none"
                      stroke={charsLeft < 0 ? "hsl(var(--destructive))" : charsLeft < 20 ? "#eab308" : "hsl(var(--primary))"}
                      strokeWidth="2"
                      strokeDasharray={`${Math.max(0, Math.min(50.27, ((MAX - Math.max(0, charsLeft)) / MAX) * 50.27))} 50.27`}
                      strokeLinecap="round"
                    />
                  </svg>
                  {/* Post button */}
                  <button
                    onClick={handleSubmit}
                    disabled={!canPost || isPosting}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-all bg-primary text-primary-foreground disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_0_12px_rgba(0,255,128,0.3)] hover:shadow-[0_0_20px_rgba(0,255,128,0.4)]"
                  >
                    {isPosting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Post
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="h-safe-bottom pb-4" />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Feed skeleton ─────────────────────────────────────────────────────────────

function FeedSkeleton() {
  return (
    <div className="divide-y divide-border">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="p-4 flex gap-3 animate-pulse">
          <Skeleton className="w-10 h-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-2 pt-0.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
            <div className="flex gap-4 pt-1">
              <Skeleton className="h-3 w-8" />
              <Skeleton className="h-3 w-8" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Home page ─────────────────────────────────────────────────────────────────

export default function Home() {
  const { user } = useAuth();
  const [composerOpen, setComposerOpen] = useState(false);
  const { data: feedData, isLoading, refetch, isFetching } = useGetFeed(
    {},
    { query: { refetchInterval: 30_000 } }
  );

  const displayName =
    user?.user_metadata?.displayName ||
    user?.user_metadata?.username ||
    user?.email?.split("@")[0] ||
    "You";

  const avatarUrl = user?.user_metadata?.avatarUrl || null;
  const userId = user?.id;

  const posts = feedData?.posts || [];

  return (
    <div className="flex-1 flex flex-col relative">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between px-4 h-14">
          <h1 className="text-xl font-black tracking-tight text-primary drop-shadow-[0_0_8px_rgba(0,255,128,0.4)]">W87</h1>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Inline compose prompt */}
        <button
          onClick={() => setComposerOpen(true)}
          className="w-full flex items-center gap-3 px-4 py-3 border-t border-border/50 hover:bg-secondary/20 transition-colors text-left"
        >
          <div className="w-8 h-8 rounded-full bg-secondary border border-border overflow-hidden shrink-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-muted-foreground">
                {displayName[0]?.toUpperCase()}
              </div>
            )}
          </div>
          <span className="text-sm text-muted-foreground/60 flex-1">What's happening?</span>
          <span className="text-xs font-semibold text-primary border border-primary/30 rounded-full px-3 py-1">Post</span>
        </button>
      </header>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto pb-20">
        {isLoading ? (
          <FeedSkeleton />
        ) : posts.length > 0 ? (
          <div className="divide-y divide-border/50">
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.2) }}
              >
                <PostCard post={post} currentUserId={userId} />
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
            <div className="w-14 h-14 rounded-full bg-secondary/50 flex items-center justify-center">
              <Send className="w-5 h-5 opacity-30" />
            </div>
            <p className="text-sm">No posts yet. Be the first.</p>
            <button
              onClick={() => setComposerOpen(true)}
              className="mt-1 px-4 py-2 rounded-full text-sm font-semibold bg-primary text-primary-foreground shadow-[0_0_12px_rgba(0,255,128,0.3)] hover:shadow-[0_0_20px_rgba(0,255,128,0.4)] transition-all"
            >
              Create a post
            </button>
          </div>
        )}
      </div>

      {/* Floating compose button */}
      <motion.button
        onClick={() => setComposerOpen(true)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-20 right-4 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-[0_0_24px_rgba(0,255,128,0.5)] flex items-center justify-center z-30 hover:shadow-[0_0_32px_rgba(0,255,128,0.6)] transition-shadow"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
      </motion.button>

      {/* Composer */}
      <Composer
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        avatarUrl={avatarUrl}
        displayName={displayName}
      />
    </div>
  );
}
