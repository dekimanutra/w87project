import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetUserProfile,
  useGetUserPosts,
  useGetUserReposts,
  useFollowUser,
  useUpdateProfile,
  getGetUserProfileQueryKey,
  getGetUserPostsQueryKey,
  getGetUserRepostsQueryKey,
  Post,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Edit3,
  Loader2,
  LogOut,
  Pin,
  PinOff,
  UserCheck,
  UserPlus,
  MoreHorizontal,
  X,
  Calendar,
  Camera,
  Link2,
  Repeat2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";

// ─── Avatar ───────────────────────────────────────────────────────────────────

function Avatar({
  src,
  name,
  size = "lg",
}: {
  src?: string | null;
  name: string;
  size?: "sm" | "lg";
}) {
  const dim = size === "lg" ? "w-24 h-24" : "w-10 h-10";
  const text = size === "lg" ? "text-3xl" : "text-sm";
  const ring = size === "lg" ? "ring-4 ring-background" : "ring-2 ring-background";
  return (
    <div className={`${dim} rounded-full ${ring} bg-secondary flex items-center justify-center overflow-hidden shrink-0 shadow-xl`}>
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className={`${text} font-black text-muted-foreground`}>
          {name[0]?.toUpperCase()}
        </span>
      )}
    </div>
  );
}

// ─── Stats ────────────────────────────────────────────────────────────────────

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <button className="text-center group">
      <p className="text-lg font-black text-foreground leading-none group-hover:text-primary transition-colors">
        {value.toLocaleString()}
      </p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </button>
  );
}

// ─── Pinned post card ─────────────────────────────────────────────────────────

