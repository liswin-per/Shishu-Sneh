import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Baby as BabyIcon, Heart } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { collection, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { calculateMilestones } from '../lib/constants';

export function Onboarding({ onComplete }: { onComplete: () => void }) {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name || !dob) return;

    setLoading(true);
    try {
      const babyDob = new Date(dob);
      const babyRef = await addDoc(collection(db, 'babies'), {
        name,
        dob: babyDob,
        gender,
        userId: user.uid,
        createdAt: serverTimestamp()
      });

      // Create initial vaccination milestones
      const milestones = calculateMilestones(babyDob);
      const vaccinePromises = milestones.map(m => 
        addDoc(collection(db, 'babies', babyRef.id, 'vaccinations'), {
          babyId: babyRef.id,
          type: m.name,
          dueDate: Timestamp.fromDate(m.dueDate),
          status: 'pending',
          userId: user.uid,
          createdAt: serverTimestamp()
        })
      );
      
      await Promise.all(vaccinePromises);
      onComplete();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'babies');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-blue-bg p-6 flex flex-col justify-center max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-[40px] p-10 shadow-sm border border-border-soft"
      >
        <div className="w-20 h-20 bg-brand-pink-bg rounded-full flex items-center justify-center mb-8 text-4xl shadow-sm border-4 border-white">
          👶
        </div>
        
        <h1 className="text-3xl font-black text-[#4A4A4A] tracking-tight mb-2">Welcome, Mother</h1>
        <p className="text-text-muted mb-10 font-medium leading-relaxed">
          Tell us about your little one so we can support you both.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-[#A0AEC0] mb-3 ml-2">Baby's Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-brand-blue-bg border-2 border-transparent rounded-[24px] p-5 text-xl font-medium focus:border-brand-blue-accent transition-all outline-none"
              placeholder="e.g. Shishu"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-[#A0AEC0] mb-3 ml-2">Gender</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setGender('boy')}
                className={`py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border-2 ${
                  gender === 'boy' 
                    ? 'bg-brand-blue-bg border-brand-blue-accent text-brand-blue-accent' 
                    : 'bg-white border-border-soft text-text-muted hover:border-brand-blue-accent/30'
                }`}
              >
                👦 Boy
              </button>
              <button
                type="button"
                onClick={() => setGender('girl')}
                className={`py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 border-2 ${
                  gender === 'girl' 
                    ? 'bg-brand-pink-bg border-brand-pink-accent text-brand-pink-accent' 
                    : 'bg-white border-border-soft text-text-muted hover:border-brand-pink-accent/30'
                }`}
              >
                👧 Girl
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-[#A0AEC0] mb-3 ml-2">Date of Birth</label>
            <input
              type="date"
              required
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full bg-brand-blue-bg border-2 border-transparent rounded-[24px] p-5 text-xl font-medium focus:border-brand-blue-accent transition-all outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-blue-accent text-white py-5 rounded-[24px] font-black text-lg hover:opacity-90 active:scale-95 transition-all flex items-center justify-center gap-3 shadow-lg shadow-brand-blue-accent/20 disabled:opacity-50"
          >
            {loading ? 'Setting up...' : (
              <>
                Create Profile
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
