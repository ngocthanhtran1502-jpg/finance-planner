import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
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

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  const [transactions, wishlistItems] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
    prisma.wishlistItem.findMany({
      where: { userId },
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
        userName={session.user.name}
        initialTransactions={serializedTx}
        initialWishlist={serializedWishlist}
      />
    </Suspense>
  );
}