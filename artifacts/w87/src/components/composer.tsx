import { useState, useRef } from "react";
import { useCreatePost } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { ImagePlus, Smile, X, Loader2 } from "lucide-react";

// ─── Emoji picker ─────────────────────────────────────────────────────────────

const EMOJI_ROWS = [
  ["😀","😂","🥹","😍","🥰","😎","🤩","🙃","🤔","😮","😢","😭","😡","🥲","😤"],
  ["🤣","😱","🤯","🥺","😴","🤗","🫡","💀","😝","🫠","🤬","😜","🤪","🙄","🫶"],
  ["🔥","❤️","💯","👍","👎","🙏","👏","🎉","✨","💪","⭐","💫","🌟","💥","🎊"],
  ["🏆","👑","💎","🚀","🌈","🦋","🌸","🍀","⚡","🎯","🎵","🎶","💡","🔮","🫠"],
];

function EmojiPicker({ onSelect, onClose }: { onSelect: (e: string) => void; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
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

// ─── Composer component ───────────────────────────────────────────────────────

interface ComposerProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  avatarUrl?: string | null;
}

export function Composer({ open, onClose, displayName, avatarUrl }: ComposerProps) {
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
  const pct = Math.min(1, Math.max(0, (MAX - charsLeft) / MAX));
  const circumference = 2 * Math.PI * 8;

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast({ title: "Please select an image", variant: "destructive" }); return; }
    if (file.size > 5 * 1024 * 1024) { toast({ title: "Image must be under 5MB", variant: "destructive" }); return; }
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
      const { error } = await supabase.storage.from("post-images").upload(path, imageFile);
      if (error) { toast({ title: "Image upload failed", description: error.message, variant: "destructive" }); return null; }
      return supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
    } finally { setUploading(false); }
  };

  const handleClose = () => {
    setContent("");
    clearImage();
    setShowEmoji(false);
    onClose();
  };

  const handleSubmit = async () => {
    if (!canPost) return;
    let imageUrl: string | null = null;
    if (imageFile) imageUrl = await uploadImage();
    createPost.mutate(
      { data: { content: content.trim(), imageUrl } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["feed"] });
          handleClose();
        },
        onError: () => toast({ title: "Failed to post", variant: "destructive" }),
      }
    );
  };

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    if (!el) { setContent(c => c + emoji); return; }
    const s = el.selectionStart ?? content.length;
    const e2 = el.selectionEnd ?? content.length;
    const next = content.slice(0, s) + emoji + content.slice(e2);
    setContent(next);
    setTimeout(() => { el.selectionStart = el.selectionEnd = s + emoji.length; el.focus(); }, 0);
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
            className="fixed inset-0 bg-black/75 z-40 backdrop-blur-sm"
            onClick={handleClose}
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
              <div className="w-12 h-1 rounded-full bg-border" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <motion.button
                onClick={handleClose}
                className="p-1.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-all"
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              >
                <X className="w-5 h-5" />
              </motion.button>

              <span className="font-semibold text-sm">New Post</span>

              <motion.button
                onClick={handleSubmit}
                disabled={!canPost || isPosting}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${
                  canPost && !isPosting
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground"
                }`}
                whileHover={canPost ? { scale: 1.05 } : {}}
                whileTap={canPost ? { scale: 0.95 } : {}}
              >
                {isPosting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Post"}
              </motion.button>
            </div>

            {/* Body */}
            <div className="px-4 py-4">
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
                  <p className="text-sm font-semibold mb-1.5">{displayName}</p>
                  <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    placeholder="What's happening?"
                    maxLength={MAX + 20}
                    autoFocus
                    rows={4}
                    className="w-full bg-transparent text-foreground placeholder:text-muted-foreground/50 text-base leading-relaxed resize-none focus:outline-none"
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
                    className="mt-2 ml-[52px] relative overflow-hidden"
                  >
                    <div className="relative inline-block">
                      <img src={imagePreview} alt="Preview" className="max-h-48 rounded-xl border border-border object-cover" />
                      <button type="button" onClick={clearImage}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 border border-white/20 flex items-center justify-center hover:bg-black/90 transition-colors"
                      >
                        <X className="w-3.5 h-3.5 text-white" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-1 px-4 pb-6 border-t border-border pt-3 relative">
              <input ref={fileRef} type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
              <motion.button type="button" onClick={() => fileRef.current?.click()}
                className="p-2.5 rounded-full hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
              >
                <ImagePlus className="w-5 h-5" />
              </motion.button>
              <div className="relative">
                <motion.button type="button" onClick={() => setShowEmoji(v => !v)}
                  className={`p-2.5 rounded-full transition-colors ${showEmoji ? "text-foreground bg-secondary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`}
                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                >
                  <Smile className="w-5 h-5" />
                </motion.button>
                <AnimatePresence>
                  {showEmoji && <EmojiPicker onSelect={insertEmoji} onClose={() => setShowEmoji(false)} />}
                </AnimatePresence>
              </div>

              <div className="flex-1" />

              {/* Circular char counter */}
              <svg className="w-5 h-5 -rotate-90" viewBox="0 0 20 20">
                <circle cx="10" cy="10" r="8" fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
                <circle
                  cx="10" cy="10" r="8" fill="none"
                  stroke={charsLeft < 0 ? "hsl(var(--destructive))" : charsLeft < 20 ? "#eab308" : "hsl(var(--foreground) / 0.5)"}
                  strokeWidth="2"
                  strokeDasharray={`${pct * circumference} ${circumference}`}
                  strokeLinecap="round"
                />
              </svg>
              <span className={`text-xs font-mono tabular-nums w-7 text-right ${charsLeft < 0 ? "text-destructive" : charsLeft < 20 ? "text-yellow-500" : "text-muted-foreground"}`}>
                {charsLeft < 20 ? charsLeft : ""}
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
