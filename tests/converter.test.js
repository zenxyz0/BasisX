import test from "node:test";
import assert from "node:assert/strict";
import { parseInBase, formatInBase, getBinarySteps } from "../www/assets/js/converter.js";

test("konversi biner, oktal, desimal, dan heksadesimal", () => {
  assert.equal(parseInBase("1111 1111", 2), 255n);
  assert.equal(parseInBase("377", 8), 255n);
  assert.equal(parseInBase("255", 10), 255n);
  assert.equal(parseInBase("FF", 16), 255n);
});
test("format angka ke semua basis umum", () => {
  assert.equal(formatInBase(255n, 2), "1111 1111");
  assert.equal(formatInBase(255n, 8), "377");
  assert.equal(formatInBase(255n, 10), "255");
  assert.equal(formatInBase(255n, 16), "FF");
});
test("mendukung angka negatif, prefiks, dan nilai besar", () => {
  assert.equal(parseInBase("-0xFF", 16), -255n);
  assert.equal(parseInBase("+0b1010", 2), 10n);
  const huge = 123456789012345678901234567890n;
  assert.equal(parseInBase(formatInBase(huge, 36, false), 36), huge);
});
test("menolak digit yang tidak sesuai basis", () => {
  assert.throws(() => parseInBase("102", 2), /tidak valid/);
  assert.throws(() => parseInBase("8", 8), /tidak valid/);
  assert.throws(() => parseInBase("", 10), /Masukkan angka/);
  assert.throws(() => parseInBase("1", 1), /Basis harus/);
});
test("menghasilkan langkah pembagian biner", () => {
  assert.deepEqual(getBinarySteps(10n).map((row) => row.remainder), ["0", "1", "0", "1"]);
  assert.deepEqual(getBinarySteps(0n), [{ dividend: "0", quotient: "0", remainder: "0" }]);
});
