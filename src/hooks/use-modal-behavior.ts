import { useEffect } from "react";

export function useModalBehavior(
  open: boolean,
  onClose: () => void,
  { lockScroll = true }: { lockScroll?: boolean } = {},
) {
  useEffect(() => {
    if (!open) return;

    const originalOverflow = document.body.style.overflow;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    if (lockScroll) document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handler);

    return () => {
      if (lockScroll) document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handler);
    };
  }, [lockScroll, onClose, open]);
}
