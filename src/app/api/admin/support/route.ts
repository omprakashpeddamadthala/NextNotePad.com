import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import {
  addSupportUpi,
  getAdminSupportConfig,
  updateSupportTelegram,
} from "@/lib/support/supportConfig";
import {
  addSupportUpiSchema,
  updateSupportContactSchema,
} from "@/lib/validation/supportSchemas";
import { badRequest, forbidden } from "@/lib/api/respond";
import { parseJsonBody } from "@/lib/api/requestBody";

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return forbidden();

  const config = await getAdminSupportConfig();
  return NextResponse.json(config);
}

export async function POST(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return forbidden();

  const parsed = await parseJsonBody(request, addSupportUpiSchema);
  if (!parsed.success) return parsed.response;

  try {
    const upi = await addSupportUpi(parsed.data);
    const config = await getAdminSupportConfig();
    return NextResponse.json({ upi, ...config }, { status: 201 });
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return badRequest("That UPI ID is already added.");
    }
    console.error("[api/admin/support] Failed to add UPI ID:", err);
    return NextResponse.json(
      { error: "Failed to add UPI ID." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  const admin = await getAdminUser();
  if (!admin) return forbidden();

  const parsed = await parseJsonBody(request, updateSupportContactSchema);
  if (!parsed.success) return parsed.response;

  await updateSupportTelegram(parsed.data.telegram);
  const config = await getAdminSupportConfig();
  return NextResponse.json(config);
}
