import React, { createContext, useContext, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { auth, db } from "./lib/firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, getDocFromServer } from "firebase/firestore";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import MainLayout from "./components/MainLayout";
import { Loader2 } from "lucide-react";

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: "patient" | "doctor" | "admin";
  bloodGroup?: string;
  allergies?: string[];
  diseases?: string[];
  medicalHistory?: string;
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, profile: null, loading: true });

export const useAuth = () => useContext(AuthContext);

import { Outlet } from "react-router-dom";
import RecordsPage from "./pages/RecordsPage";
import RemindersPage from "./pages/RemindersPage";
import Chatbot from "./pages/Chatbot";

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const profileDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (profileDoc.exists()) {
          setProfile(profileDoc.data() as UserProfile);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-bg-main">
        <div className="relative">
          <div className="h-24 w-24 rounded-full border-2 border-white/5 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-brand-blue" />
          </div>
          <div className="absolute inset-0 bg-brand-blue/10 blur-xl rounded-full scale-150 opacity-50" />
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/" />} />
          <Route path="/signup" element={!user ? <SignupPage /> : <Navigate to="/" />} />
          
          <Route element={<ProtectedRouteWithOutlet user={user} />}>
            <Route element={<MainLayout />}>
              <Route path="/" element={<DashboardRouter profile={profile} />} />
              <Route path="/patient-dashboard" element={<PatientDashboard />} />
              <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
              <Route path="/records" element={<RecordsPage />} />
              <Route path="/reminders" element={<RemindersPage />} />
              <Route path="/chat" element={<Chatbot />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

function ProtectedRouteWithOutlet({ user }: { user: FirebaseUser | null }) {
  if (!user) return <Navigate to="/login" />;
  return <Outlet />;
}

function DashboardRouter({ profile }: { profile: UserProfile | null }) {
  if (profile?.role === "doctor") return <Navigate to="/doctor-dashboard" />;
  return <Navigate to="/patient-dashboard" />;
}
