export function InfoCard({ label, value }: { label: string; value?: string | number }) {
  return (
    <div className="p-2 rounded-lg bg-(--surface-strong)">
      <p className="text-muted text-xs">{label}</p>
      <p className="font-semibold text-foreground">{value || "-"}</p>
    </div>
  );
}
