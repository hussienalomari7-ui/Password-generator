// مجموعات الأحرف
const CHARSETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  nums:  "0123456789",
  syms:  "!@#$%^&*()_+[]{}|;:,.<>?/`~-=\\'\\\""
};
const AMBIGUOUS = new Set(["O","0","I","l","1","|","`"]);

// عناصر الواجهة
const lengthRange   = document.getElementById('lengthRange');
const lengthNumber  = document.getElementById('lengthNumber');
const lowerEl       = document.getElementById('lowercase');
const upperEl       = document.getElementById('uppercase');
const numsEl        = document.getElementById('numbers');
const symsEl        = document.getElementById('symbols');
const noAmbiguousEl = document.getElementById('noAmbiguous');
const noRepeatEl    = document.getElementById('noRepeat');

const generateBtn = document.getElementById('generateBtn');
const regenBtn    = document.getElementById('regenBtn');
const copyBtn     = document.getElementById('copyBtn');
const resultEl    = document.getElementById('result');
const msgEl       = document.getElementById('msg');
const errEl       = document.getElementById('err');

const strengthFill = document.getElementById('strengthFill');
const strengthText = document.getElementById('strengthText');
const entropyText  = document.getElementById('entropyText');

// مزامنة الطول
function syncLength(fromRange) {
  if (fromRange) lengthNumber.value = lengthRange.value;
  else lengthRange.value = clamp(lengthNumber.value, 4, 64);
}
lengthRange.addEventListener('input', () => syncLength(true));
lengthNumber.addEventListener('input', () => syncLength(false));

// أحداث الأزرار
generateBtn.addEventListener('click', generatePassword);
regenBtn.addEventListener('click', () => generatePassword(true));
copyBtn.addEventListener('click', copyPassword);

// دوال مساعدة
function clamp(v, min, max) {
  v = parseInt(v, 10) || min;
  return Math.max(min, Math.min(max, v));
}
function secureRandomInt(max) {
  const arr = new Uint32Array(1);
  const limit = Math.floor(0xFFFFFFFF / max) * max;
  let x;
  do { crypto.getRandomValues(arr); x = arr[0]; } while (x >= limit);
  return x % max;
}
function pickChar(pool) {
  return pool[secureRandomInt(pool.length)];
}
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}
function buildPool() {
  let pools = [];
  if (lowerEl.checked) pools.push(CHARSETS.lower);
  if (upperEl.checked) pools.push(CHARSETS.upper);
  if (numsEl.checked)  pools.push(CHARSETS.nums);
  if (symsEl.checked)  pools.push(CHARSETS.syms);

  if (pools.length === 0) throw new Error('اختر نوعًا واحدًا على الأقل.');

  let merged = pools.join('');
  if (noAmbiguousEl.checked) {
    merged = [...merged].filter(ch => !AMBIGUOUS.has(ch)).join('');
  }
  return { pools, merged };
}

// التوليد
function generatePassword(isRegenerate = false) {
  errEl.textContent = ''; msgEl.textContent = '';
  const len = clamp(lengthNumber.value, 4, 64);

  let pools, merged;
  try { ({ pools, merged } = buildPool()); }
  catch (e) { errEl.textContent = e.message; return; }

  if (merged.length === 0) {
    errEl.textContent = 'بعد الاستبعاد لا يوجد أحرف كافية.';
    return;
  }

  const chars = [];
  for (const pool of pools) {
    let candidate = pickChar(pool);
    if (noAmbiguousEl.checked && AMBIGUOUS.has(candidate)) {
      let tries = 0;
      do { candidate = pickChar(pool); tries++; }
      while (AMBIGUOUS.has(candidate) && tries < 20);
    }
    chars.push(candidate);
  }

  while (chars.length < len) {
    let c = pickChar(merged);
    if (noRepeatEl.checked && chars.length > 0 && c === chars[chars.length - 1]) continue;
    chars.push(c);
  }

  shuffle(chars);
  const password = chars.join('');
  resultEl.value = password;

  regenBtn.disabled = false;
  copyBtn.disabled = false;

  const poolSize = new Set(merged).size;
  const entropy = (Math.log2(poolSize) * len) || 0;
  updateStrength(entropy);

  if (!isRegenerate) msgEl.textContent = 'تم التوليد ✅';
}

// تحديث قوة كلمة المرور
function updateStrength(entropy) {
  entropyText.textContent = `Entropy: ${entropy.toFixed(1)} bits`;
  let pct = Math.min(100, (entropy / 100) * 100);
  strengthFill.style.width = pct + '%';

  let label = 'ضعيفة';
  if (entropy >= 45 && entropy < 64) label = 'متوسطة';
  else if (entropy >= 64 && entropy < 80) label = 'قوية';
  else if (entropy >= 80) label = 'قوية جدًا';

  strengthText.textContent = `القوة: ${label}`;
}

// النسخ
async function copyPassword() {
  const val = resultEl.value;
  if (!val) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(val);
    } else {
      resultEl.select();
      document.execCommand('copy');
      resultEl.blur();
    }
    msgEl.textContent = 'تم النسخ 📋';
  } catch {
    errEl.textContent = 'تعذّر النسخ. انسخ يدويًا.';
  }
}
