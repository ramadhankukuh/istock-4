type CrosshairLineProps = {
  x: number;
  dark: boolean;
};

export function CrosshairLine({ x, dark }: CrosshairLineProps) {
  return (
    <div
      className="pointer-events-none absolute bottom-0 top-0 z-5"
      style={{
        left: x,
        width: 1,
        backgroundColor: dark
          ? "rgba(148,163,184,0.75)"
          : "rgba(71,85,105,0.75)",
      }}
    />
  );
}
