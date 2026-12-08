
import { NextResponse, connection } from "next/server";
import { getAuthenticatedAdminPB } from "@/lib/pocketbase";

export async function GET(request) {
  await connection();

  const pb = await getAuthenticatedAdminPB(request);

  if (!pb) {
    return NextResponse.json(
      { authenticated: false, admin: null },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      admin: {
        id: pb.authStore.record?.id || null,
        email: pb.authStore.record?.email || "",
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
