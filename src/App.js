import { Routes, Route, Navigate } from "react-router-dom";
import Signup from "./components/Signup";
import Login from "./components/Login";
import StudyMaterials from "./components/StudyMaterials";
import FacultyDashboard from "./components/FacultyDashboard";
import Home from "./components/Home";
import Community from "./components/Community";
import Profile from "./components/Profile";
import QuizPage from "./components/QuizPage";
import EditProfile from "./components/EditProfile";
import ProtectedRoute from "./components/ProtectedRoute";
import CompilerPage from "./components/CompilerPage";

// Materials
import UploadMaterials from "./components/UploadMaterials";

// Faculty Quiz Pages
import FacultyCreateQuiz from "./components/FacultyCreateQuiz";
import FacultyQuizList from "./components/FacultyQuizList";
import VerifyQuizAttempts from "./components/VerifyQuizAttempts"; // ✅ ADDED

// Student Quiz Page
import StudentQuizPage from "./components/StudentQuizPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/login" element={<Login />} />

      <Route
        path="/studymaterials"
        element={
          <ProtectedRoute>
            <StudyMaterials />
          </ProtectedRoute>
        }
      />

      <Route
        path="/faculty-dashboard"
        element={
          <ProtectedRoute>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/upload-material"
        element={
          <ProtectedRoute>
            <UploadMaterials />
          </ProtectedRoute>
        }
      />

      {/* FACULTY CREATE QUIZ */}
      <Route
        path="/faculty/create-quiz"
        element={
          <ProtectedRoute>
            <FacultyCreateQuiz />
          </ProtectedRoute>
        }
      />

      {/* FACULTY QUIZ LIST */}
      <Route
        path="/faculty/quizzes"
        element={
          <ProtectedRoute>
            <FacultyQuizList />
          </ProtectedRoute>
        }
      />

      {/* 🚀 FACULTY VERIFY QUIZ ATTEMPTS (IMPORTANT) */}
      <Route
        path="/faculty/verify-quiz"
        element={
          <ProtectedRoute>
            <VerifyQuizAttempts />
          </ProtectedRoute>
        }
      />

      <Route
        path="/community"
        element={
          <ProtectedRoute>
            <Community />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/quiz"
        element={
          <ProtectedRoute>
            <QuizPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/edit-profile"
        element={
          <ProtectedRoute>
            <EditProfile />
          </ProtectedRoute>
        }
      />

      <Route
        path="/compiler"
        element={
          <ProtectedRoute>
            <CompilerPage />
          </ProtectedRoute>
        }
      />

      {/* 🚀 STUDENT QUIZ (OPEN FROM NOTIFICATION) */}
      <Route
        path="/student-quiz/:quizId"
        element={
          <ProtectedRoute>
            <StudentQuizPage />
          </ProtectedRoute>
        }
      />

      {/* DEFAULT */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default App;
