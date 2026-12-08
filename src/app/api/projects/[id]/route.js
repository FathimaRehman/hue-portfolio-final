
import { NextResponse } from "next/server";
import {
  PROJECTS_COLLECTION,
  getAuthenticatedAdminPB,
  getPocketBaseError,
} from "@/lib/pocketbase";

// Convert PocketBase record into frontend-friendly project object
function formatProject(pb, record) {
  return {
    ...record,
    title: record.title || "",
    category: record.category || "",
    description: record.description || "",
    url: record.url || "",
    imageUrl: record.Image
      ? pb.files.getURL(record, record.Image)
      : "",
  };
}

// PATCH: Update an existing project
export async function PATCH(request, context) {
  const pb = await getAuthenticatedAdminPB(request);

  if (!pb) {
    return NextResponse.json(
      {
        success: false,
        message: "Admin authentication required.",
      },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const formData = await request.formData();

    const title = formData.get("title")?.toString().trim() || "";
    const category = formData.get("category")?.toString().trim() || "";
    const description =
      formData.get("description")?.toString().trim() || "";
    const url = formData.get("url")?.toString().trim() || "";

    if (!title || !category) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter the project title and category.",
        },
        { status: 400 }
      );
    }

    const data = new FormData();

    data.append("title", title);
    data.append("category", category);
    data.append("description", description);
    data.append("url", url);

    const number = formData.get("number");
    const symbol = formData.get("symbol");
    const color = formData.get("color");

    if (number !== null) data.append("number", number.toString());
    if (symbol !== null) data.append("symbol", symbol.toString());
    if (color !== null) data.append("color", color.toString());

    // Image is optional while editing.
    // If no new image is selected, PocketBase keeps the existing image.
    const image = formData.get("image");

    if (image && typeof image !== "string" && image.size > 0) {
      data.append("Image", image, image.name);
    }

    const record = await pb
      .collection(PROJECTS_COLLECTION)
      .update(id, data);

    return NextResponse.json({
      success: true,
      project: formatProject(pb, record),
      message: "Project updated successfully.",
    });
  } catch (error) {
    console.error("Update project error:", error);

    const { status, message } = getPocketBaseError(
      error,
      "Unable to update project in PocketBase."
    );

    return NextResponse.json(
      { success: false, message },
      { status }
    );
  }
}

// DELETE: Delete an existing project
export async function DELETE(request, context) {
  const pb = await getAuthenticatedAdminPB(request);

  if (!pb) {
    return NextResponse.json(
      {
        success: false,
        message: "Admin authentication required.",
      },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;

    await pb.collection(PROJECTS_COLLECTION).delete(id);

    return NextResponse.json({
      success: true,
      message: "Project deleted successfully.",
    });
  } catch (error) {
    console.error("Delete project error:", error);

    const { status, message } = getPocketBaseError(
      error,
      "Unable to delete project from PocketBase."
    );

    return NextResponse.json(
      { success: false, message },
      { status }
    );
  }
}
