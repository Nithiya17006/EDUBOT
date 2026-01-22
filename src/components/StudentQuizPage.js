import React, { useEffect, useState, useRef } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Stack,
  Typography,
  IconButton,
  Fade,
  Snackbar,
  Alert,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useParams, useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import {
  doc,
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
  query,
  where,
  getDocs,
  setDoc,
} from "firebase/firestore";



export default function StudentQuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [user, loadingUser] = useAuthState(auth);

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);

  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alreadyAttempted, setAlreadyAttempted] = useState(false);

  
  const [timeLeft, setTimeLeft] = useState(null); 
  const timerRef = useRef(null);

  
  const [snack, setSnack] = useState(null);

  const LOCAL_KEY = `quiz_draft_${quizId}`;

  
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        if (!quizId) return;
        const qref = doc(db, "quizzes", quizId);
        const qsnap = await getDoc(qref);
        if (!qsnap.exists()) {
          if (!mounted) return;
          setQuiz(null);
          return;
        }
        const qdata = { id: qsnap.id, ...qsnap.data() };

        if (qdata.duration && !isNaN(Number(qdata.duration))) {
          setTimeLeft(Math.max(0, Math.floor(Number(qdata.duration) * 60)));
        }

        
        if (mounted) setQuiz(qdata);

      
        if (user) {
          const attQ = query(
            collection(db, "quizAttempts"),
            where("quizId", "==", quizId),
            where("studentId", "==", user.uid)
          );
          const attSnap = await getDocs(attQ);
          if (attSnap.size > 0) {
            if (mounted) setAlreadyAttempted(true);
          }
        }

       
        if (user) {
          try {
            const dref = doc(db, "Users", user.uid, "quizDrafts", quizId);
            const dsnap = await getDoc(dref);
            if (dsnap.exists()) {
              const d = dsnap.data();
              if (d.answers) setAnswers(d.answers);
              if (d.timeLeft != null) setTimeLeft(d.timeLeft);
            } else {
              const raw = localStorage.getItem(LOCAL_KEY);
              if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.answers) setAnswers(parsed.answers);
                if (parsed?.timeLeft != null) setTimeLeft(parsed.timeLeft);
              }
            }
          } catch (e) {
            console.warn("draft load failed", e);
            const raw = localStorage.getItem(LOCAL_KEY);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed?.answers) setAnswers(parsed.answers);
              if (parsed?.timeLeft != null) setTimeLeft(parsed.timeLeft);
            }
          }
        } else {
          const raw = localStorage.getItem(LOCAL_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.answers) setAnswers(parsed.answers);
            if (parsed?.timeLeft != null) setTimeLeft(parsed.timeLeft);
          }
        }
      } catch (err) {
        console.error("Failed to load quiz", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [quizId, user]);

  
  useEffect(() => {
    if (timeLeft == null) return;

    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t == null) return null;
        if (t <= 1) {
          clearInterval(timerRef.current);
          timerRef.current = null;
          
          if (!submitted && !alreadyAttempted) {
            handleSubmit(true);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [timeLeft, submitted, alreadyAttempted]);

  
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const payload = { answers, timeLeft };
        localStorage.setItem(LOCAL_KEY, JSON.stringify(payload));
        if (user) {
          const dref = doc(db, "Users", user.uid, "quizDrafts", quizId);
          
          await setDoc(dref, { answers, timeLeft, updatedAt: serverTimestamp() });
        }
      } catch (e) {
        console.warn("autosave failed", e);
      }
    }, 800);
    return () => clearTimeout(id);
  }, [answers, timeLeft, user, quizId]);

  const chooseAnswer = (qIndex, optIndex) => {
    
    if (submitted || alreadyAttempted) return;
    setAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };

  const calcScore = () => {
    if (!quiz?.questions) return 0;
    return quiz.questions.reduce((acc, q, i) => {
      const chosen = answers?.[i];
      if (chosen === q.correctIndex) return acc + (q.points || 1);
      return acc;
    }, 0);
  };

  const handleSubmit = async (auto = false) => {
    if (!user) return setSnack({ severity: "warning", message: "Please log in to submit." });
    if (alreadyAttempted) return setSnack({ severity: "info", message: "You already submitted this quiz." });

    setSubmitting(true);
    try {
      const rawScore = calcScore();
      const payload = {
        quizId: quiz.id,
        studentId: user.uid,
        answers,
        rawScore,
        submittedAt: serverTimestamp(),
        verified: false,
      };

      await addDoc(collection(db, "quizAttempts"), payload);

      
      if (quiz.createdBy) {
       
        try {
          const uQ = query(collection(db, "Users"), where("email", "==", quiz.createdBy));
          const uSnap = await getDocs(uQ);
          uSnap.forEach(async (ud) => {
            await addDoc(collection(db, "Users", ud.id, "notifications"), {
              kind: "attempt_submitted",
              quizId: quiz.id,
              studentId: user.uid,
              title: `Attempt by ${user.email || user.uid}`,
              timestamp: serverTimestamp(),
              read: false,
            });
          });
        } catch (e) {
         
        }
      }

      
      localStorage.removeItem(LOCAL_KEY);
      try {
        if (user) {
          const dref = doc(db, "Users", user.uid, "quizDrafts", quizId);
          await setDoc(dref, { answers: {}, timeLeft: 0, deletedAt: serverTimestamp() });
        }
      } catch (e) {}

      setSubmitted(true);
      setSnack({ severity: "success", message: auto ? "Time's up — quiz auto-submitted." : "Quiz submitted successfully." });
      setAlreadyAttempted(true);
    } catch (err) {
      console.error("submit failed", err);
      setSnack({ severity: "error", message: "Failed to submit quiz." });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (s) => {
    if (s == null) return "";
    const mm = Math.floor(s / 60).toString().padStart(2, "0");
    const ss = (s % 60).toString().padStart(2, "0");
    return `${mm}:${ss}`;
  };

  
  if (loading || loadingUser)
    return (
      <Box sx={{ p: 6, textAlign: "center" }}>
        <CircularProgress />
      </Box>
    );

  if (!quiz)
    return (
      <Container sx={{ py: 6 }}>
        <Card sx={{ p: 4, bgcolor: "rgba(255,255,255,0.03)" }}>
          <Typography variant="h6">Quiz not found.</Typography>
          <Button sx={{ mt: 2 }} onClick={() => navigate("/community")} startIcon={<ArrowBackIcon />}>
            Back to Community
          </Button>
        </Card>
      </Container>
    );

  return (
    <Box sx={{ minHeight: "100vh", background: "linear-gradient(135deg,#141E30,#243B55)", py: 6 }}>
      <Container maxWidth="md">
        {/* Header */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            sx={{ borderColor: "#78ccfa", color: "#78ccfa" }}
            onClick={() => navigate("/community")}
          >
            Back
          </Button>

          <Typography variant="h4" sx={{ fontWeight: 700, color: "#e7f6ff" }}>
            {quiz.title}
          </Typography>

          <Box sx={{ minWidth: 120, textAlign: "right" }}>
            {timeLeft != null && (
              <Chip label={`Time: ${formatTime(timeLeft)}`} sx={{ bgcolor: "rgba(120,204,250,0.12)", color: "#e7f6ff" }} />
            )}
            <Box sx={{ mt: 1 }}>
              {submitted || alreadyAttempted ? (
                <Chip label={submitted ? "Submitted" : "Already attempted"} color="success" />
              ) : (
                <Chip label="Not submitted" color="warning" />
              )}
            </Box>
          </Box>
        </Box>

        <Card sx={{ p: 3, mb: 2, borderRadius: 3, bgcolor: "rgba(255,255,255,0.04)" }}>
          <CardContent>
            <Typography sx={{ color: "#bcd7ff" }}>{quiz.subject} • Unit: {quiz.unit || "—"}</Typography>
            <Typography sx={{ mt: 1, color: "#e7f6ff" }}>{quiz.description || ""}</Typography>
          </CardContent>
        </Card>

        {/* Questions */}
        <Stack spacing={2}>
          {quiz.questions?.map((q, index) => {
            const selected = answers?.[index];
            return (
              <Fade in key={index} timeout={300}>
                <Card sx={{ p: 2, bgcolor: "rgba(255,255,255,0.03)", color: "#e7f6ff" }}>
                  <CardContent>
                    <Typography fontWeight={700} sx={{ mb: 1 }}>
                      Q{index + 1}. {q.text}
                    </Typography>

                    <Stack spacing={1}>
                      {q.options.map((opt, optIndex) => {
                        const isSelected = selected === optIndex;
                        const disabled = submitted || alreadyAttempted;
                        return (
                          <Button
                            key={optIndex}
                            onClick={() => chooseAnswer(index, optIndex)}
                            variant={isSelected ? "contained" : "outlined"}
                            disabled={disabled}
                            sx={{
                              textTransform: "none",
                              justifyContent: "flex-start",
                              background: isSelected ? "linear-gradient(90deg,#ed62bf,#78ccfa)" : undefined,
                              borderColor: "rgba(255,255,255,0.12)",
                              color: isSelected ? "#fff" : "#e7f6ff",
                            }}
                          >
                            {opt}
                          </Button>
                        );
                      })}
                    </Stack>

                    {submitted && (
                      <Box sx={{ mt: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          Correct: {q.options[q.correctIndex]}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Fade>
            );
          })}
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => handleSubmit(false)}
            disabled={submitting || submitted || alreadyAttempted}
            sx={{ background: "linear-gradient(90deg,#ed62bf,#78ccfa)", fontWeight: 700 }}
          >
            {submitting ? "Submitting..." : submitted ? "Submitted" : "Submit Quiz"}
          </Button>

          {(submitting || submitted) && <CircularProgress size={24} />}

          {submitted && (
            <Box sx={{ ml: 2 }}>
              <Typography variant="subtitle1" sx={{ color: "#e7f6ff" }}>
                Score: <b style={{ color: "#78ccfa" }}>{calcScore()}/{quiz.questions.length}</b>
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ mt: 4 }}>
          <Button onClick={() => {
            
            if (window.confirm('Clear saved draft for this quiz?')) {
              localStorage.removeItem(LOCAL_KEY);
              setAnswers({});
              setSnack({ severity: 'info', message: 'Draft cleared' });
            }
          }} variant="outlined" sx={{ color: '#78ccfa', borderColor: '#78ccfa' }}>
            Clear Draft
          </Button>
        </Box>

        <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}>
          {snack && <Alert severity={snack.severity}>{snack.message}</Alert>}
        </Snackbar>
      </Container>
    </Box>
  );
}
