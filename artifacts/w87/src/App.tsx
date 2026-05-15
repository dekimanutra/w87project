import React, { useState } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/use-auth";
import { BottomNav } from "@/components/bottom-nav";
import { Composer } from "@/components/composer";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { getAuthToken } from "@/lib/auth-token";

// Wire up the Bearer token so every API call includes Authorization header
// getAuthToken() reads from a module-level variable kept in sync with
// onAuthStateChange — never blocks, never returns stale null
setAuthTokenGetter(() => getAuthToken());

// Pages
import AuthPage from "@/pages/auth";
import HomePage from "@/pages/home";
import ProfilePage from "@/pages/profile";
import NotificationsPage from "@/pages/notifications";
import MessagesPage from "@/pages/messages";
import ConversationPage from "@/pages/conversation";
import PostDetailPage from "@/pages/post-detail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const [composeOpen, setComposeOpen] = useState(false);

  React.useEffect(() => {
    if (!loading && !user) setLocation("/auth");
  }, [user, loading, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-7 h-7 border-t-2 border-foreground/40 rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return null;

  const displayName =
    user.user_metadata?.displayName ||
    user.user_metadata?.username ||
    user.email?.split("@")[0] ||
    "You";
  const avatarUrl = user.user_metadata?.avatarUrl || null;

  return (
    <>
      <Route {...rest} component={Component} />
      <BottomNav onCompose={() => setComposeOpen(true)} />
      <Composer
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        displayName={displayName}
        avatarUrl={avatarUrl}
      />
    </>
  );
}

function Router() {
  return (
    <div className="max-w-[480px] mx-auto w-full min-h-[100dvh] bg-background text-foreground flex flex-col relative overflow-x-hidden">
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <ProtectedRoute path="/" component={HomePage} />
        <ProtectedRoute path="/profile/:username" component={ProfilePage} />
        <ProtectedRoute path="/notifications" component={NotificationsPage} />
        <ProtectedRoute path="/messages" component={MessagesPage} />
        <ProtectedRoute path="/messages/:id" component={ConversationPage} />
        <ProtectedRoute path="/post/:id" component={PostDetailPage} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
