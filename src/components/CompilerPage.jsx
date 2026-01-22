
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Typography,
  Select,
  MenuItem,
  FormControl,
  TextField,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ToggleButtonGroup,
  ToggleButton,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Chip,
  Divider,
} from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import SaveIcon from "@mui/icons-material/Save";
import HistoryIcon from "@mui/icons-material/History";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import PsychologyIcon from "@mui/icons-material/Psychology";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ScienceIcon from "@mui/icons-material/Science";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FullscreenExitIcon from "@mui/icons-material/FullscreenExit";
import SplitscreenIcon from "@mui/icons-material/Splitscreen";
import InputIcon from "@mui/icons-material/Input";
import TerminalIcon from "@mui/icons-material/Terminal";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import DataObjectIcon from "@mui/icons-material/DataObject";
import JavascriptIcon from "@mui/icons-material/Javascript";
import CodeIcon from "@mui/icons-material/Code";
import PythonIcon from "@mui/icons-material/Adb";
import { useNavigate } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { auth, db } from "../firebase";
import { doc, setDoc, collection, getDocs } from "firebase/firestore";



const THEMES = {
  dark: { name: "vs-dark", label: "Dark" },
  dracula: { name: "hc-black", label: "Dracula" },
  hacker: { name: "monokai", label: "Hacker" },
  light: { name: "light", label: "Light" },
};

const uiTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#0b1624", paper: "#162232" },
    primary: { main: "#78ccfa" },
    secondary: { main: "#ed62bf" },
    success: { main: "#4df57a" },
    text: { primary: "#e7f6ff", secondary: "#aab8cc" },
  },
  typography: {
    fontFamily: "Inter, Roboto, sans-serif",
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 12 },
});



