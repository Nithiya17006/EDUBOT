import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

/**
 * Writes a single item into Firestore at:
 * study_material/{subject}/modules/{module}/units/{unit}
 */
export async function uploadOne(item) {
  const { subject, module, unit, resources } = item;

  // Basic validation
  if (!subject || !module || !unit || !Array.isArray(resources)) {
    console.warn("Skipping invalid item:", item);
    return;
  }

  // Write resources (merge true so re-running won't break things)
  await setDoc(
    doc(db, "study_material", subject, "modules", module, "units", unit),
    { resources },
    { merge: true }
  );
}

/**
 * Upload an array of items (bulk)
 */
export async function uploadMaterials(items = []) {
  for (const item of items) {
    try {
      await uploadOne(item);
      console.log(`✅ Uploaded: ${item.subject} / ${item.module} / ${item.unit}`);
    } catch (err) {
      console.error(`❌ Failed: ${item.subject} / ${item.module} / ${item.unit}`, err);
    }
  }
}
