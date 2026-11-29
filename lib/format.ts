import type { Category, Priority, TransactionType } from "@/generated/prisma/client";

export const CATEGORY_LABELS: Record<Category, string> = {
  FOOD: "Ăn uống",
  TRANSPORT: "Di chuyển",
  ENTERTAINMENT: "Giải trí",
  SHOPPING: "Mua sắm",
  BILLS: "Hoá đơn",
  SALARY: "Lương",
  INVESTMENT: "Đầu tư",
  OTHER: "Khác",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: "Thấp",
  MEDIUM: "Trung bình",
  HIGH: "Cao",
};

export const TYPE_LABELS: Record<TransactionType, string> = {
  INCOME: "Thu nhập",
  EXPENSE: "Chi tiêu",
};

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
}

export function formatDateVN(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function calculateProgress(balance: number, cost: number): number {
  if (cost <= 0 || balance <= 0) return 0;
  return Math.min(100, Math.round((balance / cost) * 100));
}