function useDragResize({ min = 280, max = 1200, initial = 640 }) {
  const [left, setLeft] = useState(initial);
  const draggingRef = useRef(false);

  useEffect(() => {
    const onMove = (e) => {
      if (!draggingRef.current) return;
      const x = e.clientX;
      const next = Math.max(min, Math.min(max, x));
      setLeft(next);
    };
    const onUp = () => (draggingRef.current = false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [min, max]);

  const start = () => (draggingRef.current = true);

  return { left, start, setLeft };
}



export default function CompilerPage() {
  const navigate = useNavigate();
  const user = auth.currentUser;

  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState(""); 
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("🖥 Output will appear...");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editorTheme, setEditorTheme] = useState("dark");


  const [tab, setTab] = useState("output");

  
  const [testMode, setTestMode] = useState(false);
  const [testcases, setTestcases] = useState([]);
  const [score, setScore] = useState(null);

  
  const { left, start, setLeft } = useDragResize({ initial: 680 });
  const [fullScreen, setFullScreen] = useState(false);
  const [sideBySide, setSideBySide] = useState(true);

  const languageMap = useMemo(() => ({ python: 71, java: 62, cpp: 54 }), []);

  
  const editorRef = useRef({ editor: null, monaco: null, lastCode: "" });
  const lastCursorRef = useRef(null);
  const isMountingRef = useRef(true);

  const handleEditorDidMount = useCallback((editor, monaco) => {
    editorRef.current.editor = editor;
    editorRef.current.monaco = monaco;

    
    try {
      editor.updateOptions({ automaticLayout: true });
    } catch (e) {}

   
    try {
      const model = editor.getModel();
      if (model && code && model.getValue() !== code) {
        model.setValue(code);
        editorRef.current.lastCode = code;
      }
    } catch (ignore) {}

    
    try {
      editor.focus();
    } catch (ignore) {}

    isMountingRef.current = false;
  }, [code]);

  const handleEditorChange = useCallback((value) => {
    
    editorRef.current.lastCode = value ?? "";
  }, []);


  useEffect(() => {
    const ed = editorRef.current.editor;
    if (!ed) return;

   
    try {
      const pos = ed.getPosition();
      lastCursorRef.current = pos;
    } catch (ignore) {}

    
    requestAnimationFrame(() => {
      const e = editorRef.current.editor;
      if (!e) return;
      try {
        e.focus();
        const prev = lastCursorRef.current;
        if (prev) {
          e.setPosition(prev);
          e.revealPositionInCenter(prev);
        }
      } catch (ignore) {}
    });
   
  }, [language, editorTheme, sideBySide, fullScreen]);

  
  useEffect(() => {
    if (!user) return;
    loadHistory();
    loadTestcases();
    
  }, [user]);

  const loadHistory = useCallback(async () => {
    const snap = await getDocs(collection(db, `users/${user.uid}/code_saves`));
    const list = snap.docs
      .map((d) => d.data())
      .sort((a, b) => new Date(a.time) - new Date(b.time));

    setHistory(list);
    if (list.length > 0) {
      setCode(list[list.length - 1].code);
    
      try {
        const ed = editorRef.current.editor;
        if (ed) {
          const model = ed.getModel();
          if (model && model.getValue() !== list[list.length - 1].code) {
            model.setValue(list[list.length - 1].code);
            editorRef.current.lastCode = list[list.length - 1].code;
          }
        }
      } catch (ignore) {}
    }
  }, [user]);

  const loadTestcases = useCallback(async () => {
    const ref = collection(db, "testcases/lab/testInputs");
    const snap = await getDocs(ref);
    setTestcases(snap.docs.map((d) => d.data()));
  }, []);
  
  const autoSaveTimer = useRef(null);

  const saveCode = useCallback(async () => {
    if (!user) return;

    const liveCode = editorRef.current.lastCode || code;
    if (!liveCode.trim()) return;

    try {
      const id = Date.now().toString();
      await setDoc(doc(db, `users/${user.uid}/code_saves/${id}`), {
        id,
        language,
        code: liveCode,
        time: new Date().toISOString(),
      });

     
      setCode(liveCode);
    } catch (err) {
      console.warn("Auto-save failed:", err);
    }
  }, [user, language, code]);

  useEffect(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);

    autoSaveTimer.current = setTimeout(() => {
      saveCode();
    }, 2000);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [saveCode]);

  
  const compile = useCallback(
    async (stdinValue) => {
      const liveCode = editorRef.current.lastCode || code;

      const payload = {
        language_id: languageMap[language],
        source_code: liveCode,
        stdin: stdinValue,
      };

      const res = await fetch(
        "https://judge0-ce.p.rapidapi.com/submissions?wait=true",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-rapidapi-key": process.env.REACT_APP_RAPIDAPI_KEY,
            "x-rapidapi-host": "judge0-ce.p.rapidapi.com",
          },
          body: JSON.stringify(payload),
        }
      );

      const json = await res.json();
      return json;
    },
    [language, code, languageMap]
  );

  
  const handleRun = useCallback(async () => {
    const liveCode = editorRef.current.lastCode || code;

    if (!liveCode.trim()) {
      setOutput("⚠️ Write code first!");
      return;
    }

    setLoading(true);
    setTab("output");
    setScore(null);

    try {
      if (!testMode) {
        const data = await compile(input);

        const errorMsg =
          (data.stderr && data.stderr.trim()) ||
          (data.compile_output && data.compile_output.trim()) ||
          (data.message && data.message.trim()) ||
          null;

        const finalOutput =
          (data.stdout && data.stdout.trim()) || errorMsg || "✅ Done";

        setOutput(finalOutput);
      } else {
        let correct = 0;
        for (const t of testcases) {
          const run = await compile(t.input);
          const out = (run.stdout || "").trim();
          if (out === (t.output || "").trim()) correct++;
        }

        setScore(`${correct}/${testcases.length} Passed ✅`);
        setOutput("🎯 Testcase results shown above");
      }
    } catch (err) {
      console.error("Run Error:", err);
      setOutput("❌ Error running code");
    }

    setLoading(false);
  }, [compile, input, testMode, testcases, code]);

  
  const handleAI = useCallback(async () => {
    const liveCode = editorRef.current.lastCode || code;

    setTab("ai");
    setOutput("🤖 AI thinking...");
    setLoading(true);

    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.REACT_APP_OPENAI_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are a helpful assistant. Fix errors and explain the code simply.",
            },
            {
              role: "user",
              content: `Language: ${language}\nCode:\n${liveCode}`,
            },
          ],
        }),
      });

      const data = await res.json();
      const msg = data?.choices?.[0]?.message?.content || "No response";

      setOutput(msg);
    } catch (err) {
      console.error("AI Error:", err);
      setOutput("⚠️ AI error");
    }

    setLoading(false);
  }, [language, code]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleRun();
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase?.() === "s") {
        e.preventDefault();
        saveCode();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleRun, saveCode]);

  
  const LangIcon = useCallback(({ value }) => {
    if (value === "python") return <PythonIcon fontSize="small" />;
    if (value === "java") return <DataObjectIcon fontSize="small" />;
    if (value === "cpp") return <CodeIcon fontSize="small" />;
    return <JavascriptIcon fontSize="small" />;
  }, []);

  
  const ContainerBox = ({ children }) => (
    <Box
      sx={{
        p: 2,
        minHeight: "100vh",
        bgcolor: "background.default",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {children}
    </Box>
  );
  return (
    <ThemeProvider theme={uiTheme}>
      <ContainerBox>
        {/* Top Bar */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            mb: 1.5,
          }}
        >
          <Button
            startIcon={<ArrowBackIcon />}
            variant="outlined"
            onClick={() => navigate(-1)}
          >
            Back
          </Button>

          <Typography variant="h5" sx={{ fontWeight: 700, ml: 1, flex: 1 }}>
            💻 EduBot Lab Compiler
          </Typography>

          {/* Layout toggles */}
          <Tooltip
            title={sideBySide ? "Stack panels vertically" : "Split panels side-by-side"}
          >
            <IconButton onClick={() => setSideBySide((v) => !v)}>
              <SplitscreenIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title={fullScreen ? "Exit full screen" : "Enter full screen"}>
            <IconButton onClick={() => setFullScreen((v) => !v)}>
              {fullScreen ? <FullscreenExitIcon /> : <FullscreenIcon />}
            </IconButton>
          </Tooltip>
        </Box>

        {/* Action Bar */}
        <Box
          sx={{
            position: "sticky",
            top: 8,
            zIndex: 3,
            background: "linear-gradient(90deg,#0b1624,#162232)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 2,
            p: 1,
            display: "flex",
            alignItems: "center",
            gap: 1,
            mb: 1.5,
          }}
        >
          {/* Theme Switch */}
          <ToggleButtonGroup
            value={editorTheme}
            exclusive
            onChange={(e, val) => val && setEditorTheme(val)}
            size="small"
          >
            {Object.keys(THEMES).map((t) => (
              <ToggleButton key={t} value={t}>
                {THEMES[t].label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          {/* Language Selector */}
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <Select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              startAdornment={
                <Box sx={{ pl: 1, pr: 1 }}>
                  <LangIcon value={language} />
                </Box>
              }
            >
              <MenuItem value="python">
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <LangIcon value="python" /> Python
                </Box>
              </MenuItem>

              <MenuItem value="java">
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <LangIcon value="java" /> Java
                </Box>
              </MenuItem>

              <MenuItem value="cpp">
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <LangIcon value="cpp" /> C/C++
                </Box>
              </MenuItem>
            </Select>
          </FormControl>

          <Divider
            orientation="vertical"
            flexItem
            sx={{ mx: 1, borderColor: "rgba(255,255,255,0.12)" }}
          />

          {/* Buttons */}
          <Button startIcon={<PlayArrowIcon />} variant="contained" onClick={handleRun}>
            Run (Ctrl/⌘+Enter)
          </Button>

          <Button startIcon={<SaveIcon />} variant="outlined" onClick={saveCode}>
            Save (Ctrl/⌘+S)
          </Button>

          <Button
            startIcon={<PsychologyIcon />}
            variant="contained"
            color="secondary"
            onClick={handleAI}
          >
            AI Explain
          </Button>

          <Button
            startIcon={<ScienceIcon />}
            color={testMode ? "success" : "info"}
            variant={testMode ? "contained" : "outlined"}
            onClick={() => setTestMode((v) => !v)}
          >
            {testMode ? "✅ Test Mode" : "🧪 Test Mode"}
          </Button>

          <Button
            startIcon={<RestartAltIcon />}
            variant="outlined"
            color="warning"
            onClick={() => {
              setCode("");
              editorRef.current.lastCode = "";
              const model = editorRef.current.editor?.getModel();
              if (model) model.setValue("");
            }}
          >
            Reset
          </Button>

          <Button
            startIcon={<HistoryIcon />}
            variant="outlined"
            onClick={() => setHistoryOpen(true)}
          >
            History
          </Button>

          {score && (
            <Chip
              label={`Score: ${score}`}
              color="success"
              variant="filled"
              sx={{ ml: "auto", fontWeight: 700 }}
            />
          )}
        </Box>

        {/* Main Split Area */}
        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            position: "relative",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 2,
            overflow: "hidden",
            ...(fullScreen && {
              position: "fixed",
              inset: 8,
              zIndex: 5,
              background: "background.paper",
            }),
          }}
        >
          {/* SIDE BY SIDE MODE */}
          {sideBySide ? (
            <Box sx={{ height: "100%", display: "flex", minHeight: 420 }}>
              {/* Editor */}
              <Box
                sx={{
                  width: left,
                  minWidth: 280,
                  maxWidth: "80%",
                  borderRight: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <Editor
                  onMount={handleEditorDidMount}
                  defaultValue={code}
                  height="calc(100vh - 260px)"
                  language={language}
                  theme={THEMES[editorTheme].name}
                  onChange={handleEditorChange}
                  options={{
                    fontSize: 15,
                    minimap: { enabled: false },
                    tabSize: 2,
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                  }}
                />
              </Box>

              {/* Dragger */}
              <Box
                onMouseDown={start}
                sx={{
                  width: 6,
                  cursor: "col-resize",
                  background:
                    "linear-gradient(to right, transparent, rgba(255,255,255,0.06), transparent)",
                  "&:hover": { background: "rgba(255,255,255,0.12)" },
                }}
              />

              {/* Right Panel */}
              <Box sx={{ flex: 1, minWidth: 280, display: "flex", flexDirection: "column" }}>
                <Tabs
                  value={tab}
                  onChange={(_, v) => setTab(v)}
                  variant="fullWidth"
                  sx={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
                >
                  <Tab icon={<InputIcon />} value="input" label="Input" />
                  <Tab icon={<TerminalIcon />} value="output" label="Output" />
                  <Tab icon={<SmartToyIcon />} value="ai" label="AI Explain" />
                </Tabs>

                <Box sx={{ p: 2, flex: 1, overflow: "auto" }}>
                  {/* INPUT */}
                  {tab === "input" && (
                    <TextField
                      label="STDIN"
                      fullWidth
                      multiline
                      minRows={6}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      sx={{ bgcolor: "#0f1b2c", borderRadius: 2 }}
                    />
                  )}

                  {/* OUTPUT */}
                  {tab === "output" && (
                    <Box
                      sx={{
                        bgcolor: "#08121f",
                        borderRadius: 2,
                        p: 2,
                        minHeight: 180,
                        fontFamily: "monospace",
                        whiteSpace: "pre-wrap",
                        overflowY: "auto",
                        height: "100%",
                      }}
                    >
                      {loading ? (
                        <CircularProgress />
                      ) : (
                        <pre
                          style={{
                            margin: 0,
                            fontFamily: "inherit",
                            color:
                              output?.toLowerCase().includes("error") ||
                              output?.toLowerCase().includes("exception") ||
                              output?.toLowerCase().includes("failed")
                                ? "#ff6b6b"
                                : "#8ad0ff",
                          }}
                        >
                          {output}
                        </pre>
                      )}
                    </Box>
                  )}

                  {/* AI PANEL */}
                  {tab === "ai" && (
                    <Box
                      sx={{
                        bgcolor: "#0e1a2a",
                        borderRadius: 2,
                        p: 2,
                        color: "#e7f6ff",
                        whiteSpace: "pre-wrap",
                        overflowY: "auto",
                        height: "100%",
                      }}
                    >
                      {loading ? (
                        <CircularProgress />
                      ) : (
                        <pre style={{ margin: 0, fontFamily: "inherit" }}>{output}</pre>
                      )}
                    </Box>
                  )}
                </Box>
              </Box>
            </Box>
          ) : (
           
            <Box
              sx={{
                height: "100%",
                display: "grid",
                gridTemplateRows: "minmax(280px,1fr) 6px minmax(220px,1fr)",
              }}
            >
              <Box sx={{ overflow: "hidden" }}>
                <Editor
                  onMount={handleEditorDidMount}
                  defaultValue={code}
                  height="calc(50vh - 120px)"
                  language={language}
                  theme={THEMES[editorTheme].name}
                  onChange={handleEditorChange}
                  options={{
                    fontSize: 15,
                    minimap: { enabled: false },
                    tabSize: 2,
                    automaticLayout: true,
                  }}
                />
              </Box>

              <Box
                onClick={() => setLeft((w) => (w > 500 ? 380 : 760))}
                sx={{
                  height: 6,
                  cursor: "row-resize",
                  background:
                    "linear-gradient(to bottom, transparent, rgba(255,255,255,0.06), transparent)",
                }}
              />

              {/* Tabs */}
              <Box sx={{ display: "flex", flexDirection: "column", minHeight: 240 }}>
                <Tabs
                  value={tab}
                  onChange={(_, v) => setTab(v)}
                  variant="fullWidth"
                  sx={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}
                >
                  <Tab icon={<InputIcon />} value="input" label="Input" />
                  <Tab icon={<TerminalIcon />} value="output" label="Output" />
                  <Tab icon={<SmartToyIcon />} value="ai" label="AI Explain" />
                </Tabs>

                <Box sx={{ p: 2, flex: 1, overflow: "auto" }}>
                  {/* INPUT */}
                  {tab === "input" && (
                    <TextField
                      fullWidth
                      multiline
                      minRows={6}
                      label="STDIN"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      sx={{ bgcolor: "#0f1b2c", borderRadius: 2 }}
                    />
                  )}

                  {/* OUTPUT */}
                  {tab === "output" && (
                    <Box
                      sx={{
                        bgcolor: "#08121f",
                        borderRadius: 2,
                        p: 2,
                        minHeight: 180,
                        whiteSpace: "pre-wrap",
                        overflowY: "auto",
                        height: "100%",
                        fontFamily: "monospace",
                      }}
                    >
                      {loading ? (
                        <CircularProgress />
                      ) : (
                        <pre
                          style={{
                            margin: 0,
                            fontFamily: "inherit",
                            color:
                              output?.toLowerCase().includes("error") ||
                              output?.toLowerCase().includes("exception") ||
                              output?.toLowerCase().includes("failed")
                                ? "#ff6b6b"
                                : "#8ad0ff",
                          }}
                        >
                          {output}
                        </pre>
                      )}
                    </Box>
                  )}

                  {/* AI */}
                  {tab === "ai" && (
                    <Box
                      sx={{
                        bgcolor: "#0e1a2a",
                        borderRadius: 2,
                        p: 2,
                        color: "#e7f6ff",
                        whiteSpace: "pre-wrap",
                        overflowY: "auto",
                        height: "100%",
                      }}
                    >
                      {loading ? (
                        <CircularProgress />
                      ) : (
                        <pre style={{ margin: 0, fontFamily: "inherit" }}>{output}</pre>
                      )}
                    </Box>
                  )}
                </Box>
              </Box>
            </Box>
          )}
        </Box>

        {/* History Modal */}
        <Dialog
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Saved Codes</DialogTitle>
          <DialogContent dividers>
            <List>
              {history.map((h) => (
                <ListItem
                  button
                  key={h.id}
                  onClick={() => {
                    setCode(h.code);
                    editorRef.current.lastCode = h.code;

                    const model = editorRef.current.editor?.getModel();
                    if (model) model.setValue(h.code);

                    setHistoryOpen(false);
                  }}
                >
                  <ListItemText
                    primary={`${(h.language || "").toUpperCase()} • ${new Date(
                      h.time
                    ).toLocaleString()}`}
                  />
                </ListItem>
              ))}
            </List>
          </DialogContent>

          <DialogActions>
            <Button onClick={() => setHistoryOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </ContainerBox>
    </ThemeProvider>
  );
}
