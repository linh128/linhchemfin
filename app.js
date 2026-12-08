/**
 * Thu chi — ứng dụng thu/chi tĩnh (Firebase Auth + Firestore).
 * Các phần: cấu hình, tiện ích, giao diện, xác thực, Firestore, render.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  writeBatch,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/* ============================================================
 * CẤU HÌNH FIREBASE
 * ============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyAaGHsh4GQyncnqhrNUD9LKIyhKaodOSX0",
  authDomain: "linchem-ce1cc.firebaseapp.com",
  projectId: "linchem-ce1cc",
  storageBucket: "linchem-ce1cc.firebasestorage.app",
  messagingSenderId: "520597395007",
  appId: "1:520597395007:web:2e7a05b4d85f922fa80a8a",
};

const LOGIN_EMAIL = "linhprofile@gmail.com";
const RETENTION_DAYS = 60;
const NOTE_MAX = 300;
const AMOUNT_MAX = 9_999_999_999; // rules: amount < 10_000_000_000
const WHO_VALUES = ["Linh", "Chem", "Hai Đứa"];
const THEME_KEY = "thuchi-theme";

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const txCol = collection(db, "transactions");

/* ============================================================
 * TIỆN ÍCH
 * ============================================================ */

/** Ngày local → "YYYY-MM-DD" */
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayString() {
  return toDateString(new Date());
}

/** Mốc giữ dữ liệu: hôm nay trừ 60 ngày (giờ local) */
function cutoffString() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - RETENTION_DAYS);
  return toDateString(d);
}

