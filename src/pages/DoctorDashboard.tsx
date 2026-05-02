import React, { useEffect, useState } from "react";
import { useAuth } from "../App";
import { db } from "../lib/firebase";
import { collection, query, where, onSnapshot, doc, getDoc, getDocs, orderBy, addDoc, serverTimestamp } from "firebase/firestore";
import { 
  Users, 
  Search, 
  Calendar, 
  Clock, 
  ChevronRight, 
  UserPlus, 
  Activity,
  FilePlus,
  Loader2,
  ExternalLink,
  QrCode,
  X,
  FileText,
  ClipboardCheck,
  ChevronLeft
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn, formatDate } from "../lib/utils";
import QRScanner from "../components/QRScanner";

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [authorizedPatients, setAuthorizedPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isScannerOpen, setScannerOpen] = useState(false);
  const [scanMessage, setScanMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [patientRecords, setPatientRecords] = useState<any[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);

  const fetchPatientDetails = async (patient: any) => {
    setSelectedPatient(patient);
    setLoadingRecords(true);
    try {
      const recordsQ = query(
        collection(db, "users", patient.patientId, "records"),
        orderBy("date", "desc")
      );
      const snapshot = await getDocs(recordsQ);
      setPatientRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error("Error fetching patient records:", err);
    } finally {
      setLoadingRecords(false);
    }
  };

  const handleScanSuccess = async (patientId: string) => {
    setScannerOpen(false);
    if (!user) return;

    try {
      // Logic: Request access automatically or show existing profile
      // For this demo, we'll create a pending access request if it doesn't exist
      // In a real app, you'd check if access already exists first
      
      await addDoc(collection(db, "access_requests"), {
        doctorId: user.uid,
        doctorName: user.displayName || "Dr. " + user.email?.split("@")[0],
        patientId: patientId,
        status: "pending",
        requestedAt: serverTimestamp(),
      });

      setScanMessage({ 
        type: "success", 
        text: "Access request sent successfully! Patient will be notified." 
      });
      
      setTimeout(() => setScanMessage(null), 5000);
    } catch (err) {
      console.error("Scan processing error:", err);
      setScanMessage({ type: "error", text: "Failed to process scan. Invalid identity code." });
      setTimeout(() => setScanMessage(null), 5000);
    }
  };

  useEffect(() => {
    if (!user) return;

    // Fetch active access controls for this doctor
    const accessQuery = query(
      collection(db, "access_controls"),
      where("doctorId", "==", user.uid),
      where("status", "==", "active")
    );

    const unsubscribe = onSnapshot(accessQuery, async (snapshot) => {
      const patientDataPromises = snapshot.docs.map(async (accessDoc) => {
        const data = accessDoc.data();
        const patientDoc = await getDoc(doc(db, "users", data.patientId));
        return { 
          accessId: accessDoc.id, 
          patientId: data.patientId,
          permissions: data.permissions,
          ...(patientDoc.exists() ? patientDoc.data() : { name: "Unknown Patient" })
        };
      });

      const patients = await Promise.all(patientDataPromises);
      setAuthorizedPatients(patients);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const filteredPatients = authorizedPatients.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Clinical Overview</h1>
          <p className="text-text-muted mt-1 font-medium">Monitoring {authorizedPatients.length} active patients in your network.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setScannerOpen(true)}
            className="flex items-center gap-3 px-6 py-3 bg-white/5 border border-white/10 text-text-primary rounded-xl font-black text-sm hover:bg-white/10 transition-all"
          >
            <QrCode className="h-5 w-5 text-brand-blue" />
            Scan Identity
          </button>
          <button className="flex items-center gap-3 px-6 py-3 bg-brand-blue text-white rounded-xl font-black text-sm hover:opacity-90 transition-all shadow-lg shadow-blue-500/20">
            <UserPlus className="h-5 w-5" />
            Request Link
          </button>
        </div>
      </header>

      <AnimatePresence>
        {scanMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={cn(
              "p-4 rounded-2xl flex items-center justify-center text-center font-bold text-sm",
              scanMessage.type === "success" ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-500" : "bg-red-500/10 border border-red-500/20 text-red-500"
            )}
          >
            {scanMessage.text}
          </motion.div>
        )}
      </AnimatePresence>

      {isScannerOpen && (
        <QRScanner onScanSuccess={handleScanSuccess} onClose={() => setScannerOpen(false)} />
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Network" value={authorizedPatients.length.toString()} icon={Users} color="text-blue-500" bg="bg-blue-500/10" />
        <StatCard title="Today's Session" value="8" icon={Calendar} color="text-indigo-500" bg="bg-indigo-500/10" />
        <StatCard title="Priority Logs" value="2" icon={Clock} color="text-amber-500" bg="bg-amber-500/10" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Patient List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between px-2 gap-4">
            <h2 className="text-xl font-extrabold text-text-primary">Patient Directory</h2>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
              <input 
                type="text" 
                placeholder="Search patient registry..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 bg-bg-card border border-border-subtle rounded-xl text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 w-full sm:w-64"
              />
            </div>
          </div>

          <div className="card-elegant !p-0 overflow-hidden shadow-2xl shadow-black/50">
            {loading ? (
              <div className="p-20 flex justify-center"><Loader2 className="animate-spin text-brand-blue h-8 w-8" /></div>
            ) : filteredPatients.length > 0 ? (
              <div className="divide-y divide-border-subtle/50">
                {filteredPatients.map((patient) => (
                  <div 
                    key={patient.patientId} 
                    onClick={() => fetchPatientDetails(patient)}
                    className="p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center gap-5">
                      <div className="h-14 w-14 rounded-full bg-white/5 border border-white/5 flex items-center justify-center text-text-primary font-black text-xl">
                        {patient.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-extrabold text-text-primary text-lg">{patient.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-text-muted font-medium">{patient.email}</span>
                          <span className="tag-elegant tag-blue">{patient.bloodGroup || "B+"}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <button className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 text-white rounded-lg text-[11px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">
                        <FilePlus className="h-3.5 w-3.5 text-brand-blue" />
                        Clinical Note
                      </button>
                      <button className="p-3 bg-white/5 rounded-lg text-text-muted hover:text-brand-blue transition-all">
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-20 text-center">
                <Users className="h-16 w-16 text-text-muted opacity-20 mx-auto mb-4" />
                <p className="text-text-muted font-medium">Registry is currently clear.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Sidebar */}
        <div className="space-y-6">
          <h2 className="text-xl font-extrabold text-text-primary px-2">Global Live Feed</h2>
          <div className="card-elegant space-y-8 bg-gradient-to-b from-bg-card to-[#121212]">
            <ActivityItem 
              title="Prescription Issued" 
              desc="Sarah Miller • Asthma Plan" 
              time="2h ago" 
              icon={FilePlus} 
              color="text-blue-500" 
            />
            <ActivityItem 
              title="Identity Match" 
              desc="James Wilson • Access Verified" 
              time="5h ago" 
              icon={UserPlus} 
              color="text-emerald-500" 
            />
            <ActivityItem 
              title="Session Ended" 
              desc="Robert Fox • General Check" 
              time="Yesterday" 
              icon={Activity} 
              color="text-text-muted" 
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedPatient && (
          <div className="fixed inset-0 z-[110] flex items-center justify-end">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPatient(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative w-full max-w-2xl h-full bg-bg-sidebar border-l border-white/10 shadow-4xl flex flex-col"
            >
              <div className="p-8 border-b border-white/5 bg-white/[0.01] flex items-center justify-between">
                <div className="flex items-center gap-6">
                   <button onClick={() => setSelectedPatient(null)} className="p-3 bg-white/5 rounded-xl text-text-muted hover:text-white">
                     <ChevronLeft className="h-5 w-5" />
                   </button>
                   <div>
                     <h2 className="text-2xl font-black text-text-primary tracking-tight">{selectedPatient.name}</h2>
                     <p className="text-xs text-text-muted font-black uppercase tracking-widest mt-1">EMR Index: {selectedPatient.patientId.slice(0, 8)}</p>
                   </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="tag-elegant tag-blue">{selectedPatient.bloodGroup || "B+"}</span>
                  <button onClick={() => setSelectedPatient(null)} className="p-3 bg-white/5 rounded-xl text-text-muted hover:text-red-500">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-8 no-scrollbar">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-6 bg-white/[0.02] border border-white/5 rounded-2xl">
                    <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">Primary Diagnosis</p>
                    <p className="text-sm font-bold text-text-primary">{selectedPatient.diseases?.length ? selectedPatient.diseases.join(", ") : "Stable / No chronic conditions"}</p>
                  </div>
                  <div className="p-6 bg-white/[0.02] border border-white/5 rounded-2xl">
                    <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-2">Sensitivity Markers</p>
                    <p className="text-sm font-bold text-amber-500">{selectedPatient.allergies?.length ? selectedPatient.allergies.join(", ") : "None Detected"}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-black text-text-primary flex items-center gap-3">
                    <FileText className="h-5 w-5 text-brand-blue" />
                    Medical Timeline
                  </h3>
                  {loadingRecords ? (
                    <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-brand-blue h-6 w-6" /></div>
                  ) : patientRecords.length > 0 ? (
                    <div className="space-y-3">
                      {patientRecords.map((record) => (
                        <div key={record.id} className="p-5 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-all cursor-pointer">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 bg-brand-blue/10 rounded-xl flex items-center justify-center text-brand-blue">
                              <ClipboardCheck className="h-5 w-5" />
                            </div>
                            <div>
                               <p className="text-sm font-extrabold text-text-primary capitalize">{record.type}</p>
                               <p className="text-xs text-text-muted mt-0.5">{record.title} • {formatDate(record.date)}</p>
                            </div>
                          </div>
                          <ExternalLink className="h-4 w-4 text-text-muted" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-12 border-2 border-dashed border-white/5 rounded-3xl text-center">
                       <p className="text-text-muted text-sm font-medium">No verified clinical history available.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-8 border-t border-white/5 bg-white/[0.01]">
                <button className="w-full py-4 bg-brand-blue text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/20 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-3">
                  <FilePlus className="h-4 w-4" />
                  Append New Clinical Entry
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, bg }: any) {
  return (
    <div className="card-elegant flex items-center gap-5 transition-all hover:translate-y-[-4px] hover:shadow-2xl shadow-black/40 group">
      <div className={cn("h-14 w-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform", bg)}>
        <Icon className={cn("h-7 w-7", color)} />
      </div>
      <div>
        <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mb-1">{title}</p>
        <p className="text-xl font-extrabold text-text-primary">{value}</p>
      </div>
    </div>
  );
}

function ActivityItem({ title, desc, time, icon: Icon, color }: any) {
  return (
    <div className="flex gap-4 group">
      <div className="h-10 w-10 bg-white/5 border border-white/5 rounded-xl flex items-center justify-center shrink-0">
        <Icon className={cn("h-5 w-5", color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-text-primary truncate">{title}</p>
        <p className="text-xs text-text-muted mt-0.5 truncate">{desc}</p>
        <p className="text-[10px] text-text-muted mt-1 font-black uppercase tracking-widest opacity-60">{time}</p>
      </div>
    </div>
  );
}
