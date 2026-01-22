import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  CardHeader,
  Avatar,
  Divider,
  ThemeProvider,
  createTheme,
  IconButton,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Tooltip,
  Stack,
  Chip,
  Menu,
  Switch,
  FormControlLabel,
  InputAdornment,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Badge,
  Skeleton,
  Fab,
} from "@mui/material";
import {
  collection,
  addDoc,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { useNavigate, Link } from "react-router-dom";

import PersonIcon from "@mui/icons-material/Person";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import SendIcon from "@mui/icons-material/Send";
import PushPinIcon from "@mui/icons-material/PushPin";
import SearchIcon from "@mui/icons-material/Search";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import ReplyIcon from "@mui/icons-material/Reply";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import FlagIcon from "@mui/icons-material/Flag";
import DeleteIcon from "@mui/icons-material/Delete";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import FavoriteIcon from "@mui/icons-material/Favorite";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import PollIcon from "@mui/icons-material/Poll";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import LabelIcon from "@mui/icons-material/Label";
import NotificationsIcon from "@mui/icons-material/Notifications";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";

function timeAgo(ts) {
  if (!ts) return "";
  let t = 0;
  try {
    t = ts?.toDate ? ts.toDate().getTime() : new Date(ts).getTime();
  } catch {
    t = Date.now();
  }
  const diff = Date.now() - t;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d`;
}

function useLocalTheme() {
  const [mode, setMode] = useState(() => localStorage.getItem("edubot-theme") || "dark");
  useEffect(() => localStorage.setItem("edubot-theme", mode), [mode]);
  return { mode, toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")) };
}

export default function Community() {
  const navigate = useNavigate();
  const [user] = useAuthState(auth);
  const themeCtrl = useLocalTheme();

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: themeCtrl.mode,
          ...(themeCtrl.mode === "dark"
            ? {
                background: { default: "#202b3a", paper: "rgba(33,42,64,0.86)" },
                primary: { main: "#78ccfa" },
                secondary: { main: "#ed62bf" },
                text: { primary: "#e7f6ff", secondary: "#bdbdbd" },
              }
            : {
                background: { default: "#f4f7ff", paper: "#ffffff" },
                primary: { main: "#2563eb" },
                secondary: { main: "#db2777" },
                text: { primary: "#0f172a", secondary: "#475569" },
              }),
        },
        typography: { fontFamily: "Montserrat, Roboto, Arial" },
        shape: { borderRadius: 12 },
      }),
    [themeCtrl.mode]
  );

  const [posts, setPosts] = useState([]);
  const [userProfiles, setUserProfiles] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [reactionsByPost, setReactionsByPost] = useState({});
  const [pollVotesByPost, setPollVotesByPost] = useState({});
  const [loading, setLoading] = useState(true);

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuPost, setMenuPost] = useState(null);
  const [newPostText, setNewPostText] = useState("");
  const [newPostTags, setNewPostTags] = useState("");
  const [isPoll, setIsPoll] = useState(false);
  const [pollOptionsInput, setPollOptionsInput] = useState("");
  const [commentText, setCommentText] = useState({});
  const [replyText, setReplyText] = useState({});
  const [rawSearch, setRawSearch] = useState(""); 
  const [search, setSearch] = useState(""); 
  const [dateFilter, setDateFilter] = useState("all");
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [tagFilter, setTagFilter] = useState(null);

 
  const STEP = 6; 
  const [visibleCount, setVisibleCount] = useState(STEP);
  const sentinelRef = useRef(null);
  const containerRef = useRef(null);

  const [showTop, setShowTop] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const prevNotifIdsRef = useRef(new Set());
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  useEffect(() => {
    const fetchCurrent = async () => {
      if (!user) {
        setCurrentUserProfile(null);
        return;
      }
      try {
        const ud = await getDoc(doc(db, "Users", user.uid));
        setCurrentUserProfile(ud.exists() ? ud.data() : null);
      } catch (err) {
        console.error("fetch current profile error", err);
      }
    };
    fetchCurrent();
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    const qNotifs = query(
      collection(db, "Users", user.uid, "notifications"),
      orderBy("timestamp", "desc")
    );
    const unsub = onSnapshot(
      qNotifs,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setNotifications(list);

        if (typeof window !== "undefined" && "Notification" in window) {
          const currentIds = new Set(list.map((n) => n.id));
          const prev = prevNotifIdsRef.current;
          list.forEach((n) => {
            if (!prev.has(n.id) && !n.read) {
              if (Notification.permission === "granted") {
                try {
                  const titleText =
                    n.kind && n.kind.includes("quiz")
                      ? n.title || "New Quiz Assigned"
                      : "New study material uploaded";
                  const bodyText = n.kind && n.kind.includes("quiz")
                    ? `${n.title || "Quiz"} • ${n.subject || ""} ${n.module ? " / " + n.module : ""}`
                    : `${n.title || "Resource"} — ${[n.subject, n.module, n.unit].filter(Boolean).join(" / ")}`;
                  new Notification(titleText, { body: bodyText });
                } catch {}
              }
            }
          });
          prevNotifIdsRef.current = currentIds;
        }
      },
      (err) => console.error("notifications snapshot error", err)
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    const qPosts = query(collection(db, "communityPosts"), orderBy("timestamp", "desc"));
    const unsubPosts = onSnapshot(
      qPosts,
      async (snap) => {
        const fetched = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPosts(fetched);
        setLoading(false);

        const userIds = [...new Set(fetched.map((p) => p.userId).filter(Boolean))];
        const profs = {};
        for (const uid of userIds) {
          try {
            const ud = await getDoc(doc(db, "Users", uid));
            if (ud.exists()) profs[uid] = ud.data();
          } catch (err) {
            console.error("profile fetch error", uid, err);
          }
        }
        setUserProfiles((prev) => ({ ...prev, ...profs }));

        fetched.forEach((p) => {
          onSnapshot(
            query(collection(db, "communityPosts", p.id, "comments"), orderBy("timestamp", "asc")),
            (csnap) => {
              setCommentsByPost((prev) => ({
                ...prev,
                [p.id]: csnap.docs.map((d) => ({ id: d.id, ...d.data() })),
              }));
              csnap.docs.forEach((d) => {
                const uid = d.data()?.userId;
                if (uid && !userProfiles[uid]) {
                  getDoc(doc(db, "Users", uid)).then((ud) => {
                    if (ud.exists()) setUserProfiles((prev) => ({ ...prev, [uid]: ud.data() }));
                  });
                }
              });
            }
          );

          onSnapshot(
            query(collection(db, "communityPosts", p.id, "reactions")),
            (rsnap) => {
              setReactionsByPost((prev) => ({
                ...prev,
                [p.id]: rsnap.docs.map((d) => ({ id: d.id, ...d.data() })),
              }));
            }
          );

          if (p.type === "poll") {
            onSnapshot(
              query(collection(db, "communityPosts", p.id, "pollVotes")),
              (vsnap) => {
                setPollVotesByPost((prev) => ({
                  ...prev,
                  [p.id]: vsnap.docs.map((d) => ({ id: d.id, ...d.data() })),
                }));
              }
            );
          }
        });
      },
      (err) => {
        console.error("posts snapshot error", err);
        setLoading(false);
      }
    );

    return () => {
      unsubPosts();
    };
  }, []);

  const availableTags = useMemo(() => {
    const s = new Set();
    posts.forEach((p) => (p.tags || []).forEach((t) => t && s.add(t)));
    return Array.from(s);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const now = Date.now();
    const cutoff =
      dateFilter === "7" ? now - 7 * 24 * 3600 * 1000 : dateFilter === "30" ? now - 30 * 24 * 3600 * 1000 : 0;

    const filtered = posts.filter((p) => {
      if (!p) return false;
      if (cutoff && p.timestamp?.toDate && p.timestamp.toDate().getTime() < cutoff) return false;
      if (tagFilter && !(p.tags || []).includes(tagFilter)) return false;
      if (!search) return true;
      const lc = ((p.content || "") + " " + (p.tags || []).join(" ")).toLowerCase();
      return lc.includes(search.toLowerCase());
    });

    filtered.sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      const ta = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : 0;
      const tb = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : 0;
      return tb - ta;
    });

    return filtered;
  }, [posts, search, dateFilter, tagFilter]);

  const trendingPosts = useMemo(() => {
    const scored = posts.map((p) => {
      const reac = reactionsByPost[p.id] || [];
      const comm = commentsByPost[p.id] || [];
      const score = reac.length + (comm.length * 0.8 || 0);
      return { ...p, __score: score, reactionsTotal: reac.length, commentsTotal: comm.length };
    });
    return scored.sort((a, b) => b.__score - a.__score).slice(0, 5);
  }, [posts, reactionsByPost, commentsByPost]);

  useEffect(() => {
    setVisibleCount(STEP);
    if (containerRef.current) {
    }
  }, [search, dateFilter, tagFilter]);

  useEffect(() => {
    const id = setTimeout(() => setSearch(rawSearch.trim()), 250);
    return () => clearTimeout(id);
  }, [rawSearch]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const onIntersect = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) => {
            const next = Math.min(prev + STEP, filteredPosts.length);
            return next;
          });
        }
      });
    };

    const io = new IntersectionObserver(onIntersect, {
      root: null,
      rootMargin: "400px 0px 0px 0px", 
      threshold: 0,
    });

    io.observe(el);
    return () => io.disconnect();
  }, [filteredPosts.length]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      setShowTop(y > 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const submitPost = async () => {
    if (!user) return alert("Please login to post.");
    const content = newPostText.trim();
    if (!content && !isPoll) return;
    try {
      const tags = newPostTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      if (isPoll) {
        const opts = pollOptionsInput
          .split(",")
          .map((o) => o.trim())
          .filter(Boolean)
          .slice(0, 6);
        if (opts.length < 2) return alert("Create a poll with at least 2 options (comma-separated).");

        await addDoc(collection(db, "communityPosts"), {
          userId: user.uid,
          content: content || "Poll",
          timestamp: serverTimestamp(),
          pinned: false,
          type: "poll",
          pollOptions: opts.map((o, i) => ({ id: String(i), text: o })),
          tags,
        });
      } else {
        await addDoc(collection(db, "communityPosts"), {
          userId: user.uid,
          content,
          timestamp: serverTimestamp(),
          pinned: false,
          type: "post",
          tags,
        });
      }

      setNewPostText("");
      setNewPostTags("");
      setIsPoll(false);
      setPollOptionsInput("");
    } catch (err) {
      console.error("submit post error", err);
      alert("Failed to create post.");
    }
  };

  const submitComment = async (postId, parentId = null) => {
    if (!user) return alert("Please login to comment.");
    const text = parentId ? (replyText[postId]?.[parentId] || "").trim() : (commentText[postId] || "").trim();
    if (!text) return;
    try {
      await addDoc(collection(db, "communityPosts", postId, "comments"), {
        userId: user.uid,
        content: text,
        timestamp: serverTimestamp(),
        parentId: parentId || null,
      });

      if (parentId) {
        setReplyText((prev) => {
          const copy = { ...(prev[postId] || {}) };
          delete copy[parentId];
          return { ...(prev || {}), [postId]: copy };
        });
      } else {
        setCommentText((prev) => ({ ...prev, [postId]: "" }));
      }
    } catch (err) {
      console.error("comment error", err);
      alert("Failed to comment.");
    }
  };

  const toggleReaction = async (postId, type) => {
    if (!user) return alert("Login to react.");
    try {
      const existing = (reactionsByPost[postId] || []).find((r) => r.userId === user.uid);
      if (existing) {
        if (existing.type === type) {
          await deleteDoc(doc(db, "communityPosts", postId, "reactions", existing.id));
        } else {
          await updateDoc(doc(db, "communityPosts", postId, "reactions", existing.id), { type });
        }
      } else {
        await addDoc(collection(db, "communityPosts", postId, "reactions"), {
          userId: user.uid,
          type,
          timestamp: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error("reaction error", err);
      alert("Failed to apply reaction.");
    }
  };

  const myVoteFor = (postId) => {
    const votes = pollVotesByPost[postId] || [];
    return votes.find((v) => v.userId === user?.uid) || null;
  };

  const pollResult = (post) => {
    const votes = pollVotesByPost[post.id] || [];
    const map = {};
    (post.pollOptions || []).forEach((o) => (map[o.id] = 0));
    votes.forEach((v) => {
      if (v.optionId && map[v.optionId] !== undefined) map[v.optionId] += 1;
    });
    const total = votes.length || 0;
    return { counts: map, total };
  };

  const votePoll = async (postId, optionId) => {
    if (!user) return alert("Login to vote.");
    try {
      const votes = pollVotesByPost[postId] || [];
      const myVote = votes.find((v) => v.userId === user.uid);
      if (myVote) {
        await updateDoc(doc(db, "communityPosts", postId, "pollVotes", myVote.id), { optionId });
      } else {
        await addDoc(collection(db, "communityPosts", postId, "pollVotes"), {
          userId: user.uid,
          optionId,
          timestamp: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error("vote error", err);
      alert("Failed to vote.");
    }
  };

  const togglePin = async (postId, currentPinned) => {
    if (currentUserProfile?.role !== "faculty") return alert("Only faculty can pin/unpin.");
    await updateDoc(doc(db, "communityPosts", postId), { pinned: !currentPinned });
  };

  const openMenu = (event, post) => {
    setMenuAnchor(event.currentTarget);
    setMenuPost(post);
  };
  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuPost(null);
  };
  const handleDelete = async () => {
    if (!menuPost) return;
    if (currentUserProfile?.role !== "faculty") return alert("Only faculty can delete posts.");
    try {
      await deleteDoc(doc(db, "communityPosts", menuPost.id));
      closeMenu();
    } catch (err) {
      console.error("delete post error", err);
      alert("Failed to delete.");
    }
  };
  const handleReport = async () => {
    if (!menuPost || !user) return;
    try {
      await addDoc(collection(db, "reports"), {
        postId: menuPost.id,
        reportedBy: user.uid,
        timestamp: serverTimestamp(),
      });
      alert("Post reported.");
      closeMenu();
    } catch (err) {
      console.error("report error", err);
      alert("Failed to report.");
    }
  };

  const nestedCommentsFor = (postId) => {
    const flat = commentsByPost[postId] || [];
    const parents = flat.filter((c) => !c.parentId);
    const replies = flat.filter((c) => c.parentId);
    const byParent = {};
    replies.forEach((r) => {
      if (!byParent[r.parentId]) byParent[r.parentId] = [];
      byParent[r.parentId].push(r);
    });
    return parents.map((p) => ({ ...p, replies: byParent[p.id] || [] }));
  };

  const renderAvatar = (uid) => {
    const prof = userProfiles[uid];
    if (prof?.photoURL) return <Avatar src={prof.photoURL} />;
    if (prof?.name) {
      const initials = prof.name
        .split(" ")
        .map((s) => s[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
      return <Avatar>{initials}</Avatar>;
    }
    return (
      <Avatar>
        <PersonIcon />
      </Avatar>
    );
  };

  const ReactionButton = ({ type, postId, IconComponent }) => {
    const arr = reactionsByPost[postId] || [];
    const counts = { like: 0, love: 0, insight: 0 };
    arr.forEach((r) => {
      if (r.type && counts[r.type] !== undefined) counts[r.type] += 1;
    });
    const my = arr.find((r) => r.userId === user?.uid);
    const active = my?.type === type;
    const count = counts[type] || 0;
    return (
      <Button
        size="small"
        variant="text"
        onClick={() => toggleReaction(postId, type)}
        sx={{ textTransform: "none", display: "flex", gap: 0.5, alignItems: "center" }}
        aria-pressed={active}
      >
        <IconComponent fontSize="small" color={active ? "primary" : "inherit"} />
        <Typography variant="caption" sx={{ ml: 0.5 }}>
          {count}
        </Typography>
      </Button>
    );
  };

  const markAllAsRead = async () => {
    if (!user || notifications.length === 0) return;
    try {
      const updates = notifications
        .filter((n) => !n.read)
        .map((n) => updateDoc(doc(db, "Users", user.uid, "notifications", n.id), { read: true }));
      await Promise.all(updates);
    } catch (e) {
      console.error("markAllAsRead error", e);
    }
  };

 const openNotifLink = async (n) => {
  if (!n || !user) return;

  // 🔥 Delete notification AFTER opening
  try {
    await deleteDoc(doc(db, "Users", user.uid, "notifications", n.id));
  } catch (e) {
    console.error("Failed to delete notification", e);
  }

  setNotifOpen(false);

  // ⭐ QUIZ VERIFIED → Show details instead of opening quiz
  if (n.kind === "quiz_verified") {
    alert(
      `Quiz Verified\nStatus: ${n.status?.toUpperCase()}\nMarks: ${n.marks}\nTopic: ${n.topic}`
    );
    return;
  }

  // ⭐ NEW QUIZ → open quiz
  if (n.kind === "quiz_published" && n.quizId) {
    navigate(`/student-quiz/${n.quizId}`);
    return;
  }

  // Route navigation
  if (n.route) {
    navigate(n.route);
    return;
  }

  // External URL
  if (n.url) {
    window.open(n.url, "_blank", "noopener,noreferrer");
    return;
  }
};




  const pollFor = (post) => (post.type === "poll" ? post : null);
  const pollResFor = (post) => {
    const poll = pollFor(post);
    if (!poll) return null;
    return pollResult(post);
  };

  
  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visiblePosts.length < filteredPosts.length;

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ minHeight: "100vh", background: theme.palette.background.default, py: 6 }} ref={containerRef}>
        <Container maxWidth="md">
          
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center" sx={{ mb: 3 }}>
            <Button component={Link} to="/" variant="outlined">
              Home
            </Button>

            <Box sx={{ flex: 1, display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
              <TextField
                size="small"
                placeholder="Search posts or tags..."
                value={rawSearch}
                onChange={(e) => setRawSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
                sx={{ flex: 1, minWidth: 180 }}
              />
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel id="filter-label">Date</InputLabel>
                <Select
                  label="Date"
                  labelId="filter-label"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                >
                  <MenuItem value="all">All</MenuItem>
                  <MenuItem value="7">Last 7 days</MenuItem>
                  <MenuItem value="30">Last 30 days</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <Tooltip title="Notifications">
              <IconButton onClick={() => setNotifOpen(true)}>
                <Badge badgeContent={unreadCount} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>
            </Tooltip>

            <Tooltip title={themeCtrl.mode === "dark" ? "Switch to light" : "Switch to dark"}>
              <IconButton onClick={themeCtrl.toggle}>
                {themeCtrl.mode === "dark" ? <Brightness7Icon /> : <Brightness4Icon />}
              </IconButton>
            </Tooltip>
          </Stack>

         
          {availableTags.length > 0 && (
            <Box sx={{ mb: 2, display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Chip
                label={
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <LabelIcon fontSize="small" /> All
                  </Box>
                }
                clickable
                color={!tagFilter ? "primary" : "default"}
                onClick={() => setTagFilter(null)}
              />
              {availableTags.map((t) => (
                <Chip
                  key={t}
                  label={t}
                  clickable
                  color={tagFilter === t ? "primary" : "default"}
                  onClick={() => setTagFilter((prev) => (prev === t ? null : t))}
                />
              ))}
            </Box>
          )}

          <Typography variant="h4" align="center" sx={{ fontWeight: 700, mb: 3 }}>
            EduBot Community Hub
          </Typography>

         
          {trendingPosts.length > 0 && (
            <Box sx={{ mb: 3 }}>
              <Typography
                variant="subtitle1"
                sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}
              >
                <WhatshotIcon /> Trending Now
              </Typography>
              <Stack direction="row" spacing={2} sx={{ overflowX: "auto", pb: 1 }}>
                {trendingPosts.map((tp) => (
                  <Card key={tp.id} sx={{ minWidth: 220, flex: "0 0 auto", p: 1 }}>
                    <CardContent sx={{ p: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                        {tp.content?.slice(0, 60) || "Untitled"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {Math.round(tp.__score)} score • {tp.reactionsTotal || 0} reactions •{" "}
                        {tp.commentsTotal || 0} comments
                      </Typography>
                      <Box sx={{ mt: 1, display: "flex", gap: 1 }}>
                        {(tp.tags || []).slice(0, 3).map((t) => (
                          <Chip key={t} label={t} size="small" />
                        ))}
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            </Box>
          )}

          <Card sx={{ mb: 4 }}>
            <CardContent>
              <Stack direction="row" spacing={2} alignItems="flex-start">
                <Box>{user ? renderAvatar(user.uid) : <Avatar><PersonIcon /></Avatar>}</Box>
                <Box sx={{ flex: 1 }}>
                  <TextField
                    fullWidth
                    placeholder={user ? "Share something with the community..." : "Login to post..."}
                    multiline
                    minRows={isPoll ? 2 : 3}
                    value={newPostText}
                    onChange={(e) => setNewPostText(e.target.value)}
                    disabled={!user}
                  />
                  <Box
                    sx={{ mt: 2, display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}
                  >
                    <TextField
                      size="small"
                      placeholder="Tags (comma separated)"
                      value={newPostTags}
                      onChange={(e) => setNewPostTags(e.target.value)}
                      sx={{ minWidth: 200 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LabelIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <FormControlLabel
                      control={<Switch checked={isPoll} onChange={(e) => setIsPoll(e.target.checked)} />}
                      label={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <PollIcon fontSize="small" />
                          Poll
                        </Box>
                      }
                    />
                    {isPoll && (
                      <TextField
                        size="small"
                        placeholder="Poll options (comma separated)"
                        value={pollOptionsInput}
                        onChange={(e) => setPollOptionsInput(e.target.value)}
                        sx={{ minWidth: 260 }}
                      />
                    )}
                    <Box sx={{ ml: "auto" }}>
                      <Button variant="contained" onClick={submitPost} disabled={!user && true}>
                        {isPoll ? "Create poll" : "Post"}
                      </Button>
                    </Box>
                  </Box>
                </Box>
              </Stack>
            </CardContent>
          </Card>

          <Divider sx={{ my: 2 }} />

          {loading ? (
            
            <Box sx={{ py: 2 }}>
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={`sk-${i}`} sx={{ mb: 3, p: 2 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
                    <Skeleton variant="circular" width={40} height={40} />
                    <Skeleton variant="text" width={180} />
                  </Box>
                  <Skeleton variant="rectangular" height={90} sx={{ borderRadius: 1, mb: 1 }} />
                  <Skeleton variant="text" width="60%" />
                </Card>
              ))}
            </Box>
          ) : filteredPosts.length === 0 ? (
            <Typography align="center" color="text.secondary" sx={{ py: 6 }}>
              No posts found. Be the first to post!
            </Typography>
          ) : (
            <>
              {visiblePosts.map((post) => {
                const author = userProfiles[post.userId] || { name: "User", role: "Member" };
                const nested = nestedCommentsFor(post.id);
                const poll = pollFor(post);
                const pollRes = pollResFor(post);
                const myVote = poll ? myVoteFor(post.id) : null;

                return (
                  <Card key={post.id} sx={{ mb: 4, transition: "transform .15s ease" }}>
                    <CardHeader
                      avatar={renderAvatar(post.userId)}
                      title={
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                          <Typography sx={{ fontWeight: 700 }}>{author.name}</Typography>
                          <Chip
                            label={author.role}
                            size="small"
                            color={author.role === "faculty" ? "secondary" : "primary"}
                          />
                          {(post.tags || []).slice(0, 3).map((t) => (
                            <Chip key={t} label={t} size="small" variant="outlined" sx={{ ml: 0.5 }} />
                          ))}
                          {post.pinned && (
                            <Tooltip title="Pinned post">
                              <PushPinIcon sx={{ ml: 1, color: "warning.main" }} />
                            </Tooltip>
                          )}
                        </Box>
                      }
                      subheader={post.timestamp ? timeAgo(post.timestamp) : "—"}
                      action={
                        <>
                          {user && currentUserProfile?.role === "faculty" ? (
                            <Tooltip title={post.pinned ? "Unpin post" : "Pin post"}>
                              <IconButton onClick={() => togglePin(post.id, !!post.pinned)}>
                                <PushPinIcon color={post.pinned ? "warning" : "inherit"} />
                              </IconButton>
                            </Tooltip>
                          ) : null}
                          <IconButton onClick={(e) => openMenu(e, post)}>
                            <MoreVertIcon />
                          </IconButton>
                        </>
                      }
                    />

                    <CardContent>
                     
                      {poll ? (
                        <Box>
                          <Typography variant="body1" sx={{ mb: 1, fontWeight: 600 }}>
                            {post.content}
                          </Typography>
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                            {post.pollOptions?.map((opt) => {
                              const count = pollRes?.counts?.[opt.id] || 0;
                              const pct = pollRes?.total ? Math.round((count / pollRes.total) * 100) : 0;
                              const voted = myVote?.optionId === opt.id;
                              return (
                                <Box key={opt.id} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                  <Button
                                    size="small"
                                    variant={voted ? "contained" : "outlined"}
                                    onClick={() => votePoll(post.id, opt.id)}
                                    sx={{ textTransform: "none", flex: "0 0 auto" }}
                                  >
                                    {opt.text}
                                  </Button>
                                  <Box sx={{ flex: 1 }}>
                                    <Box
                                      sx={{
                                        height: 8,
                                        background: "rgba(0,0,0,0.08)",
                                        borderRadius: 1,
                                        position: "relative",
                                      }}
                                    >
                                      <Box
                                        sx={{
                                          width: `${pct}%`,
                                          height: "100%",
                                          background: "primary.main",
                                          borderRadius: 1,
                                        }}
                                      />
                                    </Box>
                                    <Typography variant="caption" color="text.secondary">
                                      {count} votes • {pct}%
                                    </Typography>
                                  </Box>
                                </Box>
                              );
                            })}
                            <Typography variant="caption" color="text.secondary">
                              Total votes: {pollRes?.total || 0}
                            </Typography>
                          </Box>
                        </Box>
                      ) : (
                        <Typography variant="body1" sx={{ whiteSpace: "pre-wrap", mb: 2 }}>
                          {post.content}
                        </Typography>
                      )}

                     
                      <Box sx={{ display: "flex", gap: 1, alignItems: "center", mb: 2 }}>
                        <ReactionButton type="like" postId={post.id} IconComponent={ThumbUpIcon} />
                        <ReactionButton type="love" postId={post.id} IconComponent={FavoriteIcon} />
                        <ReactionButton type="insight" postId={post.id} IconComponent={LightbulbIcon} />
                        <Box sx={{ flex: 1 }} />
                        <Chip
                          icon={<ChatBubbleOutlineIcon />}
                          label={`${(commentsByPost[post.id] || []).length}`}
                          size="small"
                        />
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      
                      <Box>
                        <Typography
                          variant="body2"
                          sx={{ display: "flex", gap: 1, alignItems: "center", mb: 1 }}
                        >
                          <ChatBubbleOutlineIcon /> Comments
                        </Typography>

                        {nested.map((c) => (
                          <Box key={c.id} sx={{ mb: 2, pl: 2 }}>
                            <Stack direction="row" spacing={2} alignItems="flex-start">
                              <Box>{renderAvatar(c.userId)}</Box>
                              <Box sx={{ flex: 1 }}>
                                <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
                                  <Typography sx={{ fontWeight: 700 }}>
                                    {userProfiles[c.userId]?.name || "User"}
                                  </Typography>
                                  <Chip
                                    label={userProfiles[c.userId]?.role || "Member"}
                                    size="small"
                                    color={
                                      userProfiles[c.userId]?.role === "faculty" ? "secondary" : "primary"
                                    }
                                  />
                                  <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                                    {timeAgo(c.timestamp)}
                                  </Typography>
                                </Box>
                                <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: "pre-wrap" }}>
                                  {c.content}
                                </Typography>

                               
                                <Box sx={{ mt: 1, pl: 4 }}>
                                  {c.replies?.map((r) => (
                                    <Box key={r.id} sx={{ mb: 1 }}>
                                      <Stack direction="row" spacing={2} alignItems="flex-start">
                                        <Box>{renderAvatar(r.userId)}</Box>
                                        <Box>
                                          <Box
                                            sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}
                                          >
                                            <Typography sx={{ fontWeight: 700 }}>
                                              {userProfiles[r.userId]?.name || "User"}
                                            </Typography>
                                            <Chip
                                              label={userProfiles[r.userId]?.role || "Member"}
                                              size="small"
                                              color={
                                                userProfiles[r.userId]?.role === "faculty"
                                                  ? "secondary"
                                                  : "primary"
                                              }
                                            />
                                            <Typography variant="caption" color="text.secondary">
                                              {timeAgo(r.timestamp)}
                                            </Typography>
                                          </Box>
                                          <Typography
                                            variant="body2"
                                            sx={{ mt: 0.5, whiteSpace: "pre-wrap" }}
                                          >
                                            {r.content}
                                          </Typography>
                                        </Box>
                                      </Stack>
                                    </Box>
                                  ))}

                                  
                                  {user && (
                                    <Box sx={{ display: "flex", gap: 1, mt: 1 }}>
                                      <TextField
                                        size="small"
                                        fullWidth
                                        placeholder="Reply..."
                                        value={(replyText[post.id] && replyText[post.id][c.id]) || ""}
                                        onChange={(e) =>
                                          setReplyText((prev) => ({
                                            ...prev,
                                            [post.id]: { ...(prev[post.id] || {}), [c.id]: e.target.value },
                                          }))
                                        }
                                        InputProps={{
                                          endAdornment: (
                                            <Button
                                              size="small"
                                              onClick={() => submitComment(post.id, c.id)}
                                              disabled={
                                                !((replyText[post.id] && replyText[post.id][c.id]) || "").trim()
                                              }
                                            >
                                              <ReplyIcon />
                                            </Button>
                                          ),
                                        }}
                                      />
                                    </Box>
                                  )}
                                </Box>
                              </Box>
                            </Stack>
                          </Box>
                        ))}

                       
                        {user && (
                          <Box sx={{ mt: 2, display: "flex", gap: 1 }}>
                            <TextField
                              size="small"
                              fullWidth
                              placeholder="Add a comment..."
                              value={commentText[post.id] || ""}
                              onChange={(e) =>
                                setCommentText((prev) => ({ ...prev, [post.id]: e.target.value }))
                              }
                              InputProps={{
                                endAdornment: (
                                  <Button
                                    size="small"
                                    onClick={() => submitComment(post.id)}
                                    disabled={!((commentText[post.id] || "").trim())}
                                  >
                                    <SendIcon />
                                  </Button>
                                ),
                              }}
                            />
                          </Box>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                );
              })}

              <Box ref={sentinelRef} />

              <Box sx={{ py: 2, textAlign: "center" }}>
                {hasMore ? (
                  <Typography variant="body2" color="text.secondary">
                    Loading more…
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    You’ve reached the end.
                  </Typography>
                )}
              </Box>
            </>
          )}
        </Container>

        <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeMenu}>
          {currentUserProfile?.role === "faculty" && (
            <MenuItem onClick={handleDelete}>
              <DeleteIcon fontSize="small" sx={{ mr: 1 }} /> Delete Post
            </MenuItem>
          )}
          {user && (
            <MenuItem onClick={handleReport}>
              <FlagIcon fontSize="small" sx={{ mr: 1 }} /> Report
            </MenuItem>
          )}
        </Menu>

    
        <Drawer anchor="right" open={notifOpen} onClose={() => setNotifOpen(false)}>
          <Box sx={{ width: 360, p: 2 }}>
            <Box
              sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}
            >
              <Typography variant="h6">Notifications</Typography>
              <Tooltip title="Mark all as read">
                <IconButton onClick={markAllAsRead} disabled={unreadCount === 0}>
                  <DoneAllIcon color={unreadCount > 0 ? "primary" : "disabled"} />
                </IconButton>
              </Tooltip>
            </Box>
            <Divider sx={{ mb: 1 }} />

            {notifications.length === 0 ? (
              <Typography sx={{ mt: 2 }} color="text.secondary">
                You have no notifications yet.
              </Typography>
            ) : (
              <List dense>
                {notifications.map((n) => {
                  const chips = [n.subject, n.module, n.unit].filter(Boolean);
                  return (
                    <ListItem
                      key={n.id}
                      alignItems="flex-start"
                      sx={{
                        borderRadius: 2,
                        mb: 1,
                        bgcolor: n.read ? "transparent" : "rgba(120,204,250,0.12)",
                        cursor: "pointer",
                      }}
                      onClick={() => openNotifLink(n)}
                      secondaryAction={
                        n.url ? (
                          <Tooltip title="Open resource">
                            <IconButton
                              edge="end"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                openNotifLink(n);
                              }}
                            >
                              <OpenInNewIcon />
                            </IconButton>
                          </Tooltip>
                        ) : null
                      }
                    >
                      <ListItemText
                        primary={
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                            <Typography sx={{ fontWeight: 700 }}>
                              {n.kind === "quiz_verified"
  ? `Quiz Verified • ${n.status?.toUpperCase()}`
  : n.kind === "quiz_published"
  ? `New Quiz • ${n.title}`
  : n.title || "New Study Material"}

                            </Typography>
                            {chips.map((c, idx) => (
                              <Chip key={idx} size="small" label={c} variant="outlined" />
                            ))}
                          </Box>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary">
                            {n.by ? `${n.by} • ` : ""}
                            {timeAgo(n.timestamp)}
                          </Typography>
                        }
                        sx={{ cursor: "pointer" }}
                      />
                    </ListItem>
                  );
                })}
              </List>
            )}
          </Box>
        </Drawer>

      
        {showTop && (
          <Fab
            color="primary"
            onClick={scrollToTop}
            sx={{ position: "fixed", right: 24, bottom: 24 }}
            aria-label="scroll to top"
          >
            <KeyboardArrowUpIcon />
          </Fab>
        )}
      </Box>
    </ThemeProvider>
  );
}