function parseDateString(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "YYYY-MM-DD" → "dd/mm/yyyy" */
function formatDisplayDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Phân tách hàng nghìn bằng dấu chấm: 1500000 → "1.500.000" */
function withDots(n) {
  return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatVND(amount) {
  return `${withDots(amount)} ₫`;
}

/** Chỉ giữ chữ số, trả về số nguyên (0 nếu rỗng) */
function digitsToInt(raw) {
  const digits = String(raw).replace(/\D/g, "").slice(0, 10);
  if (!digits) return 0;
  return Math.trunc(Number(digits));
}

function formatAmountInput(raw) {
  const n = digitsToInt(raw);
  if (!n) return "";
  return withDots(n);
}

function monthKey(year, monthIndex) {
  return year * 12 + monthIndex;
}

function labelMonth(year, monthIndex) {
  return `Tháng ${monthIndex + 1}/${year}`;
}

function prefixFromMonth(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

/** Tháng đầu/cuối được phép chọn (giao với cửa sổ 60 ngày, không vượt tháng hiện tại) */
function monthBounds() {
  const now = new Date();
  const cut = parseDateString(cutoffString());
  return {
    minY: cut.getFullYear(),
    minM: cut.getMonth(),
    maxY: now.getFullYear(),
    maxM: now.getMonth(),
  };
}

function clampMonth(year, monthIndex) {
  const b = monthBounds();
  const v = monthKey(year, monthIndex);
  if (v < monthKey(b.minY, b.minM)) return { year: b.minY, month: b.minM };
  if (v > monthKey(b.maxY, b.maxM)) return { year: b.maxY, month: b.maxM };
  return { year, month: monthIndex };
}

function authErrorMessage(err) {
  const code = err?.code || "";
  if (code === "auth/wrong-password" || code === "auth/invalid-credential" || code === "auth/invalid-login-credentials") {
    return "Mật khẩu không đúng. Vui lòng thử lại.";
  }
  if (code === "auth/too-many-requests") {
    return "Thử quá nhiều lần. Hãy đợi một lúc rồi thử lại.";
  }
  if (code === "auth/network-request-failed") {
    return "Lỗi mạng. Kiểm tra kết nối rồi thử lại.";
  }
  if (code === "auth/user-disabled") {
    return "Tài khoản đã bị khóa.";
  }
  return "Không đăng nhập được. Vui lòng thử lại.";
}

function firestoreErrorMessage(err) {
  const code = err?.code || "";
  if (code === "permission-denied") {
    return "Không có quyền thực hiện thao tác này.";
  }
  if (code === "unavailable" || code === "auth/network-request-failed") {
    return "Lỗi mạng. Kiểm tra kết nối rồi thử lại.";
  }
  return "Có lỗi xảy ra. Vui lòng thử lại.";
}

/* ============================================================
 * GIAO DIỆN (DOM, theme, toast)
 * ============================================================ */

const els = {
  authLoading: document.getElementById("auth-loading"),
  loginScreen: document.getElementById("login-screen"),
  app: document.getElementById("app"),
  loginForm: document.getElementById("login-form"),
  password: document.getElementById("password"),
  togglePassword: document.getElementById("toggle-password"),
  loginError: document.getElementById("login-error"),
  loginSubmit: document.getElementById("login-submit"),
  logoutBtn: document.getElementById("logout-btn"),
  themeToggle: document.getElementById("theme-toggle"),
  monthLabel: document.getElementById("month-label"),
  monthPrev: document.getElementById("month-prev"),
  monthNext: document.getElementById("month-next"),
  sumIncome: document.getElementById("sum-income"),
  sumExpense: document.getElementById("sum-expense"),
  sumBalance: document.getElementById("sum-balance"),
  sumBalanceCard: document.getElementById("sum-balance-card"),
  sumLinh: document.getElementById("sum-linh"),
  sumChem: document.getElementById("sum-chem"),
  sumBoth: document.getElementById("sum-both"),
  formTitle: document.getElementById("form-title"),
  cancelEdit: document.getElementById("cancel-edit"),
  tabExpense: document.getElementById("tab-expense"),
  tabIncome: document.getElementById("tab-income"),
  txForm: document.getElementById("tx-form"),
  txDate: document.getElementById("tx-date"),
  txAmount: document.getElementById("tx-amount"),
  whoField: document.getElementById("who-field"),
  txWho: document.getElementById("tx-who"),
  txNote: document.getElementById("tx-note"),
  noteCount: document.getElementById("note-count"),
  formError: document.getElementById("form-error"),
  txSubmit: document.getElementById("tx-submit"),
  listLoading: document.getElementById("list-loading"),
  listEmpty: document.getElementById("list-empty"),
  txList: document.getElementById("tx-list"),
  cleanupBtn: document.getElementById("cleanup-btn"),
  toast: document.getElementById("toast"),
  addTxBtn: document.getElementById("add-tx-btn"),
  txModal: document.getElementById("tx-modal"),
  txModalBackdrop: document.getElementById("tx-modal-backdrop"),
  modalClose: document.getElementById("modal-close"),
  countAll: document.getElementById("count-all"),
  countIncome: document.getElementById("count-income"),
  countExpense: document.getElementById("count-expense"),
  balanceChip: document.getElementById("balance-chip"),
};

let toastTimer = 0;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2800);
}

function showError(el, message) {
  el.textContent = message;
  el.hidden = !message;
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === "dark";
  const label = dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
  document.querySelectorAll(".js-theme-toggle").forEach((btn) => {
    btn.setAttribute("aria-label", label);
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0E1814" : "#DDF0E8");
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") {
    applyTheme(saved);
    return;
  }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(prefersDark ? "dark" : "light");
}

document.querySelectorAll(".js-theme-toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });
});

function openTxModal() {
  els.txModal.hidden = false;
  document.body.classList.add("modal-open");
}

function closeTxModal() {
  els.txModal.hidden = true;
  document.body.classList.remove("modal-open");
}

function showScreen(name) {
  els.authLoading.hidden = name !== "loading";
  els.loginScreen.hidden = name !== "login";
  els.app.hidden = name !== "app";
}

/* ============================================================
 * TRẠNG THÁI ỨNG DỤNG
 * ============================================================ */

const now = new Date();
let selectedYear = now.getFullYear();
let selectedMonth = now.getMonth();
let formType = "expense"; // "expense" | "income"
let listFilter = "all"; // "all" | "expense" | "income"
let editingId = null;
let editingCreatedAt = null;
let docsCache = []; // { id, ...data }
let unsubscribeTx = null;
let cleanupStarted = false;
let listReady = false;

function resetForm(keepType) {
  editingId = null;
  editingCreatedAt = null;
  els.formTitle.textContent = "Thêm giao dịch";
  els.txSubmit.textContent = "Thêm";
  els.tabExpense.disabled = false;
  els.tabIncome.disabled = false;
  if (!keepType) setFormType("expense");
  els.txDate.min = cutoffString();
  els.txDate.max = todayString();
  els.txDate.value = todayString();
  els.txAmount.value = "";
  els.txWho.value = "Linh";
  els.txNote.value = "";
  els.noteCount.textContent = "0";
  showError(els.formError, "");
}

function setFormType(type) {
  formType = type;
  const isExpense = type === "expense";
  els.tabExpense.classList.toggle("is-active", isExpense);
  els.tabIncome.classList.toggle("is-active", !isExpense);
  els.tabExpense.setAttribute("aria-selected", String(isExpense));
  els.tabIncome.setAttribute("aria-selected", String(!isExpense));
  els.whoField.hidden = !isExpense;
}

function updateMonthNav() {
  const b = monthBounds();
  const cur = monthKey(selectedYear, selectedMonth);
  els.monthLabel.textContent = labelMonth(selectedYear, selectedMonth);
  els.monthPrev.disabled = cur <= monthKey(b.minY, b.minM);
  els.monthNext.disabled = cur >= monthKey(b.maxY, b.maxM);
}

function shiftMonth(delta) {
  const raw = selectedMonth + delta;
  let year = selectedYear;
  let month = raw;
  if (month < 0) {
    month = 11;
    year -= 1;
  } else if (month > 11) {
    month = 0;
    year += 1;
  }
  const clamped = clampMonth(year, month);
  selectedYear = clamped.year;
  selectedMonth = clamped.month;
  updateMonthNav();
  renderAll();
}

/* ============================================================
 * XÁC THỰC
 * ============================================================ */

els.togglePassword.addEventListener("click", () => {
  const hidden = els.password.type === "password";
  els.password.type = hidden ? "text" : "password";
  els.togglePassword.textContent = hidden ? "Ẩn" : "Hiện";
  els.togglePassword.setAttribute("aria-pressed", String(hidden));
  els.togglePassword.setAttribute("aria-label", hidden ? "Ẩn mật khẩu" : "Hiện mật khẩu");
});

els.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError(els.loginError, "");
  const password = els.password.value;
  if (!password) {
    showError(els.loginError, "Vui lòng nhập mật khẩu.");
    return;
  }
  els.loginSubmit.disabled = true;
  try {
    await signInWithEmailAndPassword(auth, LOGIN_EMAIL, password);
  } catch (err) {
    console.error(err);
    showError(els.loginError, authErrorMessage(err));
  } finally {
    els.loginSubmit.disabled = false;
  }
});

