import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetUserProfile,
  useGetUserPosts,
  useFollowUser,
  useUpdateProfile,
  getGetUserProfileQueryKey,
  getGetUserPostsQueryKey,
  Post,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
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
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

// ─── Avatar initials ────────────────────────────────────────────────────────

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
  const ring = size === "lg" ? "ring-4 ring-background" : "ring-2 ring-border";
  return (
    <div
      className={`${dim} rounded-full ${ring} bg-secondary flex items-center justify-center overflow-hidden shrink-0 shadow-lg`}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span className={`${text} font-bold text-muted-foreground`}>
          {name[0]?.toUpperCase()}
        </span>
      )}
    </div>
  );
}

// ─── Stat pill ───────────────────────────────────────────────────────────────

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center">
      <p className="text-lg font-bold text-foreground leading-none">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

// ─── Pinned post card ────────────────────────────────────────────────────────

function PinnedPostCard({
  post,
  isOwner,
  onUnpin,
}: {
  post: Post;
  isOwner: boolean;
  onUnpin: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-4 my-3 rounded-xl border border-primary/20 bg-primary/5 overflow-hidden"
    >
      <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-1">
        <Pin className="w-3 h-3 text-primary" />
        <span className="text-xs text-primary font-semibold uppercase tracking-wider">
          Pinned Transmission
        </span>
        {isOwner && (
          <button
            onClick={onUnpin}
            className="ml-auto text-muted-foreground hover:text-destructive transition-colors"
            title="Unpin"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <PostCard post={post} />
    </motion.div>
  );
}

// ─── Profile post row (with pin button for owner) ────────────────────────────

function ProfilePostRow({
  post,
  isOwner,
  isPinned,
  onPin,
}: {
  post: Post;
  isOwner: boolean;
  isPinned: boolean;
  onPin: (postId: string | null) => void;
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
            className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-card transition-colors"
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
                className="absolute right-0 top-7 bg-card border border-border rounded-xl shadow-xl py-1 w-40 z-20"
              >
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onPin(isPinned ? null : post.id);
                    setMenuOpen(false);
                  }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-secondary/50 transition-colors"
                >
                  {isPinned ? (
                    <>
                      <PinOff className="w-3.5 h-3.5 text-muted-foreground" />
                      Unpin post
                    </>
                  ) : (
                    <>
                      <Pin className="w-3.5 h-3.5 text-primary" />
                      Pin to profile
                    </>
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      <PostCard post={post} />
    </div>
  );
}

// ─── Edit drawer ─────────────────────────────────────────────────────────────

type EditData = {
  displayName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
};

function EditDrawer({
  open,
  onClose,
  initial,
  onSave,
  saving,
}: {
  open: boolean;
  onClose: () => void;
  initial: EditData;
  onSave: (data: EditData) => void;
  saving: boolean;
}) {
  const [data, setData] = useState<EditData>(initial);
  useEffect(() => {
    if (open) setData(initial);
  }, [open, JSON.stringify(initial)]);

  const field = (
    key: keyof EditData,
    label: string,
    placeholder: string,
    multiline = false
  ) => (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      {multiline ? (
        <Textarea
          value={data[key]}
          onChange={e => setData(d => ({ ...d, [key]: e.target.value }))}
          placeholder={placeholder}
          className="bg-background border-border resize-none text-sm"
          rows={3}
        />
      ) : (
        <Input
          value={data[key]}
          onChange={e => setData(d => ({ ...d, [key]: e.target.value }))}
          placeholder={placeholder}
          className="bg-background border-border text-sm"
        />
      )}
    </div>
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            key="drawer"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 350 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl border-t border-border shadow-2xl max-w-[480px] mx-auto"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h2 className="font-bold text-base">Edit Profile</h2>
              <button onClick={onClose} className="p-1.5 rounded-full hover:bg-secondary transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto pb-safe">
              {field("displayName", "Display Name", "Your name")}
              {field("bio", "Bio", "Tell the network about yourself...", true)}
              {field("avatarUrl", "Avatar URL", "https://...")}
              {field("bannerUrl", "Banner URL", "https://...")}
              <Button
                onClick={() => onSave(data)}
                disabled={saving}
                className="w-full bg-primary hover:bg-primary/90 font-semibold shadow-[0_0_20px_rgba(59,130,246,0.2)] mt-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Configuration"}
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="flex-1 pb-16 animate-pulse">
      <div className="h-44 bg-secondary/40" />
      <div className="px-4 -mt-12">
        <div className="flex justify-between items-end mb-4">
          <Skeleton className="w-24 h-24 rounded-full ring-4 ring-background" />
          <Skeleton className="w-24 h-9 rounded-full" />
        </div>
        <Skeleton className="h-5 w-40 mb-1" />
        <Skeleton className="h-4 w-28 mb-3" />
        <Skeleton className="h-10 w-full mb-4" />
        <div className="flex gap-6">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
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

  const currentUsername = (
    user?.user_metadata?.username || user?.email?.split("@")[0] || ""
  ).toLowerCase();
  const isOwner = username.toLowerCase() === currentUsername;

  const { data: profile, isLoading } = useGetUserProfile(username, {
    query: { enabled: !!username, queryKey: getGetUserProfileQueryKey(username) },
  });

  const { data: postsData, isLoading: postsLoading } = useGetUserPosts(username, {
    query: { enabled: !!username, queryKey: getGetUserPostsQueryKey(username) },
  });

  const followMutation = useFollowUser();
  const updateMutation = useUpdateProfile();

  // Sticky header transparency on scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 140);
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
      { data },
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
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-muted-foreground">
        <p className="text-lg font-semibold">Node not found</p>
        <p className="text-sm mt-1">@{username} doesn't exist in this network.</p>
      </div>
    );
  }

  const editInitial: EditData = {
    displayName: profile.displayName || "",
    bio: profile.bio || "",
    avatarUrl: profile.avatarUrl || "",
    bannerUrl: profile.bannerUrl || "",
  };

  const pinnedPostId = (profile as any).pinnedPost?.id ?? null;

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden">
      {/* ── Sticky floating header ─────────────────────────────────────── */}
      <motion.header
        animate={{ backgroundColor: scrolled ? "hsl(var(--background)/0.9)" : "transparent" }}
        transition={{ duration: 0.2 }}
        className="absolute top-0 left-0 right-0 z-30 h-14 flex items-center justify-between px-3 backdrop-blur-sm"
        style={{ backdropFilter: scrolled ? "blur(12px)" : "none" }}
      >
        <button
          onClick={() => window.history.back()}
          className="w-9 h-9 rounded-full bg-background/60 border border-border/60 flex items-center justify-center backdrop-blur-md shadow-md hover:bg-background/80 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <AnimatePresence>
          {scrolled && (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="font-bold text-sm absolute left-1/2 -translate-x-1/2"
            >
              {profile.displayName || profile.username}
            </motion.p>
          )}
        </AnimatePresence>

        <div className="flex gap-1.5">
          {isOwner && (
            <button
              onClick={handleLogout}
              className="w-9 h-9 rounded-full bg-background/60 border border-border/60 flex items-center justify-center backdrop-blur-md shadow-md hover:bg-destructive/20 hover:border-destructive/40 transition-colors"
            >
              <LogOut className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </motion.header>

      {/* ── Scrollable body ───────────────────────────────────────────── */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto pb-20">

        {/* Banner */}
        <div className="relative h-44 bg-secondary/30 overflow-hidden">
          {profile.bannerUrl ? (
            <img
              src={profile.bannerUrl}
              alt="Banner"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.15),transparent_70%)] bg-gradient-to-br from-primary/10 via-secondary/20 to-background" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
        </div>

        {/* Avatar + actions row */}
        <div className="px-4 -mt-12 flex items-end justify-between mb-4">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", delay: 0.05 }}
          >
            <Avatar
              src={profile.avatarUrl}
              name={profile.username}
              size="lg"
            />
          </motion.div>

          <div className="flex gap-2 pb-1">
            {isOwner ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditOpen(true)}
                className="rounded-full border-border hover:border-primary/50 hover:bg-primary/5 transition-all font-semibold text-xs h-8 px-4"
              >
                <Edit3 className="w-3 h-3 mr-1.5" />
                Edit Profile
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleFollow}
                disabled={followMutation.isPending}
                className={`rounded-full font-semibold text-xs h-8 px-4 transition-all ${
                  profile.isFollowing
                    ? "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border"
                    : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_12px_rgba(59,130,246,0.35)]"
                }`}
              >
                {followMutation.isPending ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : profile.isFollowing ? (
                  <><UserCheck className="w-3 h-3 mr-1.5" />Following</>
                ) : (
                  <><UserPlus className="w-3 h-3 mr-1.5" />Follow</>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Identity */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="px-4 space-y-1 mb-4"
        >
          <h1 className="text-xl font-bold tracking-tight leading-tight">
            {profile.displayName || profile.username}
          </h1>
          <p className="text-sm text-muted-foreground font-mono">@{profile.username}</p>
          {profile.bio && (
            <p className="text-sm text-foreground/85 leading-relaxed pt-1">{profile.bio}</p>
          )}
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="px-4 mb-4"
        >
          <div className="flex items-center gap-6 py-3 border-y border-border/50">
            <Stat value={profile.postCount} label="Posts" />
            <div className="w-px h-6 bg-border/60" />
            <Stat value={profile.followingCount} label="Following" />
            <div className="w-px h-6 bg-border/60" />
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
            />
          )}
        </AnimatePresence>

        {/* Posts */}
        <div className="border-t border-border/50">
          <div className="px-4 py-2.5 flex items-center gap-2">
            <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Transmissions</p>
          </div>

          {postsLoading ? (
            <div className="p-4 space-y-5">
              {[1, 2, 3].map(i => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <Skeleton className="w-10 h-10 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : postsData?.posts?.length ? (
            <div className="divide-y divide-border/50">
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
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
              <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center">
                <Edit3 className="w-5 h-5 opacity-40" />
              </div>
              <p className="text-sm">No transmissions yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Edit drawer */}
      <EditDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initial={editInitial}
        onSave={handleSave}
        saving={updateMutation.isPending}
      />
    </div>
  );
}
