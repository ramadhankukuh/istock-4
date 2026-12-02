/** Kunci unik nama broker per user: trim, rapikan spasi berlebih, lowercase. */
export function brokerNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
