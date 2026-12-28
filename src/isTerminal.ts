export function isTerminal(stream: NodeJS.WritableStream): boolean {
  return "isTTY" in stream && Boolean(stream.isTTY);
}
