import React, { useState, useEffect } from "react";
import { useAuth } from "../App";
import { db } from "../lib/firebase";
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp 
} from "firebase/firestore";
import { 
  FilePlus, 
  FileText, 
  Search, 
  Tag, 
  Calendar,
  Loader2,
  ExternalLink,
  ChevronRight,
  Filter,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn, formatDate } from "../lib/utils";

export default function RecordsPage() {
  const { user } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "users", user.uid, "records"),
      orderBy("date", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRecords(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("prescription");
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle) return;

    try {
      await addDoc(collection(db, "users", user.uid, "records"), {
        patientId: user.uid,
        title: newTitle,
        type: newType,
        date: newDate,
        createdAt: serverTimestamp(),
        fileUrl: "", // In a real app, this would be a Firebase Storage URL
      });
      setModalOpen(false);
      setNewTitle("");
    } catch (err) {
      console.error("Upload error:", err);
    }
  };

  const filteredRecords = records.filter(r => {
    const matchesSearch = r.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || r.type === filterType;
    return matchesSearch && matchesType;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-4 md:px-0">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Clinical Repository</h1>
          <p className="text-sm text-text-muted mt-1 font-medium italic">Immutable medical logs and reports.</p>
        </div>
        <button 
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-3 px-6 py-4 bg-brand-blue text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:opacity-90 transition-all shadow-xl shadow-blue-500/20"
        >
          <FilePlus className="h-5 w-5" />
          Archive New Script
        </button>
      </header>

      <div className="flex flex-col md:flex-row gap-6 px-4 md:px-0">
        <div className="flex-1 relative">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-text-muted" />
           <input 
             type="text" 
             placeholder="Search clinical registry..." 
             value={searchTerm}
             onChange={(e) => setSearchTerm(e.target.value)}
             className="w-full pl-12 pr-6 py-4 bg-bg-card border border-border-subtle rounded-2xl text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 font-medium"
           />
        </div>
        <div className="flex items-center gap-3 bg-bg-card border border-border-subtle rounded-2xl px-4 overflow-x-auto no-scrollbar py-2 md:py-0">
          <Filter className="h-4 w-4 text-text-muted shrink-0" />
          {["all", "prescription", "report", "history"].map(type => (
            <button 
              key={type}
              onClick={() => setFilterType(type)}
              className={cn(
                "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap",
                filterType === type ? "bg-brand-blue text-white" : "text-text-muted hover:bg-white/5"
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 px-4 md:px-0">
        {loading ? (
          <div className="p-20 flex justify-center"><Loader2 className="animate-spin text-brand-blue h-8 w-8" /></div>
        ) : filteredRecords.length > 0 ? (
          filteredRecords.map((record) => (
            <div key={record.id} className="card-elegant flex items-center justify-between group hover:bg-white/[0.02]">
              <div className="flex items-center gap-6">
                <div className="h-16 w-16 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-center text-brand-blue group-hover:scale-110 transition-transform">
                  <FileText className="h-8 w-8" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-extrabold text-text-primary truncate uppercase tracking-tight">{record.title}</h3>
                  <div className="flex flex-wrap items-center gap-4 mt-1.5">
                    <span className="flex items-center gap-1.5 text-[10px] font-black text-text-muted uppercase tracking-widest">
                       <Calendar className="h-3.5 w-3.5" />
                       {formatDate(record.date)}
                    </span>
                    <span className={cn(
                      "tag-elegant",
                      record.type === 'prescription' ? "tag-blue" : record.type === 'report' ? "tag-emerald" : "tag-muted"
                    )}>{record.type}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button className="hidden sm:flex p-3 text-text-muted hover:text-white transition-all">
                  <ExternalLink className="h-5 w-5" />
                </button>
                <div className="h-10 w-px bg-white/5 mx-2" />
                <button className="p-3 bg-white/5 rounded-xl text-text-muted hover:text-brand-blue transition-all">
                  <ChevronRight className="h-6 w-6" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="p-32 text-center border-2 border-dashed border-white/5 rounded-[3rem]">
            <FileText className="h-20 w-20 text-text-muted opacity-10 mx-auto mb-6" />
            <p className="text-text-muted font-medium italic text-lg">No records found matching your trajectory.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <div className="absolute inset-0 bg-black/95 backdrop-blur-3xl" onClick={() => setModalOpen(false)} />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-2xl bg-bg-sidebar border border-white/10 rounded-[3rem] shadow-4xl p-12"
            >
              <button 
                onClick={() => setModalOpen(false)}
                className="absolute top-8 right-8 p-3 text-text-muted hover:text-white transition-colors"
              >
                <X className="h-6 w-6" />
              </button>

              <div className="mb-10">
                <h2 className="text-4xl font-black text-text-primary tracking-tighter">Clinical Log Initialization</h2>
                <p className="text-base text-text-muted mt-2 font-medium italic opacity-70">Register a new document into your medical history.</p>
              </div>

              <form onSubmit={handleUpload} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[11px] font-black text-text-muted uppercase tracking-[0.4em] ml-2">Document Title</label>
                  <input 
                    required
                    type="text" 
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 text-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-bold placeholder:text-text-muted/20"
                    placeholder="e.g., Annual Cardiovascular Review"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-text-muted uppercase tracking-[0.4em] ml-2">Document Category</label>
                    <select 
                      value={newType}
                      onChange={(e) => setNewType(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 text-base text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-bold"
                    >
                      <option value="prescription" className="bg-bg-sidebar">Rx: Prescription</option>
                      <option value="report" className="bg-bg-sidebar">Clinical Report</option>
                      <option value="history" className="bg-bg-sidebar">Medical History</option>
                      <option value="other" className="bg-bg-sidebar">Other Meta-Data</option>
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[11px] font-black text-text-muted uppercase tracking-[0.4em] ml-2">Timeline Date</label>
                    <input 
                      required
                      type="date" 
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-[1.5rem] px-8 py-5 text-base text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-bold [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="pt-6">
                  <button 
                    type="submit"
                    className="w-full py-6 bg-brand-blue text-white rounded-[1.5rem] font-black uppercase tracking-[0.25em] text-sm shadow-2xl shadow-blue-500/20 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-4"
                  >
                    Commit to Registry
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
