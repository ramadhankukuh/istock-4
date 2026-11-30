import { redirect } from "next/navigation";
import ResetPasswordPage from "@/modules/auth/components/reset-password-page";

// Link lama (`?token=`) dialihkan ke format path baru.
export default async function ResetPasswordRoute({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  if (typeof token === "string" && token) {
    redirect(`/reset-password/${encodeURIComponent(token)}`);
  }
  return <ResetPasswordPage token={null} />;
}
