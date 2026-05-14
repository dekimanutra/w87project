import { Link, useLocation } from "wouter";
import { Home, Bell, MessageSquare, User } from "lucide-react";
import { useGetUnreadCount } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";

export function BottomNav() {
  const [location] = useLocation();
  const { user } = useAuth();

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
    <nav className="fixed bottom-0 left-0 right-0 z-50 max-w-[480px] mx-auto">
      <div className="mx-3 mb-3 rounded-2xl border border-border/40 bg-black/70 backdrop-blur-xl shadow-[0_-4px_20px_rgba(0,0,0,0.5)] overflow-hidden">
        <div className="flex justify-around items-center h-14">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.path === "/"
              ? location === "/"
              : location.startsWith(tab.path.split('/')[1] ? `/${tab.path.split('/')[1]}` : tab.path);

            return (
              <Link
                key={tab.path}
                href={tab.path}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 relative py-2"
                data-testid={`nav-${tab.id}`}
              >
                <div className="relative">
                  <Icon
                    className={`w-5 h-5 transition-all duration-300 ${
                      isActive
                        ? "text-primary drop-shadow-[0_0_10px_rgba(0,255,128,0.7)] scale-110"
                        : "text-muted-foreground/70 hover:text-muted-foreground"
                    }`}
                  />
                  {tab.badge ? (
                    <span className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground text-[9px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
                      {tab.badge > 99 ? "99+" : tab.badge}
                    </span>
                  ) : null}
                </div>
                <span className={`text-[9px] font-medium tracking-wide transition-colors ${isActive ? "text-primary" : "text-muted-foreground/50"}`}>
                  {tab.label}
                </span>
                {isActive && (
                  <span className="absolute bottom-0.5 w-5 h-0.5 bg-primary rounded-full shadow-[0_0_8px_rgba(0,255,128,0.8)]" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}