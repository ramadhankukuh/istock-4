type HoverPosition = { x: number; y: number };
type TooltipPosition = { left: number; top: number };

export function computeTooltipPosition(
  hoverPosition: HoverPosition | null,
  containerWidth: number,
  containerHeight: number,
): TooltipPosition | null {
  if (!hoverPosition) return null;

  const tooltipWidth = 180;
  const tooltipHeight = 108;
  const gap = 12;

  let left = hoverPosition.x + gap;
  let top = hoverPosition.y + gap;

  if (left + tooltipWidth > containerWidth - gap) {
    left = hoverPosition.x - tooltipWidth - gap;
  }

  if (top + tooltipHeight > containerHeight - gap) {
    top = hoverPosition.y - tooltipHeight - gap;
  }

  left = Math.max(gap, left);
  top = Math.max(gap, top);

  return { left, top };
}
