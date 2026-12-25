# 🎓 SpacedCards

**Spaced-repetition flashcard app** — ôn tập có lịch theo thuật toán Leitner (1 / 3 / 10 / 30 ngày).

## Tính năng

- 📅 **Lịch ôn tập Leitner** — mỗi thẻ có hộp box 0 → 3; fail → hộp 0 + ngày mai; OK → box +1 (3 ngày); Dễ → box +2 (10 ngày); hộp 3 = thành thạo 30 ngày
- 🗂️ **3 bộ thẻ** — Tiếng Anh giao tiếp (VI→EN), Khoa học tự nhiên, Lịch sử Việt Nam — mỗi bộ 12 thẻ = 36 thẻ
- 🔁 **Phiên ôn đúng hạn** — tự sắp xếp: thẻ mới → quá hạn → hôm nay; tiến độ từng phiên
- 🔥 **Streak ngày học** — đếm chuỗi ngày có ít nhất 1 thẻ ôn (theo ngày `lastReviewed`)
- 💾 **Lưu localStorage** — toàn bộ state ghi và đọc với bộ `loadState` kiểm tra dữ liệu rác
- ⌨️ **Phím tắt** — `Space` lật thẻ · `1` Chưa nhớ · `2` Hơi nhớ · `3` Dễ · `Esc` quay lại
- 🧪 **23 unit test** (node:test) + kiểm tra toàn vẹn dữ liệu deck

## Cấu trúc

```
spaced-cards/
├── index.html       # Markup
├── style.css        # Dark glassmorphism
├── app.js           # State, render, keyboard, toast
├── data.js          # 3 decks × 12 cards (nội dung tiếng Việt)
├── js/
│   └── utils.js     # Leitner scheduling, stats, validation
├── tests/
│   └── utils.test.js
├── package.json
├── LICENSE
└── README.md
```

## Cách chạy

**Cách 1 — Mở trực tiếp:** `index.html` trong trình duyệt.

**Cách 2 — Local server:**
```bash
python3 -m http.server 8080
# mở http://127.0.0.1:8080/
```

## Chạy test

```bash
npm test
```

**23 tests pass** ✓

## Thuật toán Leitner

| Rating (phím) | Hộp box mới | Lịch ôn lại |
|---------------|-------------|-------------|
| ❌ Chưa nhớ (1) | 0 | Ngày mai |
| 🤏 Hơi nhớ (2) | +1 box | 3 / 10 / 30 ngày |
| ✅ Dễ (3) | +2 box (tối đa box 3) | 10 / 30 ngày |

- **Hộp mới (thẻ chưa ôn)** được tính box 0 khi chấm.
- **Thẻ bắt đầu từ phiên mới** đều được coi là "đến hạn".
- **Streak** tính từ `lastReviewed` — ngày có bất kì thẻ nào được review.
- Ngày injectable qua tham số `today` để test với ngày cố định.

## Phím tắt

| Phím | Chức năng |
|------|-----------|
| `Space` | Lật thẻ |
| `1` / `2` / `3` | Chấm Chưa nhớ / Hơi nhớ / Dễ (chỉ sau khi lật) |
| `Esc` | Quay lại danh sách bộ thẻ |

## License

MIT — xem file [LICENSE](./LICENSE).
