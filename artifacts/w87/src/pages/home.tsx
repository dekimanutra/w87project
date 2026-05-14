import { useState, useRef } from "react";
import { useGetFeed, useCreatePost, getGetFeedQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Home() {
  const [content, setContent] = useState("");
  const { data: feedData, isLoading } = useGetFeed();
  const createPost = useCreatePost();
  const queryClient = useQueryClient();
  const [isComposing, setIsComposing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const posts = feedData?.posts || [];

  const handlePost = () => {
    if (!content.trim()) return;
    createPost.mutate({ data: { content } }, {
      onSuccess: () => {
        setContent("");
        setIsComposing(false);
        queryClient.invalidateQueries({ queryKey: getGetFeedQueryKey() });
      }
    });
  };

  return (
    <div className="flex-1 flex flex-col relative pb-16">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold tracking-tight">Feed</h1>
        <Button 
          size="sm" 
          variant="outline" 
          className="border-primary/50 text-primary hover:bg-primary/20"
          onClick={() => {
            setIsComposing(true);
            setTimeout(() => textareaRef.current?.focus(), 100);
          }}
          data-testid="button-compose"
        >
          Compose
        </Button>
      </header>

      <AnimatePresence>
        {isComposing && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-border bg-card p-4 overflow-hidden"
          >
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Broadcast to network..."
              className="min-h-[100px] bg-background border-border resize-none mb-3"
              data-testid="input-post-content"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setIsComposing(false)}>Cancel</Button>
              <Button 
                size="sm" 
                onClick={handlePost} 
                disabled={!content.trim() || createPost.isPending}
                className="bg-primary hover:bg-primary/90 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                data-testid="button-submit-post"
              >
                {createPost.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Send className="w-4 h-4 mr-2" /> Broadcast</>}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 space-y-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-3">
                <Skeleton className="w-10 h-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length > 0 ? (
          <div className="divide-y divide-border">
            {posts.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-muted-foreground h-64">
            <p>No transmissions found.</p>
          </div>
        )}
      </div>
    </div>
  );
}