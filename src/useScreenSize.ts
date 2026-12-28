import { useWindowSize } from "ink";

/**
 * Returns an up to date screen size object with `height` and `width` properties
 * that reflect the current size of the terminal (rows and columns in stdout).
 */
export function useScreenSize(): { height: number; width: number } {
  const { columns, rows } = useWindowSize();
  return { height: rows, width: columns };
}
