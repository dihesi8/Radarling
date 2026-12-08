import { NextRequest, NextResponse } from "next/server";
import { callLog } from "@/lib/cmc";
import { keyOf } from "@/lib/key";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) { return NextResponse.json(callLog(keyOf(req))); }
