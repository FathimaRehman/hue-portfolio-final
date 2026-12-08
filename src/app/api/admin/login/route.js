
import { NextResponse } from "next/server";
import {
  createPocketBase,
  getPocketBaseError,
  serializeAuthCookie,
} from "@/lib/pocketbase";

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email?.trim() || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required.",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // Create a fresh PocketBase client
    const pb = createPocketBase();

    // Authenticate PocketBase Superuser
    const authData = await pb
      .collection("_superusers")
      .authWithPassword(email.trim(), password);

    // Successful login response
    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful.",
        admin: {
          id: authData.record.id,
          email: authData.record.email,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    // Store authentication token in HttpOnly cookie
    response.headers.set(
      "Set-Cookie",
      serializeAuthCookie(pb)
    );

    return response;

  } catch (error) {
    const { status, message } = getPocketBaseError(
      error,
      "Incorrect email or password."
    );

    const friendlyMessage =
      status === 400 || status === 401
        ? "Incorrect PocketBase superuser email or password."
        : message;

    return NextResponse.json(
      {
        success: false,
        message: friendlyMessage,
      },
      {
        status:
          status === 400 || status === 401
            ? 401
            : status,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
