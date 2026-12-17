export const classes = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{}:,.?",
};
function randomIndex(max: number) {
  const limit = 256 - (256 % max);
  const a = new Uint8Array(1);
  do {
    crypto.getRandomValues(a);
  } while (a[0] >= limit);
  return a[0] % max;
}
export function generatePassword(
  length: number,
  enabled: (keyof typeof classes)[],
) {
  if (
    !Number.isInteger(length) ||
    length < 12 ||
    length > 64 ||
    !enabled.length ||
    new Set(enabled).size !== enabled.length ||
    enabled.some((k) => !classes[k])
  )
    throw new Error(
      "Choose a length of 12–64 and at least one character class.",
    );
  const sets = enabled.map((k) => classes[k]);
  const pool = sets.join("");
  // Rejection sampling over complete candidates avoids bias from forced placement.
  for (;;) {
    const candidate = Array.from(
      { length },
      () => pool[randomIndex(pool.length)],
    ).join("");
    if (sets.every((set) => [...candidate].some((c) => set.includes(c))))
      return candidate;
  }
}
