import { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetPost, 
  useGetPostReplies, 
  useReplyToPost,
  useDeletePost,
  getGetPostQueryKey,
  getGetPostRepliesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Send, Trash2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function PostDetailPage() {
  const [, params] = useRoute("/post/:id");
  const postId = params?.id || "";
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const currentUsername = user?.user_metadata?.username || user?.email?.split('@')[0];

  const { data: post, isLoading: isPostLoading } = useGetPost(postId, {
    query: { enabled: !!postId, queryKey: getGetPostQueryKey(postId) }
  });

  const { data: replies, isLoading: isRepliesLoading } = useGetPostReplies(postId, {
    query: { enabled: !!postId, queryKey: getGetPostRepliesQueryKey(postId) }
  });

  const replyMutation = useReplyToPost();
  const deleteMutation = useDeletePost();
  const [content, setContent] = useState("");

  const handleReply = () => {
    if (!content.trim()) return;
    replyMutation.mutate({ id: postId, data: { content } }, {
      onSuccess: () => {
        setContent("");
        queryClient.invalidateQueries({ queryKey: getGetPostRepliesQueryKey(postId) });
        queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
      }
    });
  };

  const handleDelete = () => {
    if (confirm("Purge this transmission?")) {
      deleteMutation.mutate({ id: postId }, {
        onSuccess: () => {
          window.history.back();
        }
      });
    }
  };

  if (isPostLoading) {
    return (
      <div className="flex-1 p-4 space-y-4 pt-16">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!post) {
    return <div className="p-4 text-center mt-20">Transmission lost or not found.</div>;
  }

  const isAuthor = post.author.username === currentUsername;

  return (
    <div className="flex-1 flex flex-col relative pb-16">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border p-4 flex justify-between items-center h-16">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="rounded-full shrink-0 -ml-2">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-bold truncate">Thread</h1>
        </div>
        {isAuthor && (
          <Button variant="ghost" size="icon" onClick={handleDelete} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        {/* Main Post - uses PostCard for styling consistency but slightly larger text maybe */}
        <div className="border-b-[3px] border-border bg-card/30">
          <PostCard post={post} />
        </div>

        {/* Reply input */}
        <div className="p-4 border-b border-border bg-background">
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-secondary shrink-0 border border-border" />
            <div className="flex-1 space-y-3">
              <Textarea 
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="Append to thread..."
                className="min-h-[80px] resize-none bg-secondary/50 border-transparent focus-visible:ring-1 focus-visible:ring-primary"
              />
              <div className="flex justify-end">
                <Button 
                  size="sm" 
                  onClick={handleReply} 
                  disabled={!content.trim() || replyMutation.isPending}
                  className="bg-primary hover:bg-primary/90 rounded-full px-6"
                >
                  <Send className="w-3.5 h-3.5 mr-2" /> Reply
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Replies list */}
        <div className="divide-y divide-border">
          {isRepliesLoading ? (
            <div className="p-4 space-y-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : replies?.length ? (
            replies.map(reply => (
              <div key={reply.id} className="pl-6 border-l-2 border-border/30 ml-4">
                <PostCard post={reply} />
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No replies yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}