els.logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (err) {
    console.error(err);
    showToast("Không đăng xuất được. Thử lại nhé.");
  }
});

setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error(err);
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    showScreen("app");
    startApp();
  } else {
    stopApp();
    showScreen("login");
  }
});

/* ============================================================
 * FIRESTORE
 * ============================================================ */

async function deleteOlderThanCutoff() {
  const cutoff = cutoffString();
  const oldQuery = query(txCol, where("date", "<", cutoff));
  const snap = await getDocs(oldQuery);
  if (snap.empty) return 0;

  const list = snap.docs;
  let deleted = 0;
  for (let i = 0; i < list.length; i += 400) {
    const batch = writeBatch(db);
    const chunk = list.slice(i, i + 400);
    chunk.forEach((item) => batch.delete(item.ref));
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
}

function subscribeTransactions() {
  if (unsubscribeTx) unsubscribeTx();
  listReady = false;
  els.listLoading.hidden = false;
  els.listEmpty.hidden = true;
  els.txList.replaceChildren();

  const liveQuery = query(
    txCol,
    where("date", ">=", cutoffString()),
    orderBy("date", "desc")
  );

  unsubscribeTx = onSnapshot(
    liveQuery,
    (snap) => {
      docsCache = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      listReady = true;
      renderAll();
    },
    (err) => {
      console.error(err);
      listReady = true;
      els.listLoading.hidden = true;
      showToast(firestoreErrorMessage(err));
    }
  );
}

function buildPayload({ type, date, amount, who, note, createdAt }) {
  const payload = {
    type,
    date,
    amount,
    note,
    createdAt,
  };
  if (type === "expense") payload.who = who;
  return payload;
}

async function saveTransaction(payload) {
  if (editingId) {
    await updateDoc(doc(db, "transactions", editingId), payload);
  } else {
    await addDoc(txCol, payload);
  }
}

function startApp() {
  const clamped = clampMonth(selectedYear, selectedMonth);
  selectedYear = clamped.year;
  selectedMonth = clamped.month;
  updateMonthNav();
  resetForm(false);
  subscribeTransactions();

  if (!cleanupStarted) {
    cleanupStarted = true;
    deleteOlderThanCutoff().catch((err) => {
      console.error("Dọn dữ liệu cũ thất bại:", err);
    });
  }
}

function stopApp() {
  if (unsubscribeTx) {
    unsubscribeTx();
    unsubscribeTx = null;
  }
  docsCache = [];
  listReady = false;
  cleanupStarted = false;
  resetForm(false);
}

/* ============================================================
 * FORM THÊM / SỬA
 * ============================================================ */

els.tabExpense.addEventListener("click", () => {
  if (editingId) return;
  setFormType("expense");
});

els.tabIncome.addEventListener("click", () => {
  if (editingId) return;
  setFormType("income");
});

els.txAmount.addEventListener("input", () => {
  els.txAmount.value = formatAmountInput(els.txAmount.value);
});

els.txNote.addEventListener("input", () => {
  els.noteCount.textContent = String(els.txNote.value.length);
});

function dismissTxModal() {
  resetForm(true);
  closeTxModal();
}

els.cancelEdit.addEventListener("click", () => {
  dismissTxModal();
});

els.modalClose.addEventListener("click", () => {
  dismissTxModal();
});

els.txModalBackdrop.addEventListener("click", () => {
  dismissTxModal();
});

els.addTxBtn.addEventListener("click", () => {
  resetForm(false);
  openTxModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !els.txModal.hidden) dismissTxModal();
});

