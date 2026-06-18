import "dotenv/config";
import prismaClientPkg from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const { PrismaClient } = prismaClientPkg;
const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

function sqlitePathFromUrl(url) {
  if (!url.startsWith("file:")) {
    throw new Error("Quorix local setup expects a SQLite DATABASE_URL starting with file:");
  }

  const rawPath = url.replace(/^file:/, "");
  return path.resolve(process.cwd(), rawPath);
}

function ensureSchema() {
  const dbPath = sqlitePathFromUrl(databaseUrl);
  mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "email" TEXT NOT NULL UNIQUE,
      "name" TEXT,
      "role" TEXT NOT NULL DEFAULT 'client',
      "passwordHash" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS "Session" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "tokenHash" TEXT NOT NULL UNIQUE,
      "userId" TEXT NOT NULL,
      "expiresAt" DATETIME NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS "Product" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "priceCents" INTEGER NOT NULL,
      "accent" TEXT NOT NULL,
      "description" TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS "CartItem" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "productId" TEXT NOT NULL,
      "quantity" INTEGER NOT NULL DEFAULT 1,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "CartItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE,
      CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE CASCADE
    );

    CREATE UNIQUE INDEX IF NOT EXISTS "CartItem_userId_productId_key" ON "CartItem" ("userId", "productId");

    CREATE TABLE IF NOT EXISTS "CopilotAction" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT,
      "intent" TEXT NOT NULL,
      "output" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  db.close();
}

ensureSchema();

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: databaseUrl
  })
});

const products = [
  ["standard-plan", "Seed", "core", 0, "blue", "Start with essential daily banking and instant transfers in one app."],
  ["plus-plan", "Flow", "core", 399, "red", "Upgrade daily banking with stronger controls and expanded card features."],
  ["premium-plan", "Horizon", "zero", 1099, "green", "Travel with better limits, stronger insurance cover, and global comfort."],
  ["metal-plan", "Fortis", "recovery", 1899, "amber", "High-protection plan with elevated limits and priority support."],
  ["ultra-plan", "Vertex", "limited", 4500, "violet", "Top-tier experience with concierge features and the highest limits."]
];

const productIds = products.map(([id]) => id);
await prisma.product.deleteMany({ where: { id: { notIn: productIds } } });

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

for (const [id, name, category, priceCents, accent, description] of products) {
  await prisma.product.upsert({
    where: { id },
    create: { id, name, category, priceCents, accent, description },
    update: { name, category, priceCents, accent, description }
  });
}

await prisma.user.deleteMany({ where: { email: "demo@quorix.test" } });

const users = [
  ["pm@quorix.test", "Product Lead", "product_manager"],
  ["client@quorix.test", "Retail Client", "client"]
];

for (const [email, name, role] of users) {
  await prisma.user.upsert({
    where: { email },
    create: {
      email,
      name,
      role,
      passwordHash: hashPassword("password123")
    },
    update: {
      name,
      role,
      passwordHash: hashPassword("password123")
    }
  });
}

await prisma.$disconnect();
