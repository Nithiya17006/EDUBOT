import materials from "../data/materials.json";
import { uploadLessonWithText } from "./uploadLessonWithText";

export default async function runSeed() {
  try {
    for (const dept of materials) {
      for (const subject of dept.Subjects) {
        for (const module of subject.modules) {
          for (const unit of module.Units) {
            for (const resource of unit.resources) {
              if (resource.url) {
                // 🌐 Case 1: resource is a URL
                await uploadLessonWithText(
                  resource, // just pass the whole resource object
                  dept.id,
                  subject.id,
                  module.id,
                  unit.id
                );
                console.log(`✅ Uploaded URL: ${resource.title}`);
              } else if (resource.filePath) {
                // 💻 Case 2: local file path (optional)
                const filePath = resource.filePath;
                const response = await fetch(filePath);
                const blob = await response.blob();
                const file = new File([blob], resource.title || "file");

                await uploadLessonWithText(
                  { file, ...resource },
                  dept.id,
                  subject.id,
                  module.id,
                  unit.id
                );
                console.log(`✅ Uploaded File: ${resource.title}`);
              } else {
                console.warn(`⚠️ Skipped resource with no url or filePath in unit ${unit.id}`);
              }
            }
          }
        }
      }
    }
    console.log("🌱 Seeding completed!");
  } catch (error) {
    console.error("❌ Error seeding materials:", error);
  }
}
