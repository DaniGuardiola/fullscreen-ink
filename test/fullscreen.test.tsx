import { expect, test } from "bun:test";
import { PassThrough } from "node:stream";
import { Text } from "ink";
import { withFullScreen } from "../src/index.ts";
import { runWithoutTerminal, TerminalApp } from "./terminal.ts";

function box(text: string, width: number, height: number): string[] {
  const inner = width - 2;
  return [
    `╭${"─".repeat(inner)}╮`,
    `│${text.padEnd(inner)}│`,
    ...Array<string>(height - 3).fill(`│${" ".repeat(inner)}│`),
    `╰${"─".repeat(inner)}╯`,
  ];
}

function record(stdout: PassThrough): () => string {
  let output = "";
  stdout.on("data", (data) => (output += data));
  return () => output;
}

test("fills the terminal, also after resizing it", async () => {
  const app = new TerminalApp();
  await app.shows("ready 40x6");
  expect(app.buffer).toBe("alternate");
  expect(app.lines).toEqual(box("ready 40x6", 40, 6));

  app.resize(50, 10);
  await app.shows("ready 50x10");
  expect(app.lines).toEqual(box("ready 50x10", 50, 10));

  app.type("q");
  await app.exited();
});

test.each([[[]], [["--concurrent"]]])(
  "draws the first frame well if the cursor is not at the start of a line %p",
  async (args) => {
    const app = new TerminalApp(["--unfinished-line", ...args]);
    await app.shows("ready");
    expect(app.lines).toEqual(box("ready 40x6", 40, 6));

    app.type("q");
    await app.exited();
    expect(app.lines).toEqual(["before", "Loadingexited: undefined"]);
  },
);

test("start() resolves when the app is drawn, and starts it only once", async () => {
  const stdout = Object.assign(new PassThrough(), { isTTY: true });
  const app = withFullScreen(<Text>hello</Text>, {
    stdout,
    interactive: true,
    maxFps: 0.1,
  });
  const output = record(stdout);
  const started = app.start();
  expect(app.start()).toBe(started);
  await started;

  expect(output()).toContain("hello");
  app.instance.unmount();
});

test("stays fullscreen and running after instance.rerender()", async () => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type("n");
  await app.shows("new content");
  expect(app.buffer).toBe("alternate");
  expect(app.lines).toEqual(box("new content", 40, 6));

  app.type("\x03");
  await app.exited();
});

test.each([
  ["exit()", "q", "exited: undefined"],
  ["exit(value)", "v", "exited: a value"],
  ["Ctrl+C", "\x03", "exited: undefined"],
  ["exit(error)", "e", "failed: exit error"],
  ["an error while rendering", "r", "failed: render error"],
])("gives the terminal back after %s", async (_, key, result) => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type(key);

  expect(await app.exited()).toBe(0);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toEqual(["before", result]);
});

test("gives the terminal back after process.exit()", async () => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type("p");

  expect(await app.exited()).toBe(3);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toEqual(["before"]);
});

test("gives the terminal back after an uncaught error, and shows it", async () => {
  const app = new TerminalApp();
  await app.shows("ready");
  app.type("u");

  expect(await app.exited()).toBe(1);
  expect(app.buffer).toBe("normal");
  expect(app.lines).toContain("Error: uncaught error");
});

test.each(["SIGINT", "SIGTERM", "SIGHUP"] as const)(
  "gives the terminal back after %s",
  async (signal) => {
    const app = new TerminalApp();
    await app.shows("ready");
    app.kill(signal);

    expect(await app.exited()).toBe(signal);
    expect(app.buffer).toBe("normal");
    expect(app.lines).toEqual(["before"]);
  },
);

test.each([
  ["exit(error)", "e", "exit error"],
  ["an error while rendering", "r", "render error"],
])(
  "shows %s after giving the terminal back, if nobody waits for the app",
  async (_, key, message) => {
    const app = new TerminalApp(["--no-wait"]);
    await app.shows("ready");
    app.type(key);

    expect(await app.exited()).toBe(1);
    expect(app.buffer).toBe("normal");
    expect(app.lines).toContain(`Error: ${message}`);
  },
);

test("rejects instance.waitUntilExit() without crashing", async () => {
  const app = new TerminalApp(["--wait-instance"]);
  await app.shows("ready");
  app.type("e");

  expect(await app.exited()).toBe(0);
  expect(app.lines).toEqual(["before", "failed: exit error"]);
});

test.each([
  ["an error in the first render", "--broken", "render error"],
  ["exit(error) before start() resolves", "--early-error", "early error"],
])("rejects waitUntilExit() after %s", async (_, arg, message) => {
  const app = new TerminalApp([arg]);

  expect(await app.exited()).toBe(0);
  expect(app.lines).toEqual(["before", `failed: ${message}`]);
});

test("prints and quits by itself when piped from a terminal", async () => {
  const app = new TerminalApp(["--no-input-rows=3"], { piped: true });

  expect(await app.exited()).toBe(0);
  expect(app.lines).toEqual([
    "before",
    "row 1",
    "row 2",
    "row 3",
    "exited: undefined",
  ]);
});

test.each([1, 200])(
  "prints all of the content, and only that, without a terminal: %d rows",
  (rows) => {
    const content = Array.from({ length: rows }, (_, row) => `row ${row + 1}`);
    expect(runWithoutTerminal(`--no-input-rows=${rows}`)).toBe(
      ["before", ...content, "exited: undefined", ""].join("\n"),
    );
  },
);

test("switches screens in the stdout from the options", async () => {
  const stdout = Object.assign(new PassThrough(), { isTTY: true });
  const app = withFullScreen(null, { stdout, interactive: true });
  await app.start();
  app.instance.unmount();
  await app.waitUntilExit();

  const output = (await stdout.end().toArray()).join("");
  expect(output).toStartWith("\x1b[?1049h");
  expect(output).toContain("\x1b[?1049l");
});

test("does not fit the content to a stdout that is not a terminal", async () => {
  const stdout = Object.assign(new PassThrough(), { rows: 2, columns: 40 });
  const app = withFullScreen(<Text>{"1\n2\n3"}</Text>, {
    stdout,
    debug: true,
  });
  const output = record(stdout);
  await app.start();

  expect(output()).toStartWith("1\n2\n3");
  app.instance.unmount();
});

test("takes a stream instead of options, like Ink", async () => {
  const stdout = new PassThrough();
  const app = withFullScreen(<Text>hello</Text>, stdout);
  await app.start();
  app.instance.unmount();
  await app.waitUntilExit();

  expect((await stdout.end().toArray()).join("")).toContain("hello");
});

test("has no Ink instance before starting", () => {
  expect(() => withFullScreen(null).instance).toThrow("Await start()");
});
