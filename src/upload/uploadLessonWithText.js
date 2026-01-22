import { db, storage } from "../firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, setDoc, getDoc } from "firebase/firestore";

/**
 * Uploads a lesson resource (file or URL) to Firebase and updates Firestore.
 * @param {Object} resource - The resource object { file?, url?, title?, type? }
 * @param {string} deptId - Department ID
 * @param {string} subjectId - Subject ID
 * @param {string} moduleId - Module ID
 * @param {string} unitId - Unit ID
 */
export const uploadLessonWithText = async (resource, deptId, subjectId, moduleId, unitId) => {
  try {
    let resourceData = {};

    if (resource.url && !resource.file) {
      // 🌐 Case 1: resource is just a URL (like an external link)
      resourceData = {
        title: resource.title || "Untitled Resource",
        type: resource.type || "url",
        url: resource.url,
      };
    } else if (resource.file) {
      // 💻 Case 2: resource is an uploaded file
      const file = resource.file;

      // Upload file to Firebase Storage
      const storageRef = ref(
        storage,
        `materials/${deptId}/${subjectId}/${moduleId}/${unitId}/${file.name}`
      );
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);

      resourceData = {
        title: resource.title || file.name,
        type: file.type.includes("pdf")
          ? "pdf"
          : file.type.includes("word")
          ? "docx"
          : file.type.includes("text")
          ? "txt"
          : "other",
        url: url,
      };
    } else {
      console.warn(`⚠️ Skipped resource in unit ${unitId} - no file or url`);
      return;
    }

    // Firestore document reference for the unit
    const unitRef = doc(
      db,
      `Study_material/${deptId}/Subject/${subjectId}/modules/${moduleId}/Units/${unitId}`
    );

    // Get existing data so we can append new resources
    const existingDoc = await getDoc(unitRef);
    const existingResources = existingDoc.exists()
      ? existingDoc.data().resources || []
      : [];

    await setDoc(
      unitRef,
      {
        resources: [...existingResources, resourceData],
      },
      { merge: true }
    );

    console.log(`✅ Uploaded resource: ${resourceData.title}`);
  } catch (err) {
    console.error("❌ Error uploading resource:", err);
  }
};
