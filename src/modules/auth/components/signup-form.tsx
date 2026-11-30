"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  signUpSchema,
  type SignUpInput,
} from "@/modules/auth/lib/auth-schemas";
import { inputClasses, labelClasses } from "@/modules/auth/lib/form-classes";
import PasswordInput from "./password-input";
import TurnstileWidget from "./turnstile-widget";

type Props = {
  isSubmitting: boolean;
  isCaptchaReady: boolean;
  captchaKey: number;
  onCaptchaToken: (token: string) => void;
  onValidSubmit: (data: SignUpInput) => void;
  onInvalid: (message: string) => void;
};

export default function SignupForm({
  isSubmitting,
  isCaptchaReady,
  captchaKey,
  onCaptchaToken,
  onValidSubmit,
  onInvalid,
}: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isCaptchaReady) return;

    const parsed = signUpSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
      acceptedTerms,
    });
    if (!parsed.success) {
      onInvalid(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }
    onValidSubmit(parsed.data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="signup-name" className={labelClasses}>
          Nama Lengkap
        </label>
        <input
          id="signup-name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClasses}
          placeholder="Nama kamu"
        />
      </div>
      <div>
        <label htmlFor="signup-email" className={labelClasses}>
          Email
        </label>
        <input
          id="signup-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClasses}
          placeholder="nama@email.com"
        />
      </div>
      <PasswordInput
        id="signup-password"
        label="Password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        placeholder="Minimal 8 karakter"
      />
      <PasswordInput
        id="signup-confirm-password"
        label="Konfirmasi Password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        placeholder="Ulangi password"
      />
      <div className="flex items-start gap-2.5">
        <input
          id="signup-terms"
          type="checkbox"
          required
          checked={acceptedTerms}
          onChange={(e) => setAcceptedTerms(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-(--border) accent-(--accent)"
        />
        <label htmlFor="signup-terms" className="text-xs text-muted">
          Saya menyetujui{" "}
          <Link
            href="/syarat-ketentuan"
            className="font-medium underline underline-offset-2 hover:text-foreground"
          >
            Syarat dan Ketentuan
          </Link>{" "}
          dan{" "}
          <Link
            href="/kebijakan-privasi"
            className="font-medium underline underline-offset-2 hover:text-foreground"
          >
            Kebijakan Privasi
          </Link>
          .
        </label>
      </div>
      <TurnstileWidget key={captchaKey} onTokenChange={onCaptchaToken} />
      <Button
        type="submit"
        className="w-full py-3"
        disabled={isSubmitting || !isCaptchaReady}
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Buat akun
      </Button>
    </form>
  );
}
