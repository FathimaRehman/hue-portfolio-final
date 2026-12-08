
import HomeClient from "./HomeClient";
import {
  PROJECTS_COLLECTION,
  createPocketBase,
} from "@/lib/pocketbase";



// Fetch projects directly from PocketBase.
async function getProjects() {
  "use cache";

  try {
    const pb = createPocketBase();

    const records = await pb
      .collection(PROJECTS_COLLECTION)
      .getFullList({
        sort: "-created",
      });

    return records.map((record) => {
      const imageUrl = record.Image
        ? pb.files.getURL(record, record.Image)
        : "";

      return {
        id: record.id,
        title: record.title || "",
        category: record.category || "",
        description: record.description || "",
        url: record.url || "",
        image: imageUrl,
        imageUrl,
        number: record.number || "",
        symbol: record.symbol || "✳",
        color: record.color || "violet",
      };
    });
  } catch (error) {
    console.error("Unable to fetch PocketBase projects:", error);

    return [];
  }
}

// Server Component
export default async function Home() {
  const projects = await getProjects();

  return <HomeClient adminProjects={projects} />;
}
