import React, { useEffect, useState } from "react";
import {
  Avatar,
  Box,
  Typography,
  Paper,
  IconButton,
  Collapse,
  CircularProgress,
  Button,
  Grid,
  Link,
  Tooltip,
  LinearProgress,
  Chip
} from "@mui/material";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ExpandLess from "@mui/icons-material/ExpandLess";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import EditIcon from "@mui/icons-material/Edit";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PhoneIcon from "@mui/icons-material/Phone";
import LanguageIcon from "@mui/icons-material/Language";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import GitHubIcon from "@mui/icons-material/GitHub";
import TwitterIcon from "@mui/icons-material/Twitter";
import InstagramIcon from "@mui/icons-material/Instagram";
import FacebookIcon from "@mui/icons-material/Facebook";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartTooltip,
  CartesianGrid,
} from "recharts";

import { db, auth } from "../firebase";
import { doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const badgeColors = {
  "🏅 Perfect Scorer": "#ffd700",
  "🥇 Excellent": "#c0c0c0",
  "🥈 Good Learner": "#b87333",
  "🥉 Beginner": "#7986cb",
  "🎓 Attempted": "#81c784",
  "No Badge Yet": "#bdbdbd",
};

const batchColors = {
  "🚀 Advanced Batch": "#5e35b1",
  "💡 Intermediate Batch": "#03a9f4",
  "📘 Beginner Batch": "#1976d2",
  "🌱 Newbie Batch": "#66bb6a",
};

const Profile = () => {
  const [user] = useAuthState(auth);
  const [profileData, setProfileData] = useState(null);
  const [progress, setProgress] = useState([]);
  const [openTopic, setOpenTopic] = useState({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  
  const defaultProfile = {
    name: user?.displayName || "",
    email: user?.email || "",
    dept: "",
    college: "",
    phone: "",
    address: "",
    website: "",
    github: "",
    twitter: "",
    instagram: "",
    facebook: "",
    photoURL: user?.photoURL || "",
    role: "Student",
    createdAt: Date.now(),
  };

 useEffect(() => {
  if (!user) return;

  const userMainRef = doc(db, "Users", user.uid);      
  const studentRef = doc(db, "students", user.uid);
  const quizProgressRef = doc(db, "quiz_progress", user.uid);

  const unsubQuiz = onSnapshot(quizProgressRef, async (snap) => {
    let quizData = [];

    if (!snap.exists()) {
      await setDoc(quizProgressRef, {});
    } else {
      const data = snap.data();
      quizData = Object.keys(data).map((key) => ({
        id: key,
        ...data[key],
      }));
    }

   
    const userMainSnap = await getDoc(userMainRef);
    let deptValue = "";
    if (userMainSnap.exists()) {
      deptValue = userMainSnap.data().department || "";
    }

    const studentSnap = await getDoc(studentRef);

    if (!studentSnap.exists()) {
      
      const newProfile = {
        ...defaultProfile,
        dept: deptValue,
      };
      await setDoc(studentRef, newProfile);
      setProfileData(newProfile);
    } else {
      const existingProfile = studentSnap.data();

     
      if (!existingProfile.dept || existingProfile.dept === "") {
        await setDoc(
          studentRef,
          { dept: deptValue },
          { merge: true }
        );
        existingProfile.dept = deptValue;
      }

      setProfileData(existingProfile);
    }

    setProgress(quizData);
    setLoading(false);
  });

  return () => unsubQuiz();
}, [user]);


  const toggleTopic = (id) => {
    setOpenTopic((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getBadge = (score) => {
    if (score >= 5) return "🏅 Perfect Scorer";
    if (score >= 4) return "🥇 Excellent";
    if (score >= 3) return "🥈 Good Learner";
    if (score >= 2) return "🥉 Beginner";
    if (score >= 1) return "🎓 Attempted";
    return "No Badge Yet";
  };

  const getBatch = (completed) => {
    if (completed >= 5) return "🚀 Advanced Batch";
    if (completed >= 3) return "💡 Intermediate Batch";
    if (completed >= 1) return "📘 Beginner Batch";
    return "🌱 Newbie Batch";
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "60vh",
        }}
      >
        <CircularProgress sx={{ color: "#2954bf" }} />
      </Box>
    );
  }

 
  if (!profileData)
    return (
      <Typography textAlign="center" mt={10}>
        Loading profile...
      </Typography>
    );

  const completedTopics = progress.filter((t) => (t.highestScore || 0) >= 3).length;
  const avgScore =
    progress.length > 0
      ? (
          progress.reduce((a, b) => a + (b.lastScore || 0), 0) / progress.length
        ).toFixed(1)
      : 0;
  const highestOverall = progress.reduce(
    (a, b) => Math.max(a, b.highestScore || 0),
    0
  );
  const currentBadge = getBadge(highestOverall);
  const currentBatch = getBatch(completedTopics);

  const motivationalMessages = [
    "Every day is a new opportunity to learn!",
    "Keep pushing your limits 🚀",
    "Your persistence is your superpower.",
    "Learning never stops—keep it up!",
    "You're building an awesome future!",
  ];
  const motivMsg =
    motivationalMessages[highestOverall % motivationalMessages.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.84 }}
    >
      {/* ✅ your entire original UI untouched */}
      {/* ✅ START OF YOUR ORIGINAL CODE */}
      
      <Box
        sx={{
          minHeight: "100vh",
          px: { xs: 2, md: 7 },
          pt: 10,
          pb: 5,
          fontFamily: 'Montserrat,"Roboto",sans-serif',
          background: "linear-gradient(135deg, #2e3754 0%, #232b3e 100%)",
        }}
      >
        <Paper
          elevation={8}
          sx={{
            borderRadius: 5,
            p: { xs: 2, md: 5 },
            maxWidth: 1300,
            mx: "auto",
            background:
              "linear-gradient(135deg,rgba(255,255,255,0.96) 0 90%,#e2eaff 100%)",
            boxShadow: "0 8px 44px rgba(40,60,140,0.16)"
          }}
        >
          <Grid container spacing={5}>

            {/* ✅ LEFT SIDE */}
            <Grid item xs={12} md={3}>
              <Paper
                sx={{
                  borderRadius: 3,
                  px: 2,
                  py: 4,
                  textAlign: "center",
                  background: "rgba(238,244,255,1)",
                  boxShadow: "0 2px 18px rgba(50,94,170,0.07)",
                  minHeight: { md: "579px", xs: "auto" },
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-start",
                }}
              >
                {/* ✅ batch + motivational chips */}
                <Chip
                  label={currentBatch}
                  sx={{
                    background: batchColors[currentBatch] || "#66bb6a",
                    color: "#fff",
                    fontWeight: 700,
                    mb: 1,
                    fontSize: "1rem"
                  }}
                />
                <Chip
                  label={motivMsg}
                  icon={<EmojiEventsIcon />}
                  size="small"
                  sx={{
                    background: "#c8e6c9",
                    fontWeight: 600,
                    mb: 2,
                  }}
                />

                <Avatar
                  src={profileData.photoURL || ""}
                  sx={{
                    width: 90,
                    height: 90,
                    mx: "auto",
                    mb: 2,
                    bgcolor: "#2E99F6",
                  }}
                >
                  {profileData.name?.[0] || "S"}
                </Avatar>

                <Typography variant="h5" fontWeight="bold">
                  {profileData.name}
                </Typography>
                <Typography sx={{ color: "#466199", mb: 1 }}>
                  {profileData.dept || "Unknown Department"}
                </Typography>
                <Typography sx={{ color: "#629bfe", mb: 2 }}>
                  {profileData.college || ""}
                </Typography>

                {/* ✅ contact */}
                <Box sx={{ mt: 2, textAlign: "left", px: 2, width: "100%" }}>
                  {profileData.phone && (
                    <Typography>
                      <PhoneIcon fontSize="small" sx={{ mr: 1 }} />
                      {profileData.phone}
                    </Typography>
                  )}
                  {profileData.address && (
                    <Typography>
                      <LocationOnIcon fontSize="small" sx={{ mr: 1 }} />
                      {profileData.address}
                    </Typography>
                  )}
                  {profileData.website && (
                    <Typography>
                      <LanguageIcon fontSize="small" sx={{ mr: 1 }} />
                      <Link href={profileData.website}>Website</Link>
                    </Typography>
                  )}
                </Box>

                {/* ✅ social icons */}
                <Box display="flex" gap={1} mt={2}>
                  {profileData.github && (
                    <IconButton href={profileData.github} target="_blank">
                      <GitHubIcon />
                    </IconButton>
                  )}
                  {profileData.twitter && (
                    <IconButton href={profileData.twitter} target="_blank">
                      <TwitterIcon sx={{ color: "#1DA1F2" }} />
                    </IconButton>
                  )}
                  {profileData.instagram && (
                    <IconButton href={profileData.instagram} target="_blank">
                      <InstagramIcon sx={{ color: "#E1306C" }} />
                    </IconButton>
                  )}
                </Box>

                <Button
                  variant="contained"
                  sx={{ mt: 3 }}
                  onClick={() => navigate("/edit-profile")}
                >
                  Edit Profile
                </Button>

                <Button
                  variant="outlined"
                  sx={{ mt: 2 }}
                  onClick={() => navigate("/StudyMaterials")}
                >
                  Back
                </Button>
              </Paper>
            </Grid>

            {/* ✅ RIGHT SIDE */}
            <Grid item xs={12} md={9}>
              <Paper sx={{ p: 4 }}>

                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography fontWeight={700}>Full Name</Typography>
                    <Typography>{profileData.name}</Typography>

                    <Typography fontWeight={700} mt={2}>Email</Typography>
                    <Typography>{profileData.email}</Typography>

                    <Typography fontWeight={700} mt={2}>Role</Typography>
                    <Typography>{profileData.role}</Typography>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Typography fontWeight={700}>Department</Typography>
                    <Typography>{profileData.dept || "-"}</Typography>

                    <Typography fontWeight={700} mt={2}>College</Typography>
                    <Typography>{profileData.college || "-"}</Typography>
                  </Grid>
                </Grid>

                <Typography variant="h6" fontWeight="bold" mt={4} mb={2}>
                  Learning Progress
                </Typography>

                {progress.length > 0 ? (
                  <>
                    {/* ✅ summary */}
                    <Paper sx={{ p: 2, mb: 3 }}>
                      <Typography>Topics Completed: {completedTopics}</Typography>
                      <Typography>Avg Score: {avgScore}/5</Typography>
                      <Typography>Badge: {currentBadge}</Typography>
                    </Paper>

                    {/* ✅ chart */}
                    <Paper sx={{ p: 3, mb: 4 }}>
                      <Typography mb={2}>Performance Overview</Typography>
                      <Box sx={{ width: "100%", height: 250 }}>
                        <ResponsiveContainer>
                          <BarChart data={progress}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="id" />
                            <YAxis domain={[0, 5]} />
                            <RechartTooltip />
                            <Bar dataKey="lastScore" fill="#42a5f5" />
                            <Bar dataKey="highestScore" fill="#64b5f6" />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    </Paper>

                    {/* ✅ topic list */}
                    {progress.map((topic) => (
                      <Paper key={topic.id} sx={{ p: 2, mb: 2 }}>
                        <Box display="flex" justifyContent="space-between">
                          <Typography>{topic.id}</Typography>
                          <IconButton onClick={() => toggleTopic(topic.id)}>
                            {openTopic[topic.id] ? <ExpandLess /> : <ExpandMore />}
                          </IconButton>
                        </Box>

                        <Collapse in={openTopic[topic.id]}>
                          <Typography>Highest Score: {topic.highestScore}/5</Typography>
                          <Typography>Last Score: {topic.lastScore}/5</Typography>
                          <Typography>
                            Date:{" "}
                            {topic.timestamp
                              ? new Date(topic.timestamp).toLocaleString()
                              : "--"}
                          </Typography>
                        </Collapse>
                      </Paper>
                    ))}
                  </>
                ) : (
                  <Typography>No progress yet.</Typography>
                )}
              </Paper>
            </Grid>

          </Grid>
        </Paper>
      </Box>

    </motion.div>
  );
};

export default Profile;
