import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, User, Mail, Lock, AtSign, Image } from "lucide-react";

const inputClass =
  "bg-background border-border focus-visible:ring-primary font-mono pl-9 text-sm";

function FieldIcon({ icon: Icon }: { icon: React.ElementType }) {
  return (
    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/60 pointer-events-none">
      <Icon className="w-4 h-4" />
    </span>
  );
}

function Field({
  id,
  label,
  icon,
  type = "text",
  placeholder,
  value,
  onChange,
  required = false,
  hint,
}: {
  id: string;
  label: string;
  icon: React.ElementType;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        <FieldIcon icon={icon} />
        <Input
          id={id}
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          required={required}
          className={inputClass}
          placeholder={placeholder}
          autoComplete={type === "password" ? "new-password" : undefined}
        />
      </div>
      {hint && <p className="text-xs text-muted-foreground/60 pl-1">{hint}</p>}
    </div>
  );
}

const slideVariants = {
  enterRight: { x: 40, opacity: 0 },
  enterLeft: { x: -40, opacity: 0 },
  center: { x: 0, opacity: 1 },
  exitLeft: { x: -40, opacity: 0 },
  exitRight: { x: 40, opacity: 0 },
};

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const toggle = (toLogin: boolean) => {
    setDirection(toLogin ? -1 : 1);
    setIsLogin(toLogin);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
          throw new Error("Username must be 3–20 characters: letters, numbers, or underscores only.");
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username.toLowerCase(),
              displayName: displayName.trim() || username,
              avatarUrl: avatarUrl.trim() || null,
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          const res = await fetch("/api/users/register", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${data.session.access_token}`,
            },
            body: JSON.stringify({
              id: data.user!.id,
              username: username.toLowerCase(),
              displayName: displayName.trim() || username,
              avatarUrl: avatarUrl.trim() || undefined,
            }),
          });

          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || "Registration failed.");
          }
        } else {
          toast({
            title: "Almost there",
            description: "Check your email to confirm your account, then log in.",
          });
        }
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(59,130,246,0.07),transparent)]" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm relative z-10"
      >
        <div className="text-center mb-8 space-y-1">
          <h1 className="text-5xl font-black tracking-tight text-primary drop-shadow-[0_0_20px_rgba(59,130,246,0.6)]">
            W87
          </h1>
          <p className="text-muted-foreground text-xs tracking-[0.25em] uppercase">
            {isLogin ? "System Initialization" : "Node Registration"}
          </p>
        </div>

        <div className="bg-card/60 rounded-2xl border border-border/60 backdrop-blur-md shadow-xl overflow-hidden">
          <div className="flex border-b border-border/60">
            <button
              type="button"
              onClick={() => toggle(true)}
              className={`flex-1 py-3 text-xs uppercase tracking-wider font-semibold transition-colors ${
                isLogin
                  ? "text-primary border-b-2 border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Authenticate
            </button>
            <button
              type="button"
              onClick={() => toggle(false)}
              className={`flex-1 py-3 text-xs uppercase tracking-wider font-semibold transition-colors ${
                !isLogin
                  ? "text-primary border-b-2 border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Register
            </button>
          </div>

          <div className="relative overflow-hidden">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.form
                key={isLogin ? "login" : "signup"}
                custom={direction}
                variants={slideVariants}
                initial={direction > 0 ? "enterRight" : "enterLeft"}
                animate="center"
                exit={direction > 0 ? "exitLeft" : "exitRight"}
                transition={{ duration: 0.28, ease: "easeInOut" }}
                onSubmit={handleAuth}
                className="p-6 space-y-4"
              >
                {!isLogin && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <Field
                        id="username"
                        label="Username"
                        icon={AtSign}
                        placeholder="node_id"
                        value={username}
                        onChange={setUsername}
                        required
                        hint="3–20 chars, a–z 0–9 _"
                      />
                      <Field
                        id="displayName"
                        label="Display Name"
                        icon={User}
                        placeholder="Your Name"
                        value={displayName}
                        onChange={setDisplayName}
                      />
                    </div>
                  </>
                )}

                <Field
                  id="email"
                  label="Identifier"
                  icon={Mail}
                  type="email"
                  placeholder="user@network.local"
                  value={email}
                  onChange={setEmail}
                  required
                />

                <Field
                  id="password"
                  label="Access Key"
                  icon={Lock}
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={setPassword}
                  required
                />

                {!isLogin && (
                  <Field
                    id="avatarUrl"
                    label="Avatar URL (optional)"
                    icon={Image}
                    placeholder="https://..."
                    value={avatarUrl}
                    onChange={setAvatarUrl}
                  />
                )}

                <Button
                  type="submit"
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-2 shadow-[0_0_20px_rgba(59,130,246,0.25)] transition-all font-semibold tracking-wide"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isLogin ? (
                    "Establish Connection"
                  ) : (
                    "Initialize Node"
                  )}
                </Button>
              </motion.form>
            </AnimatePresence>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground/50 mt-6">
          {isLogin ? (
            <>
              New here?{" "}
              <button
                type="button"
                onClick={() => toggle(false)}
                className="text-primary/80 hover:text-primary underline underline-offset-2 transition-colors"
              >
                Create a node
              </button>
            </>
          ) : (
            <>
              Already connected?{" "}
              <button
                type="button"
                onClick={() => toggle(true)}
                className="text-primary/80 hover:text-primary underline underline-offset-2 transition-colors"
              >
                Authenticate
              </button>
            </>
          )}
        </p>
      </motion.div>
    </div>
  );
}
