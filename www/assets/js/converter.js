const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function parseInBase(input, base) {
  if (!Number.isInteger(base) || base < 2 || base > 36) throw new RangeError("Basis harus antara 2 dan 36.");
  let text = String(input).trim().replace(/[\s_]/g, "").toUpperCase();
  if (!text) throw new Error("Masukkan angka terlebih dahulu.");
  let sign = 1n;
  if (text[0] === "-" || text[0] === "+") {
    if (text[0] === "-") sign = -1n;
    text = text.slice(1);
  }
  const prefixes = {2:"0B",8:"0O",16:"0X"};
  if (prefixes[base] && text.startsWith(prefixes[base])) text = text.slice(2);
  if (!text) throw new Error("Angka setelah tanda atau prefiks tidak boleh kosong.");
  let value = 0n;
  const bigBase = BigInt(base);
  for (const char of text) {
    const digit = DIGITS.indexOf(char);
    if (digit < 0 || digit >= base) throw new Error('Digit "' + char + '" tidak valid untuk basis ' + base + ".");
    value = value * bigBase + BigInt(digit);
  }
  return sign * value;
}

export function formatInBase(value, base, groupBinary = true) {
  if (typeof value !== "bigint") value = BigInt(value);
  if (!Number.isInteger(base) || base < 2 || base > 36) throw new RangeError("Basis harus antara 2 dan 36.");
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  let result = absolute.toString(base).toUpperCase();
  if (base === 2 && groupBinary) result = result.replace(/\B(?=(\d{4})+(?!\d))/g, " ");
  return (negative ? "-" : "") + result;
}

export function getBinarySteps(value) {
  const negative = value < 0n;
  let current = negative ? -value : value;
  if (current === 0n) return [{ dividend: "0", quotient: "0", remainder: "0" }];
  const rows = [];
  while (current > 0n) {
    const quotient = current / 2n;
    const remainder = current % 2n;
    rows.push({ dividend: current.toString(), quotient: quotient.toString(), remainder: remainder.toString() });
    current = quotient;
  }
  return rows;
}
