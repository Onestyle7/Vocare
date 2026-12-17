const MAX_INPUT_AMOUNT = 1_000_000;

type SalaryAmount = { amount: number; error: null } | { amount: null; error: string | null };

export function parseSalary(text: string): SalaryAmount {
  const value = text.trim();
  if (!value) return { amount: null, error: null };

  // Validate grouping before removing spaces. A malformed paste must never change magnitude.
  const numeric = value.replace(/\s*zł$/iu, '');
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[,.]\d{1,2})?$/.test(numeric)) {
    return {
      amount: null,
      error: 'Wpisz dodatnią kwotę z dokładnością do grosza, np. 8 000,50 zł.',
    };
  }
  const amount = Number(numeric.replace(/\s/g, '').replace(',', '.'));
  if (amount <= 0 || amount > MAX_INPUT_AMOUNT) {
    return { amount: null, error: 'Wpisz kwotę od 0,01 do 1 000 000 zł.' };
  }
  return { amount, error: null };
}
