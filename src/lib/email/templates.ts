/** Escape HTML agar nilai user (nama) tidak bisa menyuntik markup ke email. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type TemplateInput = {
  name: string;
  url: string;
  heading: string;
  bodyText: string;
  buttonLabel: string;
  footerNote: string;
};

/** Template email murni (tanpa I/O) — dipakai auth-emails.ts. */
export function buildAuthEmailHtml({
  name,
  url,
  heading,
  bodyText,
  buttonLabel,
  footerNote,
}: TemplateInput): string {
  const safeName = escapeHtml(name);
  return `<!DOCTYPE html>
<html lang="id">
  <body style="margin:0;padding:0;background-color:#f4f5f7;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;padding:32px;">
            <tr>
              <td style="font-size:20px;font-weight:bold;color:#111827;padding-bottom:8px;">StockGo</td>
            </tr>
            <tr>
              <td style="font-size:18px;font-weight:bold;color:#111827;padding-bottom:12px;">${heading}</td>
            </tr>
            <tr>
              <td style="font-size:14px;line-height:20px;color:#374151;padding-bottom:24px;">
                <p style="margin:0 0 12px;">Halo ${safeName},</p>
                <p style="margin:0;">${bodyText}</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding-bottom:24px;">
                <a href="${url}" style="display:inline-block;background-color:#111827;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:12px 24px;border-radius:999px;">${buttonLabel}</a>
              </td>
            </tr>
            <tr>
              <td style="font-size:12px;line-height:18px;color:#6b7280;padding-bottom:8px;">
                Bila tombol tidak berfungsi, salin tautan ini ke browser:<br />
                <a href="${url}" style="color:#111827;word-break:break-all;">${url}</a>
              </td>
            </tr>
            <tr>
              <td style="font-size:12px;line-height:18px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:16px;">
                ${footerNote}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
