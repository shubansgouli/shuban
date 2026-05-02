import React, { useState, useEffect } from "react";
import { useAuth } from "../App";
import { db } from "../lib/firebase";
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  serverTimestamp 
} from "firebase/firestore";
import { 
  Plus, 
  Bell, 
  Trash2, 
  Clock, 
  CheckCircle2, 
  Circle,
  AlertCircle,
  Loader2,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "../lib/utils";

export default function RemindersPage() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<any[]>([]);
  const [isModalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [medName, setMedName] = useState("");
  const [dosage, setDosage] = useState("");
  const [time, setTime] = useState("");
  const [frequency, setFrequency] = useState("Daily");

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "users", user.uid, "reminders"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setReminders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !medName || !time) return;

    try {
      await addDoc(collection(db, "users", user.uid, "reminders"), {
        patientId: user.uid,
        medicineName: medName,
        dosage: dosage,
        frequency: frequency,
        time: time,
        isActive: true,
        createdAt: serverTimestamp(),
      });
      setModalOpen(false);
      setMedName("");
      setDosage("");
      setTime("");
    } catch (err) {
      console.error("Error adding reminder:", err);
    }
  };

  const toggleReminder = async (reminderId: string, currentState: boolean) => {
    if (!user) return;
    const ref = doc(db, "users", user.uid, "reminders", reminderId);
    await updateDoc(ref, { isActive: !currentState });
  };

  const deleteReminder = async (reminderId: string) => {
    if (!user) return;
    await deleteDoc(doc(db, "users", user.uid, "reminders", reminderId));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 px-4 md:px-0">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Health Reminders</h1>
          <p className="text-text-muted mt-1 font-medium italic">Smart notifications for your regimen.</p>
        </div>
        <button 
          onClick={() => setModalOpen(true)}
          className="h-12 w-12 bg-brand-blue text-white rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 hover:opacity-90 transition-all font-black text-xl"
        >
          <Plus className="h-6 w-6" />
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="p-20 flex justify-center"><Loader2 className="animate-spin text-brand-blue h-8 w-8" /></div>
        ) : reminders.length > 0 ? (
          reminders.map((reminder) => (
            <div key={reminder.id} className="card-elegant flex items-center justify-between p-6 group">
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => toggleReminder(reminder.id, reminder.isActive)}
                  className="transition-transform active:scale-90"
                >
                  {reminder.isActive ? (
                    <CheckCircle2 className="h-8 w-8 text-emerald-500 fill-emerald-500/10" />
                  ) : (
                    <Circle className="h-8 w-8 text-text-muted opacity-40 hover:opacity-100 transition-opacity" />
                  )}
                </button>
                <div className="min-w-0">
                  <h3 className={cn(
                    "text-lg font-extrabold text-text-primary truncate",
                    !reminder.isActive && "opacity-40 line-through"
                  )}>{reminder.medicineName}</h3>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="flex items-center gap-1.5 text-xs text-text-muted font-black uppercase tracking-widest">
                      <Clock className="h-3.5 w-3.5" />
                      {reminder.time}
                    </span>
                    <span className="text-xs text-text-muted font-medium italic opacity-60">
                      {reminder.dosage && `${reminder.dosage} • `}{reminder.frequency}
                    </span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => deleteReminder(reminder.id)}
                className="p-3 text-text-muted hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            </div>
          ))
        ) : (
          <div className="p-20 border-2 border-dashed border-white/5 rounded-[2rem] text-center">
            <Bell className="h-16 w-16 text-text-muted opacity-10 mx-auto mb-4" />
            <p className="text-text-muted font-medium italic">No active protocols detected. Add a medication to start.</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={() => setModalOpen(false)} />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-bg-sidebar border border-white/10 rounded-[2.5rem] shadow-2xl p-10"
            >
              <button 
                onClick={() => setModalOpen(false)}
                className="absolute top-6 right-6 p-2 text-text-muted hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="text-2xl font-black text-text-primary mb-2 tracking-tight">Add Protocol</h2>
              <p className="text-sm text-text-muted mb-8 font-medium italic">Initialize a new medication reminder.</p>

              <form onSubmit={handleAddReminder} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] ml-2">Medicine Name</label>
                  <input 
                    required
                    type="text" 
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-medium placeholder:text-text-muted/30"
                    placeholder="e.g., Amoxicillin"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] ml-2">Dosage</label>
                    <input 
                      type="text" 
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-medium placeholder:text-text-muted/30"
                      placeholder="e.g., 500mg"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] ml-2">Schedule Time</label>
                    <input 
                      required
                      type="time" 
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-medium [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] ml-2">Cycle Frequency</label>
                   <select 
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-brand-blue/20 transition-all font-medium"
                   >
                     <option value="Daily" className="bg-[#1a1a1a]">Once Daily</option>
                     <option value="Twice Daily" className="bg-[#1a1a1a]">Twice Daily (Morning/Night)</option>
                     <option value="Thrice Daily" className="bg-[#1a1a1a]">Thrice Daily</option>
                     <option value="Weekly" className="bg-[#1a1a1a]">Weekly Cycle</option>
                   </select>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full py-4 bg-brand-blue text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-blue-500/20 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                  >
                    Confirm Protocol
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
