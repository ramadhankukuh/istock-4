import { resendClient, EMAIL_FROM } from "@/lib/email/resend";
import { buildAuthEmailHtml } from "@/lib/email/templates";

type AuthEmailInput = {
  to: string;
  name: string;
  url: string;
};

async function sendAuthEmail(
  input: AuthEmailInput,
  subject: string,
  html: string,
): Promise<void> {
  const { error } = await resendClient.emails.send({
    from: EMAIL_FROM,
    to: input.to,
    subject,
    html,
  });

  if (error) {
    // Pesan generik — jangan bocorkan detail token/URL ke log aplikasi.
    throw new Error("Gagal mengirim email. Coba lagi nanti.");
  }
}

/** Kirim email verifikasi pendaftaran/login. Melempar error bila Resend gagal. */
export async function sendVerificationEmail(input: AuthEmailInput): Promise<void> {
  await sendAuthEmail(
    input,
    "Verifikasi email StockGo kamu",
    buildAuthEmailHtml({
      name: input.name,
      url: input.url,
      heading: "Verifikasi email kamu",
      bodyText:
        "Klik tombol di bawah untuk memverifikasi email dan mengaktifkan akun StockGo kamu.",
      buttonLabel: "Verifikasi Email",
      footerNote:
        "Bila kamu tidak merasa mendaftar di StockGo, abaikan email ini.",
    }),
  );
}

/** Kirim email reset password (juga dipakai untuk membuat password pertama). */
export async function sendResetPasswordEmail(input: AuthEmailInput): Promise<void> {
  await sendAuthEmail(
    input,
    "Atur ulang password StockGo kamu",
    buildAuthEmailHtml({
      name: input.name,
      url: input.url,
      heading: "Atur ulang password",
      bodyText:
        "Klik tombol di bawah untuk membuat password baru. Link berlaku 1 jam.",
      buttonLabel: "Atur Ulang Password",
      footerNote:
        "Bila kamu tidak meminta reset password, abaikan email ini — password kamu tidak berubah.",
    }),
  );
}
