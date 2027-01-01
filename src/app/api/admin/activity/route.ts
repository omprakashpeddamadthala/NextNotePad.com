import { NextResponse } from "next/server";
import { getActivityReport } from "@/lib/activity/activityService";
import { badRequest, forbidden } from "@/lib/api/respond";
import { getAdminUser } from "@/lib/auth/admin";

export async function GET(request: Request) {
  console.log("[admin/activity] report start");
  const admin = await getAdminUser();
  if (!admin) return forbidden();

  const day = new URL(request.url).searchParams.get("day") ?? undefined;
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return badRequest("Invalid day");

  try {
    const report = await getActivityReport(day);
    console.log(`[admin/activity] report done days=${report.days.length}`);
    return NextResponse.json(report);
  } catch (err) {
    console.error("[admin/activity]", err);
    return NextResponse.json({ error: "Activity is unavailable" }, { status: 503 });
  }
}
