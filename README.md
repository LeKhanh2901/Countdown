# MyCountdown · Mỗi ngày tốt hơn 1%

Ứng dụng đếm ngược mục tiêu, theo dõi checklist công việc và xây dựng thói quen mỗi ngày. *"Mỗi ngày tốt hơn 1% — sau 1 năm bạn sẽ tốt hơn 37 lần."*

---

## 🚀 Tech Stack

- **Framework:** Next.js 16.3.1 (App Router, Turbopack)
- **Language:** TypeScript 5 (Strict Mode)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`)
- **State Management & Caching:** TanStack React Query v5 (Optimistic Updates)
- **Database & BaaS:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Push Notification & PWA:** Web Push API (`web-push`, Service Worker `public/sw.js`, `manifest.json`)
- **Audio & Animations:** Native Web Audio API Synthesizer (`soundEffects.ts`), `canvas-confetti`
- **Icons:** `lucide-react`

---

## 📚 Tài liệu kiến trúc

- 🗄️ **Kiến trúc Database chi tiết:** Xem tại [DATABASE.md](./DATABASE.md)
- 🤖 **Quy chuẩn lập trình & Agent Rules:** Xem tại [AGENTS.md](./AGENTS.md)

---

## 🛠️ Cài đặt & Khởi chạy

### 1. Cài đặt môi trường
```bash
# Sử dụng đúng phiên bản Node.js (Node 20+)
nvm use

# Cài đặt dependencies
npm install # hoặc yarn install
```

### 2. Cấu hình biến môi trường
Sao chép `.env.example` thành `.env` và điền thông tin Supabase, VAPID Keys:
```bash
cp .env.example .env
```

### 3. Khởi chạy Development Server
```bash
npm run dev # hoặc yarn dev
```
Mở trình duyệt tại [http://localhost:3000](http://localhost:3000).

---

## 📋 Các lệnh chính (Scripts)

| Lệnh | Chức năng |
| :--- | :--- |
| `npm run dev` | Chạy môi trường phát triển (Turbopack) |
| `npm run build` | Build ứng dụng cho môi trường production |
| `npm run start` | Chạy production server |
| `npm run type-check` | Kiểm tra kiểu dữ liệu TypeScript |
| `npm run lint` | Kiểm tra code quality với ESLint |
