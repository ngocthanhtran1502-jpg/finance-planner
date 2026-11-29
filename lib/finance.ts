import type { PeriodFilter } from "@/lib/validators";

export interface FilterableTransaction {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  description: string;
  category: string;
  date: Date | string;
}

export function getMonthRange(
  period: PeriodFilter,
  now: Date = new Date()
): {
  start: Date | null;
  end: Date | null;
} {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();

  if (period === "current_month") {
    return {
      start: new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)),
      end: new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999)),
    };
  }

  if (period === "last_month") {
    return {
      start: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)),
      end: new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)),
    };
  }

  return { start: null, end: null };
}

export function filterTransactions<T extends FilterableTransaction>(
  items: T[],
  filters: {
    period?: string;
    type?: string;
    category?: string;
  },
  now: Date = new Date()
): T[] {
  const period: PeriodFilter =
    filters.period === "current_month" ||
    filters.period === "last_month" ||
    filters.period === "all"
      ? filters.period
      : "current_month";

  const { start, end } = getMonthRange(period, now);

  return items.filter((item) => {
    if (start && end) {
      const d = new Date(item.date);
      if (d < start || d > end) return false;
    }
    if (filters.type && filters.type !== "ALL" && item.type !== filters.type) {
      return false;
    }
    if (
      filters.category &&
      filters.category !== "ALL" &&
      item.category !== filters.category
    ) {
      return false;
    }
    return true;
  });
}

export function calculateSummary(
  items: Pick<FilterableTransaction, "amount" | "type">[]
) {
  let income = 0;
  let expense = 0;
  for (const item of items) {
    if (item.type === "INCOME") income += item.amount;
    else if (item.type === "EXPENSE") expense += item.amount;
  }
  return {
    income,
    expense,
    balance: income - expense,
  };
}

export function groupTransactionsByMonth(items: FilterableTransaction[]) {
  const map = new Map<string, { month: string; income: number; expense: number }>();

  for (const item of items) {
    const d = new Date(item.date);
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const current = map.get(key) ?? { month: key, income: 0, expense: 0 };
    if (item.type === "INCOME") current.income += item.amount;
    else current.expense += item.amount;
    map.set(key, current);
  }

  return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
}