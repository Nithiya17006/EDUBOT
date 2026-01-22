
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Container,
  Button,
  TextField,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  ThemeProvider,
  createTheme,
  Card,
  CardContent,
  Divider,
  LinearProgress,
  AppBar,
  Toolbar,
  Paper,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  Chip,
  Pagination,
} from "@mui/material";

import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditIcon from "@mui/icons-material/Edit";
import VisibilityIcon from "@mui/icons-material/Visibility";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CloudDoneIcon from "@mui/icons-material/CloudDone";
import AssessmentIcon from "@mui/icons-material/Assessment";

import { db, storage, auth } from "../firebase";
import {
  doc,
  updateDoc,
  arrayUnion,
  collection,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import Logout from "./Logout";


const glassTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#1b2236", paper: "rgba(36,45,69,0.85)" },
    primary: { main: "#78ccfa" },
    secondary: { main: "#ed62bf" },
    text: { primary: "#e7f6ff", secondary: "#bdbdbd" },
  },
  typography: { fontFamily: "Montserrat, Inter, Roboto, Arial" },
  shape: { borderRadius: 18 },
});

function UploadMaterials() {
  const navigate = useNavigate();

  const [facultyData, setFacultyData] = useState(null);

  
  const [subjects, setSubjects] = useState([]); 
  const [modules, setModules] = useState([]);
  const [units, setUnits] = useState([]);

  const [subject, setSubject] = useState("");
  const [module, setModule] = useState("");
  const [unit, setUnit] = useState("");

  const [resourceFile, setResourceFile] = useState(null);
  const [resourceLink, setResourceLink] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [resourceTitle, setResourceTitle] = useState("");

  const [message, setMessage] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);

  
  const [unitSummary, setUnitSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [newTitle, setNewTitle] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  
  const [dragOver, setDragOver] = useState(false);

  
  const [searchText, setSearchText] = useState("");
  const [filterSubject, setFilterSubject] = useState("");
  const [filterModule, setFilterModule] = useState("");
  const [filterUnit, setFilterUnit] = useState("");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

 
  const [subjectModulesMap, setSubjectModulesMap] = useState({}); 
  const [moduleUnitsMap, setModuleUnitsMap] = useState({}); 

  
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/login");
        return;
      }
      const ref1 = doc(db, "Users", user.uid);
      const snap = await getDoc(ref1);
      if (snap.exists()) {
        const data = snap.data();
        if (!data.department) {
          await setDoc(ref1, { department: "", email: user.email || "" }, { merge: true });
        }
        setFacultyData(snap.data());
      } else {
        setMessage("Faculty not found");
      }
    });
    return () => unsub();
  }, [navigate]);

  useEffect(() => {
    if (!facultyData?.department) return;
    const load = async () => {
      const snap = await getDocs(collection(db, `Study_material/${facultyData.department}/Subject`));
      setSubjects(snap.docs.map((d) => d.id));
    };
    load();
  }, [facultyData]);


  useEffect(() => {
    if (!facultyData?.department || !subject) {
      setModules([]);
      return;
    }
    const load = async () => {
      const snap = await getDocs(
        collection(db, `Study_material/${facultyData.department}/Subject/${subject}/modules`)
      );
      setModules(snap.docs.map((d) => d.id));
    };
    load();
  }, [subject, facultyData]);

  
  useEffect(() => {
    if (!facultyData?.department || !subject || !module) {
      setUnits([]);
      return;
    }
    const load = async () => {
      const snap = await getDocs(
        collection(
          db,
          `Study_material/${facultyData.department}/Subject/${subject}/modules/${module}/Units`
        )
      );
      setUnits(snap.docs.map((d) => d.id));
    };
    load();
  }, [module, subject, facultyData]);

  
  useEffect(() => {
    if (!facultyData?.department) return;

    const loadTree = async () => {
      const dept = facultyData.department;

      const subsSnap = await getDocs(collection(db, `Study_material/${dept}/Subject`));
      const subs = subsSnap.docs.map((d) => d.id);

      setSubjects((prev) => Array.from(new Set([...(prev || []), ...subs])));

      const modulesMap = {};
      const unitsMap = {};

      for (const sub of subs) {
        const modsSnap = await getDocs(collection(db, `Study_material/${dept}/Subject/${sub}/modules`));
        const mods = modsSnap.docs.map((d) => d.id);
        modulesMap[sub] = mods;

        unitsMap[sub] = {};
        for (const mod of mods) {
          const unitsSnap = await getDocs(
            collection(db, `Study_material/${dept}/Subject/${sub}/modules/${mod}/Units`)
          );
          unitsMap[sub][mod] = unitsSnap.docs.map((d) => d.id);
        }
      }

      setSubjectModulesMap(modulesMap);
      setModuleUnitsMap(unitsMap);
    };

    loadTree();
  }, [facultyData]);


  useEffect(() => {
    const load = async () => {
      if (!facultyData?.department || !subject || !module || !unit) {
        setUnitSummary("");
        return;
      }
      setSummaryLoading(true);
      try {
        const ref = doc(
          db,
          `Study_material/${facultyData.department}/Subject/${subject}/modules/${module}/Units/${unit}`
        );
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setUnitSummary(snap.data().summary || "");
        } else setUnitSummary("");
      } catch (e) {
        console.error("Failed to load unit summary:", e);
        setUnitSummary("");
      } finally {
        setSummaryLoading(false);
      }
    };
    load();
  }, [unit, module, subject, facultyData]);

  const handleUpload = async () => {
    if (!subject || !module || !unit) return setMessage("⚠ Select subject, module & unit");

    if (!resourceType || !resourceTitle || (!resourceFile && !resourceLink))
      return setMessage("⚠ Fill all fields");

    try {
      const department = facultyData.department;
      let finalURL = resourceLink;

      if (resourceFile) {
        const storageRef = ref(storage, `${department}/${subject}/${module}/${unit}/${resourceFile.name}`);
        const task = uploadBytesResumable(storageRef, resourceFile);

        task.on(
          "state_changed",
          (snap) => {
            const progress = (snap.bytesTransferred / snap.totalBytes) * 100;
            setUploadProgress(progress);
            setMessage(`Uploading: ${Math.floor(progress)}%`);
          },
          () => setMessage("❌ Upload failed"),
          async () => {
            finalURL = await getDownloadURL(task.snapshot.ref);
            await saveResource(finalURL);
          }
        );
      } else {
        await saveResource(finalURL);
      }
    } catch (error) {
      console.error(error);
      setMessage("❌ Upload error");
      setUploadProgress(0);
    }
  };
  
  const notifyDepartmentStudents = async (payload) => {
    try {
      const qStudents = query(collection(db, "students"), where("dept", "==", facultyData.department));
      const snap = await getDocs(qStudents);
      const writeOps = [];
      for (const d of snap.docs) {
        const studentId = d.id;
        writeOps.push(
          addDoc(collection(db, "Users", studentId, "notifications"), {
            ...payload,
            read: false,
            timestamp: serverTimestamp(),
          })
        );
      }
      await Promise.all(writeOps);
    } catch (err) {
      console.error("notifyDepartmentStudents error:", err);
    }
  };

  const saveResource = async (url) => {
    const ref2 = doc(
      db,
      `Study_material/${facultyData.department}/Subject/${subject}/modules/${module}/Units/${unit}`
    );

  
    const unitSnap = await getDoc(ref2);
    if (!unitSnap.exists()) {
      await setDoc(ref2, { resources: [], summary: unitSummary || "" });
    }

    const resourceObj = {
      type: resourceType,
      title: resourceTitle,
      url,
      uploadedBy: facultyData.email,
      uploadedAt: Date.now(),
    };

    await updateDoc(ref2, { resources: arrayUnion(resourceObj), summary: unitSummary || "" });

   
    await notifyDepartmentStudents({
      kind: "material_upload",
      title: resourceTitle,
      subject,
      module,
      unit,
      url,
      resourceType,
      by: facultyData?.name || facultyData?.email || "Faculty",
      department: facultyData?.department || "",
    });

    setMessage("✅ Upload Successful! Notifications sent.");
    resetForm();
    await loadUploadHistory(); 
  };

  const resetForm = () => {
    setResourceFile(null);
    setResourceLink("");
    setResourceType("");
    setResourceTitle("");
    setUploadProgress(0);
  };

  
  const fileKind = useMemo(() => {
    if (!previewItem?.url && !previewItem?.type) return "link";
    const t = (previewItem?.type || "").toLowerCase();
    if (t.includes("video")) return "video";
    if (t === "pdf") return "pdf";
    if (t === "ppt" || t === "word") return "doc";
    return "link";
  }, [previewItem]);

  
  const loadUploadHistory = async () => {
    if (!facultyData?.department || !facultyData?.email) return;
    setLoadingHistory(true);

    const dept = facultyData.department;
    const email = facultyData.email;

    const result = [];
    try {
      const subjectsSnap = await getDocs(collection(db, `Study_material/${dept}/Subject`));
      for (const subDoc of subjectsSnap.docs) {
        const subjId = subDoc.id;

        const modulesSnap = await getDocs(collection(db, `Study_material/${dept}/Subject/${subjId}/modules`));
        for (const modDoc of modulesSnap.docs) {
          const modId = modDoc.id;

          const unitsSnap = await getDocs(
            collection(db, `Study_material/${dept}/Subject/${subjId}/modules/${modId}/Units`)
          );
          for (const unitDoc of unitsSnap.docs) {
            const unitId = unitDoc.id;
            const unitRef = doc(
              db,
              `Study_material/${dept}/Subject/${subjId}/modules/${modId}/Units/${unitId}`
            );
            const unitData = unitDoc.data();
            const resources = unitData?.resources || [];

            resources.forEach((resObj, idx) => {
              if (resObj.uploadedBy === email) {
                result.push({
                  id: `${subjId}-${modId}-${unitId}-${idx}`,
                  title: resObj.title,
                  type: resObj.type,
                  url: resObj.url,
                  uploadedAt: resObj.uploadedAt || 0,
                  unitPath: `Study_material/${dept}/Subject/${subjId}/modules/${modId}/Units/${unitId}`,
                  unitRef,
                  resource: resObj,
                  subject: subjId,
                  module: modId,
                  unit: unitId,
                  index: idx,
                });
              }
            });
          }
        }
      }

     
      result.sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));
      setHistory(result);
      setPage(1);
    } catch (e) {
      console.error("History load error:", e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (facultyData?.department && facultyData?.email) {
      loadUploadHistory();
    }
    
  }, [facultyData?.department, facultyData?.email]);

 
  const askDelete = (item) => {
    setDeleteItem(item);
    setConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteItem) return;
    try {
      const snap = await getDoc(deleteItem.unitRef);
      if (!snap.exists()) return;

      const data = snap.data();
      const resources = data.resources || [];
      const newResources = resources.filter((_, i) => i !== deleteItem.index);

      await updateDoc(deleteItem.unitRef, { resources: newResources });
      setMessage("🗑️ Deleted");
      setConfirmOpen(false);
      setDeleteItem(null);
      await loadUploadHistory();
    } catch (e) {
      console.error("Delete failed:", e);
      setMessage("❌ Delete failed");
      setConfirmOpen(false);
      setDeleteItem(null);
    }
  };

  const cancelDelete = () => {
    setConfirmOpen(false);
    setDeleteItem(null);
  };

  const openPreview = (item) => {
    setPreviewItem(item);
    setPreviewOpen(true);
  };

  const openEdit = (item) => {
    setEditItem(item);
    setNewTitle(item.title || "");
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editItem) return;
    try {
      const snap = await getDoc(editItem.unitRef);
      if (!snap.exists()) return;

      const data = snap.data();
      const resources = data.resources || [];
      const newResources = resources.map((r, i) =>
        i === editItem.index ? { ...r, title: newTitle } : r
      );

      await updateDoc(editItem.unitRef, { resources: newResources });
      setEditOpen(false);
      setEditItem(null);
      setMessage("✏️ Title updated");
      await loadUploadHistory();
    } catch (e) {
      console.error("Edit failed:", e);
      setMessage("❌ Edit failed");
    }
  };

  
  const filteredHistory = useMemo(() => {
    const text = searchText.trim().toLowerCase();
    return history.filter((item) => {
      const okTitle = text ? (item.title || "").toLowerCase().includes(text) : true;
      const okSubject = filterSubject ? item.subject === filterSubject : true;
      const okModule = filterModule ? item.module === filterModule : true;
      const okUnit = filterUnit ? item.unit === filterUnit : true;
      return okTitle && okSubject && okModule && okUnit;
    });
  }, [history, searchText, filterSubject, filterModule, filterUnit]);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
  const pagedHistory = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredHistory.slice(start, start + pageSize);
  }, [filteredHistory, page, pageSize]);

  const canManageQuizzes = subject && module && unit;

  const handleCreateQuiz = () => {
    if (!canManageQuizzes) {
      setMessage("Select Subject → Module → Unit to create quiz for a specific unit.");
      return;
    }
    const qs = new URLSearchParams({ subject, module, unit }).toString();
    navigate(`/faculty/create-quiz?${qs}`);
  };

  const handleViewQuizzes = () => {
    if (!canManageQuizzes) {
      setMessage("Select Subject → Module → Unit to view quizzes for a specific unit.");
      return;
    }
    const qs = new URLSearchParams({ subject, module, unit }).toString();
    navigate(`/faculty/quizzes?${qs}`);
  };

  if (!facultyData)
    return (
      <Box sx={{ textAlign: "center", mt: 6 }}>
        <Typography>Loading Faculty...</Typography>
      </Box>
    );

  return (
    <ThemeProvider theme={glassTheme}>
      <Box
        sx={{
          minHeight: "100vh",
          py: 4,
          background: "linear-gradient(135deg,#141E30,#243B55)",
        }}
      >
        {/* NAVBAR */}
        <AppBar
          position="static"
          sx={{ background: "rgba(30,38,60,0.7)", backdropFilter: "blur(8px)" }}
        >
          <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
            <Button variant="outlined" onClick={() => navigate("/faculty-dashboard")}>
              ← Back to Dashboard
            </Button>

            <Typography
              variant="h6"
              sx={{
                fontWeight: "bold",
                background: "linear-gradient(90deg,#78cafc,#ed62bf)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Upload Study Materials
            </Typography>

            {/* QUIZ ACTIONS (Option 1: in AppBar) */}
            <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
              <Tooltip title={canManageQuizzes ? "Create quiz for selected unit" : "Select unit to enable"}>
                <span>
                  <Button
                    variant="contained"
                    startIcon={<AssessmentIcon />}
                    onClick={handleCreateQuiz}
                    disabled={!canManageQuizzes}
                    sx={{ textTransform: "none" }}
                  >
                    Create Quiz
                  </Button>
                </span>
              </Tooltip>

              <Tooltip title={canManageQuizzes ? "View quizzes for selected unit" : "Select unit to enable"}>
                <span>
                  <Button
                    variant="outlined"
                    onClick={handleViewQuizzes}
                    disabled={!canManageQuizzes}
                    sx={{ textTransform: "none", borderColor: "#78ccfa", color: "#78ccfa" }}
                  >
                    View Quizzes
                  </Button>
                </span>
              </Tooltip>

              <Logout />
            </Box>
          </Toolbar>
        </AppBar>

        <Container maxWidth="md" sx={{ pt: 6 }}>
          {/* UPLOAD FORM */}
          <Card sx={{ p: 4, mb: 4 }}>
            <CardContent>
              <Typography variant="h6" color="secondary" gutterBottom>
                Upload Study Materials ({facultyData.department})
              </Typography>
              <Divider sx={{ mb: 3 }} />

              {/* SUBJECT */}
              <FormControl fullWidth margin="normal">
                <InputLabel>Subject</InputLabel>
                <Select
                  value={subject}
                  label="Subject"
                  onChange={(e) => {
                    setSubject(e.target.value);
                    setModule("");
                    setUnit("");
                  }}
                >
                  {subjects.map((sub) => (
                    <MenuItem key={sub} value={sub}>
                      {sub}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* MODULE */}
              <FormControl fullWidth margin="normal" disabled={!subject}>
                <InputLabel>Module</InputLabel>
                <Select
                  value={module}
                  label="Module"
                  onChange={(e) => {
                    setModule(e.target.value);
                    setUnit("");
                  }}
                >
                  {modules.map((mod) => (
                    <MenuItem key={mod} value={mod}>
                      {mod}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* UNIT */}
              <FormControl fullWidth margin="normal" disabled={!module}>
                <InputLabel>Unit</InputLabel>
                <Select value={unit} label="Unit" onChange={(e) => setUnit(e.target.value)}>
                  {units.map((u) => (
                    <MenuItem key={u} value={u}>
                      {u}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* NEW — Unit Summary */}
              <TextField
                label="Unit Summary"
                value={unitSummary}
                onChange={(e) => setUnitSummary(e.target.value)}
                multiline
                rows={4}
                fullWidth
                margin="normal"
                disabled={!unit}
              />

              <Button variant="outlined" onClick={async () => {
                if (!unit) { setMessage("Select a unit first."); return; }
                setMessage(""); await setDoc(
                  doc(db, `Study_material/${facultyData.department}/Subject/${subject}/modules/${module}/Units/${unit}`),
                  { summary: unitSummary },
                  { merge: true }
                ); setMessage("✅ Summary Saved!");
              }} disabled={!unit} sx={{ mb: 2 }}>
                Save Summary
              </Button>

              {/* TYPE */}
              <FormControl fullWidth margin="normal">
                <InputLabel>Resource Type</InputLabel>
                <Select
                  value={resourceType}
                  label="Resource Type"
                  onChange={(e) => setResourceType(e.target.value)}
                >
                  <MenuItem value="pdf">PDF</MenuItem>
                  <MenuItem value="ppt">PPT</MenuItem>
                  <MenuItem value="word">Word</MenuItem>
                  <MenuItem value="video">Video</MenuItem>
                  <MenuItem value="url_reference">URL Reference</MenuItem>
                </Select>
              </FormControl>

              {/* TITLE */}
              <TextField
                label="Resource Title"
                value={resourceTitle}
                onChange={(e) => setResourceTitle(e.target.value)}
                fullWidth
                margin="normal"
              />

              {/* Drag & Drop */}
              <Box
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    setResourceFile(e.dataTransfer.files[0]);
                  }
                }}
                sx={{
                  mt: 2,
                  p: 3,
                  border: "2px dashed rgba(120,204,250,0.6)",
                  borderRadius: 3,
                  textAlign: "center",
                  background: dragOver ? "rgba(120,204,250,0.1)" : "transparent",
                  transition: "all .2s",
                }}
              >
                <UploadFileIcon />
                <Typography sx={{ mt: 1, mb: 1 }}>Drag & drop a file here</Typography>
                <Typography variant="body2" sx={{ opacity: 0.8 }}>
                  or use the button below
                </Typography>
              </Box>

              {/* FILE BUTTON */}
              <Button
                variant="contained"
                component="label"
                fullWidth
                sx={{
                  mt: 2,
                  mb: 1,
                  background: "linear-gradient(90deg,#78ccfa,#ed62bf)",
                }}
              >
                Choose File
                <input type="file" hidden onChange={(e) => setResourceFile(e.target.files[0])} />
              </Button>

              {resourceFile && <Typography variant="body2">Selected: {resourceFile.name}</Typography>}

              {/* URL */}
              <TextField
                label="Or Enter URL"
                value={resourceLink}
                onChange={(e) => setResourceLink(e.target.value)}
                fullWidth
                margin="normal"
              />

              {/* UPLOAD BUTTON */}
              <Button
                variant="contained"
                fullWidth
                sx={{
                  mt: 2,
                  py: 1.3,
                  background: "linear-gradient(90deg,#ed62bf,#78ccfa)",
                }}
                onClick={handleUpload}
                endIcon={uploadProgress === 100 ? <CloudDoneIcon /> : null}
              >
                Upload Resource
              </Button>

              {/* PROGRESS */}
              {uploadProgress > 0 && (
                <LinearProgress variant="determinate" value={uploadProgress} sx={{ mt: 2, borderRadius: 1 }} />
              )}

              {message && <Typography sx={{ mt: 2 }} color="secondary">{message}</Typography>}
            </CardContent>
          </Card>

          {/* UPLOAD HISTORY */}
          <Card sx={{ p: 3, mb: 6 }}>
            <Typography variant="h6" sx={{ color: "secondary.main", mb: 1 }}>
              Upload History
            </Typography>
            <Typography variant="body2" sx={{ mb: 2, opacity: 0.8 }}>
              Your recent uploads in {facultyData.department}
            </Typography>
            <Divider sx={{ mb: 2 }} />

            {/* Search + Filters */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "2fr 1fr 1fr 1fr auto" },
                gap: 1.5,
                mb: 2,
              }}
            >
              <TextField
                label="Search by title"
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setPage(1);
                }}
                size="small"
              />
              {/* SUBJECT (full tree) */}
              <FormControl size="small">
                <InputLabel>Subject</InputLabel>
                <Select
                  value={filterSubject}
                  label="Subject"
                  onChange={(e) => {
                    setFilterSubject(e.target.value);
                    setFilterModule("");
                    setFilterUnit("");
                    setPage(1);
                  }}
                >
                  <MenuItem value="">All</MenuItem>
                  {Object.keys(subjectModulesMap).map((s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* MODULE (depends on subject) */}
              <FormControl
                size="small"
                disabled={!filterSubject || !subjectModulesMap[filterSubject]?.length}
              >
                <InputLabel>Module</InputLabel>
                <Select
                  value={filterModule}
                  label="Module"
                  onChange={(e) => {
                    setFilterModule(e.target.value);
                    setFilterUnit("");
                    setPage(1);
                  }}
                >
                  <MenuItem value="">All</MenuItem>
                  {(subjectModulesMap[filterSubject] || []).map((m) => (
                    <MenuItem key={m} value={m}>
                      {m}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {/* UNIT (depends on subject + module) */}
              <FormControl
                size="small"
                disabled={
                  !filterSubject ||
                  !filterModule ||
                  !moduleUnitsMap[filterSubject]?.[filterModule]?.length
                }
              >
                <InputLabel>Unit</InputLabel>
                <Select
                  value={filterUnit}
                  label="Unit"
                  onChange={(e) => {
                    setFilterUnit(e.target.value);
                    setPage(1);
                  }}
                >
                  <MenuItem value="">All</MenuItem>
                  {(moduleUnitsMap[filterSubject]?.[filterModule] || []).map((u) => (
                    <MenuItem key={u} value={u}>
                      {u}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Page Size</InputLabel>
                <Select
                  value={pageSize}
                  label="Page Size"
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[5, 10, 15, 20].map((sz) => (
                    <MenuItem key={sz} value={sz}>
                      {sz}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {loadingHistory ? (
              <Box sx={{ p: 2 }}>
                <LinearProgress />
              </Box>
            ) : filteredHistory.length === 0 ? (
              <Typography sx={{ opacity: 0.8 }}>No matches.</Typography>
            ) : (
              <>
                <List sx={{ width: "100%" }}>
                  {pagedHistory.map((item) => (
                    <Paper
                      key={item.id}
                      sx={{
                        mb: 1.5,
                        p: 1.5,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 2,
                        background: "rgba(255,255,255,0.06)",
                        borderRadius: 2,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{item.title}</Typography>
                        <Typography variant="body2" sx={{ opacity: 0.8 }}>
                          {item.subject} / {item.module} / {item.unit} &nbsp;•&nbsp;{" "}
                          <Chip size="small" label={item.type} sx={{ height: 22, background: "rgba(120,204,250,0.25)" }} />
                        </Typography>
                      </Box>

                      <Box sx={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                        <Tooltip title="Preview">
                          <IconButton onClick={() => openPreview(item)}>
                            <VisibilityIcon sx={{ color: "#78ccfa" }} />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Edit Title">
                          <IconButton onClick={() => openEdit(item)}>
                            <EditIcon sx={{ color: "#ed62bf" }} />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Delete">
                          <IconButton onClick={() => askDelete(item)}>
                            <DeleteOutlineIcon sx={{ color: "#f06292" }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Paper>
                  ))}
                </List>

                {/* Pagination */}
                <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
                  <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} shape="rounded" color="primary" />
                </Box>
              </>
            )}
          </Card>
        </Container>
      </Box>

      {/* Preview Dialog */}
      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} fullWidth maxWidth="md">
        <DialogTitle>Preview</DialogTitle>
        <DialogContent dividers>
          {!previewItem ? (
            <Typography>Nothing to preview.</Typography>
          ) : fileKind === "video" ? (
            <video src={previewItem.url} controls style={{ width: "100%", borderRadius: 8 }} />
          ) : fileKind === "pdf" ? (
            <iframe title="pdf-preview" src={previewItem.url} style={{ width: "100%", height: 600, border: 0, borderRadius: 8 }} />
          ) : fileKind === "doc" ? (
            <iframe title="doc-preview" src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewItem.url)}`} style={{ width: "100%", height: 600, border: 0, borderRadius: 8 }} />
          ) : (
            <iframe title="link-preview" src={previewItem.url} style={{ width: "100%", height: 600, border: 0, borderRadius: 8 }} />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => window.open(previewItem?.url, "_blank")}>Open in new tab</Button>
          <Button onClick={() => setPreviewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Title Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Resource Title</DialogTitle>
        <DialogContent dividers>
          <TextField fullWidth label="Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Delete Dialog */}
      <Dialog open={confirmOpen} onClose={cancelDelete} maxWidth="xs" fullWidth>
        <DialogTitle>Delete this resource?</DialogTitle>
        <DialogContent dividers>
          <Typography>
            This action will permanently remove <b>{deleteItem?.title}</b> from
            <br />
            {deleteItem?.subject} / {deleteItem?.module} / {deleteItem?.unit}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelDelete}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
}

export default UploadMaterials;
