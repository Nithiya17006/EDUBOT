import React, { useState, useEffect } from "react";
import runSeed from "../upload/runSeed";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";
import Chatbot from "./Chatbot";
import Logout from "./Logout";
import {
  Container,
  Typography,
  CircularProgress,
  Card,
  CardContent,
  CardActionArea,
  Grid,
  Box,
  ThemeProvider,
  createTheme,
  Button,
  Link,
  AppBar,
  Toolbar,
  IconButton,
} from "@mui/material";
import SchoolIcon from "@mui/icons-material/School";
import FolderIcon from "@mui/icons-material/Folder";
import BookIcon from "@mui/icons-material/Book";
import ArticleIcon from "@mui/icons-material/Article";
import InsertLinkIcon from "@mui/icons-material/InsertLink";
import VideoLibraryIcon from "@mui/icons-material/VideoLibrary";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import PersonIcon from "@mui/icons-material/Person";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import { useNavigate } from "react-router-dom";

const glassTheme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#1a1a2e",
      paper: "rgba(40,48,72,0.7)",
    },
    primary: { main: "#78ccfa" },
    secondary: { main: "#ed62bf" },
    text: {
      primary: "#f8f9fa",
      secondary: "#cfcfcf",
    },
  },
  typography: {
    fontFamily: "Poppins, Roboto, Arial",
  },
  shape: { borderRadius: 18 },
});

