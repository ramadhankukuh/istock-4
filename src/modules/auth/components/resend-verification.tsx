import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ResendVerification({
  cooldown,
  isSending,
  isCaptchaReady,
  onResend,
}: {
  cooldown: number;
  isSending: boolean;
  isCaptchaReady: boolean;
  onResend: () => void;
}) {
  if (cooldown > 0) {
    return (
      <p className="text-center text-xs text-muted">
        Kirim ulang tersedia dalam {cooldown} detik
      </p>
    );
  }
  return (
    <Button
      variant="outline"
      className="w-full py-3"
      onClick={onResend}
      disabled={isSending || !isCaptchaReady}
    >
      {isSending && <Loader2 className="h-4 w-4 animate-spin" />}
      Kirim ulang email verifikasi
    </Button>
  );
}
