import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getOnlineCount, recordActivity } from "@/lib/activity/activityService";
import { unauthorized } from "@/lib/api/respond";
import { getSessionUser } from "@/lib/auth/session";
import { isUserLocked } from "@/lib/lock/lockService";

function unavailable(err: unknown) {
  console.error("[api/activity]", err);
  return NextResponse.json({ error: "Activity is unavailable" }, { status: 503 });
}

/** Public: only the number of users online, never who they are. */
export async function GET() {
  console.log("[activity] count start");
  try {
    const online = await getOnlineCount();
    console.log(`[activity] count done online=${online}`);
    return NextResponse.json({ online });
  } catch (err) {
    return unavailable(err);
  }
}

export async function POST() {
  console.log("[activity] signal start");
  const user = await getSessionUser();
  if (!user) return unauthorized();

  try {
    if ((await isUserLocked(user, await cookies())).isLocked) return unauthorized();
    await recordActivity(user.id);
    const online = await getOnlineCount();
    console.log("[activity] signal done");
    return NextResponse.json({ online });
  } catch (err) {
    return unavailable(err);
  }
}
