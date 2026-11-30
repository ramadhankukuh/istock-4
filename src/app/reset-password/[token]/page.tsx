import type { Metadata } from "next";
import ResetPasswordPage from "@/modules/auth/components/reset-password-page";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ResetPasswordTokenRoute({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ResetPasswordPage token={token} />;
}
