// Loads the arrivals (arrive.ts) after the page is on screen, so they never hold up the first view.
import { type RefObject, useEffect } from "react";

export function useArrive(page: RefObject<HTMLElement | null>) {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    void import("./arrive").then(({ startArrive }) => {
      if (!gone && page.current) stop = startArrive(page.current);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, [page]);
}
