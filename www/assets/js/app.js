import { parseInBase, formatInBase, getBinarySteps } from "./converter.js";

const BASES = { binary: 2, octal: 8, decimal: 10, hex: 16 };
const fields = Object.fromEntries(Object.keys(BASES).map((key) => [key, document.getElementById(key)]));
const customBase = document.getElementById("custom-base");
const customResult = document.getElementById("custom-result");
const stepsContent = document.getElementById("steps-content");
const toast = document.getElementById("toast");
let toastTimer;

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

function updateFrom(sourceKey) {
  const raw = fields[sourceKey].value;
  if (!raw.trim()) {
    clearErrors();
    for (const key of Object.keys(BASES)) if (key !== sourceKey) fields[key].value = "";
    customResult.value = "";
    stepsContent.innerHTML = '<p class="empty-state">Masukkan angka untuk melihat proses konversi desimal ke biner.</p>';
    return;
  }
  let value;
  try {
    value = parseInBase(raw, BASES[sourceKey]);
  } catch (error) {
    clearErrors();
    showError(sourceKey, error.message);
    for (const key of Object.keys(BASES)) if (key !== sourceKey) fields[key].value = "";
    customResult.value = "";
    stepsContent.innerHTML = '<p class="empty-state">Periksa angka yang dimasukkan. Digit harus sesuai dengan basisnya.</p>';
    return;
  }
  clearErrors();
  for (const key of Object.keys(BASES)) {
    if (key !== sourceKey) fields[key].value = formatInBase(value, BASES[key]);
  }
  customResult.value = formatInBase(value, Number(customBase.value));
  renderSteps(value);
}

for (const key of Object.keys(BASES)) {
  fields[key].addEventListener("input", () => updateFrom(key));
  fields[key].addEventListener("keydown", (event) => {
    if (event.key === "Enter") event.preventDefault();
  });
}

customBase.addEventListener("change", () => {
  const activeKey = Object.keys(BASES).find((key) => fields[key].value.trim() && !document.querySelector('[data-field="' + key + '"]').classList.contains("invalid"));
  if (!activeKey) return;
  try { customResult.value = formatInBase(parseInBase(fields[activeKey].value, BASES[activeKey]), Number(customBase.value)); }
  catch { customResult.value = ""; }
});

document.getElementById("reset-button").addEventListener("click", () => {
  for (const input of Object.values(fields)) input.value = "";
  customResult.value = "";
  customBase.value = "2";
  clearErrors();
  stepsContent.innerHTML = '<p class="empty-state">Masukkan angka untuk melihat proses konversi desimal ke biner.</p>';
  fields.decimal.focus();
});

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1600);
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.append(helper);
  helper.select();
  const copied = document.execCommand("copy");
  helper.remove();
  if (!copied) throw new Error("Clipboard tidak tersedia.");
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", async () => {
    const input = document.getElementById(button.dataset.copy);
    if (!input.value) { notify("Belum ada hasil untuk disalin."); return; }
    try {
      await copyText(input.value);
      button.classList.add("copied");
      button.textContent = "Tersalin";
      notify("Hasil berhasil disalin.");
      setTimeout(() => { button.classList.remove("copied"); button.textContent = "Salin"; }, 1300);
    } catch {
      notify("Tidak dapat menyalin pada perangkat ini.");
    }
  });
});
