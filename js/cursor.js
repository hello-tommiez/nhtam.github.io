// Con trỏ và tooltip: bản gốc, dùng chung cho website và CMS.
// Khi sửa trong CMS (Site settings), bản đã sửa nằm ở mục "cursor" của content/saved.js và thay cho bản gốc này.
// Điểm bấm x, y tính bằng pixel từ góc trên bên trái của hình 32 × 32.
const CURSOR_SIZE = 32
const CURSOR = {
  default: { image: 'assets/icons/cursor-default@2x.png', x: 3, y: 3 },
  pointer: { image: 'assets/icons/cursor-pointer@2x.png', x: 12, y: 3 },
  // Nối với index.html bằng data-tip.
  tips: {
    projects: { vi: 'Xem dự án', en: 'See my projects' },
    resume: { vi: 'Xem lý lịch', en: 'See my resume' },
    contact: { vi: 'Xem cách liên hệ', en: 'See contact info' },
    home: { vi: 'Về trang chủ', en: 'Go to home page' },
    here: { vi: 'Bạn đang ở đây', en: 'You are here' },
    english: { vi: 'Read in English', en: 'Read in English' },
    vietnamese: { vi: 'Đọc tiếng Việt', en: 'Đọc tiếng Việt' },
    menu: { vi: 'Mở hoặc đóng menu', en: 'Open or close menu' },
    email: { vi: 'Viết email cho mình', en: 'Write me an email' },
    linkedin: { vi: 'Mở LinkedIn', en: 'Open LinkedIn' },
    instagram: { vi: 'Mở Instagram', en: 'Open Instagram' },
    top: { vi: 'Lên đầu trang', en: 'Back to top' },
    soon: { vi: 'Sắp có', en: 'Coming soon' },
  },
}

/** Phần nào chưa lưu trong CMS thì lấy bản gốc. Hình luôn lấy từ assets/icons, không theo bản đã lưu. */
function fillCursor(saved = {}) {
  return {
    default: { ...CURSOR.default, ...saved.default, image: CURSOR.default.image },
    pointer: { ...CURSOR.pointer, ...saved.pointer, image: CURSOR.pointer.image },
    tips: { ...CURSOR.tips, ...saved.tips },
  }
}

/** Đặt hai con trỏ cho `el`. Không có hình thì dùng con trỏ của máy. `find` đổi đường dẫn hình thành địa chỉ đầy đủ. */
function setCursors(el, cursor, find) {
  for (const [kind, fallback] of [['default', 'auto'], ['pointer', 'pointer']]) {
    const { image, x, y } = cursor[kind]
    el.style.setProperty(`--cursor-${kind}`, image ? `image-set(url(${JSON.stringify(find(image))}) 2x) ${x} ${y}, ${fallback}` : fallback)
  }
}
