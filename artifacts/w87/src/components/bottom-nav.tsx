import { Link, useLocation } from "wouter";
import { Home, Bell, Plus, MessageSquare, User } from "lucide-react";
import { useGetUnreadCount } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { motion, AnimatePresence } from "framer-motion";

interface BottomNavProps {
  onCompose?: () => void;
}

export function BottomNav({ onCompose }: BottomNavProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  const { data: unreadData } = useGetUnreadCount();
  const unreadCount = unreadData?.count || 0;

  const currentUsername = (
    user?.user_metadata?.username || user?.email?.split("@")[0] || "me"
  ).toLowerCase();

  const isActive = (path: string) =>
    path === "/" ? location === "/" : location.startsWith("/" + path.split("/")[1]);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 max-w-[480px] mx-auto"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="bg-black/90 backdrop-blur-xl border-t border-border flex items-center justify-around px-3 py-2">
        <NavLink path="/" active={isActive("/")} icon={Home} label="Home" />

        <NavLinkBadge
          path="/notifications"
          active={isActive("/notifications")}
          icon={Bell}
          label="Alerts"
          badge={unreadCount}
        />

        {/* Center compose button */}
        <motion.button
          onClick={onCompose}
          aria-label="Create post"
          data-testid="nav-compose"
          className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center shadow-[0_0_24px_rgba(255,255,255,0.12)] hover:shadow-[0_0_32px_rgba(255,255,255,0.2)] transition-shadow"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
        >
          <Plus className="w-5 h-5" strokeWidth={2.5} />
        </motion.button>

        <NavLink path="/messages" active={isActive("/messages")} icon={MessageSquare} label="DMs" />

        <NavLink
          path={`/profile/${currentUsername}`}
          active={isActive(`/profile/${currentUsername}`)}
          icon={User}
          label="Profile"
        />
      </div>
    </nav>
  );
}

function NavLink({
  path,
  active,
  icon: Icon,
  label,
}: {
  path: string;
  active: boolean;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <Link
      href={path}
      className="relative flex flex-col items-center justify-center w-12 h-12"
      data-testid={`nav-${label.toLowerCase()}`}
    >
      <motion.div
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.88 }}
        className="flex flex-col items-center gap-1"
      >
        <Icon
          className={`w-6 h-6 transition-all duration-200 ${
            active ? "text-foreground" : "text-muted-foreground/60"
          }`}
          strokeWidth={active ? 2.5 : 2}
        />
        {active && (
          <motion.div
            layoutId="navDot"
            className="w-1 h-1 rounded-full bg-foreground"
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        )}
      </motion.div>
    </Link>
  );
}

function NavLinkBadge({
  path,
  active,
  icon: Icon,
  badge,
}: {
  path: string;
  active: boolean;
  icon: React.ElementType;
  label: string;
  badge: number;
}) {
  return (
    <Link
      href={path}
      className="relative flex flex-col items-center justify-center w-12 h-12"
      data-testid="nav-alerts"
    >
      <motion.div
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.88 }}
        className="flex flex-col items-center gap-1"
      >
        <div className="relative">
          <Icon
            className={`w-6 h-6 transition-all duration-200 ${
              active ? "text-foreground" : "text-muted-foreground/60"
            }`}
            strokeWidth={active ? 2.5 : 2}
          />
          <AnimatePresence>
            {badge > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                className="absolute -top-1.5 -right-1.5 bg-destructive text-white text-[9px] font-bold min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5"
              >
                {badge > 99 ? "99+" : badge}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {active && (
          <motion.div
            layoutId="navDot"
            className="w-1 h-1 rounded-full bg-foreground"
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
          />
        )}
      </motion.div>
    </Link>
  );
}
