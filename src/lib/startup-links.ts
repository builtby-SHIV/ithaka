export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function githubUrl(value: string): string {
  return /^https?:\/\//.test(value)
    ? value
    : `https://github.com/${value.replace(/^@/, "")}`;
}