document.querySelectorAll(".quick-amt").forEach((btn) => {
  btn.addEventListener("click", () => {
    const add = Number(btn.dataset.quick) || 0;
    const next = Math.min(AMOUNT_MAX, digitsToInt(els.txAmount.value) + add);
    els.txAmount.value = formatAmountInput(String(next));
  });
});

function validateForm() {
  const date = els.txDate.value;
  const min = cutoffString();
  const max = todayString();
  const amount = digitsToInt(els.txAmount.value);
  const note = els.txNote.value.trim();
  const who = els.txWho.value;

  if (!date) return "Vui lòng chọn ngày.";
  if (date.length !== 10) return "Ngày không hợp lệ.";
  if (date < min) return "Chỉ được nhập giao dịch trong 60 ngày gần nhất.";
  if (date > max) return "Không thể chọn ngày trong tương lai.";
  if (!amount || amount <= 0) return "Vui lòng nhập số tiền lớn hơn 0.";
  if (amount > AMOUNT_MAX) return "Số tiền quá lớn.";
  if (formType === "expense" && !WHO_VALUES.includes(who)) {
    return "Vui lòng chọn người chi.";
  }
  if (note.length > NOTE_MAX) return "Ghi chú tối đa 300 ký tự.";
  return null;
}

els.txForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  showError(els.formError, "");
  const errMsg = validateForm();
  if (errMsg) {
    showError(els.formError, errMsg);
    return;
  }

  const payload = buildPayload({
    type: formType,
    date: els.txDate.value,
    amount: digitsToInt(els.txAmount.value),
    who: els.txWho.value,
    note: els.txNote.value.trim(),
    createdAt: editingId ? editingCreatedAt : serverTimestamp(),
  });

  els.txSubmit.disabled = true;
  try {
    await saveTransaction(payload);
    showToast(editingId ? "Đã lưu thay đổi." : "Đã thêm giao dịch.");
    resetForm(true);
    closeTxModal();
  } catch (err) {
    console.error(err);
    showError(els.formError, firestoreErrorMessage(err));
  } finally {
    els.txSubmit.disabled = false;
  }
});