function PinnedPostCard({
  post,
  isOwner,
  onUnpin,
  currentUserId,
}: {
  post: Post;
  isOwner: boolean;
  onUnpin: () => void;
  currentUserId?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-4 my-3 rounded-2xl border border-primary/20 bg-primary/[0.04] overflow-hidden"
    >
      <div className="flex items-center gap-1.5 px-4 pt-3 pb-1">
        <Pin className="w-3 h-3 text-primary" />
        <span className="text-xs text-primary font-semibold uppercase tracking-widest">
          Pinned
        </span>
        {isOwner && (
          <button
            onClick={onUnpin}
            className="ml-auto p-1 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      <PostCard post={post} currentUserId={currentUserId} />
    </motion.div>
  );
}

// ─── Profile post row with pin menu ──────────────────────────────────────────

function ProfilePostRow({
  post,
  isOwner,
  isPinned,
  onPin,
  currentUserId,
}: {
  post: Post;
  isOwner: boolean;
  isPinned: boolean;
  onPin: (postId: string | null) => void;
  currentUserId?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative">
      {isOwner && (
        <div className="absolute top-3 right-3 z-10">
          <button
            onClick={e => {
              e.preventDefault();
              e.stopPropagation();
              setMenuOpen(v => !v);
            }}
            className="p-1.5 rounded-full text-muted-foreground/40 hover:text-muted-foreground hover:bg-secondary/60 transition-all"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-8 bg-card border border-border rounded-xl shadow-2xl py-1 w-40 z-20"
              >
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onPin(isPinned ? null : post.id);
                    setMenuOpen(false);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2.5 text-sm hover:bg-secondary/50 transition-colors"
                >
                  {isPinned ? (
                    <>
                      <PinOff className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Unpin post</span>
                    </>
                  ) : (
                    <>
                      <Pin className="w-3.5 h-3.5 text-primary" />
                      <span>Pin to profile</span>
                    </>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      <PostCard post={post} currentUserId={currentUserId} />
    </div>
  );
}

// ─── Edit drawer ──────────────────────────────────────────────────────────────

type ProfileLink = { label: string; url: string };

type EditData = {
  displayName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  links: ProfileLink[];
};

function EditDrawer({
  open,
  onClose,
  initial,
  onSave,
  saving,
  userId,
}: {
  open: boolean;
  onClose: () => void;
  initial: EditData;
  onSave: (data: EditData) => void;
  saving: boolean;
  userId?: string;
}) {
  const [data, setData] = useState<EditData>(initial);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  useEffect(() => {
    if (open) setData(initial);
  }, [open, JSON.stringify(initial)]);

  const uploadFile = async (
    file: File,
    path: string,
    bucket: string,
    setLoading: (v: boolean) => void
  ): Promise<string | null> => {
    setLoading(true);
    try {
      const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);
      return urlData.publicUrl;
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    const ext = file.name.split(".").pop() || "jpg";
    const url = await uploadFile(file, `${userId}/avatar.${ext}`, "avatars", setUploadingAvatar);
    if (url) setData(d => ({ ...d, avatarUrl: url }));
  };

  const handleBannerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    const ext = file.name.split(".").pop() || "jpg";
    const url = await uploadFile(file, `${userId}/banner.${ext}`, "avatars", setUploadingBanner);
    if (url) setData(d => ({ ...d, bannerUrl: url }));
  };

  const isBusy = saving || uploadingAvatar || uploadingBanner;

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
            key="drawer"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 380 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl border-t border-border shadow-2xl max-w-[480px] mx-auto flex flex-col max-h-[92vh]"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            <div className="flex items-center justify-between px-4 py-3 shrink-0">
              <h2 className="font-bold text-base">Edit Profile</h2>
              <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary transition-colors">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <div className="px-4 space-y-5 overflow-y-auto flex-1 pb-4">
              {/* Avatar picker */}
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Avatar</p>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-secondary border border-border overflow-hidden">
                      {data.avatarUrl ? (
                        <img src={data.avatarUrl} className="w-full h-full object-cover" alt="avatar" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl font-black text-muted-foreground">
                          {data.displayName[0]?.toUpperCase() || "?"}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => avatarRef.current?.click()}
                      disabled={uploadingAvatar}
                      className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary border-2 border-card flex items-center justify-center"
                    >
                      {uploadingAvatar ? <Loader2 className="w-3 h-3 animate-spin text-primary-foreground" /> : <Camera className="w-3 h-3 text-primary-foreground" />}
                    </button>
                    <input ref={avatarRef} type="file" accept="image/*" onChange={handleAvatarFile} className="hidden" />
                  </div>
                  <div className="flex-1" />
                </div>
              </div>

              {/* Banner picker */}
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Banner</p>
                <div
                  className="relative h-20 rounded-xl border border-border overflow-hidden bg-secondary/30 cursor-pointer hover:border-primary/40 transition-colors"
                  onClick={() => bannerRef.current?.click()}
                >
                  {data.bannerUrl ? (
                    <img src={data.bannerUrl} className="w-full h-full object-cover" alt="banner" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center gap-2 text-muted-foreground/40">
                      <Camera className="w-4 h-4" />
                      <span className="text-xs">Upload banner</span>
                    </div>
                  )}
                  {uploadingBanner && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <Loader2 className="w-5 h-5 animate-spin text-white" />
                    </div>
                  )}
                  <input ref={bannerRef} type="file" accept="image/*" onChange={handleBannerFile} className="hidden" />
                </div>
              </div>

              {/* Display name */}
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Display Name</p>
                <input
                  value={data.displayName}
                  onChange={e => setData(d => ({ ...d, displayName: e.target.value }))}
                  placeholder="Your name"
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>

              {/* Bio */}
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Bio</p>
                <textarea
                  value={data.bio}
                  onChange={e => setData(d => ({ ...d, bio: e.target.value }))}
                  placeholder="Tell the network about yourself..."
                  rows={3}
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors resize-none"
                />
              </div>

              {/* Links */}
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Links</p>
                <div className="space-y-2">
                  {data.links.map((link, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-background border border-border rounded-lg px-3 py-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{link.label}</p>
                        <p className="text-xs text-muted-foreground truncate">{link.url}</p>
                      </div>
                      <button
                        onClick={() => setData(d => ({ ...d, links: d.links.filter((_, i) => i !== idx) }))}
                        className="p-1 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      value={newLinkLabel}
                      onChange={e => setNewLinkLabel(e.target.value)}
                      placeholder="Label"
                      className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors"
                    />
                    <input
                      value={newLinkUrl}
                      onChange={e => setNewLinkUrl(e.target.value)}
                      placeholder="https://..."
                      className="flex-[2] bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 transition-colors"
                    />
                    <button
                      onClick={() => {
                        if (!newLinkLabel.trim() || !newLinkUrl.trim()) return;
                        setData(d => ({ ...d, links: [...d.links, { label: newLinkLabel.trim(), url: newLinkUrl.trim() }] }));
                        setNewLinkLabel("");
                        setNewLinkUrl("");
                      }}
                      disabled={!newLinkLabel.trim() || !newLinkUrl.trim()}
                      className="px-3 py-2 rounded-lg bg-foreground text-background text-sm font-semibold disabled:opacity-40 transition-all"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Save button — always visible, outside scroll */}
            <div className="px-4 py-4 shrink-0 border-t border-border/60">
              <button
                onClick={() => onSave(data)}
                disabled={isBusy}
                className="w-full py-3 rounded-full font-semibold text-sm transition-all bg-foreground text-background shadow-[0_0_20px_rgba(255,255,255,0.08)] hover:shadow-[0_0_28px_rgba(255,255,255,0.15)] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="flex-1 pb-16 animate-pulse">
      <div className="h-52 bg-secondary/40" />
      <div className="px-4 -mt-12">
        <div className="flex justify-between items-end mb-4">
          <Skeleton className="w-24 h-24 rounded-full ring-4 ring-background" />
          <Skeleton className="w-24 h-9 rounded-full" />
        </div>
        <Skeleton className="h-5 w-44 mb-1.5" />
        <Skeleton className="h-4 w-28 mb-3" />
        <Skeleton className="h-12 w-full mb-5 rounded-xl" />
        <div className="flex gap-6">
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-9 w-16" />
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const [, params] = useRoute("/profile/:username");
  const username = params?.username || "";
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const userId = user?.id;
  const currentUsername = (
    user?.user_metadata?.username || user?.email?.split("@")[0] || ""
  ).toLowerCase();
  const isOwner = username.toLowerCase() === currentUsername;

  const { data: profile, isLoading } = useGetUserProfile(username, {
    query: { enabled: !!username, queryKey: getGetUserProfileQueryKey(username) },
  });

  const [tab, setTab] = useState<"posts" | "reposts">("posts");

  const { data: postsData, isLoading: postsLoading } = useGetUserPosts(username, {
    query: { enabled: !!username, queryKey: getGetUserPostsQueryKey(username) },
  });

  const { data: repostsData, isLoading: repostsLoading } = useGetUserReposts(username, {
    query: { enabled: !!username && tab === "reposts", queryKey: getGetUserRepostsQueryKey(username) },
  });

  const followMutation = useFollowUser();
  const updateMutation = useUpdateProfile();

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 160);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const handleFollow = () => {
    if (!profile) return;
    followMutation.mutate(
      { username },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) }) }
    );
  };

  const handleSave = (data: EditData) => {
    updateMutation.mutate(
      { data: { ...data, links: data.links } },
      {
        onSuccess: () => {
          setEditOpen(false);
          queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
          toast({ title: "Profile updated" });
        },
        onError: () => toast({ title: "Failed to update", variant: "destructive" }),
      }
    );
  };

  const handlePin = (postId: string | null) => {
    updateMutation.mutate(
      { data: { pinnedPostId: postId } as any },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
          toast({ title: postId ? "Post pinned" : "Post unpinned" });
        },
      }
    );
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLocation("/auth");
  };

  if (isLoading) return <ProfileSkeleton />;
  if (!profile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-muted-foreground gap-2">
        <p className="text-lg font-bold">User not found</p>
        <p className="text-sm">@{username} doesn't exist.</p>
      </div>
    );
  }

  const editInitial: EditData = {
    displayName: profile.displayName || "",
    bio: profile.bio || "",
    avatarUrl: profile.avatarUrl || "",
    bannerUrl: profile.bannerUrl || "",
    links: (profile as any).links || [],
  };

  const pinnedPostId = (profile as any).pinnedPost?.id ?? null;

  const joinedDate = (() => {
    try { return format(new Date(profile.createdAt), "MMMM yyyy"); } catch { return null; }
  })();

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden">
      {/* Floating header */}
      <motion.header
        animate={{
          backgroundColor: scrolled ? "hsla(var(--background)/0.88)" : "transparent",
        }}
        transition={{ duration: 0.2 }}
        className="absolute top-0 left-0 right-0 z-30 h-14 flex items-center justify-between px-3"
        style={{ backdropFilter: scrolled ? "blur(16px)" : "none" }}
      >
        <button
          onClick={() => window.history.back()}
          className="w-9 h-9 rounded-full bg-black/40 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-md hover:bg-black/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>

        <AnimatePresence>
          {scrolled && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center"
            >
              <p className="font-bold text-sm leading-tight">
                {profile.displayName || profile.username}
              </p>
              <p className="text-xs text-muted-foreground leading-tight">
                {profile.postCount} posts
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {isOwner && (
          <button
            onClick={handleLogout}
            className="w-9 h-9 rounded-full bg-black/40 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-md hover:bg-destructive/30 hover:border-destructive/40 transition-colors"
          >
            <LogOut className="w-4 h-4 text-white/80" />
          </button>
        )}
        {!isOwner && <div className="w-9" />}
      </motion.header>

      {/* Scrollable content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto pb-24">

        {/* Banner */}
        <div className="relative h-52 bg-secondary/20 overflow-hidden">
          {profile.bannerUrl ? (
            <img src={profile.bannerUrl} alt="Banner" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent" />
        </div>

        {/* Avatar + action row */}
        <div className="relative z-40 px-4 -mt-14 flex items-end justify-between mb-4">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", delay: 0.05, stiffness: 300 }}
          >
            <Avatar src={profile.avatarUrl} name={profile.username} size="lg" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="pb-1"
          >
            {isOwner ? (
              <button
                onClick={() => setEditOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-border hover:border-primary/40 hover:bg-primary/5 transition-all text-sm font-semibold"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit profile
              </button>
            ) : (
              <button
                onClick={handleFollow}
                disabled={followMutation.isPending}
                className={`flex items-center gap-1.5 px-5 py-2 rounded-full font-semibold text-sm transition-all ${
                  profile.isFollowing
                    ? "border border-border hover:border-destructive/40 hover:text-destructive hover:bg-destructive/5"
                    : "bg-foreground text-background shadow-[0_0_20px_rgba(255,255,255,0.12)] hover:shadow-[0_0_28px_rgba(255,255,255,0.2)]"
                }`}
              >
                {followMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : profile.isFollowing ? (
                  <><UserCheck className="w-3.5 h-3.5" />Following</>
                ) : (
                  <><UserPlus className="w-3.5 h-3.5" />Follow</>
                )}
              </button>
            )}
          </motion.div>
        </div>

        {/* Identity */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="px-4 mb-4 space-y-1"
        >
          <h1 className="text-xl font-black tracking-tight leading-tight">
            {profile.displayName || profile.username}
          </h1>
          <p className="text-sm text-muted-foreground font-mono">@{profile.username}</p>
          {profile.bio && (
            <p className="text-sm text-foreground/80 leading-relaxed pt-1.5">{profile.bio}</p>
          )}
          {(profile as any).links?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              {(profile as any).links.map((link: ProfileLink, i: number) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-primary hover:underline transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <Link2 className="w-3 h-3" />
                  {link.label}
                </a>
              ))}
            </div>
          )}
          {joinedDate && (
            <div className="flex items-center gap-1.5 pt-1.5">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground/50" />
              <span className="text-xs text-muted-foreground/60">Joined {joinedDate}</span>
            </div>
          )}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="px-4 mb-3"
        >
          <div className="flex items-center gap-8 py-3 border-y border-border/40">
            <Stat value={profile.postCount} label="Posts" />
            <Stat value={profile.followingCount} label="Following" />
            <Stat value={profile.followerCount} label="Followers" />
          </div>
        </motion.div>

        {/* Pinned post */}
        <AnimatePresence>
          {(profile as any).pinnedPost && (
            <PinnedPostCard
              post={(profile as any).pinnedPost}
              isOwner={isOwner}
              onUnpin={() => handlePin(null)}
              currentUserId={userId}
            />
          )}
        </AnimatePresence>

        {/* Tab switcher */}
        <div className="flex border-b border-border/40">
          <button
            onClick={() => setTab("posts")}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors text-center ${
              tab === "posts" ? "text-foreground border-b-2 border-primary" : "text-muted-foreground/60 hover:text-muted-foreground"
            }`}
          >
            Posts
          </button>
          <button
            onClick={() => setTab("reposts")}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-[0.12em] transition-colors text-center ${
              tab === "reposts" ? "text-foreground border-b-2 border-primary" : "text-muted-foreground/60 hover:text-muted-foreground"
            }`}
          >
            Reposts
          </button>
        </div>

        {/* Posts tab */}
        {tab === "posts" && (
          <div>
            {postsLoading ? (
              <div className="p-4 space-y-5">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-36" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : postsData?.posts?.length ? (
              <div className="divide-y divide-border/40">
                {postsData.posts.map((post, i) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <ProfilePostRow
                      post={post}
                      isOwner={isOwner}
                      isPinned={post.id === pinnedPostId}
                      onPin={handlePin}
                      currentUserId={userId}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
                <div className="w-14 h-14 rounded-full bg-secondary/40 flex items-center justify-center">
                  <Edit3 className="w-5 h-5 opacity-30" />
                </div>
                <p className="text-sm">No posts yet.</p>
              </div>
            )}
          </div>
        )}

        {/* Reposts tab */}
        {tab === "reposts" && (
          <div>
            {repostsLoading ? (
              <div className="p-4 space-y-5">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex gap-3 animate-pulse">
                    <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-36" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : repostsData && repostsData.length > 0 ? (
              <div className="divide-y divide-border/40">
                {repostsData.map((post, i) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <div className="px-4 pt-2 pb-0">
                      <div className="flex items-center gap-1.5 text-xs text-emerald-400/70 ml-12">
                        <Repeat2 className="w-3 h-3" />
                        <span>Reposted</span>
                      </div>
                    </div>
                    <PostCard post={post} currentUserId={userId} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
                <div className="w-14 h-14 rounded-full bg-secondary/40 flex items-center justify-center">
                  <Repeat2 className="w-5 h-5 opacity-30" />
                </div>
                <p className="text-sm">No reposts yet.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit drawer */}
      <EditDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={editInitial}
        onSave={handleSave}
        saving={updateMutation.isPending}
        userId={userId}
      />
    </div>
  );
}
