import { DECKS, getDeck } from './data.js';
import {
  STORAGE_KEY, dateStr, relativeLabel, computeLog, computeStreak,
  statsForDeck, dueCards, reviewCard, loadState, isValidReviewState,
} from './js/utils.js';

let state = load();
let activeDeckId = null;
let sessionTotal = 0;
let sessionReviewed = 0;
let flipped = false;
let isRating = false;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { reviews: {} };
    const parsed = loadState(raw, new Date());
    if (parsed && isValidReviewState(parsed.reviews)) return parsed;
  } catch { /* fall through */ }
  return { reviews: {} };
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, reviews: state.reviews }));
  } catch { /* storage full / private mode — degrade silently */ }
}

// ---------- DOM helpers ----------
const $ = (id) => document.getElementById(id);
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function show(id) {
  ['screenSelect', 'screenSession', 'screenDone'].forEach((s) => $(s).classList.toggle('hidden', s !== id));
}

// ---------- select screen ----------
function totalDueAcrossDecks() {
  return DECKS.reduce((sum, deck) => sum + dueCards(deck, state.reviews, new Date()).length, 0);
}

function renderHeader() {
  const streak = computeStreak(computeLog(state.reviews), new Date());
  const due = totalDueAcrossDecks();
  $('headerStreak').textContent = `🔥 ${streak} ngày`;
  $('headerStreak').classList.toggle('is-zero', streak === 0);
  $('headerDue').textContent = `📅 ${due} thẻ đến hạn`;
  $('heroDueCount').textContent = due;
}

function renderDeckGrid() {
  const grid = $('deckGrid');
  const today = new Date();
  grid.innerHTML = DECKS.map((deck) => {
    const stats = statsForDeck(deck, state.reviews, today);
    const due = dueCards(deck, state.reviews, today).length;
    return `
      <button class="deck-card" data-deck-id="${deck.id}" aria-label="Ôn bộ ${escapeHtml(deck.name)}">
        <div class="deck-card-head">
          <div class="deck-emoji">${deck.emoji}</div>
          <div>
            <div class="deck-name">${escapeHtml(deck.name)}</div>
            <div class="deck-sub">${escapeHtml(deck.sub)}</div>
          </div>
        </div>
        <div class="deck-hint">${escapeHtml(deck.hint)}</div>
        <div class="deck-stats">
          <span class="due-chip">📅 ${due} đến hạn</span>
          <span>✅ ${stats.mastered} thành thạo</span>
          <span>🆕 ${stats.new} mới</span>
        </div>
        <div class="deck-bar"><div class="deck-bar-fill" style="width:${stats.progressPct}%"></div></div>
        <div class="deck-bar-label">Thành thạo ${stats.progressPct}% · ${stats.lapses} lần nhớ sai</div>
        <div class="deck-cta">${due > 0 ? 'Ôn ngay →' : 'Đến hạn 0 thẻ — quay lại sau'}</div>
      </button>`;
  }).join('');
}

function renderSelect() {
  renderHeader();
  renderDeckGrid();
  show('screenSelect');
}

// ---------- session screen ----------
function getActiveDeck() { return getDeck(activeDeckId); }

function currentDueCard() {
  const deck = getActiveDeck();
  if (!deck) return null;
  const due = dueCards(deck, state.reviews, new Date());
  if (!due.length) return null;
  return { deck, card: due[0].card, dueCount: due.length, review: due[0].review };
}

function renderSession() {
  const active = currentDueCard();
  if (!active) {
    showDone();
    return;
  }
  const { deck, card, review } = active;
  show('screenSession');
  $('sessionTitle').textContent = `${deck.emoji}  ${deck.name}`;
  $('sessionProgress').textContent = `🌀 ${sessionReviewed} / ${sessionTotal} đã ôn`;
  $('sessionBarFill').style.width = `${sessionTotal ? Math.round((sessionReviewed / sessionTotal) * 100) : 0}%`;

  $('cardKicker').textContent = 'Câu hỏi';
  $('cardFront').textContent = card.front;
  $('cardBack').textContent = card.back;

  const flip = $('flipCard');
  flip.classList.toggle('is-flipped', flipped);
  flip.setAttribute('aria-pressed', flipped ? 'true' : 'false');

  // rating buttons: only enabled after flip
  $('btnFail').disabled = !flipped;
  $('btnOk').disabled = !flipped;
  $('btnEasy').disabled = !flipped;
}

