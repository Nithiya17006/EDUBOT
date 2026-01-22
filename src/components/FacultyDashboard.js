
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Container,
  Button,
  TextField,
  Card,
  Divider,
  AppBar,
  Toolbar,
  Collapse,
  IconButton,
  Paper,
  Grid,
  Chip,
  Tooltip,
  FormControl,
  Select,
  MenuItem,
  InputLabel,
  Stack
} from "@mui/material";

import * as XLSX from "xlsx";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ExpandLess from "@mui/icons-material/ExpandLess";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import AssessmentIcon from "@mui/icons-material/Assessment";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import ListAltIcon from "@mui/icons-material/ListAlt";

import { db, auth } from "../firebase";
import {
  doc,
  getDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Logout from "./Logout";


import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as ChartTooltip,
  CartesianGrid,
  Cell
} from "recharts";

import jsPDF from "jspdf";
import html2canvas from "html2canvas";

const COLORS = ["#78ccfa", "#ed62bf", "#64b5f6", "#90caf9", "#ba68c8", "#4dd0e1", "#f48fb1"];

const FacultyDashboard = () => {
  const navigate = useNavigate();

  const [facultyData, setFacultyData] = useState(null);
  const [students, setStudents] = useState([]);
  
  const [studentProgress, setStudentProgress] = useState({});
  const [openStudent, setOpenStudent] = useState({});
  const [search, setSearch] = useState("");

  const [sortBy, setSortBy] = useState("avg_desc");
  const [datePreset, setDatePreset] = useState("last30");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const [subjectsList, setSubjectsList] = useState([]);
  const [unitToSubject, setUnitToSubject] = useState({});
  const [subjectsLoading, setSubjectsLoading] = useState(false);

 
  const [quizzesMap, setQuizzesMap] = useState({}); 
  const [quizzesList, setQuizzesList] = useState([]);
  const [attemptsList, setAttemptsList] = useState([]);

  const [loadingData, setLoadingData] = useState(false);

  const analyticsRef = useRef(null);
  const topicsRef = useRef(null);

  const toggleStudent = (uid) => {
    setOpenStudent((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

 
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return navigate("/login");

      const userRef = doc(db, "Users", user.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) setFacultyData(snap.data());
    });

    return () => unsub();
  }, [navigate]);

  
  useEffect(() => {
    const fetchSubjectsAndUnits = async () => {
      if (!facultyData?.department) return;
      setSubjectsLoading(true);
      try {
        const dept = facultyData.department;

        const subjSnap = await getDocs(collection(db, `Study_material/${dept}/Subject`));
        const subs = subjSnap.docs.map((d) => d.id);
        setSubjectsList(subs);

        const map = {};
        await Promise.all(
          subs.map(async (sub) => {
            const modsSnap = await getDocs(collection(db, `Study_material/${dept}/Subject/${sub}/modules`));
            const mods = modsSnap.docs.map((d) => d.id);

            await Promise.all(
              mods.map(async (mod) => {
                const unitsSnap = await getDocs(
                  collection(db, `Study_material/${dept}/Subject/${sub}/modules/${mod}/Units`)
                );
                unitsSnap.docs.forEach((u) => {
                  map[u.id] = sub;
                });
              })
            );
          })
        );

        setUnitToSubject(map);
      } catch (e) {
        console.error("Error building subject map:", e);
      } finally {
        setSubjectsLoading(false);
      }
    };

    fetchSubjectsAndUnits();
  }, [facultyData]);

  
  useEffect(() => {
    const loadAll = async () => {
      if (!facultyData?.department) return;
      setLoadingData(true);
      try {
        
        const q1 = query(collection(db, "students"), where("dept", "==", facultyData.department));
        const snap = await getDocs(q1);
        const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
        setStudents(list);

        
        const qzQuery = query(collection(db, "quizzes"), where("department", "==", facultyData.department));
        const qzSnap = await getDocs(qzQuery);
        const qzList = qzSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const qzMap = {};
        qzList.forEach((q) => (qzMap[q.id] = q));
        setQuizzesList(qzList);
        setQuizzesMap(qzMap);

      
        const attemptsSnap = await getDocs(collection(db, "quizAttempts"));
        const attempts = attemptsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setAttemptsList(attempts);

        
        const progress = {}; 

        
        for (const att of attempts) {
          const qid = att.quizId;
          const quiz = qzMap[qid];
          if (!quiz) continue; 
          const studentId = att.studentId;
          if (!studentId) continue;

          
          const topicId = quiz.unit || quiz.title || `quiz-${qid}`;

          if (!progress[studentId]) {
            progress[studentId] = { topicsMap: {}, topics: [] };
          }

          const prev = progress[studentId].topicsMap[topicId] || { id: topicId, lastScore: 0, highestScore: 0, timestamp: 0 };
        
const rawScoreValue =
  typeof att.rawScore === "number"
    ? att.rawScore
    : Number(att.rawScore) || 0;


const quizTotal = quiz?.questions?.length || 1;  


const normalizedScore = (rawScoreValue / quizTotal) * 5;


const fixedScore = Number(normalizedScore.toFixed(2));


          const ts = att.submittedAt ? (typeof att.submittedAt === "object" && att.submittedAt.toMillis ? att.submittedAt.toMillis() : Date.parse(att.submittedAt) || 0) : 0;

         
          if (ts > (prev.timestamp || 0)) {
            prev.lastScore = fixedScore;
            prev.timestamp = ts;
          }

          
          prev.highestScore = Math.max(prev.highestScore || 0, fixedScore);

          prev.quizId = qid;
          prev.quizTitle = quiz.title || "";
          prev.subject = quiz.subject || inferSubjectFromUnit(quiz.unit);

          progress[studentId].topicsMap[topicId] = prev;
        }

        
        Object.keys(progress).forEach((uid) => {
          const topicsArr = Object.values(progress[uid].topicsMap).map((t) => ({
            id: t.id,
            lastScore: t.lastScore,
            highestScore: t.highestScore,
            timestamp: t.timestamp,
            quizId: t.quizId,
            quizTitle: t.quizTitle,
            subject: t.subject,
          }));

          const avg = topicsArr.reduce((a, b) => a + (b.lastScore || 0), 0) / Math.max(topicsArr.length, 1);
          const completed = topicsArr.filter((t) => (t.highestScore || 0) >= 3).length;
          const highestOverall = topicsArr.reduce((a, b) => Math.max(a, b.highestScore || 0), 0);
          const badge = topicsArr.some((t) => t.highestScore === 5) ? "🏅 Perfect Scorer" : topicsArr.length > 0 ? "🎓 Active Learner" : "—";

          setStudentProgress((prev) => ({
            ...prev,
            [uid]: {
              topics: topicsArr,
              avgScore: Number((isFinite(avg) ? avg : 0).toFixed(2)),
              completedTopics: completed,
              highestOverall,
              badge,
            },
          }));
        });

       
        for (const s of list) {
          if (!progress[s.uid]) {
            setStudentProgress((prev) => ({
              ...prev,
              [s.uid]: {
                topics: [],
                avgScore: 0,
                completedTopics: 0,
                highestOverall: 0,
                badge: "—",
              },
            }));
          }
        }
      } catch (e) {
        console.error("Error loading quizzes/attempts/students:", e);
      } finally {
        setLoadingData(false);
      }
    };

    loadAll();
    
  }, [facultyData]);

  
  const getTimeRange = useMemo(() => {
    const now = new Date();
    const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();

    if (datePreset === "today") {
      const s = startOfDay(now);
      const e = endOfDay(now);
      return { start: s, end: e, use: true };
    }
    if (datePreset === "last7") {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      return { start: startOfDay(d), end: endOfDay(now), use: true };
    }
    if (datePreset === "last30") {
      const d = new Date();
      d.setDate(d.getDate() - 29);
      return { start: startOfDay(d), end: endOfDay(now), use: true };
    }
    if (datePreset === "custom" && customFrom && customTo) {
      const s = startOfDay(new Date(customFrom));
      const e = endOfDay(new Date(customTo));
      return { start: s, end: e, use: true };
    }
    return { start: 0, end: Number.MAX_SAFE_INTEGER, use: false };
  }, [datePreset, customFrom, customTo]);

  
  const inferSubjectFromUnit = (unitName) => {
    if (!unitName) return "Unknown";
    return unitToSubject[unitName] || "Unknown";
  };

  const allSubjects = useMemo(() => ["all", ...subjectsList], [subjectsList]);

  const parseTs = (ts) => {
    if (ts == null) return 0;
    if (typeof ts === "number") return ts;
    if (typeof ts === "string") {
      const parsed = Date.parse(ts);
      return isNaN(parsed) ? 0 : parsed;
    }
    
    if (typeof ts === "object" && ts?.toMillis) return ts.toMillis();
    return 0;
  };

  const topicPasses = (t) => {
    const ts = parseTs(t.timestamp);
    const subj = t.subject || inferSubjectFromUnit(t.id);
    const dateOk = !getTimeRange.use || (ts >= getTimeRange.start && ts <= getTimeRange.end);
    const subjOk = subjectFilter === "all" || subj === subjectFilter;
    return dateOk && subjOk;
  };

  
  const filteredStudentProgress = useMemo(() => {
    const out = {};
    Object.entries(studentProgress).forEach(([uid, sp]) => {
      const topics = (sp?.topics || []).filter(topicPasses);
      const avg = topics.reduce((a, b) => a + (b.lastScore || 0), 0) / Math.max(topics.length, 1);

      out[uid] = {
        ...sp,
        topics,
        avgScore: Number((isFinite(avg) ? avg : 0).toFixed(2)),
        completedTopics: topics.filter((t) => (t.highestScore || 0) >= 3).length,
        highestOverall: topics.reduce((a, b) => Math.max(a, b.highestScore || 0), 0),
      };
    });
    return out;
  }, [studentProgress, getTimeRange, subjectFilter, unitToSubject]);

  const filteredStudents = useMemo(() => {
    const nameFiltered = students.filter((s) => (s.name || "").toLowerCase().includes(search.toLowerCase()));

    const withAgg = nameFiltered.map((s) => ({
      ...s,
      _avg: filteredStudentProgress[s.uid]?.avgScore || 0,
      _completed: filteredStudentProgress[s.uid]?.completedTopics || 0,
      _highest: filteredStudentProgress[s.uid]?.highestOverall || 0,
    }));

    const sorters = {
      avg_desc: (a, b) => b._avg - a._avg,
      completed_desc: (a, b) => b._completed - a._completed,
      highest_desc: (a, b) => b._highest - a._highest,
      name_asc: (a, b) => (a.name || "").localeCompare(b.name || ""),
      name_desc: (a, b) => (b.name || "").localeCompare(a.name || ""),
    };

    withAgg.sort(sorters[sortBy] || sorters.avg_desc);
    return withAgg;
  }, [students, search, filteredStudentProgress, sortBy]);

  const topPerformer = useMemo(() => {
    const rows = filteredStudents.map((s) => ({ name: s.name || "", avg: filteredStudentProgress[s.uid]?.avgScore || 0 }));
    rows.sort((a, b) => b.avg - a.avg);
    return rows[0];
  }, [filteredStudents, filteredStudentProgress]);

  const totalStudents = filteredStudents.length;
  const departmentAvgScore = useMemo(() => {
    if (!totalStudents) return 0;
    const sum = filteredStudents.reduce((acc, s) => acc + (filteredStudentProgress[s.uid]?.avgScore || 0), 0);
    return Number((sum / totalStudents).toFixed(2));
  }, [filteredStudents, filteredStudentProgress, totalStudents]);

  const totalQuizzesTaken = useMemo(() => {
    return filteredStudents.reduce((acc, s) => acc + (filteredStudentProgress[s.uid]?.topics?.length || 0), 0);
  }, [filteredStudents, filteredStudentProgress]);

  const passFailData = useMemo(() => {
    let pass = 0;
    let fail = 0;
    filteredStudents.forEach((s) => {
      ((filteredStudentProgress[s.uid]?.avgScore || 0) >= 3 ? pass++ : fail++);
    });
    return [{ name: "Pass (≥3)", value: pass }, { name: "Below 3", value: fail }];
  }, [filteredStudents, filteredStudentProgress]);

  const mostAttemptedTopics = useMemo(() => {
    const counts = {};
    filteredStudents.forEach((s) => {
      (filteredStudentProgress[s.uid]?.topics || []).forEach((t) => {
        const key = t.id;
        counts[key] = (counts[key] || 0) + 1;
      });
    });
    const rows = Object.keys(counts).map((k) => ({ topic: k, count: counts[k] }));
    rows.sort((a, b) => b.count - a.count);
    return rows.slice(0, 10);
  }, [filteredStudents, filteredStudentProgress]);

  const recentActivity = useMemo(() => {
    const events = [];
    filteredStudents.forEach((s) => {
      (filteredStudentProgress[s.uid]?.topics || []).forEach((t) => {
        const ts = parseTs(t.timestamp);
        if (!ts) return;
        const event =
          (t.lastScore || 0) >= 3
            ? `${s.name || "Student"} scored ${t.lastScore}/5 in ${t.id}`
            : `${s.name || "Student"} attempted ${t.id} (score ${t.lastScore || 0}/5)`;
        events.push({ ts, text: event });
      });
    });
    events.sort((a, b) => b.ts - a.ts);
    return events.slice(0, 3);
  }, [filteredStudents, filteredStudentProgress]);

  const handleExportCSV = () => {
    const headers = ["name", "email", "avgScore", "completedTopics", "highestScore"];
    const rows = filteredStudents.map((s) => {
      const sp = filteredStudentProgress[s.uid] || {};
      return [
        `"${s.name || ""}"`,
        `"${s.email || ""}"`,
        sp.avgScore ?? 0,
        sp.completedTopics ?? 0,
        sp.highestOverall ?? 0,
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `department_scores_${facultyData?.department || "dept"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = async () => {
    const docPdf = new jsPDF("p", "pt", "a4");
    const pageWidth = docPdf.internal.pageSize.getWidth();

    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(18);
    docPdf.text(`Department Report — ${facultyData?.department || ""}`, pageWidth / 2, 40, { align: "center" });

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(12);
    const lines = [
      `Faculty: ${facultyData?.name || facultyData?.email || "-"}`,
      `Total Students (filtered): ${totalStudents}`,
      `Department Average Score (filtered): ${departmentAvgScore}`,
      `Total Quizzes Taken (filtered): ${totalQuizzesTaken}`,
      topPerformer ? `Top Performer (filtered): ${topPerformer.name} (Avg: ${topPerformer.avg}/5)` : `Top Performer: —`,
      `Date Range: ${datePreset === "custom" && customFrom && customTo ? `${customFrom} → ${customTo}` : datePreset}, Subject: ${subjectFilter === "all" ? "All" : subjectFilter}`,
    ];
    let y = 70;
    lines.forEach((ln) => {
      docPdf.text(ln, 40, y);
      y += 18;
    });

    const addCanvasToPdf = async (nodeRef, caption) => {
      if (!nodeRef?.current) return;
      const canvas = await html2canvas(nodeRef.current, { backgroundColor: "#ffffff", scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      docPdf.addPage();
      docPdf.setFont("helvetica", "bold");
      docPdf.setFontSize(14);
      docPdf.text(caption, 40, 40);
      const maxWidth = pageWidth - 80;
      const imgWidth = maxWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      docPdf.addImage(imgData, "PNG", 40, 60, imgWidth, imgHeight);
    };

    await addCanvasToPdf(analyticsRef, "Overall Department Analytics (Filtered)");
    await addCanvasToPdf(topicsRef, "Most Attempted Topics (Filtered)");

    docPdf.save(`department_report_${facultyData?.department || "dept"}.pdf`);
  };

  if (!facultyData)
    return (
      <Box sx={{ textAlign: "center", mt: 6 }}>
        <Typography>Loading Faculty Dashboard...</Typography>
      </Box>
    );

    const handleExportExcel = () => {
  const rows = [];

  filteredStudents.forEach((s) => {
    const sp = filteredStudentProgress[s.uid] || {};

    
    rows.push({
      Name: s.name,
      Email: s.email,
      "Average Score": sp.avgScore || 0,
      "Highest Score": sp.highestOverall || 0,
      "Completed Topics": sp.completedTopics || 0,
      Badge: sp.badge || "—",
      Topic: "",
      "Last Score": "",
      "Highest Topic Score": "",
      Subject: "",
      "Last Attempt": ""
    });

  
    (sp.topics || []).forEach((t) => {
      rows.push({
        Name: "",
        Email: "",
        "Average Score": "",
        "Highest Score": "",
        "Completed Topics": "",
        Badge: "",
        Topic: t.id,
        "Last Score": t.lastScore,
        "Highest Topic Score": t.highestScore,
        Subject: t.subject,
        "Last Attempt": t.timestamp ? new Date(t.timestamp).toLocaleString() : "—",
      });
    });

    
    rows.push({});
  });

  const sheet = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Detailed Report");
  XLSX.writeFile(wb, `Detailed_Student_Report.xlsx`);
};




const handleExportDetailedPDF = async () => {
  const docPdf = new jsPDF("p", "pt", "a4");
  const pageWidth = docPdf.internal.pageSize.getWidth();
  let y = 40;

  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(18);
  docPdf.text(`Detailed Student Performance Report`, pageWidth / 2, y, { align: "center" });
  y += 30;

  filteredStudents.forEach((s, index) => {
    const sp = filteredStudentProgress[s.uid] || {};

    
    if (y > 750) {
      docPdf.addPage();
      y = 40;
    }

   
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(14);
    docPdf.text(`${s.name} (${s.email})`, 40, y);
    y += 18;

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(12);
    docPdf.text(`Avg Score: ${sp.avgScore}/5`, 40, y);
    y += 16;
    docPdf.text(`Highest Score: ${sp.highestOverall}/5`, 40, y);
    y += 16;
    docPdf.text(`Completed Topics: ${sp.completedTopics}`, 40, y);
    y += 16;
    docPdf.text(`Badge: ${sp.badge}`, 40, y);
    y += 20;

    
    (sp.topics || []).forEach((t) => {
      if (y > 750) {
        docPdf.addPage();
        y = 40;
      }

      docPdf.setFont("helvetica", "bold");
      docPdf.text(`• Topic: ${t.id}`, 50, y);
      y += 14;

      docPdf.setFont("helvetica", "normal");
      docPdf.text(`Last Score: ${t.lastScore}/5`, 60, y);
      y += 14;
      docPdf.text(`Highest Score: ${t.highestScore}/5`, 60, y);
      y += 14;
      docPdf.text(`Subject: ${t.subject}`, 60, y);
      y += 14;
      docPdf.text(
        `Last Attempt: ${
          t.timestamp ? new Date(t.timestamp).toLocaleString() : "—"
        }`,
        60,
        y
      );
      y += 20;
    });

    y += 10;
    docPdf.setDrawColor(180);
    docPdf.line(40, y, pageWidth - 40, y);
    y += 20;
  });

  docPdf.save("Detailed_Student_Report.pdf");
};


  return (
    <Box sx={{ minHeight: "100vh", background: "linear-gradient(135deg,#141E30,#243B55)" }}>
      {/* NAVBAR */}
      <AppBar position="static" sx={{ background: "rgba(30,38,60,0.65)", backdropFilter: "blur(8px)", boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}>
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Button variant="outlined" sx={{ borderColor: "#78ccfa", color: "#78ccfa", "&:hover": { borderColor: "#ed62bf", color: "#ed62bf" } }} onClick={() => navigate("/")}>
            HOME
          </Button>

          <Typography variant="h6" sx={{ fontWeight: "bold", background: "linear-gradient(90deg,#78cafc,#ed62bf)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", letterSpacing: 0.5 }}>
            Faculty Dashboard — {facultyData.department}
          </Typography>

          <Logout />
        </Toolbar>
      </AppBar>

      <Container sx={{ py: 6 }}>
        {/* Faculty profile + actions */}
        <Card sx={{ p: 3, mb: 3, background: "rgba(255,255,255,0.08)", borderRadius: 4, backdropFilter: "blur(6px)", boxShadow: "0 4px 18px rgba(0,0,0,0.2)" }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={8}>
              <Typography variant="h6" sx={{ color: "#78ccfa", mb: 0.5 }}>
                {facultyData?.name || facultyData?.email || "Faculty"}
              </Typography>
              <Typography sx={{ color: "#e7f6ff", opacity: 0.9 }}>
                Department: <b>{facultyData?.department || "-"}</b>
                &nbsp;&nbsp;|&nbsp;&nbsp; Role:{" "}
                <Chip size="small" label={facultyData?.role || "Faculty"} sx={{ background: "rgba(237,98,191,0.25)", color: "#fff", ml: 1 }} />
              </Typography>
            </Grid>
            <Grid item xs={12} md={4} sx={{ display: "flex", gap: 1, justifyContent: { xs: "flex-start", md: "flex-end" } }}>
              

              <Tooltip title="Verify quiz attempts">
                <Button variant="outlined" startIcon={<VerifiedUserIcon />} onClick={() => navigate("/faculty/verify-quiz")} sx={{ borderColor: "#78ccfa", color: "#78ccfa", "&:hover": { borderColor: "#ed62bf", color: "#ed62bf" }, fontWeight: 600, borderRadius: 3 }}>
                  Verify Attempts
                </Button>
              </Tooltip>

              <Tooltip title="Export Excel (Detailed Report)">
  <Button 
    variant="outlined" 
    startIcon={<DownloadIcon />} 
    onClick={handleExportExcel}
    sx={{
      borderColor: "#78ccfa",
      color: "#78ccfa",
      "&:hover": { borderColor: "#ed62bf", color: "#ed62bf" },
      fontWeight: 600,
      borderRadius: 3
    }}
  >
    Excel
  </Button>
</Tooltip>

<Tooltip title="Export PDF (Detailed Report)">
  <Button 
    variant="outlined" 
    startIcon={<PictureAsPdfIcon />} 
    onClick={handleExportDetailedPDF}
    sx={{
      borderColor: "#ed62bf",
      color: "#ed62bf",
      "&:hover": { borderColor: "#78ccfa", color: "#78ccfa" },
      fontWeight: 600,
      borderRadius: 3
    }}
  >
    PDF
  </Button>
</Tooltip>



              <Tooltip title="Go to Upload Materials">
                <Button variant="contained" startIcon={<AssessmentIcon />} onClick={() => navigate("/upload-material")} sx={{ background: "linear-gradient(90deg,#ed62bf,#78ccfa)", fontWeight: "bold", borderRadius: 3 }}>
                  Uploads
                </Button>
              </Tooltip>
            </Grid>
          </Grid>
        </Card>

        {/* TOP FILTER BAR */}
        <Card sx={{ p: 2, mb: 3, background: "rgba(255,255,255,0.07)", borderRadius: 4, backdropFilter: "blur(6px)" }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ xs: "stretch", md: "center" }}>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Date Range</InputLabel>
              <Select label="Date Range" value={datePreset} onChange={(e) => setDatePreset(e.target.value)}>
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="last7">Last 7 days</MenuItem>
                <MenuItem value="last30">Last 30 days</MenuItem>
                <MenuItem value="all">All time</MenuItem>
                <MenuItem value="custom">Custom range</MenuItem>
              </Select>
            </FormControl>

            {datePreset === "custom" && (
              <>
                <TextField type="date" size="small" label="From" InputLabelProps={{ shrink: true }} value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
                <TextField type="date" size="small" label="To" InputLabelProps={{ shrink: true }} value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
              </>
            )}

            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Subject</InputLabel>
              <Select label="Subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} disabled={subjectsLoading}>
                <MenuItem value="all">All</MenuItem>
                {subjectsList.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Sort by</InputLabel>
              <Select label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <MenuItem value="avg_desc">Avg Score (high → low)</MenuItem>
                <MenuItem value="completed_desc">Completed Topics (high → low)</MenuItem>
                <MenuItem value="highest_desc">Highest Score (high → low)</MenuItem>
                <MenuItem value="name_asc">Name (A → Z)</MenuItem>
                <MenuItem value="name_desc">Name (Z → A)</MenuItem>
              </Select>
            </FormControl>

            <TextField fullWidth size="small" label="Search student" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ input: { color: "white" }, label: { color: "#78ccfa" }, "& .MuiOutlinedInput-root": { "& fieldset": { borderColor: "#78ccfa" }, "&:hover fieldset": { borderColor: "#ed62bf" }, }, }} />
          </Stack>
        </Card>

        {/* Analytics & Most Attempted */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card ref={analyticsRef} sx={{ p: 3, background: "rgba(255,255,255,0.08)", borderRadius: 4, backdropFilter: "blur(6px)", boxShadow: "0 4px 18px rgba(0,0,0,0.2)" }}>
              <Typography variant="h6" sx={{ color: "#ed62bf", mb: 2 }}>Overall Department Analytics (Filtered)</Typography>

              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6}>
                  <Paper sx={{ p: 2, background: "rgba(255,255,255,0.07)", borderRadius: 3 }}>
                    <Typography sx={{ color: "#bcd7ff", fontSize: 13 }}>Total Students</Typography>
                    <Typography sx={{ color: "#e7f6ff", fontSize: 26, fontWeight: 700 }}>{totalStudents}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6}>
                  <Paper sx={{ p: 2, background: "rgba(255,255,255,0.07)", borderRadius: 3 }}>
                    <Typography sx={{ color: "#bcd7ff", fontSize: 13 }}>Dept. Avg Score</Typography>
                    <Typography sx={{ color: "#e7f6ff", fontSize: 26, fontWeight: 700 }}>{departmentAvgScore}/5</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6}>
                  <Paper sx={{ p: 2, background: "rgba(255,255,255,0.07)", borderRadius: 3 }}>
                    <Typography sx={{ color: "#bcd7ff", fontSize: 13 }}>Quizzes Taken</Typography>
                    <Typography sx={{ color: "#e7f6ff", fontSize: 26, fontWeight: 700 }}>{totalQuizzesTaken}</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6}>
                  <Paper sx={{ p: 2, background: "rgba(255,255,255,0.07)", borderRadius: 3 }}>
                    <Typography sx={{ color: "#bcd7ff", fontSize: 13 }}>Top Performer</Typography>
                    <Typography sx={{ color: "#e7f6ff", fontSize: 18, fontWeight: 700 }}>{topPerformer ? `${topPerformer.name} (${topPerformer.avg}/5)` : "—"}</Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Typography sx={{ color: "#bcd7ff", mb: 1 }}>Performance Distribution</Typography>
              <Box sx={{ width: "100%", height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={passFailData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <ChartTooltip />
                    <Bar dataKey="value" fill="#78ccfa" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card ref={topicsRef} sx={{ p: 3, background: "rgba(255,255,255,0.08)", borderRadius: 4, backdropFilter: "blur(6px)", boxShadow: "0 4px 18px rgba(0,0,0,0.2)" }}>
              <Typography variant="h6" sx={{ color: "#ed62bf", mb: 2 }}>Most Attempted Topics (Top 10, Filtered)</Typography>

              {mostAttemptedTopics.length === 0 ? (
                <Typography sx={{ color: "#e7f6ff" }}>No attempts yet.</Typography>
              ) : (
                <>
                  <Box sx={{ width: "100%", height: 260, mb: 1 }}>
                    <ResponsiveContainer>
                      <BarChart data={mostAttemptedTopics}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="topic" hide />
                        <YAxis allowDecimals={false} />
                        <ChartTooltip />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {mostAttemptedTopics.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                    {mostAttemptedTopics.map((t) => (
                      <Chip key={t.topic} label={`${t.topic} (${t.count})`} sx={{ background: "rgba(120,204,250,0.18)", color: "#e7f6ff" }} />
                    ))}
                  </Box>
                </>
              )}
            </Card>
          </Grid>
        </Grid>

        {/* Recent Activity */}
        <Card sx={{ p: 3, mt: 3, mb: 3, background: "rgba(255,255,255,0.08)", borderRadius: 4, backdropFilter: "blur(6px)" }}>
          <Typography variant="h6" sx={{ color: "#ed62bf", mb: 1 }}>Recent Activity (Filtered)</Typography>
          {recentActivity.length === 0 ? (
            <Typography sx={{ color: "#e7f6ff" }}>No recent activity.</Typography>
          ) : (
            recentActivity.map((e, idx) => <Typography key={idx} sx={{ color: "#e7f6ff", opacity: 0.95 }}>• {e.text} — {new Date(e.ts).toLocaleString()}</Typography>)
          )}
        </Card>

        {/* Student Progress */}
        <Card sx={{ p: 3, background: "rgba(255,255,255,0.08)", borderRadius: 4, boxShadow: "0 4px 20px rgba(0,0,0,0.25)", backdropFilter: "blur(6px)" }}>
          <Typography variant="h6" sx={{ color: "#ed62bf", mb: 2 }}>Student Progress Report (Filtered)</Typography>
          <Divider sx={{ mb: 3, borderColor: "rgba(255,255,255,0.2)" }} />

          {filteredStudents.map((std) => (
            <Box key={std.uid} sx={{ p: 2, mb: 2, borderRadius: 3, background: "rgba(255,255,255,0.07)", boxShadow: "0 2px 12px rgba(0,0,0,0.2)" }}>
              <Box display="flex" justifyContent="space-between">
                <Typography sx={{ fontWeight: "bold", color: "#e7f6ff" }}>{std.name} ({std.email})</Typography>
                <IconButton onClick={() => toggleStudent(std.uid)}>
                  {openStudent[std.uid] ? <ExpandLess sx={{ color: "#78ccfa" }} /> : <ExpandMore sx={{ color: "#78ccfa" }} />}
                </IconButton>
              </Box>

              <Collapse in={openStudent[std.uid]}>
                <Box sx={{ mt: 2 }}>
                  <Typography sx={{ color: "#e7f6ff" }}>Avg Score: <b style={{ color: "#78ccfa" }}>{filteredStudentProgress[std.uid]?.avgScore ?? 0}</b>/5</Typography>

                  <Typography sx={{ color: "#e7f6ff" }}>Completed Topics: <b style={{ color: "#78ccfa" }}>{filteredStudentProgress[std.uid]?.completedTopics ?? 0}</b></Typography>

                  <Typography sx={{ mb: 2, color: "#e7f6ff" }}>Badge: <b style={{ color: "#ed62bf" }}>{studentProgress[std.uid]?.badge || "—"}</b></Typography>

                  <Paper sx={{ p: 2, mb: 3, background: "rgba(255,255,255,0.05)", borderRadius: 3 }}>
                    <Typography sx={{ mb: 1, color: "#78ccfa" }}>Performance Graph</Typography>
                    <Box sx={{ width: "100%", height: 180 }}>
                      <ResponsiveContainer>
                        <BarChart data={filteredStudentProgress[std.uid]?.topics || []}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="id" />
                          <YAxis domain={[0, 5]} />
                          <ChartTooltip />
                          <Bar dataKey="lastScore" fill="#78ccfa" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Paper>

                  {(filteredStudentProgress[std.uid]?.topics || []).map((t) => (
                    <Paper key={`${t.id}-${t.timestamp || ""}`} sx={{ p: 1.5, mb: 1, background: "rgba(255,255,255,0.07)", borderRadius: 3 }}>
                      <Typography sx={{ color: "#e7f6ff" }}>{t.id}</Typography>
                      <Typography sx={{ color: "#78ccfa" }}>Last Score: {t.lastScore}/5</Typography>
                      <Typography sx={{ color: "#78ccfa" }}>Highest Score: {t.highestScore}/5</Typography>
                      <Typography sx={{ color: "#bcd7ff" }}>{t.timestamp ? new Date(parseTs(t.timestamp)).toLocaleString() : "--"}</Typography>
                      <Typography sx={{ color: "#bcd7ff" }}>Subject: {t.subject || inferSubjectFromUnit(t.id)}</Typography>
                    </Paper>
                  ))}
                </Box>
              </Collapse>
            </Box>
          ))}
        </Card>
      </Container>
    </Box>
  );
};

export default FacultyDashboard;
