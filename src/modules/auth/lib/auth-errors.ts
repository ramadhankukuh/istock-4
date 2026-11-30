export type AuthClientError = {
  status?: number;
  code?: string;
};

/**
 * Pesan untuk error yang terjadi sebelum akun diperiksa (Turnstile & rate
 * limit), sehingga aman ditampilkan tanpa membocorkan keberadaan akun.
 * `null` berarti error jenis lain.
 */
export function getSecurityErrorMessage(error: AuthClientError): string | null {
  if (error.status === 429) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (
    error.code === "VERIFICATION_FAILED" ||
    error.code === "MISSING_RESPONSE"
  ) {
    return "Verifikasi keamanan gagal. Selesaikan verifikasi lalu coba lagi.";
  }
  // Kode plugin captcha saat layanan Turnstile / konfigurasinya bermasalah.
  if (error.code === "UNKNOWN_ERROR") {
    return "Verifikasi keamanan sedang bermasalah. Coba lagi nanti.";
  }
  return null;
}
