import React, { useState } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";
import { useAuth } from "../App";
import { 
  LayoutDashboard, 
  FileText, 
  Bell, 
  MessageSquare, 
  LogOut, 
  Menu, 
  X, 
  User as UserIcon,
  Activity,
  PlusCircle,
  Share2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

export default function MainLayout() {
  const { profile, loading } = useAuth();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (!loading && !profile) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-bg-main p-10">
        <div className="text-center space-y-6">
          <div className="text-text-muted font-medium italic">Clinical profile not found for this identity.</div>
          <button 
            onClick={() => auth.signOut()}
            className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl text-text-primary font-black text-xs uppercase tracking-widest hover:bg-white/10"
          >
            Sign Out & Try Again
          </button>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const navItems = profile?.role === "patient" ? [
    { name: "Dashboard", icon: LayoutDashboard, path: "/patient-dashboard" },
    { name: "My Records", icon: FileText, path: "/records" },
    { name: "Reminders", icon: Bell, path: "/reminders" },
    { name: "AI Assistant", icon: MessageSquare, path: "/chat" },
  ] : [
    { name: "Doctor Dashboard", icon: LayoutDashboard, path: "/doctor-dashboard" },
    { name: "Patients", icon: UserIcon, path: "/patients" },
    { name: "Consultations", icon: Activity, path: "/consultations" },
  ];

  return (
    <div className="flex h-screen bg-bg-main overflow-hidden font-sans">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/80 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-bg-sidebar border-r border-border-subtle transition-transform duration-300 transform lg:relative lg:translate-x-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          <div className="p-8 flex items-center gap-3">
            <div className="flex items-center justify-center h-8 w-8 bg-brand-blue rounded-lg">
              <Activity className="text-white h-5 w-5" />
            </div>
            <span className="text-xl font-extrabold text-text-primary tracking-tight">SmartHealth</span>
          </div>

          <nav className="flex-1 px-4 py-4 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all group",
                  location.pathname === item.path
                    ? "bg-white/5 text-text-primary border border-white/10"
                    : "text-text-muted hover:text-text-secondary hover:bg-white/5"
                )}
              >
                <item.icon className={cn("h-5 w-5 transition-colors", location.pathname === item.path ? "text-brand-blue" : "group-hover:text-text-secondary")} />
                {item.name}
              </Link>
            ))}
          </nav>

          <div className="p-6 border-t border-border-subtle">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
              <div className="h-10 w-10 rounded-full bg-brand-blue flex items-center justify-center text-white font-bold border-2 border-white/10 shrink-0">
                {profile?.name?.charAt(0) || "U"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-text-primary truncate">{profile?.name}</p>
                <p className="text-[10px] text-text-muted uppercase tracking-widest font-black">{profile?.role}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 text-text-muted hover:text-red-500 transition-colors"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 flex items-center justify-between px-6 bg-bg-sidebar border-b border-border-subtle lg:hidden">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-brand-blue rounded-lg flex items-center justify-center">
               <Activity className="text-white h-5 w-5" />
            </div>
            <span className="font-extrabold text-text-primary">SmartHealth</span>
          </div>
          <button onClick={() => setSidebarOpen(true)} className="p-2 text-text-secondary">
            <Menu className="h-6 w-6" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-6 md:p-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
