import { join } from "node:path";
import { Terminal } from "@xterm/headless";

// Next to node_modules, so the bundle can still import ink and react.
const outdir = join(import.meta.dir, "../node_modules/.cache/fullscreen-ink");

await Bun.build({
  entrypoints: [join(import.meta.dir, "app.tsx")],
  outdir,
  packages: "external",
  target: "node",
});

const command = ["node", join(outdir, "app.js")];

// Not the whole environment: in CI, Ink would act as if there was no terminal.
const env = { PATH: process.env["PATH"], TERM: "xterm-256color" };

/** Runs app.tsx with Node.js without a terminal, and returns what it prints. */
export function runWithoutTerminal(...args: string[]): string {
  return Bun.spawnSync([...command, ...args], {
    env,
    stdin: "ignore",
  }).stdout.toString();
}

/** Runs app.tsx with Node.js in a real pseudo terminal, displayed by a terminal emulator. */
export class TerminalApp {
  readonly #emulator = new Terminal({
    cols: 40,
    rows: 6,
    allowProposedApi: true,
  });
  #lastOutput = 0;
  readonly #closed = Promise.withResolvers<void>();
  readonly #process: Bun.Subprocess;

  constructor(args: string[] = [], { piped }: { piped?: boolean } = {}) {
    const pipe = piped ? ["sh", "-c", '"$@" | cat', "sh"] : [];
    this.#process = Bun.spawn([...pipe, ...command, ...args], {
      env,
      terminal: {
        cols: 40,
        rows: 6,
        data: (_, data) => {
          this.#lastOutput = performance.now();
          this.#emulator.write(data);
        },
        exit: () => this.#closed.resolve(),
      },
    });
  }

  /** "alternate" while the app has the screen, "normal" once the terminal is given back. */
  get buffer(): string {
    return this.#emulator.buffer.active.type;
  }

  /** What the terminal shows, without empty lines. */
  get lines(): string[] {
    const { active } = this.#emulator.buffer;
    return Array.from(
      { length: active.length },
      (_, row) => active.getLine(row)?.translateToString(true) ?? "",
    ).filter(Boolean);
  }

  /** Waits until the text is there and the app has stopped drawing. */
  async shows(text: string): Promise<void> {
    while (
      !this.lines.some((line) => line.includes(text)) ||
      performance.now() - this.#lastOutput < 50
    ) {
      await Bun.sleep(10);
    }
  }

  type(input: string): void {
    this.#process.terminal?.write(input);
  }

  resize(cols: number, rows: number): void {
    this.#emulator.resize(cols, rows);
    this.#process.terminal?.resize(cols, rows);
  }

  kill(signal: NodeJS.Signals): void {
    this.#process.kill(signal);
  }

  /** Resolves with the exit code, or the signal that ended the app. */
  async exited(): Promise<number | string> {
    const code = await this.#process.exited;
    await this.#closed.promise;
    await new Promise<void>((resolve) => this.#emulator.write("", resolve));
    return this.#process.signalCode ?? code;
  }
}
