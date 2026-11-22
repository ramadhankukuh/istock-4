import { FileText } from "lucide-react";
import LegalPage from "@/modules/legal/components/legal-page";
import { termsOfServiceSections } from "@/modules/legal/data/terms-of-service";

export default function SyaratKetentuanPage() {
  return <LegalPage title="Syarat dan Ketentuan" icon={FileText} sections={termsOfServiceSections} />;
}
