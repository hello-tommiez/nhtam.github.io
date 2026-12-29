# TM Studio

Trang About và CMS của nó. Vite, React, TypeScript.

```bash
npm install
npm run dev        # website: http://localhost:5173 · CMS: http://localhost:5173/cms/about
npm run build      # bản xuất bản, ra dist/
npm test
```

- Nội dung: `public/content/about.json`. CMS đọc và ghi thẳng vào file này, chỉ khi `npm run dev` đang chạy. Section chưa có nội dung thì chưa hiện trên website.
- Xuất bản: đẩy lên nhánh `main`, GitHub Actions (`.github/workflows/static.yml`) tự build và đăng. Sau khi lưu trong CMS, cần đẩy cả `public/content`.
- Email, LinkedIn, Instagram: `src/content/contact.ts` (đang trống).
- Danh sách chứng chỉ: `src/content/certificates.ts` (đang trống).
- Dịch tự động: nối nhà cung cấp trong `server/translate.ts`.