function beginEdit(item) {
  editingId = item.id;
  editingCreatedAt = item.createdAt;
  setFormType(item.type);
  els.tabExpense.disabled = true;
  els.tabIncome.disabled = true;
  els.formTitle.textContent = "Sửa giao dịch";
  els.txSubmit.textContent = "Lưu";
  els.txDate.min = cutoffString();
  els.txDate.max = todayString();
  els.txDate.value = item.date;
  els.txAmount.value = formatAmountInput(String(item.amount));
  if (item.type === "expense") els.txWho.value = item.who;
  els.txNote.value = item.note || "";
  els.noteCount.textContent = String(els.txNote.value.length);
  showError(els.formError, "");
  openTxModal();
}

/* ============================================================
 * RENDER
 * ============================================================ */

function monthDocs() {
  const prefix = prefixFromMonth(selectedYear, selectedMonth);
  return docsCache.filter((t) => typeof t.date === "string" && t.date.startsWith(prefix));
}

function visibleDocs() {
  const list = monthDocs().filter((t) => listFilter === "all" || t.type === listFilter);
  list.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return tb - ta;
  });
  return list;
}

function renderSummary() {
  const list = monthDocs();
  let income = 0;
  let expense = 0;
  const byWho = { Linh: 0, Chem: 0, "Hai Đứa": 0 };

  for (const t of list) {
    const amount = Number(t.amount) || 0;
    if (t.type === "income") income += amount;
    if (t.type === "expense") {
      expense += amount;
      if (byWho[t.who] !== undefined) byWho[t.who] += amount;
    }
  }

  const balance = income - expense;
  const nIncome = list.filter((t) => t.type === "income").length;
  const nExpense = list.filter((t) => t.type === "expense").length;
  els.sumIncome.textContent = formatVND(income);
  els.sumExpense.textContent = formatVND(expense);
  els.sumBalance.textContent = formatVND(balance);
  els.sumBalanceCard.classList.toggle("is-positive", balance >= 0);
  els.sumBalanceCard.classList.toggle("is-negative", balance < 0);
  els.balanceChip.textContent = balance < 0 ? "Chi vượt thu" : "Còn dư";
  els.balanceChip.classList.toggle("is-positive", balance >= 0);
  els.balanceChip.classList.toggle("is-negative", balance < 0);
  els.countAll.textContent = String(list.length);
  els.countIncome.textContent = String(nIncome);
  els.countExpense.textContent = String(nExpense);
  els.sumLinh.textContent = formatVND(byWho.Linh);
  els.sumChem.textContent = formatVND(byWho.Chem);
  els.sumBoth.textContent = formatVND(byWho["Hai Đứa"]);
}

