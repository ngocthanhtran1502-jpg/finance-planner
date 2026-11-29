import "dotenv/config";
import {
  PrismaClient,
  TransactionType,
  Category,
  Priority,
} from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const DEMO_USER_ID = "demo-user-finance-planner";

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@financeplanner.vn" },
    update: { name: "Sinh viên Demo" },
    create: {
      id: DEMO_USER_ID,
      name: "Sinh viên Demo",
      email: "demo@financeplanner.vn",
      emailVerified: true,
    },
  });

  // Xoá dữ liệu cũ của user demo để chạy seed nhiều lần không bị trùng
  await prisma.transaction.deleteMany({ where: { userId: user.id } });
  await prisma.wishlistItem.deleteMany({ where: { userId: user.id } });

  // Tổng thu: 9.700.000đ | Tổng chi: 7.600.000đ => Số dư: 2.100.000đ
  const transactions: {
    amount: number;
    type: TransactionType;
    description: string;
    category: Category;
    date: Date;
  }[] = [
    // --- THÁNG 10/2026 ---
    { amount: 3_200_000, type: TransactionType.INCOME, description: "Lương part-time gia sư tháng 10", category: Category.SALARY, date: new Date("2026-10-05") },
    { amount: 1_500_000, type: TransactionType.INCOME, description: "Học bổng khuyến khích học tập", category: Category.OTHER, date: new Date("2026-10-15") },
    { amount: 150_000, type: TransactionType.INCOME, description: "Lãi tiết kiệm online tháng 10", category: Category.INVESTMENT, date: new Date("2026-10-25") },

    { amount: 850_000, type: TransactionType.EXPENSE, description: "Tiền phòng và điện nước tháng 10", category: Category.BILLS, date: new Date("2026-10-02") },
    { amount: 320_000, type: TransactionType.EXPENSE, description: "Đi chợ nấu ăn tuần 1", category: Category.FOOD, date: new Date("2026-10-03") },
    { amount: 150_000, type: TransactionType.EXPENSE, description: "Nạp thẻ xe buýt và metro tháng 10", category: Category.TRANSPORT, date: new Date("2026-10-06") },
    { amount: 45_000, type: TransactionType.EXPENSE, description: "Cơm trưa căn tin trường", category: Category.FOOD, date: new Date("2026-10-08") },
    { amount: 240_000, type: TransactionType.EXPENSE, description: "Mua giáo trình và vở ghi", category: Category.SHOPPING, date: new Date("2026-10-10") },
    { amount: 95_000, type: TransactionType.EXPENSE, description: "Trà sữa và bánh ngọt học nhóm", category: Category.FOOD, date: new Date("2026-10-12") },
    { amount: 310_000, type: TransactionType.EXPENSE, description: "Đi chợ nấu ăn tuần 2", category: Category.FOOD, date: new Date("2026-10-16") },
    { amount: 130_000, type: TransactionType.EXPENSE, description: "Vé xem phim cuối tuần", category: Category.ENTERTAINMENT, date: new Date("2026-10-18") },
    { amount: 120_000, type: TransactionType.EXPENSE, description: "Cước 4G và gói lưu trữ đám mây", category: Category.BILLS, date: new Date("2026-10-20") },
    { amount: 290_000, type: TransactionType.EXPENSE, description: "Đi chợ nấu ăn tuần 3", category: Category.FOOD, date: new Date("2026-10-23") },
    { amount: 65_000, type: TransactionType.EXPENSE, description: "Xe công nghệ đi nộp hồ sơ", category: Category.TRANSPORT, date: new Date("2026-10-26") },
    { amount: 435_000, type: TransactionType.EXPENSE, description: "Mua đồ chăm sóc cá nhân", category: Category.SHOPPING, date: new Date("2026-10-29") },

    // --- THÁNG 11/2026 ---
    { amount: 3_400_000, type: TransactionType.INCOME, description: "Lương part-time gia sư tháng 11", category: Category.SALARY, date: new Date("2026-11-05") },
    { amount: 1_200_000, type: TransactionType.INCOME, description: "Thù lao hỗ trợ dự án học thuật", category: Category.SALARY, date: new Date("2026-11-12") },
    { amount: 250_000, type: TransactionType.INCOME, description: "Cổ tức quỹ ETF sinh viên", category: Category.INVESTMENT, date: new Date("2026-11-22") },

    { amount: 1_080_000, type: TransactionType.EXPENSE, description: "Tiền phòng và điện nước tháng 11", category: Category.BILLS, date: new Date("2026-11-01") },
    { amount: 150_000, type: TransactionType.EXPENSE, description: "Vé tháng metro và xe buýt", category: Category.TRANSPORT, date: new Date("2026-11-02") },
    { amount: 340_000, type: TransactionType.EXPENSE, description: "Đi chợ nấu ăn tuần 1 tháng 11", category: Category.FOOD, date: new Date("2026-11-04") },
    { amount: 55_000, type: TransactionType.EXPENSE, description: "Cà phê chạy deadline đồ án", category: Category.FOOD, date: new Date("2026-11-06") },
    { amount: 420_000, type: TransactionType.EXPENSE, description: "Mua áo thun và phụ kiện học tập", category: Category.SHOPPING, date: new Date("2026-11-09") },
    { amount: 330_000, type: TransactionType.EXPENSE, description: "Đi chợ nấu ăn tuần 2 tháng 11", category: Category.FOOD, date: new Date("2026-11-11") },
    { amount: 140_000, type: TransactionType.EXPENSE, description: "Chụp ảnh photobooth cùng bạn", category: Category.ENTERTAINMENT, date: new Date("2026-11-14") },
    { amount: 260_000, type: TransactionType.EXPENSE, description: "Ăn tối lẩu cùng nhóm đồ án", category: Category.FOOD, date: new Date("2026-11-15") },
    { amount: 135_000, type: TransactionType.EXPENSE, description: "Gói 4G và tiền in tài liệu", category: Category.BILLS, date: new Date("2026-11-17") },
    { amount: 320_000, type: TransactionType.EXPENSE, description: "Đi chợ nấu ăn tuần 3 tháng 11", category: Category.FOOD, date: new Date("2026-11-19") },
    { amount: 90_000, type: TransactionType.EXPENSE, description: "Đổ xăng và gửi xe ở trường", category: Category.TRANSPORT, date: new Date("2026-11-21") },
    { amount: 490_000, type: TransactionType.EXPENSE, description: "Mua đèn bàn học chống cận", category: Category.SHOPPING, date: new Date("2026-11-24") },
    { amount: 180_000, type: TransactionType.EXPENSE, description: "Mua sách đọc cuối tuần", category: Category.ENTERTAINMENT, date: new Date("2026-11-26") },
    { amount: 200_000, type: TransactionType.EXPENSE, description: "Quà sinh nhật và quỹ lớp", category: Category.OTHER, date: new Date("2026-11-27") },
    { amount: 360_000, type: TransactionType.EXPENSE, description: "Đi chợ và mua trái cây cuối tháng", category: Category.FOOD, date: new Date("2026-11-28") },
  ];

  await prisma.transaction.createMany({
    data: transactions.map((t) => ({ ...t, userId: user.id })),
  });

  await prisma.wishlistItem.createMany({
    data: [
      { userId: user.id, name: "Tai nghe Bluetooth", cost: 2_490_000, priority: Priority.HIGH },
      { userId: user.id, name: "Chuyến đi Đà Lạt", cost: 3_500_000, priority: Priority.LOW },
      { userId: user.id, name: "iPad", cost: 15_990_000, priority: Priority.MEDIUM },
    ],
  });

  console.log(`Seeded ${transactions.length} transactions and 3 wishlist items for ${user.email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });