import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Baby } from '../types';
import { Book, Heart, Apple, Droplets, Sparkles, RefreshCw } from 'lucide-react';
import { getFeedingTip, FeedingTip } from '../services/geminiService';
import { getBabyAgeInMonths } from '../lib/constants';
import { toDate } from '../lib/utils';

export function FeedingGuide({ baby }: { baby: Baby }) {
  const [tips, setTips] = useState<FeedingTip[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTips = async () => {
    setLoading(true);
    const age = getBabyAgeInMonths(toDate(baby.dob));
    // In a real app, we'd fetch a list or more tips. 
    // Here we'll generate 3 unique ones by varying the prompt slightly if needed, 
    // or just fetch one highly relevant one for this view.
    const newTip = await getFeedingTip(age);
    setTips([newTip]);
    setLoading(false);
  };

  useEffect(() => {
    fetchTips();
  }, [baby.dob]);

  return (
    <div className="space-y-8 pb-12">
      <div className="px-2">
        <h2 className="text-3xl font-black text-[#4A4A4A] tracking-tight mb-2">Feeding Guide</h2>
        <p className="text-text-muted text-sm font-medium leading-relaxed">
          Nurturing {baby.name} with love and the right nutrition for a healthy future.
        </p>
      </div>

      <div className="space-y-6">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-text-muted gap-4">
             <RefreshCw className="animate-spin" />
             <p className="text-sm font-medium">Consulting expertise...</p>
          </div>
        ) : (
          tips.map((tip, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-brand-pink-bg rounded-[40px] p-8 shadow-sm border border-[#F8BBD0] relative overflow-hidden"
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-xl">
                  <CategoryEmoji category={tip.category} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#880E4F]">
                  {tip.category}
                </span>
              </div>
              <h3 className="text-2xl font-bold text-[#880E4F] mb-4 leading-tight">{tip.tip}</h3>
              <p className="text-[#AD1457] leading-relaxed italic font-medium">
                "{tip.explanation}"
              </p>
              
              <div className="mt-8 pt-8 border-t border-[#F8BBD0] flex items-center justify-between">
                <div className="flex -space-x-2">
                  <div className="w-8 h-8 rounded-full bg-pink-300 border-2 border-white shadow-sm" />
                  <div className="w-8 h-8 rounded-full bg-blue-300 border-2 border-white shadow-sm" />
                  <div className="w-8 h-8 rounded-full bg-green-300 border-2 border-white shadow-sm" />
                </div>
                <button 
                  onClick={fetchTips}
                  className="text-[10px] font-black uppercase tracking-widest text-[#C2185B] flex items-center gap-2 hover:opacity-70 transition-opacity"
                >
                  <RefreshCw size={12} strokeWidth={3} />
                  More Advice
                </button>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Static Quick Tips */}
      <section className="bg-white rounded-[40px] p-8 border border-border-soft shadow-sm">
        <h4 className="text-xl font-bold text-text-main mb-6">Golden Rules</h4>
        <div className="space-y-5">
          <StaticTip emoji="🧼" text="Always wash your hands before feeding." />
          <StaticTip emoji="🍼" text="Breast milk is best for the first 6 months." />
          <StaticTip emoji="🥣" text="Introduce solids slowly after 6 months." />
          <StaticTip emoji="✨" text="Keep baby's surroundings clean and safe." />
        </div>
      </section>
    </div>
  );
}

function CategoryEmoji({ category }: { category: string }) {
  const cat = category.toLowerCase();
  if (cat.includes('breast')) return "🍼";
  if (cat.includes('solid') || cat.includes('food')) return "🥣";
  return "💡";
}

function StaticTip({ emoji, text }: { emoji: string, text: string }) {
  return (
    <div className="flex items-center gap-4 text-text-main text-sm font-medium">
      <div className="w-10 h-10 bg-brand-blue-soft rounded-xl flex items-center justify-center text-lg">{emoji}</div>
      <p>{text}</p>
    </div>
  );
}
