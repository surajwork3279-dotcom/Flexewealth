import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { Pool } from "pg";

interface InquiryRecord {
  id: string;
  type: "partner" | "careers" | "general";
  context: string;
  name: string;
  email: string;
  phone: string;
  notes: string;
  createdAt: string;
}

const LOCAL_INQUIRIES_FILE = path.join(process.cwd(), "data", "inquiries.json");

const globalForInquiryPg = globalThis as unknown as {
  __flexewealthInquiryPool?: Pool;
  __flexewealthInquiryTableReady?: Promise<void>;
};

function getPostgresUrl(): string | null {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    null
  );
}

function getPool(): Pool {
  if (!globalForInquiryPg.__flexewealthInquiryPool) {
    const connectionString = getPostgresUrl();
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured.");
    }
    globalForInquiryPg.__flexewealthInquiryPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return globalForInquiryPg.__flexewealthInquiryPool;
}

async function ensureInquiriesTable(): Promise<void> {
  if (!globalForInquiryPg.__flexewealthInquiryTableReady) {
    globalForInquiryPg.__flexewealthInquiryTableReady = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS flexwealth_inquiries (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          context TEXT NOT NULL DEFAULT '',
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        )
      `);
    })().catch((err) => {
      globalForInquiryPg.__flexewealthInquiryTableReady = undefined;
      throw err;
    });
  }
  await globalForInquiryPg.__flexewealthInquiryTableReady;
}

async function saveInquiry(record: InquiryRecord): Promise<void> {
  if (getPostgresUrl()) {
    await ensureInquiriesTable();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_inquiries (
        id, type, context, name, email, phone, notes, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
      [
        record.id,
        record.type,
        record.context,
        record.name,
        record.email,
        record.phone,
        record.notes,
        record.createdAt,
      ]
    );
    return;
  }

  // Local dev fallback
  let existing: InquiryRecord[] = [];
  try {
    const raw = await fs.readFile(LOCAL_INQUIRIES_FILE, "utf8");
    const parsed = JSON.parse(raw) as InquiryRecord[];
    if (Array.isArray(parsed)) existing = parsed;
  } catch {
    existing = [];
  }
  await fs.mkdir(path.dirname(LOCAL_INQUIRIES_FILE), { recursive: true });
  await fs.writeFile(
    LOCAL_INQUIRIES_FILE,
    JSON.stringify([record, ...existing], null, 2),
    "utf8"
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<InquiryRecord>;
    const type: InquiryRecord["type"] =
      body.type === "careers"
        ? "careers"
        : body.type === "partner"
          ? "partner"
          : "general";
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const notes = String(body.notes ?? "").trim();
    const context = String(body.context ?? "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!phone || phone.replace(/\D/g, "").length < 7) {
      return NextResponse.json(
        { error: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    const record: InquiryRecord = {
      id: crypto.randomUUID(),
      type,
      context,
      name,
      email,
      phone,
      notes,
      createdAt: new Date().toISOString(),
    };

    await saveInquiry(record);

    return NextResponse.json({ ok: true, id: record.id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to submit your inquiry right now. Please try again.",
      },
      { status: 500 }
    );
  }
}
