import { NextResponse } from "next/server";
import type { InquiryRecord } from "@/lib/cms/types";
import {
  deleteInquiry,
  listInquiries,
  updateInquiryStatus,
} from "@/lib/db/inquiries";
import { requireCapability } from "@/lib/rbac";

export async function GET() {
  const auth = await requireCapability("inquiries.view");
  if (!auth.ok) return auth.response;

  const inquiries = await listInquiries();
  return NextResponse.json({ inquiries });
}

export async function PATCH(request: Request) {
  const auth = await requireCapability("inquiries.view");
  if (!auth.ok) return auth.response;

  const body = (await request.json()) as {
    id?: string;
    status?: InquiryRecord["status"];
  };
  if (!body.id || !body.status) {
    return NextResponse.json(
      { error: "Inquiry id and status are required." },
      { status: 400 }
    );
  }
  const inquiry = await updateInquiryStatus(body.id, body.status);
  return NextResponse.json({ inquiry });
}

export async function DELETE(request: Request) {
  const auth = await requireCapability("inquiries.view");
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Inquiry id is required." }, { status: 400 });
  }
  await deleteInquiry(id);
  return NextResponse.json({ ok: true });
}
