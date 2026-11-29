import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import FinanceDashboard from "@/components/FinanceDashboard";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{
    period?: string;
    type?: string;
    category?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  await searchParams;

  const [transactions, wishlistItems] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    prisma.wishlistItem.findMany({
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const serializedTx = transactions.map((t) => ({
    id: t.id,
    amount: t.amount,
    type: t.type,
    description: t.description,
    category: t.category,
    date: t.date.toISOString(),
  }));

  const serializedWishlist = wishlistItems.map((w) => ({
    id: w.id,
    name: w.name,
    cost: w.cost,
    priority: w.priority,
  }));

  return (
    <Suspense fallback={<div className="p-6 text-sm">Đang tải...</div>}>
      <FinanceDashboard
        initialTransactions={serializedTx}
        initialWishlist={serializedWishlist}
      />
    </Suspense>
  );
}