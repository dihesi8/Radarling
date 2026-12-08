import { NextResponse } from "next/server";
import { callLog } from "@/lib/cmc";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json(callLog()); }
