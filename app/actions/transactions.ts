"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { transactionInputSchema } from "@/lib/validators";

const DEMO_USER_ID = "demo-user-finance-planner";

export type ActionResult = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function createTransactionAction(rawData: unknown): Promise<ActionResult> {
  const parsed = transactionInputSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      message: "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.",
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  await prisma.transaction.create({
    data: {
      userId: DEMO_USER_ID,
      amount: parsed.data.amount,
      type: parsed.data.type,
      description: parsed.data.description,
      category: parsed.data.category,
      date: new Date(parsed.data.date),
    },
  });

  revalidatePath("/");
  return { ok: true, message: "Đã thêm giao dịch mới." };
}

export async function updateTransactionAction(
  id: string,
  rawData: unknown
): Promise<ActionResult> {
  if (!id || typeof id !== "string") {
    return { ok: false, message: "Thiếu mã giao dịch cần cập nhật." };
  }

  const parsed = transactionInputSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      message: "Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.",
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  const updated = await prisma.transaction.updateMany({
    where: { id, userId: DEMO_USER_ID },
    data: {
      amount: parsed.data.amount,
      type: parsed.data.type,
      description: parsed.data.description,
      category: parsed.data.category,
      date: new Date(parsed.data.date),
    },
  });

  if (updated.count === 0) {
    return { ok: false, message: "Không tìm thấy giao dịch để cập nhật." };
  }

  revalidatePath("/");
  return { ok: true, message: "Đã cập nhật giao dịch." };
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  if (!id || typeof id !== "string") {
    return { ok: false, message: "Thiếu mã giao dịch cần xoá." };
  }

  const deleted = await prisma.transaction.deleteMany({
    where: { id, userId: DEMO_USER_ID },
  });

  if (deleted.count === 0) {
    return { ok: false, message: "Không tìm thấy giao dịch để xoá." };
  }

  revalidatePath("/");
  return { ok: true, message: "Đã xoá giao dịch." };
}