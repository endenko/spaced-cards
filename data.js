// SpacedCards — deck data (3 decks × 12 cards)

export const DECKS = [
  {
    id: 'en-vi',
    emoji: '💬',
    name: 'Tiếng Anh giao tiếp',
    sub: 'VI → EN · 12 thẻ',
    hint: 'Câu giao tiếp cơ bản thường dùng trong đời sống hàng ngày',
    cards: [
      { id: 'hello', front: 'Xin chào', back: 'Hello' },
      { id: 'thanks', front: 'Cảm ơn', back: 'Thank you' },
      { id: 'how-are-you', front: 'Bạn khỏe không?', back: 'How are you?' },
      { id: 'excuse-me', front: 'Xin lỗi làm phiền', back: 'Excuse me' },
      { id: 'good-morning', front: 'Chào buổi sáng', back: 'Good morning' },
      { id: 'good-night', front: 'Chúc ngủ ngon', back: 'Good night' },
      { id: 'please', front: 'Làm ơn', back: 'Please' },
      { id: 'yes', front: 'Có', back: 'Yes' },
      { id: 'no', front: 'Không', back: 'No' },
      { id: 'see-you-later', front: 'Hẹn gặp lại sau', back: 'See you later' },
      { id: 'im-sorry', front: 'Tôi xin lỗi', back: "I'm sorry" },
      { id: 'goodbye', front: 'Tạm biệt', back: 'Goodbye' },
    ],
  },
  {
    id: 'science',
    emoji: '🔬',
    name: 'Khoa học tự nhiên',
    sub: 'VI · 12 thẻ',
    hint: 'Kiến thức vật lý, hoá học, sinh học cơ bản',
    cards: [
      { id: 'ampere', front: 'Đơn vị đo cường độ dòng điện là gì?', back: 'Ampe (A)' },
      { id: 'water', front: 'Dung môi phân cực phổ biến nhất?', back: 'Nước (H₂O)' },
      { id: 'sun-orbit', front: 'Hệ mặt trời quay quanh vật nào?', back: 'Mặt trời' },
      { id: 'chloroplast', front: 'Bộ phận thực vật thực hiện quang hợp là gì?', back: 'Lục lạp' },
      { id: 'newton', front: 'Đơn vị đo lực là gì?', back: 'Newton (N)' },
      { id: 'mitochondria', front: 'Quá trình hô hấp diễn ra ở đâu?', back: 'Ti thể' },
      { id: 'aphelion', front: 'Điểm xa Mặt Trời nhất của Trái Đất là gì?', back: 'Viễn nhật' },
      { id: 'silver', front: 'Kim loại nào dẫn điện tốt nhất?', back: 'Bạc' },
      { id: 'light-year', front: 'Năm ánh sáng được định nghĩa là gì?', back: 'Quãng đường ánh sáng đi được trong 1 năm (~9,46 nghìn tỷ km)' },
      { id: 'pascal', front: 'Đơn vị đo áp suất là gì?', back: 'Pascal (Pa)' },
      { id: 'virus', front: 'Virus cần gì để tồn tại?', back: 'Tế bào của ký chủ' },
      { id: 'glucose', front: 'Carbohydrate chính mà tế bào dùng làm năng lượng?', back: 'Glucose (đường)' },
    ],
  },
  {
    id: 'history',
    emoji: '📚',
    name: 'Lịch sử Việt Nam',
    sub: 'VI · 12 thẻ',
    hint: 'Dấu ấn lịch sử Việt Nam từ Cách mạng Tháng Tám đến nay',
    cards: [
      { id: 'independence-day', front: 'Nước Việt Nam Dân chủ Cộng hòa ra đời vào ngày nào?', back: '2/9/1945' },
      { id: 'five-stars', front: 'Quốc huy Việt Nam gồm mấy ngôi sao?', back: '5 ngôi sao' },
      { id: 'flag', front: 'Quốc kỳ Việt Nam có màu nền ra sao?', back: 'Nền đỏ, năm sao vàng' },
      { id: 'asean', front: 'Việt Nam gia nhập ASEAN năm nào?', back: '1976' },
      { id: 'reunification', front: 'Ngày giải phóng miền Nam thống nhất đất nước là ngày nào?', back: '30/4/1975' },
      { id: 'leader', front: 'Người lãnh đạo cách mạng Việt Nam đầu thế kỷ 20 là ai?', back: 'Hồ Chí Minh' },
      { id: 'birth-place', front: 'Quê hương của Bác Hồ?', back: 'Nam Đàn, Nghệ An' },
      { id: 'area', front: 'Diện tích khoảng Việt Nam là bao nhiêu?', back: 'Khoảng 331 nghìn km²' },
      { id: 'language', front: 'Ngôn ngữ chính thống của Việt Nam là gì?', back: 'Tiếng Việt' },
      { id: 'capital', front: 'Thủ đô của Việt Nam ngày nay?', back: 'Hà Nội' },
      { id: 'ethnicity', front: 'Dân tộc chủ yếu ở Việt Nam ngày nay là gì?', back: 'Kinh (Việt)' },
      { id: 'religion', front: 'Tôn giáo nổi bật ở Việt Nam?', back: 'Phật giáo' },
    ],
  },
];

export function getDeck(id) {
  return DECKS.find((d) => d.id === id) || null;
}

export function getDeckByIndex(i) {
  return DECKS[i] || null;
}
