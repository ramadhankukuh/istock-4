import { SearchX } from "lucide-react";
import { PromptState } from "@/components/ui/prompt-state";

export default function NotFoundPage() {
  return (
    <section className="px-4 py-12">
      <PromptState
        icon={SearchX}
        titleAs="h1"
        title="Halaman tidak ditemukan"
        description="Error 404. Halaman yang kamu cari tidak ada atau sudah dipindahkan."
        actionHref="/"
        actionLabel="Kembali ke Home"
      />
    </section>
  );
}
