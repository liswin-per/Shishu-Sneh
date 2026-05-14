import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Baby, WeightRecord } from '../types';
import { collection, query, orderBy, onSnapshot, addDoc, Timestamp, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Scale } from 'lucide-react';
import { format } from 'date-fns';
import { OperationType, handleFirestoreError, toDate } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { getBabyAgeInMonths } from '../lib/constants';

const DEFAULT_MILESTONES = [
  { id: 'm1', title: 'Is the baby holding their head up?', ageMonth: 2 },
  { id: 'm2', title: 'Starts to push up when on tummy?', ageMonth: 4 },
  { id: 'm3', title: 'Rolls from tummy to back?', ageMonth: 6 },
  { id: 'm4', title: 'Sits without support?', ageMonth: 9 },
  { id: 'm5', title: 'Stands holding on to furniture?', ageMonth: 12 },
];

export function GrowthTracker({ baby }: { baby: Baby }) {
  const { user } = useAuth();
  const [weights, setWeights] = useState<WeightRecord[]>([]);
  const [milestones, setMilestones] = useState<Record<string, boolean>>({});
  const [newWeight, setNewWeight] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddWeight, setShowAddWeight] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'babies', baby.id, 'weightRecords'),
      orderBy('date', 'asc')
    );

    const unsubscribeWeights = onSnapshot(q, (snapshot) => {
      setWeights(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WeightRecord)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `babies/${baby.id}/weightRecords`);
    });

    const mq = collection(db, 'babies', baby.id, 'milestones');
    const unsubscribeMilestones = onSnapshot(mq, (snapshot) => {
      const msData: Record<string, boolean> = {};
      snapshot.docs.forEach(doc => {
        msData[doc.id] = doc.data().achieved;
      });
      setMilestones(msData);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `babies/${baby.id}/milestones`);
    });

    return () => {
      unsubscribeWeights();
      unsubscribeMilestones();
    };
  }, [baby.id]);

  const handleToggleMilestone = async (mId: string) => {
    const isAchieved = milestones[mId];
    try {
      await setDoc(doc(db, 'babies', baby.id, 'milestones', mId), {
        achieved: !isAchieved,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `milestones/${mId}`);
    }
  };

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newWeight) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'babies', baby.id, 'weightRecords'), {
        babyId: baby.id,
        weight: parseFloat(newWeight),
        date: Timestamp.now(),
        userId: user.uid
      });
      setNewWeight('');
      setShowAddWeight(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'weightRecords');
    } finally {
      setLoading(false);
    }
  };

  const chartData = weights
    .filter(w => w.date)
    .map(w => {
      const dateVal = toDate(w.date);
      return {
        date: dateVal ? format(dateVal, 'MMM d') : 'N/A',
        weight: w.weight
      };
    });

  return (
    <div className="space-y-8 pb-32">
      {/* Chart Section */}
      <section className="px-6">
        <div className="bg-white rounded-[40px] p-8 shadow-sm border border-border-soft overflow-hidden relative">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h3 className="text-2xl font-bold flex items-center gap-2">
                <span className="text-3xl">📈</span> {baby.name}'s Growth
              </h3>
              <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest mt-1">Weight Journey</p>
            </div>
            <button 
              onClick={() => setShowAddWeight(true)}
              className="w-12 h-12 bg-brand-blue-accent text-white rounded-2xl flex items-center justify-center text-xl shadow-lg shadow-brand-blue-accent/30 active:scale-95 transition-transform"
            >
              +
            </button>
          </div>
          
          <div className="h-[200px] w-full -ml-8">
            {weights.length > 0 ? (
              <ResponsiveContainer width="112%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1E8ED" />
                  <XAxis 
                    dataKey="date" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#A0AEC0', fontWeight: 'bold' }} 
                    dy={10}
                  />
                  <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', padding: '16px' }} 
                  />
                  <Line 
                    type="monotone" 
                    dataKey="weight" 
                    stroke="#2196F3" 
                    strokeWidth={4} 
                    dot={{ r: 6, fill: '#2196F3', strokeWidth: 3, stroke: '#fff' }}
                    activeDot={{ r: 8, stroke: '#fff', strokeWidth: 3, fill: '#2196F3' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-text-muted">
                <Scale size={48} className="mb-2 opacity-20" />
                <p className="text-sm font-medium">Start recording growth</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-[#EDF2F7]">
            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mb-2">Weight</p>
              <p className="text-2xl font-black text-text-main">
                {weights.length > 0 ? weights[weights.length - 1].weight : '--'} 
                <span className="text-sm font-normal text-text-muted ml-0.5">kg</span>
              </p>
            </div>
            <div className="text-center border-l border-r border-[#EDF2F7]">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mb-2">Age</p>
              <p className="text-2xl font-black text-text-main">
                {getBabyAgeInMonths(toDate(baby.dob))} 
                <span className="text-sm font-normal text-text-muted ml-0.5">mo</span>
              </p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mb-2">Status</p>
              <p className="text-2xl font-black text-brand-green-accent">Growing</p>
            </div>
          </div>
        </div>
      </section>

      {/* Milestones Section */}
      <section className="px-6">
        <div className="bg-white rounded-[40px] p-8 border border-border-soft shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-black text-text-main tracking-tight italic">Milestones</h3>
              <p className="text-text-muted text-[10px] font-bold uppercase tracking-widest mt-1">Development Checklist</p>
            </div>
            <div className="w-12 h-12 bg-brand-pink-bg rounded-2xl flex items-center justify-center text-2xl">
              👶
            </div>
          </div>

          <div className="space-y-4">
            {DEFAULT_MILESTONES.map((m) => (
              <button
                key={m.id}
                onClick={() => handleToggleMilestone(m.id)}
                className={`w-full flex items-center gap-4 p-5 rounded-3xl border-2 transition-all text-left ${
                  milestones[m.id] 
                    ? 'bg-brand-green-bg border-brand-green-accent/30' 
                    : 'bg-white border-border-soft hover:border-brand-pink-accent/20'
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg border-2 transition-colors shrink-0 ${
                  milestones[m.id]
                    ? 'bg-brand-green-accent border-brand-green-accent text-white'
                    : 'bg-transparent border-border-soft text-transparent'
                }`}>
                  ✓
                </div>
                <div className="flex-1">
                  <p className={`font-black text-sm tracking-tight leading-tight transition-colors ${milestones[m.id] ? 'text-brand-green-accent' : 'text-text-main'}`}>
                    {m.title}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mt-1.5 opacity-60">
                    Typically around {m.ageMonth} months
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Weight Modal */}
      <AnimatePresence>
        {showAddWeight && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center px-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[40px] p-8 w-full max-w-sm border border-border-soft shadow-2xl"
            >
              <h4 className="text-2xl font-black text-text-main mb-2">New Weight</h4>
              <p className="text-text-muted text-sm mb-6 font-medium">Keep tracking your baby's growth.</p>
              
              <form onSubmit={handleAddWeight}>
                <div className="relative mb-8">
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="0.0"
                    className="w-full text-5xl font-black text-center py-6 focus:outline-none placeholder:text-border-soft bg-transparent border-b-2 border-border-soft focus:border-brand-blue-accent"
                    autoFocus
                  />
                  <span className="absolute right-4 bottom-8 text-xl font-bold text-text-muted">kg</span>
                </div>
                
                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowAddWeight(false)}
                    className="flex-1 py-5 rounded-2xl bg-[#EDF2F7] text-text-main font-bold hover:bg-[#E2E8F0] transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="flex-[2] py-5 rounded-2xl bg-brand-blue-accent text-white font-bold shadow-lg shadow-brand-blue-accent/30 hover:bg-brand-blue-accent/90 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Logging...' : 'Save Record'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Small History List */}
      <section className="px-6">
        <h4 className="text-[10px] font-black uppercase tracking-widest text-[#A0AEC0] mb-4 ml-2">Recent Weights</h4>
        <div className="space-y-3">
          {weights.slice().reverse().slice(0, 3).map((w) => (
            <div key={w.id} className="bg-white p-6 rounded-3xl border border-border-soft flex justify-between items-center">
              <div>
                <p className="text-xl font-black text-text-main">{w.weight} <span className="text-sm font-normal text-text-muted">kg</span></p>
                <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mt-1">
                  {w.date ? format(toDate(w.date), 'MMM d, yyyy') : 'Loading...'}
                </p>
              </div>
              <div className="w-10 h-10 bg-brand-blue-bg rounded-xl flex items-center justify-center text-xl">
                ⚖️
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
