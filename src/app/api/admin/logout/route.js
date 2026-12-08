import { NextResponse } from "next/server";
import { clearAuthCookieHeader } from "@/lib/pocketbase";

export async function POST() {
  const response = NextResponse.json(
    {
      success: true,
      message: "Logged out successfully.",
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );

  response.headers.set("Set-Cookie", clearAuthCookieHeader());

  return response;
}