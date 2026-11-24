"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  LogOut,
  Shield,
  FileText,
  ExternalLink,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/providers/theme-provider";
import { ThemeToggleButton } from "@/components/ui/theme-toggle-button";
import GoogleIcon from "@/components/icons/google-icon";
import { authClient } from "@/lib/auth-client";
import { useModalBehavior } from "@/hooks/use-modal-behavior";

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");
}

export function ProfileDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: session } = authClient.useSession();
  const { theme } = useTheme();
  const panelRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const isAuthenticated = !!session?.user;
  const user = session?.user;
  const initials = getInitials(user?.name);

  const handleGoogleSignIn = () => {
    authClient.signIn.social({
      provider: "google",
      callbackURL: window.location.pathname,
    });
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    onClose();
    router.push("/");
  };

  useModalBehavior(open, onClose, { lockScroll: false });

  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const timeoutId = setTimeout(() => {
      document.addEventListener("mousedown", handler);
    }, 0);
    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("mousedown", handler);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop — no blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/20"
            onClick={onClose}
          />

          {/* Panel — mobile: full screen slide from left | desktop: centered card */}
          <motion.div
            ref={panelRef}
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed inset-y-0 left-0 z-50 w-full max-w-md overflow-y-auto border-r border-(--border) bg-(--background) p-6 shadow-(--shadow) sm:rounded-r-3xl"
          >
            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="mb-4 flex h-8 w-8 items-center justify-center rounded-full border border-(--border) bg-(--surface-strong) text-muted transition hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-6">
              {isAuthenticated ? (
                <div className="flex flex-col items-center gap-2">
                  {user?.image ? (
                    // eslint-disable-next-line @next/next/no-img-element -- avatar eksternal (Google), ukuran kecil & sudah terkualifikasi
                    <img
                      src={user.image}
                      alt={user?.name ?? "Profile"}
                      className="h-16 w-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-(--accent) text-lg font-bold text-white">
                      {initials}
                    </div>
                  )}
                  <h2 className="text-lg font-semibold">
                    {user?.name ?? "User"}
                  </h2>
                  <p className="text-sm text-muted">{user?.email}</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-(--border) bg-(--surface-strong) p-5">
                  {/* Guest profile header */}
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-(--foreground)/10">
                      <User className="h-5 w-5 text-(--foreground)" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground">
                        You&apos;re browsing in guest mode
                      </p>
                      <p className="text-xs text-muted">
                        Sign in to sync watchlist &amp; portfolio
                      </p>
                    </div>
                  </div>

                  {/* Login button */}
                  <Button
                    className="w-full gap-3 py-2.5 text-sm"
                    onClick={handleGoogleSignIn}
                  >
                    <GoogleIcon className="h-5 w-5 shrink-0" />
                    <span>Login dengan Google</span>
                  </Button>
                  <p className="mt-3 text-center text-[11px] text-muted">
                    atau{" "}
                    <Link
                      href={`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`}
                      onClick={onClose}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      masuk dengan email
                    </Link>
                  </p>
                  <p className="mt-2 text-center text-[11px] text-muted">
                    Dengan sign in, kamu setuju dengan{" "}
                    <Link
                      href="/syarat-ketentuan"
                      onClick={onClose}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      Syarat &amp; Ketentuan
                    </Link>{" "}
                    dan{" "}
                    <Link
                      href="/kebijakan-privasi"
                      onClick={onClose}
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      Kebijakan Privasi
                    </Link>{" "}
                    kami.
                  </p>
                </div>
              )}

              {/* Appearance */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">
                  Appearance
                </p>
              <div className="rounded-2xl border border-(--border) bg-(--surface-strong) p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Tema</p>
                    <p className="text-xs text-muted">
                      {theme === "dark" ? "Mode gelap" : "Mode terang"}
                    </p>
                  </div>
                  <ThemeToggleButton className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-(--border) bg-(--surface) transition hover:bg-(--surface-strong)" />
                </div>
              </div>
              </div>

              {/* Data & Privasi */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">
                  Data &amp; Privasi
                </p>
                <Link
                  href="/syarat-ketentuan"
                  onClick={onClose}
                  className="focus-ring flex items-center justify-between rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm transition hover:bg-(--surface)"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-(--accent)" />
                    <span className="font-medium">Syarat dan Ketentuan</span>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted" />
                </Link>
                <Link
                  href="/kebijakan-privasi"
                  onClick={onClose}
                  className="focus-ring flex items-center justify-between rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm transition hover:bg-(--surface)"
                >
                  <div className="flex items-center gap-3">
                    <Shield className="h-4 w-4 text-(--accent)" />
                    <span className="font-medium">Kebijakan Privasi</span>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted" />
                </Link>
              </div>

              {isAuthenticated && (
                <div className="flex justify-center">
                  <Button variant="outline" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
