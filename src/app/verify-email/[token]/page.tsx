import type { Metadata } from "next";
import VerifyEmailPage from "@/modules/auth/components/verify-email-page";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function VerifyEmailRoute({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <VerifyEmailPage token={token} />;
}
