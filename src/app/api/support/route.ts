import { NextResponse } from "next/server";
import { getPublicSupportConfig } from "@/lib/support/supportConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getPublicSupportConfig();
  return NextResponse.json(config, {
    headers: { "Cache-Control": "no-store" },
  });
}
