// 디비알림봇 명령어 처리
// - 보고 방: /광고(기간·일별 가능), /상담(대출), /상담가전, /상담현금화, /정산 (하루 또는 기간), /잔액, /환율, /송금 (하루 또는 기간), /오다 (고객별 총 납부액), /오다상세 (납부 내역 전체), /대행비, /대행비시작, /메뉴 (+ 버튼)
// - 디비 (여성대출) 방: /삭제, /보고 (기간 가능)
// - 디비 (가전공구) 방: /삭제, /보고 (기간 가능), /상담 (+ 날짜)
// - DB (현금화) 방: /삭제, /보고 (기간 가능), /상담 (+ 날짜)
// - 지출 방: 이체 사진·글 → AI가 읽고 [저장] → 정산 탭 지출 (/도움)
const LEAD_CHAT = "-5318830146";   // 디비 (여성대출) 방
const REPORT_CHAT = "-5391256412"; // 보고 방
const GAJEON_CHAT = "-5235472796"; // 디비 (가전공구) 방
const CASH_CHAT = "-5498536819";   // DB (현금화) 방

// 보고 방 광고 보고에 보일 사업 (광고를 다시 시작하면 true로 바꾸기)
const SHOW_GAJEON = false;
const SHOW_CASH = false;

// 계정 C 광고비 기준일
// - CASH_START 전날까지: 여성대출
// - CASH_START ~ LOAN_AGAIN_START 전날: 현금화
// - LOAN_AGAIN_START부터: 다시 여성대출 (메타 계정 이름 "여성대출 02")
const CASH_START = "2026-11-21";
const LOAN_AGAIN_START = "2026-12-09";

// 일별 보고 최대 일수
const MAX_DAILY_DAYS = 62;

// 버튼 방식
// "both"     = 입력창 아래 버튼(A) + 고정 메시지 버튼(B)
// "pinned"   = 고정 메시지 버튼(B)만
// "keyboard" = 입력창 아래 버튼(A)만
const BUTTON_MODE = "both";

const BTN_ADS = "📊 광고";
const BTN_CONSULT = "💬 상담";
const BTN_CONSULT_OLD = "💬 상담(대출)"; // 예전 입력창 버튼
const BTN_CONSULT_G = "🛒 상담(가전)";
const BTN_CONSULT_C = "💰 상담(현금화)";
const BTN_SETTLE = "🧾 정산";
const BTN_CARD = "💳 잔액";
const BTN_RATE = "💱 환율";
const BTN_REMIT = "💸 송금";
const BTN_ODA = "📒 오다";
const BTN_AGENCY = "💼 대행비";

// /메뉴를 입력하면 고정되는 안내문 (명령어 전체 + 예시)
const GUIDE_TEXT =
  "📋 보고 메뉴\n" +
  "버튼: 광고 · 정산 · 상담 · 오다 · 잔액 · 대행비\n" +
  "환율 · 송금 등 나머지는 아래 명령어를 입력하세요.\n" +
  "날짜는 오늘 / 어제 / 11/13 / 2026-11-13 모두 가능해요.\n" +
  "\n" +
  "📊 광고비\n" +
  "/광고 → 오늘 (여성대출·카드한도)\n" +
  "/광고 어제\n" +
  "/광고 3일 → 최근 3일 합계\n" +
  "/광고 이번달 → 1일부터 오늘까지\n" +
  "/광고 11/16~11/18 → 기간 합계\n" +
  "/광고 7일 일별 → 날짜마다 한 줄 (최근 7일)\n" +
  "/광고 이번달 일별, /광고 11/1~11/15 일별\n" +
  "\n" +
  "🧾 정산\n" +
  "/정산 → 오늘 수입·지출·수익, 월 누적\n" +
  "/정산 어제, /정산 11/13 → 그 날\n" +
  "/정산 이번달, /정산 7일 → 기간 합계 + 날짜별\n" +
  "/정산 11/1~11/15 → 기간 합계\n" +
  "/정산 주별 → 처음부터 지금까지 월~일 주차별\n" +
  "/정산 11월 주별, /정산 이번달 주별 → 그 기간만 주차별\n" +
  "※ [미결제]·[예상 매출]은 날짜와 상관없이 지금 기준\n" +
  "※ tr 금액은 하나은행 매매기준율(네이버)로 계산\n" +
  "\n" +
  "💱 환율\n" +
  "/환율 → 하나은행 매매기준율 (네이버 기준)\n" +
  "/환율 15 → 15tr이 몇 만원인지\n" +
  "\n" +
  "💸 송금 정산 (계좌주별 2%)\n" +
  "/송금 → 오늘 계좌주별 받은 금액·정산액\n" +
  "/송금 어제, /송금 12/3 → 그 날\n" +
  "/송금 이번달, /송금 7일, /송금 12/1~12/5 → 기간 합계 + 날짜별\n" +
  "※ [밀린 미지급]은 날짜와 상관없이 지금 기준\n" +
  "\n" +
  "📒 대출 고객 납부\n" +
  "/오다 → 고객 이름 · 총 납부액만 (최근 납부 고객부터)\n" +
  "/오다상세 → 고객별 서류·차수·금액·날짜 전체 내역\n" +
  "\n" +
  "💬 상담 현황\n" +
  "/상담 → 여성대출 오늘 상담 진행 (시작 지점·상담 수·남은 수)\n" +
  "/상담 어제, /상담 12/9 → 그 날\n" +
  "※ 시작 지점은 자동, 바꾸려면 시트 메뉴 상담 → 여기부터 시작\n" +
  "\n" +
  "💼 대행비 (광고비 15% 선입금 정산)\n" +
  "/대행비 → 기준일부터 지금까지 광고비 15% vs 입금한 대행비\n" +
  "/대행비시작 12/14 → 기준일 바꾸기 (다시 바꿀 때까지 유지)\n" +
  "/대행비 12/7, /대행비 12/7~12/13 → 그 기간만 한 번 보기\n" +
  "※ 입금 대행비 = 정산 탭 지출 중 항목이 \"대행비\"인 줄\n" +
  "\n" +
  "💳 카드 현황 (카드정리 탭)\n" +
  "/잔액 → 카드별 납부일·납부금액·남은 한도, 납부 합계(만원)\n" +
  "/충전 → 오늘 VP 한도 복구 합계 + 남은 한도 (/충전 어제, /충전 이번달)\n" +
  "\n" +
  "📝 시트 사용 (예상,미결제 탭)\n" +
  "처리 칸 비움 = 예상, 미결제 = 입금 전, 완료 = 정산 수입에 오늘 날짜로 자동 추가\n" +
  "\n" +
  "📝 시트 사용 (송금)\n" +
  "송금기록 탭에 계좌·받은 금액(동)·보낸 금액(원) 입력, 송금정산 탭에서 지급완료 체크\n" +
  "\n" +
  "🛠 디비 방 (여성대출)\n" +
  "/보고, /보고 3일, /보고 이번달 → 그 방 광고 보고\n" +
  "디비 알림에 답장으로 /삭제 → 개수에서 제외\n" +
  "\n" +
  "🔔 자동 알림\n" +
  "새 디비 접수, 광고계정 이상, 60분 지출 없음, 카드 한도 복구·부족\n" +
  "\n" +
  "메뉴가 안 보이면 /메뉴";

// 여성대출 광고계정 중 처음부터 여성대출인 계정 (환경변수가 없는 계정은 건너뜀)
const LOAN_ACCOUNTS = [
  { label: "계정A", id: process.env.META_ACCOUNT_A, token: process.env.META_TOKEN_A },
  { label: "계정B", id: process.env.META_ACCOUNT_B, token: process.env.META_TOKEN_B },
];

// 계정 C: CASH_START 전날까지는 여성대출, 그 날부터는 현금화
const ACCOUNT_C = { label: "계정C", id: process.env.META_ACCOUNT_C, token: process.env.META_TOKEN_C };

// 가전공구 광고계정 (계정 A와 같은 비즈니스 관리자 → A 토큰 사용)
const GAJEON_ACCOUNTS = [
  { label: "최저가공구", id: process.env.META_ACCOUNT_GAJEON, token: process.env.META_TOKEN_A },
];

const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
const BOT = process.env.TELEGRAM_BOT_TOKEN;

const sbHeaders = {
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  "Content-Type": "application/json",
};

const useKeyboard = BUTTON_MODE === "keyboard" || BUTTON_MODE === "both";
const usePinned = BUTTON_MODE === "pinned" || BUTTON_MODE === "both";

// A: 입력창 아래 버튼
const REPLY_KEYBOARD = {
  keyboard: [
    [{ text: BTN_ADS }, { text: BTN_SETTLE }, { text: BTN_CONSULT }],
    [{ text: BTN_ODA }, { text: BTN_CARD }, { text: BTN_AGENCY }],
  ],
  resize_keyboard: true,
  is_persistent: true,
};

// B: 메시지에 붙는 버튼
const INLINE_MENU = {
  inline_keyboard: [
    [
      { text: BTN_ADS, callback_data: "ads" },
      { text: BTN_SETTLE, callback_data: "settle" },
      { text: BTN_CONSULT, callback_data: "consult" },
    ],
    [
      { text: BTN_ODA, callback_data: "oda" },
      { text: BTN_CARD, callback_data: "card" },
      { text: BTN_AGENCY, callback_data: "agency" },
    ],
  ],
};

// 텔레그램 API 호출
async function tg(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${BOT}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

// 굵게 표시(HTML)용: 시트에 입력한 글자 안전하게 바꾸기
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ===== 날짜 =====

function kstNow() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000);
}

function ymd(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function kstToday() {
  return ymd(kstNow());
}

function addDays(date, n) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return ymd(d);
}

function nextDay(date) {
  return addDays(date, 1);
}

// 두 날짜(YYYY-MM-DD) 사이 일수 (b - a)
function daysBetween(a, b) {
  return Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 86400000);
}

function shortLabel(date) {
  const [, m, d] = date.split("-");
  return `${Number(m)}/${Number(d)}`;
}

