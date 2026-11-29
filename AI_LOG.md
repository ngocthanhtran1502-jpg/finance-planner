# AI Usage Log — Finance Planner (PHY10615)

- **Setup & Database (fp1):** Tham khảo cấu trúc Prisma schema (PostgreSQL / NeonDB) và seed dữ liệu mẫu.
- **Dashboard, Charts & Filters (fp2):** Gợi ý bố cục Bento 7:5, đồng bộ bộ lọc qua URL (`searchParams`), vẽ biểu đồ SVG Pie/Bar, nhập/xuất CSV, validate bằng Zod 4 và viết unit test Vitest.
- **Authentication & Authorization (fp3):** Tích hợp Better Auth với Prisma Adapter, tạo trang `/login`, bảo vệ route và khóa truy vấn/Server Actions theo `userId`.
- **Wishlist CRUD & Polish (v1.0):** Hoàn thiện Thêm/Sửa/Xoá Wishlist, sắp xếp theo mức ưu tiên, thông báo mốc 50% / 75% / 100%, sửa phạm vi tính KPI theo thời gian và debug lỗi TypeScript/ESLint.
