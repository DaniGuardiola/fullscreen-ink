import { Box, type DOMElement, useInput, useStdin } from "ink";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";

import { useScreenSize } from "./useScreenSize.js";

export type BoxProps = ComponentPropsWithoutRef<typeof Box>;

export const FullScreenBox: ForwardRefExoticComponent<
  BoxProps & RefAttributes<DOMElement>
> = forwardRef<DOMElement, BoxProps>(function FullScreenBox(props, ref) {
  const { isRawModeSupported } = useStdin();
  // Prevents input from rendering and shifting the layout. In Ink 7,
  // isRawModeSupported can be undefined, which useInput takes as active.
  useInput(() => {}, { isActive: Boolean(isRawModeSupported) });
  const { height, width } = useScreenSize();
  return <Box ref={ref} height={height} width={width} {...props} />;
});
