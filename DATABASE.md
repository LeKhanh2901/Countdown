# MyCountdown · Database Architecture & Schema

Tài liệu chi tiết về kiến trúc cơ sở dữ liệu (PostgreSQL / Supabase), các thực thể, chỉ mục (indexes), triggers, kênh Realtime và luồng đồng bộ dữ liệu của ứng dụng **MyCountdown**.

---

## 1. 🏛️ Sơ đồ thực thể (Entity-Relationship Diagram)

```mermaid
erDiagram
    GOALS {
        text id PK "Định danh mục tiêu (vd: goal_new_year)"
        text title "Tên mục tiêu / sự kiện"
        timestamptz target_date "Thời điểm deadline ISO 8601"
        text start_date "Ngày bắt đầu (YYYY-MM-DD)"
        text quote "Câu châm ngôn truyền cảm hứng"
        text category "Danh mục (Phát triển bản thân...)"
        text icon "Emoji đại diện (mặc định: 🎯)"
        text color "Mã màu chủ đề hex"
        timestamptz created_at "Thời gian tạo"
        timestamptz updated_at "Thời gian sửa (Trigger tự động)"
    }

    TASKS {
        text id PK "Tiền tố task_... hoặc master_..."
        text title "Tên công việc / thói quen"
        boolean completed "Trạng thái hoàn thành"
        text time "Khung giờ (07:00, Cả ngày, Mục tiêu quý)"
        text date "YYYY-MM-DD (Daily) hoặc NULL (Master)"
        text icon "Emoji biểu thị hành động"
        text category "Danh mục (Cân nặng, Da mặt, Da body...)"
        boolean is_master "Phân loại: false=Daily, true=Master"
        timestamptz created_at "Thời gian tạo"
        timestamptz updated_at "Thời gian sửa (Trigger tự động)"
    }

    MASTER_CATEGORIES {
        text id PK "Định danh danh mục (vd: category_weight)"
        int order_num "Thứ tự sắp xếp (1 - 6)"
        text title "Tên danh mục Notion (1. Cân nặng, 2. Da mặt...)"
        text subtitle "Mô tả ngắn phụ"
        text icon "Emoji biểu tượng"
        text theme_color "Tên theme (amber, rose, emerald, purple, red, sky)"
        text cover_gradient "Tailwind gradient class"
        text cover_image "URL ảnh bìa tùy chọn"
        text summary "Tóm tắt mục tiêu ngắn"
        text notes "Ghi chú Rich Text / Markdown từ TipTap Editor"
        jsonb metric "{ label, current, target, unit }"
        jsonb subtasks "Danh sách Subtasks [{ id, text, completed, tag }]"
        jsonb links "Danh sách tài liệu & video [{ id, title, url, type, tags }]"
        timestamptz created_at "Thời gian tạo"
        timestamptz updated_at "Thời gian sửa (Trigger tự động)"
    }

    WEIGHT_LOGS {
        text id PK "Định danh log (vd: wl_1)"
        text date "Ngày ghi nhận YYYY-MM-DD"
        numeric weight "Cân nặng (kg)"
        numeric waist "Vòng eo (cm)"
        numeric body_fat "Tỷ lệ mỡ (%)"
        text notes "Ghi chú buổi cân"
        timestamptz created_at "Thời gian tạo"
    }

    WEIGHT_PROFILE {
        text id PK "default_profile"
        numeric start_weight "Cân nặng ban đầu (kg)"
        numeric current_weight "Cân nặng hiện tại (kg)"
        numeric target_weight "Cân nặng mục tiêu (kg)"
        numeric height_cm "Chiều cao (cm) để tính BMI"
        text start_date "Ngày bắt đầu (YYYY-MM-DD)"
        text target_date "Ngày kỳ vọng đạt (YYYY-MM-DD)"
        text unit "Đơn vị (kg)"
        timestamptz updated_at "Thời gian cập nhật"
    }

    DAILY_PROGRESS {
        text id PK "dp_1..."
        text date UK "Ngày YYYY-MM-DD duy nhất"
        text day_label "Nhãn hiển thị (vd: 18/08, Hôm nay)"
        int total "Tổng số đầu việc trong ngày"
        int completed "Số việc đã hoàn thành"
        numeric rate "Tỷ lệ hoàn thành (%)"
        timestamptz created_at "Thời gian tạo"
    }

    NOTIFICATIONS {
        text id PK "Định danh thông báo (vd: n1, n2)"
        text type "reminder | achievement | streak | goal | info"
        text title "Tiêu đề thông báo"
        text message "Nội dung chi tiết"
        boolean read "Đã đọc / Chưa đọc"
        timestamptz created_at "Thời gian gửi"
    }

    PUSH_SUBSCRIPTIONS {
        uuid id PK "UUID ngẫu nhiên"
        text endpoint UK "URL Web Push Service của trình duyệt"
        jsonb keys "Cặp khóa { p256dh, auth }"
        timestamptz created_at "Thời điểm cấp quyền"
    }
```

