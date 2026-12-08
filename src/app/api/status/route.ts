import { NextResponse } from "next/server";
import { hasKey } from "@/lib/cmc";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ hasKey: hasKey(), hasNvidia: Boolean(process.env.NVIDIA_API_KEY), demoForced: process.env.DEMO_MODE === "true" });
}
