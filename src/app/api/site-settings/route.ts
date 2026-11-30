import { NextResponse } from "next/server";
import { getResolvedSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await getResolvedSiteSettings();
  return NextResponse.json(site, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
