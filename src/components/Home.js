import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Typography,
  Container,
  AppBar,
  Toolbar,
  ThemeProvider,
  createTheme,
  Grid,
  Card,
} from "@mui/material";
import { Link } from "react-router-dom";
import { auth, db } from "../firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { doc, getDoc } from "firebase/firestore";
import SchoolIcon from "@mui/icons-material/School";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import GroupIcon from "@mui/icons-material/Group";
import QuizIcon from "@mui/icons-material/Quiz";
import { motion } from "framer-motion";

const glassTheme = createTheme({
  palette: {
    mode: "dark",
    background: { default: "#202b3a", paper: "rgba(33,42,64,0.86)" },
    primary: { main: "#78ccfa" },
    secondary: { main: "#ed62bf" },
    text: { primary: "#e7f6ff", secondary: "#bdbdbd" },
  },
  typography: { fontFamily: "Montserrat, Roboto, Arial" },
  shape: { borderRadius: 16 },
});

function Home() {
  const [user] = useAuthState(auth);
  const [role, setRole] = useState(null);

  useEffect(() => {
    const fetchRole = async () => {
      if (user) {
        const userDoc = await getDoc(doc(db, "Users", user.uid));
        if (userDoc.exists()) {
          setRole(userDoc.data().role);
        }
      } else {
        setRole(null);
      }
    };
    fetchRole();
  }, [user]);

  const handleLogout = async () => {
    await auth.signOut();
    window.location.href = "/";
  };

  const features = [
    {
      title: "Smart Study Materials",
      icon: <SchoolIcon sx={{ fontSize: 45, color: "#78ccfa" }} />,
      desc: "Faculty can upload and organize study materials by topic, helping students access curated learning content anytime.",
    },
    {
      title: "AI-Powered Quizzes",
      icon: <QuizIcon sx={{ fontSize: 45, color: "#ed62bf" }} />,
      desc: "Automatically generate quizzes based on selected topics to test understanding and promote self-assessment.",
    },
    {
      title: "Interactive Community",
      icon: <GroupIcon sx={{ fontSize: 45, color: "#78ccfa" }} />,
      desc: "A discussion hub for students and faculty to share insights, solve doubts, and build collaborative learning.",
    },
    {
      title: "AI Chatbot Assistance",
      icon: <AutoAwesomeIcon sx={{ fontSize: 45, color: "#ed62bf" }} />,
      desc: "A chatbot powered by Gemini API that guides users, answers queries, and enhances personalized learning.",
    },
  ];

  return (
    <ThemeProvider theme={glassTheme}>
      <Box
        sx={{
          background: "linear-gradient(135deg, #23395d 0%, #4a315c 100%)",
          minHeight: "100vh",
          color: "text.primary",
        }}
      >
        {/* NAVBAR */}
        <AppBar
          position="static"
          elevation={0}
          sx={{
            background: "rgba(30,38,60,0.7)",
            backdropFilter: "blur(8px)",
          }}
        >
          <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography
              variant="h6"
              sx={{
                fontWeight: "bold",
                background: "linear-gradient(90deg,#78ccfa,#ed62bf)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                letterSpacing: 1.2,
              }}
            >
              🎓 EduBot
            </Typography>
            <Box>
              {!user && (
                <>
                  <Button component={Link} to="/login" color="primary" sx={{ mr: 2 }}>
                    Login
                  </Button>
                  <Button component={Link} to="/signup" variant="contained" color="primary">
                    Sign Up
                  </Button>
                </>
              )}

              {user && role && (
                <>
                  <Button component={Link} to="/community" color="primary" sx={{ mr: 2 }}>
                    Community
                  </Button>
                  {role === "student" && (
                    <Button component={Link} to="/studymaterials" color="primary" sx={{ mr: 2 }}>
                      Study Materials
                    </Button>
                  )}
                  {role === "faculty" && (
                    <Button component={Link} to="/faculty-dashboard" color="primary" sx={{ mr: 2 }}>
                      Faculty Dashboard
                    </Button>
                  )}
                  <Button
                    onClick={handleLogout}
                    color="primary"
                    variant="outlined"
                    sx={{ borderRadius: 2, px: 2 }}
                  >
                    Logout
                  </Button>
                </>
              )}
            </Box>
          </Toolbar>
        </AppBar>

        {/* HERO SECTION */}
        <Container sx={{ py: 10, textAlign: "center" }}>
          <Typography variant="h3" sx={{ fontWeight: "bold", mb: 2 }}>
            Welcome to EduBot 🚀
          </Typography>
          {!user ? (
            <Typography variant="h6" sx={{ mb: 5 }}>
              Login or Sign Up to explore AI-powered study materials,
              interactive community, and smart quizzes.
            </Typography>
          ) : (
            <Typography variant="h6" sx={{ mb: 5 }}>
              You are logged in as <strong>{role?.toUpperCase()}</strong>.
            </Typography>
          )}
        </Container>

        {/* SECTION DIVIDER */}
        <Box sx={{ height: "2px", width: "80%", background: "linear-gradient(90deg,#78ccfa,#ed62bf)", mx: "auto", mb: 6 }} />

        {/* ABOUT SECTION */}
        <Container sx={{ textAlign: "center", pb: 10 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: "bold",
              background: "linear-gradient(90deg,#78ccfa,#ed62bf)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              mb: 4,
            }}
          >
            About EduBot
          </Typography>
          <Typography variant="body1" sx={{ mb: 6, maxWidth: 850, mx: "auto" }}>
            EduBot is an AI-driven e-learning system designed to enhance the digital
            classroom experience. It allows faculty to manage study materials, students
            to access resources, and both to interact through an integrated community.
            Powered by AI APIs like Gemini and Groq, EduBot generates personalized
            quizzes and provides chatbot support — fostering self-paced, smart learning.
          </Typography>

          {/* FEATURE FLASH CARDS (TWO PER ROW, FLIP ON HOVER) */}
          <Grid container spacing={4} justifyContent="center" alignItems="stretch">
            {features.map((item, i) => (
              <Grid item xs={12} sm={6} md={4} key={i}>
                <motion.div
                  whileHover={{ rotateY: 180 }}
                  transition={{ duration: 0.6 }}
                  style={{ perspective: "1000px", height: "100%" }}
                >
                  <Box
                    sx={{
                      position: "relative",
                      minWidth: 250,
                      maxWidth: 330,
                      height: 220,
                      margin: "0 auto",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "stretch",
                    }}
                  >
                    <Card
                      sx={{
                        position: "absolute",
                        backfaceVisibility: "hidden",
                        width: "100%",
                        height: "100%",
                        textAlign: "center",
                        p: 3,
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      {item.icon}
                      <Typography variant="h6" sx={{ mt: 2, color: "#fff" }}>
                        {item.title}
                      </Typography>
                    </Card>
                    <Card
                      sx={{
                        position: "absolute",
                        backfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                        width: "100%",
                        height: "100%",
                        textAlign: "center",
                        p: 3,
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {item.desc}
                      </Typography>
                    </Card>
                  </Box>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>

        {/* SECTION DIVIDER */}
        <Box sx={{ height: "2px", width: "80%", background: "linear-gradient(90deg,#78ccfa,#ed62bf)", mx: "auto", my: 8 }} />

        {/* EXTRA SECTION */}
        <Container sx={{ textAlign: "center", pb: 12 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: "bold",
              background: "linear-gradient(90deg,#ed62bf,#78ccfa)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              mb: 3,
            }}
          >
            Why Choose EduBot?
          </Typography>
          <Typography variant="body1" sx={{ maxWidth: 850, mx: "auto", mb: 6 }}>
            EduBot stands out as an all-in-one educational companion. Whether you're a
            student seeking better learning resources or a faculty member managing
            content and assessments, EduBot simplifies the process through automation,
            personalization, and AI-driven intelligence.
          </Typography>

          <Typography variant="h6" sx={{ color: "primary.main", mb: 2 }}>
            ✨ Built Using:
          </Typography>
          <Typography variant="body2" color="text.secondary">
            React.js | Firebase | Material UI | Gemini API | Groq API | AI Integration | Modern UI Design
          </Typography>
        </Container>

        {/* FOOTER */}
        <Box
          sx={{
            textAlign: "center",
            py: 3,
            background: "rgba(20, 25, 35, 0.7)",
            mt: 4,
          }}
        >
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} EduBot. Built with ❤️ by the EduBot Team.
          </Typography>
        </Box>
      </Box>
    </ThemeProvider>
  );
}

export default Home;
