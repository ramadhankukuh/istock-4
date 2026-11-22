import { Shield } from "lucide-react";
import LegalPage from "@/modules/legal/components/legal-page";
import { privacyPolicySections } from "@/modules/legal/data/privacy-policy";

export default function KebijakanPrivasiPage() {
  return <LegalPage title="Kebijakan Privasi" icon={Shield} sections={privacyPolicySections} />;
}
