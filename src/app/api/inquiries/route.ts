import { NextResponse } from "next/server";
import { createInquiry } from "@/lib/db/inquiries";
import type { InquiryRecord } from "@/lib/cms/types";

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

    const record = await createInquiry({
      type,
      context,
      name,
      email,
      phone,
      notes,
    });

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
