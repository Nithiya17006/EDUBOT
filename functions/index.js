const functions = require("firebase-functions");
const axios = require("axios");

// Cloud Function to generate quiz using OpenAI
exports.generateQuiz = functions.https.onRequest(async (req, res) => {
  try {
    const {unitContent} = req.body;

    if (!unitContent) {
      res.status(400).send({error: "unitContent is required"});
      return;
    }

    // Build the prompt
    const prompt = `
Generate exactly 10 multiple-choice questions based ONLY on the following 
content:
${unitContent}

Respond ONLY with a raw JSON array (no explanations, no code blocks).
Each object must be: {"question": "Question text", "options": ["A","B","C","D"],
"answer": 0}
`;

    // Call OpenAI API
    const response = await axios.post(
        "https://api.openai.com/v1/chat/completions",
        {
          model: "gpt-4",
          messages: [{role: "user", content: prompt}],
          temperature: 0.2,
        },
        {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${functions.config().openai.key}`,
          },
        },
    );

    const aiText = response.data?.choices?.[0]?.message?.content || "";
    let questions = [];

    try {
      questions = JSON.parse(aiText);
    } catch (err) {
      res.status(500).send({error: "Failed to parse AI response"});
      return;
    }

    // Validate questions array
    if (
      !Array.isArray(questions) ||
      questions.length !== 10 ||
      !questions.every(
          (q) =>
            q.question &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          typeof q.answer === "number",
      )
    ) {
      res.status(500).send({error: "Invalid quiz format from AI"});
      return;
    }

    res.status(200).send({questions});
  } catch (err) {
    console.error(err);
    res.status(500).send({error: "Error generating quiz"});
  }
});
