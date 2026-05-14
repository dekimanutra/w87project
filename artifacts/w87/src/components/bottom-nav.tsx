import { Link, useLocation } from "wouter";
import { Home, Bell, MessageSquare, User } from "lucide-react";
import { useGetUnreadCount } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";

export function BottomNav() {
  const [location] = useLocation();
  const { user } = useAuth();
  
  // Use the generated hook correctly
  const { data: unreadData } = useGetUnreadCount();
  const unreadCount = unreadData?.count || 0;

  const currentUsername = user?.user_metadata?.username || user?.email?.split('@')[0] || "me";

  const tabs = [
    { path: "/", icon: Home, label: "Home", id: "home" },
    { path: "/notifications", icon: Bell, label: "Notifications", badge: unreadCount, id: "notifications" },
    { path: "/messages", icon: MessageSquare, label: "Messages", id: "messages" },
    { path: `/profile/${currentUsername}`, icon: User, label: "Profile", id: "profile" }
  ];

  return (
    <nav className="sticky bottom-0 w-full bg-background/80 backdrop-blur-lg border-t border-border z-50">
      <div className="flex justify-around items-center h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.path === "/" ? location === "/" : location.startsWith(tab.path.split('/')[1] ? `/${tab.path.split('/')[1]}` : tab.path);
          
          return (
            <Link key={tab.path} href={tab.path} className="flex-1 flex flex-col items-center justify-center gap-1 relative py-2" data-testid={`nav-${tab.id}`}>
              <div className="relative">
                <Icon 
                  className={`w-6 h-6 transition-all duration-300 ${isActive ? 'text-primary drop-shadow-[0_0_8px_rgba(59,130,246,0.8)] scale-110' : 'text-muted-foreground'}`} 
                />
                {tab.badge ? (
                  <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                ) : null}
              </div>
              {isActive && (
                <span className="absolute bottom-0 w-8 h-1 bg-primary rounded-t-full shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}