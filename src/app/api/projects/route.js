
import { NextResponse, connection } from "next/server";
import {
  PROJECTS_COLLECTION,
  createPocketBase,
  getAuthenticatedAdminPB,
  getPocketBaseError,
} from "@/lib/pocketbase";

// Convert PocketBase records into frontend-friendly project objects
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

// GET: Fetch all projects
export async function GET() {
  await connection();

  try {
    const pb = createPocketBase();

    const records = await pb
      .collection(PROJECTS_COLLECTION)
      .getFullList({
        sort: "-created",
      });

    const projects = records.map((record) =>
      formatProject(pb, record)
    );

    return NextResponse.json({
      success: true,
      projects,
    });
  } catch (error) {
    console.error("Fetch projects error:", error);

    const { status, message } = getPocketBaseError(
      error,
      "Unable to load projects from PocketBase."
    );

    return NextResponse.json(
      {
        success: false,
        projects: [],
        message,
      },
      { status }
    );
  }
}

// POST: Add a new project with an image
export async function POST(request) {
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
    const formData = await request.formData();

    const title = formData.get("title")?.toString().trim();
    const category = formData.get("category")?.toString().trim() || "";
    const description =
      formData.get("description")?.toString().trim() || "";
    const url = formData.get("url")?.toString().trim() || "";
    const image = formData.get("image");

    if (!title) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter the project title.",
        },
        { status: 400 }
      );
    }

    if (!image || typeof image === "string" || image.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Please select a project image.",
        },
        { status: 400 }
      );
    }

    const data = new FormData();

    data.append("title", title);
    data.append("description", description);
    data.append("url", url);
    data.append("category", category);
    data.append("Image", image, image.name);

    const record = await pb
      .collection(PROJECTS_COLLECTION)
      .create(data);

    return NextResponse.json(
      {
        success: true,
        project: formatProject(pb, record),
        message: "Project added successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create project error:", error);

    const { status, message } = getPocketBaseError(
      error,
      "Unable to save project in PocketBase."
    );

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status }
    );
  }
}
