// Search only the displayed package name; never infer a clinical equivalence.
export function normalizePackageSearch(value: string): string {
  return value.normalize('NFKC')
    .replace(/[\u064A\u0649]/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\u200c\u200d\s]+/g, ' ')
    .trim()
    .toLocaleLowerCase('fa');
}

export function matchesPackageSearch(name: string, query: string): boolean {
  const needle = normalizePackageSearch(query);
  if (!needle) return true;
  const haystack = normalizePackageSearch(name);
  const compact = haystack.replace(/\s/g, '');
  const numericTokens: readonly string[] = haystack.match(/\d+/g) ?? [];
  return needle.split(' ').every(token =>
    /^\d+$/.test(token)
      ? numericTokens.includes(token)
      : compact.includes(token),
  );
}
