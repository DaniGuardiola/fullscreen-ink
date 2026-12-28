import { Box, type DOMElement, useInput, useStdin, useStdout } from "ink";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";

import { isTerminal } from "./isTerminal.js";
import { useScreenSize } from "./useScreenSize.js";

export type BoxProps = ComponentPropsWithoutRef<typeof Box>;

export const FullScreenBox: ForwardRefExoticComponent<
  BoxProps & RefAttributes<DOMElement>
> = forwardRef<DOMElement, BoxProps>(function FullScreenBox(props, ref) {
  const { isRawModeSupported } = useStdin();
  const { stdout } = useStdout();
  const screenSize = useScreenSize();
  // Without a terminal, such as in a pipe, there is no screen to fill. A fixed
  // height would cut the content, and waiting for input would delay it, because
  // Ink only prints it when the app exits.
  const hasScreen = isTerminal(stdout);
  const size = hasScreen ? screenSize : undefined;
  // Prevents input from rendering and shifting the layout. In Ink 7,
  // isRawModeSupported can be undefined, which useInput takes as active.
  useInput(() => {}, { isActive: hasScreen && Boolean(isRawModeSupported) });
  return <Box ref={ref} {...size} {...props} />;
});
