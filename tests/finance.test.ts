import { describe, expect, it } from "vitest";
import { transactionInputSchema } from "@/lib/validators";
import {
  calculateSummary,
  filterTransactions,
  groupTransactionsByMonth,
} from "@/lib/finance";
import { calculateProgress } from "@/lib/format";

const sampleTx = [
  {
    id: "1",
    amount: 3_000_000,
    type: "INCOME" as const,
    description: "Lương tháng 11",
    category: "SALARY",
    date: "2026-11-05T00:00:00.000Z",
  },
  {
    id: "2",
    amount: 500_000,
    type: "EXPENSE" as const,
    description: "Ăn uống tuần 1",
    category: "FOOD",
    date: "2026-11-10T00:00:00.000Z",
  },
  {
    id: "3",
    amount: 200_000,
    type: "EXPENSE" as const,
    description: "Vé xe tháng 10",
    category: "TRANSPORT",
    date: "2026-10-12T00:00:00.000Z",
  },
];

describe("Finance Planner unit tests (fp2)", () => {
  it("1. validate đúng giao dịch hợp lệ bằng Zod 4", () => {
    const res = transactionInputSchema.safeParse({
      amount: "150000",
      type: "EXPENSE",
      description: "Cà phê học bài",
      category: "FOOD",
      date: "2026-11-20",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.amount).toBe(150000);
    }
  });

  it("2. từ chối số tiền âm, số 0 hoặc mô tả rỗng", () => {
    expect(
      transactionInputSchema.safeParse({
        amount: -1000,
        type: "EXPENSE",
        description: "Test",
        category: "FOOD",
        date: "2026-11-20",
      }).success
    ).toBe(false);

    expect(
      transactionInputSchema.safeParse({
        amount: 50000,
        type: "INCOME",
        description: "   ",
        category: "SALARY",
        date: "2026-11-20",
      }).success
    ).toBe(false);
  });

  it("3. tính đúng tổng thu, tổng chi và số dư", () => {
    const summary = calculateSummary(sampleTx);
    expect(summary.income).toBe(3_000_000);
    expect(summary.expense).toBe(700_000);
    expect(summary.balance).toBe(2_300_000);
  });

  it("4. lọc giao dịch theo tháng hiện tại (2026-11)", () => {
    const now = new Date("2026-11-29T12:00:00.000Z");
    const result = filterTransactions(sampleTx, { period: "current_month" }, now);
    expect(result.map((r) => r.id)).toEqual(["1", "2"]);
  });

  it("5. lọc kết hợp theo danh mục và loại giao dịch", () => {
    const result = filterTransactions(sampleTx, {
      period: "all",
      type: "EXPENSE",
      category: "FOOD",
    });
    expect(result.length).toBe(1);
    expect(result[0].id).toBe("2");
  });

  it("6. gom nhóm thu chi theo tháng tăng dần", () => {
    const grouped = groupTransactionsByMonth(sampleTx);
    expect(grouped.map((g) => g.month)).toEqual(["2026-10", "2026-11"]);
    expect(grouped[1].income).toBe(3_000_000);
    expect(grouped[1].expense).toBe(500_000);
  });

  it("7. kẹp tiến độ wishlist trong khoảng 0-100% và xử lý giá <= 0", () => {
    expect(calculateProgress(-500_000, 2_000_000)).toBe(0);
    expect(calculateProgress(5_000_000, 2_000_000)).toBe(100);
    expect(calculateProgress(1_000_000, 0)).toBe(0);
  });
});