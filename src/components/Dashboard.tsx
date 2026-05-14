import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Baby, Vaccination, WeightRecord } from '../types';
import { query, collection, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { format } from 'date-fns';
import { Calendar, Quote } from 'lucide-react';
import { getFeedingTip, FeedingTip } from '../services/geminiService';
import { getBabyAgeInMonths } from '../lib/constants';
import { OperationType, handleFirestoreError, toDate } from '../lib/utils';

export function Dashboard({ baby, onNavigate }: { baby: Baby, onNavigate: (tab: 'home' | 'growth' | 'vaccine' | 'guide') => void }) {
  const [nextVaccine, setNextVaccine] = useState<Vaccination | null>(null);
  const [feedingTip, setFeedingTip] = useState<FeedingTip | null>(null);
  const [latestWeight, setLatestWeight] = useState<WeightRecord | null>(null);

  useEffect(() => {
    // Get next pending vaccine
    const vq = query(
      collection(db, 'babies', baby.id, 'vaccinations'),
      where('status', '==', 'pending'),
      orderBy('dueDate', 'asc'),
      limit(1)
    );

    const vUnsubscribe = onSnapshot(vq, (snapshot) => {
      if (!snapshot.empty) {
        setNextVaccine({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Vaccination);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `babies/${baby.id}/vaccinations`);
    });

    // Get latest weight record
    const wq = query(
      collection(db, 'babies', baby.id, 'weightRecords'),
      orderBy('date', 'desc'),
      limit(1)
    );

    const wUnsubscribe = onSnapshot(wq, (snapshot) => {
      if (!snapshot.empty) {
        setLatestWeight({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as WeightRecord);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `babies/${baby.id}/weightRecords`);
    });

    return () => {
      vUnsubscribe();
      wUnsubscribe();
    };
  }, [baby.id]);

  useEffect(() => {
    const age = getBabyAgeInMonths(toDate(baby.dob));
    getFeedingTip(age).then(setFeedingTip);
  }, [baby.dob]);

  const greeting = baby.gender === 'girl' 
    ? "Hello Little Princess 👑" 
    : "Hello Little Hero! 🦸";

  return (
    <div className="space-y-6">
      {/* Baby Hero Section */}
      <section className="bg-white rounded-[40px] p-8 shadow-sm border border-border-soft text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-brand-pink-bg opacity-30" />
        <h2 className="text-3xl font-black text-[#4A4A4A] tracking-tight mb-1 italic">"{baby.name}"</h2>
        <p className={`text-sm font-black uppercase tracking-widest mb-4 ${baby.gender === 'girl' ? 'text-brand-pink-accent' : 'text-brand-blue-accent'}`}>
          {greeting}
        </p>
        <p className="text-text-muted text-[10px] font-bold uppercase tracking-[0.2em] mb-8">Nurtured with Shishu-Sneh</p>

        <div className="grid grid-cols-3 gap-4">
          <div className="flex flex-col items-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mb-1">Weight</p>
            <p className="text-2xl font-black text-text-main">
              {latestWeight ? latestWeight.weight : '--'} 
              <span className="text-sm font-normal text-text-muted ml-0.5">kg</span>
            </p>
          </div>
          <div className="flex flex-col items-center border-l border-r border-[#EDF2F7]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mb-1">Age</p>
            <p className="text-2xl font-black text-text-main">
              {getBabyAgeInMonths(toDate(baby.dob))} 
              <span className="text-sm font-normal text-text-muted ml-0.5">mo</span>
            </p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0AEC0] mb-1">Status</p>
            <p className="text-2xl font-black text-brand-green-accent">Healthy</p>
          </div>
        </div>
      </section>

      {/* Next Vaccine Card */}
      <section>
        {nextVaccine ? (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-brand-blue-soft rounded-[40px] p-8 border border-[#BBDEFB] shadow-sm relative overflow-hidden group cursor-default"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-3xl shadow-sm">
                💉
              </div>
              <span className="bg-white px-4 py-1 rounded-full text-[10px] font-bold text-[#1976D2] uppercase tracking-widest border border-[#90CAF9]">
                Due {format(toDate(nextVaccine.dueDate), 'MMM d')}
              </span>
            </div>
            <h3 className="text-2xl font-bold text-[#0D47A1] mb-2">{nextVaccine.type}</h3>
            <p className="text-[#1976D2] mb-6 opacity-80 leading-relaxed text-sm">
              Visit the Primary Health Center for the next dose.
            </p>
            <button 
              onClick={() => onNavigate('vaccine')}
              className="w-full bg-white text-[#1976D2] font-bold py-4 rounded-2xl shadow-sm border border-[#90CAF9] text-sm tracking-tight active:scale-95 transition-transform"
            >
              Vaccination Guide
            </button>
          </motion.div>
        ) : (
          <div className="bg-white rounded-[40px] p-8 text-center border border-dashed border-border-soft">
            <p className="text-text-muted text-sm font-medium">All vaccinations are currently up to date!</p>
          </div>
        )}
      </section>

      {/* Feeding Tip Card */}
      <section>
        {feedingTip && (
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-brand-pink-bg rounded-[40px] p-8 border border-[#F8BBD0] shadow-sm flex flex-col"
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="text-2xl">💡</span>
              <h3 className="text-xl font-bold text-[#880E4F]">Feeding Tip of the Day</h3>
            </div>
            <p className="text-[#AD1457] text-lg leading-relaxed italic font-medium">
              "{feedingTip.explanation}"
            </p>
            <div className="mt-6 flex items-center gap-3">
              <div className="w-10 h-10 bg-[#F48FB1] rounded-full flex items-center justify-center text-white font-bold text-xs">AI</div>
              <span className="text-[#C2185B] text-sm font-medium">Personalized for {getBabyAgeInMonths(toDate(baby.dob))} months</span>
            </div>
          </motion.div>
        )}
      </section>
    </div>
  );
}
