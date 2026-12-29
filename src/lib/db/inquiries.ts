import crypto from "crypto";
import type { InquiryRecord } from "@/lib/cms/types";
import { withLocalCmsMutation } from "./local-store";
import { getPool, getStorageMode } from "./pool";
import { ensureCmsSchema, loadLocalCmsData } from "./schema";

export async function createInquiry(
  input: Omit<InquiryRecord, "id" | "status" | "createdAt">
): Promise<InquiryRecord> {
  const record: InquiryRecord = {
    id: crypto.randomUUID(),
    ...input,
    status: "new",
    createdAt: new Date().toISOString(),
  };

  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query(
      `
      INSERT INTO flexwealth_inquiries (
        id, type, context, name, email, phone, notes, status, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        record.id,
        record.type,
        record.context,
        record.name,
        record.email,
        record.phone,
        record.notes,
        record.status,
        record.createdAt,
      ]
    );
    return record;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.inquiries = [record, ...draft.inquiries];
  });
  return record;
}

export async function listInquiries(): Promise<InquiryRecord[]> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "SELECT * FROM flexwealth_inquiries ORDER BY created_at DESC"
    );
    return rows.map((row) => ({
      id: String(row.id),
      type:
        row.type === "careers"
          ? "careers"
          : row.type === "partner"
            ? "partner"
            : "general",
      context: String(row.context ?? ""),
      name: String(row.name ?? ""),
      email: String(row.email ?? ""),
      phone: String(row.phone ?? ""),
      notes: String(row.notes ?? ""),
      status:
        row.status === "reviewed" || row.status === "archived"
          ? row.status
          : "new",
      createdAt: String(row.created_at ?? ""),
    }));
  }

  const data = await loadLocalCmsData();
  return [...data.inquiries].sort((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || "")
  );
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryRecord["status"]
): Promise<InquiryRecord> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    const { rows } = await pool.query(
      "UPDATE flexwealth_inquiries SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (!rows[0]) throw new Error("Inquiry not found.");
    const row = rows[0];
    return {
      id: String(row.id),
      type:
        row.type === "careers"
          ? "careers"
          : row.type === "partner"
            ? "partner"
            : "general",
      context: String(row.context ?? ""),
      name: String(row.name ?? ""),
      email: String(row.email ?? ""),
      phone: String(row.phone ?? ""),
      notes: String(row.notes ?? ""),
      status:
        row.status === "reviewed" || row.status === "archived"
          ? row.status
          : "new",
      createdAt: String(row.created_at ?? ""),
    };
  }

  return withLocalCmsMutation(loadLocalCmsData, (draft) => {
    const found = draft.inquiries.find((i) => i.id === id);
    if (!found) throw new Error("Inquiry not found.");
    found.status = status;
    return found;
  });
}

export async function deleteInquiry(id: string): Promise<void> {
  if (getStorageMode() === "postgresql") {
    await ensureCmsSchema();
    const pool = getPool();
    await pool.query("DELETE FROM flexwealth_inquiries WHERE id = $1", [id]);
    return;
  }

  await withLocalCmsMutation(loadLocalCmsData, (draft) => {
    draft.inquiries = draft.inquiries.filter((i) => i.id !== id);
  });
}
