import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { hashPassword } from "@/lib/password";

const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/dev.db";

function sqlitePathFromUrl(url: string) {
  if (!url.startsWith("file:")) {
    throw new Error("Pulse local setup expects a SQLite DATABASE_URL starting with file:");
  }

  const rawPath = url.replace(/^file:/, "");
  return path.resolve(process.cwd(), rawPath);
}

function ensureLocalSchema() {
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

  const products = [
    ["pulse-origin", "Pulse Origin", "core", 475, "blue", "Clean daily energy with a cold electric finish."],
    ["white-volt-zero", "White Volt Zero", "zero", 450, "red", "Bright zero-sugar energy with a sharper edge."],
    ["citrus-drive", "Citrus Drive", "core", 475, "green", "Fresh citrus lift for training and long city days."],
    ["night-session", "Night Session", "limited", 525, "amber", "Limited evening drop with warm spice and focus."],
    ["recovery-mineral", "Recovery Mineral", "recovery", 495, "mint", "Mineral-led reset for the space after effort."],
    ["cherry-circuit", "Cherry Circuit", "core", 475, "red", "Deep cherry energy with a crisp dry finish."],
    ["glacier-zero", "Glacier Zero", "zero", 450, "blue", "Cool zero-sugar refresh with a clean mineral snap."],
    ["metro-grape", "Metro Grape", "limited", 525, "violet", "Limited grape drop with a polished night profile."],
    ["matcha-drop", "Matcha Drop", "limited", 525, "green", "Limited matcha drop with a clean green lift."]
  ];

  for (const [id, name, category, priceCents, accent, description] of products) {
    db.prepare(
      `
        INSERT INTO "Product" ("id", "name", "category", "priceCents", "accent", "description")
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT("id") DO UPDATE SET
          "name" = excluded."name",
          "category" = excluded."category",
          "priceCents" = excluded."priceCents",
          "accent" = excluded."accent",
          "description" = excluded."description"
      `
    ).run(id, name, category, priceCents, accent, description);
  }

  const users = [
    ["pm@pulse.test", "Product Manager", "product_manager"],
    ["client@pulse.test", "Client", "client"]
  ];

  for (const [email, name, role] of users) {
    db.prepare(
      `
        INSERT INTO "User" ("id", "email", "name", "role", "passwordHash")
        VALUES (lower(hex(randomblob(16))), ?, ?, ?, ?)
        ON CONFLICT("email") DO UPDATE SET
          "name" = excluded."name",
          "role" = excluded."role",
          "passwordHash" = excluded."passwordHash"
      `
    ).run(email, name, role, hashPassword("password123"));
  }

  db.close();
}

ensureLocalSchema();

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const adapter = new PrismaBetterSqlite3({
  url: databaseUrl
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
