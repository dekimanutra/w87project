import { useState } from "react";
import { Link, useLocation } from "wouter";
import { 
  useGetConversations, 
  useCreateConversation,
  getGetConversationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { formatDistanceToNow } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus, MessageSquare } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function MessagesPage() {
  const { data: conversations, isLoading } = useGetConversations();
  const createConvMutation = useCreateConversation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");

  const currentUsername = user?.user_metadata?.username || user?.email?.split('@')[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;
    
    createConvMutation.mutate({ data: { participantUsername: newUsername.trim() } }, {
      onSuccess: (conv) => {
        setIsNewOpen(false);
        setNewUsername("");
        queryClient.invalidateQueries({ queryKey: getGetConversationsQueryKey() });
        setLocation(`/messages/${conv.id}`);
      }
    });
  };

  return (
    <div className="flex-1 flex flex-col relative pb-16">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border p-4 flex justify-between items-center h-16">
        <h1 className="text-xl font-bold tracking-tight">Comms</h1>
        <Button variant="ghost" size="icon" onClick={() => setIsNewOpen(true)} className="text-primary">
          <Plus className="w-5 h-5" />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-3 items-center"><Skeleton className="w-12 h-12 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-full" /></div></div>
            ))}
          </div>
        ) : conversations?.length ? (
          <div className="divide-y divide-border">
            {conversations.map((conv) => {
              const otherUser = conv.participants.find(p => p.username !== currentUsername) || conv.participants[0];
              
              return (
                <Link key={conv.id} href={`/messages/${conv.id}`} className="block p-4 hover:bg-card/50 transition-colors">
                  <div className="flex gap-3 items-center">
                    <div className="w-12 h-12 rounded-full bg-secondary overflow-hidden shrink-0 border border-border">
                      {otherUser?.avatarUrl ? (
                        <img src={otherUser.avatarUrl} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm font-bold">
                          {otherUser?.username[0].toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-1">
                        <span className="font-semibold truncate">{otherUser?.displayName || otherUser?.username}</span>
                        {conv.lastMessage && (
                          <span className="text-xs text-muted-foreground shrink-0 ml-2">
                            {formatDistanceToNow(new Date(conv.lastMessage.createdAt || ''), { addSuffix: false })}
                          </span>
                        )}
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <p className={`text-sm truncate ${conv.unreadCount > 0 ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                          {conv.lastMessage?.content || "Channel established."}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-muted-foreground h-64 text-sm text-center">
            <MessageSquare className="w-8 h-8 mb-4 opacity-50" />
            <p>No active comm channels.</p>
            <Button variant="link" className="text-primary mt-2" onClick={() => setIsNewOpen(true)}>Initialize connection</Button>
          </div>
        )}
      </div>

      <Dialog open={isNewOpen} onOpenChange={setIsNewOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[350px]">
          <DialogHeader>
            <DialogTitle>New Connection</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 py-4">
            <Input 
              value={newUsername} 
              onChange={e => setNewUsername(e.target.value)} 
              placeholder="Target identifier (username)" 
              className="bg-background border-border font-mono text-sm"
              autoFocus
            />
            <Button type="submit" className="w-full bg-primary" disabled={createConvMutation.isPending || !newUsername.trim()}>
              Establish Channel
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}