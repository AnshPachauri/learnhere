import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

export type Terminal = {
  print(text: string): void;
  ask(question: string): Promise<string>;
  askHidden(question: string): Promise<string>;
};

async function readAnswer(output: NodeJS.WritableStream, question: string): Promise<string> {
  const stopped = new AbortController();
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  reader.on("close", () => stopped.abort());
  try {
    return await reader.question(question, { signal: stopped.signal });
  } catch {
    throw new Error("\nStopped. Nothing was changed.");
  } finally {
    reader.close();
  }
}

export function openTerminal(): Terminal {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Run this yourself in a terminal. It cannot be piped or automated.");
  }
  const show = (text: string) => void process.stdout.write(text);
  const nowhere = new Writable({ write: (_chunk, _encoding, done) => done() });

  return {
    print: (text) => show(`${text}\n`),
    ask: (question) => readAnswer(process.stdout, question),
    askHidden: async (question) => {
      const answer = readAnswer(nowhere, "");
      show(question);
      return answer.finally(() => show("\n"));
    },
  };
}
