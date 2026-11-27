import AuthVisual from "./auth-visual";

// Kerangka bersama halaman auth: panel kiri (desktop) + kolom form.
// Server component; halaman di dalamnya boleh client component.
export default function AuthSplitLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <AuthVisual />
      <main className="flex items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-[380px]">{children}</div>
      </main>
    </div>
  );
}
