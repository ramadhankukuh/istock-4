import AuthHeader from "./auth-header";
import AuthVisual from "./auth-visual";

// Kerangka bersama halaman auth: header + panel kiri (desktop) + kolom form.
// Server component; halaman di dalamnya boleh client component.
export default function AuthSplitLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <AuthHeader />
      <div className="grid flex-1 lg:grid-cols-2">
        <AuthVisual />
        <main className="flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[380px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
