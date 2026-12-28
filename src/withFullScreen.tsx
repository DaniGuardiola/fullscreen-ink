import { Stream } from "node:stream";
import { type Instance, render } from "ink";
import type { ReactNode } from "react";

import { FullScreenBox } from "./FullScreenBox.js";

interface FullScreenApp {
  /** The Ink instance. Only available after calling `start`. */
  readonly instance: Instance;
  /** Takes over the terminal and renders the app. */
  start: () => Promise<void>;
  /**
   * Resolves with the value passed to Ink's `exit`, or rejects if the app
   * exited with an error. Can be called before `start`.
   */
  waitUntilExit: () => Promise<unknown>;
}

export function withFullScreen(
  node: ReactNode,
  options?: Parameters<typeof render>[1],
): FullScreenApp {
  let instance: Instance | undefined;
  let settleExit!: (exit: Promise<unknown>) => void;
  const exitPromise = new Promise<unknown>((resolve) => {
    settleExit = resolve;
  });
  // As in Ink, exiting with an error is fine if nobody calls waitUntilExit.
  exitPromise.catch(() => {});

  return {
    get instance() {
      if (!instance)
        throw new Error("Call start() before using the Ink instance");
      return instance;
    },
    start() {
      if (!instance) {
        instance = render(<FullScreenBox>{node}</FullScreenBox>, {
          ...(options instanceof Stream ? { stdout: options } : options),
          alternateScreen: true,
        });
        settleExit(instance.waitUntilExit());
      }
      return Promise.resolve();
    },
    waitUntilExit: () => exitPromise,
  };
}
