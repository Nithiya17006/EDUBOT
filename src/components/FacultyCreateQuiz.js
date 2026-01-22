
import React, { useState, useEffect } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  TextField,
  Divider,
  IconButton,
  Stack,
  Tooltip,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useLocation, useNavigate } from "react-router-dom";

import { db, auth } from "../firebase";
import {
  doc,
  addDoc,
  collection,
  getDoc,
  serverTimestamp,
  query,
  getDocs,
  where,
} from "firebase/firestore";

import Logout from "./Logout";

function FacultyCreateQuiz() {
  const navigate = useNavigate();
  const params = new URLSearchParams(useLocation().search);

  const subject = params.get("subject");
  const module = params.get("module");
  const unit = params.get("unit");

  const [faculty, setFaculty] = useState(null);
  const [quizTitle, setQuizTitle] = useState("");
  const [questions, setQuestions] = useState([
    { question: "", options: ["", "", "", ""], answer: "" },
  ]);

 
  useEffect(() => {
    auth.onAuthStateChanged(async (user) => {
      if (!user) return navigate("/login");
      const snap = await getDoc(doc(db, "Users", user.uid));
      if (snap.exists()) setFaculty(snap.data());
    });
  }, [navigate]);

  
  const addQuestion = () => {
    setQuestions([
      ...questions,
      { question: "", options: ["", "", "", ""], answer: "" },
    ]);
  };

  
  const removeQuestion = (index) => {
    const list = [...questions];
    list.splice(index, 1);
    setQuestions(list);
  };


  const updateQuestion = (index, field, value) => {
    const updated = [...questions];
    updated[index][field] = value;
    setQuestions(updated);
  };

  const updateOption = (qIndex, optIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[optIndex] = value;
    setQuestions(updated);
  };

  
  const saveQuiz = async () => {
    if (!quizTitle.trim()) return alert("Enter quiz title");

    const formattedQuestions = questions.map((q) => ({
      text: q.question,
      options: q.options,
      correctIndex: q.options.indexOf(q.answer),
    }));

    
    const quizDoc = await addDoc(collection(db, "quizzes"), {
      title: quizTitle,
      createdBy: faculty.email,
      createdAt: serverTimestamp(),
      questions: formattedQuestions,
      subject,
      module,
      unit,
      department: faculty.department,
    });

    const quizId = quizDoc.id;

   
    const studentsSnap = await getDocs(
      query(collection(db, "students"), where("dept", "==", faculty.department))
    );

    studentsSnap.forEach(async (s) => {
      await addDoc(collection(db, "Users", s.id, "notifications"), {
        kind: "quiz_published",
        quizId,
        title: quizTitle,
        subject,
        module,
        unit,
        by: faculty.email,
        timestamp: serverTimestamp(),
        read: false,
      });
    });

    alert("Quiz created successfully!");
    navigate("/faculty-dashboard");
  };

  
  if (!faculty)
    return (
      <Typography sx={{ mt: 5, textAlign: "center", color: "white" }}>
        Loading...
      </Typography>
    );



  return (
    <Box
      sx={{
        minHeight: "100vh",
        p: 4,
        background: "linear-gradient(135deg,#141E30,#243B55)",
        color: "white",
      }}
    >
      {/* TOP BAR */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          mb: 3,
        }}
      >
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
          sx={{
            borderColor: "#78ccfa",
            color: "#78ccfa",
            fontWeight: 600,
            borderRadius: 2,
            "&:hover": { borderColor: "#ed62bf", color: "#ed62bf" },
          }}
        >
          Back
        </Button>

        <Typography
          variant="h4"
          sx={{
            fontWeight: "bold",
            background: "linear-gradient(90deg,#78cafc,#ed62bf)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            textAlign: "center",
          }}
        >
          Create Quiz — {subject} / {module} / {unit}
        </Typography>

        <Logout />
      </Box>

      {/* MAIN CARD */}
      <Card
        sx={{
          p: 3,
          background: "rgba(255,255,255,0.08)",
          borderRadius: 4,
          backdropFilter: "blur(8px)",
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        }}
      >
        <CardContent>
          {/* QUIZ TITLE */}
          <TextField
            fullWidth
            label="Quiz Title"
            value={quizTitle}
            onChange={(e) => setQuizTitle(e.target.value)}
            sx={{
              mb: 3,
              input: { color: "white" },
              label: { color: "#78ccfa" },
              "& .MuiOutlinedInput-root fieldset": {
                borderColor: "#78ccfa",
              },
            }}
          />

          <Divider
            sx={{ mb: 3, borderColor: "rgba(255,255,255,0.2)" }}
          />

          {/* QUESTIONS */}
          {questions.map((q, index) => (
            <Card
              key={index}
              sx={{
                p: 3,
                mb: 3,
                background: "rgba(255,255,255,0.07)",
                borderRadius: 3,
                backdropFilter: "blur(6px)",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mb: 2,
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Question {index + 1}
                </Typography>

                <Tooltip title="Delete Question">
                  <IconButton
                    color="error"
                    onClick={() => removeQuestion(index)}
                  >
                    <DeleteOutlineIcon />
                  </IconButton>
                </Tooltip>
              </Box>

              {/* QUESTION */}
              <TextField
                fullWidth
                label="Question"
                value={q.question}
                onChange={(e) =>
                  updateQuestion(index, "question", e.target.value)
                }
                sx={{
                  mb: 2,
                  input: { color: "white" },
                  label: { color: "#78ccfa" },
                }}
              />

              {/* OPTIONS */}
              {q.options.map((opt, i) => (
                <TextField
                  key={i}
                  fullWidth
                  label={`Option ${i + 1}`}
                  value={opt}
                  onChange={(e) => updateOption(index, i, e.target.value)}
                  sx={{
                    mb: 1.5,
                    input: { color: "white" },
                    label: { color: "#78ccfa" },
                  }}
                />
              ))}

              {/* CORRECT ANSWER */}
              <TextField
                fullWidth
                label="Correct Answer"
                value={q.answer}
                onChange={(e) => updateQuestion(index, "answer", e.target.value)}
                sx={{
                  mt: 2,
                  input: { color: "white" },
                  label: { color: "#ed62bf" },
                }}
              />
            </Card>
          ))}

          {/* ADD QUESTION */}
          <Button
            variant="outlined"
            onClick={addQuestion}
            sx={{
              mt: 2,
              borderColor: "#78ccfa",
              color: "#78ccfa",
              fontWeight: 600,
              borderRadius: 2,
              "&:hover": { borderColor: "#ed62bf", color: "#ed62bf" },
            }}
          >
            + Add Question
          </Button>

          {/* SAVE QUIZ */}
          <Button
            variant="contained"
            onClick={saveQuiz}
            sx={{
              mt: 3,
              ml: 2,
              background: "linear-gradient(90deg,#ed62bf,#78ccfa)",
              fontWeight: "bold",
              borderRadius: 3,
            }}
          >
            Save Quiz
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}

export default FacultyCreateQuiz;
