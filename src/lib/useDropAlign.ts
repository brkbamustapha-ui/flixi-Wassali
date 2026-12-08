import { RefObject, useLayoutEffect, useState } from "react";

/** Côté d'ouverture d'un menu déroulant pour qu'il reste TOUJOURS dans l'écran (peu importe le sens de lecture).
 *  Le conteneur est en dir="ltr" : "left" = le menu s'étend vers la droite, "right" = vers la gauche. */
export function useDropAlign(btn: RefObject<HTMLElement | null>, open: boolean, width: number): "left" | "right" {
  const [side, setSide] = useState<"left" | "right">("right");
  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const fitsLeft = r.right - width >= 8;                 // ouvrir vers la gauche
    const fitsRight = r.left + width <= window.innerWidth - 8; // ouvrir vers la droite
    setSide(fitsLeft ? "right" : fitsRight ? "left" : "right");
  }, [open, btn, width]);
  return side;
}
