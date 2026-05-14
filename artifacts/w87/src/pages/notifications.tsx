import { useEffect } from "react";
import { Link } from "wouter";
import { 
  useGetNotifications, 
  useMarkNotificationsRead,
  getGetNotificationsQueryKey,
  getGetUnreadCountQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Heart, MessageSquare, UserPlus, AtSign, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function NotificationsPage() {
  const { data: notificationsData, isLoading } = useGetNotifications();
  const markReadMutation = useMarkNotificationsRead();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Mark as read when opening page
    if (notificationsData?.notifications?.some((n: any) => !n.isRead)) {
      markReadMutation.mutate(undefined, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetUnreadCountQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() });
        }
      });
    }
  }, [notificationsData, markReadMutation, queryClient]);

  const notifications = notificationsData?.notifications || [];

  return (
    <div className="flex-1 flex flex-col relative pb-16">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border p-4 flex justify-between items-center h-16">
        <h1 className="text-xl font-bold tracking-tight">Alerts</h1>
        {notifications.some((n: any) => !n.isRead) && (
          <Button variant="ghost" size="sm" className="text-primary text-xs" onClick={() => markReadMutation.mutate()}>
            <CheckCheck className="w-4 h-4 mr-1" /> Mark All Read
          </Button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex gap-3 items-start"><Skeleton className="w-8 h-8 rounded-full" /><div className="flex-1"><Skeleton className="h-4 w-3/4 mb-2" /><Skeleton className="h-10 w-full" /></div></div>
            ))}
          </div>
        ) : notifications.length > 0 ? (
          <div className="divide-y divide-border">
            {notifications.map((notif: any) => {
              let Icon = Heart;
              let iconColor = "text-accent drop-shadow-[0_0_5px_rgba(59,130,246,0.5)]";
              let actionText = "liked your post";
              let link = `/post/${notif.post?.id}`;

              if (notif.type === 'reply') {
                Icon = MessageSquare;
                iconColor = "text-primary";
                actionText = "replied to your post";
              } else if (notif.type === 'follow') {
                Icon = UserPlus;
                iconColor = "text-green-500";
                actionText = "followed you";
                link = `/profile/${notif.actor.username}`;
              } else if (notif.type === 'mention') {
                Icon = AtSign;
                iconColor = "text-purple-500";
                actionText = "mentioned you";
              }

              return (
                <Link key={notif.id} href={link} className={`block p-4 hover:bg-card/50 transition-colors ${!notif.isRead ? 'bg-primary/5' : ''}`}>
                  <div className="flex gap-3">
                    <div className="shrink-0 pt-1">
                      <Icon className={`w-5 h-5 ${iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 rounded-full bg-secondary overflow-hidden shrink-0">
                          {notif.actor.avatarUrl ? (
                            <img src={notif.actor.avatarUrl} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-bold">
                              {notif.actor.username[0].toUpperCase()}
                            </div>
                          )}
                        </div>
                        <span className="font-semibold text-sm">{notif.actor.displayName || notif.actor.username}</span>
                        <span className="text-muted-foreground text-sm">{actionText}</span>
                      </div>
                      
                      {notif.post?.content && (
                        <p className="text-muted-foreground text-sm line-clamp-2 mt-2 pl-8 border-l-2 border-border/50 ml-1">
                          {notif.post.content}
                        </p>
                      )}
                      
                      <div className="text-xs text-muted-foreground/60 mt-2">
                        {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-muted-foreground h-64 text-sm">
            <p>No new alerts in the system.</p>
          </div>
        )}
      </div>
    </div>
  );
}