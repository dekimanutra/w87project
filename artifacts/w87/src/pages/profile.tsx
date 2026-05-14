import { useState, useEffect } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { 
  useGetUserProfile, 
  useGetUserPosts, 
  useFollowUser, 
  useUpdateProfile,
  getGetUserProfileQueryKey,
  getGetUserPostsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit2, Loader2, LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

export default function ProfilePage() {
  const [, params] = useRoute("/profile/:username");
  const username = params?.username || "";
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const currentUsername = user?.user_metadata?.username || user?.email?.split('@')[0];
  const isCurrentUser = username === currentUsername;

  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(username, {
    query: { enabled: !!username, queryKey: getGetUserProfileQueryKey(username) }
  });

  const { data: postsData, isLoading: isPostsLoading } = useGetUserPosts(username, {
    query: { enabled: !!username, queryKey: getGetUserPostsQueryKey(username) }
  });

  const followMutation = useFollowUser();
  const updateProfileMutation = useUpdateProfile();
  const queryClient = useQueryClient();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editData, setEditData] = useState({ displayName: "", bio: "", avatarUrl: "" });

  useEffect(() => {
    if (profile && isEditOpen) {
      setEditData({
        displayName: profile.displayName || "",
        bio: profile.bio || "",
        avatarUrl: profile.avatarUrl || ""
      });
    }
  }, [profile, isEditOpen]);

  const handleFollow = () => {
    if (!profile) return;
    followMutation.mutate({ username }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
      }
    });
  };

  const handleSaveProfile = () => {
    updateProfileMutation.mutate({ data: editData }, {
      onSuccess: () => {
        setIsEditOpen(false);
        queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
      }
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setLocation("/auth");
  };

  if (isProfileLoading) {
    return (
      <div className="flex-1 p-4 space-y-6 animate-pulse pb-16">
        <div className="flex items-center gap-4">
          <Skeleton className="w-20 h-20 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!profile) {
    return <div className="p-4 text-center mt-20">Profile not found</div>;
  }

  return (
    <div className="flex-1 flex flex-col relative pb-16">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border p-4 flex justify-between items-center h-16">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="rounded-full shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-bold truncate">{profile.displayName || profile.username}</h1>
        </div>
        {isCurrentUser && (
          <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive shrink-0">
            <LogOut className="w-4 h-4" />
          </Button>
        )}
      </header>

      <div className="p-4 border-b border-border">
        <div className="flex justify-between items-start mb-4">
          <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center overflow-hidden border-2 border-border shadow-[0_0_15px_rgba(59,130,246,0.2)]">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-muted-foreground">{profile.username[0].toUpperCase()}</span>
            )}
          </div>
          
          {isCurrentUser ? (
            <Button variant="outline" size="sm" onClick={() => setIsEditOpen(true)} className="border-border">
              <Edit2 className="w-4 h-4 mr-2" /> Edit
            </Button>
          ) : (
            <Button 
              size="sm" 
              onClick={handleFollow}
              disabled={followMutation.isPending}
              className={profile.isFollowing ? "bg-secondary text-secondary-foreground hover:bg-secondary/80" : "bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_10px_rgba(59,130,246,0.3)]"}
            >
              {profile.isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{profile.displayName || profile.username}</h2>
            <p className="text-muted-foreground text-sm font-mono">@{profile.username}</p>
          </div>
          
          {profile.bio && <p className="text-sm text-foreground/90">{profile.bio}</p>}

          <div className="flex gap-4 text-sm pt-2">
            <div><span className="font-bold text-foreground">{profile.followingCount}</span> <span className="text-muted-foreground">Following</span></div>
            <div><span className="font-bold text-foreground">{profile.followerCount}</span> <span className="text-muted-foreground">Followers</span></div>
          </div>
        </div>
      </div>

      <div className="flex-1">
        {isPostsLoading ? (
          <div className="p-4 space-y-6">
            {[1, 2].map(i => (
              <div key={i} className="flex gap-3"><Skeleton className="w-10 h-10 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-full" /></div></div>
            ))}
          </div>
        ) : postsData?.posts?.length ? (
          <div className="divide-y divide-border">
            {postsData.posts.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-muted-foreground">
            <p>No transmissions.</p>
          </div>
        )}
      </div>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Configuration</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Display Name</Label>
              <Input 
                value={editData.displayName} 
                onChange={e => setEditData({...editData, displayName: e.target.value})} 
                className="bg-background border-border"
              />
            </div>
            <div className="space-y-2">
              <Label>Bio</Label>
              <Textarea 
                value={editData.bio} 
                onChange={e => setEditData({...editData, bio: e.target.value})} 
                className="bg-background border-border resize-none"
              />
            </div>
            <div className="space-y-2">
              <Label>Avatar URL</Label>
              <Input 
                value={editData.avatarUrl} 
                onChange={e => setEditData({...editData, avatarUrl: e.target.value})} 
                className="bg-background border-border font-mono text-xs"
              />
            </div>
            <Button 
              onClick={handleSaveProfile} 
              disabled={updateProfileMutation.isPending}
              className="w-full bg-primary hover:bg-primary/90 mt-4"
            >
              {updateProfileMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Configuration"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}