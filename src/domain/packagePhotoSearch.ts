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

const DECIMAL = '(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)';
const UNIT = '(?:mcg|mg|ml|iu|g|l|%)';
// Keep a numerator, unit and optional concentration basis together on one label field.
const QUANTITY = new RegExp(
  '(?<![\\p{L}\\p{N}.])(' + DECIMAL + ')\\s*(' + UNIT + ')(?![\\p{L}\\p{N}])' +
  '(?:\\s*[/⁄]\\s*(?:(' + DECIMAL + ')\\s*)?(' + UNIT + '|dose)(?![\\p{L}\\p{N}]))?',
  'gu',
);
const BARE_NUMBER = new RegExp('^' + DECIMAL + '$');

function normalizedLabelText(value: string): string {
  return normalizePackageSearch(value)
    // Grouping is only removed for complete thousands groups; decimals keep their basis.
    .replace(/(?<![\d,٬.])\d{1,3}(?:[,٬]\d{3})+(?![\d,٬])/g, number => number.replace(/[,٬]/g, ''))
    .replace(/\u066b/g, '.')
    .replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/(^|[^\p{L}])(?:میلی ?گرم|milligrams?)(?=$|[^\p{L}])/gu, '$1mg')
    .replace(/(^|[^\p{L}])(?:میکرو ?گرم|micrograms?|[µμ]g|ug)(?=$|[^\p{L}])/gu, '$1mcg')
    .replace(/(^|[^\p{L}])(?:میلی ?لیتر|millilit(?:er|re)s?)(?=$|[^\p{L}])/gu, '$1ml')
    .replace(/(^|[^\p{L}])(?:گرم|grams?)(?=$|[^\p{L}])/gu, '$1g')
    .replace(/(^|[^\p{L}])(?:درصد|percent)(?=$|[^\p{L}])/gu, '$1%')
    .replace(/(^|[^\p{L}])(?:پاف|دوز)(?=$|[^\p{L}])/gu, '$1dose')
    .replace(/٪/g, '%')
    .replace(/(?<=[a-z%])\s+(?:در|به ازای)\s+(?:هر\s+)?(?=(?:[0-9.]+\s*)?(?:ml|dose)\b)/gu, '/');
}

function decimalDigits(raw: string): string {
  // Formatting only: ۰٫۲۵۰, .25, and 0.25 express the same written number.
  const [whole, fraction] = raw.split('.');
  const head = whole.replace(/^0+(?=[0-9])/, '') || '0';
  const tail = fraction?.replace(/0+$/, '');
  return tail ? head + '.' + tail : head;
}

type Quantity = { amount: string; unit: string; denominator: string | null; basis: string | null };

function toQuantity([, amount, unit, denominator, basis]: RegExpMatchArray): Quantity {
  return { amount: decimalDigits(amount), unit, denominator: denominator ? decimalDigits(denominator) : null, basis: basis ?? null };
}

function writtenQuantities(field: string): Quantity[] {
  return Array.from(field.matchAll(QUANTITY), toQuantity);
}

function satisfiesQuantity(actual: Quantity, requested: Quantity): boolean {
  if (actual.amount !== requested.amount || actual.unit !== requested.unit) return false;
  // A numerator alone is a search lead; a stated basis must also match as written.
  // Never convert units or infer an omitted denominator.
  return requested.basis === null || (actual.basis === requested.basis && actual.denominator === requested.denominator);
}

export function createPackageSearchMatcher(query: string): (name: string, labelFields?: readonly string[]) => boolean {
  const needle = normalizedLabelText(query);
  if (!needle) return () => true;
  const quantities = writtenQuantities(needle);
  const words = needle.replace(QUANTITY, ' ').split(/[\s,،;؛()[\]{}—]+/).filter(Boolean);
  return (name: string, labelFields?: readonly string[]): boolean => {
    const haystack = normalizedLabelText(name);
    const compact = haystack.replace(/\s/g, '');
    const numbers = words.some(word => BARE_NUMBER.test(word))
      ? new Set(Array.from(haystack.matchAll(new RegExp(DECIMAL, 'g')), match => decimalDigits(match[0])))
      : null;
    if (!words.every(word => BARE_NUMBER.test(word) ? numbers?.has(decimalDigits(word)) : compact.includes(word))) return false;
    if (!quantities.length) return true;
    const available = labelFields ? labelFields.flatMap(field => writtenQuantities(normalizedLabelText(field))) : writtenQuantities(haystack);
    return quantities.every(wanted => available.some(actual => satisfiesQuantity(actual, wanted)));
  };
}

export function matchesPackageSearch(name: string, query: string): boolean {
  return createPackageSearchMatcher(query)(name);
}
