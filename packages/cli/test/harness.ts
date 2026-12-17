import type { Io } from "../src/run.js";

export interface Harness {
  io: Io;
  stdout: () => string;
  stderr: () => string;
  files: Map<string, string>;
}

export function createIo(
  initialFiles: Record<string, string> = {},
  stdin = "",
): Harness {
  const files = new Map(Object.entries(initialFiles));
  let out = "";
  let err = "";
  const io: Io = {
    cwd: "/work",
    stdout: (text) => {
      out += text;
    },
    stderr: (text) => {
      err += text;
    },
    readFile: (path) => {
      const content = files.get(path);
      if (content === undefined) {
        throw new Error(`ENOENT: ${path}`);
      }
      return content;
    },
    writeFile: (path, content) => {
      files.set(path, content);
    },
    exists: (path) => files.has(path),
    readStdin: () => stdin,
  };
  return { io, stdout: () => out, stderr: () => err, files };
}
