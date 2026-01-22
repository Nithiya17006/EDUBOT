
import { db } from "../firebase";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";

/**
 * Save or update progress for a specific topic
 * @param {string} userId - Firebase Auth UID
 * @param {string} topicId - Topic identifier (can be unit ID or path)
 * @param {object} data - Progress data (score, completed, badge, etc.)
 */
export async function saveProgress(userId, topicId, data) {
  if (!userId || !topicId) return;

  const progressRef = doc(db, "users", userId, "progress", topicId);
  await setDoc(progressRef, {
    ...data,
    lastUpdated: new Date(),
  }, { merge: true }); 
}

/**
 * Get progress for a specific topic
 * @param {string} userId
 * @param {string} topicId
 */
export async function getProgress(userId, topicId) {
  if (!userId || !topicId) return null;

  const progressRef = doc(db, "users", userId, "progress", topicId);
  const snap = await getDoc(progressRef);
  return snap.exists() ? snap.data() : null;
}


export async function updateQuizResult(userId, topicId, score) {
  if (!userId || !topicId) return;

  const progressRef = doc(db, "users", userId, "progress", topicId);

  await updateDoc(progressRef, {
    score,
    completed: score >= 70, 
    lastAttempt: new Date(),
  });
}
