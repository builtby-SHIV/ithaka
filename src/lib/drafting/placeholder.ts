const PLACEHOLDER = /\[[^\]\n]{2,40}\]/;

export function hasPlaceholder(text: string): boolean {
  return PLACEHOLDER.test(text);
}
