import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: {
              username: email.split('@')[0],
              displayName: email.split('@')[0]
            }
          }
        });
        if (error) throw error;
        toast({ title: "Check your email to confirm sign up" });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm space-y-8 relative z-10"
      >
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-primary drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]">W87</h1>
          <p className="text-muted-foreground text-sm tracking-widest uppercase">System Initialization</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4 bg-card/50 p-6 rounded-xl border border-border backdrop-blur-sm">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-xs uppercase tracking-wider text-muted-foreground">Identifier</Label>
            <Input 
              id="email" 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
              className="bg-background border-border focus-visible:ring-primary font-mono"
              placeholder="user@network.local"
              data-testid="input-email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-xs uppercase tracking-wider text-muted-foreground">Access Key</Label>
            <Input 
              id="password" 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
              className="bg-background border-border focus-visible:ring-primary font-mono"
              placeholder="••••••••"
              data-testid="input-password"
            />
          </div>
          
          <Button 
            type="submit" 
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-4 shadow-[0_0_15px_rgba(59,130,246,0.3)] transition-all" 
            disabled={loading}
            data-testid="button-submit"
          >
            {loading ? "Authenticating..." : (isLogin ? "Establish Connection" : "Register Node")}
          </Button>
        </form>

        <div className="text-center">
          <button 
            type="button" 
            onClick={() => setIsLogin(!isLogin)} 
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
            data-testid="button-toggle-auth"
          >
            {isLogin ? "Initialize new node instead?" : "Already connected? Authenticate."}
          </button>
        </div>
      </motion.div>
    </div>
  );
}