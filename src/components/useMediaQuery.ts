import { useSyncExternalStore } from "react";

// useSyncExternalStore (not useState + effect) so the first render already has
// the real value and live OS changes (e.g. toggling reduced motion) re-render.
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

// A mouse or trackpad that can hover. False on phones and tablets, so the
// pointer tilt never attaches there.
export function useFinePointer(): boolean {
  return useMediaQuery("(hover: hover) and (pointer: fine)");
}
