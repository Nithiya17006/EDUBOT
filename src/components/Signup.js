import React, { useState } from "react";
import { auth, db } from "../firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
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
Select,
MenuItem,
InputLabel,
FormControl,
} from "@mui/material";
import { useNavigate, Link } from "react-router-dom";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import LockIcon from "@mui/icons-material/Lock";

const glassTheme = createTheme({
palette: {
mode: "dark",
background: { default: "#202b3a", paper: "rgba(40,48,72,0.65)" },
primary: { main: "#78cafc" },
secondary: { main: "#ed62bf" },
text: { primary: "#e9efff", secondary: "#bdbdbd" },
},
typography: { fontFamily: "Montserrat, Roboto, Arial" },
shape: { borderRadius: 18 },
});

function Signup() {
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [role, setRole] = useState("");
const [department, setDepartment] = useState("");
const [facultyCode, setFacultyCode] = useState("");
const [error, setError] = useState("");
const navigate = useNavigate();

const FACULTY_CODES = {
FAC_CYS: "CYS",
FAC_AD: "AIDS",
FAC_CSE: "CSE",
FAC_ECE: "ECE",
FAC_MECH: "MECH",
FAC_IT: "IT",
};

const handleSignup = async (e) => {
e.preventDefault();
setError("");

if (!role) {
  setError("⚠️ Please select a role");
  return;
}

let selectedDept = department;


if (role === "faculty") {
  if (!FACULTY_CODES[facultyCode]) {
    setError("❌ Invalid faculty access code.");
    return;
  }
  selectedDept = FACULTY_CODES[facultyCode];
}

if (role === "student" && !selectedDept) {
  setError("⚠️ Please select a department");
  return;
}

try {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );
  const user = userCredential.user;

  await setDoc(doc(db, "Users", user.uid), {
    email,
    role,
    department: selectedDept,
  });

  localStorage.setItem("userRole", role);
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
sx={{
background: "rgba(30,38,60,0.7)",
backdropFilter: "blur(6px)",
}}
>
<Toolbar sx={{ display: "flex", justifyContent: "flex-start", gap: 2 }}>
<Button
variant="outlined"
color="primary"
sx={{ borderRadius: 4 }}
onClick={() => navigate("/")}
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
        mt: 4,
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
          <PersonAddIcon sx={{ fontSize: 56, color: "primary.main" }} />
          <Typography variant="h5" gutterBottom>
            Create Your EduBot Account
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Join as student or faculty.
          </Typography>
        </Box>

        {error && (
          <Typography color="error" textAlign="center" mb={2}>
            {error}
          </Typography>
        )}

        <form onSubmit={handleSignup}>
          <TextField
            label="Email"
            type="email"
            fullWidth
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            InputProps={{ style: { color: "#e9efff" } }}
            InputLabelProps={{ style: { color: "#bdbdbd" } }}
            sx={{ backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 1 }}
          />

          <TextField
            label="Password"
            type="password"
            fullWidth
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            InputProps={{
              style: { color: "#e9efff" },
              endAdornment: <LockIcon sx={{ color: "#a0a9b6" }} />,
            }}
            InputLabelProps={{ style: { color: "#bdbdbd" } }}
            sx={{ backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 1 }}
          />

          <FormControl
            fullWidth
            margin="normal"
            sx={{
              backgroundColor: "rgba(255,255,255,0.1)",
              borderRadius: 1,
            }}
          >
            <InputLabel sx={{ color: "#bdbdbd" }}>Role</InputLabel>
            <Select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setDepartment("");
                setFacultyCode("");
              }}
              displayEmpty
              sx={{ color: "#e9efff" }}
            >
              <MenuItem value="" disabled>
                Select Role
              </MenuItem>
              <MenuItem value="student">Student</MenuItem>
              <MenuItem value="faculty">Faculty</MenuItem>
            </Select>
          </FormControl>

          {role === "student" && (
            <FormControl
              fullWidth
              margin="normal"
              sx={{
                backgroundColor: "rgba(255,255,255,0.1)",
                borderRadius: 1,
              }}
            >
              <InputLabel sx={{ color: "#bdbdbd" }}>Department</InputLabel>
              <Select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                sx={{ color: "#e9efff" }}
              >
                <MenuItem value="" disabled>
                  Select Department
                </MenuItem>
                <MenuItem value="AIDS">AIDS</MenuItem>
                <MenuItem value="CYS">CYS</MenuItem>
                <MenuItem value="CSE">CSE</MenuItem>
                <MenuItem value="ECE">ECE</MenuItem>
                <MenuItem value="IT">IT</MenuItem>
                <MenuItem value="MECH">MECH</MenuItem>
              </Select>
            </FormControl>
          )}

          {role === "faculty" && (
            <TextField
              label="Faculty Access Code"
              type="password"
              fullWidth
              margin="normal"
              value={facultyCode}
              onChange={(e) => setFacultyCode(e.target.value)}
              InputProps={{ style: { color: "#e9efff" } }}
              InputLabelProps={{ style: { color: "#bdbdbd" } }}
              sx={{
                backgroundColor: "rgba(255,255,255,0.1)",
                borderRadius: 1,
              }}
            />
          )}

          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{
              mt: 3,
              py: 1.5,
              fontWeight: "bold",
              background: "linear-gradient(90deg, #78cafc, #ed62bf)",
              boxShadow: "0 8px 20px rgba(120,204,250,0.7)",
              "&:hover": {
                boxShadow: "0 10px 25px rgba(120,204,250,0.9)",
              },
            }}
          >
            Sign Up
          </Button>
        </form>

        <Divider sx={{ my: 3, borderColor: "rgba(255,255,255,0.2)" }} />

        <Typography variant="body2" align="center">
          Already have an account?{" "}
          <Link
            to="/login"
            style={{
              color: "#78cafc",
              fontWeight: "bold",
              textDecoration: "none",
            }}
          >
            Login
          </Link>
        </Typography>
      </Paper>
    </Box>
  </Box>
</ThemeProvider>


);
}

export default Signup;