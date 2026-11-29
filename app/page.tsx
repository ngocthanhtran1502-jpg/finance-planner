import { prisma } from "@/lib/prisma";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  TYPE_LABELS,
  calculateProgress,
  formatDateVN,
  formatVND,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [transactions, wishlistItems] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    prisma.wishlistItem.findMany({
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const totalIncome = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Finance Planner</h1>
          <p className="text-sm text-zinc-500">
            Theo dõi thu chi &amp; tiến độ tiết kiệm (Mốc fp1 — Chỉ đọc)
          </p>
        </div>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          {transactions.length} giao dịch
        </span>
      </header>

      {/* 3 thẻ tổng quan */}
      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-500">Số dư hiện tại</p>
          <p className="mt-2 text-2xl font-bold text-blue-600 dark:text-blue-400">
            {formatVND(balance)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-500">Tổng thu nhập</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            +{formatVND(totalIncome)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-500">Tổng chi tiêu</p>
          <p className="mt-2 text-2xl font-bold text-rose-600 dark:text-rose-400">
            -{formatVND(totalExpense)}
          </p>
        </div>
      </section>

      {/* Wishlist */}
      <section className="mb-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 text-lg font-semibold">Mục tiêu tiết kiệm (Wishlist)</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {wishlistItems.map((item) => {
            const pct = calculateProgress(balance, item.cost);
            return (
              <div
                key={item.id}
                className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium">{item.name}</h3>
                  <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {PRIORITY_LABELS[item.priority]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-zinc-500">{formatVND(item.cost)}</p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-right text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  {pct}%
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bảng giao dịch */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="mb-4 text-lg font-semibold">Danh sách giao dịch</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <th className="py-2 pr-4 font-medium">Ngày</th>
                <th className="py-2 pr-4 font-medium">Mô tả</th>
                <th className="py-2 pr-4 font-medium">Danh mục</th>
                <th className="py-2 pr-4 font-medium">Loại</th>
                <th className="py-2 text-right font-medium">Số tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td className="whitespace-nowrap py-2.5 pr-4 text-zinc-500">
                    {formatDateVN(t.date)}
                  </td>
                  <td className="py-2.5 pr-4 font-medium">{t.description}</td>
                  <td className="whitespace-nowrap py-2.5 pr-4">
                    <span className="rounded bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
                      {CATEGORY_LABELS[t.category]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4 text-xs">
                    {TYPE_LABELS[t.type]}
                  </td>
                  <td
                    className={`whitespace-nowrap py-2.5 text-right font-semibold ${
                      t.type === "INCOME"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {t.type === "INCOME" ? "+" : "-"}
                    {formatVND(t.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}