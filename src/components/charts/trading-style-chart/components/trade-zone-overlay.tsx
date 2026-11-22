type Zone = { top: number; height: number; stop: number };

type TradeZoneOverlayProps = {
  zone: Zone;
  containerWidth: number;
};

export function TradeZoneOverlay({ zone, containerWidth }: TradeZoneOverlayProps) {
  return (
    <div
      className="pointer-events-none absolute z-4"
      style={{
        // Blok mulai dari ~70% lebar chart ke kanan (area kosong di sisi kanan candle terakhir)
        left: containerWidth * 0.7,
        width: containerWidth - containerWidth * 0.7 - 8,
        top: zone.top,
        height: zone.height,
        // SATU box solid dari SL sampai TP, dibagi dua warna persis di
        // garis BOW — bukan dua div dengan jarak/gap di antaranya.
        background: `linear-gradient(
              to bottom,
              rgba(20, 184, 166, 0.18) 0%,
              rgba(20, 184, 166, 0.18) ${zone.stop * 100}%,
              rgba(239, 68, 68, 0.14) ${zone.stop * 100}%,
              rgba(239, 68, 68, 0.14) 100%
            )`,
      }}
    />
  );
}
