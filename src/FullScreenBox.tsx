import { Box, type DOMElement, useInput, useStdin, useStdout } from "ink";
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
  const { stdout } = useStdout();
  const screenSize = useScreenSize();
  // Without a terminal, such as in a pipe, there is no screen to fill, and a
  // fixed height would cut the content.
  const size = "rows" in stdout ? screenSize : undefined;
  return <Box ref={ref} {...size} {...props} />;
});
