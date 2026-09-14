import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD4bPhDi8NRJAU96vtmev58xzh65vhphO4",
  authDomain: "buildwise-ai-11d35.firebaseapp.com",
  projectId: "buildwise-ai-11d35",
  storageBucket: "buildwise-ai-11d35.firebasestorage.app",
  messagingSenderId: "215079611757",
  appId: "1:215079611757:web:bf5606e37d80b59bc6fe64"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export default app;