---

## 2. 📋 Chi tiết các bảng dữ liệu (Table Schemas)

### 2.1. Bảng `goals` (Mục tiêu đếm ngược)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | — | Mã định danh dạng chuỗi (vd: `goal_new_year`) |
| `title` | `TEXT` | `NOT NULL` | `'Còn lại'` | Tiêu đề mục tiêu hoặc sự kiện |
| `target_date` | `TIMESTAMPTZ` | `NOT NULL` | — | Thời gian mục tiêu kết thúc (ISO 8601) |
| `start_date` | `TEXT` | `NULL` | — | Ngày bắt đầu hành trình (YYYY-MM-DD) |
| `quote` | `TEXT` | `NULL` | — | Câu danh ngôn truyền cảm hứng |
| `category` | `TEXT` | `NULL` | `'Phát triển bản thân'` | Danh mục mục tiêu |
| `icon` | `TEXT` | `NULL` | `'🎯'` | Emoji biểu tượng đại diện |
| `color` | `TEXT` | `NULL` | `'#6366f1'` | Mã màu chủ đề hex |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo bản ghi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Tự động cập nhật qua Trigger |

---

### 2.2. Bảng `tasks` (Checklist công việc & thói quen)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | — | Khóa chính (`task_<timestamp>` hoặc `master_<timestamp>`) |
| `title` | `TEXT` | `NOT NULL` | — | Tên công việc / thói quen |
| `completed` | `BOOLEAN` | `NOT NULL` | `false` | Trạng thái hoàn thành |
| `time` | `TEXT` | `NULL` | — | Giờ thực hiện (vd: `07:00`, `Cả ngày`) |
| `date` | `TEXT` | `NULL` | — | `YYYY-MM-DD` cho Daily Task; `NULL` cho Master Task |
| `icon` | `TEXT` | `NULL` | `'✨'` | Emoji minh họa |
| `category` | `TEXT` | `NULL` | `'Hàng ngày'` | Danh mục: Cân nặng, Da mặt, Da body, Tóc, Răng - Môi, Quần áo |
| `is_master` | `BOOLEAN` | `NOT NULL` | `false` | `false` = Daily Task; `true` = Master Task |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo bản ghi |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Tự động cập nhật qua Trigger |

---

### 2.3. Bảng `master_categories` (6 Trang Glow-Up Hub kiểu Notion)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mặc định | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | — | ID danh mục (vd: `category_weight`) |
| `order_num` | `INTEGER` | `NOT NULL` | — | Thứ tự hiển thị 1 - 6 |
| `title` | `TEXT` | `NOT NULL` | — | Tiêu đề danh mục (vd: `1. Cân nặng`) |
| `subtitle` | `TEXT` | `NULL` | — | Mô tả ngắn gọn |
| `icon` | `TEXT` | `NULL` | `'🌟'` | Biểu tượng icon đại diện |
| `theme_color`| `TEXT` | `NULL` | `'indigo'` | Màu chủ đề (amber, rose, emerald, purple, red, sky) |
| `cover_gradient`| `TEXT` | `NULL` | — | Class gradient ảnh bìa |
| `cover_image`| `TEXT` | `NULL` | — | Đường dẫn ảnh cover tùy biến |
| `summary` | `TEXT` | `NULL` | — | Tóm tắt nguyên tắc / mục tiêu |
| `notes` | `TEXT` | `NULL` | — | Nội dung tài liệu chi tiết từ Tiptap Editor |
| `metric` | `JSONB` | `NULL` | — | Chỉ số mục tiêu `{ label, current, target, unit }` |
| `subtasks` | `JSONB` | `NOT NULL` | `'[]'` | Mảng danh sách việc con `[{ id, text, completed, tag }]` |
| `links` | `JSONB` | `NOT NULL` | `'[]'` | Mảng liên kết tài liệu & video `[{ id, title, url, type, tags }]` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Tự động cập nhật qua Trigger |

---

### 2.4. Bảng `weight_logs` & `weight_profile`
- **`weight_logs`**: Nhật ký mốc cân nặng theo ngày phục vụ vẽ biểu đồ AreaChart trong Recharts.
- **`weight_profile`**: Lưu mục tiêu cân nặng, chiều cao để tính toán BMI và tiến trình giảm mỡ.

---

### 2.5. Bảng `daily_progress`
Lưu tỷ lệ hoàn thành checklist 14 ngày gần nhất để trực quan hóa hiệu suất qua biểu đồ cột / đường ComposedChart.

---

## 3. 🚀 Lệnh Đồng bộ Dữ liệu (Seed Database)

Chạy lệnh sau trong terminal để đẩy toàn bộ Mock Data vào Supabase:

```bash
npm run db:seed
# hoặc
node --env-file=.env src/scripts/seed_supabase.js
```
