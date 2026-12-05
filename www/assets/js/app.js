import { parseInBase, formatInBase, getBinarySteps } from "./converter.js";

const BASES = { binary: 2, octal: 8, decimal: 10, hex: 16 };
const fields = Object.fromEntries(Object.keys(BASES).map((key) => [key, document.getElementById(key)]));
const customBase = document.getElementById("custom-base");
const customInput = document.getElementById("custom-input");
const customResult = document.getElementById("custom-result");
const customError = document.getElementById("custom-error");
const keypad = document.getElementById("keypad");
const customKeypad = document.getElementById("custom-keypad");
const stepsContent = document.getElementById("steps-content");
const toast = document.getElementById("toast");
let toastTimer;
let activeKeypadField = null;
let activeKeypadInput = null;

for (let base = 2; base <= 36; base += 1) {
  const option = document.createElement("option");
  option.value = String(base);
  option.textContent = "Basis " + base;
  customBase.append(option);
}
customBase.value = "2";

function clearErrors() {
  for (const key of Object.keys(BASES)) {
    document.querySelector('[data-field="' + key + '"]').classList.remove("invalid");
    document.getElementById(key + "-error").textContent = "";
  }
}
function showError(key, message) {
  document.querySelector('[data-field="' + key + '"]').classList.add("invalid");
  document.getElementById(key + "-error").textContent = message;
}
function renderSteps(value) {
  const absolute = value < 0n ? -value : value;
  if (absolute.toString(2).length > 32) {
    stepsContent.innerHTML = '<p class="empty-state">Langkah pembagian ditampilkan untuk angka maksimal 32 bit. Hasil konversi tetap akurat untuk angka yang lebih besar.</p>';
    return;
  }
  const rows = getBinarySteps(value);
  const items = rows.map((row) => '<li>' + row.dividend + ' ÷ 2 = ' + row.quotient + ', sisa <strong>' + row.remainder + '</strong></li>').join("");
  const result = formatInBase(value, 2);
  stepsContent.innerHTML = '<ol>' + items + '</ol><p class="steps-note">Baca sisa pembagian dari bawah ke atas. Hasil biner: <strong>' + result + '</strong>' + (value < 0n ? ' (nilai negatif)' : '') + '.</p>';
}
function resetDerived(source) {
  for (const key of Object.keys(BASES)) if (key !== source) fields[key].value = "";
  customResult.value = "";
  stepsContent.innerHTML = '<p class="empty-state">Periksa angka yang dimasukkan. Digit harus sesuai dengan basisnya.</p>';
}
function updateFrom(sourceKey) {
  const raw = fields[sourceKey].value;
  if (!raw.trim()) {
    clearErrors();
    for (const key of Object.keys(BASES)) if (key !== sourceKey) fields[key].value = "";
    customResult.value = "";
    customError.textContent = "";
    customInput.value = "";
    stepsContent.innerHTML = '<p class="empty-state">Masukkan angka untuk melihat proses konversi desimal ke biner.</p>';
    return;
  }
  let value;
  try { value = parseInBase(raw, BASES[sourceKey]); }
  catch (error) {
    clearErrors(); showError(sourceKey, error.message); resetDerived(sourceKey); return;
  }
  clearErrors();
  customError.textContent = "";
  customInput.value = "";
  for (const key of Object.keys(BASES)) if (key !== sourceKey) fields[key].value = formatInBase(value, BASES[key]);
  customResult.value = formatInBase(value, Number(customBase.value));
  renderSteps(value);
}
function updateFromCustom() {
  const raw = customInput.value;
  if (!raw.trim()) {
    customError.textContent = ""; customResult.value = "";
    for (const key of Object.keys(BASES)) fields[key].value = "";
    clearErrors();
    stepsContent.innerHTML = '<p class="empty-state">Masukkan angka untuk melihat proses konversi desimal ke biner.</p>';
    return;
  }
  try {
    const value = parseInBase(raw, Number(customBase.value));
    customError.textContent = "";
    clearErrors();
    for (const key of Object.keys(BASES)) fields[key].value = formatInBase(value, BASES[key]);
    customResult.value = formatInBase(value, Number(customBase.value));
    renderSteps(value);
  } catch (error) {
    customError.textContent = error.message;
    customResult.value = "";
    for (const key of Object.keys(BASES)) fields[key].value = "";
    clearErrors();
    stepsContent.innerHTML = '<p class="empty-state">Periksa angka sesuai basis kustom yang dipilih.</p>';
  }
}
function hideKeypad() { keypad.hidden = true; customKeypad.hidden = true; activeKeypadField = null; activeKeypadInput = null; }
function renderKeypad(container, input, base, title, fieldKey) {
  activeKeypadField = fieldKey;
  activeKeypadInput = input;
  const symbols = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, base).split("");
  container.innerHTML = '<p class="keypad-title">' + title + '</p><div class="key-grid alpha-grid">' +
    symbols.map((digit) => '<button type="button" class="key-button" data-key="' + digit + '">' + digit + '</button>').join("") +
    '<button type="button" class="key-button utility" data-key="-">−</button>' +
    '<button type="button" class="key-button utility" data-action="backspace">⌫</button>' +
    '<button type="button" class="key-button utility wide" data-action="clear">Hapus semua</button></div>';
  container.hidden = false;
}
function showKeypad(fieldKey) {
  if (!["binary", "octal", "decimal", "hex"].includes(fieldKey)) { hideKeypad(); return; }
  customKeypad.hidden = true;
  const base = BASES[fieldKey];
  const title = fieldKey === "hex" ? "KEYBOARD HEKSADESIMAL · 0–9, A–F" : "KEYPAD " + fieldKey.toUpperCase() + " · BASIS " + base;
  renderKeypad(keypad, fields[fieldKey], base, title, fieldKey);
}
function showCustomKeypad() {
  keypad.hidden = true;
  renderKeypad(customKeypad, customInput, Number(customBase.value), "KEYBOARD KUSTOM · BASIS " + customBase.value, "custom");
}
function insertAtCursor(input, text) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  input.setRangeText(text, start, end, "end");
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus({ preventScroll: true });
}
for (const key of Object.keys(BASES)) {
  fields[key].addEventListener("input", () => updateFrom(key));
  fields[key].addEventListener("focus", () => showKeypad(key));
  fields[key].addEventListener("keydown", (event) => { if (event.key === "Enter") event.preventDefault(); });
}
customInput.addEventListener("input", updateFromCustom);
customInput.addEventListener("focus", () => showKeypad("custom"));
customBase.addEventListener("change", () => {
  if (customInput.value.trim()) updateFromCustom();
  else {
    const activeKey = Object.keys(BASES).find((key) => fields[key].value.trim() && !document.querySelector('[data-field="' + key + '"]').classList.contains("invalid"));
    if (activeKey) {
      try { customResult.value = formatInBase(parseInBase(fields[activeKey].value, BASES[activeKey]), Number(customBase.value)); }
      catch { customResult.value = ""; }
    }
  }
  // Otomatis pindah ke kolom input dan buka keyboard internal setelah basis dipilih.
  customInput.focus({ preventScroll: true });
});
function attachKeypad(container) {
  container.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) event.preventDefault();
  });
  container.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !activeKeypadInput || container.hidden) return;
    const input = activeKeypadInput;
    if (button.dataset.action === "clear") {
      input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); input.focus({ preventScroll: true }); return;
    }
    if (button.dataset.action === "backspace") {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      if (start !== end) input.setRangeText("", start, end, "end");
      else if (start > 0) input.setRangeText("", start - 1, start, "end");
      input.dispatchEvent(new Event("input", { bubbles: true })); input.focus({ preventScroll: true }); return;
    }
    insertAtCursor(input, button.dataset.key);
  });
}
attachKeypad(keypad);
attachKeypad(customKeypad);
document.getElementById("reset-button").addEventListener("click", () => {
  for (const input of Object.values(fields)) input.value = "";
  customInput.value = ""; customResult.value = ""; customBase.value = "2";
  customError.textContent = ""; clearErrors(); hideKeypad();
  stepsContent.innerHTML = '<p class="empty-state">Masukkan angka untuk melihat proses konversi desimal ke biner.</p>';
  fields.decimal.focus();
});
function notify(message) {
  toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 1600);
}
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return; }
  const helper = document.createElement("textarea"); helper.value = text;
  helper.style.position = "fixed"; helper.style.opacity = "0"; document.body.append(helper);
  helper.select(); const copied = document.execCommand("copy"); helper.remove();
  if (!copied) throw new Error("Clipboard tidak tersedia.");
}
document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const input = document.getElementById(button.dataset.copy);
    if (!input.value) { notify("Belum ada hasil untuk disalin."); return; }
    try {
      await copyText(input.value); button.classList.add("copied"); button.textContent = "Tersalin";
      notify("Hasil berhasil disalin.");
      setTimeout(() => { button.classList.remove("copied"); button.textContent = "Salin"; }, 1300);
    } catch { notify("Tidak dapat menyalin pada perangkat ini."); }
  });
});
