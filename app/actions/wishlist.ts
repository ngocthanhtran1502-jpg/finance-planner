"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { wishlistInputSchema } from "@/lib/validators";
import type { ActionResult } from "@/app/actions/transactions";

async function requireUserId(): Promise<string | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user?.id ?? null;
}

export async function createWishlistAction(rawData: unknown): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) {
    return { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  const parsed = wishlistInputSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      message: "Dữ liệu mục tiêu chưa hợp lệ.",
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  await prisma.wishlistItem.create({
    data: {
      userId,
      name: parsed.data.name,
      cost: parsed.data.cost,
      priority: parsed.data.priority,
    },
  });

  revalidatePath("/");
  return { ok: true, message: "Đã thêm mục tiêu mới vào Wishlist." };
}

export async function updateWishlistAction(
  id: string,
  rawData: unknown
): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) {
    return { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  if (!id || typeof id !== "string") {
    return { ok: false, message: "Thiếu mã mục tiêu cần cập nhật." };
  }

  const parsed = wishlistInputSchema.safeParse(rawData);
  if (!parsed.success) {
    const flat = parsed.error.flatten();
    return {
      ok: false,
      message: "Dữ liệu mục tiêu chưa hợp lệ.",
      fieldErrors: flat.fieldErrors as Record<string, string[]>,
    };
  }

  const updated = await prisma.wishlistItem.updateMany({
    where: { id, userId },
    data: {
      name: parsed.data.name,
      cost: parsed.data.cost,
      priority: parsed.data.priority,
    },
  });

  if (updated.count === 0) {
    return { ok: false, message: "Không tìm thấy mục tiêu để cập nhật." };
  }

  revalidatePath("/");
  return { ok: true, message: "Đã cập nhật mục tiêu Wishlist." };
}

export async function deleteWishlistAction(id: string): Promise<ActionResult> {
  const userId = await requireUserId();
  if (!userId) {
    return { ok: false, message: "Bạn cần đăng nhập để thực hiện thao tác này." };
  }

  if (!id || typeof id !== "string") {
    return { ok: false, message: "Thiếu mã mục tiêu cần xoá." };
  }

  const deleted = await prisma.wishlistItem.deleteMany({
    where: { id, userId },
  });

  if (deleted.count === 0) {
    return { ok: false, message: "Không tìm thấy mục tiêu để xoá." };
  }

  revalidatePath("/");
  return { ok: true, message: "Đã xoá mục tiêu khỏi Wishlist." };
}
