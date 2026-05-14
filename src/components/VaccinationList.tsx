import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Baby, Vaccination } from '../types';
import { collection, query, orderBy, onSnapshot, updateDoc, doc, addDoc, Timestamp, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { format, isBefore } from 'date-fns';
import { CheckCircle2, Circle, ShieldCheck, RefreshCw } from 'lucide-react';
import { OperationType, handleFirestoreError, toDate } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { VACCINE_INFO, calculateMilestones } from '../lib/constants';

export function VaccinationList({ baby }: { baby: Baby }) {
  const { user } = useAuth();
  const [vaccines, setVaccines] = useState<Vaccination[]>([]);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'babies', baby.id, 'vaccinations'),
      orderBy('dueDate', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setVaccines(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vaccination)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `babies/${baby.id}/vaccinations`);
    });

    return unsubscribe;
  }, [baby.id]);

  const generateSchedule = async () => {
    if (!user || seeding) return;
    setSeeding(true);
    try {
      const milestones = calculateMilestones(toDate(baby.dob));
      const promises = milestones.map(m => 
        addDoc(collection(db, 'babies', baby.id, 'vaccinations'), {
          babyId: baby.id,
          type: m.name,
          dueDate: Timestamp.fromDate(m.dueDate),
          status: 'pending',
          userId: user.uid,
          createdAt: serverTimestamp()
        })
      );
      await Promise.all(promises);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'vaccinations');
    } finally {
      setSeeding(false);
    }
  };

  const toggleStatus = async (vaccine: Vaccination) => {
    try {
      await updateDoc(doc(db, 'babies', baby.id, 'vaccinations', vaccine.id), {
        status: vaccine.status === 'completed' ? 'pending' : 'completed'
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'vaccinations');
    }
  };

  const getDiseaseInfo = (type: string) => {
    const types = type.split(',').map(t => t.trim());
    const info = types.map(t => {
      // Try to match specific numbered versions first
      if (VACCINE_INFO[t]) return VACCINE_INFO[t];
      // Then try base name
      const baseType = t.replace(/\s?\d+$/, '').trim();
      return VACCINE_INFO[baseType] || t;
    }).filter(Boolean);
    return Array.from(new Set(info)).join(', ');
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="bg-[#E3F2FD] p-8 rounded-[40px] border border-[#BBDEFB] shadow-sm mb-10 flex items-center gap-5">
        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-3xl shadow-sm">
           🛡️
        </div>
        <div>
          <h3 className="text-2xl font-bold text-[#0D47A1]">Protection Log</h3>
          <p className="text-sm text-[#1976D2]/70 font-medium">Keeping {baby.name} safe and healthy.</p>
        </div>
      </div>

      <div className="space-y-5 px-6">
        {vaccines.length === 0 ? (
          <div className="text-center py-12 px-8 bg-white/50 rounded-[40px] border-2 border-dashed border-border-soft">
            <div className="text-4xl mb-4">📅</div>
            <h4 className="text-lg font-bold text-text-main mb-2">No schedule yet</h4>
            <p className="text-sm text-text-muted mb-8 leading-relaxed">
              We can generate a personalized immunization schedule for {baby.name} based on their birth date.
            </p>
            <button 
              onClick={generateSchedule}
              disabled={seeding}
              className="bg-brand-blue-accent text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 mx-auto shadow-lg shadow-brand-blue-accent/20 active:scale-95 transition-all disabled:opacity-50"
            >
              {seeding ? <RefreshCw className="animate-spin w-5 h-5" /> : null}
              Generate Full Schedule
            </button>
          </div>
        ) : (
          vaccines.map((v, idx) => (
            <motion.div
              key={v.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
              className={`p-6 rounded-[32px] border transition-all ${
                v.status === 'completed' 
                  ? 'bg-white opacity-60 border-brand-green-accent/30' 
                  : 'bg-white border-border-soft shadow-sm hover:shadow-md'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                  v.status === 'completed' 
                    ? 'bg-brand-green-accent text-white' 
                    : 'bg-brand-blue-bg text-brand-blue-accent transition-all'
                }`}>
                  {v.status === 'completed' ? 'was completed ✅' : 'yet to be put ⏳'}
                </div>
                {v.status !== 'completed' && isBefore(toDate(v.dueDate), new Date()) && (
                  <span className="text-[10px] text-red-500 font-black uppercase tracking-widest pt-1.5">Delayed ⚠️</span>
                )}
              </div>

              <h4 className="text-xl font-bold text-text-main mb-1">
                {v.type}
              </h4>
              <p className="text-text-muted text-xs font-medium mb-4 leading-relaxed">
                {v.status === 'completed' 
                  ? <>Has prevented {baby.name} from: <span className="text-brand-green-accent font-bold">{getDiseaseInfo(v.type)}</span></>
                  : <>Is going to prevent the child from: <span className="text-brand-blue-accent font-bold">{getDiseaseInfo(v.type)}</span></>
                }
              </p>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-border-soft/50">
                <div className="flex items-center gap-2 text-text-muted text-xs">
                  <span className="opacity-60 font-bold uppercase tracking-widest">Scheduled:</span>
                  <span className="font-bold text-text-main">
                    {format(toDate(v.dueDate), 'MMM d, yyyy')}
                  </span>
                </div>
                
                <button 
                  onClick={() => toggleStatus(v)}
                  className={`w-12 h-12 rounded-2xl transition-all flex items-center justify-center text-xl shadow-sm ${
                    v.status === 'completed' 
                      ? 'bg-brand-green-bg text-brand-green-accent border border-brand-green-accent/20' 
                      : 'bg-brand-blue-soft text-brand-blue-accent border border-brand-blue-accent/20 hover:bg-brand-blue-accent hover:text-white'
                  }`}
                >
                  {v.status === 'completed' ? '✓' : '+'}
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
