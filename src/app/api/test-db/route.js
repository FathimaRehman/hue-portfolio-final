import { NextResponse, connection } from "next/server";
import {
  POCKETBASE_URL,
  PROJECTS_COLLECTION,
  BOOKINGS_COLLECTION,
  createPocketBase,
  getPocketBaseError,
} from "@/lib/pocketbase";

export async function GET() {
  await connection();

  try {
    const pb = createPocketBase();
    const health = await pb.health.check();

    let projectsReady = true;
    try {
      await pb.collection(PROJECTS_COLLECTION).getList(1, 1);
    } catch {
      projectsReady = false;
    }

    return NextResponse.json(
      {
        success: true,
        message: "PocketBase connected successfully!",
        url: POCKETBASE_URL,
        health,
        collections: {
          [PROJECTS_COLLECTION]: projectsReady,
          [BOOKINGS_COLLECTION]: "requires admin or create-only rule",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POCKETBASE CONNECTION ERROR:", error);
    const { status, message } = getPocketBaseError(
      error,
      "Unable to connect to PocketBase."
    );

    return NextResponse.json(
      {
        success: false,
        message,
        url: POCKETBASE_URL,
      },
      { status }
    );
  }
}
