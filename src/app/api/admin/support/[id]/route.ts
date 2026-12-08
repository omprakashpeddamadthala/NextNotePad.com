import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth/admin";
import {
  deleteSupportUpi,
  getAdminSupportConfig,
} from "@/lib/support/supportConfig";
import { forbidden, notFound } from "@/lib/api/respond";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const admin = await getAdminUser();
  if (!admin) return forbidden();

  const { id } = await params;
  const deleted = await deleteSupportUpi(id);
  if (!deleted) return notFound("UPI ID not found");

  const config = await getAdminSupportConfig();
  return NextResponse.json({ deletedId: id, ...config });
}
