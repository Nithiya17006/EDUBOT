import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import {
  Box,
  TextField,
  Button,
  Paper,
  Typography,
  Grid,
  Avatar,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function EditProfile() {
  const [profile, setProfile] = useState({});
  const [userId, setUserId] = useState(null);
  const [role, setRole] = useState(""); 
  const auth = getAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);

        const userMainRef = doc(db, "Users", user.uid); 
        const studentRef = doc(db, "students", user.uid);

        const mainSnap = await getDoc(userMainRef);
        const studentSnap = await getDoc(studentRef);

        let deptValue = "";
        let roleValue = "Student";

        if (mainSnap.exists()) {
          deptValue = mainSnap.data().department || "";
          roleValue = mainSnap.data().role || "Student";
        }

        setRole(roleValue);

        if (studentSnap.exists()) {
          
          const existing = studentSnap.data();

          if (!existing.dept || existing.dept === "") {
            await updateDoc(studentRef, { dept: deptValue });
            existing.dept = deptValue;
          }

          setProfile(existing);
        } else {
          
          const defaultProfile = {
            name: user.displayName || "",
            email: user.email,
            dept: deptValue,
            phone: "",
            college: "",
            address: "",
            website: "",
            github: "",
            twitter: "",
            instagram: "",
            facebook: "",
            role: roleValue,
          };

          await setDoc(studentRef, defaultProfile);
          setProfile(defaultProfile);
        }
      }
    });

    return unsub;
  }, [auth]);

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    if (!userId) return;

    const studentRef = doc(db, "students", userId);
    const userRef = doc(db, "Users", userId);

 
    await updateDoc(studentRef, profile);

 
    await updateDoc(userRef, {
      department: profile.dept,
      name: profile.name,
      phone: profile.phone,
      address: profile.address,
      college: profile.college,
    });

    navigate("/profile");
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #2E99F6 0%, #233457 100%)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        p: 3,
      }}
    >
      <Paper
        elevation={10}
        sx={{
          p: 5,
          borderRadius: 5,
          width: "100%",
          maxWidth: 800,
          backgroundColor: "#ffffff",
        }}
      >
        <Box sx={{ textAlign: "center", mb: 4 }}>
          <Avatar
            sx={{
              bgcolor: "#2E99F6",
              width: 80,
              height: 80,
              fontSize: 30,
              mx: "auto",
              mb: 2,
              boxShadow: 3,
            }}
          >
            {profile.name ? profile.name.charAt(0).toUpperCase() : "U"}
          </Avatar>
          <Typography variant="h5" fontWeight={700} color="#233457">
            Edit Your Profile
          </Typography>
          <Typography variant="body2" sx={{ color: "gray" }}>
            Update your personal information
          </Typography>
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Full Name"
              name="name"
              value={profile.name || ""}
              onChange={handleChange}
              fullWidth
              focused
            />
          </Grid>

          {/* ✅ Department controlled based on role */}
          <Grid item xs={12} sm={6}>
            <TextField
              label="Department"
              name="dept"
              value={profile.dept || ""}
              onChange={handleChange}
              fullWidth
              disabled={role === "Faculty"} 
              helperText={
                role === "Faculty"
                  ? "Faculty cannot change department"
                  : "Students can update department"
              }
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              label="Phone"
              name="phone"
              value={profile.phone || ""}
              onChange={handleChange}
              fullWidth
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              label="College"
              name="college"
              value={profile.college || ""}
              onChange={handleChange}
              fullWidth
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              label="Address"
              name="address"
              value={profile.address || ""}
              onChange={handleChange}
              fullWidth
              multiline
            />
          </Grid>

          {/* ✅ Social Fields */}
          {["website", "github", "twitter", "instagram", "facebook"].map(
            (field) => (
              <Grid item xs={12} sm={6} key={field}>
                <TextField
                  label={`${field.charAt(0).toUpperCase() + field.slice(1)} URL`}
                  name={field}
                  value={profile[field] || ""}
                  onChange={handleChange}
                  fullWidth
                />
              </Grid>
            )
          )}

          <Grid item xs={12} textAlign="center" mt={3}>
            <Button
              variant="contained"
              size="large"
              onClick={handleSave}
              sx={{
                background: "linear-gradient(90deg, #2E99F6 0%, #233457 100%)",
                px: 5,
                py: 1.5,
                borderRadius: 3,
                fontWeight: 600,
              }}
            >
              Save Changes
            </Button>

            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate("/profile")}
              sx={{
                ml: 2,
                px: 5,
                py: 1.5,
                borderRadius: 3,
                color: "#2E99F6",
                borderColor: "#2E99F6",
                fontWeight: 600,
              }}
            >
              Cancel
            </Button>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
}
