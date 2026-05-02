import React, { useEffect, useState } from "react";
import { useAuth } from "../App";
import { db } from "../lib/firebase";
import { collection, query, where, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { 
  FileText, 
  Plus, 
  Bell, 
  ChevronRight, 
  Share2, 
  Activity, 
  ClipboardList,
  Heart,
  AlertTriangle,
  Send,
  Loader2,
  X,
  MessageSquare
} from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { cn, formatDate } from "../lib/utils";
import { QRCodeCanvas } from "qrcode.react";

export default function PatientDashboard() {
  const { profile, user } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isShareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    const recordsQuery = query(
      collection(db, "users", user.uid, "records"),
      orderBy("date", "desc"),
      limit(5)
    );

    const remindersQuery = query(
      collection(db, "users", user.uid, "reminders"),
      where("isActive", "==", true)
    );

    const unsubRecords = onSnapshot(recordsQuery, (snapshot) => {
      setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    const unsubReminders = onSnapshot(remindersQuery, (snapshot) => {
      setReminders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubRecords();
      unsubReminders();
    };
  }, [user]);

  return (
    <div className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Good Morning, {profile?.name?.split(" ")[0]}</h1>
          <p className="text-text-muted mt-1 font-medium">Your health journey is looking stable today.</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => setShareModalOpen(true)}
            className="flex items-center gap-2 px-5 py-3 bg-white/5 border border-white/10 rounded-xl text-sm font-bold text-text-primary hover:bg-white/10 transition-all shadow-sm"
          >
            <Share2 className="h-4 w-4" />
            Share Profile
          </button>
          <Link to="/records" className="flex items-center gap-2 px-6 py-3 bg-brand-blue text-white rounded-xl text-sm font-black hover:opacity-90 transition-all shadow-lg shadow-blue-500/20">
            <Plus className="h-5 w-5" />
            Upload Record
          </Link>
        </div>
      </header>

      {/* Profile Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <HealthCard 
          title="Blood Group" 
          value={profile?.bloodGroup || "Not Set"} 
          icon={Heart} 
          color="text-red-500" 
          bg="bg-red-500/10" 
        />
        <HealthCard 
          title="Known Allergies" 
          value={profile?.allergies?.length && profile.allergies[0] !== "" ? profile.allergies.join(", ") : "None Detected"} 
          icon={AlertTriangle} 
          color="text-amber-500" 
          bg="bg-amber-500/10" 
        />
        <HealthCard 
          title="Medical Data" 
          value={`${records.length} Documents`} 
          icon={ClipboardList} 
          color="text-blue-500" 
          bg="bg-blue-500/10" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Records */}
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-xl font-extrabold text-text-primary">Recent Activity</h2>
            <Link to="/records" className="text-xs font-black uppercase tracking-widest text-brand-blue hover:opacity-70 transition-opacity">View Historical Logs</Link>
          </div>
          <div className="card-elegant !p-0 overflow-hidden shadow-2xl shadow-black/50">
            {loading ? (
              <div className="p-16 flex justify-center"><Loader2 className="animate-spin text-brand-blue h-8 w-8" /></div>
            ) : records.length > 0 ? (
              <div className="divide-y divide-border-subtle/50">
                {records.map((record) => (
                  <div key={record.id} className="p-5 flex items-center justify-between hover:bg-white/[0.02] transition-colors group">
                    <div className="flex items-center gap-5">
                      <div className="h-12 w-12 bg-white/5 rounded-xl flex items-center justify-center text-text-muted group-hover:text-brand-blue transition-colors">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-bold text-text-primary text-base">{record.title}</p>
                        <div className="flex items-center gap-3 mt-1">
                           <span className="text-xs text-text-muted font-medium">{formatDate(record.date)}</span>
                           <span className={cn(
                             "tag-elegant",
                             record.type === 'prescription' ? "tag-blue" : "tag-emerald"
                           )}>{record.type}</span>
                        </div>
                      </div>
                    </div>
                    <button className="p-3 bg-white/5 rounded-lg text-text-muted hover:text-text-primary transition-all">
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-16 text-center">
                <div className="h-16 w-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-8 w-8 text-text-muted opacity-30" />
                </div>
                <p className="text-text-muted text-sm font-medium">Your medical timeline is empty.</p>
                <Link to="/records" className="mt-4 inline-block text-xs font-black text-brand-blue uppercase tracking-widest border-b border-brand-blue/30 pb-1">Start Logging History</Link>
              </div>
            )}
          </div>
        </div>

        {/* Reminders & Quick Chat */}
        <div className="space-y-8">
          <div className="space-y-5">
            <h2 className="text-xl font-extrabold text-text-primary px-2">Reminders</h2>
            <div className="card-elegant space-y-5 bg-gradient-to-b from-bg-card to-[#121212]">
              {reminders.length > 0 ? (
                reminders.map((reminder) => (
                  <div key={reminder.id} className="flex items-center gap-4 group">
                    <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-text-primary truncate">{reminder.medicineName}</p>
                      <p className="text-[11px] text-text-muted font-medium mt-0.5">{reminder.dosage} • {reminder.time}</p>
                    </div>
                    <div className="tag-elegant tag-blue opacity-80 group-hover:opacity-100 transition-opacity">Active</div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6">
                   <p className="text-sm text-text-muted font-medium">No medication due.</p>
                </div>
              )}
              <Link to="/reminders" className="flex items-center justify-center w-full py-2.5 border border-dashed border-border-subtle rounded-xl text-[10px] font-black text-text-muted uppercase tracking-widest hover:border-brand-blue/50 hover:text-text-secondary transition-all">
                Update Schedule
              </Link>
            </div>
          </div>

          {/* Mini Chatbot Card */}
          <div className="bg-[#1a1a1a] border border-border-subtle rounded-2xl p-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-blue/10 blur-3xl -mr-16 -mt-16 rounded-full" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 bg-brand-blue rounded-lg flex items-center justify-center">
                  <MessageSquare className="h-4 w-4 text-white" />
                </div>
                <h3 className="font-extrabold text-text-primary text-sm uppercase tracking-tight">AI Assistant</h3>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed mb-5 font-medium">Prepare your case summary before tomorrow's visit with AI.</p>
              <Link to="/chat" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-black hover:bg-zinc-200 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all">
                <Send className="h-3.5 w-3.5" />
                Talk to Assistant
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShareModalOpen(false)} />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative w-full max-w-sm bg-bg-sidebar border border-white/10 rounded-3xl shadow-2xl p-8 text-center"
          >
            <button onClick={() => setShareModalOpen(false)} className="absolute top-4 right-4 p-2 text-text-muted hover:text-text-primary transition-colors">
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-2xl font-extrabold text-text-primary mb-2 tracking-tight">Share Profile</h2>
            <p className="text-sm text-text-muted mb-8 font-medium">Scan QR to securely link with your clinical practitioner.</p>
            
            <div className="flex justify-center mb-8 p-6 bg-white rounded-3xl shadow-inner">
              <QRCodeCanvas value={profile?.uid || ""} size={160} level="H" includeMargin={false} />
            </div>

            <div className="text-[10px] text-text-muted leading-relaxed font-medium uppercase tracking-widest opacity-60">
              Disclaimer: Scanning this will allow healthcare professionals to request view access to your medical history. You can revoke access at any time from settings.
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function HealthCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="card-elegant flex items-center gap-5 transition-all hover:translate-y-[-4px] hover:shadow-2xl shadow-black/40 group">
      <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform", bg)}>
        <Icon className={cn("h-7 w-7", color)} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-1">{title}</p>
        <p className="text-xl font-extrabold text-text-primary truncate">{value}</p>
      </div>
    </div>
  );
}
