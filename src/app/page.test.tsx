import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import HomePage from "./page";

test("the home page shows the app name as its heading and says what it is for", () => {
  const html = renderToStaticMarkup(<HomePage />);

  expect(html).toContain("<h1>LearnHere</h1>");
  expect(html).toContain("Capture, understand, revise and teach, in one app.");
});
