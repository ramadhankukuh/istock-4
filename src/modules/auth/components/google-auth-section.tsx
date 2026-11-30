import { Button } from "@/components/ui/button";
import GoogleIcon from "@/components/icons/google-icon";
import { authClient } from "@/lib/auth-client";

// Pemisah "atau" + tombol Google, dipakai halaman masuk & daftar.
export default function GoogleAuthSection({
  label,
  callbackUrl,
  disabled,
}: {
  label: string;
  callbackUrl: string;
  disabled: boolean;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-(--border)" />
        <span className="text-[11px] text-muted">atau</span>
        <div className="h-px flex-1 bg-(--border)" />
      </div>

      <Button
        variant="outline"
        className="w-full py-3"
        onClick={() =>
          authClient.signIn.social({
            provider: "google",
            callbackURL: callbackUrl,
          })
        }
        disabled={disabled}
      >
        <GoogleIcon className="h-5 w-5 shrink-0" />
        <span>{label}</span>
      </Button>
    </>
  );
}
