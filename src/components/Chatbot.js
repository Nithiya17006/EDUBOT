
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Box,
  TextField,
  IconButton,
  Paper,
  Typography,
  CircularProgress,
  Tooltip,
  Fade,
  Chip,
  Divider,
  Switch,
  FormControlLabel,
  Snackbar,
  Alert,
  Zoom,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ReplayIcon from "@mui/icons-material/Replay";
import DeleteSweepIcon from "@mui/icons-material/DeleteSweep";
import SchoolIcon from "@mui/icons-material/School";
import ShieldIcon from "@mui/icons-material/Shield";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import MicIcon from "@mui/icons-material/Mic";
import StopCircleIcon from "@mui/icons-material/StopCircle";
import SouthIcon from "@mui/icons-material/South";


const fetchFileText = async (resource) => {
  try {
    if (!resource) return "";
    if (resource.contentText) return resource.contentText;

    if (resource.type === "txt" || resource.type === "docx" || resource.type === "pdf_text") {
      if (!resource.url) return "";
      const response = await fetch(resource.url);
      return await response.text();
    }
    return "";
  } catch (err) {
    console.error("Error fetching resource text:", err);
    return "";
  }
};

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}


function processBotText(text) {
  if (!text) return null;
  const paragraphs = text.split("\n\n").filter((str) => str.trim());
  return paragraphs.map((para, i) => (
    <Typography
      key={i}
      sx={{ fontSize: "1.03rem", color: "#0e1b2a", lineHeight: 1.7, mb: 1.1 }}
    >
      {para}
    </Typography>
  ));
}