function renderList() {
  if (!listReady) {
    els.listLoading.hidden = false;
    els.listEmpty.hidden = true;
    els.txList.replaceChildren();
    return;
  }

  els.listLoading.hidden = true;
  const items = visibleDocs();
  els.txList.replaceChildren();

  if (items.length === 0) {
    els.listEmpty.hidden = false;
    els.listEmpty.textContent =
      listFilter === "all"
        ? "Chưa có giao dịch nào trong tháng này"
        : "Không có giao dịch phù hợp";
    return;
  }

  els.listEmpty.hidden = true;

  for (const item of items) {
    const isExpense = item.type === "expense";
    const li = document.createElement("li");
    li.className = "tx-item";

    const icon = document.createElement("div");
    icon.className = `tx-icon ${isExpense ? "is-expense" : "is-income"}`;
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = isExpense
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"></path></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7L7 17M16 17H7V8"></path></svg>';

    const body = document.createElement("div");
    body.className = "tx-body";

    const title = document.createElement("div");
    title.className = "tx-title";
    title.textContent = item.note || (isExpense ? item.who || "Khoản chi" : "Khoản thu");

    const meta = document.createElement("div");
    meta.className = "tx-meta";

    const dateEl = document.createElement("span");
    dateEl.textContent = formatDisplayDate(item.date);
    meta.append(dateEl);

    if (isExpense && item.who) {
      const whoEl = document.createElement("span");
      whoEl.className =
        "who-badge " +
        (item.who === "Hai Đứa" ? "who-duo" : item.who === "Linh" ? "who-linh" : "who-chem");
      whoEl.textContent = item.who;
      meta.append(whoEl);
    }

    body.append(title, meta);

    const side = document.createElement("div");
    side.className = "tx-side";

    const amountEl = document.createElement("div");
    amountEl.className = `tx-amount ${isExpense ? "is-expense" : "is-income"}`;
    const sign = isExpense ? "−" : "+";
    amountEl.textContent = `${sign}${formatVND(item.amount)}`;

    const actions = document.createElement("div");
    actions.className = "tx-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.setAttribute("aria-label", "Sửa giao dịch");
    editBtn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"></path><path d="M13.5 6.5l4 4"></path></svg>';
    editBtn.addEventListener("click", () => beginEdit(item));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.setAttribute("aria-label", "Xóa giao dịch");
    delBtn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"></path></svg>';
    delBtn.addEventListener("click", () => confirmDelete(item));

    actions.append(editBtn, delBtn);
    side.append(amountEl, actions);
    li.append(icon, body, side);
    els.txList.append(li);
  }
}

function renderAll() {
  renderSummary();
  renderList();
}

async function confirmDelete(item) {
  const ok = window.confirm("Xóa giao dịch này? Thao tác không hoàn tác được.");
  if (!ok) return;
  try {
    await deleteDoc(doc(db, "transactions", item.id));
    if (editingId === item.id) dismissTxModal();
    showToast("Đã xóa giao dịch.");
  } catch (err) {
    console.error(err);
    showToast(firestoreErrorMessage(err));
  }
}

/* ============================================================
 * ĐIỀU KHIỂN THÁNG, LỌC, DỌN DỮ LIỆU
 * ============================================================ */

els.monthPrev.addEventListener("click", () => shiftMonth(-1));
els.monthNext.addEventListener("click", () => shiftMonth(1));

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    listFilter = chip.dataset.filter;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("is-active", c === chip));
    renderList();
  });
});

els.cleanupBtn.addEventListener("click", async () => {
  const ok = window.confirm(
    "Xóa mọi giao dịch cũ hơn 60 ngày? Thao tác không hoàn tác được."
  );
  if (!ok) return;
  els.cleanupBtn.disabled = true;
  try {
    const n = await deleteOlderThanCutoff();
    showToast(n === 0 ? "Không có dữ liệu cũ để xóa." : `Đã xóa ${n} giao dịch cũ.`);
  } catch (err) {
    console.error(err);
    showToast(firestoreErrorMessage(err));
  } finally {
    els.cleanupBtn.disabled = false;
  }
});

/* Khởi tạo giao diện (auth loading đã hiện sẵn trong HTML) */
initTheme();
updateMonthNav();
resetForm(false);
