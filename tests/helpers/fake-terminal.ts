import type { Terminal } from "../../scripts/terminal";

export function createFakeTerminal(answer: () => string | Promise<string>) {
  const shown: string[] = [];
  const shownBeforeQuestion: string[] = [];

  const terminal: Terminal = {
    print: (text) => void shown.push(text),
    ask: async (question) => {
      shownBeforeQuestion.push(shown.join("\n"));
      shown.push(question);
      return answer();
    },
    askHidden: async () => {
      throw new Error("Nothing secret may be asked here");
    },
  };

  return { terminal, shownBeforeQuestion, everythingShown: () => shown.join("\n") };
}