function saveChatAsFile(messages) {
  const lines = messages.map(
    (m) => (m.sender === "user" ? "You: " : "EduBot: ") + m.text
  );
  const blob = new Blob([lines.join("\n\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const tempA = document.createElement("a");
  tempA.href = url;
  tempA.download = "edubot_chat_history.txt";
  document.body.appendChild(tempA);
  tempA.click();
  document.body.removeChild(tempA);
  URL.revokeObjectURL(url);
}

const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};


function Chatbot({ context, structure }) {
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem("edubot_chat_v2");
      return saved
        ? JSON.parse(saved)
        : [{ sender: "bot", text: "🤖 Hi! I’m EduBot. Ask me anything from this unit." }];
    } catch {
      return [{ sender: "bot", text: "🤖 Hi! I’m EduBot. Ask me anything from this unit." }];
    }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [fullContext, setFullContext] = useState("");
  const [open, setOpen] = useState(false);

  
  const [structureState, setStructureState] = useState(null);

 
  const [y, setY] = useState(() => window.innerHeight - 130);
  const dragging = useRef(false);
  const dragOffset = useRef(0);

 
  const [academicAssist, setAcademicAssist] = useState(true);
  const [snack, setSnack] = useState({ open: false, severity: "success", msg: "" });
  const [lastUserPrompt, setLastUserPrompt] = useState("");
  const [usingFallback, setUsingFallback] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const [ttsEnabled, setTtsEnabled] = useState(() => {
    try {
      const v = localStorage.getItem("edubot_tts");
      return v ? JSON.parse(v) : false;
    } catch {
      return false;
    }
  });
  const synthRef = useRef(typeof window !== "undefined" ? window.speechSynthesis : null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);


  const scrollBoxRef = useRef(null);
  const bottomRef = useRef(null);
  const [showJump, setShowJump] = useState(false);

  const quickChips = [
    "Summarize the key points.",
    "Give 5 practice questions.",
    "Explain like I’m 12.",
    "Common mistakes & how to avoid them.",
    "Real-world applications.",
  ];

 

  useEffect(() => {
    const handleResize = () => {
      setY((prevY) => clamp(prevY, 24, window.innerHeight - 90));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);


  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

 
  useEffect(() => {
    try {
      localStorage.setItem("edubot_chat_v2", JSON.stringify(messages));
    } catch {}
  }, [messages]);

  
  useEffect(() => {
    try {
      localStorage.setItem("edubot_tts", JSON.stringify(ttsEnabled));
    } catch {}
  }, [ttsEnabled]);

  useEffect(() => {
    const buildContext = async () => {
      let combinedText = "";
      try {
        let resources = [];
        if (!context) resources = [];
        else {
          try {
            resources = JSON.parse(context);
            if (!Array.isArray(resources)) resources = [];
          } catch {
            combinedText = String(context).slice(0, 3000);
            setFullContext(combinedText);
            return;
          }
        }

        for (let res of resources) {
          const text = await fetchFileText(res);
          if (text) combinedText += text + "\n\n";
          if (res.title) combinedText += `Title: ${res.title}\n\n`;
        }
      } catch (err) {
        console.error("Error building context:", err);
      }

      const maxLength = 3000;
      if (combinedText.length > maxLength) {
        combinedText = combinedText.substring(0, maxLength);
      }

      setFullContext(combinedText);
    };

    buildContext();
  }, [context]);

  useEffect(() => {
    if (!structure) {
      setStructureState(null);
      return;
    }
    try {
      const parsed = typeof structure === "string" ? JSON.parse(structure) : structure;
      
      setStructureState(parsed);
      console.debug("EduBot: parsed structure set.", parsed?.length || 0);
    } catch (e) {
      console.error("Chatbot: structure parse error", e);
      setStructureState(null);
    }
  }, [structure]);

  useEffect(() => {
    if (!scrollBoxRef.current || !bottomRef.current) return;
    const el = scrollBoxRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    if (nearBottom) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    } else {
      setShowJump(true);
    }
  }, [messages, loading]);

 
  useEffect(() => {
    const el = scrollBoxRef.current;
    if (!el) return;
    const onScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
      setShowJump(!atBottom);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const gatherSubjects = useCallback(() => {
    if (!structureState || !Array.isArray(structureState)) return [];
    const subjects = [];
    for (const dept of structureState) {
      if (!dept?.subjects) continue;
      for (const s of dept.subjects) {
        subjects.push({ department: dept.id, ...s });
      }
    }
    return subjects;
  }, [structureState]);

  const findSubject = useCallback((q) => {
    if (!q || !structureState) return null;
    const ql = q.toLowerCase();
    const subjects = gatherSubjects();
    return subjects.find((s) => s.id.toLowerCase() === ql || s.id.toLowerCase().includes(ql));
  }, [structureState, gatherSubjects]);

  const findModule = useCallback((subjObj, q) => {
    if (!subjObj || !q) return null;
    const ql = q.toLowerCase();
    const mods = subjObj.modules || [];
    return mods.find((m) => m.id.toLowerCase() === ql || m.id.toLowerCase().includes(ql));
  }, []);

  const findUnit = useCallback((modObj, q) => {
    if (!modObj || !q) return null;
    const ql = q.toLowerCase();
    const units = modObj.units || [];
    return units.find((u) => String(u.id).toLowerCase() === ql || String(u.id).toLowerCase().includes(ql));
  }, []);

  const listAllSubjects = useCallback(() => {
    const subjects = gatherSubjects();
    if (!subjects.length) return "No subjects found.";
   
    const byDept = {};
    for (const s of subjects) {
      if (!byDept[s.department]) byDept[s.department] = [];
      byDept[s.department].push(s.id);
    }
    let out = "Available subjects:\n";
    for (const dept of Object.keys(byDept)) {
      out += `\n${dept}:\n  - ${byDept[dept].join("\n  - ")}\n`;
    }
    return out.trim();
  }, [gatherSubjects]);

  const listModulesForSubject = useCallback((subjectName) => {
    const subj = findSubject(subjectName);
    if (!subj) return `I couldn't find subject "${subjectName}".`;
    const mods = subj.modules || [];
    if (!mods.length) return `No modules found for subject "${subj.id}".`;
    return `Modules in ${subj.id}:\n- ${mods.map((m) => m.id).join("\n- ")}`;
  }, [findSubject]);

  const listUnitsForSubjectModule = useCallback((subjectName, moduleName) => {
    const subj = findSubject(subjectName);
    if (!subj) return `I couldn't find subject "${subjectName}".`;
    const mod = findModule(subj, moduleName);
    if (!mod) return `I couldn't find module "${moduleName}" in subject "${subj.id}".`;
    const units = (mod.units || []).map((u) => String(u.id));
    if (!units.length) return `No units found in module "${mod.id}".`;
    return `Units in ${subj.id} → ${mod.id}:\n- ${units.join("\n- ")}`;
  }, [findSubject, findModule]);

  const listResourcesForPath = useCallback((subjectName, moduleName, unitName) => {
    const subj = findSubject(subjectName);
    if (!subj) return `I couldn't find subject "${subjectName}".`;
    const mod = findModule(subj, moduleName);
    if (!mod) return `I couldn't find module "${moduleName}" in subject "${subj.id}".`;
    const unit = findUnit(mod, unitName);
    if (!unit) return `I couldn't find unit "${unitName}" in module "${mod.id}".`;
    const resources = unit.resources || [];
    if (!resources.length) return `No resources uploaded for ${subj.id} → ${mod.id} → ${unit.id}.`;
    const titles = resources.map((r, i) => `${i + 1}. ${r.title || "(untitled)"} (${r.type || "link"})`);
    return `Resources for ${subj.id} → ${mod.id} → ${unit.id}:\n${titles.join("\n")}`;
  }, [findSubject, findModule, findUnit]);

  const listAllResources = useCallback(() => {
    if (!structureState) return "No materials found.";
    const lines = [];
    for (const dept of structureState) {
      for (const subj of (dept.subjects || [])) {
        for (const mod of (subj.modules || [])) {
          for (const unit of (mod.units || [])) {
            const resources = unit.resources || [];
            for (const r of resources) {
              lines.push(`${dept.id} / ${subj.id} / ${mod.id} / ${unit.id} → ${r.title || "(untitled)"} (${r.type || "link"})`);
            }
          }
        }
      }
    }
    if (!lines.length) return "No resources found in the system.";
    return `All resources:\n- ${lines.join("\n- ")}`;
  }, [structureState]);

 
  const detectStructureIntent = useCallback((text) => {
    if (!text) return null;
    const t = text.toLowerCase();

  
    if (/\b(subjects|what subjects|list subjects|available subjects)\b/.test(t)) {
      return { type: "list_subjects" };
    }
    if (/\b(all resources|list resources|show resources|what resources)\b/.test(t) && !/\b(module|unit)\b/.test(t)) {
      return { type: "list_all_resources" };
    }

    if (/\bmodules?\b/.test(t)) {
    
      const subjects = gatherSubjects();
      for (const s of subjects) {
        if (t.includes(s.id.toLowerCase())) {
          return { type: "list_modules", subject: s.id };
        }
      }
    
      return { type: "ask_subject_for_modules" };
    }

  
    if (/\bunits?\b|\btopics?\b|\btopics in\b/.test(t)) {
     
      const subjects = gatherSubjects();
      for (const s of subjects) {
        if (t.includes(s.id.toLowerCase())) {
        
          const mods = s.modules || [];
          for (const m of mods) {
            if (t.includes(m.id.toLowerCase())) {
              return { type: "list_units", subject: s.id, module: m.id };
            }
          }
          
          return { type: "ask_module_for_units", subject: s.id };
        }
      }
      return { type: "ask_subject_for_units" };
    }

    if (/\b(resource|resources|notes|materials|what notes|show notes)\b/.test(t)) {
      const subjects = gatherSubjects();
      for (const s of subjects) {
        if (t.includes(s.id.toLowerCase())) {
          const mods = s.modules || [];
          for (const m of mods) {
            if (t.includes(m.id.toLowerCase())) {
              const units = m.units || [];
              for (const u of units) {
                if (t.includes(String(u.id).toLowerCase())) {
                  return { type: "list_resources", subject: s.id, module: m.id, unit: u.id };
                }
              }
              return { type: "ask_unit_for_resources", subject: s.id, module: m.id };
            }
          }
          return { type: "ask_module_for_resources", subject: s.id };
        }
      }
      return { type: "ask_subject_for_resources" };
    }

    return null;
  }, [structureState, gatherSubjects]);

  const handleStructureQuery = useCallback((userText) => {
    if (!structureState) return null;
    const intent = detectStructureIntent(userText);
    if (!intent) return null;

    switch (intent.type) {
      case "list_subjects":
        return listAllSubjects();
      case "list_all_resources":
        return listAllResources();
      case "list_modules":
        return listModulesForSubject(intent.subject);
      case "ask_subject_for_modules":
        return "Which subject would you like the modules for? Please name the subject (e.g., 'Operating System').";
      case "list_units":
        return listUnitsForSubjectModule(intent.subject, intent.module);
      case "ask_module_for_units":
        return `Which module in ${intent.subject} do you mean? Available modules: ${(findSubject(intent.subject)?.modules || []).map(m => m.id).join(", ")}`;
      case "ask_subject_for_units":
        return "Which subject do you want units for? Please tell me the subject name.";
      case "list_resources":
        return listResourcesForPath(intent.subject, intent.module, intent.unit);
      case "ask_unit_for_resources":
        return `Which unit in ${intent.subject} → ${intent.module} would you like resources for? Available units: ${(findModule(findSubject(intent.subject), intent.module)?.units || []).map(u => u.id).join(", ")}`;
      case "ask_module_for_resources":
        return `Which module in ${intent.subject} would you like resources for? Available modules: ${(findSubject(intent.subject)?.modules || []).map(m => m.id).join(", ")}`;
      case "ask_subject_for_resources":
        return "Which subject would you like resources for? Please tell me the subject name.";
      default:
        return null;
    }
  }, [
    structureState,
    detectStructureIntent,
    listAllSubjects,
    listAllResources,
    listModulesForSubject,
    listUnitsForSubjectModule,
    listResourcesForPath,
    findSubject,
    findModule,
  ]);

 

  const buildPrompt = (question, contextToSend) => {
    let structureText = "";
    if (structureState && Array.isArray(structureState) && structureState.length > 0) {
      for (const dept of structureState) {
        structureText += `Department: ${dept.id}\n`;
        if (!dept.subjects) continue;
        for (const subj of dept.subjects) {
          structureText += `  Subject: ${subj.id}\n`;
          const mods = subj.modules || [];
          for (const m of mods) {
            structureText += `    Module: ${m.id}\n`;
            const units = m.units || [];
            for (const u of units) {
              structureText += `      Unit: ${u.id}\n`;
              const res = u.resources || [];
              for (const r of res) {
                structureText += `        Resource: ${r.title || "(untitled)"} (${r.type || "link"})\n`;
              }
            }
          }
        }
      }
    }

    if (academicAssist) {
      return `
You are EduBot — an academic-only AI tutor.

You have two information sources:
1) A structured index of the course materials (subjects, modules, units, resources) — use this to answer any question about available subjects, modules, units, and uploaded resources.
Structure:
${structureText || "(no structure provided)"}

2) Study material text snippets (only from selected unit), used to answer academic questions. 
Study material (shortened):
${contextToSend || "(no study material provided)"}

RULES:
- If the user's question is about what materials exist (subjects / modules / units / resource titles), answer using the STRUCTURE above and do NOT hallucinate.
- For academic/explanatory questions, prefer the study material. If the study material does not fully answer, you may use general, well-known academic knowledge *only* if the topic is academic (CS, engineering, math, science).
- If the question is unrelated to academics, reply exactly: "I can help only with educational or academic topics."

Question: ${question}

Answer concisely and clearly.
      `.trim();
    }

    return `
You are EduBot, a helpful AI tutor.

Use ONLY the following study material to answer the question. If the answer is not in the material, reply "I don’t have sufficient information." and do not make up answers.

STRUCTURE:
${structureText || "(none)"}

Study material:
${contextToSend}

Question:
${question}
    `.trim();
  };

  const callGemini = async (prompt) => {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.REACT_APP_GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }],
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("API error response:", response.status, errorText);
      throw new Error(`API returned status ${response.status}`);
    }

    const data = await response.json();
    return data;
  };

  const speak = useCallback((text) => {
    try {
      if (!ttsEnabled || !synthRef.current || !text) return;
      if (synthRef.current.speaking) synthRef.current.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.lang = "en-US";
      synthRef.current.speak(utter);
    } catch {
      
    }
  }, [ttsEnabled]);

  const detectGreeting = (text) => {
  if (!text) return null;
  const t = text.toLowerCase();

  const greetings = [
    "hi", "hello", "hey", "hii", "hai", "yo", "good morning", 
    "good afternoon", "good evening", "what’s up", "sup"
  ];

  const botQueries = [
    "who are you", "what can you do", "tell me about you", 
    "what is your name", "about chatbot", "what is edubot",
    "are you ai", "introduce yourself"
  ];

  if (greetings.some(g => t.includes(g))) {
    return "👋 Hi! I'm **EduBot**, your academic assistant. I help you explore subjects, modules, units, and also explain your study materials. Ask me anything — I'm here to help!";
  }

  if (botQueries.some(q => t.includes(q))) {
    return "🤖 I'm **EduBot**, an AI-powered academic chatbot. I assist with:\n\n• Subject/module/unit lookup\n• Study material explanations\n• Summaries & key points\n• Practice questions\n• Clarifying doubts\n\nHow can I assist you today?";
  }

  return null;
};


  const sendMessageInternal = useCallback(async (userText) => {
    const newMessages = [...messages, { sender: "user", text: userText }];
    setMessages(newMessages);
    setLastUserPrompt(userText);
    setLoading(true);
    setUsingFallback(false);

    try {
      const structAnswer = handleStructureQuery(userText);
const greet = detectGreeting(userText);
if (greet) {
  const withBot = [...newMessages, { sender: "bot", text: greet }];
  setMessages(withBot);
  speak(greet);
  setLoading(false);
  return;
}

      if (structAnswer) {
        const withBot = [...newMessages, { sender: "bot", text: structAnswer }];
        setMessages(withBot);
        speak(structAnswer);
        setLoading(false);
        return;
      }

      let contextToSend = fullContext;
      if (!contextToSend || contextToSend.trim().length < 20) {
        contextToSend = "⚠️ No study material available for this unit.";
      }

      const prompt = buildPrompt(userText, contextToSend);
      const data = await callGemini(prompt);
      console.log("DEBUG: AI API response:", data);

      let reply = "⚠️ Sorry, I couldn’t find an answer. Try again.";

      if (data?.candidates?.length > 0) {
        const candidate = data.candidates[0];
        reply =
          candidate?.content?.parts?.[0]?.text ||
          candidate?.output ||
          JSON.stringify(candidate.content) ||
          reply;
      } else if (data?.error?.message) {
        reply = `⚠️ API Error: ${data.error.message}`;
      }

      if (academicAssist && (!fullContext || fullContext.trim().length < 20)) {
        setUsingFallback(true);
      }

      const withBot = [...newMessages, { sender: "bot", text: reply }];
      setMessages(withBot);
      speak(reply);
    } catch (err) {
  console.error("Error sending message:", err);

  setSnack({
    open: true,
    severity: "error",
    msg: "Unable to reach AI service. Please check your internet or try again shortly.",
  });

  const friendlyError = 
    "🔌 **Connection Issue**\nEduBot couldn’t reach the AI service right now.\nPlease check your connection or try again in a moment.";

  const withErr = [...newMessages, { sender: "bot", text: friendlyError }];
  setMessages(withErr);
  speak("Connection issue. Please try again.");
}
 finally {
      setLoading(false);
    }
  }, [messages, handleStructureQuery, fullContext, academicAssist, speak]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    await sendMessageInternal(input.trim());
    setInput("");
  };

  const regenerate = async () => {
    if (!lastUserPrompt) {
      setSnack({ open: true, severity: "info", msg: "Ask something first." });
      return;
    }
    await sendMessageInternal(lastUserPrompt);
  };


  const startListening = useCallback(() => {
    try {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setSnack({
          open: true,
          severity: "warning",
          msg: "Voice input not supported in this browser.",
        });
        return;
      }
      const recog = new SpeechRecognition();
      recognitionRef.current = recog;
      recog.lang = "en-US";
      recog.continuous = true;
      recog.interimResults = true;

      recog.onresult = (e) => {
        let final = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const transcript = e.results[i][0].transcript;
          if (e.results[i].isFinal) final += transcript + " ";
        }
        if (final) setInput((prev) => (prev ? prev + " " + final : final));
      };
      recog.onend = () => setListening(false);
      recog.onerror = () => setListening(false);

      recog.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    setListening(false);
  }, []);


  const iconHeight = 70;
  const chatHeight = 700;
  const dragBounds = () => ({
    min: 12,
    max: window.innerHeight - (open ? chatHeight : iconHeight) - 12,
  });

  const handleDragStart = (clientY) => {
    dragging.current = true;
    dragOffset.current = clientY - y;
    document.body.style.userSelect = "none";
  };

  const handleDrag = (clientY) => {
    if (!dragging.current) return;
    const { min, max } = dragBounds();
    setY(clamp(clientY - dragOffset.current, min, max));
  };

  const stopDrag = () => {
    dragging.current = false;
    document.body.style.userSelect = "";
  };

  useEffect(() => {
    const mouseMove = (e) => dragging.current && handleDrag(e.clientY);
    const touchMove = (e) => dragging.current && handleDrag(e.touches[0].clientY);
    const stop = () => stopDrag();
    window.addEventListener("mousemove", mouseMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchmove", touchMove, { passive: false });
    window.addEventListener("touchend", stop);
    return () => {
      window.removeEventListener("mousemove", mouseMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", stop);
    };
  }, [open, y]);


  const copyLastBot = async () => {
    const lastBot = [...messages].reverse().find((m) => m.sender === "bot");
    if (!lastBot) {
      setSnack({ open: true, severity: "info", msg: "No bot message to copy." });
      return;
    }
    const ok = await copyToClipboard(lastBot.text);
    setSnack({
      open: true,
      severity: ok ? "success" : "error",
      msg: ok ? "Copied!" : "Copy failed",
    });
  };

  const clearChat = () => {
    setMessages([{ sender: "bot", text: "🧹 Chat cleared. How can I help now?" }]);
    setLastUserPrompt("");
    setUsingFallback(false);
    try {
      localStorage.removeItem("edubot_chat_v2");
    } catch {}
    try {
      synthRef.current?.cancel();
    } catch {}
  };

  const sendQuick = (q) => {
    setInput("");
    sendMessageInternal(q);
  };

  const jumpToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowJump(false);
  };

  const toggleTTS = () => {
    const next = !ttsEnabled;
    setTtsEnabled(next);
    if (!next) {
      try {
        synthRef.current?.cancel();
      } catch {}
    }
  };

 
  const contrastFix = {
    color: "#0d1b2a",
    "& .MuiTypography-root": { color: "#0d1b2a" },
    "& a": { color: "#0b5ed7", textDecoration: "underline" },
    "& .MuiChip-label": { color: "#0d1b2a" },
    "& .MuiTooltip-tooltip": { color: "#0d1b2a" },
  };

  return (
    <>
      {!open && (
        <Fade in>
          <Tooltip title="Ask AI (EduBot)" placement="left">
            <IconButton
              onClick={() => setOpen(true)}
              color="primary"
              sx={{
                position: "fixed",
                top: y,
                right: 32,
                zIndex: 1400,
                bgcolor: "#232949",
                boxShadow: "0 6px 18px #78ccfa33",
                width: iconHeight,
                height: iconHeight,
                borderRadius: "50%",
                "&:hover": {
                  bgcolor: "#78ccfa",
                  color: "#232949",
                  boxShadow: "0 0 20px #78ccfa",
                },
                border: "2.5px solid #78ccfa",
                cursor: "grab",
              }}
              onMouseDown={(e) => handleDragStart(e.clientY)}
              onTouchStart={(e) => handleDragStart(e.touches[0].clientY)}
            >
              <SmartToyIcon sx={{ fontSize: 38, color: "#ffffff" }} />
            </IconButton>
          </Tooltip>
        </Fade>
      )}

      <Fade in={open}>
        <Box
          sx={{
            position: "fixed",
            top: y,
            right: 32,
            zIndex: 1450,
            width: 520,
            maxWidth: "98vw",
            borderRadius: 4,
            background: "#e9f1fd",
            boxShadow: "0 12px 54px #7cc0fa29",
            display: open ? "flex" : "none",
            flexDirection: "column",
          }}
        >
          <Paper
            elevation={15}
            sx={{
              background: "transparent",
              height: chatHeight,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
           
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap", 
                rowGap: 1,
                bgcolor: "#2346c0",
                color: "#fff",
                px: 2.2,
                minHeight: 64, 
                borderTopLeftRadius: 18,
                borderTopRightRadius: 18,
                borderBottom: "2.5px solid #78ccfa",
                justifyContent: "space-between",
                cursor: "grab",
                userSelect: "none",
                gap: 1.2,
              }}
              onMouseDown={(e) => handleDragStart(e.clientY)}
              onTouchStart={(e) => handleDragStart(e.touches[0].clientY)}
            >
              <Box
                display="flex"
                alignItems="center"
                gap={1.2}
                sx={{ minWidth: 0, flex: 1 }}
              >
                <SmartToyIcon sx={{ fontSize: 28, color: "#78ccfa", flexShrink: 0 }} />
                <Typography
                  sx={{
                    fontWeight: 700,
                    fontSize: 18,
                    color: "#ffffff",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  EduBot AI Chat
                </Typography>
                <Chip
                  size="small"
                  icon={isOnline ? <CheckCircleIcon /> : <ErrorOutlineIcon />}
                  label={isOnline ? "Online" : "Offline"}
                  sx={{
                    ml: 0.5,
                    bgcolor: isOnline ? "#1fbf8c" : "#d9534f",
                    color: "#fff",
                    "& .MuiChip-icon": { color: "#fff !important" },
                    height: 24,
                  }}
                />
              </Box>

              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 0.5,
                  flexShrink: 0,
                }}
              >
                <Tooltip title={ttsEnabled ? "Turn off Read Aloud" : "Turn on Read Aloud"}>
                  <span>
                    <IconButton
                      aria-label="toggle tts"
                      size="small"
                      onClick={toggleTTS}
                      sx={{
                        p: 0.5,
                        bgcolor: "#ffffff22",
                        "&:hover": { bgcolor: "#ffffff33" },
                      }}
                    >
                      {ttsEnabled ? (
                        <VolumeUpIcon fontSize="small" sx={{ color: "#fff" }} />
                      ) : (
                        <VolumeOffIcon fontSize="small" sx={{ color: "#fff" }} />
                      )}
                    </IconButton>
                  </span>
                </Tooltip>

                <Tooltip title={listening ? "Stop voice input" : "Voice input"}>
                  <span>
                    <IconButton
                      aria-label="voice input"
                      size="small"
                      onClick={listening ? stopListening : startListening}
                      sx={{
                        p: 0.5,
                        bgcolor: listening ? "#ffdede" : "#ffffff22",
                        "&:hover": { bgcolor: listening ? "#ffc9c9" : "#ffffff33" },
                      }}
                    >
                      {listening ? (
                        <StopCircleIcon fontSize="small" sx={{ color: "#c62828" }} />
                      ) : (
                        <MicIcon fontSize="small" sx={{ color: "#fff" }} />
                      )}
                    </IconButton>
                  </span>
                </Tooltip>

                <Tooltip title="Download chat">
                  <span>
                    <IconButton
                      aria-label="download chat"
                      size="small"
                      onClick={() => saveChatAsFile(messages)}
                      sx={{
                        p: 0.5,
                        bgcolor: "#ffffff22",
                        "&:hover": { bgcolor: "#ffffff33" },
                      }}
                    >
                      <DownloadIcon fontSize="small" sx={{ color: "#fff" }} />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Regenerate last answer">
                  <span>
                    <IconButton
                      aria-label="regenerate"
                      size="small"
                      onClick={regenerate}
                      sx={{
                        p: 0.5,
                        bgcolor: "#ffffff22",
                        "&:hover": { bgcolor: "#ffffff33" },
                      }}
                    >
                      <ReplayIcon fontSize="small" sx={{ color: "#fff" }} />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Copy last bot reply">
                  <span>
                    <IconButton
                      aria-label="copy last reply"
                      size="small"
                      onClick={copyLastBot}
                      sx={{
                        p: 0.5,
                        bgcolor: "#ffffff22",
                        "&:hover": { bgcolor: "#ffffff33" },
                      }}
                    >
                      <ContentCopyIcon fontSize="small" sx={{ color: "#fff" }} />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Clear chat">
                  <span>
                    <IconButton
                      aria-label="clear chat"
                      size="small"
                      onClick={clearChat}
                      sx={{
                        p: 0.5,
                        bgcolor: "#ffffff22",
                        "&:hover": { bgcolor: "#ffffff33" },
                      }}
                    >
                      <DeleteSweepIcon fontSize="small" sx={{ color: "#fff" }} />
                    </IconButton>
                  </span>
                </Tooltip>
                <IconButton
                  aria-label="close chat"
                  edge="end"
                  size="small"
                  onClick={() => setOpen(false)}
                  sx={{ ml: 0.5, p: 0.5, bgcolor: "#5269d2", "&:hover": { bgcolor: "#222c4c" } }}
                >
                  <CloseIcon fontSize="small" sx={{ color: "#fff" }} />
                </IconButton>
              </Box>
            </Box>

           
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                px: 2,
                py: 1,
                bgcolor: "#eef5ff",
                borderBottom: "1px solid #d7e7ff",
              }}
            >
              <SchoolIcon sx={{ color: "#2346c0" }} />
              <Typography sx={{ fontWeight: 600, color: "#2346c0" }}>
                Answer Mode:
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={academicAssist}
                    onChange={(e) => setAcademicAssist(e.target.checked)}
                    size="small"
                  />
                }
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    {academicAssist ? (
                      <>
                        <Typography sx={{ color: "#0a3f7a", fontWeight: 600 }}>
                          Academic Assist
                        </Typography>
                        <Tooltip title="Uses study material first; if not enough, uses academic knowledge only.">
                          <ShieldIcon fontSize="small" sx={{ color: "#0a3f7a" }} />
                        </Tooltip>
                      </>
                    ) : (
                      <>
                        <Typography sx={{ color: "#7a102f", fontWeight: 700 }}>
                          Strict: Study Material Only
                        </Typography>
                        <Tooltip title='If answer not in unit, replies "I don’t have sufficient information."'>
                          <ShieldIcon fontSize="small" sx={{ color: "#7a102f" }} />
                        </Tooltip>
                      </>
                    )}
                  </Box>
                }
                sx={{ ml: 1 }}
              />
            </Box>

            {usingFallback && academicAssist && (
              <Box
                sx={{
                  px: 2,
                  py: 0.75,
                  bgcolor: "#fffceb",
                  borderBottom: "1px solid #ffe9a7",
                  ...contrastFix,
                }}
              >
                <Typography variant="body2">
                  ℹ️ Study material was limited, so I used broader academic knowledge.
                </Typography>
              </Box>
            )}

         
            <Box sx={{ px: 2, pt: 1.25, pb: 0.75, bgcolor: "#f6faff" }}>
              <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                {quickChips.map((q) => (
                  <Chip
                    key={q}
                    label={q}
                    onClick={() => sendQuick(q)}
                    sx={{
                      bgcolor: "#e8f1ff",
                      borderColor: "#cfe2ff",
                      borderWidth: 1,
                      borderStyle: "solid",
                      "&:hover": { bgcolor: "#d9e9ff" },
                      ...contrastFix,
                    }}
                  />
                ))}
              </Box>
            </Box>

            <Divider />

          
            <Box
              ref={scrollBoxRef}
              sx={{
                position: "relative",
                flexGrow: 1,
                p: 2.4,
                pb: 1.4,
                background: "#f7fafe",
                overflowY: "auto",
                scrollbarWidth: "thin",
                "&::-webkit-scrollbar": {
                  width: 7,
                  backgroundColor: "#e3eefd",
                },
                "&::-webkit-scrollbar-thumb": {
                  background: "#acd8fa",
                  borderRadius: 10,
                },
              }}
            >
              {messages.map((msg, idx) => (
                <Box
                  key={idx}
                  sx={{
                    display: "flex",
                    justifyContent: msg.sender === "user" ? "flex-end" : "flex-start",
                    alignItems: "flex-start",
                    mb: 1.8,
                  }}
                >
                  <Box
                    sx={{
                      px: 2.2,
                      py: 1.3,
                      borderRadius: "18px",
                      maxWidth: "85%",
                      minWidth: "90px",
                      wordBreak: "break-word",
                      background:
                        msg.sender === "user"
                          ? "linear-gradient(90deg,#cfe2ff,#bfe8ff)"
                          : "linear-gradient(93deg,#ffffff,#eef7ff)",
                      ...contrastFix,
                      fontFamily:
                        "Inter, Roboto, system-ui, -apple-system, Segoe UI, Arial",
                      fontSize: "1rem",
                      boxShadow:
                        msg.sender === "user"
                          ? "0 2px 8px #bde0ed44"
                          : "0 2px 8px #c5e1fb22",
                      position: "relative",
                      "&:hover .copy-btn": { opacity: 1 }, 
                    }}
                  >
                    {msg.sender === "bot" ? (
                      processBotText(msg.text)
                    ) : (
                      <Typography sx={{ color: "#0d1b2a" }}>{msg.text}</Typography>
                    )}

                   
                    {msg.sender === "bot" && (
                      <Tooltip title="Copy">
                        <IconButton
                          className="copy-btn"
                          size="small"
                          onClick={async () => {
                            const ok = await copyToClipboard(msg.text);
                            setSnack({
                              open: true,
                              severity: ok ? "success" : "error",
                              msg: ok ? "Copied!" : "Copy failed",
                            });
                          }}
                          sx={{
                            position: "absolute",
                            top: 4,
                            right: 4,
                            width: 26,
                            height: 26,
                            opacity: 0,
                            transition: "opacity 0.15s ease",
                            bgcolor: "#ffffff",
                            "&:hover": { bgcolor: "#f2f7ff" },
                          }}
                        >
                          <ContentCopyIcon sx={{ fontSize: 16, color: "#17365c" }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Box>
              ))}

              
              {loading && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mt: 0.5 }}>
                  <CircularProgress size={16} />
                  <Typography sx={{ color: "#2a4663", fontSize: 13 }}>
                    EduBot is typing<span className="dots">…</span>
                  </Typography>
                </Box>
              )}

              <div ref={bottomRef} />
         
              <Zoom in={showJump}>
                <IconButton
                  onClick={jumpToBottom}
                  sx={{
                    position: "absolute",
                    right: 12,
                    bottom: 10,
                    bgcolor: "#e3f2ff",
                    boxShadow: 2,
                    "&:hover": { bgcolor: "#cde8ff" },
                  }}
                  size="small"
                >
                  <SouthIcon />
                </IconButton>
              </Zoom>
            </Box>

           
            <Box
              sx={{
                py: 1.3,
                px: 2,
                borderTop: "1.8px solid #2346c0",
                bgcolor: "#dde8fa",
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <TextField
                fullWidth
                size="small"
                variant="outlined"
                placeholder={listening ? "Listening… speak now" : "Ask something... (you can ask 'What subjects do we have?')"}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                autoComplete="off"
                sx={{
                  borderRadius: "12px",
                  background: "#ffffff",
                  "& .MuiInputBase-input": { color: "#0d1b2a", fontSize: "1.08rem" },
                }}
                disabled={loading}
                multiline
                minRows={1}
                maxRows={4}
              />
              <Tooltip title="Send">
                <span>
                  <IconButton
                    color="primary"
                    onClick={sendMessage}
                    disabled={loading || !isOnline}
                    sx={{
                      ml: 0.5,
                      borderRadius: 2,
                      bgcolor: loading || !isOnline ? "#9fbfe0" : "#78ccfa",
                      "&:hover": {
                        bgcolor: loading || !isOnline ? "#9fbfe0" : "#007ee5",
                      },
                    }}
                  >
                    <SendIcon />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          </Paper>
        </Box>
      </Fade>

      <Snackbar
        open={snack.open}
        autoHideDuration={2000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {snack.msg}
        </Alert>
      </Snackbar>
    </>
  );
}

export default Chatbot;
