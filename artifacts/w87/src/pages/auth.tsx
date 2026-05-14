import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, User, Mail, Lock, AtSign, Upload, X } from "lucide-react";

type Tab = "connect" | "initialize";

function UnderlineInput({
  icon: Icon,
  type = "text",
  placeholder,
  value,
  onChange,
  required = false,
  autoComplete,
}: {
  icon: React.ElementType;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <div className="relative">
      <Icon className="absolute left-0 top-1/2 -translate-y-1/2 w-5 h-5 text-white/50" />
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        autoComplete={autoComplete}
        className="w-full bg-transparent border-b border-white/20 py-3 pl-8 pr-4 text-white placeholder:text-white/30 focus:border-white focus:outline-none transition-colors duration-300 text-sm"
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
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
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<Tab>("connect");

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

  // Redirect to home as soon as a valid session is detected (covers
  // password login, Google OAuth callback, and email confirmation links).
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setLocation("/");
        return;
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED")) {
        setLocation("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [setLocation]);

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

  const uploadAvatarToSupabase = async (userId: string): Promise<string | null> => {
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
          "Avatar upload failed: the 'avatars' storage bucket doesn't exist. Please create it in the Supabase dashboard."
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
      // Use only the hostname (no port) so it matches Supabase's allowed redirect URLs.
      // On Replit the preview is proxied — the public URL never has a port.
      const redirectOrigin = window.location.hostname === "localhost"
        ? window.location.origin
        : `${window.location.protocol}//${window.location.hostname}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${redirectOrigin}/`,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (activeTab === "connect") {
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
            },
            emailRedirectTo: window.location.hostname === "localhost"
                ? `${window.location.origin}/`
                : `${window.location.protocol}//${window.location.hostname}/`,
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
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center gap-10 w-full max-w-md">

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="logo-glow"
        >
          <h1 className="text-8xl font-bold tracking-tighter text-white select-none">
            W87
          </h1>
        </motion.div>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          className="text-white/40 text-sm tracking-[0.2em] uppercase font-light -mt-6"
        >
          by ALEX MONTANA
        </motion.p>

        {/* Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6, ease: "easeOut" }}
          className="w-full"
        >
          <div className="relative rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8">

            {/* Tabs */}
            <div className="flex mb-8 border-b border-white/10">
              <button
                type="button"
                onClick={() => setActiveTab("connect")}
                className={`flex-1 pb-4 text-sm font-medium tracking-wider uppercase transition-all duration-300 ${
                  activeTab === "connect"
                    ? "text-white border-b-2 border-white -mb-[1px]"
                    : "text-white/40 hover:text-white/60"
                }`}
              >
                Connect
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("initialize")}
                className={`flex-1 pb-4 text-sm font-medium tracking-wider uppercase transition-all duration-300 ${
                  activeTab === "initialize"
                    ? "text-white border-b-2 border-white -mb-[1px]"
                    : "text-white/40 hover:text-white/60"
                }`}
              >
                Registration
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait">
                {activeTab === "initialize" && (
                  <motion.div
                    key="reg-fields"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6 overflow-hidden"
                  >
                    <UnderlineInput
                      icon={AtSign}
                      placeholder="@username"
                      value={username}
                      onChange={setUsername}
                      required
                      autoComplete="username"
                    />
                    <UnderlineInput
                      icon={User}
                      placeholder="Display name"
                      value={displayName}
                      onChange={setDisplayName}
                      autoComplete="name"
                    />
                    {/* Avatar upload */}
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarSelect}
                        className="hidden"
                      />
                      {avatarPreview ? (
                        <div className="relative w-fit">
                          <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/20">
                            <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                          </div>
                          <button
                            type="button"
                            onClick={clearAvatar}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/40 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-2 text-sm text-white/30 hover:text-white/60 transition-colors duration-300 border-b border-white/20 py-3 w-full"
                        >
                          <Upload className="w-5 h-5" />
                          Upload avatar (optional)
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <UnderlineInput
                icon={Mail}
                type="email"
                placeholder="Email"
                value={email}
                onChange={setEmail}
                required
                autoComplete="email"
              />

              <UnderlineInput
                icon={Lock}
                type="password"
                placeholder="Password"
                value={password}
                onChange={setPassword}
                required
                autoComplete={activeTab === "connect" ? "current-password" : "new-password"}
              />

              {/* Submit Button */}
              <motion.button
                type="submit"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                disabled={loading || uploadingAvatar}
                className="w-full mt-2 py-3 px-6 bg-white text-black font-semibold rounded-full hover:bg-white/90 transition-colors duration-300 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading || uploadingAvatar ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : activeTab === "connect" ? (
                  "Connect"
                ) : (
                  "Register"
                )}
              </motion.button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-4 mt-8">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-white/30 text-xs uppercase tracking-wider">or</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {/* Google Auth Button */}
            <motion.button
              type="button"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full mt-6 py-3 px-6 bg-transparent border border-white/20 text-white font-medium rounded-full hover:bg-white/5 hover:border-white/40 transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-white/50" />
              ) : (
                <GoogleIcon />
              )}
              Continue with Google
            </motion.button>

            {/* Forgot credentials */}
            {activeTab === "connect" && (
              <p className="mt-6 text-center text-sm text-white/40">
                <button
                  type="button"
                  className="hover:text-white/60 transition-colors duration-300"
                  onClick={() => toast({ title: "Password reset", description: "Coming soon." })}
                >
                  Forgot credentials?
                </button>
              </p>
            )}
          </div>
        </motion.div>

        {/* Status Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="flex items-center gap-2 text-xs font-mono text-white/40"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="tracking-wider uppercase">System Status: Online</span>
        </motion.div>
      </div>
    </div>
  );
}
