import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.REACT_APP_GEMINI_API_KEY);

/**
 * askGemini(question, context, mode, sourceName)
 *
 * mode = "beginner" | "intermediate" | "advanced"
 * sourceName = name of the study material file (optional)
 */

export const askGemini = async (
  question,
  context = "",
  mode = "intermediate",
  sourceName = "Study Material"
) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });

    const explanationLevel = {
      beginner:
        "Explain like teaching a new student. Use simple language, examples, analogy, and avoid jargon.",
      intermediate:
        "Explain clearly with moderate detail, definitions, small examples, and emphasize key concepts.",
      advanced:
        "Explain with high detail, deeper reasoning, technical vocabulary, and relate concepts to academic theory.",
    }[mode];

    const prompt = `
You are EduBot — an academic-only tutor. Your duties:

PRIMARY INSTRUCTIONS:

1. First, attempt to answer using ONLY the study material text:

----------------------------------------------------
STUDY MATERIAL CONTENT:
${context}
----------------------------------------------------

2. If the answer is NOT fully found in the study material:
   - You may answer using general academic knowledge.
   - Only if the question relates to academics, science, engineering, technology, maths, AI, or education.

3. If the question is NOT academic (ex: personal life, gossip, politics, religion, dating, violence, hacking, unethical tasks):
   Respond with:
   "I can help only with educational or academic topics."

4. NEVER make up facts about study material. If the content does not contain the required answer and it's NOT academic, say:
   "I don’t have sufficient information to answer from the study materials."

5. Explanation Mode:
   Provide the answer using this style:
   ${explanationLevel}

6. Add a short line at the bottom:
   "Source: ${sourceName}"

7. Maintain:
   - Accuracy
   - Clarity
   - No unnecessary text
   - No fictional information

Question from student:
"${question}"

Your final answer MUST be purely text. No markdown, no lists unless helpful.
`;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "⚠️ Sorry, I couldn't fetch an answer.";
  }
};
