import { useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, User, Mail, Lock, AtSign, Upload, X } from "lucide-react";

const inputClass =
  "bg-white/5 border-white/10 focus-visible:ring-primary font-mono pl-9 text-sm placeholder:text-white/20 text-white";

function FieldIcon({ icon: Icon }: { icon: React.ElementType }) {
  return (
    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none">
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
        className="text-xs uppercase tracking-wider text-white/40"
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
        <p className="text-xs text-white/25 pl-1">{hint}</p>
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

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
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

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + (import.meta.env.BASE_URL || "/"),
        },
      });
      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Google sign-in failed",
        description: error.message,
        variant: "destructive",
      });
      setGoogleLoading(false);
    }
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
    <div className="flex-1 flex flex-col items-center justify-center p-6 bg-black relative overflow-hidden min-h-screen">
      {/* Animated background orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(0,255,128,0.12) 0%, transparent 70%)",
          }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(0,255,128,0.08) 0%, transparent 70%)",
          }}
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.5, 0.9, 0.5] }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2,
          }}
        />
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(0,255,128,0.05) 0%, transparent 70%)",
          }}
          animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.7, 0.3] }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 4,
          }}
        />

        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0,255,128,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,128,1) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Top scan line */}
        <motion.div
          className="absolute left-0 right-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(0,255,128,0.3), transparent)",
          }}
          animate={{ top: ["0%", "100%"] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        />

        {/* Bottom glow line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8 space-y-2">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <h1 className="text-6xl font-black tracking-tight text-primary drop-shadow-[0_0_30px_rgba(0,255,128,0.7)]">
              W87
            </h1>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="text-white/30 text-xs tracking-[0.3em] uppercase"
          >
            {isLogin ? "Welcome Back" : "Join the Network"}
          </motion.p>
        </div>

        {/* Glassmorphism card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="rounded-2xl border border-white/10 overflow-hidden"
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            boxShadow:
              "0 8px 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06), 0 0 0 1px rgba(0,255,128,0.06)",
          }}
        >
          {/* Tab switcher */}
          <div className="flex border-b border-white/[0.06]">
            <button
              type="button"
              onClick={() => toggle(true)}
              className={`flex-1 py-3.5 text-xs uppercase tracking-widest font-semibold transition-all duration-200 ${
                isLogin
                  ? "text-primary border-b-2 border-primary -mb-px"
                  : "text-white/30 hover:text-white/60"
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => toggle(false)}
              className={`flex-1 py-3.5 text-xs uppercase tracking-widest font-semibold transition-all duration-200 ${
                !isLogin
                  ? "text-primary border-b-2 border-primary -mb-px"
                  : "text-white/30 hover:text-white/60"
              }`}
            >
              Sign Up
            </button>
          </div>

          <div className="p-6 space-y-4">
            {/* Google OAuth button */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all duration-200 text-sm font-medium text-white/80 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backdropFilter: "blur(8px)",
              }}
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-white/50" />
              ) : (
                <GoogleIcon />
              )}
              <span>Continue with Google</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/[0.06]" />
              <span className="text-xs text-white/25 tracking-widest uppercase">
                or
              </span>
              <div className="flex-1 h-px bg-white/[0.06]" />
            </div>

            {/* Email/password form */}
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
                  className="space-y-4"
                >
                  {!isLogin && (
                    <div className="grid grid-cols-2 gap-3">
                      <Field
                        id="username"
                        label="Username"
                        icon={AtSign}
                        placeholder="your_name"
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
                      <Label className="text-xs uppercase tracking-wider text-white/40">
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
                          <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/10">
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
                          className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all text-sm text-white/30 hover:text-white/60"
                        >
                          <Upload className="w-4 h-4" />
                          Choose an image
                        </button>
                      )}
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full mt-2 font-semibold tracking-wide transition-all duration-200"
                    style={{
                      background: "hsl(150 100% 50%)",
                      color: "#000",
                      boxShadow:
                        "0 0 24px rgba(0,255,128,0.3), 0 0 48px rgba(0,255,128,0.1)",
                    }}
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
        </motion.div>

        {/* Toggle link */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center text-xs text-white/25 mt-6"
        >
          {isLogin ? (
            <>
              New here?{" "}
              <button
                type="button"
                onClick={() => toggle(false)}
                className="text-primary/70 hover:text-primary underline underline-offset-2 transition-colors"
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
                className="text-primary/70 hover:text-primary underline underline-offset-2 transition-colors"
              >
                Log in
              </button>
            </>
          )}
        </motion.p>
      </motion.div>
    </div>
  );
}
