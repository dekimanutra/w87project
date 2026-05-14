import { useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, User, Mail, Lock, AtSign, Upload, X } from "lucide-react";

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
      <Label
        htmlFor={id}
        className="text-xs uppercase tracking-wider text-muted-foreground"
      >
        {label}
      </Label>
      <div className="relative">
        <FieldIcon icon={icon} />
        <Input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          className={inputClass}
          placeholder={placeholder}
          autoComplete={
            type === "password"
              ? "current-password"
              : id === "email"
                ? "email"
                : undefined
          }
        />
      </div>
      {hint && (
        <p className="text-xs text-muted-foreground/60 pl-1">{hint}</p>
      )}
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

  // Avatar upload state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const toggle = (toLogin: boolean) => {
    setDirection(toLogin ? -1 : 1);
    setIsLogin(toLogin);
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please select an image file", variant: "destructive" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Image must be under 2MB", variant: "destructive" });
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const clearAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadAvatarToSupabase = async (
    userId: string
  ): Promise<string | null> => {
    if (!avatarFile) return null;
    setUploadingAvatar(true);
    const ext = avatarFile.name.split(".").pop() || "png";
    const path = `${userId}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, avatarFile, { upsert: true });

    if (uploadError) {
      // If bucket doesn't exist, show a helpful message
      if (uploadError.message?.toLowerCase().includes("bucket")) {
        throw new Error(
          "Avatar upload failed: the 'avatars' storage bucket doesn't exist in your Supabase project. Please create it in the Supabase dashboard, or skip the avatar for now."
        );
      }
      throw uploadError;
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setUploadingAvatar(false);
    return data.publicUrl;
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else {
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
          throw new Error(
            "Username must be 3\u201320 characters: letters, numbers, or underscores only."
          );
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username.toLowerCase(),
              displayName: displayName.trim() || username,
            },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;

        if (data.session && data.user) {
          // Upload avatar if selected
          let avatarUrl: string | null = null;
          if (avatarFile) {
            try {
              avatarUrl = await uploadAvatarToSupabase(data.user.id);
            } catch (uploadErr: any) {
              toast({
                title: "Avatar upload failed",
                description: uploadErr.message,
                variant: "destructive",
              });
            }
          }

          const res = await fetch("/api/users/register", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${data.session.access_token}`,
            },
            body: JSON.stringify({
              id: data.user.id,
              username: username.toLowerCase(),
              displayName: displayName.trim() || username,
              avatarUrl: avatarUrl || undefined,
            }),
          });

          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || "Registration failed.");
          }
        } else {
          toast({
            title: "Almost there",
            description:
              "Check your email to confirm your account, then log in.",
          });
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(0,255,128,0.06),transparent)]" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm relative z-10"
      >
        <div className="text-center mb-8 space-y-1">
          <h1 className="text-5xl font-black tracking-tight text-primary drop-shadow-[0_0_20px_rgba(0,255,128,0.6)]">
            W87
          </h1>
          <p className="text-muted-foreground text-xs tracking-[0.25em] uppercase">
            {isLogin ? "Welcome Back" : "Create Account"}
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
              Log In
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
              Sign Up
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
                        placeholder="your_name"
                        value={username}
                        onChange={setUsername}
                        required
                        hint="3\u201320 chars, a\u2013z 0\u20139 _"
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
                  label="Email"
                  icon={Mail}
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={setEmail}
                  required
                />

                <Field
                  id="password"
                  label="Password"
                  icon={Lock}
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={setPassword}
                  required
                />

                {!isLogin && (
                  <div className="space-y-1.5">
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                      Avatar
                    </Label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarSelect}
                      className="hidden"
                    />
                    {avatarPreview ? (
                      <div className="relative w-fit">
                        <div className="w-16 h-16 rounded-xl overflow-hidden border border-border">
                          <img
                            src={avatarPreview}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={clearAvatar}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-sm text-muted-foreground"
                      >
                        <Upload className="w-4 h-4" />
                        Choose an image
                      </button>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-2 shadow-[0_0_20px_rgba(0,255,128,0.25)] transition-all font-semibold tracking-wide"
                  disabled={loading || uploadingAvatar}
                >
                  {loading || uploadingAvatar ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isLogin ? (
                    "Log In"
                  ) : (
                    "Create Account"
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
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => toggle(true)}
                className="text-primary/80 hover:text-primary underline underline-offset-2 transition-colors"
              >
                Log in
              </button>
            </>
          )}
        </p>
      </motion.div>
    </div>
  );
}
