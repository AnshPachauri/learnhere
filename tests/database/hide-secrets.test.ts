import { expect, test } from "vitest";
import { hideSecrets } from "../../scripts/hide-secrets";

const address = (login: string) => `postgresql://${login}@localhost:5433/learnhere`;

test.each([
  ["the whole address", "anna:s3cret", address("anna:s3cret"), "***"],
  ["the user and the password", "anna:s3cret", "anna / s3cret", "*** / ***"],
  ["an encoded login, as written", "an%40na:p%2Fss", "an%40na / p%2Fss", "*** / ***"],
  ["an encoded login, decoded", "an%40na:p%2Fss", "an@na / p/ss", "*** / ***"],
  ["a plain password, encoded", "anna:pa$s", "pa%24s", "***"],
  ["a password with a loose percent sign", "anna:100%sure", "100%sure", "***"],
  ["a password that starts with the user", "anna:anna123", "anna123", "***"],
  ["every repeat", "anna:s3cret", "s3cret s3cret", "*** ***"],
])("hides %s and keeps the rest", (_case, login, secret, hidden) => {
  expect(hideSecrets(`Failed: ${secret}, code 28P01`, address(login))).toBe(
    `Failed: ${hidden}, code 28P01`,
  );
});

test("changes nothing when the address has no login", () => {
  const text = "Connection refused";

  expect(hideSecrets(text, "postgresql://localhost:5433/learnhere")).toBe(text);
});
