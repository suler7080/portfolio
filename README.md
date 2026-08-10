# Bùi Duy Quang — Portfolio

> Full-Stack Developer · React · Node.js · PostgreSQL

[![Live Demo](https://img.shields.io/badge/Live%20Demo-suler7080.github.io/portfolio-8b5cf6?style=for-the-badge)](https://suler7080.github.io/portfolio)
[![GitHub](https://img.shields.io/badge/GitHub-suler7080-181717?style=for-the-badge&logo=github)](https://github.com/suler7080)

## 📸 Preview

Portfolio cá nhân được xây dựng bằng HTML, CSS, Vanilla JS thuần — không framework, không overhead.  
Bao gồm **Admin Panel (CMS)** để chỉnh sửa nội dung trực tiếp qua giao diện, không cần chạm vào code.

## 🚀 Tính năng

- **Hero section** với typed text animation và animated background
- **About** với thông tin cá nhân súc tích, số liệu nổi bật
- **Tech Stack** phân nhóm rõ ràng (Frontend / Backend / Database / DevOps)
- **Projects** có filter, case study, ảnh thumbnail, link demo + GitHub
- **Contact** form có validation + các kênh liên lạc rõ ràng
- **Responsive** mobile-first, hoạt động tốt trên mọi thiết bị
- Scroll reveal animations, active nav highlight, smooth scroll
- **CMS Admin Panel** (`admin.html`) — chỉnh nội dung qua UI, lưu vào localStorage

## 🗂️ Cấu trúc thư mục

```
portfolio/
├── index.html          ← Public view
├── admin.html          ← Admin CMS panel (client-side only)
├── assets/
│   ├── css/
│   │   ├── style.css   ← Portfolio styles
│   │   └── admin.css   ← Admin panel styles
│   ├── js/
│   │   ├── security.js ← Escaping / URL validation helpers
│   │   ├── data.js     ← Data layer (localStorage)
│   │   ├── render.js   ← Render engine
│   │   ├── main.js     ← Portfolio interactions
│   │   └── admin.js    ← Admin logic
│   └── img/
│       ├── project_ecommerce.jpg
│       ├── project_chat.jpg
│       ├── project_taskflow.jpg
│       └── project_foodapp.jpg
└── README.md
```

## 🛠️ Cách chạy

Chỉ cần mở `index.html` trong trình duyệt — không cần build step, không cần server.

```bash
# Hoặc dùng VS Code Live Server
# Hoặc:
npx serve .
```

## 🔐 Admin Panel

Mở `admin.html` qua `http://localhost` hoặc https — form login dùng Web Crypto, cần
secure context.

> **Lưu ý bảo mật.** Đây là site tĩnh: toàn bộ dữ liệu nằm trong `localStorage` của
> trình duyệt và cảnh "login" chỉ là một lớp giảm tò mò — **không phải xác thực**.
> Ai cũng đọc được code và bỏ qua nó. Không đặt dữ liệu nhạy cảm vào panel này; nếu
> cần bảo vệ thật thì phải có backend + auth phía server (hoặc đặt sau reverse proxy
> có auth).

Passphrase được so sánh bằng SHA-256 (`ADMIN_PASSWORD_SHA256` trong
`assets/js/admin.js`), không lưu plaintext. Để đổi:

```bash
printf '%s' 'passphrase-moi' | shasum -a 256
# dán hash vào ADMIN_PASSWORD_SHA256
```

Có thể chỉnh sửa:
- **Hero**: tên, tagline, typed phrases, chips
- **About**: bio, trạng thái, số liệu
- **Skills**: thêm/xoá nhóm và kỹ năng, toggle primary
- **Projects**: thêm/sửa/xoá dự án, upload ảnh, badge, case study
- **Contact**: email, GitHub, LinkedIn

## 📋 Checklist Portfolio

- [x] Hero / Landing rõ ràng
- [x] About súc tích (≤ 4 dòng)
- [x] Skills không có progress bar vô nghĩa
- [x] Projects là section lớn nhất, có case study
- [x] Contact email, GitHub, LinkedIn thấy ngay
- [x] Responsive mobile/tablet/desktop
- [x] Không lỗi console
- [x] Ít nhất 1 dự án nhóm (ShopNest, FlowMind)
- [x] Ít nhất 1 dự án có business logic thực tế
- [x] Stack khai rõ, tập trung

## 📞 Liên hệ

- GitHub: [github.com/suler7080](https://github.com/suler7080)

---
*Built with ❤️ and too much coffee.*