function kstTimeLabel() {
  const now = kstNow();
  const hh = String(now.getUTCHours()).padStart(2, "0");
  const mm = String(now.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

// 날짜 하나 읽기. 없으면 오늘, 형식이 틀리면 null
function parseDateArg(arg) {
  const s = (arg || "").trim();
  if (!s || s === "오늘") return kstToday();
  if (s === "어제") return addDays(kstToday(), -1);

  let m = s.match(/^(\d{4})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;

  // 연도 없이 쓴 날짜(12/28)는 올해로 보되, 오늘보다 한 달 넘게 뒤면 작년으로 봄
  // (1월에 "/정산 12/28"을 치면 작년 12/28, "/정산 12/20~1/5"도 작년 12/20 ~ 올해 1/5)
  m = s.match(/^(\d{1,2})\s*[\/.\-]\s*(\d{1,2})$/);
  if (m) {
    const y = kstNow().getUTCFullYear();
    const md = `${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
    const d = `${y}-${md}`;
    return daysBetween(kstToday(), d) > 31 ? `${y - 1}-${md}` : d;
  }
  return null;
}

// 기간 읽기 (광고·정산 보고용). 형식이 틀리면 null
function parseRangeArg(arg) {
  const s = (arg || "").trim().replace(/\s+/g, "");
  const today = kstToday();

  if (s === "이번달") return { from: today.slice(0, 8) + "01", to: today };

  // 지난달 → 지난달 1일 ~ 말일
  if (s === "지난달") {
    const thisFirst = today.slice(0, 8) + "01";
    const lastEnd = addDays(thisFirst, -1);
    return { from: lastEnd.slice(0, 8) + "01", to: lastEnd };
  }

  // 11월 → 11월 1일 ~ 말일 (이번 달이면 오늘까지, 아직 안 온 달이면 작년)
  let m = s.match(/^(\d{1,2})월$/);
  if (m) {
    const mon = Number(m[1]);
    if (mon < 1 || mon > 12) return null;
    let y = Number(today.slice(0, 4));
    let from = `${y}-${String(mon).padStart(2, "0")}-01`;
    if (from > today) {
      y -= 1;
      from = `${y}-${String(mon).padStart(2, "0")}-01`;
    }
    const nextFirst =
      mon === 12 ? `${y + 1}-01-01` : `${y}-${String(mon + 1).padStart(2, "0")}-01`;
    const end = addDays(nextFirst, -1);
    return { from, to: end < today ? end : today };
  }

  m = s.match(/^(\d{1,3})일$/);
  if (m) {
    const n = Number(m[1]);
    if (n < 1) return null;
    return { from: addDays(today, -(n - 1)), to: today };
  }

  if (s.includes("~")) {
    const [a, b] = s.split("~");
    const from = parseDateArg(a);
    const to = parseDateArg(b);
    if (!from || !to) return null;
    return from <= to ? { from, to } : { from: to, to: from };
  }

  const d = parseDateArg(s);
  return d ? { from: d, to: d } : null;
}
function titleSuffix(date) {
  return date === kstToday()
    ? `오늘 ${shortLabel(date)} ${kstTimeLabel()} 기준`
    : shortLabel(date);
}

function rangeSuffix(from, to) {
  if (from === to) return titleSuffix(from);
  const days = Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
  let t = `${shortLabel(from)}~${shortLabel(to)}, ${days}일`;
  if (to === kstToday()) t += ` · ${kstTimeLabel()} 기준`;
  return t;
}

// ===== 금액 표시 =====

function won(n) {
  const man = (n / 10000).toFixed(1).replace(/\.0$/, "");
  return `${man}만원 (${Math.round(n).toLocaleString("ko-KR")}원)`;
}

function man(n) {
  return `${Math.round(n).toLocaleString("ko-KR")}만원`;
}

// 광고비 짧게 (소수 1자리 만원)
function manShort(n) {
  return `${(n / 10000).toFixed(1).replace(/\.0$/, "")}만원`;
}

// 환율 화면용: 만원 소수 2자리 + 원 (예: 5.07만원 (50,700원))
function manWon(m) {
  const manText = Number(m.toFixed(2)).toLocaleString("ko-KR", { maximumFractionDigits: 2 });
  return `${manText}만원 (${Math.round(m * 10000).toLocaleString("ko-KR")}원)`;
}

function trText(vnd) {
  return (vnd / 1000000).toFixed(1).replace(/\.0$/, "") + "tr";
}

function vndText(vnd) {
  return Math.round(vnd).toLocaleString("en-US") + " VND";
}

// ===== 데이터 조회 =====

async function getSpend(accountId, token, from, to) {
  const today = kstToday();
  const range =
    from === today && to === today
      ? "date_preset=today"
      : `time_range=${encodeURIComponent(JSON.stringify({ since: from, until: to }))}`;
  const url =
    `https://graph.facebook.com/v27.0/act_${accountId}/insights` +
    `?fields=spend&${range}&access_token=${token}`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.data && json.data[0] ? Number(json.data[0].spend) : 0;
}

// 날짜별 광고비 { "YYYY-MM-DD": 금액 }
async function getDailySpend(accountId, token, from, to) {
  const url =
    `https://graph.facebook.com/v27.0/act_${accountId}/insights` +
    `?fields=spend&time_increment=1&limit=500` +
    `&time_range=${encodeURIComponent(JSON.stringify({ since: from, until: to }))}` +
    `&access_token=${token}`;
  const res = await fetch(url);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  const map = {};
  (json.data || []).forEach((r) => {
    map[r.date_start] = (map[r.date_start] || 0) + Number(r.spend || 0);
  });
  return map;
}

function leadRangeFilter(from, to) {
  const start = encodeURIComponent(`${from}T00:00:00+09:00`);
  const end = encodeURIComponent(`${nextDay(to)}T00:00:00+09:00`);
  return `deleted=eq.false&created_at=gte.${start}&created_at=lt.${end}`;
}

async function getLeadCount(from, to, table) {
  const url = `${SB_URL}/rest/v1/${table}?select=id&${leadRangeFilter(from, to)}`;
  const res = await fetch(url, {
    headers: { ...sbHeaders, Prefer: "count=exact", Range: "0-0" },
  });
  const range = res.headers.get("content-range") || "";
  return Number(range.split("/")[1] || 0);
}

// 날짜별 디비 개수 { "YYYY-MM-DD": 개수 } (한국시간 기준)
async function getLeadDays(table, from, to) {
  const map = {};
  let offset = 0;
  while (true) {
    const url = `${SB_URL}/rest/v1/${table}?select=created_at&${leadRangeFilter(from, to)}&order=id.asc`;
    const res = await fetch(url, {
      headers: { ...sbHeaders, Range: `${offset}-${offset + 999}` },
    });
    if (!res.ok) throw new Error("Supabase " + res.status);
    const rows = await res.json();
    rows.forEach((r) => {
      const d = ymd(new Date(new Date(r.created_at).getTime() + 9 * 60 * 60 * 1000));
      map[d] = (map[d] || 0) + 1;
    });
    if (rows.length < 1000) break;
    offset += 1000;
  }
  return map;
}

async function getLeads(date, table) {
  const url =
    `${SB_URL}/rest/v1/${table}` +
    `?select=kakao,kakao_reply,call_status,result&${leadRangeFilter(date, date)}`;
  const res = await fetch(url, { headers: sbHeaders });
  if (!res.ok) throw new Error("Supabase " + res.status);
  return res.json();
}

// 정산 시트 조회:
// rows = 기간 안의 수입·지출
// expected = 예상,미결제 탭에서 처리 "완료"가 아닌 줄 전체 (type: "예상" 또는 "미결제")
async function getSettle(from, to) {
  const url =
    `${process.env.SETTLE_URL}?key=${encodeURIComponent(process.env.SETTLE_KEY)}` +
    `&from=${from}&to=${to}`;
  const res = await fetch(url, { redirect: "follow" });
  const json = await res.json();
  if (json.error) throw new Error("정산 시트: " + json.error);
  return { rows: json.rows || [], expected: json.expected || [] };
}

// 송금 시트 조회 (보고용시트 웹앱, type=remit):
// logs = 기간 안의 송금기록, sums = 기간 안의 송금정산 줄, unpaid = 아직 덜 준 정산 줄 전체
async function getRemit(from, to) {
  const url =
    `${process.env.SETTLE_URL}?key=${encodeURIComponent(process.env.SETTLE_KEY)}` +
    `&type=remit&from=${from}&to=${to}`;
  const res = await fetch(url, { redirect: "follow" });
  const json = await res.json();
  if (json.error) throw new Error("송금 시트: " + json.error);
  return { logs: json.logs || [], sums: json.sums || [], unpaid: json.unpaid || [] };
}

// 대출 고객 납부 내역 조회 (보고용시트 웹앱, type=oda):
// customers = 납부 기록이 있는 고객 전부 [{ name, phone, total, payments: [{ doc, round, amount, date, memo }] }]
async function getOda() {
  const url =
    `${process.env.SETTLE_URL}?key=${encodeURIComponent(process.env.SETTLE_KEY)}&type=oda`;
  const res = await fetch(url, { redirect: "follow" });
  const json = await res.json();
  if (json.error) throw new Error("고객관리 시트: " + json.error);
  return { customers: json.customers || [] };
}

// ===== 환율 =====
// 1순위: 네이버의 하나은행 매매기준율 (베트남 VND 100동 기준) — 주소 3곳을 동시에 시도, 앞 순서 우선
// 2순위: 네이버에서 못 읽으면 open.er-api.com 국제 시세

const NAVER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

// JSON 안의 "closePrice" 값 읽기
function pickClosePrice(text) {
  const m = text.match(/"closePrice"\s*:\s*"?([\d,]+(?:\.\d+)?)/);
  return m ? Number(m[1].replace(/,/g, "")) : NaN;
}

// PC 화면의 큰 숫자(no_today) 읽기: <span class="no5">5</span><span class="jum">.</span>...
function pickNoToday(html) {
  const i = html.indexOf("no_today");
  if (i < 0) return NaN;
  const end = html.indexOf("</p>", i);
  const part = html.slice(i, end > i ? end : i + 1000);
  let s = "";
  for (const m of part.matchAll(/class="(?:no(\d)|(jum))"/g)) s += m[1] !== undefined ? m[1] : ".";
  return s ? Number(s) : NaN;
}

const NAVER_SOURCES = [
  {
    name: "모바일",
    url: "https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_VNDKRW",
    pick: pickClosePrice,
  },
  {
    name: "API",
    url: "https://api.stock.naver.com/marketindex/exchange/FX_VNDKRW",
    pick: pickClosePrice,
  },
  {
    name: "PC",
    url: "https://finance.naver.com/marketindex/exchangeDetail.naver?marketindexCd=FX_VNDKRW",
    pick: pickNoToday,
  },
];

async function tryNaverSource(s) {
  try {
    const res = await fetch(s.url, {
      headers: { "User-Agent": NAVER_UA, Referer: "https://m.stock.naver.com/" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error("응답 " + res.status);
    const v = s.pick(await res.text());
    if (!(v > 1 && v < 20)) throw new Error("값 못 찾음");
    return { ok: true, value: v, name: s.name };
  } catch (e) {
    const why = e.name === "TimeoutError" ? "시간초과" : e.message;
    return { ok: false, why: `${s.name} ${why}` };
  }
}

async function getNaverRate() {
  const results = await Promise.all(NAVER_SOURCES.map(tryNaverSource));
  const hit = results.find((r) => r.ok);
  if (hit) return hit;
  throw new Error(results.map((r) => r.why).join(" / "));
}

async function getOpenRate() {
  const res = await fetch("https://open.er-api.com/v6/latest/VND", {
    signal: AbortSignal.timeout(4000),
  });
  const json = await res.json();
  const krwPerVnd = json && json.rates && json.rates.KRW;
  if (!krwPerVnd) throw new Error("환율 조회 실패");
  return krwPerVnd * 100;
}

// per100 = 100동이 몇 원인지, manPerTr = 1tr(100만동)이 몇 만원인지 (두 값은 같은 숫자)
async function getRate() {
  try {
    const hit = await getNaverRate();
    return {
      per100: hit.value,
      manPerTr: hit.value,
      source: `하나은행 매매기준율 (네이버 ${hit.name})`,
      warn: "",
    };
  } catch (e) {
    const per100 = await getOpenRate();
    return {
      per100,
      manPerTr: per100,
      source: "국제 시세 (open.er-api)",
      warn: `네이버 환율을 못 읽어서 대신 사용: ${e.message}`,
    };
  }
}

function rateLine(rate) {
  let t = `※ 환율 100동 = ${rate.per100.toFixed(2)}원 · ${esc(rate.source)}`;
  if (rate.warn) t += `\n⚠️ ${esc(rate.warn)}`;
  return t;
}

async function getCard() {
  const url = `${process.env.CARD_URL}?key=${encodeURIComponent(process.env.CARD_KEY)}`;
  const res = await fetch(url, { redirect: "follow" });
  const json = await res.json();
  if (json.error) throw new Error(json.error);
  return json;
}

async function reply(chatId, text, replyTo, withKeyboard, html) {
  const body = { chat_id: chatId, text };
  if (html) body.parse_mode = "HTML";
  if (replyTo && chatId !== REPORT_CHAT) body.reply_to_message_id = replyTo;
  if (withKeyboard && chatId === REPORT_CHAT && useKeyboard) {
    body.reply_markup = REPLY_KEYBOARD;
  }
  return tg("sendMessage", body);
}

// 긴 글은 줄 단위로 나눠서 여러 번 보내기 (텔레그램 글자 제한)
async function replyLong(chatId, text, replyTo, html) {
  const LIMIT = 3800;
  const chunks = [];
  let cur = "";
  text.split("\n").forEach((line) => {
    if ((cur + "\n" + line).length > LIMIT && cur) {
      chunks.push(cur);
      cur = line;
    } else {
      cur = cur ? cur + "\n" + line : line;
    }
  });
  if (cur) chunks.push(cur);

  for (let i = 0; i < chunks.length; i++) {
    await reply(chatId, chunks[i], i === 0 ? replyTo : null, false, html);
  }
}

// ===== 보고 =====

// 광고계정들의 기간 광고비 합계 (from이 to보다 늦으면 0)
async function sumSpend(accounts, from, to) {
  const errors = [];
  let spend = 0;
  if (from > to) return { spend, errors };

  const results = await Promise.all(
    accounts.filter((a) => a.id && a.token).map(async (a) => {
      try {
        return { a, spend: await getSpend(a.id, a.token, from, to) };
      } catch (e) {
        return { a, error: e.message };
      }
    })
  );

  results.forEach((r) => {
    if (r.error) errors.push(`${r.a.label} 조회 실패: ${r.error}`);
    else spend += r.spend;
  });

  return { spend, errors };
}

// 가전공구용
async function calcAds(from, to, accounts, table) {
  const { spend, errors } = await sumSpend(accounts, from, to);
  const count = table ? await getLeadCount(from, to, table) : 0;
  return { spend, count, errors };
}

// 여성대출: 계정 A·B 전체 기간 + 계정 C는 CASH_START 전날까지 + LOAN_AGAIN_START부터
async function calcLoan(from, to) {
  const lastLoanDay = addDays(CASH_START, -1);
  const cTo = to < lastLoanDay ? to : lastLoanDay;
  const cNewFrom = from > LOAN_AGAIN_START ? from : LOAN_AGAIN_START;

  const [fixed, cOld, cNew, count] = await Promise.all([
    sumSpend(LOAN_ACCOUNTS, from, to),
    sumSpend([ACCOUNT_C], from, cTo),
    sumSpend([ACCOUNT_C], cNewFrom, to),
    getLeadCount(from, to, "report_leads"),
  ]);

  return {
    spend: fixed.spend + cOld.spend + cNew.spend,
    count,
    errors: [...fixed.errors, ...cOld.errors, ...cNew.errors],
  };
}

// 현금화: 계정 C의 CASH_START ~ LOAN_AGAIN_START 전날 광고비
async function calcCash(from, to) {
  const cFrom = from > CASH_START ? from : CASH_START;
  const lastCashDay = addDays(LOAN_AGAIN_START, -1);
  const cTo = to < lastCashDay ? to : lastCashDay;

  const [c, count] = await Promise.all([
    sumSpend([ACCOUNT_C], cFrom, cTo),
    getLeadCount(from, to, "cash_leads"),
  ]);

  return { spend: c.spend, count, errors: c.errors };
}

function adsLines(r) {
  const cpl = r.count > 0 ? won(r.spend / r.count) : "-";
  return (
    `총 지출 광고비 : ${won(r.spend)}\n` +
    `총 유입 디비개수 : ${r.count}개\n` +
    `디비 개당 단가 : ${cpl}`
  );
}

async function cardBlock() {
  try {
    const card = await getCard();
    return `${trText(card.limit)} (${vndText(card.limit)})`;
  } catch (e) {
    return `⚠️ 카드 한도 조회 실패: ${e.message}`;
  }
}

async function handleAds(chatId, msgId, from, to) {
  const r = await calcLoan(from, to);
  let text = `📊 광고 보고 (${rangeSuffix(from, to)})\n\n${adsLines(r)}`;
  if (r.errors.length) text += `\n\n⚠️ ${r.errors.join("\n⚠️ ")}`;
  await reply(chatId, text, msgId);
}

async function handleGajeonAds(chatId, msgId, from, to) {
  const r = await calcAds(from, to, GAJEON_ACCOUNTS, "gajeon_leads");
  let text = `📊 가전공구 광고 보고 (${rangeSuffix(from, to)})\n\n${adsLines(r)}`;
  if (r.errors.length) text += `\n\n⚠️ ${r.errors.join("\n⚠️ ")}`;
  await reply(chatId, text, msgId);
}

async function handleCashAds(chatId, msgId, from, to) {
  const r = await calcCash(from, to);
  let text = `📊 현금화 광고 보고 (${rangeSuffix(from, to)})\n\n${adsLines(r)}`;
  if (r.errors.length) text += `\n\n⚠️ ${r.errors.join("\n⚠️ ")}`;
  await reply(chatId, text, msgId);
}

// 보고 방 광고 보고: SHOW_GAJEON / SHOW_CASH가 true인 사업만 표시
async function handleAllAds(chatId, msgId, from, to) {
  const jobs = [{ name: "여성대출", run: () => calcLoan(from, to) }];
  if (SHOW_GAJEON) {
    jobs.push({ name: "가전공구", run: () => calcAds(from, to, GAJEON_ACCOUNTS, "gajeon_leads") });
  }
  if (SHOW_CASH) {
    jobs.push({ name: "현금화", run: () => calcCash(from, to) });
  }

  const [results, card] = await Promise.all([
    Promise.all(jobs.map((j) => j.run())),
    cardBlock(),
  ]);
  const errors = results.flatMap((r) => r.errors);
  const total = results.reduce((s, r) => s + r.spend, 0);

  let text = `📊 광고 보고 (${rangeSuffix(from, to)})\n\n`;
  text += jobs.map((j, i) => `[${j.name}]\n${adsLines(results[i])}`).join("\n\n");
  if (jobs.length > 1) text += `\n\n[전체 합계]\n총 지출 광고비 : ${won(total)}`;
  text += `\n\n[카드 남은 한도]\n${card}`;

  if (errors.length) text += `\n\n⚠️ ${errors.join("\n⚠️ ")}`;
  await reply(chatId, text, msgId);
}

// 날짜별 광고비 (예: /광고 7일 일별, /광고 이번달 일별)
async function handleAdsDaily(chatId, msgId, from, to) {
  const days = daysBetween(from, to) + 1;
  if (days > MAX_DAILY_DAYS) {
    await reply(chatId, `일별 보고는 최대 ${MAX_DAILY_DAYS}일까지 볼 수 있어요. 기간을 줄여주세요.`, msgId);
    return;
  }

  const errors = [];
  const liveOf = (list) => list.filter((a) => a.id && a.token);
  const safeDaily = async (acc) => {
    try {
      return await getDailySpend(acc.id, acc.token, from, to);
    } catch (e) {
      errors.push(`${acc.label} 조회 실패: ${e.message}`);
      return {};
    }
  };
  const safeLeads = async (table, label) => {
    try {
      return await getLeadDays(table, from, to);
    } catch (e) {
      errors.push(`${label} 디비 조회 실패: ${e.message}`);
      return {};
    }
  };

  const [loanMaps, cMap, gajeonMaps, loanLeads, gajeonLeads, cashLeads] = await Promise.all([
    Promise.all(liveOf(LOAN_ACCOUNTS).map(safeDaily)),
    liveOf([ACCOUNT_C]).length ? safeDaily(ACCOUNT_C) : Promise.resolve({}),
    SHOW_GAJEON ? Promise.all(liveOf(GAJEON_ACCOUNTS).map(safeDaily)) : Promise.resolve([]),
    safeLeads("report_leads", "여성대출"),
    SHOW_GAJEON ? safeLeads("gajeon_leads", "가전공구") : Promise.resolve({}),
    SHOW_CASH ? safeLeads("cash_leads", "현금화") : Promise.resolve({}),
  ]);

  const sumMaps = (maps, d) => maps.reduce((s, m) => s + (m[d] || 0), 0);

  const lines = [];
  let totalSpend = 0;
  let totalLeads = 0;

  for (let d = to; d >= from; d = addDays(d, -1)) {
    const cIsLoan = d < CASH_START || d >= LOAN_AGAIN_START;
    const loanSpend = sumMaps(loanMaps, d) + (cIsLoan ? cMap[d] || 0 : 0);
    const cashSpend = SHOW_CASH && !cIsLoan ? cMap[d] || 0 : 0;
    const gajeonSpend = sumMaps(gajeonMaps, d);

    const segs = [
      { name: "여성대출", spend: loanSpend, count: loanLeads[d] || 0 },
      { name: "가전공구", spend: gajeonSpend, count: gajeonLeads[d] || 0 },
      { name: "현금화", spend: cashSpend, count: cashLeads[d] || 0 },
    ].filter((s) => s.spend > 0 || s.count > 0);

    const daySpend = loanSpend + gajeonSpend + cashSpend;
    totalSpend += daySpend;
    totalLeads += segs.reduce((s, x) => s + x.count, 0);

    if (!segs.length) {
      lines.push(`${shortLabel(d)} 광고 없음`);
    } else {
      lines.push(
        `${shortLabel(d)} 합계 ${manShort(daySpend)} — ` +
          segs
            .map((s) => `${s.name} ${manShort(s.spend)}(${s.count}개 · 단가 ${s.count > 0 ? manShort(s.spend / s.count) : "-"})`)
            .join(" / ")
      );
    }
  }

  let text =
    `📊 광고 일별 (${rangeSuffix(from, to)})\n\n` +
    lines.join("\n") +
    `\n\n[기간 합계] 광고비 ${won(totalSpend)} · 디비 ${totalLeads}개\n` +
    `디비 개당 단가 : ${totalLeads > 0 ? won(totalSpend / totalLeads) : "-"}`;

  if (errors.length) text += `\n\n⚠️ ${errors.join("\n⚠️ ")}`;
  await replyLong(chatId, text, msgId);
}

// 카드정리 탭 조회 (보고용시트 웹앱, type=card):
// cards = [{ bank, total, payDay, due, remain }], vpMail·vpCheck = VP 자동 연동 시각
async function getCards() {
  const url =
    `${process.env.SETTLE_URL}?key=${encodeURIComponent(process.env.SETTLE_KEY)}&type=card`;
  const res = await fetch(url, { redirect: "follow" });
  const json = await res.json();
  if (json.error) throw new Error("카드정리 탭: " + json.error);
  return { cards: json.cards || [], vpMail: json.vpMail || "", vpCheck: json.vpCheck || "" };
}

// 숫자면 tr 표시 (소수 1자리, .0 생략), 글자(X 등)는 그대로
function trVal(v) {
  if (typeof v === "number") return `${Math.round(v * 10) / 10}tr`;
  const t = String(v == null ? "" : v).trim();
  return t || "-";
}

// 납부일(매월 N일)까지 남은 일수. 이번 달 날짜가 지났으면 다음 달 (말일보다 크면 말일)
function daysToPayDay(payDay) {
  const today = kstToday();
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7));
  const at = (yy, mm) => {
    const lastDay = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    const d = Math.min(payDay, lastDay);
    return `${yy}-${String(mm).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  };
  let date = at(y, m);
  if (date < today) date = m === 12 ? at(y + 1, 1) : at(y, m + 1);
  return daysBetween(today, date);
}

// 💳 잔액 / /잔액 → 카드 현황 (카드정리 탭, 납부일 가까운 순)
async function handleCard(chatId, msgId) {
  const { cards, vpMail, vpCheck } = await getCards();

  let rate = null;
  let rateError = "";
  try {
    rate = await getRate();
  } catch (e) {
    rateError = e.message;
  }
  const manText = (tr) => (rate ? ` (${man(tr * rate.manPerTr)})` : "");

  const num = (v) => (typeof v === "number" ? v : 0);
  const dueTotal = cards.reduce((s, c) => s + num(c.due), 0);
  const remainTotal = cards.reduce((s, c) => s + num(c.remain), 0);
  const limitTotal = cards.reduce((s, c) => s + num(c.total), 0);

  let text = `💳 카드 현황 (${titleSuffix(kstToday())})\n\n`;

  if (!cards.length) {
    text += "카드정리 탭에 카드가 없습니다.";
  } else {
    text += `이번 달 납부 ${trVal(dueTotal)}${manText(dueTotal)}\n\n`;

    const list = cards
      .map((c) => {
        const day = Number(c.payDay);
        return { ...c, day, left: day >= 1 && day <= 31 ? daysToPayDay(day) : 999 };
      })
      .sort((a, b) => a.left - b.left);

    text += list
      .map((c, i) => {
        const when =
          c.left === 999 ? "납부일 없음" : `${c.day}일 납부 (${c.left === 0 ? "오늘" : "D-" + c.left})`;
        const due = typeof c.due === "number" ? `${trVal(c.due)}${manText(c.due)}` : trVal(c.due);
        return (
          `${i + 1}. ${c.bank} · ${when}\n` +
          `   납부 ${due} · 남은 ${trVal(c.remain)} / ${trVal(c.total)}`
        );
      })
      .join("\n");

    text +=
      `\n\n[합계]\n` +
      `납부 ${trVal(dueTotal)}${manText(dueTotal)}\n` +
      `남은 ${trVal(remainTotal)} · 총 한도 ${trVal(limitTotal)}`;
  }

  if (vpMail || vpCheck) {
    text += `\n\n※ VP는 자동 연동${vpMail ? ` (${vpMail} 메일 기준` : " ("}${vpCheck ? `, ${vpCheck} 확인)` : ")"}`;
  }
  if (rate) text += `\n${rateLine(rate)}`;
  if (rateError) text += `\n⚠️ 환율 조회 실패: ${rateError}`;

  await reply(chatId, text, msgId);
}
// ===== 카드 충전 (한도 복구) 합계 — /충전 =====
// 카드한도 웹앱 type=topup: 기간 안의 + 금액(VND) 메일 + 현재 남은 한도 (VP 카드만)
const VP_TOTAL_TR = 80; // VP 카드 총 한도 (tr)

async function getTopup(from, to) {
  const url =
    `${process.env.CARD_URL}?key=${encodeURIComponent(process.env.CARD_KEY)}` +
    `&type=topup&from=${from}&to=${to}`;
  const res = await fetch(url, { redirect: "follow" });
  const json = await res.json();
  if (json.error) throw new Error("카드한도: " + json.error);
  return { items: json.items || [], latest: json.latest || null };
}

// 만원 소수 1자리 (예: 230.7만원)
function man1(n) {
  return `${Number(n.toFixed(1)).toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만원`;
}

async function handleTopup(chatId, msgId, from, to) {
  const { items, latest } = await getTopup(from, to);

  let text = `💳 카드 충전 (한도 복구) (${rangeSuffix(from, to)})\n\n`;

  if (!items.length) {
    text += "한도 복구 내역이 없습니다.";
  } else {
    if (from === to) {
      text += items.map((x, i) => `${i + 1}. ${x.time} +${trText(x.amount)}`).join("\n");
    } else {
      const days = {};
      items.forEach((x) => {
        if (!days[x.date]) days[x.date] = { n: 0, sum: 0 };
        days[x.date].n++;
        days[x.date].sum += x.amount;
      });
      text +=
        "[날짜별]\n" +
        Object.keys(days)
          .sort()
          .map((d) => `${shortLabel(d)} ${days[d].n}건 ${trText(days[d].sum)}`)
          .join("\n");
    }

    const total = items.reduce((s, x) => s + x.amount, 0);
    text += `\n\n합계 ${items.length}건 ${trText(total)} (${vndText(total)})`;

    try {
      const rate = await getRate();
      text += `\n≈ ${man1((total / 1000000) * rate.manPerTr)} (100동 = ${rate.per100.toFixed(2)}원 · ${rate.source})`;
      if (rate.warn) text += `\n⚠️ ${rate.warn}`;
    } catch (e) {
      text += `\n⚠️ 환율 조회 실패: ${e.message}`;
    }
  }

  if (latest) {
    const [d, t] = String(latest.time).split(" ");
    text +=
      `\n\n[현재 남은 한도]\n` +
      `${trText(latest.limit)} / ${VP_TOTAL_TR}tr (${shortLabel(d)} ${t} 메일 기준)`;
  }
  text += `\n※ VP 카드 (VPBank 메일 기준)`;

  await replyLong(chatId, text, msgId);
}

// /충전: 오늘, /충전 어제, /충전 12/8, /충전 이번달, /충전 12/1~12/9
async function runTopupReport(chatId, msgId, arg) {
  const r = parseRangeArg(arg);
  if (!r) {
    await reply(chatId, "날짜 형식을 확인해주세요.\n예: /충전, /충전 어제, /충전 12/8, /충전 이번달", msgId);
    return;
  }
  await handleTopup(chatId, msgId, r.from, r.to);
}

// ===== 대행비 (광고비 15% 선입금 정산) — /대행비, /대행비시작 =====
// 광고비 = 여성대출 광고비 (calcLoan, /광고와 같음)
// 입금 대행비 = 정산 탭에서 구분 "지출" + 항목에 "대행비"가 들어간 줄 (단위대로 만원 환산)
// 기준일 = /대행비시작으로 저장한 날짜 (app_settings agency_start), 없으면 이번 주 월요일
const AGENCY_RATE = 0.15;
const AGENCY_KEY = "agency_start";

function thisMonday() {
  const today = kstToday();
  const dow = new Date(today + "T00:00:00Z").getUTCDay(); // 0=일
  return addDays(today, -((dow + 6) % 7));
}

async function getAgencyStart() {
  const rows = await sbGet(`app_settings?select=value&key=eq.${AGENCY_KEY}`);
  const v = rows.length ? String(rows[0].value || "") : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? { date: v, saved: true } : { date: thisMonday(), saved: false };
}

async function setAgencyStart(date) {
  const res = await fetch(`${SB_URL}/rest/v1/app_settings?on_conflict=key`, {
    method: "POST",
    headers: { ...sbHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ key: AGENCY_KEY, value: date, updated_at: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error("기준일 저장 실패 " + res.status);
}

// 만원 숫자만 (예: 60, 45.5)
function manNum(n) {
  return Number(n.toFixed(1)).toLocaleString("ko-KR", { maximumFractionDigits: 1 });
}

async function handleAgency(chatId, msgId, from, to, note) {
  const [ads, settle] = await Promise.all([calcLoan(from, to), getSettle(from, to)]);

  const paidRows = settle.rows
    .filter((r) => r.type === "지출" && String(r.item).includes("대행비"))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  let rate = null;
  let rateError = "";
  if (paidRows.some((r) => r.unit === "tr")) {
    try {
      rate = await getRate();
    } catch (e) {
      rateError = e.message;
    }
  }
  const toMan = (r) => (r.unit === "tr" ? (rate ? r.amount * rate.manPerTr : 0) : r.amount);

  const spendMan = ads.spend / 10000;
  const feeMan = spendMan * AGENCY_RATE;
  const paidMan = paidRows.reduce((s, r) => s + toMan(r), 0);
  const diff = paidMan - feeMan;
  const pct = Math.round(AGENCY_RATE * 100);

  let text = `💼 대행비 (${rangeSuffix(from, to)})\n`;
  if (note) text += `${note}\n`;
  text +=
    `\n광고비 합계 : ${man1(spendMan)}\n` +
    `대행비 ${pct}% : ${man1(feeMan)}\n` +
    `입금 대행비 : ${man1(paidMan)} (${paidRows.length}회)\n\n`;

  if (Math.abs(diff) < 0.05) {
    text += `✅ 딱 맞음 (차액 없음)`;
  } else if (diff > 0) {
    text +=
      `✅ 미리 낸 대행비 ${man1(diff)} 남음\n` +
      `= 광고비 ${man1(diff / AGENCY_RATE)}어치 더 써야 맞춰짐`;
  } else {
    text +=
      `⚠️ 대행비 ${man1(-diff)} 더 내야 함\n` +
      `(광고비 ${man1(-diff / AGENCY_RATE)}어치가 대행비 없이 쓰임)`;
  }

  if (paidRows.length) {
    text +=
      `\n\n[입금 내역]\n` +
      paidRows
        .map((r) => `${shortLabel(r.date)} ${manNum(toMan(r))}${r.unit === "tr" ? ` (${r.amount}tr)` : ""}`)
        .join(" · ");
  } else {
    text += `\n\n정산 탭에 이 기간 대행비 지출이 없습니다.`;
  }

  if (rate) text += `\n\n${rateLine(rate)}`;
  if (rateError) text += `\n\n⚠️ 환율 조회 실패 — tr로 적은 대행비는 빠졌습니다: ${esc(rateError)}`;
  if (ads.errors.length) text += `\n\n⚠️ ${ads.errors.join("\n⚠️ ")}`;

  await reply(chatId, text, msgId);
}

// /대행비 → 기준일 ~ 오늘, /대행비 12/7 → 12/7 ~ 오늘, /대행비 12/7~12/13 → 그 기간
async function runAgencyReport(chatId, msgId, arg) {
  const today = kstToday();
  const a = (arg || "").trim();

  if (!a) {
    const st = await getAgencyStart();
    const from = st.date <= today ? st.date : today;
    const note = st.saved
      ? `기준일 ${shortLabel(st.date)}부터 · 바꾸기: /대행비시작 날짜`
      : `기준일 없음 → 이번 주 월요일부터 · 정하기: /대행비시작 날짜`;
    await handleAgency(chatId, msgId, from, today, note);
    return;
  }

  let r = null;
  if (a.includes("~") || /[일월]$|이번달|지난달/.test(a.replace(/\s+/g, ""))) {
    r = parseRangeArg(a);
  } else {
    const d = parseDateArg(a);
    if (d) r = d <= today ? { from: d, to: today } : null;
  }
  if (!r) {
    await reply(
      chatId,
      "날짜 형식을 확인해주세요.\n예: /대행비, /대행비 12/7 (그날부터 오늘까지), /대행비 12/7~12/13",
      msgId
    );
    return;
  }
  await handleAgency(chatId, msgId, r.from, r.to, "");
}

// /대행비시작 12/14 → 기준일 저장, /대행비시작 → 지금 기준일 보기
async function runAgencyStart(chatId, msgId, arg) {
  const a = (arg || "").trim();
  if (!a) {
    const st = await getAgencyStart();
    await reply(
      chatId,
      st.saved
        ? `지금 대행비 기준일: ${shortLabel(st.date)}\n바꾸려면 /대행비시작 12/14 처럼 입력하세요.`
        : `저장된 기준일이 없어 이번 주 월요일(${shortLabel(st.date)})부터 계산해요.\n정하려면 /대행비시작 12/14 처럼 입력하세요.`,
      msgId
    );
    return;
  }
  const d = parseDateArg(a);
  if (!d || d > kstToday()) {
    await reply(chatId, "날짜 형식을 확인해주세요. 오늘이나 지난 날짜만 돼요.\n예: /대행비시작 12/14, /대행비시작 오늘", msgId);
    return;
  }
  await setAgencyStart(d);
  await handleAgency(chatId, msgId, d, kstToday(), `기준일을 ${shortLabel(d)}로 바꿨어요.`);
}
// 환율 보기 (예: /환율, /환율 15 → 15tr 환산)
async function handleRate(chatId, msgId, arg) {
  const rate = await getRate();
  const n = parseFloat(String(arg || "").replace(/[^\d.]/g, ""));

  let text =
    `💱 환율 (오늘 ${shortLabel(kstToday())} ${kstTimeLabel()} 조회)\n\n` +
    `100동 = ${rate.per100.toFixed(2)}원\n` +
    `1tr = ${manWon(rate.manPerTr)}\n` +
    `10tr = ${manWon(rate.manPerTr * 10)}`;

  if (n > 0) text += `\n\n${n}tr = ${manWon(rate.manPerTr * n)}`;

  text += `\n\n기준: ${rate.source}`;
  if (rate.warn) text += `\n⚠️ ${rate.warn}`;

  await reply(chatId, text, msgId);
}

async function consultReport(chatId, msgId, date, table, title) {
  const rows = await getLeads(date, table);
  const cnt = (field, value) => rows.filter((r) => r[field] === value).length;
  const pending = (n) => (n > 0 ? `\n- 진행 전 : ${n}개` : "");

  const total = rows.length;
  const kakaoOk = cnt("kakao", "가능");
  const kakaoNo = cnt("kakao", "불가");
  const replied = cnt("kakao_reply", "답장");
  const kakaoAbsent = cnt("kakao_reply", "부재");
  const callDone = cnt("call_status", "통화 완료");
  const callLater = cnt("call_status", "나중 통화 요청");
  const callAbsent = cnt("call_status", "부재");
  const lineIn = cnt("result", "라인 인입");
  const rejected = cnt("result", "거절");

  const text =
    `${title} (${titleSuffix(date)})\n\n` +
    `1. DB 유입 현황\n` +
    `- 총 DB : ${total}개\n` +
    `- 카톡 친추 가능 : ${kakaoOk}개\n` +
    `- 카톡 친추 불가 : ${kakaoNo}개` +
    pending(total - kakaoOk - kakaoNo) +
    `\n\n2. 카톡 상담 진행\n` +
    `- 답장 : ${replied}개\n` +
    `- 부재 : ${kakaoAbsent}개` +
    pending(kakaoOk - replied - kakaoAbsent) +
    `\n\n3. 통화 진행 현황\n` +
    `- 통화 완료 : ${callDone}개\n` +
    `- 나중 통화 요청 : ${callLater}개\n` +
    `- 부재 : ${callAbsent}개` +
    pending(replied - callDone - callLater - callAbsent) +
    `\n\n4. 최종 성과\n` +
    `- 라인 인입 : ${lineIn}개\n` +
    `- 거절 : ${rejected}개` +
    pending(callDone - lineIn - rejected);

  await reply(chatId, text, msgId);
}

// ===== 여성대출 상담 진행 (/상담) =====
// - 그날 상담 = 카톡 친추 칸을 그날 처음 고른 디비 (worked_at, 보고용시트가 기록)
// - 시작 지점 = 그날 시트 메뉴 "상담 → 여기부터 시작"으로 정한 디비 (그날만 적용),
//              없으면 그 전날까지 마지막으로 상담한 디비의 다음 디비 (자동)
// - 남은 상담 = 시작 지점부터 그날 안에 들어온 디비 중 그날 끝(오늘이면 지금)까지 상담 안 한 것

async function sbGet(path) {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: sbHeaders });
  if (!res.ok) throw new Error("Supabase " + res.status);
  return res.json();
}

function kstShift(iso) {
  return new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
}

function kstDateOf(iso) {
  return ymd(kstShift(iso));
}

// 12/9 19:10
function kstStamp(iso) {
  const d = kstShift(iso);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${shortLabel(ymd(d))} ${hh}:${mm}`;
}

// 시작 지점: { afterId: 이 번호 다음부터 (null이면 그날 들어온 디비부터), manual: 시트에서 지정했는지 }
async function consultStart(date) {
  const dayStart = encodeURIComponent(`${date}T00:00:00+09:00`);
  const [manual, before] = await Promise.all([
    sbGet("app_settings?select=value,updated_at&key=eq.consult_start"),
    sbGet(`report_leads?select=id&deleted=eq.false&worked_at=lt.${dayStart}&order=id.desc&limit=1`),
  ]);
  if (manual.length && kstDateOf(manual[0].updated_at) === date && Number(manual[0].value) > 0) {
    return { afterId: Number(manual[0].value) - 1, manual: true };
  }
  if (before.length) return { afterId: Number(before[0].id), manual: false };
  return { afterId: null, manual: false };
}

// 시트 A열 번호 (그 디비가 들어온 날의 몇 번째 디비인지)
async function dayNumber(lead) {
  const from = encodeURIComponent(`${kstDateOf(lead.created_at)}T00:00:00+09:00`);
  const res = await fetch(
    `${SB_URL}/rest/v1/report_leads?select=id&deleted=eq.false&created_at=gte.${from}&id=lte.${lead.id}`,
    { headers: { ...sbHeaders, Prefer: "count=exact", Range: "0-0" } }
  );
  return Number((res.headers.get("content-range") || "").split("/")[1] || 0);
}

async function handleConsult(chatId, msgId, date) {
  const isToday = date === kstToday();
  const dayStart = encodeURIComponent(`${date}T00:00:00+09:00`);
  const dayEndIso = `${nextDay(date)}T00:00:00+09:00`;
  const dayEnd = encodeURIComponent(dayEndIso);

  const st = await consultStart(date);
  const segFilter = st.afterId !== null ? `id=gt.${st.afterId}` : `created_at=gte.${dayStart}`;

  const [seg, worked] = await Promise.all([
    sbGet(
      `report_leads?select=id,created_at,name,worked_at&deleted=eq.false&${segFilter}` +
        `&created_at=lt.${dayEnd}&order=id.asc`
    ),
    sbGet(
      `report_leads?select=kakao,kakao_reply,call_status,result&deleted=eq.false` +
        `&worked_at=gte.${dayStart}&worked_at=lt.${dayEnd}`
    ),
  ]);

  const endTime = new Date(dayEndIso).getTime();
  const left = seg.filter((r) => !r.worked_at || new Date(r.worked_at).getTime() >= endTime);
  const dayWord = isToday ? "오늘" : "그날";

  let text = `💬 상담 현황(대출) (${titleSuffix(date)})\n\n`;

  if (seg.length) {
    const first = seg[0];
    const no = await dayNumber(first);
    text +=
      `시작: ${no ? no + "번 " : ""}${first.name || "-"} (${kstStamp(first.created_at)})` +
      ` · ${st.manual ? "시트에서 지정" : "자동"}\n\n`;
  } else {
    text += `시작 지점 이후 들어온 디비가 없습니다.\n\n`;
  }

  text +=
    `- 구간 디비 : ${seg.length}명\n` +
    `- ${dayWord} 상담 : ${worked.length}명\n` +
    `- 남은 상담 : ${left.length}명`;
  if (left.length) {
    text += `\n  (다음: ${left[0].name || "-"} ${kstStamp(left[0].created_at)})`;
  } else if (seg.length) {
    text += ` ✅`;
  }

  if (worked.length) {
    const cnt = (field, value) => worked.filter((r) => r[field] === value).length;
    const wait = (n) => (n > 0 ? ` · 진행 전 ${n}` : "");

    const kakaoOk = cnt("kakao", "가능");
    const kakaoNo = cnt("kakao", "불가");
    const replied = cnt("kakao_reply", "답장");
    const kakaoAbsent = cnt("kakao_reply", "부재");
    const callDone = cnt("call_status", "통화 완료");
    const callLater = cnt("call_status", "나중 통화 요청");
    const callAbsent = cnt("call_status", "부재");
    const lineIn = cnt("result", "라인 인입");
    const rejected = cnt("result", "거절");

    text +=
      `\n\n[${dayWord} 상담 ${worked.length}명 현황]\n` +
      `1. 카톡 친추 : 가능 ${kakaoOk} · 불가 ${kakaoNo}\n` +
      `2. 카톡 상담 : 답장 ${replied} · 부재 ${kakaoAbsent}` +
      wait(kakaoOk - replied - kakaoAbsent) +
      `\n3. 통화 : 완료 ${callDone} · 나중 통화 요청 ${callLater} · 부재 ${callAbsent}` +
      wait(replied - callDone - callLater - callAbsent) +
      `\n4. 최종 : 라인 인입 ${lineIn} · 거절 ${rejected}` +
      wait(callDone - lineIn - rejected);
  }

  await reply(chatId, text, msgId);
}

async function handleConsultGajeon(chatId, msgId, date) {
  await consultReport(chatId, msgId, date, "gajeon_leads", "🛒 상담 현황(가전)");
}

async function handleConsultCash(chatId, msgId, date) {
  await consultReport(chatId, msgId, date, "cash_leads", "💰 상담 현황(현금화)");
}

// 하루 정산
async function handleSettle(chatId, msgId, date) {
  const monthStart = date.slice(0, 8) + "01";
  const monthNum = Number(date.slice(5, 7));

  const { rows: all, expected } = await getSettle(monthStart, date);
  const rows = all.filter((r) => r.date === date);

  let rate = null;
  let rateError = "";
  if (all.some((r) => r.unit === "tr") || expected.some((r) => r.unit === "tr")) {
    try {
      rate = await getRate();
    } catch (e) {
      rateError = e.message;
    }
  }
  const manPerTr = rate ? rate.manPerTr : null;

  const toMan = (r) => {
    if (r.unit === "tr") return manPerTr === null ? 0 : r.amount * manPerTr;
    return r.amount;
  };

  const amountText = (r) => {
    if (r.unit === "tr") {
      return manPerTr === null ? `${r.amount}tr` : `${r.amount}tr (${man(toMan(r))})`;
    }
    return man(r.amount);
  };

  const lineText = (r) => {
    let t = esc(r.item);
    if (r.name) t += ` (${esc(r.name)})`;
    if (r.note) t += ` ${esc(r.note)}`;
    return `${t} ${amountText(r)}`;
  };

  const income = rows.filter((r) => r.type === "수입");
  const expense = rows.filter((r) => r.type === "지출");

  const incomeTotal = income.reduce((s, r) => s + toMan(r), 0);
  const expenseTotal = expense.reduce((s, r) => s + toMan(r), 0);

  const monthProfit = all.reduce((s, r) => {
    if (r.type === "수입") return s + toMan(r);
    if (r.type === "지출") return s - toMan(r);
    return s;
  }, 0);

  let text = `* ${shortLabel(date)}\n\n`;

  if (!rows.length) {
    text += `입력된 정산이 없습니다.`;
  } else {
    text += `[수입] ${man(incomeTotal)}\n`;
    text += income.map((r, i) => `${i + 1}. ${lineText(r)}`).join("\n");
    text += `\n\n[지출] ${man(expenseTotal)}\n`;
    text += expense.map((r, i) => `${i + 1}. ${lineText(r)}`).join("\n");
    text += `\n\n<b>오늘 수익 ${man(incomeTotal - expenseTotal)}</b>`;
  }

  text += `\n\n<b>${monthNum}월 누적 ${man(monthProfit)}</b>`;

  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const today = kstToday();

  // 미결제 (판매는 됐는데 입금 전, 오래된 순)
  const unpaid = expected.filter((r) => r.type === "미결제").sort(byDate);
  if (unpaid.length) {
    const unpaidTotal = unpaid.reduce((s, r) => s + toMan(r), 0);
    text += `\n\n[미결제] ${unpaid.length}건 ${man(unpaidTotal)}\n`;
    text += unpaid
      .map((r, i) => {
        const late = daysBetween(r.date, today);
        return `${i + 1}. ${shortLabel(r.date)} ${lineText(r)}${late > 0 ? ` ⚠️ ${late}일 경과` : ""}`;
      })
      .join("\n");
  }

  // 예상 매출 (아직 입금 전인 예상, 판매 예정일 순)
  const planned = expected.filter((r) => r.type !== "미결제").sort(byDate);
  if (planned.length) {
    const plannedTotal = planned.reduce((s, r) => s + toMan(r), 0);
    text += `\n\n[예상 매출] ${planned.length}건 ${man(plannedTotal)}\n`;
    text += planned
      .map(
        (r, i) =>
          `${i + 1}. ${shortLabel(r.date)} ${lineText(r)}${r.date < today ? " ⚠️ 예정일 지남" : ""}`
      )
      .join("\n");
  }

  if (rate) text += `\n\n${rateLine(rate)}`;
  if (rateError) {
    text += `\n\n⚠️ ${esc(rateError)} — tr 금액은 합계에서 빠졌습니다.`;
  }

  await reply(chatId, text, msgId, false, true);
}

// 기간을 월~일 주로 나누기 → [{ from, to }] (첫 주·마지막 주는 기간에 맞춰 잘림)
function splitWeeks(from, to) {
  const weeks = [];
  let cur = from;
  while (cur <= to) {
    const dow = new Date(cur + "T00:00:00Z").getUTCDay(); // 0=일 ~ 6=토
    const sunday = addDays(cur, (7 - dow) % 7);
    const end = sunday < to ? sunday : to;
    weeks.push({ from: cur, to: end });
    cur = addDays(end, 1);
  }
  return weeks;
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];
function dayWithWeekday(date) {
  return `${shortLabel(date)}(${WEEKDAY[new Date(date + "T00:00:00Z").getUTCDay()]})`;
}

// 기간 정산 합계 (예: /정산 이번달, /정산 7일, /정산 11/1~11/15)
// weekly = true 이면 [날짜별] 대신 [주별] (월~일 기준, 예: /정산 11월 주별)
// from 이 비어 있으면 정산 탭에 처음 입력된 날짜부터 (예: /정산 주별)
async function handleSettleRange(chatId, msgId, from, to, weekly) {
  const allTime = !from;
  const { rows, expected } = await getSettle(allTime ? "2000-01-01" : from, to);
  if (allTime) {
    from = rows.reduce((min, r) => (r.date < min ? r.date : min), to);
  }

  let rate = null;
  let rateError = "";
  if (rows.some((r) => r.unit === "tr") || expected.some((r) => r.unit === "tr")) {
    try {
      rate = await getRate();
    } catch (e) {
      rateError = e.message;
    }
  }
  const manPerTr = rate ? rate.manPerTr : null;

  const toMan = (r) => {
    if (r.unit === "tr") return manPerTr === null ? 0 : r.amount * manPerTr;
    return r.amount;
  };

  const income = rows.filter((r) => r.type === "수입");
  const expense = rows.filter((r) => r.type === "지출");
  const incomeTotal = income.reduce((s, r) => s + toMan(r), 0);
  const expenseTotal = expense.reduce((s, r) => s + toMan(r), 0);

  let text =
    `* ${allTime ? "처음부터 " : ""}${rangeSuffix(from, to)} ${weekly ? "주별 정산" : "정산"}\n\n`;

  if (!rows.length) {
    text += `입력된 정산이 없습니다.`;
  } else {
    text += `[수입] ${income.length}건 ${man(incomeTotal)}\n`;
    text += `[지출] ${expense.length}건 ${man(expenseTotal)}\n\n`;
    text += `<b>기간 수익 ${man(incomeTotal - expenseTotal)}</b>`;

    if (weekly) {
      // 주별 (월~일)
      const weekLines = splitWeeks(from, to).map((w, i) => {
        let inc = 0;
        let exp = 0;
        rows.forEach((r) => {
          if (r.date < w.from || r.date > w.to) return;
          if (r.type === "수입") inc += toMan(r);
          else if (r.type === "지출") exp += toMan(r);
        });
        const label =
          w.from === w.to
            ? dayWithWeekday(w.from)
            : `${dayWithWeekday(w.from)}~${dayWithWeekday(w.to)}`;
        return (
          `${i + 1}주차 ${label}\n` +
          `   수입 ${man(inc)} · 지출 ${man(exp)} → <b>${man(inc - exp)}</b>`
        );
      });
      text += `\n\n[주별]\n${weekLines.join("\n")}`;
    } else {
      // 날짜별
      const days = {};
      rows.forEach((r) => {
        if (!days[r.date]) days[r.date] = { inc: 0, exp: 0 };
        if (r.type === "수입") days[r.date].inc += toMan(r);
        else if (r.type === "지출") days[r.date].exp += toMan(r);
      });
      const dayLines = Object.keys(days)
        .sort()
        .map((d) => {
          const v = days[d];
          return `${shortLabel(d)} 수입 ${man(v.inc)} · 지출 ${man(v.exp)} → ${man(v.inc - v.exp)}`;
        });
      text += `\n\n[날짜별]\n${dayLines.join("\n")}`;
    }
  }

  // 지금 남아 있는 미결제·예상 (기간과 상관없이 현재 기준)
  const unpaid = expected.filter((r) => r.type === "미결제");
  const planned = expected.filter((r) => r.type !== "미결제");
  if (unpaid.length) {
    text += `\n\n[미결제 현재] ${unpaid.length}건 ${man(unpaid.reduce((s, r) => s + toMan(r), 0))}`;
  }
  if (planned.length) {
    text += `\n[예상 매출 현재] ${planned.length}건 ${man(planned.reduce((s, r) => s + toMan(r), 0))}`;
  }

  if (rate) text += `\n\n${rateLine(rate)}`;
  if (rateError) {
    text += `\n\n⚠️ ${esc(rateError)} — tr 금액은 합계에서 빠졌습니다.`;
  }

  await replyLong(chatId, text, msgId, true);
}

// ===== 송금 정산 (계좌주별 2%) =====

// 송금 금액은 tr(100만동) 단위로 표시, 십만동 단위에서 반올림해 소수 1자리까지
// (예: 2,990,000 → 3tr, 2,570,000 → 2.6tr, 1,830,000 → 1.8tr)
function dong(n) {
  const tr = Math.round(n / 100000) / 10;
  return `${tr.toLocaleString("en-US", { maximumFractionDigits: 1 })}tr`;
}

// 보낸 원화는 만원 단위로 표시, 소수 1자리까지 (예: 253.5만원)
function wonText(n) {
  const m = Number((n / 10000).toFixed(1));
  return `${m.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만원`;
}

// 지급 상태 표시
function remitStatus(s) {
  if (!s) return "";
  if (!s.paid) return "⏳ 미지급";
  if (s.due > 0) return `⚠️ 추가 지급 ${dong(s.due)}`;
  if (s.paidAmt > s.fee) return `⚠️ 초과 지급 ${dong(s.paidAmt - s.fee)}`;
  return "✅ 지급";
}

// 보낸 원화 합계 + 평균 환율 한 줄
function remitKrwLine(logs) {
  const withKrw = logs.filter((l) => l.krw > 0);
  if (!withKrw.length) return "보낸 금액(원) 입력 없음";
  const krw = withKrw.reduce((s, l) => s + l.krw, 0);
  const vnd = withKrw.reduce((s, l) => s + l.vnd, 0);
  let t = `보낸 금액 ${wonText(krw)} (평균 100동 = ${((krw / vnd) * 100).toFixed(2)}원)`;
  const missing = logs.length - withKrw.length;
  if (missing > 0) t += `\n※ 원화 미입력 ${missing}건은 평균에서 빠짐`;
  return t;
}

// 송금기록을 계좌주별로 묶기 (계좌주 이름 순)
function groupByOwner(logs) {
  const map = {};
  logs.forEach((l) => {
    if (!map[l.owner]) map[l.owner] = { owner: l.owner, count: 0, total: 0, byAcc: {} };
    const g = map[l.owner];
    g.count++;
    g.total += l.vnd;
    g.byAcc[l.account] = (g.byAcc[l.account] || 0) + l.vnd;
  });
  return Object.values(map).sort((a, b) => a.owner.localeCompare(b.owner, "ko"));
}

// 밀린 미지급 블록 (exceptDate 날짜는 빼고, 오래된 순)
function remitUnpaidBlock(unpaid, exceptDate) {
  const list = unpaid
    .filter((u) => u.date !== exceptDate)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (!list.length) return "";
  const total = list.reduce((s, u) => s + u.due, 0);
  return (
    `\n\n[밀린 미지급] ${list.length}건 ${dong(total)}\n` +
    list.map((u, i) => `${i + 1}. ${shortLabel(u.date)} ${u.owner} ${dong(u.due)}`).join("\n")
  );
}

// 하루 송금 정산 (예: /송금, /송금 어제, /송금 12/3)
async function handleRemit(chatId, msgId, date) {
  const { logs, sums, unpaid } = await getRemit(date, date);

  let text = `💸 송금 정산 (${titleSuffix(date)})\n\n`;

  if (!logs.length) {
    text += "입력된 송금이 없습니다.";
  } else {
    const owners = groupByOwner(logs);
    let feeTotal = 0;

    text += owners
      .map((g) => {
        const s = sums.find((x) => x.date === date && x.owner === g.owner);
        const fee = s ? s.fee : 0;
        feeTotal += fee;
        const accLines = Object.keys(g.byAcc)
          .map((a) => ` - ${a} ${dong(g.byAcc[a])}`)
          .join("\n");
        return (
          `[${g.owner}] ${g.count}건 ${dong(g.total)}\n` +
          `${accLines}\n` +
          ` → 정산 ${dong(fee)} ${remitStatus(s)}`
        );
      })
      .join("\n\n");

    const total = logs.reduce((s, l) => s + l.vnd, 0);
    text += `\n\n합계 ${logs.length}건 ${dong(total)} · 정산 ${dong(feeTotal)}`;
    text += `\n${remitKrwLine(logs)}`;
  }

  text += remitUnpaidBlock(unpaid, date);
  await replyLong(chatId, text, msgId);
}

// 기간 송금 정산 (예: /송금 이번달, /송금 7일, /송금 12/1~12/5)
async function handleRemitRange(chatId, msgId, from, to) {
  const { logs, sums, unpaid } = await getRemit(from, to);

  let text = `💸 송금 정산 (${rangeSuffix(from, to)})\n\n`;

  if (!logs.length) {
    text += "입력된 송금이 없습니다.";
  } else {
    const owners = groupByOwner(logs);
    let feeTotal = 0;
    let dueTotal = 0;

    const ownerLines = owners.map((g) => {
      const mine = sums.filter((s) => s.owner === g.owner);
      const fee = mine.reduce((s, x) => s + x.fee, 0);
      const due = mine.reduce((s, x) => s + x.due, 0);
      feeTotal += fee;
      dueTotal += due;
      return (
        `${g.owner} ${g.count}건 ${dong(g.total)} → 정산 ${dong(fee)}` +
        (due > 0 ? ` (미지급 ${dong(due)})` : " ✅")
      );
    });

    const total = logs.reduce((s, l) => s + l.vnd, 0);
    text += `[계좌주별]\n${ownerLines.join("\n")}`;
    text += `\n\n합계 ${logs.length}건 ${dong(total)} · 정산 ${dong(feeTotal)}`;
    if (dueTotal > 0) text += ` (미지급 ${dong(dueTotal)})`;
    text += `\n${remitKrwLine(logs)}`;

    // 날짜별
    const days = {};
    logs.forEach((l) => {
      if (!days[l.date]) days[l.date] = { vnd: 0, fee: 0 };
      days[l.date].vnd += l.vnd;
    });
    sums.forEach((s) => {
      if (days[s.date]) days[s.date].fee += s.fee;
    });
    const dayLines = Object.keys(days)
      .sort()
      .map((d) => `${shortLabel(d)} ${dong(days[d].vnd)} · 정산 ${dong(days[d].fee)}`);
    text += `\n\n[날짜별]\n${dayLines.join("\n")}`;
  }

  // 기간과 상관없이 지금 남은 미지급
  const allDue = unpaid.reduce((s, u) => s + u.due, 0);
  if (unpaid.length) text += `\n\n[미지급 현재] ${unpaid.length}건 ${dong(allDue)}`;

  await replyLong(chatId, text, msgId);
}

// /송금: 하루면 하루 보고, 기간이면 기간 합계
async function runRemitReport(chatId, msgId, arg) {
  const r = parseRangeArg(arg);
  if (!r) {
    await reply(
      chatId,
      "날짜 형식을 확인해주세요.\n예: /송금 어제, /송금 12/3, /송금 이번달, /송금 7일, /송금 12/1~12/5",
      msgId
    );
    return;
  }
  if (r.from === r.to) await handleRemit(chatId, msgId, r.from);
  else await handleRemitRange(chatId, msgId, r.from, r.to);
}

// ===== 대출 고객 납부 내역 (/오다) =====

// 납부 금액 표시: 만원 단위 (예: 300,000 → 30만원, 375,000 → 37.5만원, 1,234,500 → 123.45만원)
function payText(n) {
  const m = Math.round(n) / 10000;
  return `${m.toLocaleString("ko-KR", { maximumFractionDigits: 4 })}만원`;
}

// 납부일 표시: 2026-12-05 → 12/5 (다른 형식이면 그대로)
function payDate(d) {
  const m = String(d || "").match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? `${Number(m[2])}/${Number(m[3])}` : String(d || "");
}

// /오다: 고객 이름 · 총 납부액만 (최근 납부 고객부터)
async function handleOda(chatId, msgId) {
  const { customers } = await getOda();

  let text = `📒 대출 고객 납부 현황 (${titleSuffix(kstToday())})\n\n`;

  if (!customers.length) {
    text += "납부 기록이 있는 고객이 없습니다.";
  } else {
    const total = customers.reduce((s, c) => s + c.total, 0);
    text += customers.map((c, i) => `${i + 1}. ${c.name} ${payText(c.total)}`).join("\n");
    text += `\n\n합계 ${customers.length}명 · ${payText(total)}`;
    text += `\n자세히 보려면 /오다상세`;
  }

  await replyLong(chatId, text, msgId);
}

// /오다상세: 고객별 서류·차수·금액·날짜 전체 내역 (최근 납부 고객부터)
async function handleOdaDetail(chatId, msgId) {
  const { customers } = await getOda();

  let text = `📒 대출 고객 납부 내역 상세 (${titleSuffix(kstToday())})\n\n`;

  if (!customers.length) {
    text += "납부 기록이 있는 고객이 없습니다.";
  } else {
    let total = 0;
    let count = 0;

    text += customers
      .map((c) => {
        total += c.total;
        count += c.payments.length;
        const head = `[${c.name}]${c.phone ? " " + c.phone : ""} · 총 ${payText(c.total)}`;
        const lines = c.payments.map((p) => {
          let t = ` - ${p.doc} ${p.round} ${payText(p.amount)}`;
          if (p.date) t += ` (${payDate(p.date)})`;
          if (p.memo) t += ` ${p.memo}`;
          return t;
        });
        return `${head}\n${lines.join("\n")}`;
      })
      .join("\n\n");

    text += `\n\n합계 ${customers.length}명 · ${count}건 · ${payText(total)}`;
  }

  await replyLong(chatId, text, msgId);
}

// /메뉴: 입력창 버튼 + 명령어 전체 안내문(고정)
async function handleMenu(chatId, msgId) {
  if (useKeyboard) {
    await reply(
      chatId,
      "보고 메뉴를 새로 띄웠어요. 아래 버튼을 쓰거나 고정된 안내문을 확인하세요.",
      msgId,
      true
    );
  } else {
    await tg("sendMessage", {
      chat_id: chatId,
      text: "입력창 버튼을 정리했습니다.",
      reply_markup: { remove_keyboard: true },
    });
  }

  if (usePinned) {
    const sent = await tg("sendMessage", {
      chat_id: chatId,
      text: GUIDE_TEXT,
      reply_markup: INLINE_MENU,
    });
    if (sent.ok) {
      await tg("pinChatMessage", {
        chat_id: chatId,
        message_id: sent.result.message_id,
        disable_notification: true,
      });
    }
  }
}

async function handleDelete(chatId, msg, table) {
  const target = msg.reply_to_message;
  if (!target) {
    await reply(chatId, "삭제할 디비 알림 메시지에 답장으로 /삭제 를 입력해주세요.", msg.message_id);
    return;
  }

  const res = await fetch(
    `${SB_URL}/rest/v1/${table}?tg_message_id=eq.${target.message_id}`,
    {
      method: "PATCH",
      headers: { ...sbHeaders, Prefer: "return=representation" },
      body: JSON.stringify({ deleted: true }),
    }
  );
  const rows = await res.json();

  if (Array.isArray(rows) && rows.length > 0) {
    await reply(chatId, `🗑 디비 개수에서 제외했습니다. (${rows[0].name || "-"})`, msg.message_id);
  } else {
    await reply(chatId, "이 메시지에 해당하는 디비를 찾지 못했습니다.", msg.message_id);
  }
}

async function handleButton(cq) {
  const chatId = String(cq.message.chat.id);
  await tg("answerCallbackQuery", { callback_query_id: cq.id, text: "불러오는 중..." });

  if (chatId !== REPORT_CHAT) return;

  const today = kstToday();
  try {
    if (cq.data === "ads") await handleAllAds(chatId, null, today, today);
    else if (cq.data === "settle") await handleSettle(chatId, null, today);
    else if (cq.data === "card") await handleCard(chatId, null);
    else if (cq.data === "rate") await handleRate(chatId, null, "");
    else if (cq.data === "remit") await handleRemit(chatId, null, today);
    else if (cq.data === "oda") await handleOda(chatId, null);
    else if (cq.data === "agency") await runAgencyReport(chatId, null, "");
    // 예전 고정 메시지의 상담 버튼도 계속 작동
    else if (cq.data === "consult") await handleConsult(chatId, null, today);
    else if (cq.data === "consult_g") await handleConsultGajeon(chatId, null, today);
    else if (cq.data === "consult_c") await handleConsultCash(chatId, null, today);
  } catch (err) {
    console.error("button error:", err);
    await reply(chatId, "⚠️ 처리 중 오류: " + err.message);
  }
}

async function runReport(chatId, msgId, handler, arg) {
  const date = parseDateArg(arg);
  if (!date) {
    await reply(chatId, "날짜 형식을 확인해주세요. 예: /정산 11/13, /상담 어제", msgId);
    return;
  }
  await handler(chatId, msgId, date);
}

async function runAdsReport(chatId, msgId, handler, arg) {
  const r = parseRangeArg(arg);
  if (!r) {
    await reply(
      chatId,
      "기간 형식을 확인해주세요.\n예: 3일, 11/16~11/18, 이번달, 어제, 11/13",
      msgId
    );
    return;
  }
  await handler(chatId, msgId, r.from, r.to);
}

// 보고 방 /광고: "일별"이 붙으면 날짜별, 아니면 기간 합계
async function runAllAdsReport(chatId, msgId, arg) {
  const daily = /일별/.test(arg);
  const cleaned = arg.replace(/일별/g, "").trim();
  const range = daily && !cleaned ? "7일" : cleaned;

  const r = parseRangeArg(range);
  if (!r) {
    await reply(
      chatId,
      "기간 형식을 확인해주세요.\n예: 3일, 11/16~11/18, 이번달, 어제, 11/13\n날짜별: 7일 일별, 이번달 일별",
      msgId
    );
    return;
  }
  if (daily) await handleAdsDaily(chatId, msgId, r.from, r.to);
  else await handleAllAds(chatId, msgId, r.from, r.to);
}

// 정산: 하루면 하루 보고, 기간이면 기간 합계, "주별"이 붙으면 월~일 주차별
async function runSettleReport(chatId, msgId, arg) {
  const weekly = /주별/.test(arg);
  const cleaned = arg.replace(/주별/g, "").trim();
  // "/정산 주별"만 쓰면 처음부터 오늘까지
  if (weekly && !cleaned) {
    await handleSettleRange(chatId, msgId, null, kstToday(), true);
    return;
  }

  const r = parseRangeArg(cleaned);
  if (!r) {
    await reply(
      chatId,
      "날짜 형식을 확인해주세요.\n예: /정산 11/13, /정산 이번달, /정산 7일, /정산 11/1~11/15\n주별: /정산 주별, /정산 11월 주별, /정산 이번달 주별",
      msgId
    );
    return;
  }
  if (weekly) await handleSettleRange(chatId, msgId, r.from, r.to, true);
  else if (r.from === r.to) await handleSettle(chatId, msgId, r.from);
  else await handleSettleRange(chatId, msgId, r.from, r.to, false);
}

// ===== 여성대출 상세 광고 보고 (디비 (여성대출) 방 전용) =====
// /광고 계정 · /광고 캠페인 · /광고 세트 · /광고 소재 (+ 기간, /보고 계정 … 도 같음)
// 계정별은 계정마다 자세히, 캠페인·세트·소재는 단가 낮은 순 순위표
// 계정·캠페인·세트·광고별 디비 수는 메타 "웹사이트 등록 완료" 집계(근사치),
// 맨 아래 합계는 디비카트 실제 디비 수(report_leads)로 계산

const DETAIL_ACCOUNTS = [
  { label: "여성대출 01", short: "01", id: process.env.META_ACCOUNT_B, token: process.env.META_TOKEN_B },
  { label: "여성대출 02", short: "02", id: process.env.META_ACCOUNT_C, token: process.env.META_TOKEN_C, split: true },
  { label: "여성대출 03", short: "03", id: process.env.META_ACCOUNT_A, token: process.env.META_TOKEN_A }, // 계정 A (12/10 다시 사용)
];

const DETAIL_LEVELS = { 계정: "account", 캠페인: "campaign", 세트: "adset", 소재: "ad" };
const DETAIL_TITLES = { account: "계정별", campaign: "캠페인별", adset: "광고 세트별", ad: "광고별" };
const DETAIL_DEPTH = { campaign: 1, adset: 2, ad: 3 };
const DETAIL_FIELDS = {
  account: "spend,actions",
  campaign: "campaign_id,campaign_name,spend,actions",
  adset: "campaign_id,campaign_name,adset_id,adset_name,spend,actions",
  ad: "campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,spend,actions",
};

// 메타 "웹사이트 등록 완료" (앞 순서 우선, 중복으로 세지 않음)
const REG_TYPES = [
  "offsite_conversion.fb_pixel_complete_registration",
  "omni_complete_registration",
  "complete_registration",
];

function regCount(actions) {
  if (!Array.isArray(actions)) return 0;
  for (const t of REG_TYPES) {
    const a = actions.find((x) => x.action_type === t);
    if (a) return Number(a.value) || 0;
  }
  return 0;
}

// 계정 C는 여성대출 기간(CASH_START 전날까지, LOAN_AGAIN_START부터)만
function loanRanges(acc, from, to) {
  if (!acc.split) return [[from, to]];
  const out = [];
  const lastLoanDay = addDays(CASH_START, -1);
  const oldTo = to < lastLoanDay ? to : lastLoanDay;
  if (from <= oldTo) out.push([from, oldTo]);
  const newFrom = from > LOAN_AGAIN_START ? from : LOAN_AGAIN_START;
  if (newFrom <= to) out.push([newFrom, to]);
  return out;
}

// 메타 인사이트 (level별, 다음 페이지까지)
async function getInsightRows(acc, level, from, to) {
  let url =
    `https://graph.facebook.com/v27.0/act_${acc.id}/insights` +
    `?level=${level}&fields=${DETAIL_FIELDS[level]}&limit=500` +
    `&use_unified_attribution_setting=true` +
    `&time_range=${encodeURIComponent(JSON.stringify({ since: from, until: to }))}` +
    `&access_token=${acc.token}`;
  const rows = [];
  for (let page = 0; url && page < 20; page++) {
    const res = await fetch(url);
    const json = await res.json();
    if (json.error) throw new Error(json.error.message);
    rows.push(...(json.data || []));
    url = json.paging && json.paging.next;
  }
  return rows;
}

function detailChild(node, id, name) {
  if (!node.children[id]) {
    node.children[id] = { name: name || "(이름 없음)", spend: 0, count: 0, children: {} };
  }
  return node.children[id];
}

// 한 줄을 계정 → 캠페인 → 세트 → 광고 순서로 더하기
function addDetailRow(node, level, r) {
  const spend = Number(r.spend || 0);
  const count = regCount(r.actions);
  const bump = (n) => {
    n.spend += spend;
    n.count += count;
  };
  bump(node);
  if (level === "account") return;
  const c = detailChild(node, r.campaign_id, r.campaign_name);
  bump(c);
  if (level === "campaign") return;
  const s = detailChild(c, r.adset_id, r.adset_name);
  bump(s);
  if (level === "adset") return;
  bump(detailChild(s, r.ad_id, r.ad_name));
}

// 만원만 짧게 (예: 18만, 1.6만)
function manOnly(n) {
  return `${(n / 10000).toFixed(1).replace(/\.0$/, "")}만`;
}

// 계정 → 캠페인 → 세트 → 광고 중 원하는 단계만 한 줄씩 꺼내기 (위치 글자 포함)
function detailItems(node, depth, path) {
  const kids = Object.values(node.children);
  if (depth === 1) return kids.map((n) => ({ n, path }));
  return kids.flatMap((c) => detailItems(c, depth - 1, [...path, c.name]));
}

// 단가 낮은 순 (디비 0개는 맨 아래, 그 안에서는 광고비 큰 순)
function byEfficiency(a, b) {
  const ca = a.n.count > 0 ? a.n.spend / a.n.count : Infinity;
  const cb = b.n.count > 0 ? b.n.spend / b.n.count : Infinity;
  if (ca !== cb) return ca - cb;
  return b.n.spend - a.n.spend;
}

async function handleAdsDetail(chatId, msgId, level, from, to) {
  const errors = [];
  const accounts = DETAIL_ACCOUNTS.filter((a) => a.id && a.token);

  const [nodes, realCount] = await Promise.all([
    Promise.all(
      accounts.map(async (a) => {
        const node = { name: a.label, short: a.short, spend: 0, count: 0, children: {} };
        try {
          for (const [f, t] of loanRanges(a, from, to)) {
            const rows = await getInsightRows(a, level, f, t);
            rows.forEach((r) => addDetailRow(node, level, r));
          }
        } catch (e) {
          errors.push(`${a.label} 조회 실패: ${e.message}`);
        }
        return node;
      })
    ),
    getLeadCount(from, to, "report_leads"),
  ]);

  const live = (n) => n.spend > 0 || n.count > 0;
  const totalSpend = nodes.reduce((s, n) => s + n.spend, 0);
  const metaTotal = nodes.reduce((s, n) => s + n.count, 0);
  const diff = realCount - metaTotal;
  const diffText =
    diff > 0 ? `실제보다 ${diff}개 적음` : diff < 0 ? `실제보다 ${-diff}개 많음` : "실제와 같음";

  let text;

  if (level === "account") {
    // 계정별: 계정마다 자세히
    const shown = nodes.filter(live);
    text = `📊 계정별 광고 보고 (${rangeSuffix(from, to)})\n\n`;
    text += shown.length
      ? shown
          .map(
            (n) =>
              `[${n.name}]\n` +
              `광고비 : ${won(n.spend)}\n` +
              `디비 : ${n.count}개 (메타 집계)\n` +
              `단가 : ${n.count > 0 ? won(n.spend / n.count) : "-"}`
          )
          .join("\n\n")
      : "이 기간에 광고비가 없습니다.";
    text +=
      `\n\n[합계 · 실제 디비 기준]\n` +
      `총 광고비 : ${won(totalSpend)}\n` +
      `총 디비 : ${realCount}개 (디비카트 실제)\n` +
      `디비 개당 단가 : ${realCount > 0 ? won(totalSpend / realCount) : "-"}\n` +
      `※ 메타 집계 합계 ${metaTotal}개 (${diffText})`;
  } else {
    // 캠페인·세트·소재: 단가 낮은 순 순위표
    const items = nodes
      .flatMap((acc) => detailItems(acc, DETAIL_DEPTH[level], [acc.short]))
      .filter((x) => live(x.n))
      .sort(byEfficiency);

    text = `📊 ${DETAIL_TITLES[level]} 효율 (${rangeSuffix(from, to)})\n광고비 · 디비(메타) · 단가\n\n`;
    text += items.length
      ? items
          .map((x, i) => {
            const n = x.n;
            const cpl = n.count > 0 ? manOnly(n.spend / n.count) : "-";
            return (
              `${i + 1}. ${n.name} ${manOnly(n.spend)} · ${n.count}개 · ${cpl}\n` +
              `   ${x.path.join(" > ")}`
            );
          })
          .join("\n")
      : "이 기간에 광고비가 없습니다.";
    text +=
      `\n\n합계 ${manOnly(totalSpend)} · 실제 디비 ${realCount}개 · 단가 ${
        realCount > 0 ? manOnly(totalSpend / realCount) : "-"}\n` +
      `※ 메타 집계 ${metaTotal}개 (${diffText})`;
  }

  if (errors.length) text += `\n\n⚠️ ${errors.join("\n⚠️ ")}`;
  await replyLong(chatId, text, msgId);
}

async function runDetailReport(chatId, msgId, word, rest) {
  const r = parseRangeArg(rest);
  if (!r) {
    await reply(
      chatId,
      "기간 형식을 확인해주세요.\n예: /광고 계정, /광고 캠페인 어제, /광고 세트 7일, /광고 소재 이번달",
      msgId
    );
    return;
  }
  await handleAdsDetail(chatId, msgId, DETAIL_LEVELS[word], r.from, r.to);
}

// ===== 지출 방 (사진·글 → AI가 읽음 → [저장] 누르면 정산 탭에 지출 한 줄) =====
// - 이체 화면 사진(또는 이미지 파일)이나 "대행비 45만 홍길동" 같은 글을 보내면 봇이 읽어서 확인 메시지
// - [✅ 저장] → 보고용시트 웹앱 type=addExpense → 정산 탭 맨 아래 "지출" 줄
// - 확인 메시지에 답장으로 고치기: "항목 대행비", "이름 홍길동", "비고 …", "금액 45만"/"30tr", "날짜 12/16" (그냥 글만 쓰면 항목)
// - 사진 설명(캡션)에 적은 글은 항목·메모 힌트로 사용
// - 임시 저장: Supabase expense_drafts (status: reading → pending → saving → saved / cancelled / failed)
const EXPENSE_CHAT = "-5230553387"; // 지출 방
const EXPENSE_AI_MODEL = "~google/gemini-flash-latest"; // 항상 최신 Gemini Flash (모델이 내려가도 안 멈춤)
const EXPENSE_AI_TIMEOUT = 7000; // 넷리파이 10초 제한 안에 끝나게

const EXPENSE_GUIDE =
  "🧾 지출 방 사용법\n" +
  "1) 이체 완료 화면 사진을 올리거나\n" +
  "2) 글로 적기: 대행비 45만 / 광고비 30tr / 식비 120000원\n" +
  "→ 봇이 날짜·항목·금액을 보여주면 [✅ 저장]을 눌러야 정산 탭에 지출로 들어가요.\n" +
  "\n" +
  "✏️ 고치기·추가: 확인 메시지에 답장으로 (이름·비고는 필요할 때만 추가)\n" +
  "항목 대행비 / 이름 홍길동 / 비고 12월분 / 금액 45만 / 금액 30tr / 날짜 12/16\n" +
  "지우기: 이름 삭제 / 이름, 비고 삭제\n" +
  "여러 개는 줄을 바꿔서 한 번에 (그냥 글만 쓰면 항목으로 바뀜)\n" +
  "\n" +
  "단위: 원화는 만원, 동은 tr(백만동)\n" +
  "사진에 설명을 달면 항목으로 써요 (예: 사진 + \"대행비\")\n" +
  "항목에 \"대행비\"가 들어가면 /대행비 보고에도 잡혀요.";

const EXPENSE_PROMPT =
  "너는 지출 기록 도우미다. 입력은 은행 이체(송금) 완료 화면 사진이거나, 사람이 적은 짧은 지출 메모다.\n" +
  "아래 JSON 하나만 답하라 (설명·코드블록 없이):\n" +
  '{"ok":true,"date":"YYYY-MM-DD 또는 null","currency":"KRW 또는 VND","amount":숫자,"recipient":"받는 사람/곳","item":"항목","note":"비고","reason":""}\n' +
  "규칙:\n" +
  "- amount는 통화 기본 단위의 실제 금액(원 또는 동). 쉼표·점 천단위 구분 주의 (베트남은 30.000.000 = 3천만동).\n" +
  "- 글 메모 해석: 'tr' 또는 'triệu' = 1,000,000동, '만' 또는 '만원' = 10,000원, '천' = 1,000원, '원' = KRW, '동'/'đ'/'VND' = VND.\n" +
  "- 글 메모에 단위가 전혀 없으면 VND로 보고 숫자를 tr(백만동)로 해석 (예: '광고비 30' → 30,000,000 VND).\n" +
  "- 사진은 통화 표시(원, ₩, KRW, VND, đ, ₫)와 은행으로 판단 (토스·카카오뱅크·국민 등 한국 은행 = KRW, VPBank·Vietcombank·Techcombank·MB·Shinhan Vietnam 등 = VND).\n" +
  "- recipient: 받는 사람 이름 또는 상호 (베트남어 이름은 원문 그대로, 없으면 빈 문자열).\n" +
  "- item: 사용자 힌트에 항목이 있으면 그것, 없으면 이체 메모/내용에서 짧게, 그래도 없으면 빈 문자열.\n" +
  "- note: 이체 메모, 보낸 은행, 수수료 등 참고할 짧은 내용 (없으면 빈 문자열). 계좌번호 전체는 적지 말 것.\n" +
  "- date: 이체 날짜. 연도가 없으면 null로 두지 말고 MM-DD만 아는 경우 올해로. 날짜를 모르면 null.\n" +
  "- 이체 화면이나 지출 메모가 아니거나 금액을 못 읽으면 {\"ok\":false,\"reason\":\"짧은 이유\"}.";

function expUnit(currency, amount) {
  // 원 → 만원, 동 → tr (소수 2자리)
  const r2 = (n) => Math.round(n * 100) / 100;
  if (currency === "KRW") return { amount: r2(amount / 10000), unit: "만원" };
  return { amount: r2(amount / 1000000), unit: "tr" };
}

function expFmtAmount(d) {
  return `${d.amount}${d.unit}`;
}

function expSummary(d, statusLine) {
  const lines = [
    statusLine,
    `📅 날짜: ${d.date}`,
    `🏷 항목: ${d.item || "(없음)"}`,
  ];
  if (d.name) lines.push(`👤 이름: ${d.name}`);
  if (d.note) lines.push(`📝 비고: ${d.note}`);
  lines.push(`💰 금액: ${expFmtAmount(d)}`);
  return lines.join("\n");
}

const EXP_BUTTONS = (id) => ({
  inline_keyboard: [[
    { text: "✅ 저장", callback_data: `exp:save:${id}` },
    { text: "❌ 취소", callback_data: `exp:cancel:${id}` },
  ]],
});

async function expDb(path, method, body, prefer) {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, {
    method: method || "GET",
    headers: { ...sbHeaders, Prefer: prefer || "return=representation" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error("Supabase " + res.status + ": " + text.slice(0, 200));
  return text ? JSON.parse(text) : null;
}

async function expAi(content) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY 환경변수가 없어요");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), EXPENSE_AI_TIMEOUT);
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: EXPENSE_AI_MODEL,
        temperature: 0,
        reasoning: { effort: "low", exclude: true }, // 생각 짧게 → 빨리 답
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: EXPENSE_PROMPT + `\n오늘(한국시간)은 ${kstToday()}.` },
          { role: "user", content },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error("AI " + res.status + ": " + JSON.stringify(json.error || json).slice(0, 150));
    const raw = (json.choices && json.choices[0] && json.choices[0].message.content) || "";
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) throw new Error("AI 답을 못 읽음");
    return JSON.parse(m[0]);
  } catch (e) {
    if (e.name === "AbortError") throw new Error("AI가 늦어요. 다시 보내주세요");
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// 사진 파일 → data URL
async function expImageUrl(fileId) {
  const f = await tg("getFile", { file_id: fileId });
  if (!f.ok) throw new Error("사진을 못 받음");
  const res = await fetch(`https://api.telegram.org/file/bot${BOT}/${f.result.file_path}`);
  if (!res.ok) throw new Error("사진 다운로드 실패");
  const buf = Buffer.from(await res.arrayBuffer());
  const ext = (f.result.file_path.split(".").pop() || "jpg").toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

// "45만", "30tr", "450,000원", "30.000.000동", "12.5" → { amount, unit } (단위가 없으면 fallbackUnit)
function expParseAmount(s, fallbackUnit) {
  const t = String(s).replace(/\s/g, "").toLowerCase();
  const num = (x) => parseFloat(x.replace(/,/g, ""));
  let m;
  if ((m = t.match(/^([\d.,]+)(tr|triệu|trieu)$/))) return { amount: num(m[1]), unit: "tr" };
  if ((m = t.match(/^([\d.,]+)만원?$/))) return { amount: num(m[1]), unit: "만원" };
  if ((m = t.match(/^([\d,]+)(원|₩|krw)$/))) return expUnit("KRW", num(m[1]));
  if ((m = t.match(/^([\d.,]+)(동|đ|₫|vnd|d)$/))) {
    return expUnit("VND", parseFloat(m[1].replace(/[.,]/g, "")));
  }
  if ((m = t.match(/^([\d.]+)$/))) return { amount: parseFloat(m[1]), unit: fallbackUnit };
  return null;
}

function expParseDate(s) {
  const t = String(s).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  if (t === "오늘") return kstToday();
  if (t === "어제") return addDays(kstToday(), -1);
  m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})$/);
  if (m) return `${kstToday().slice(0, 4)}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}

// AI 답 → 시트에 넣을 값
function expFromAi(ai) {
  const currency = ai.currency === "KRW" ? "KRW" : "VND";
  const amt = expUnit(currency, Number(ai.amount) || 0);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(ai.date || "") ? ai.date : kstToday();
  return {
    date,
    item: String(ai.item || "").trim(),
    name: "", // 기본은 날짜·항목·금액만. 이름·비고는 답장으로 추가
    note: "",
    amount: amt.amount,
    unit: amt.unit,
  };
}

// 지출 방 새 메시지 (사진 / 이미지 파일 / 글)
async function handleExpenseMessage(msg) {
  const chatId = String(msg.chat.id);
  const text = (msg.text || msg.caption || "").trim();
  const cmd = (text.match(/^\/\S+/) || [""])[0].replace(/@\w+/, "");

  if (cmd === "/도움" || cmd === "/start" || cmd === "/메뉴" || cmd === "/help") {
    await reply(chatId, EXPENSE_GUIDE, msg.message_id);
    return;
  }
  if (cmd) return;

  // 확인 메시지에 답장 = 고치기
  if (msg.text && msg.reply_to_message) {
    const rows = await expDb(
      `expense_drafts?chat_id=eq.${chatId}&bot_message_id=eq.${msg.reply_to_message.message_id}&select=*`
    );
    if (rows && rows.length) {
      await expenseEdit(chatId, msg, rows[0]);
      return;
    }
  }

  const photo = msg.photo && msg.photo.length ? msg.photo[msg.photo.length - 1] : null;
  const docImg =
    msg.document && /^image\//.test(msg.document.mime_type || "") ? msg.document : null;
  if (!photo && !docImg && !msg.text) return;

  // 같은 메시지 두 번 처리 방지 (텔레그램 재전송)
  const ins = await expDb(
    "expense_drafts?on_conflict=chat_id,src_message_id",
    "POST",
    { chat_id: chatId, src_message_id: msg.message_id, status: "reading" },
    "resolution=ignore-duplicates,return=representation"
  );
  if (!ins || !ins.length) return;
  const draft = ins[0];

  const sent = await tg("sendMessage", {
    chat_id: chatId,
    text: "🔍 읽는 중...",
    reply_to_message_id: msg.message_id,
  });
  const botMsgId = sent.ok ? sent.result.message_id : null;
  await expDb(`expense_drafts?id=eq.${draft.id}`, "PATCH", { bot_message_id: botMsgId }, "return=minimal");

  const show = async (t, markup) => {
    if (!botMsgId) return reply(chatId, t, msg.message_id);
    const body = { chat_id: chatId, message_id: botMsgId, text: t };
    if (markup) body.reply_markup = markup;
    return tg("editMessageText", body);
  };

  try {
    let content;
    if (photo || docImg) {
      const url = await expImageUrl((photo || docImg).file_id);
      content = [
        { type: "text", text: text ? `사용자 힌트(항목·메모): ${text}` : "사용자 힌트 없음" },
        { type: "image_url", image_url: { url } },
      ];
    } else {
      content = `지출 메모: ${text}`;
    }

    const ai = await expAi(content);
    if (!ai.ok || !Number(ai.amount)) {
      await expDb(`expense_drafts?id=eq.${draft.id}`, "PATCH", { status: "failed", data: ai }, "return=minimal");
      await show(
        `⚠️ 못 읽었어요${ai.reason ? ": " + ai.reason : ""}\n글로 적어서 보내주세요. 예: 대행비 45만`
      );
      return;
    }

    const data = expFromAi(ai);
    if (!data.item && (photo || docImg) && text) data.item = text;
    await expDb(`expense_drafts?id=eq.${draft.id}`, "PATCH", { status: "pending", data }, "return=minimal");
    await show(
      expSummary(data, "🧾 이렇게 적을까요?") +
        "\n\n고치기·추가: 이 메시지에 답장 (예: 항목 대행비 / 금액 45만 / 이름 홍길동 / 비고 12월분)",
      EXP_BUTTONS(draft.id)
    );
  } catch (err) {
    console.error("expense error:", err);
    await expDb(`expense_drafts?id=eq.${draft.id}`, "PATCH", { status: "failed" }, "return=minimal").catch(() => {});
    await show("⚠️ 처리 중 오류: " + err.message);
  }
}

// 확인 메시지에 답장으로 고치기
async function expenseEdit(chatId, msg, draft) {
  if (draft.status !== "pending" || !draft.data) {
    const why = draft.status === "saved" ? "이미 저장된 지출이에요. 시트에서 직접 고쳐주세요." : "고칠 수 없는 상태예요.";
    await reply(chatId, why, msg.message_id);
    return;
  }
  const data = { ...draft.data };
  const FIELD_KEY = { 항목: "item", 이름: "name", 비고: "note", 메모: "note" };

  // 여러 줄로 보내면 줄마다 하나씩 고침
  for (const line of msg.text.split("\n")) {
    const t = line.trim();
    if (!t) continue;

    // 지우기: "이름 삭제", "이름, 비고 삭제", "비고 지워"
    const delWord = /(삭제|지움|지워|지우기|지워줘|빼기|빼|빼줘|없음|비우기|비워)\s*$/;
    if (delWord.test(t)) {
      const fields = t.match(/항목|이름|비고|메모/g) || [];
      const rest = t.replace(delWord, "").replace(/항목|이름|비고|메모/g, "").replace(/[\s,，·\/와과및랑하고]/g, "");
      if (fields.length && !rest) {
        fields.forEach((f) => { data[FIELD_KEY[f]] = ""; });
        continue;
      }
    }

    const m = t.match(/^(항목|이름|비고|메모|금액|날짜)\s*[:：]?\s*(.*)$/);
    const field = m ? m[1] : "항목";
    const val = (m ? m[2] : t).trim();

    if (FIELD_KEY[field]) data[FIELD_KEY[field]] = val;
    else if (field === "금액") {
      const a = expParseAmount(val, data.unit);
      if (!a || !a.amount) {
        await reply(chatId, "금액 형식 예: 금액 45만 / 금액 30tr / 금액 450000원 / 금액 12.5", msg.message_id);
        return;
      }
      data.amount = a.amount;
      data.unit = a.unit;
    } else if (field === "날짜") {
      const d = expParseDate(val);
      if (!d) {
        await reply(chatId, "날짜 형식 예: 날짜 12/16 / 날짜 어제 / 날짜 2026-12-16", msg.message_id);
        return;
      }
      data.date = d;
    }
  }

  await expDb(`expense_drafts?id=eq.${draft.id}`, "PATCH", { data }, "return=minimal");
  await tg("editMessageText", {
    chat_id: chatId,
    message_id: draft.bot_message_id,
    text: expSummary(data, "🧾 이렇게 적을까요? (고침)") +
      "\n\n고치기·추가: 이 메시지에 답장 (예: 항목 대행비 / 금액 45만 / 이름 홍길동 / 비고 12월분)",
    reply_markup: EXP_BUTTONS(draft.id),
  });
  await tg("setMessageReaction", {
    chat_id: chatId,
    message_id: msg.message_id,
    reaction: [{ type: "emoji", emoji: "👌" }],
  });
}

// [✅ 저장] / [❌ 취소]
async function handleExpenseButton(cq) {
  const chatId = String(cq.message.chat.id);
  const [, action, id] = String(cq.data).split(":");
  const answer = (text) => tg("answerCallbackQuery", { callback_query_id: cq.id, text });

  if (action === "cancel") {
    const rows = await expDb(
      `expense_drafts?id=eq.${id}&status=eq.pending`, "PATCH", { status: "cancelled" }
    );
    if (!rows || !rows.length) return answer("이미 처리된 지출이에요");
    await answer("취소했어요");
    await tg("editMessageText", {
      chat_id: chatId,
      message_id: cq.message.message_id,
      text: expSummary(rows[0].data, "❌ 취소함 (시트에 안 적음)"),
    });
    return;
  }

  if (action !== "save") return answer("");

  // 먼저 "저장 중"으로 바꿔서 두 번 눌러도 한 번만 적히게
  const rows = await expDb(
    `expense_drafts?id=eq.${id}&status=eq.pending`, "PATCH", { status: "saving" }
  );
  if (!rows || !rows.length) return answer("이미 처리된 지출이에요");
  await answer("저장 중...");
  const d = rows[0].data;

  try {
    const q = new URLSearchParams({
      key: process.env.SETTLE_KEY,
      type: "addExpense",
      ref: String(id),
      date: d.date,
      item: d.item || "",
      name: d.name || "",
      note: d.note || "",
      amount: String(d.amount),
      unit: d.unit,
    });
    const res = await fetch(`${process.env.SETTLE_URL}?${q.toString()}`, { redirect: "follow" });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || "시트 저장 실패");

    await expDb(`expense_drafts?id=eq.${id}`, "PATCH", { status: "saved", sheet_row: json.row }, "return=minimal");
    await tg("editMessageText", {
      chat_id: chatId,
      message_id: cq.message.message_id,
      text: expSummary(d, `✅ 정산 탭에 지출로 저장함 (${json.row}행)`),
    });
  } catch (err) {
    console.error("expense save error:", err);
    await expDb(`expense_drafts?id=eq.${id}`, "PATCH", { status: "pending" }, "return=minimal").catch(() => {});
    await reply(chatId, "⚠️ 저장 실패: " + err.message + "\n[✅ 저장]을 다시 눌러주세요.", cq.message.message_id);
  }
}

exports.handler = async (event) => {
  const secret = event.headers["x-telegram-bot-api-secret-token"];
  if (secret !== process.env.TG_WEBHOOK_SECRET) {
    return { statusCode: 401, body: "unauthorized" };
  }

  let update;
  try {
    update = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 200, body: "OK" };
  }

  if (update.callback_query) {
    const cq = update.callback_query;
    if (String(cq.data || "").startsWith("exp:")) {
      try {
        await handleExpenseButton(cq);
      } catch (err) {
        console.error("expense button error:", err);
        await reply(String(cq.message.chat.id), "⚠️ 처리 중 오류: " + err.message);
      }
    } else {
      await handleButton(cq);
    }
    return { statusCode: 200, body: "OK" };
  }

  // 지출 방: 사진·이미지 파일·글 모두 받음
  if (update.message && String(update.message.chat.id) === EXPENSE_CHAT) {
    try {
      await handleExpenseMessage(update.message);
    } catch (err) {
      console.error("expense message error:", err);
      await reply(EXPENSE_CHAT, "⚠️ 처리 중 오류: " + err.message, update.message.message_id);
    }
    return { statusCode: 200, body: "OK" };
  }

  const msg = update.message;
  if (!msg || !msg.text) return { statusCode: 200, body: "OK" };

  const chatId = String(msg.chat.id);
  if (
    chatId !== LEAD_CHAT &&
    chatId !== REPORT_CHAT &&
    chatId !== GAJEON_CHAT &&
    chatId !== CASH_CHAT
  ) {
    return { statusCode: 200, body: "OK" };
  }

  const text = msg.text.trim().replace(/@\w+/, "");
  const cmd = (text.match(/^\/\S+/) || [""])[0];
  const arg = text.slice(cmd.length).trim();
  const id = msg.message_id;
  const today = kstToday();

  try {
    if (chatId === REPORT_CHAT) {
      if (cmd === "/광고") await runAllAdsReport(chatId, id, arg);
      else if (cmd === "/상담" || cmd === "/상담대출") await runReport(chatId, id, handleConsult, arg);
      else if (cmd === "/상담가전") await runReport(chatId, id, handleConsultGajeon, arg);
      else if (cmd === "/상담현금화") await runReport(chatId, id, handleConsultCash, arg);
      else if (cmd === "/정산") await runSettleReport(chatId, id, arg);
      else if (cmd === "/잔액") await handleCard(chatId, id);
      else if (cmd === "/대행비시작") await runAgencyStart(chatId, id, arg);
      else if (cmd === "/대행비") await runAgencyReport(chatId, id, arg);
      else if (cmd === "/충전") await runTopupReport(chatId, id, arg);
      else if (cmd === "/환율") await handleRate(chatId, id, arg);
      else if (cmd === "/송금") await runRemitReport(chatId, id, arg);
      else if (cmd === "/오다상세" || (cmd === "/오다" && arg === "상세")) await handleOdaDetail(chatId, id);
      else if (cmd === "/오다") await handleOda(chatId, id);
      else if (cmd === "/메뉴" || cmd === "/start") await handleMenu(chatId, id);
      else if (text === BTN_ADS) await handleAllAds(chatId, id, today, today);
      else if (text === BTN_SETTLE) await handleSettle(chatId, id, today);
      else if (text === BTN_CARD) await handleCard(chatId, id);
      else if (text === BTN_RATE) await handleRate(chatId, id, "");
      else if (text === BTN_REMIT) await handleRemit(chatId, id, today);
      else if (text === BTN_ODA) await handleOda(chatId, id);
      else if (text === BTN_AGENCY) await runAgencyReport(chatId, id, "");
      // 예전 입력창 버튼이 남아 있어도 작동
      else if (text === BTN_CONSULT || text === BTN_CONSULT_OLD) await handleConsult(chatId, id, today);
      else if (text === BTN_CONSULT_G) await handleConsultGajeon(chatId, id, today);
      else if (text === BTN_CONSULT_C) await handleConsultCash(chatId, id, today);
    } else if (chatId === GAJEON_CHAT) {
      if (cmd === "/보고") await runAdsReport(chatId, id, handleGajeonAds, arg);
      else if (cmd === "/상담") await runReport(chatId, id, handleConsultGajeon, arg);
      else if (cmd === "/삭제") await handleDelete(chatId, msg, "gajeon_leads");
    } else if (chatId === CASH_CHAT) {
      if (cmd === "/보고") await runAdsReport(chatId, id, handleCashAds, arg);
      else if (cmd === "/상담") await runReport(chatId, id, handleConsultCash, arg);
      else if (cmd === "/삭제") await handleDelete(chatId, msg, "cash_leads");
    } else {
      const detail =
        (cmd === "/광고" || cmd === "/보고") && arg.match(/^(계정|캠페인|세트|소재)(.*)$/);
      if (detail) await runDetailReport(chatId, id, detail[1], detail[2]);
      else if (cmd === "/보고") await runAdsReport(chatId, id, handleAds, arg);
      else if (cmd === "/삭제") await handleDelete(chatId, msg, "report_leads");
    }
  } catch (err) {
    console.error("bot error:", err);
    await reply(chatId, "⚠️ 처리 중 오류: " + err.message, id);
  }

  return { statusCode: 200, body: "OK" };
};
