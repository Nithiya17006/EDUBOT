
import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Divider,
  IconButton,
  TextField,
  Chip,
  Stack,
  Tooltip,
  Modal,
  Paper,
} from "@mui/material";

import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditIcon from "@mui/icons-material/Edit";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { useLocation, useNavigate } from "react-router-dom";
import { db, auth } from "../firebase";
import {
  doc,
  getDocs,
  deleteDoc,
  updateDoc,
  collection,
  getDoc,
  query,
  where,
} from "firebase/firestore";

import Logout from "./Logout";

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "90%",
  maxWidth: 800,
  bgcolor: "rgba(30,38,60,0.95)",
  borderRadius: "16px",
  boxShadow: "0 0 40px rgba(120,204,250,0.4)",
  p: 3,
  color: "white",
  backdropFilter: "blur(12px)",
};

function FacultyQuizList() {
  const navigate = useNavigate();
  const params = new URLSearchParams(useLocation().search);

  const subject = params.get("subject");
  const module = params.get("module");
  const unit = params.get("unit");

  const [faculty, setFaculty] = useState(null);
  const [quizList, setQuizList] = useState([]);
  const [search, setSearch] = useState("");
  const [previewQuiz, setPreviewQuiz] = useState(null);
  const [editQuiz, setEditQuiz] = useState(null);

  
  useEffect(() => {
    auth.onAuthStateChanged(async (user) => {
      if (!user) return navigate("/login");
      const snap = await getDoc(doc(db, "Users", user.uid));
      if (snap.exists()) setFaculty(snap.data());
    });
  }, [navigate]);

 
  const loadQuizzes = async () => {
    if (!faculty) return;

    const qz = query(
      collection(db, "quizzes"),
      where("department", "==", faculty.department),
      where("subject", "==", subject),
      where("module", "==", module),
      where("unit", "==", unit)
    );

    const snap = await getDocs(qz);
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    setQuizList(list);
  };

  useEffect(() => {
    if (faculty) loadQuizzes();
  }, [faculty]);

  const filteredQuizzes = useMemo(() => {
    return quizList.filter((q) =>
      (q.title || "").toLowerCase().includes(search.toLowerCase())
    );
  }, [quizList, search]);

 
  const deleteQuiz = async (id) => {
    if (!window.confirm("Delete this quiz?")) return;

    await deleteDoc(doc(db, "quizzes", id));
    loadQuizzes();
  };

  
  const saveEdit = async () => {
    if (!editQuiz) return;

    await updateDoc(doc(db, "quizzes", editQuiz.id), {
      title: editQuiz.title,
      questions: editQuiz.questions,
    });

    alert("Quiz updated!");
    setEditQuiz(null);
    loadQuizzes();
  };


  if (!faculty)
    return (
      <Typography sx={{ textAlign: "center", mt: 5, color: "white" }}>
        Loading...
      </Typography>
    );

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg,#141E30,#243B55)",
        p: 4,
      }}
    >
      {/* TOP BAR */}
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/faculty-dashboard")}
          sx={{
            borderColor: "#78ccfa",
            color: "#78ccfa",
            "&:hover": { borderColor: "#ed62bf", color: "#ed62bf" },
            borderRadius: 2,
            fontWeight: 600,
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
          }}
        >
          Quiz List — {subject} / {module} / {unit}
        </Typography>

        <Logout />
      </Box>

      {/* SEARCH BAR */}
      <Card
        sx={{
          p: 2,
          mb: 3,
          background: "rgba(255,255,255,0.08)",
          borderRadius: 3,
          backdropFilter: "blur(8px)",
        }}
      >
        <TextField
          fullWidth
          placeholder="Search quiz by title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{
            input: { color: "white" },
            label: { color: "white" },
            "& .MuiOutlinedInput-root fieldset": {
              borderColor: "#78ccfa",
            },
          }}
        />
      </Card>

      {/* QUIZ LIST */}
      {filteredQuizzes.length === 0 ? (
        <Typography sx={{ color: "white", textAlign: "center", mt: 5 }}>
          No quizzes found.
        </Typography>
      ) : (
        filteredQuizzes.map((quiz) => (
          <Card
            key={quiz.id}
            sx={{
              mb: 3,
              background: "rgba(255,255,255,0.08)",
              borderRadius: 4,
              color: "white",
              backdropFilter: "blur(8px)",
              p: 2,
            }}
          >
            <CardContent>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    {quiz.title}
                  </Typography>

                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    <Chip
                      label={`Questions: ${quiz.questions?.length || 0}`}
                      sx={{ background: "rgba(120,204,250,0.2)", color: "white" }}
                    />
                  </Stack>
                </Box>

                <Stack direction="row" spacing={1}>
                  <Tooltip title="Preview">
                    <IconButton sx={{ color: "#78ccfa" }} onClick={() => setPreviewQuiz(quiz)}>
                      <VisibilityIcon />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title="Edit Quiz">
                    <IconButton
                      sx={{ color: "#ed62bf" }}
                      onClick={() => setEditQuiz(JSON.parse(JSON.stringify(quiz)))}
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title="Delete Quiz">
                    <IconButton
                      sx={{ color: "red" }}
                      onClick={() => deleteQuiz(quiz.id)}
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        ))
      )}

      {/* PREVIEW MODAL */}
      <Modal open={!!previewQuiz} onClose={() => setPreviewQuiz(null)}>
        <Box sx={modalStyle}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
            {previewQuiz?.title}
          </Typography>

          <Divider sx={{ mb: 2, borderColor: "rgba(255,255,255,0.2)" }} />

          {previewQuiz?.questions?.map((q, i) => (
            <Paper
              key={i}
              sx={{
                p: 2,
                mb: 2,
                background: "rgba(255,255,255,0.06)",
                borderRadius: 2,
              }}
            >
              <Typography sx={{ fontWeight: 600 }}>
                Q{i + 1}. {q.text}
              </Typography>

              <Stack sx={{ mt: 1 }}>
                {q.options.map((op, oi) => (
                  <Chip
                    key={oi}
                    label={op}
                    color={oi === q.correctIndex ? "success" : "default"}
                    sx={{ mb: 1 }}
                  />
                ))}
              </Stack>
            </Paper>
          ))}

          <Button
            fullWidth
            variant="contained"
            onClick={() => setPreviewQuiz(null)}
            sx={{
              mt: 2,
              background: "linear-gradient(90deg,#ed62bf,#78ccfa)",
              borderRadius: 3,
            }}
          >
            Close
          </Button>
        </Box>
      </Modal>

      {/* EDIT MODAL */}
      <Modal open={!!editQuiz} onClose={() => setEditQuiz(null)}>
        <Box sx={modalStyle}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
            Edit Quiz
          </Typography>

          <TextField
            fullWidth
            label="Quiz Title"
            value={editQuiz?.title || ""}
            onChange={(e) =>
              setEditQuiz({ ...editQuiz, title: e.target.value })
            }
            sx={{
              mb: 2,
              input: { color: "white" },
              label: { color: "#78ccfa" },
              "& .MuiOutlinedInput-root fieldset": {
                borderColor: "#78ccfa",
              }
            }}
          />

          {editQuiz?.questions?.map((q, qi) => (
            <Paper
              key={qi}
              sx={{
                p: 2,
                mb: 2,
                background: "rgba(255,255,255,0.05)",
                borderRadius: 2,
              }}
            >
              <TextField
                fullWidth
                label={`Question ${qi + 1}`}
                value={q.text}
                onChange={(e) => {
                  const updated = [...editQuiz.questions];
                  updated[qi].text = e.target.value;
                  setEditQuiz({ ...editQuiz, questions: updated });
                }}
                sx={{
                  input: { color: "white" },
                  label: { color: "#78ccfa" },
                  mb: 1,
                }}
              />

              {q.options.map((op, oi) => (
                <TextField
                  key={oi}
                  fullWidth
                  label={`Option ${oi + 1}`}
                  value={op}
                  onChange={(e) => {
                    const updated = [...editQuiz.questions];
                    updated[qi].options[oi] = e.target.value;
                    setEditQuiz({ ...editQuiz, questions: updated });
                  }}
                  sx={{
                    mb: 1,
                    input: { color: "white" },
                    label: { color: "#78ccfa" },
                  }}
                />
              ))}
            </Paper>
          ))}

          <Button
            fullWidth
            variant="contained"
            onClick={saveEdit}
            sx={{
              mt: 2,
              background: "linear-gradient(90deg,#78ccfa,#ed62bf)",
              borderRadius: 3,
            }}
          >
            Save Changes
          </Button>
        </Box>
      </Modal>
    </Box>
  );
}

export default FacultyQuizList;
