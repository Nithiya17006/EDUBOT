
import React, { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  Button,
  Radio,
  RadioGroup,
  FormControlLabel,
  Box,
  Chip,
  LinearProgress,
  Stack,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import axios from "axios";
import { getAuth } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { ThemeProvider, createTheme } from "@mui/material/styles";


const theme1 = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#141E30", paper: "rgba(33,42,64,0.86)" },
    primary: { main: "#78ccfa" },
    secondary: { main: "#ed62bf" },
    success: { main: "#4df57a" },
    info: { main: "#8ad0ff" },
    warning: { main: "#facc15" },
    text: { primary: "#e7f6ff", secondary: "#b9c3d6" },
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: "Montserrat, Inter, Roboto, Arial",
    h4: { fontWeight: 800 },
    h6: { fontWeight: 700 },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid rgba(120,204,250,0.18)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
          backdropFilter: "blur(6px)",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
          borderRadius: 12,
        },
      },
    },
  },
});

function QuizPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const unit = location.state?.unit;

  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [highestScore, setHighestScore] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  
  const [aiOpen, setAiOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiText, setAiText] = useState("");

  const auth = getAuth();
  const userId = auth.currentUser?.uid;

  const fallbackQuiz = [
    {
      question: "Sample Question 1: What is 2 + 2?",
      options: ["3", "4", "5", "6"],
      answer: 1,
    },
    {
      question: "Sample Question 2: Which color is the sky?",
      options: ["Blue", "Green", "Red", "Yellow"],
      answer: 0,
    },
  ];

  const generateQuiz = async (topic) => {
    if (!topic) {
      setErrorMsg("No topic specified.");
      return fallbackQuiz;
    }

    try {
      const prompt = `
Generate exactly 5 multiple-choice questions strictly about the topic: "${topic}".
Each question should test core concepts, principles, and applications specifically related to this topic.
Avoid generic or unrelated questions.
Each question must have 4 options with exactly one correct answer.
Return only valid JSON in this format:

[
  {
    "question": "string",
    "options": ["A", "B", "C", "D"],
    "answer": 0
  }
]

Examples:
{
  "question": "What is a key principle of probabilistic reasoning in AI?",
  "options": ["Deterministic logic", "Bayesian inference", "Linear regression", "Gradient descent"],
  "answer": 1
}
`;

      const response = await axios.post(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          model: "llama-3.1-8b-instant",
          messages: [
            {
              role: "system",
              content: "Return ONLY pure JSON. No markdown. No backticks. No explanation.",
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.4,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.REACT_APP_GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
        }
      );

      let aiText = response.data.choices[0].message.content;
      const cleaned = aiText.replace(/```json/g, "").replace(/```/g, "").trim();
      const parsed = JSON.parse(cleaned);
      return Array.isArray(parsed) ? parsed : fallbackQuiz;
    } catch (err) {
      console.error("Groq API error:", err);
      setErrorMsg("Error fetching quiz. Showing fallback.");
      return fallbackQuiz;
    }
  };

 
  const fetchHighestScore = async () => {
    if (!userId || !unit) return;
    const docRef = doc(db, "quiz_progress", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      const unitScore = data[unit.id]?.highestScore || 0;
      setHighestScore(unitScore);
    }
  };

  const loadQuiz = async () => {
    if (!unit?.id) return;
    setLoading(true);
    setErrorMsg("");
    try {
      const quiz = await generateQuiz(unit.id);
      setQuestions(quiz);
      await fetchHighestScore();
    } catch (err) {
      console.error(err);
      setQuestions(fallbackQuiz);
    }
    setSubmitted(false);
    setAnswers({});
    setScore(0);
    setAiText("");
    setLoading(false);
  };

  useEffect(() => {
    loadQuiz();
  
  }, [unit, userId]);

  const handleAnswer = (qIndex, optionIndex) => {
    setAnswers((prev) => ({ ...prev, [qIndex]: optionIndex }));
  };

 
  const handleSubmit = async () => {
    let sc = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.answer) sc++;
    });
    setScore(sc);
    setSubmitted(true);

    if (userId && unit) {
      const docRef = doc(db, "quiz_progress", userId);
      const docSnap = await getDoc(docRef);
      const now = new Date().toISOString();

      if (docSnap.exists()) {
        const prev = docSnap.data()[unit.id] || { highestScore: 0 };
        await updateDoc(docRef, {
          [unit.id]: {
            highestScore: Math.max(prev.highestScore, sc),
            lastScore: sc,
            timestamp: now,
          },
        });
      } else {
        await setDoc(docRef, {
          [unit.id]: { highestScore: sc, lastScore: sc, timestamp: now },
        });
      }

      setHighestScore((prev) => Math.max(prev, sc));
    }
  };


  const explainWithAI = async () => {
    if (!submitted) return;
    setAiOpen(true);
    setAiLoading(true);
    try {
     
      const review = questions.map((q, idx) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.answer,
        userIndex: answers[idx] ?? null,
      }));

      const prompt = `
You're a helpful tutor. Explain this quiz to the student in simple terms.
- Start with a 2–3 line overview of how they did.
- Then, for EACH question, show:
  • the correct option,
  • why it's correct,
  • and a short hint for remembering it next time.
- If they chose the wrong option, briefly say why that choice is not correct.
Keep it concise, friendly, and specific to the topic "${unit?.id || "the unit"}".
Here is the quiz review JSON:

${JSON.stringify(review, null, 2)}
`;

      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.REACT_APP_OPENAI_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.4,
          messages: [
            { role: "system", content: "Be concise, clear, and encouraging." },
            { role: "user", content: prompt },
          ],
        }),
      });

      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content || "Sorry, I couldn't generate an explanation.";
      setAiText(text);
    } catch (e) {
      console.error(e);
      setAiText("⚠️ AI explanation failed. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const progressPct = useMemo(() => {
    if (!questions.length) return 0;
    const answeredCount = Object.keys(answers).length;
    return Math.round((answeredCount / questions.length) * 100);
  }, [answers, questions]);

  
  if (!unit) {
    return (
      <ThemeProvider theme={theme1}>
        <Container sx={{ mt: 6 }}>
          <Typography variant="h5" color="error">
            No unit selected. Go back to Study Materials.
          </Typography>
          <Button sx={{ mt: 2 }} variant="contained" onClick={() => navigate(-1)}>
            Back
          </Button>
        </Container>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme1}>
      <Box
        sx={{
          minHeight: "100vh",
          py: 5,
          background: "linear-gradient(135deg,#141E30 0%, #243B55 100%)",
        }}
      >
        <Container maxWidth="md">
          {/* Header */}
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between" spacing={2} sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h4" sx={{ background: "linear-gradient(90deg,#78cafc,#ed62bf)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Quiz • {unit.id}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Test your understanding of this unit.
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} alignItems="center">
              <Chip label={`Highest: ${highestScore}`} color="success" variant="outlined" />
              <Chip label={`${progressPct}% answered`} color="primary" variant="outlined" />
              <Button startIcon={<RefreshIcon />} size="small" variant="outlined" onClick={loadQuiz}>
                Regenerate
              </Button>
            </Stack>
          </Stack>

          {/* Progress bar */}
          <LinearProgress
            variant="determinate"
            value={progressPct}
            sx={{
              height: 8,
              borderRadius: 10,
              mb: 3,
              background: "rgba(255,255,255,0.08)",
              "& .MuiLinearProgress-bar": { background: "linear-gradient(90deg,#78ccfa,#ed62bf)" },
            }}
          />

          {loading ? (
            <Box display="flex" justifyContent="center" mt={6}>
              <CircularProgress />
            </Box>
          ) : questions.length === 0 ? (
            <Card>
              <CardContent>
                <Typography color="error" sx={{ mb: 2 }}>
                  No questions available. {errorMsg || "Try again later."}
                </Typography>
                <Button variant="contained" onClick={loadQuiz}>
                  Retry Quiz Generation
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Questions */}
              {questions.map((q, index) => {
                const selected = answers[index];
                const isCorrect = submitted && selected === q.answer;
                const showCorrect = submitted && selected !== undefined;

                return (
                  <Card
                    key={index}
                    sx={{
                      mb: 2.5,
                      borderColor:
                        submitted && selected !== undefined
                          ? isCorrect
                            ? "rgba(77,245,122,0.35)"
                            : "rgba(237,98,191,0.35)"
                          : "rgba(120,204,250,0.18)",
                    }}
                  >
                    <CardContent>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                        {submitted && selected !== undefined ? (
                          isCorrect ? (
                            <CheckCircleIcon color="success" />
                          ) : (
                            <ErrorIcon color="secondary" />
                          )
                        ) : null}
                        <Typography variant="h6">
                          Q{index + 1}. {q.question}
                        </Typography>
                      </Stack>

                      <RadioGroup
                        value={answers[index] ?? ""}
                        onChange={(e) => handleAnswer(index, parseInt(e.target.value))}
                      >
                        {q.options.map((opt, i) => {
                         
                          let bg = "transparent";
                          if (submitted) {
                            if (i === q.answer) bg = "rgba(77,245,122,0.10)";
                            if (answers[index] === i && i !== q.answer) bg = "rgba(237,98,191,0.10)";
                          }
                          return (
                            <Box
                              key={i}
                              sx={{
                                px: 1.2,
                                py: 0.5,
                                borderRadius: 1,
                                mb: 0.5,
                                background: bg,
                              }}
                            >
                              <FormControlLabel value={i} control={<Radio />} label={opt} />
                            </Box>
                          );
                        })}
                      </RadioGroup>

                      {showCorrect && !isCorrect && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                          Correct answer: <b>{q.options[q.answer]}</b>
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                );
              })}

              {/* Actions */}
              {!submitted ? (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2 }}>
                  <Button
                    variant="contained"
                    color="secondary"
                    onClick={handleSubmit}
                    disabled={Object.keys(answers).length !== questions.length}
                  >
                    Submit Quiz
                  </Button>
                  <Button variant="outlined" onClick={() => navigate(-1)}>
                    Back
                  </Button>
                </Stack>
              ) : (
                <Card sx={{ mt: 3 }}>
                  <CardContent>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      alignItems={{ xs: "flex-start", sm: "center" }}
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Box>
                        <Typography variant="h5" color="success.main">
                          You scored {score} / {questions.length}
                        </Typography>
                        <Typography variant="subtitle1" color="info.main" sx={{ mt: 0.5 }}>
                          Highest Score: {highestScore} / {questions.length}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1.5}>
                        <Button variant="contained" onClick={explainWithAI}>
                          🤖 AI Explain My Answers
                        </Button>
                        <Button variant="outlined" onClick={() => navigate("/profile")}>
                          View Progress
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          <Divider sx={{ my: 4, opacity: 0.2 }} />

          <Typography variant="caption" color="text.secondary">
            Tip: You can regenerate a fresh set anytime. Your highest score for this unit is saved.
          </Typography>
        </Container>

        {/* AI Explanation Dialog */}
        <Dialog open={aiOpen} onClose={() => setAiOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Box>AI Explanation</Box>
            <IconButton onClick={() => setAiOpen(false)}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers>
            {aiLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <Box
                sx={{
                  whiteSpace: "pre-wrap",
                  fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
                  lineHeight: 1.6,
                }}
              >
                {aiText || "No explanation available."}
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAiOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </ThemeProvider>
  );
}

export default QuizPage;
