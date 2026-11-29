"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Download,
  Pencil,
  PieChart as PieChartIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Category, Priority, TransactionType } from "@/generated/prisma/client";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  calculateProgress,
  formatDateVN,
  formatVND,
} from "@/lib/format";
import {
  calculateSummary,
  filterTransactions,
  groupTransactionsByMonth,
} from "@/lib/finance";
import type { PeriodFilter } from "@/lib/validators";
import { CATEGORIES, TRANSACTION_TYPES } from "@/lib/validators";
import {
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/app/actions/transactions";

export interface SerializedTransaction {
  id: string;
  amount: number;
  type: TransactionType;
  description: string;
  category: Category;
  date: string;
}

export interface SerializedWishlistItem {
  id: string;
  name: string;
  cost: number;
  priority: Priority;
}

interface FinanceDashboardProps {
  initialTransactions: SerializedTransaction[];
  initialWishlist: SerializedWishlistItem[];
}

const PIE_COLORS = [
  "#0D9488",
  "#2563EB",
  "#E11D48",
  "#D97706",
  "#7C3AED",
  "#0891B2",
  "#64748B",
];

function escapeCsvCell(value: string | number) {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function getPriorityBadgeClass(priority: Priority) {
  if (priority === "HIGH") {
    return "border-rose-500/35 bg-rose-500/10 text-[#E11D48] font-medium dark:text-[#FB7185]";
  }
  if (priority === "MEDIUM") {
    return "border-teal-500/35 bg-teal-500/10 text-[#0D9488] font-medium dark:text-[#2DD4BF]";
  }
  return "border-[var(--border-subtle)] bg-slate-100 text-[var(--text-secondary)] dark:bg-slate-800/80";
}

export default function FinanceDashboard({
  initialTransactions,
  initialWishlist,
}: FinanceDashboardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const periodParam = searchParams.get("period") ?? "current_month";
  const typeParam = searchParams.get("type") ?? "ALL";
  const categoryParam = searchParams.get("category") ?? "ALL";

  const [isDark, setIsDark] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [importingCsv, setImportingCsv] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [amount, setAmount] = useState("");
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("FOOD");
  const [date, setDate] = useState("2026-11-29");

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  }

  function updateUrlFilter(next: { period?: string; type?: string; category?: string }) {
    const params = new URLSearchParams(searchParams.toString());
    const p = next.period ?? periodParam;
    const t = next.type ?? typeParam;
    const c = next.category ?? categoryParam;

    if (p) params.set("period", p);
    else params.delete("period");

    if (t && t !== "ALL") params.set("type", t);
    else params.delete("type");

    if (c && c !== "ALL") params.set("category", c);
    else params.delete("category");

    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  const allTimeSummary = useMemo(
    () => calculateSummary(initialTransactions),
    [initialTransactions]
  );

  const filteredTransactions = useMemo(
    () =>
      filterTransactions(initialTransactions, {
        period: periodParam,
        type: typeParam,
        category: categoryParam,
      }),
    [initialTransactions, periodParam, typeParam, categoryParam]
  );

  const filteredSummary = useMemo(
    () => calculateSummary(filteredTransactions),
    [filteredTransactions]
  );

  const monthlyComparison = useMemo(
    () => groupTransactionsByMonth(initialTransactions),
    [initialTransactions]
  );

  const expenseByCategory = useMemo(() => {
    const expenseItems = filteredTransactions.filter((tx) => tx.type === "EXPENSE");
    const totalExpense = expenseItems.reduce((sum, tx) => sum + tx.amount, 0);
    const map = new Map<Category, number>();

    for (const tx of expenseItems) {
      map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
    }

    return Array.from(map.entries())
      .map(([cat, val], idx) => ({
        category: cat,
        label: CATEGORY_LABELS[cat],
        amount: val,
        share: totalExpense > 0 ? Math.round((val / totalExpense) * 100) : 0,
        color: PIE_COLORS[idx % PIE_COLORS.length],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions]);

  const totalExpenseForPie = useMemo(
    () => expenseByCategory.reduce((acc, item) => acc + item.amount, 0),
    [expenseByCategory]
  );

  const maxCategoryAmount = useMemo(
    () => expenseByCategory.reduce((max, item) => Math.max(max, item.amount), 0),
    [expenseByCategory]
  );

  const expenseRatio =
    filteredSummary.income > 0
      ? Math.round((filteredSummary.expense / filteredSummary.income) * 100)
      : 0;

  function openCreateForm() {
    setEditingId(null);
    setFieldErrors({});
    setBannerMsg(null);
    setAmount("");
    setType("EXPENSE");
    setDescription("");
    setCategory("FOOD");
    setDate("2026-11-29");
    setFormOpen(true);
  }

  function openEditForm(tx: SerializedTransaction) {
    setEditingId(tx.id);
    setFieldErrors({});
    setBannerMsg(null);
    setAmount(String(tx.amount));
    setType(tx.type);
    setDescription(tx.description);
    setCategory(tx.category);
    setDate(tx.date.slice(0, 10));
    setFormOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setBannerMsg(null);

    const payload = {
      amount,
      type,
      description,
      category,
      date,
    };

    const res = editingId
      ? await updateTransactionAction(editingId, payload)
      : await createTransactionAction(payload);

    setSubmitting(false);

    if (!res.ok) {
      setFieldErrors(res.fieldErrors ?? {});
      setBannerMsg({ type: "err", text: res.message ?? "Thao tác thất bại." });
      return;
    }

    setBannerMsg({ type: "ok", text: res.message ?? "Thành công." });
    setFormOpen(false);
    setEditingId(null);
    router.refresh();
  }

  async function handleDelete(id: string) {
    setBannerMsg(null);
    const res = await deleteTransactionAction(id);
    if (!res.ok) {
      setBannerMsg({ type: "err", text: res.message ?? "Xoá thất bại." });
      return;
    }
    setBannerMsg({ type: "ok", text: res.message ?? "Đã xoá giao dịch." });
    router.refresh();
  }

  function handleExportCsv() {
    const header = ["date", "type", "category", "description", "amount"];
    const rows = filteredTransactions.map((tx) =>
      [
        escapeCsvCell(tx.date.slice(0, 10)),
        escapeCsvCell(tx.type),
        escapeCsvCell(tx.category),
        escapeCsvCell(tx.description),
        escapeCsvCell(tx.amount),
      ].join(",")
    );
    const csvContent = "\uFEFF" + [header.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transactions-${periodParam}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setBannerMsg({
      type: "ok",
      text: `Đã xuất ${filteredTransactions.length} giao dịch ra tệp CSV.`,
    });
  }

  async function handleImportCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImportingCsv(true);
    setBannerMsg(null);

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setBannerMsg({ type: "err", text: "Tệp CSV trống hoặc thiếu dòng dữ liệu." });
        setImportingCsv(false);
        return;
      }

      const headerCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
      const hasHeader =
        headerCols.includes("amount") || headerCols.includes("type") || headerCols.includes("date");
      const dataLines = hasHeader ? lines.slice(1) : lines;

      let createdCount = 0;
      let failedCount = 0;

      for (const line of dataLines) {
        const cols = parseCsvLine(line);
        const rawDate = cols[0] ?? "2026-11-29";
        const rawType = (cols[1] ?? "EXPENSE").toUpperCase();
        const rawCategory = (cols[2] ?? "OTHER").toUpperCase();
        const rawDesc = cols[3] ?? "";
        const rawAmount = cols[4] ?? "";

        const normalizedType: TransactionType =
          rawType === "INCOME" || rawType === "THU" ? "INCOME" : "EXPENSE";
        const normalizedCategory: Category = CATEGORIES.includes(rawCategory as Category)
          ? (rawCategory as Category)
          : "OTHER";

        const res = await createTransactionAction({
          amount: rawAmount,
          type: normalizedType,
          category: normalizedCategory,
          description: rawDesc,
          date: rawDate.slice(0, 10),
        });

        if (res.ok) createdCount++;
        else failedCount++;
      }

      setBannerMsg({
        type: createdCount > 0 ? "ok" : "err",
        text: `Nhập CSV xong: thêm ${createdCount} giao dịch${
          failedCount > 0 ? `, bỏ qua ${failedCount} dòng lỗi` : ""
        }.`,
      });
      if (createdCount > 0) router.refresh();
    } catch {
      setBannerMsg({ type: "err", text: "Không thể đọc tệp CSV." });
    } finally {
      setImportingCsv(false);
    }
  }

  const periodLabel =
    periodParam === "current_month"
      ? "Tháng này"
      : periodParam === "last_month"
      ? "Tháng trước"
      : "Tất cả";

  let cumulativeAngle = 0;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] pb-14 text-[var(--text-primary)]">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF]" />
          <span className="text-base font-semibold tracking-tight">Finance Planner</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Đổi giao diện sáng tối"
            aria-pressed={isDark}
            className={`rounded-lg border px-3 py-1.5 font-medium transition ${
              isDark
                ? "border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]"
                : "border-slate-300 bg-slate-100/80 text-[var(--text-primary)] hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/70"
            }`}
          >
            {isDark ? "Dark (Đang bật)" : "Light"}
          </button>

          <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300 bg-[var(--bg-page)] dark:border-slate-700">
            <span className="px-3 py-1.5 font-medium text-[var(--text-primary)]">
              Sinh viên Demo
            </span>
            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700" />
            <span className="px-2.5 py-1.5 text-[var(--text-secondary)]">Đăng xuất</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 pb-10 sm:px-6">
        {bannerMsg && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-2.5 text-sm ${
              bannerMsg.type === "ok"
                ? "border-teal-500/40 bg-teal-500/10 text-[#0D9488] dark:text-[#2DD4BF]"
                : "border-rose-500/40 bg-rose-500/10 text-[#E11D48] dark:text-[#FB7185]"
            }`}
          >
            {bannerMsg.text}
          </div>
        )}

        {/* 3 thẻ KPI */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border-2 border-[#0D9488]/60 bg-[var(--bg-card)] p-4 dark:border-[#2DD4BF]/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Số dư hiện tại
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-[var(--text-secondary)] dark:bg-slate-800">
                Toàn thời gian
              </span>
            </div>
            <p className="num-tabular mt-2 text-2xl font-bold">
              {formatVND(allTimeSummary.balance)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-300/90 bg-[var(--bg-card)] p-4 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                Tổng thu
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-[var(--text-secondary)] dark:bg-slate-800">
                {periodLabel}
              </span>
            </div>
            <p className="num-tabular mt-2 text-2xl font-bold text-[#0D9488] dark:text-[#2DD4BF]">
              +{formatVND(filteredSummary.income)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-300/90 bg-[var(--bg-card)] p-4 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#E11D48] dark:text-[#FB7185]">
                Tổng chi
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Chi / Thu: {expenseRatio}%
              </span>
            </div>
            <p className="num-tabular mt-2 text-2xl font-bold text-[#E11D48] dark:text-[#FB7185]">
              -{formatVND(filteredSummary.expense)}
            </p>
          </div>
        </section>

        {/* Bento 7:5 */}
        <section className="grid gap-5 lg:grid-cols-12">
          {/* Cột trái (7/12): Charts (Pie + Bar + Bảng số liệu) nằm trên Giao dịch */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-xl border border-slate-300/90 bg-[var(--bg-card)] p-4 dark:border-slate-700">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PieChartIcon className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <h2 className="text-sm font-semibold">Biểu đồ chi tiêu theo danh mục</h2>
                </div>
                <span className="text-[11px] text-[var(--text-secondary)]">{periodLabel}</span>
              </div>

              {expenseByCategory.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  Chưa có dữ liệu chi tiêu để vẽ biểu đồ trong bộ lọc này.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="grid items-center gap-4 sm:grid-cols-12">
                    <div className="flex justify-center sm:col-span-5">
                      <svg
                        viewBox="0 0 120 120"
                        className="h-32 w-32"
                        role="img"
                        aria-label="Biểu đồ tròn tỷ trọng chi tiêu theo danh mục"
                      >
                        {expenseByCategory.map((slice) => {
                          const angle =
                            totalExpenseForPie > 0
                              ? (slice.amount / totalExpenseForPie) * 360
                              : 0;
                          const startAngle = cumulativeAngle;
                          const endAngle = cumulativeAngle + angle;
                          cumulativeAngle = endAngle;

                          const r = 46;
                          const cx = 60;
                          const cy = 60;
                          const startRad = ((startAngle - 90) * Math.PI) / 180;
                          const endRad = ((endAngle - 90) * Math.PI) / 180;

                          const x1 = cx + r * Math.cos(startRad);
                          const y1 = cy + r * Math.sin(startRad);
                          const x2 = cx + r * Math.cos(endRad);
                          const y2 = cy + r * Math.sin(endRad);
                          const largeArc = angle > 180 ? 1 : 0;

                          const pathData =
                            angle >= 359.9
                              ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
                              : `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

                          return (
                            <path
                              key={slice.category}
                              d={pathData}
                              fill={slice.color}
                              stroke="var(--bg-card)"
                              strokeWidth="1.5"
                            />
                          );
                        })}
                        <circle cx="60" cy="60" r="23" fill="var(--bg-card)" />
                        <text
                          x="60"
                          y="63"
                          textAnchor="middle"
                          className="fill-[var(--text-primary)] text-[10px] font-semibold"
                        >
                          {expenseByCategory.length} mục
                        </text>
                      </svg>
                    </div>

                    <div className="space-y-2 sm:col-span-7">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        <BarChart3 className="h-3.5 w-3.5" />
                        <span>So sánh mức chi (Bar)</span>
                      </div>
                      {expenseByCategory.map((item) => {
                        const barPct =
                          maxCategoryAmount > 0
                            ? Math.max(8, Math.round((item.amount / maxCategoryAmount) * 100))
                            : 0;
                        return (
                          <div key={item.category} className="space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: item.color }}
                                />
                                {item.label}
                              </span>
                              <span className="num-tabular text-[11px] text-[var(--text-secondary)]">
                                {formatVND(item.amount)} ({item.share}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${barPct}%`,
                                  backgroundColor: item.color,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <table className="w-full border-collapse text-left text-xs">
                    <caption className="sr-only">
                      Bảng số liệu chi tiêu theo danh mục ({periodLabel})
                    </caption>
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                        <th className="py-1 font-medium">Danh mục</th>
                        <th className="py-1 text-right font-medium">Số tiền</th>
                        <th className="py-1 text-right font-medium">Tỷ lệ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {expenseByCategory.map((item) => (
                        <tr key={item.category}>
                          <td className="py-1 font-medium">{item.label}</td>
                          <td className="num-tabular py-1 text-right text-[#E11D48] dark:text-[#FB7185]">
                            {formatVND(item.amount)}
                          </td>
                          <td className="num-tabular py-1 text-right text-[var(--text-secondary)]">
                            {item.share}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Danh sách giao dịch */}
            <div className="rounded-xl border border-slate-300/90 bg-[var(--bg-card)] p-4 dark:border-slate-700">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">
                  Giao dịch ({filteredTransactions.length})
                </h2>

                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleImportCsv}
                    className="hidden"
                    aria-label="Chọn tệp CSV để nhập"
                  />
                  <button
                    type="button"
                    disabled={importingCsv}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-[var(--bg-page)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-slate-400 disabled:opacity-60 dark:border-slate-700"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {importingCsv ? "Đang nhập..." : "Nhập CSV"}
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-[var(--bg-page)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-slate-400 dark:border-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Xuất CSV
                  </button>

                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#2DD4BF] dark:text-slate-950"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm giao dịch
                  </button>
                </div>
              </div>

              <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: "current_month", label: "Tháng này" },
                    { key: "last_month", label: "Tháng trước" },
                    { key: "all", label: "Tất cả" },
                  ] as const
                ).map((btn) => {
                  const active = periodParam === btn.key;
                  return (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => updateUrlFilter({ period: btn.key })}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "border-[#0D9488] bg-[#0D9488] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-slate-950"
                          : "border-slate-300 bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:border-slate-700"
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>

              <div className="mb-3.5 grid gap-2 sm:grid-cols-3">
                <select
                  aria-label="Lọc theo thời gian"
                  value={periodParam as PeriodFilter}
                  onChange={(e) => updateUrlFilter({ period: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-[var(--bg-page)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                >
                  <option value="current_month">Thời gian: Tháng này</option>
                  <option value="last_month">Thời gian: Tháng trước</option>
                  <option value="all">Thời gian: Tất cả</option>
                </select>

                <select
                  aria-label="Lọc theo loại"
                  value={typeParam}
                  onChange={(e) => updateUrlFilter({ type: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-[var(--bg-page)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                >
                  <option value="ALL">Loại: Tất cả</option>
                  <option value="INCOME">Thu nhập</option>
                  <option value="EXPENSE">Chi tiêu</option>
                </select>

                <select
                  aria-label="Lọc theo danh mục"
                  value={categoryParam}
                  onChange={(e) => updateUrlFilter({ category: e.target.value })}
                  className="rounded-lg border border-slate-300 bg-[var(--bg-page)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                >
                  <option value="ALL">Danh mục: Tất cả</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              {formOpen && (
                <form
                  onSubmit={handleSubmit}
                  className="mb-4 space-y-3 rounded-lg border border-slate-300 bg-[var(--bg-page)] p-3.5 dark:border-slate-700"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">
                      {editingId ? "Cập nhật giao dịch" : "Thêm giao dịch mới"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      aria-label="Đóng form"
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                        Loại
                      </label>
                      <select
                        value={type}
                        onChange={(e) => setType(e.target.value as TransactionType)}
                        className="w-full rounded-lg border border-slate-300 bg-[var(--bg-card)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                      >
                        {TRANSACTION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t === "INCOME" ? "Thu nhập" : "Chi tiêu"}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.type?.[0] && (
                        <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                          {fieldErrors.type[0]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                        Danh mục
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as Category)}
                        className="w-full rounded-lg border border-slate-300 bg-[var(--bg-card)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {CATEGORY_LABELS[c]}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.category?.[0] && (
                        <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                          {fieldErrors.category[0]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                        Số tiền (VND)
                      </label>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Ví dụ: 50000"
                        className="num-tabular w-full rounded-lg border border-slate-300 bg-[var(--bg-card)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                      />
                      {fieldErrors.amount?.[0] && (
                        <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                          {fieldErrors.amount[0]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                        Ngày
                      </label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-[var(--bg-card)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                      />
                      {fieldErrors.date?.[0] && (
                        <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                          {fieldErrors.date[0]}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                      Mô tả (1–120 ký tự)
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Ví dụ: Ăn sáng trước giờ học"
                      className="w-full rounded-lg border border-slate-300 bg-[var(--bg-card)] px-2.5 py-1.5 text-xs dark:border-slate-700"
                    />
                    {fieldErrors.description?.[0] && (
                      <p className="mt-1 text-xs text-[#E11D48] dark:text-[#FB7185]">
                        {fieldErrors.description[0]}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setFormOpen(false)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700"
                    >
                      Huỷ
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-60 dark:bg-[#2DD4BF] dark:text-slate-950"
                    >
                      {submitting ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo giao dịch"}
                    </button>
                  </div>
                </form>
              )}

              <div className="max-h-[360px] overflow-y-auto divide-y divide-[var(--border-subtle)] pr-1 pb-12">
                {filteredTransactions.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                    Không có giao dịch nào khớp bộ lọc hiện tại.
                  </p>
                ) : (
                  filteredTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{tx.description}</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {CATEGORY_LABELS[tx.category]} · {formatDateVN(tx.date)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`num-tabular whitespace-nowrap font-semibold ${
                            tx.type === "INCOME"
                              ? "text-[#0D9488] dark:text-[#2DD4BF]"
                              : "text-[#E11D48] dark:text-[#FB7185]"
                          }`}
                        >
                          {tx.type === "INCOME" ? "+" : "-"}
                          {formatVND(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => openEditForm(tx)}
                          aria-label={`Sửa ${tx.description}`}
                          className="rounded p-1 text-[var(--text-secondary)] hover:bg-slate-100 hover:text-[var(--text-primary)] dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tx.id)}
                          aria-label={`Xoá ${tx.description}`}
                          className="rounded p-1 text-[var(--text-secondary)] hover:bg-rose-500/10 hover:text-[#E11D48] dark:hover:text-[#FB7185]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Cột phải (5/12): Wishlist + Tổng hợp theo tháng */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-300/90 bg-[var(--bg-card)] p-4 dark:border-slate-700">
              <h2 className="mb-3 text-base font-semibold">Wishlist</h2>
              <div className="space-y-3">
                {initialWishlist.map((item) => {
                  const pct = calculateProgress(allTimeSummary.balance, item.cost);
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[var(--border-subtle)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{item.name}</span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] ${getPriorityBadgeClass(
                            item.priority
                          )}`}
                        >
                          {PRIORITY_LABELS[item.priority]}
                        </span>
                      </div>
                      <p className="num-tabular mt-1 text-xs text-[var(--text-secondary)]">
                        Mục tiêu: {formatVND(item.cost)}
                      </p>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-[#0D9488] transition-all dark:bg-[#2DD4BF]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="num-tabular mt-1 text-right text-xs font-semibold">
                        {pct}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-300/90 bg-[var(--bg-card)] p-4 dark:border-slate-700">
              <h2 className="mb-2.5 text-sm font-semibold">Tổng hợp theo tháng</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {monthlyComparison.map((m) => (
                  <div
                    key={m.month}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-page)] p-2.5 text-xs"
                  >
                    <p className="font-semibold">{m.month}</p>
                    <p className="num-tabular mt-1 text-[#0D9488] dark:text-[#2DD4BF]">
                      Thu: +{formatVND(m.income)}
                    </p>
                    <p className="num-tabular text-[#E11D48] dark:text-[#FB7185]">
                      Chi: -{formatVND(m.expense)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}