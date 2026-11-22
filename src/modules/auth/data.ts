import { Eye, KeyRound, Shield } from "lucide-react";

export const securityPoints = [
  {
    icon: Shield,
    title: "Aman & terenkripsi",
    desc: "Login menggunakan OAuth 2.0 Google — password Google-mu tidak pernah dibaca atau disimpan oleh iStock.",
  },
  {
    icon: Eye,
    title: "Data minimal",
    desc: "Kami hanya membaca nama, email, dan foto profil. Tidak ada akses ke email, drive, atau data pribadi lainnya.",
  },
  {
    icon: KeyRound,
    title: "Sesi JWT",
    desc: "Setelah login, sesi diamankan dengan token JWT yang terenkripsi. Tidak ada data sensitif yang dikirim ulang.",
  },
] as const;

export const features = [
  "Preset tersimpan per user login",
  "Watchlist pribadi terpisah dari guest",
  "Siap untuk integrasi sinyal dan jurnal trade",
] as const;