function StudyMaterials() {
  const navigate = useNavigate();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDept, setCurrentDept] = useState(null);
  const [currentSubject, setCurrentSubject] = useState(null);
  const [currentModule, setCurrentModule] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    const seedAndFetch = async () => {
      if (process.env.REACT_APP_SEED === "true") {
        await runSeed();
      }
      try {
        const deptSnapshot = await getDocs(collection(db, "Study_material"));
        const deptData = [];

        for (let deptDoc of deptSnapshot.docs) {
          const dept = { id: deptDoc.id, subjects: [] };
          const subjSnapshot = await getDocs(
            collection(db, `Study_material/${deptDoc.id}/Subject`)
          );

          for (let subjDoc of subjSnapshot.docs) {
            const subjData = subjDoc.data();
            const subject = {
              id: subjDoc.id,
              type: subjData.type || "theory",
              modules: [],
            };

            const modulesSnapshot = await getDocs(
              collection(
                db,
                `Study_material/${deptDoc.id}/Subject/${subjDoc.id}/modules`
              )
            );

            for (let moduleDoc of modulesSnapshot.docs) {
              const moduleData = { id: moduleDoc.id, units: [] };
              const unitsSnapshot = await getDocs(
                collection(
                  db,
                  `Study_material/${deptDoc.id}/Subject/${subjDoc.id}/modules/${moduleDoc.id}/Units`
                )
              );

              for (let unitDoc of unitsSnapshot.docs) {
                const unitData = unitDoc.data();
                moduleData.units.push({
                  id: String(unitDoc.id),
                  resources: Array.isArray(unitData.resources)
                    ? unitData.resources
                    : [],
                  contentText: unitData.contentText || "",
                });
              }
              subject.modules.push(moduleData);
            }
            dept.subjects.push(subject);
          }
          deptData.push(dept);
        }
        setMaterials(deptData);
      } catch (err) {
        console.error("Error fetching materials:", err);
      } finally {
        setLoading(false);
      }
    };

    seedAndFetch();
  }, []);

  const goBack = () => {
    if (selectedUnit) setSelectedUnit(null);
    else if (currentModule) setCurrentModule(null);
    else if (currentSubject) setCurrentSubject(null);
    else if (currentDept) setCurrentDept(null);
  };

  const getResourceIcon = (type) => {
    switch (type) {
      case "url":
        return <InsertLinkIcon fontSize="large" color="primary" />;
      case "video":
        return <VideoLibraryIcon fontSize="large" sx={{ color: "#ff9800" }} />;
      case "pdf":
        return <PictureAsPdfIcon fontSize="large" sx={{ color: "#d32f2f" }} />;
      default:
        return <ArticleIcon fontSize="large" color="secondary" />;
    }
  };

  
  const renderCards = (items, icon, onClick) => (
    <Grid container spacing={{ xs: 3, sm: 4, md: 5 }}>
      {items.map((item) => (
        <Grid
          item
          xs={12}
          sm={6}
          md={4}
          key={item.id}
          display="flex"
          justifyContent="center"
        >
          <Card
  sx={{
    p: 1.5,
    borderRadius: "20px",
    background:
      "linear-gradient(145deg, rgba(55,65,95,0.8), rgba(25,30,50,0.9))",
    boxShadow:
      "0 8px 30px rgba(80,130,255,0.15), inset 0 0 10px rgba(255,255,255,0.08)",
    border: "1px solid rgba(120,204,250,0.15)",
    backdropFilter: "blur(10px)",
    transition: "all 0.3s ease-in-out",
    "&:hover": {
      transform: "scale(1.05)",
      boxShadow:
        "0 10px 38px rgba(141,123,255,0.25), 0 0 20px rgba(120,204,250,0.2)",
    },
  }}
>

            <CardActionArea
              onClick={() => onClick(item)}
              sx={{ borderRadius: "inherit", width: "100%", height: "100%" }}
            >
              <CardContent
                sx={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  p: 0,
                }}
              >
                {icon}
                <Typography
                  variant="h6"
                  sx={{
                    mt: 2,
                    fontWeight: 700,
                    fontSize: "1.1rem",
                    textAlign: "center",
                    color: "#ffffff",
                    textShadow: "0 1px 6px rgba(0,0,0,0.8)",
                    lineHeight: 1.2,
                    wordWrap: "break-word",
                    px: 1.5,
                  }}
                >
                  {item.id}
                </Typography>

                {item.type && (
                  <Typography
                    variant="body2"
                    sx={{
                      mt: 0.6,
                      fontWeight: 600,
                      letterSpacing: 0.6,
                      color: item.type === "lab" ? "#78ccfa" : "#ed62bf",
                      background: "rgba(255,255,255,0.08)",
                      px: 1.5,
                      py: 0.3,
                      borderRadius: "10px",
                    }}
                  >
                    {item.type.toUpperCase()}
                  </Typography>
                )}
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>
      ))}
    </Grid>
  );

  return (
    <ThemeProvider theme={glassTheme}>
      <Box
        sx={{
          minHeight: "100vh",
          background: "linear-gradient(135deg,#141E30 0%, #243B55 100%)",
          py: 6,
        }}
      >
        <AppBar
          position="static"
          sx={{
            background: "rgba(30,38,60,0.7)",
            backdropFilter: "blur(8px)",
          }}
        >
          <Toolbar sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Button
              variant="outlined"
              color="primary"
              sx={{ borderRadius: "22px", py: 1, px: 3, fontWeight: "bold" }}
              onClick={() => navigate("/")}
            >
              HOME
            </Button>
            <Typography
              variant="h3"
              gutterBottom
              align="center"
              sx={{
                fontWeight: "bold",
                background: "linear-gradient(90deg,#78ccfa,#ed62bf 90%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              <SchoolIcon
                fontSize="large"
                sx={{ mr: 1, verticalAlign: "middle", color: "#78ccfa" }}
              />{" "}
              EduBot Study Materials
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Button
                variant="contained"
                color="secondary"
                sx={{
                  borderRadius: "50%",
                  minWidth: "44px",
                  height: "44px",
                  p: 0,
                }}
                onClick={() => navigate("/profile")}
                title="Profile"
              >
                <PersonIcon />
              </Button>
              <Logout />
            </Box>
          </Toolbar>
        </AppBar>

        <Container
          maxWidth="lg"
          sx={{
            pb: 10,
            pt: 6,
            borderRadius: "26px",
            backdropFilter: "blur(11px)",
            background: "rgba(25,28,41,0.87)",
            boxShadow: "0 8px 32px 0 rgba(31,38,135,0.22)",
            mt: 3,
          }}
        >
          <Box mb={2}>
            {(currentDept || currentSubject || currentModule || selectedUnit) && (
              <Button
                variant="contained"
                color="secondary"
                onClick={goBack}
                sx={{ borderRadius: "22px", py: 1, px: 3, fontWeight: "bold" }}
              >
                ← Back
              </Button>
            )}
          </Box>

          {loading ? (
            <Box display="flex" justifyContent="center" mt={6}>
              <CircularProgress color="primary" />
            </Box>
          ) : (
            <>
              {!currentDept &&
                renderCards(
                  materials,
                  <FolderIcon sx={{ fontSize: 50, color: "secondary.main" }} />,
                  setCurrentDept
                )}

              {currentDept &&
                !currentSubject &&
                renderCards(
                  currentDept.subjects,
                  <BookIcon sx={{ fontSize: 50, color: "secondary.main" }} />,
                  setCurrentSubject
                )}

              {currentSubject &&
                !currentModule &&
                renderCards(
                  currentSubject.modules,
                  <ArticleIcon sx={{ fontSize: 50, color: "secondary.main" }} />,
                  setCurrentModule
                )}

              {currentModule &&
                !selectedUnit &&
                currentModule.units &&
                renderCards(
                  currentModule.units,
                  <ArticleIcon sx={{ fontSize: 50, color: "secondary.main" }} />,
                  setSelectedUnit
                )}

              {selectedUnit && (
                <>
                  <Typography variant="h5" color="primary" sx={{ mb: 2 }}>
                    Resources for Unit: {selectedUnit.id}
                  </Typography>
                  <Grid container spacing={2}>
                    {selectedUnit.resources.length > 0 ? (
                      selectedUnit.resources.map((res, idx) => (
                        <Grid item xs={12} sm={6} md={4} key={idx}>
                          <Card
                            sx={{
                              p: 1.1,
                              backgroundColor: "rgba(52,71,120,0.74)",
                              borderRadius: "13px",
                              transition: ".3s",
                              "&:hover": {
                                backgroundColor: "rgba(80,110,185,0.88)",
                              },
                            }}
                          >
                            <CardActionArea
                              component={Link}
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Box
                                display="flex"
                                flexDirection="column"
                                alignItems="center"
                                justifyContent="center"
                              >
                                {getResourceIcon(res.type)}
                                <Typography variant="body1" color="text.primary">
                                  {res.title || `Resource ${idx + 1}`}
                                </Typography>
                              </Box>
                            </CardActionArea>
                          </Card>
                        </Grid>
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No resources available
                      </Typography>
                    )}
                  </Grid>

                  <Box mt={3} textAlign="center">
                    {currentSubject.type === "lab" ? (
                      <Button
                        variant="contained"
                        color="secondary"
                        sx={{
                          borderRadius: "22px",
                          py: 1,
                          px: 4,
                          fontWeight: "bold",
                          fontSize: "1rem",
                        }}
                        onClick={() => navigate("/compiler")}
                      >
                        Open Compiler
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        color="primary"
                        sx={{
                          borderRadius: "22px",
                          py: 1,
                          px: 4,
                          fontWeight: "bold",
                          fontSize: "1rem",
                        }}
                        onClick={() =>
                          navigate("/quiz", {
                            state: { unit: { ...selectedUnit, id: String(selectedUnit.id) } },
                          })
                        }
                      >
                        Take Quiz for {selectedUnit.id}
                      </Button>
                    )}
                  </Box>
                </>
              )}
            </>
          )}
        </Container>

        {/* Floating Chatbot Button */}
        <IconButton
          color="primary"
          onClick={() => setChatOpen(!chatOpen)}
          sx={{
            position: "fixed",
            bottom: 32,
            right: 32,
            bgcolor: "#232949",
            boxShadow: "0 6px 18px rgba(120,204,250,0.17)",
            width: 60,
            height: 60,
            borderRadius: "50%",
            "&:hover": {
              bgcolor: "#78ccfa",
              color: "#232949",
              boxShadow: "0 0 20px #78ccfa",
            },
            zIndex: 1500,
          }}
          title="Open AI Chatbot"
        >
          <SmartToyIcon sx={{ fontSize: 36 }} />
        </IconButton>

        {chatOpen && (
          <Box
            sx={{
              position: "fixed",
              bottom: 100,
              right: 32,
              zIndex: 1600,
            }}
          >
            <Chatbot
  context={selectedUnit ? JSON.stringify(selectedUnit.resources) : "[]"}
  structure={JSON.stringify(materials)}
/>

          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}

export default StudyMaterials;
