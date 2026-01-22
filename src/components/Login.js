import React, { useState } from "react";
import { auth, db } from "../firebase";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
TextField,
Button,
Typography,
Box,
Paper,
Divider,
ThemeProvider,
createTheme,
AppBar,
Toolbar,
} from "@mui/material";
import { useNavigate, Link } from "react-router-dom";
import LoginIcon from "@mui/icons-material/Login";
import LockIcon from "@mui/icons-material/Lock";

const glassTheme = createTheme({
palette: {
mode: "dark",
background: { default: "#202b3a", paper: "rgba(40,48,72,0.65)" },
primary: { main: "#78ccfa" },
secondary: { main: "#ed62bf" },
text: { primary: "#e9f3ff", secondary: "#bdbdbd" },
},
typography: { fontFamily: "Montserrat, Roboto, Arial" },
shape: { borderRadius: 18 },
});

function Login() {
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [error, setError] = useState("");
const [role, setRole] = useState("");
const [department, setDepartment] = useState("");
const navigate = useNavigate();

const handleLogin = async (e) => {
e.preventDefault();
setError("");
setRole("");
setDepartment("");

try {
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );
  const user = userCredential.user;

  const userDoc = await getDoc(doc(db, "Users", user.uid));
  if (!userDoc.exists()) {
    setError("⚠️ User data not found.");
    return;
  }

  const userData = userDoc.data();
  const userRole = userData.role;
  const userDept = userData.department || "N/A";

  setRole(userRole);
  setDepartment(userDept);


  localStorage.setItem("userRole", userRole);
  localStorage.setItem("userDepartment", userDept);

  navigate("/"); 
} catch (err) {
  setError(err.message);
}


};

return (
<ThemeProvider theme={glassTheme}>
<Box
sx={{
minHeight: "100vh",
background: "linear-gradient(135deg, #23395d 0%, #4a315c 100%)",
p: 2,
display: "flex",
flexDirection: "column",
}}
>
<AppBar
position="static"
sx={{ background: "rgba(40,48,72,0.6)", backdropFilter: "blur(6px)" }}
>
<Toolbar
sx={{ display: "flex", justifyContent: "flex-start", gap: 2 }}
>
<Button
variant="outlined"
color="primary"
onClick={() => navigate("/")}
sx={{ borderRadius: 4 }}
>
HOME
</Button>
</Toolbar>
</AppBar>

    <Box
      sx={{
        flexGrow: 1,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Paper
        elevation={10}
        sx={{
          p: 5,
          maxWidth: 420,
          width: "100%",
          borderRadius: 3,
          backgroundColor: "rgba(33, 42, 64, 0.85)",
          backdropFilter: "blur(12px)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
          color: "text.primary",
        }}
      >
        <Box textAlign="center" mb={4}>
          <LoginIcon sx={{ fontSize: 56, color: "primary.main" }} />
          <Typography variant="h5" gutterBottom sx={{ fontWeight: "bold" }}>
            Login to EduBot
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Access your study materials and dashboard
          </Typography>
        </Box>

        {error && (
          <Typography color="error" variant="body2" align="center" mb={2}>
            {error}
          </Typography>
        )}
        {role && (
          <Typography
            color="secondary"
            variant="body2"
            align="center"
            mb={1}
          >
            Role: {role.toUpperCase()}
          </Typography>
        )}
        {department && (
          <Typography
            color="primary"
            variant="body2"
            align="center"
            mb={2}
          >
            Department: {department}
          </Typography>
        )}

        <form onSubmit={handleLogin}>
          <TextField
            label="Email"
            type="email"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            InputProps={{ style: { color: "#e9f3ff" } }}
            InputLabelProps={{ style: { color: "#bdbdbd" } }}
            sx={{
              backgroundColor: "rgba(255,255,255,0.1)",
              borderRadius: 1,
            }}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            InputProps={{
              style: { color: "#e9f3ff" },
              endAdornment: <LockIcon sx={{ color: "#9ca0ad" }} />,
            }}
            InputLabelProps={{ style: { color: "#bdbdbd" } }}
            sx={{
              backgroundColor: "rgba(255,255,255,0.1)",
              borderRadius: 1,
            }}
          />
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            sx={{
              mt: 3,
              py: 1.5,
              fontSize: "1.1rem",
              fontWeight: "bold",
              borderRadius: 3,
              textTransform: "none",
              background: "linear-gradient(90deg, #78ccfa 0%, #ed62bf 100%)",
              boxShadow: "0 6px 20px rgba(237, 98, 191, 0.6)",
              "&:hover": {
                boxShadow: "0 8px 25px rgba(237, 98, 191, 0.8)",
              },
            }}
          >
            Login
          </Button>
        </form>

        <Divider sx={{ my: 3, borderColor: "rgba(255,255,255,0.2)" }} />

        <Typography variant="body2" align="center" mb={0}>
          Don’t have an account?{" "}
          <Link
            to="/signup"
            style={{
              color: "#78ccfa",
              fontWeight: "bold",
              textDecoration: "none",
            }}
          >
            Sign up
          </Link>
        </Typography>
      </Paper>
    </Box>
  </Box>
</ThemeProvider>


);
}

export default Login;