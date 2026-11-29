import { z } from "zod";

export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const;
export const CATEGORIES = [
  "FOOD",
  "TRANSPORT",
  "ENTERTAINMENT",
  "SHOPPING",
  "BILLS",
  "SALARY",
  "INVESTMENT",
  "OTHER",
] as const;
export const PERIOD_FILTERS = ["current_month", "last_month", "all"] as const;

export type PeriodFilter = (typeof PERIOD_FILTERS)[number];

export const transactionInputSchema = z.object({
  amount: z
    .coerce
    .number({ error: "Số tiền phải là số nguyên dương" })
    .int({ error: "Số tiền phải là số nguyên (VND)" })
    .positive({ error: "Số tiền phải lớn hơn 0" }),
  type: z.enum(TRANSACTION_TYPES, { error: "Loại giao dịch không hợp lệ" }),
  description: z
    .string({ error: "Vui lòng nhập mô tả" })
    .trim()
    .min(1, { error: "Mô tả không được để trống" })
    .max(120, { error: "Mô tả tối đa 120 ký tự" }),
  category: z.enum(CATEGORIES, { error: "Danh mục không hợp lệ" }),
  date: z
    .string({ error: "Ngày giao dịch không hợp lệ" })
    .min(1, { error: "Vui lòng chọn ngày" })
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      error: "Định dạng ngày không hợp lệ",
    }),
});

export type TransactionInput = z.infer<typeof transactionInputSchema>;
export const PRIORITIES = ["HIGH", "MEDIUM", "LOW"] as const;

export const wishlistInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên mục tiêu không được để trống.")
    .max(100, "Tên mục tiêu tối đa 100 ký tự."),
  cost: z.coerce
    .number()
    .int("Giá mục tiêu phải là số nguyên.")
    .positive("Giá mục tiêu phải lớn hơn 0."),
  priority: z.enum(PRIORITIES, {
    message: "Mức độ ưu tiên không hợp lệ.",
  }),
});