// src/components/VerifyQuizAttempts.js
import React, { useEffect, useState, useMemo } from "react";
import { db, auth } from "../firebase";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Divider,
  Button,
  CircularProgress,
  IconButton,
  Collapse,
  Stack,
  Tooltip,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from "@mui/material";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import CancelIcon from "@mui/icons-material/Cancel";
import DeleteIcon from "@mui/icons-material/Delete";
import Logout from "./Logout";
import { useNavigate } from "react-router-dom";

export default function VerifyQuizAttempts() {
  const navigate = useNavigate();

  const [attempts, setAttempts] = useState([]);
  const [quizzes, setQuizzes] = useState({});
  const [students, setStudents] = useState({});
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [user, setUser] = useState(null);

  // NEW STATES FOR SEARCH & SORT
  const [searchTerm, setSearchTerm] = useState("");
  const [sortType, setSortType] = useState("newest");
  const [filterType, setFilterType] = useState("all");

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      const attSnap = await getDocs(collection(db, "quizAttempts"));
      const attList = attSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const qMap = {};
      const sMap = {};

      await Promise.all(
        attList.map(async (a) => {
          try {
            const qsnap = await getDoc(doc(db, "quizzes", a.quizId));
            if (qsnap.exists()) qMap[a.quizId] = qsnap.data();
          } catch {}

          try {
            const ssnap = await getDoc(doc(db, "students", a.studentId));
            if (ssnap.exists()) sMap[a.studentId] = ssnap.data();
            else {
              const usnap = await getDoc(doc(db, "Users", a.studentId));
              if (usnap.exists()) sMap[a.studentId] = usnap.data();
            }
          } catch {}
        })
      );

      setAttempts(attList);
      setQuizzes(qMap);
      setStudents(sMap);
      setLoading(false);
    };

    loadAll();
  }, []);

  const toggleExpand = (id) =>
    setExpanded((p) => ({ ...p, [id]: !p[id] }));

  // APPROVE
  const approveAttempt = async (attempt) => {
    setSaving((p) => ({ ...p, [attempt.id]: true }));

    await updateDoc(doc(db, "quizAttempts", attempt.id), {
      verified: true,
      verifiedScore: attempt.rawScore,
      verifiedBy: user?.email,
      verifiedAt: serverTimestamp(),
    });

    await addDoc(collection(db, `Users/${attempt.studentId}/notifications`), {
      kind: "quiz_verified",
      quizId: attempt.quizId,
      marks: attempt.rawScore,
      status: "approved",
      message: `Your quiz attempt for ${quizzes[attempt.quizId]?.title} has been approved.`,
      timestamp: serverTimestamp(),
      read: false,
    });

    setSaving((p) => ({ ...p, [attempt.id]: false }));
  };

  // REJECT
  const rejectAttempt = async (attempt) => {
    setSaving((p) => ({ ...p, [attempt.id]: true }));

    await updateDoc(doc(db, "quizAttempts", attempt.id), {
      verified: false,
      verifiedScore: 0,
      verifiedBy: user?.email,
      verifiedAt: serverTimestamp(),
    });

    await addDoc(collection(db, `Users/${attempt.studentId}/notifications`), {
      kind: "quiz_verified",
      quizId: attempt.quizId,
      marks: 0,
      status: "rejected",
      message: `Your quiz attempt for ${quizzes[attempt.quizId]?.title} was rejected.`,
      timestamp: serverTimestamp(),
      read: false,
    });

    setSaving((p) => ({ ...p, [attempt.id]: false }));
  };

  // DELETE ATTEMPT
  const deleteAttempt = async (id) => {
    if (!window.confirm("Delete this attempt?")) return;
    await deleteDoc(doc(db, "quizAttempts", id));
    setAttempts((prev) => prev.filter((a) => a.id !== id));
  };

  // FILTER / SORT / SEARCH
  const filteredAndSortedAttempts = useMemo(() => {
    let list = [...attempts];

    if (searchTerm.trim()) {
      list = list.filter((a) => {
        const quiz = quizzes[a.quizId];
        const student = students[a.studentId];
        const text = `${quiz?.title || ""} ${student?.name || ""} ${student?.email || ""}`;
        return text.toLowerCase().includes(searchTerm.toLowerCase());
      });
    }

    if (filterType === "verified") list = list.filter((a) => a.verified);
    if (filterType === "pending") list = list.filter((a) => !a.verified);

    list.sort((a, b) => {
      if (sortType === "newest") return b.submittedAt?.seconds - a.submittedAt?.seconds;
      if (sortType === "oldest") return a.submittedAt?.seconds - b.submittedAt?.seconds;
      if (sortType === "highscore") return b.rawScore - a.rawScore;
      if (sortType === "lowscore") return a.rawScore - b.rawScore;
      if (sortType === "verifiedfirst") return (b.verified ? 1 : 0) - (a.verified ? 1 : 0);
      if (sortType === "pendingfirst") return (a.verified ? 1 : 0) - (b.verified ? 1 : 0);
      return 0;
    });

    return list;
  }, [attempts, quizzes, students, searchTerm, sortType, filterType]);

  if (loading)
    return (
      <Box sx={{ p: 4, textAlign: "center" }}>
        <CircularProgress />
      </Box>
    );

  return (
    <Box
      sx={{
        p: 3,
        background: "#0b1120",
        minHeight: "100vh",
        color: "white",
      }}
    >
      {/* TOP BAR */}
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/faculty-dashboard")}
          sx={{
            borderColor: "#60a5fa",
            color: "#60a5fa",
            "&:hover": { borderColor: "#93c5fd", color: "#93c5fd" },
          }}
        >
          Back
        </Button>

        <Typography
          variant="h4"
          sx={{ fontWeight: 700, color: "#f472b6" }}
        >
          Verify Quiz Attempts
        </Typography>

        <Logout />
      </Box>

      {/* SEARCH + SORT PANEL */}
      <Card
        sx={{
          p: 2,
          mb: 3,
          bgcolor: "#1e293b",
          borderRadius: 4,
          boxShadow: "0px 0px 12px #0f172a",
        }}
      >
        <Stack spacing={2} direction={{ xs: "column", md: "row" }}>
          <TextField
            fullWidth
            placeholder="Search student or quiz..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{
              bgcolor: "white",
              borderRadius: 2,
            }}
          />

          <FormControl sx={{ minWidth: 180 }}>
            <InputLabel sx={{ color: "#fff" }}>Sort By</InputLabel>
            <Select
              value={sortType}
              onChange={(e) => setSortType(e.target.value)}
              sx={{ color: "#fff" }}
              label="Sort"
            >
              <MenuItem value="newest">Newest First</MenuItem>
              <MenuItem value="oldest">Oldest First</MenuItem>
              <MenuItem value="highscore">Highest Score</MenuItem>
              <MenuItem value="lowscore">Lowest Score</MenuItem>
              <MenuItem value="verifiedfirst">Verified First</MenuItem>
              <MenuItem value="pendingfirst">Pending First</MenuItem>
            </Select>
          </FormControl>

          <FormControl sx={{ minWidth: 180 }}>
            <InputLabel sx={{ color: "#fff" }}>Filter</InputLabel>
            <Select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              sx={{ color: "#fff" }}
              label="Filter"
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="verified">Verified</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Card>

      {/* LIST */}
      <Stack spacing={2}>
        {filteredAndSortedAttempts.map((a) => {
          const quiz = quizzes[a.quizId];
          const std = students[a.studentId];

          return (
            <Card
              key={a.id}
              sx={{
                bgcolor: "#1e293b",
                color: "white",
                borderRadius: 4,
                p: 1,
                boxShadow: "0px 0px 12px #0f172a",
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      {quiz?.title} — {std?.name}
                    </Typography>

                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      <Chip
                        label={a.verified ? "Verified" : "Pending"}
                        color={a.verified ? "success" : "warning"}
                        size="small"
                      />
                      <Chip
                        label={`Score: ${a.rawScore}`}
                        color="primary"
                        size="small"
                      />
                    </Stack>

                    <Typography mt={1} variant="caption">
                      {a.submittedAt?.toDate
                        ? a.submittedAt.toDate().toLocaleString()
                        : "—"}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={1}>
                    <IconButton
                      sx={{ color: "#60a5fa" }}
                      onClick={() => toggleExpand(a.id)}
                    >
                      {expanded[a.id] ? (
                        <ExpandLessIcon />
                      ) : (
                        <ExpandMoreIcon />
                      )}
                    </IconButton>

                    <IconButton
                      sx={{ color: "#f87171" }}
                      onClick={() => deleteAttempt(a.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Stack>
                </Box>

                <Collapse in={expanded[a.id]}>
                  <Divider sx={{ my: 2, borderColor: "#334155" }} />

                  {quiz?.questions?.map((q, i) => (
                    <Box key={i} sx={{ mb: 2 }}>
                      <Typography fontWeight={600}>
                        Q{i + 1}. {q.text}
                      </Typography>

                      <Typography>
                        Student Answer:{" "}
                        <Chip label={q.options[a.answers?.[i]]} size="small" />
                      </Typography>

                      <Typography>
                        Correct Answer:{" "}
                        <Chip
                          label={q.options[q.correctIndex]}
                          size="small"
                          color="success"
                        />
                      </Typography>
                    </Box>
                  ))}

                  <Divider sx={{ my: 2, borderColor: "#334155" }} />

                  <Stack direction="row" spacing={2}>
                    <Button
                      variant="contained"
                      startIcon={<DoneAllIcon />}
                      onClick={() => approveAttempt(a)}
                      disabled={saving[a.id]}
                      sx={{
                        bgcolor: "#22c55e",
                        "&:hover": { bgcolor: "#16a34a" },
                      }}
                    >
                      Approve & Send Marks
                    </Button>

                    <Button
                      variant="outlined"
                      startIcon={<CancelIcon />}
                      onClick={() => rejectAttempt(a)}
                      disabled={saving[a.id]}
                      sx={{
                        borderColor: "#f87171",
                        color: "#f87171",
                        "&:hover": { borderColor: "#ef4444", color: "#ef4444" },
                      }}
                    >
                      Reject Attempt
                    </Button>
                  </Stack>
                </Collapse>
              </CardContent>
            </Card>
          );
        })}
      </Stack>
    </Box>
  );
}
