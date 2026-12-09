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
const sourceBase = document.getElementById("source-base");
const targetBase = document.getElementById("target-base");
const historyList = document.getElementById("history-list");
const directInput = document.getElementById("direct-input");
const directOutput = document.getElementById("direct-output");
const HISTORY_KEY = "basisx-history-v1";
let lastHistoryValue = null;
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
  const base = Number(targetBase.value);
  const negative = value < 0n;
  let current = negative ? -value : value;
  const digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const rows = [];
  if (current === 0n) rows.push({n:"0",q:"0",r:"0"});
  while (current > 0n && rows.length < 500) {
    const q = current / BigInt(base), r = current % BigInt(base);
    rows.push({n:current.toString(),q:q.toString(),r:digits[Number(r)]});
    current = q;
  }
  const items = rows.map(row => '<li><span>'+row.n+'</span> ÷ '+base+' = '+row.q+'，余 '+ '<strong>'+row.r+'</strong></li>').join("");
  const result = formatInBase(value, base, false);
  stepsContent.innerHTML = '<p class="steps-note">Metode pembagian berulang dengan basis tujuan '+base+'. Setiap sisa pembagian menjadi digit hasil.</p><ol>'+items+'</ol><p class="steps-note">Baca sisa dari bawah ke atas'+(negative?' lalu tambahkan tanda minus':'')+'. Hasil basis '+base+': <strong>'+result+'</strong>.</p>';
  if (rows.length >= 500 && current > 0n) stepsContent.insertAdjacentHTML("beforeend", '<p class="empty-state">Langkah dibatasi 500 baris untuk menjaga tampilan tetap ringan.</p>');
}
function getHistory() { try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; } }
function saveHistory(value) {
  const item={value:value.toString(),decimal:formatInBase(value,10,false),binary:formatInBase(value,2),octal:formatInBase(value,8,false),hex:formatInBase(value,16,false),time:Date.now()};
  const list=getHistory().filter(x=>x.value!==item.value); list.unshift(item);
  localStorage.setItem(HISTORY_KEY,JSON.stringify(list.slice(0,20))); renderHistory();
}
function renderHistory() {
  const list=getHistory();
  historyList.innerHTML=list.length?list.map((x,i)=>'<button type="button" class="history-item" data-history="'+i+'"><strong>'+x.decimal+'</strong><span>BIN '+x.binary+' · OCT '+x.octal+' · HEX '+x.hex+'</span></button>').join(""):'<p class="empty-state">Belum ada riwayat.</p>';
}
function updateDigitGuide() {
  const b=Number(sourceBase.value), chars="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  document.getElementById("digit-guide-title").textContent="Panduan digit · Basis "+b;
  document.getElementById("digit-guide-text").textContent="Digit valid: "+chars.slice(0,b).split("").join("  ") + (b>10?". Huruf A–"+chars[b-1]+" mewakili nilai 10–"+(b-1)+".":".");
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
  sourceBase.value=String(BASES[sourceKey]); renderSteps(value); updateDigitGuide();
  if (lastHistoryValue !== value.toString()) { saveHistory(value); lastHistoryValue=value.toString(); }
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
    sourceBase.value=String(Number(customBase.value)); renderSteps(value); updateDigitGuide();
    if (lastHistoryValue !== value.toString()) { saveHistory(value); lastHistoryValue=value.toString(); }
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
customInput.addEventListener("focus", showCustomKeypad);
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
  lastHistoryValue=null; fields.decimal.focus();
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

function updateDirectConversion(){
  if(!directInput.value.trim()){directOutput.value="";return;}
  try{
    const value=parseInBase(directInput.value,Number(sourceBase.value));
    directOutput.value=formatInBase(value,Number(targetBase.value),false);
    document.getElementById("digit-guide-text").textContent="Digit valid untuk basis asal "+sourceBase.value+": "+"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0,Number(sourceBase.value)).split("").join("  ")+".";
  }catch(error){directOutput.value="";document.getElementById("digit-guide-text").textContent=error.message;}
}
document.getElementById("swap-bases").addEventListener("click",()=>{
  const a=sourceBase.value; sourceBase.value=targetBase.value; targetBase.value=a;
  const old=directInput.value;directInput.value=directOutput.value;directOutput.value=old;
  updateDigitGuide();updateDirectConversion();
});
sourceBase.addEventListener("change",()=>{updateDigitGuide();updateDirectConversion();});
targetBase.addEventListener("change",updateDirectConversion);
directInput.addEventListener("input",updateDirectConversion);
document.getElementById("copy-all").addEventListener("click",async()=>{
  const lines=Object.entries(BASES).map(([k,b])=>k.toUpperCase()+" (basis "+b+"): "+(fields[k].value||"—"));
  lines.push("CUSTOM (basis "+customBase.value+"): "+(customResult.value||"—"));
  try{await copyText(lines.join("\n"));notify("Semua hasil berhasil disalin.");}catch{notify("Tidak dapat menyalin hasil.");}
});
document.getElementById("theme-toggle").addEventListener("click",()=>{
  const light=document.body.classList.toggle("light-theme");
  localStorage.setItem("basisx-theme",light?"light":"dark");
  document.getElementById("theme-toggle").textContent=light?"☾ Tema gelap":"☼ Tema terang";
});
if(localStorage.getItem("basisx-theme")==="light"){document.body.classList.add("light-theme");document.getElementById("theme-toggle").textContent="☾ Tema gelap";}
document.getElementById("example-select").addEventListener("change",e=>{document.getElementById("load-example").dataset.value=e.target.value;});
document.getElementById("load-example").addEventListener("click",()=>{
  const value=document.getElementById("example-select").value;
  if(value===""){notify("Pilih contoh angka terlebih dahulu.");return;}
  fields.decimal.value=value; updateFrom("decimal"); fields.decimal.focus();
});
historyList.addEventListener("click",e=>{
  const button=e.target.closest("[data-history]");if(!button)return;
  const item=getHistory()[Number(button.dataset.history)];if(!item)return;
  fields.decimal.value=item.decimal;updateFrom("decimal");notify("Riwayat dimuat.");
});
document.getElementById("clear-history").addEventListener("click",()=>{
  localStorage.removeItem(HISTORY_KEY);renderHistory();notify("Riwayat dihapus.");
});
renderHistory();updateDigitGuide();
