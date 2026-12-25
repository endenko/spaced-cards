import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY, BOXES, pad2, dateStr, parseDate, addDays, daysUntil, relativeLabel,
  isDue, nextReview, cardKey, reviewCard, dueCards, computeLog, computeStreak,
  statsForDeck, loadState, isValidReviewState,
} from '../js/utils.js';
import { DECKS, getDeck, getDeckByIndex } from '../data.js';

const NOW = new Date('2026-12-25T12:00:00');

test('pad2: pads to two digits', () => {
  assert.equal(pad2(3), '03');
  assert.equal(pad2(12), '12');
});

test('dateStr / parseDate round-trip', () => {
  assert.equal(dateStr(NOW), '2026-12-25');
  const d = parseDate('2026-12-25');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 25);
});

test('parseDate rejects impossible dates', () => {
  assert.equal(parseDate('2026-02-31'), null);
  assert.equal(parseDate('2026-13-01'), null);
  assert.equal(parseDate('not-a-date'), null);
  assert.equal(parseDate(null), null);
});

test('addDays: plus days from a dateStr', () => {
  assert.equal(addDays('2026-12-25', 1), '2026-12-26');
  assert.equal(addDays('2026-12-25', 30), '2027-01-24');
  assert.equal(addDays('garbage', 1), null);
});

test('daysUntil: future, today, past', () => {
  assert.equal(daysUntil('2026-12-30', NOW), 5);
  assert.equal(daysUntil('2026-12-25', NOW), 0);
  assert.equal(daysUntil('2026-12-20', NOW), -5);
  assert.equal(daysUntil('garbage', NOW), null);
});

test('relativeLabel: hôm nay / mai / X ngày nữa / quá hạn', () => {
  assert.equal(relativeLabel(0), 'Hôm nay');
  assert.equal(relativeLabel(1), 'Mai');
  assert.equal(relativeLabel(5), '5 ngày nữa');
  assert.equal(relativeLabel(-5), 'Quá hạn 5 ngày');
  assert.equal(relativeLabel(null), '');
});

test('isDue: new card is due; future not due; overdue due', () => {
  assert.equal(isDue(null, NOW), true);
  assert.equal(isDue({ box: 0, dueAt: '2026-12-26', lastReviewed: '2026-12-20' }, NOW), false); // 1 day ahead
  assert.equal(isDue({ box: 0, dueAt: '2026-12-25', lastReviewed: '2026-12-20' }, NOW), true);
  assert.equal(isDue({ box: 0, dueAt: '2026-12-20', lastReviewed: '2026-12-19' }, NOW), true); // overdue
});

test('nextReview: fail resets box and due 1 day later', () => {
  const r = nextReview(2, 'fail', NOW);
  assert.equal(r.box, 0);
  assert.equal(r.dueAt, '2026-12-26');
});

test('nextReview: ok advances +1 box with Leitner intervals', () => {
  assert.deepEqual(nextReview(0, 'ok', NOW), { box: 1, dueAt: '2026-12-28' }); // 3 days (3-day interval)
  assert.deepEqual(nextReview(1, 'ok', NOW), { box: 2, dueAt: '2027-01-04' }); // 10 days
  assert.deepEqual(nextReview(2, 'ok', NOW), { box: 3, dueAt: '2027-01-24' }); // 30 days
});

test('nextReview: easy advances +2 box, capped at box 3', () => {
  assert.deepEqual(nextReview(0, 'easy', NOW), { box: 2, dueAt: '2027-01-04' });
  assert.deepEqual(nextReview(2, 'easy', NOW), { box: 3, dueAt: '2027-01-24' }); // capped
});

test('nextReview: capped at box 3 for ok too', () => {
  const r = nextReview(3, 'ok', NOW);
  assert.equal(r.box, 3);
});

test('reviewCard: returns new state, increments lapses/attempts', () => {
  const s = { reviews: {} };
  const s2 = reviewCard(s, 'd1', 'c1', 'ok', NOW);
  assert.equal(s2.reviews['d1:c1'].box, 1); // new card + ok → box 1
  assert.equal(s2.reviews['d1:c1'].lapses, 0);
  assert.equal(s2.reviews['d1:c1'].attempts, 1);
  assert.equal(s2.reviews['d1:c1'].lastReviewed, '2026-12-25');
  const s3 = reviewCard(s2, 'd1', 'c1', 'fail', NOW);
  assert.equal(s3.reviews['d1:c1'].box, 0);
  assert.equal(s3.reviews['d1:c1'].lapses, 1);
  assert.equal(s3.reviews['d1:c1'].attempts, 2);
});

test('reviewCard: rejects invalid rating', () => {
  assert.throws(() => reviewCard({ reviews: {} }, 'd', 'c', 'maybe', NOW), /Invalid rating/);
});

test('dueCards: new + due included, future excluded, ordered new→overdue', () => {
  const deck = {
    id: 'd',
    cards: [
      { id: 'a', front: 'A', back: 'A' },
      { id: 'b', front: 'B', back: 'B' },
      { id: 'c', front: 'C', back: 'C' },
      { id: 'd', front: 'D', back: 'D' },
    ],
  };
  const reviews = {
    'd:a': { box: 1, dueAt: '2026-12-22', lastReviewed: '2026-12-20', lapses: 0, attempts: 1 }, // overdue
    'd:b': { box: 2, dueAt: '2026-12-30', lastReviewed: '2026-12-20', lapses: 0, attempts: 1 }, // future
    // c: new
    'd:d': { box: 0, dueAt: '2026-12-25', lastReviewed: '2026-12-24', lapses: 0, attempts: 1 }, // today
  };
  const due = dueCards(deck, reviews, NOW);
  assert.deepEqual(due.map((x) => x.card.id), ['c', 'a', 'd']); // new first, then overdue, then today
  assert.deepEqual(due.map((x) => x.card.id).includes('b'), false);
});

