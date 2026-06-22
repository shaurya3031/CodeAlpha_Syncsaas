import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export async function logActivity(projectId, userId, userName, action, target) {
  try {
    await addDoc(collection(db, 'activities'), {
      projectId,
      userId,
      userName,
      action, // e.g., 'created', 'moved', 'commented on'
      target, // e.g., 'Project X', 'Task Y'
      createdAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error logging activity: ', error);
  }
}
