// SpacedCards — pure helper functions (ES modules, testable with node --test)
export const STORAGE_KEY = 'spaced-cards:state:v1';

export const BOXES = [
  { name: 'Hơi quen', interval: 1, label: 'Ngày mai' },
  { name: 'Hơi nhớ', interval: 3, label: '3 ngày sau' },
  { name: 'Đã nhớ', interval: 10, label: '10 ngày sau' },
  { name: 'Thành thạo ✅', interval: 30, label: '30 ngày sau' },
];

export const RATINGS = ['fail', 'ok', 'easy'];

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function dateStr(d) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function parseDate(s) {
  if (!s || typeof s !== 'string') return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, mo - 1, d, 12, 0, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return dt;
}

export function addDays(s, n) {
  const d = parseDate(s);
  if (!d) return null;
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

export function daysUntil(dateStr, today = new Date()) {
  const d = parseDate(dateStr);
  if (!d) return null;
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - t) / 86400000);
}

export function relativeLabel(n) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '';
  if (n < 0) return `Quá hạn ${-n} ngày`;
  if (n === 0) return 'Hôm nay';
  if (n === 1) return 'Mai';
  return `${n} ngày nữa`;
}

// New cards (no review) are always due.
export function isDue(review, today = new Date()) {
  if (!review || !review.dueAt) return true;
  const n = daysUntil(review.dueAt, today);
  return n !== null && n <= 0;
}

// Leitner-ish scheduling:
//   fail → box 0 (1 day later)
//   ok   → +1 box (3 / 10 / 30 days)
//   easy → +2 boxes (10 / 30 days capped at box 3)
export function nextReview(box, rating, today = new Date()) {
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  if (rating === 'fail') {
    return { box: 0, dueAt: dateStr(new Date(t.getTime() + 86400000)) };
  }
  const cur = Number.isInteger(box) ? box : 0;
  const step = rating === 'easy' ? 2 : 1;
  const nextBox = Math.min(BOXES.length - 1, cur + step);
  const d = new Date(t);
  d.setDate(d.getDate() + BOXES[nextBox].interval);
  return { box: nextBox, dueAt: dateStr(d) };
}

export function cardKey(deckId, cardId) {
  return `${deckId}:${cardId}`;
}

export function reviewCard(state, deckId, cardId, rating, today = new Date()) {
  if (!RATINGS.includes(rating)) throw new Error('Invalid rating: ' + rating);
  const reviews = { ...(state.reviews || {}) };
  const key = cardKey(deckId, cardId);
  const prev = reviews[key];
  const curBox = prev && Number.isInteger(prev.box) ? prev.box : 0;
  const { box, dueAt } = nextReview(curBox, rating, today);
  const t = dateStr(today);
  reviews[key] = {
    box,
    dueAt,
    lastReviewed: t,
    lapses: (prev && Number.isInteger(prev.lapses) ? prev.lapses : 0) + (rating === 'fail' ? 1 : 0),
    attempts: (prev && Number.isInteger(prev.attempts) ? prev.attempts : 0) + 1,
  };
  return { ...state, reviews };
}

// Cards in the deck that are due (new + overdue + today),
// ordered: new → overdue first, then asc by dueAt.
export function dueCards(deck, reviews, today = new Date()) {
  const list = [];
  for (const c of deck.cards || []) {
    const r = reviews[cardKey(deck.id, c.id)];
    if (isDue(r, today)) list.push({ card: c, review: r || null });
  }
  list.sort((a, b) => {
    const da = a.review && a.review.dueAt ? daysUntil(a.review.dueAt, today) : null;
    const db = b.review && b.review.dueAt ? daysUntil(b.review.dueAt, today) : null;
    if (da === null && db === null) return 0;
    if (da === null) return -1;   // new cards first
    if (db === null) return 1;
    return da - db;               // overdue earliest first
  });
  return list;
}

// Unique dates with ≥1 review — feeds the streak.
export function computeLog(reviews) {
  const set = new Set();
  for (const k of Object.keys(reviews || {})) {
    const r = reviews[k];
    if (r && r.lastReviewed) set.add(r.lastReviewed);
  }
  return [...set];
}

export function computeStreak(log, today = new Date()) {
  const set = new Set(Array.isArray(log) ? log : []);
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  let cursor = new Date(t);
  if (!set.has(dateStr(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (set.has(dateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function statsForDeck(deck, reviews, today = new Date()) {
  let due = 0;
  let newCount = 0;
  let mastered = 0;
  let lapses = 0;
  let reviewedToday = 0;
  const todayStr = dateStr(today);
  for (const c of deck.cards || []) {
    const r = reviews[cardKey(deck.id, c.id)];
    if (!r) { newCount++; due++; continue; }
    if (isDue(r, today)) due++;
    if (r.box >= 3) mastered++;
    lapses += Number.isInteger(r.lapses) ? r.lapses : 0;
    if (r.lastReviewed === todayStr) reviewedToday++;
  }
  const total = (deck.cards || []).length;
  return {
    total,
    new: newCount,
    due,
    mastered,
    lapses,
    reviewedToday,
    progressPct: total ? Math.round((mastered / total) * 100) : 0,
    remainingPct: total ? Math.round((due / total) * 100) : 0,
  };
}

export function loadState(raw, today = new Date()) {
  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const reviews = {};
    if (!parsed.reviews || typeof parsed.reviews !== 'object') return { reviews };
    for (const [k, v] of Object.entries(parsed.reviews)) {
      if (!v || typeof v !== 'object') continue;
      const box = Number.isInteger(v.box) ? Math.max(0, Math.min(BOXES.length - 1, v.box)) : 0;
      const dueAt = parseDate(v.dueAt) ? v.dueAt : dateStr(today);
      const lastReviewed = parseDate(v.lastReviewed) ? v.lastReviewed : null;
      reviews[k] = {
        box,
        dueAt,
        lastReviewed,
        lapses: Number.isInteger(v.lapses) && v.lapses >= 0 ? v.lapses : 0,
        attempts: Number.isInteger(v.attempts) && v.attempts >= 0 ? v.attempts : 0,
      };
    }
    return { reviews };
  } catch {
    return null;
  }
}

export function isValidReviewState(reviews) {
  if (!reviews || typeof reviews !== 'object') return false;
  for (const [k, v] of Object.entries(reviews)) {
    if (!v || typeof v !== 'object') return false;
    if (!/^[a-z0-9-]+:[a-z0-9-]+$/.test(k)) return false;
    if (!Number.isInteger(v.box)) return false;
    if (!parseDate(v.dueAt)) return false;
  }
  return true;
}