function setRatingButtonsDisabled(disabled) {
  $('btnFail').disabled = disabled || !flipped;
  $('btnOk').disabled = disabled || !flipped;
  $('btnEasy').disabled = disabled || !flipped;
}

function flipCard() {
  if (isRating) return;
  flipped = !flipped;
  renderSession();
}

function rate(rating) {
  if (isRating || !flipped) return;
  const deck = getActiveDeck();
  if (!deck) return;
  const due = dueCards(deck, state.reviews, new Date());
  if (!due.length) {
    showDone();
    return;
  }
  const card = due[0].card;
  isRating = true;
  setRatingButtonsDisabled(true);

  state = reviewCard(state, deck.id, card.id, rating, new Date());
  save();
  sessionReviewed++;

  setTimeout(() => {
    isRating = false;
    flipped = false;
    const active = currentDueCard();
    if (!active) {
      showDone();
      toast('🎉 Xong toàn bộ hôm nay!');
      return;
    }
    renderSession();
    toast(rating === 'easy' ? '✅ Tuyệt! Đã nhớ — 10 ngày sau' : rating === 'ok' ? '🤏 Hơi nhớ — nhắc lại 3 ngày tới' : '❌ Chưa nhớ — nhắc lại ngày mai');
  }, 520);
}

function showDone() {
  show('screenDone');
  $('doneTitle').textContent = 'Hôm nay đã xong toàn bộ!';
  const deck = getDeck(activeDeckId);
  if (deck) {
    const stats = statsForDeck(deck, state.reviews, new Date());
    const streak = computeStreak(computeLog(state.reviews), new Date());
    $('doneSub').textContent = `Phiên ôn hôm nay của bộ "${deck.name}" đã hoàn tất. ${stats.mastered}/${stats.total} thẻ đã thành thạo.`;
    $('doneStats').innerHTML = `
      <span>🌀 Đã ôn hôm nay <b>${sessionReviewed}</b></span>
      <span>✅ Thành thạo <b>${stats.mastered}/${stats.total}</b></span>
      <span>🔥 Chuỗi <b>${streak} ngày</b></span>
    `;
  }
}

function backToSelect() {
  activeDeckId = null;
  sessionTotal = 0;
  sessionReviewed = 0;
  flipped = false;
  isRating = false;
  renderSelect();
}

function startSession(deckId) {
  const deck = getDeck(deckId);
  if (!deck) return;
  activeDeckId = deckId;
  sessionReviewed = 0;
  sessionTotal = dueCards(deck, state.reviews, new Date()).length;
  flipped = false;
  isRating = false;
  if (sessionTotal === 0) {
    toast(`${deck.emoji} Bộ "${deck.name}" hôm nay chưa có thẻ đến hạn`);
    return;
  }
  renderSession();
}

// ---------- init ----------
function init() {
  renderSelect();

  // deck cards (delegated)
  $('deckGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.deck-card');
    if (!card) return;
    startSession(card.dataset.deckId);
  });

  // flip card
  $('flipCard').addEventListener('click', flipCard);
  $('flipCard').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipCard(); }
  });

  // rating buttons
  $('btnFail').addEventListener('click', () => rate('fail'));
  $('btnOk').addEventListener('click', () => rate('ok'));
  $('btnEasy').addEventListener('click', () => rate('easy'));

  // back buttons
  $('btnBack').addEventListener('click', backToSelect);
  $('btnBackDone').addEventListener('click', backToSelect);

  // keyboard
  document.addEventListener('keydown', (e) => {
    const editing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT');
    if (editing) return;
    if ($('screenSession').classList.contains('hidden')) {
      if (e.key === 'Escape') return;
      return;
    }
    if (e.key === 'Escape') { backToSelect(); e.preventDefault(); return; }
    if (e.key === ' ') { e.preventDefault(); flipCard(); return; }
    if (isRating) return;
    if (e.key === '1') rate('fail');
    else if (e.key === '2') rate('ok');
    else if (e.key === '3') rate('easy');
  });
}

window.REVIEW = {
  get state() { return state; },
  _debug() {
    const deck = getActiveDeck();
    return {
      today: dateStr(new Date()),
      activeDeckId,
      totalDue: totalDueAcrossDecks(),
      streak: computeStreak(computeLog(state.reviews), new Date()),
      cards: deck ? dueCards(deck, state.reviews, new Date()).length : 0,
      reviews: state.reviews,
    };
  },
};

init();
