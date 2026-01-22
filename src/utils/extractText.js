import pdfParse from "pdf-parse";
import mammoth from "mammoth";

/**
 * Extracts plain text from supported file types
 * PDF, DOCX, TXT, MD, RTF.
 * For URLs and other formats, returns placeholder text.
 */
export const extractTextFromFile = async (file) => {
  try {
    const ext = file.name?.split(".").pop().toLowerCase();

    if (ext === "pdf") {
      const buffer = await file.arrayBuffer();
      const pdfData = await pdfParse(buffer);
      return pdfData.text || "";
    }

    if (ext === "docx") {
      const buffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ buffer });
      return result.value || "";
    }

    if (["txt", "md", "rtf"].includes(ext)) {
      const text = await file.text();
      return text || "";
    }

    // 🌐 If resource is a URL (no file object)
    if (file.url) {
      return `External resource: ${file.url}. Text extraction not supported yet.`;
    }

    // 📹 Placeholder for videos or unsupported formats
    return `Unsupported format: ${ext || "unknown"}`;
  } catch (error) {
    console.error("❌ Error extracting text:", error);
    return "";
  }
};
