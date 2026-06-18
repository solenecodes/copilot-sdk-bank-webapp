import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getProductPricing, products, type ProductCategory } from "@/lib/products";
import { prisma } from "@/lib/prisma";
import { cartItemSchema } from "@/lib/schemas";

const supportedCategories: ProductCategory[] = ["core", "zero", "recovery", "limited"];

function toCartItem(item: {
  id: string;
  quantity: number;
  product: { id: string; name: string; priceCents: number; category: string };
}) {
  if (supportedCategories.includes(item.product.category as ProductCategory)) {
    const category = item.product.category as ProductCategory;
    const pricing = getProductPricing({
      category,
      priceCents: item.product.priceCents
    });

    return {
      id: item.id,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        name: item.product.name,
        priceCents: pricing.salePriceCents,
        originalPriceCents: pricing.isDiscounted ? pricing.originalPriceCents : undefined
      }
    };
  }

  return {
    id: item.id,
    quantity: item.quantity,
    product: {
      id: item.product.id,
      name: item.product.name,
      priceCents: item.product.priceCents
    }
  };
}

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  return user;
}

export async function GET() {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({ items: items.map(toCartItem) });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = cartItemSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart payload." }, { status: 400 });
  }

  const { productId, quantity } = parsed.data;
  const product = products.find((item) => item.id === productId);
  if (!product) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 404 });
  }

  await prisma.cartItem.upsert({
    where: {
      userId_productId: {
        userId: user.id,
        productId
      }
    },
    create: { userId: user.id, productId, quantity },
    update: {
      quantity: {
        increment: quantity
      }
    }
  });

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({ items: items.map(toCartItem) });
}

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = cartItemSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart payload." }, { status: 400 });
  }

  const { productId, quantity } = parsed.data;
  await prisma.cartItem.updateMany({
    where: { userId: user.id, productId },
    data: { quantity }
  });

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({ items: items.map(toCartItem) });
}

export async function DELETE(request: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = cartItemSchema.pick({ productId: true }).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart payload." }, { status: 400 });
  }

  await prisma.cartItem.deleteMany({
    where: { userId: user.id, productId: parsed.data.productId }
  });

  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({ items: items.map(toCartItem) });
}
