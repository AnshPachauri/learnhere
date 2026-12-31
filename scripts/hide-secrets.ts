function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

export function hideSecrets(text: string, url: string): string {
  const { href, username, password } = URL.canParse(url)
    ? new URL(url)
    : { href: url, username: "", password: "" };
  const logins = [username, password].flatMap((login) => [
    login,
    decode(login),
    encodeURIComponent(decode(login)),
  ]);
  return [url, href, ...logins]
    .filter((secret) => secret !== "")
    .sort((one, other) => other.length - one.length)
    .reduce((hidden, secret) => hidden.replaceAll(secret, "***"), text);
}
