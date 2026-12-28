import { Stream } from "node:stream";
import { Box, type Instance, render } from "ink";
import type { ReactNode } from "react";

import { FullScreenBox } from "./FullScreenBox.js";
import { isTerminal } from "./isTerminal.js";

interface FullScreenApp {
  /**
   * The Ink instance, with a `rerender` that keeps the new content fullscreen.
   * Only available once `start` resolves.
   */
  readonly instance: Instance;
  /** Takes over the terminal, and resolves when the app is on the screen. */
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
  const wrap = (node: ReactNode) => <FullScreenBox>{node}</FullScreenBox>;
  const inkOptions = options instanceof Stream ? { stdout: options } : options;
  let instance: Instance | undefined;
  let started: Promise<void> | undefined;
  let settleExit!: (exit: Promise<unknown>) => void;
  const exitPromise = new Promise<unknown>((resolve) => {
    settleExit = resolve;
  });
  const waitUntilExit = () => exitPromise;

  async function start() {
    const fillsScreen = isTerminal(inkOptions?.stdout ?? process.stdout);
    // Ink draws its first frame wherever the cursor is, which cuts the top of
    // the app if that is not the start of a line. Drawing two empty lines first
    // makes it go back to the start of a line for the app.
    const ink = render(fillsScreen ? <Box height={2} /> : wrap(node), {
      ...inkOptions,
      alternateScreen: true,
    });
    if (fillsScreen) {
      await ink.waitUntilRenderFlush();
      ink.rerender(wrap(node));
    }
    instance = {
      ...ink,
      rerender: (node) => ink.rerender(wrap(node)),
      waitUntilExit,
    };
    await ink.waitUntilRenderFlush();
    // Not earlier: if the app fails before start() resolves, nobody could have
    // handled the error yet, and Node.js would exit.
    settleExit(ink.waitUntilExit());
  }

  return {
    get instance() {
      if (!instance) {
        throw new Error("Await start() before using the Ink instance");
      }
      return instance;
    },
    start: () => (started ??= start()),
    waitUntilExit,
  };
}
