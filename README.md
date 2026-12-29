# TM CMS

CMS cho trang About. Vite, React, TypeScript. Chạy trên máy, chưa có nội dung.

```bash
npm install
npm run dev        # http://localhost:5173/cms/about
npm test
npm run typecheck
```

- Nội dung: `public/content/about.json`. CMS đọc và ghi thẳng vào file này, chỉ khi `npm run dev` đang chạy.
- Danh sách chứng chỉ: `src/content/certificates.ts` (đang trống).
- Dịch tự động: nối nhà cung cấp trong `server/translate.ts`.
