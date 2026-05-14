import { useState, useRef, useEffect } from "react";
import { useRoute } from "wouter";
import { 
  useGetMessages, 
  useSendMessage,
  getGetMessagesQueryKey,
  useGetConversations
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { formatDistanceToNow } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Send } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function ConversationPage() {
  const [, params] = useRoute("/messages/:id");
  const convId = params?.id || "";
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  const currentUserId = user?.id;
  const currentUsername = user?.user_metadata?.username || user?.email?.split('@')[0];

  const { data: conversations } = useGetConversations();
  const conversation = conversations?.find(c => c.id === convId);
  const otherUser = conversation?.participants.find(p => p.username !== currentUsername) || conversation?.participants[0];

  const { data: messages, isLoading } = useGetMessages(convId, {
    query: { enabled: !!convId, queryKey: getGetMessagesQueryKey(convId), refetchInterval: 3000 }
  });

  const sendMutation = useSendMessage();
  const [content, setContent] = useState("");

  // Scroll to bottom when messages load
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    
    // Optimistic send visually if we want, but simple invalidation works too
    sendMutation.mutate({ id: convId, data: { content: content.trim() } }, {
      onSuccess: () => {
        setContent("");
        queryClient.invalidateQueries({ queryKey: getGetMessagesQueryKey(convId) });
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      }
    });
  };

  return (
    <div className="flex-1 flex flex-col relative h-[100dvh]">
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border p-3 flex items-center gap-3 h-14">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()} className="shrink-0 -ml-2">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-full bg-secondary overflow-hidden shrink-0 border border-border">
            {otherUser?.avatarUrl ? (
              <img src={otherUser.avatarUrl} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-bold">
                {otherUser?.username[0]?.toUpperCase() || "?"}
              </div>
            )}
          </div>
          <div className="truncate">
            <div className="font-semibold text-sm truncate">{otherUser?.displayName || otherUser?.username || "Unknown"}</div>
            <div className="text-[10px] text-primary tracking-widest uppercase">Secure Channel</div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-2/3 rounded-tr-xl rounded-bl-xl rounded-br-xl" />
            <Skeleton className="h-16 w-3/4 rounded-tl-xl rounded-bl-xl rounded-br-xl ml-auto" />
          </div>
        ) : messages?.length ? (
          <>
            <div className="text-center text-xs text-muted-foreground/50 py-4 font-mono uppercase tracking-widest">
              End-to-End Encrypted
            </div>
            {messages.map((msg, i) => {
              const isMine = msg.senderId === currentUserId;
              const showTime = i === 0 || new Date(msg.createdAt).getTime() - new Date(messages[i-1].createdAt).getTime() > 5 * 60000;
              
              return (
                <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  {showTime && (
                    <span className="text-[10px] text-muted-foreground mb-1 px-1">
                      {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                    </span>
                  )}
                  <div 
                    className={`max-w-[85%] px-4 py-2.5 text-sm ${
                      isMine 
                        ? 'bg-primary text-primary-foreground rounded-tl-2xl rounded-tr-sm rounded-bl-2xl rounded-br-2xl shadow-[0_2px_10px_rgba(0,255,128,0.25)]' 
                        : 'bg-secondary text-secondary-foreground rounded-tl-sm rounded-tr-2xl rounded-bl-2xl rounded-br-2xl border border-border'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} className="h-1" />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm h-full pt-20">
            Channel empty. Send a packet.
          </div>
        )}
      </div>

      <div className="p-3 bg-background border-t border-border mt-auto">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <Input 
            value={content} 
            onChange={e => setContent(e.target.value)} 
            placeholder="Transmit data..." 
            className="flex-1 bg-secondary border-transparent focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary rounded-full px-4"
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={!content.trim() || sendMutation.isPending}
            className="rounded-full bg-primary hover:bg-primary/90 shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}