test('computeLog: unique lastReviewed dates', () => {
  const reviews = {
    'd:a': { lastReviewed: '2026-12-25', box: 1, dueAt: '2026-12-28' },
    'd:b': { lastReviewed: '2026-12-25', box: 1, dueAt: '2026-12-28' },
    'd:c': { lastReviewed: '2026-12-24', box: 2, dueAt: '2026-12-29' },
    'd:d': { lastReviewed: null, box: 0, dueAt: '2026-12-26' },
  };
  assert.deepEqual(computeLog(reviews).sort(), ['2026-12-24', '2026-12-25']);
});

test('computeStreak: consecutive days', () => {
  const log = ['2026-12-23', '2026-12-24', '2026-12-25'];
  assert.equal(computeStreak(log, NOW), 3);
});

test('computeStreak: today missing → counts from yesterday', () => {
  const log = ['2026-12-22', '2026-12-23', '2026-12-24'];
  assert.equal(computeStreak(log, NOW), 3);
});

test('computeStreak: gap in the middle', () => {
  const log = ['2026-12-20', '2026-12-24', '2026-12-25'];
  assert.equal(computeStreak(log, NOW), 2); // only 24+25
});

test('statsForDeck: totals, due, mastered, lapses', () => {
  const deck = {
    id: 'd',
    cards: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }],
  };
  const reviews = {
    'd:a': { box: 3, dueAt: '2026-12-28', lastReviewed: '2026-12-25', lapses: 2, attempts: 4 }, // mastered, due soon
    'd:b': { box: 0, dueAt: '2026-12-20', lastReviewed: '2026-12-20', lapses: 1, attempts: 2 }, // overdue
    'd:c': { box: 1, dueAt: '2026-12-28', lastReviewed: '2026-12-24', lapses: 0, attempts: 1 }, // not due
    // d: new
  };
  const s = statsForDeck(deck, reviews, NOW);
  assert.equal(s.total, 4);
  assert.equal(s.new, 1);
  assert.equal(s.due, 2); // new + overdue
  assert.equal(s.mastered, 1); // box 3
  assert.equal(s.lapses, 3);
  assert.equal(s.reviewedToday, 1); // only a reviewed today
  assert.equal(s.progressPct, 25);
});

test('loadState: garbage returns null or empty; valid loads', () => {
  assert.equal(loadState(null), null);
  assert.equal(loadState('not-json'), null);
  assert.equal(loadState('{"reviews":"garbage"}').reviews ? 'fallback' : null, 'fallback'); // object-not-map tolerated
  const raw = JSON.stringify({
    reviews: {
      'd:a': { box: 2, dueAt: '2026-12-28', lastReviewed: '2026-12-25', lapses: 1, attempts: 2 },
      'd:b': { box: 99, dueAt: 'garbage', lastReviewed: '2026-12-25', lapses: -5, attempts: 'x' },
      'garbage': 'bad',
    },
  });
  const s = loadState(raw);
  assert.equal(s.reviews['d:a'].box, 2);
  assert.equal(s.reviews['d:b'].box, 3); // clamped to box 3
  assert.ok(parseDate(s.reviews['d:b'].dueAt)); // fallback to today
  assert.equal(s.reviews['garbage'], undefined); // invalid entries dropped
});

test('isValidReviewState: accepts valid, rejects garbage keys/values', () => {
  assert.equal(isValidReviewState({ 'd:a': { box: 1, dueAt: '2026-12-25' } }), true);
  assert.equal(isValidReviewState({ 'bad key': { box: 1, dueAt: '2026-12-25' } }), false);
  assert.equal(isValidReviewState({ 'd:a': { box: 'x', dueAt: '2026-12-25' } }), false);
  assert.equal(isValidReviewState({ 'd:a': { box: 1, dueAt: 'bad' } }), false);
});

test('DECKS: structural integrity', () => {
  assert.equal(DECKS.length, 3);
  const deckIds = new Set();
  for (const deck of DECKS) {
    assert.ok(deck.id && deck.name && deck.emoji && deck.hint);
    assert.ok(!deckIds.has(deck.id), 'duplicate deck id: ' + deck.id);
    deckIds.add(deck.id);
    assert.equal(deck.cards.length, 12, `${deck.id} should have 12 cards`);
    const cardIds = new Set();
    for (const card of deck.cards) {
      assert.ok(card.id && card.front && card.back, 'card missing fields: ' + JSON.stringify(card));
      assert.ok(card.front.length <= 140, 'front too long');
      assert.ok(card.back.length <= 200, 'back too long');
      assert.ok(!cardIds.has(card.id), 'duplicate card id: ' + card.id + ' in ' + deck.id);
      cardIds.add(card.id);
    }
  }
});

test('getDeck / getDeckByIndex', () => {
  assert.equal(getDeck('en-vi').name, 'Tiếng Anh giao tiếp');
  assert.equal(getDeck('nope'), null);
  assert.equal(getDeckByIndex(0).id, 'en-vi');
  assert.equal(getDeckByIndex(3), null);
});
