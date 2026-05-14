import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { Dashboard } from './components/Dashboard';
import { GrowthTracker } from './components/GrowthTracker';
import { VaccinationList } from './components/VaccinationList';
import { FeedingGuide } from './components/FeedingGuide';
import { Onboarding } from './components/Onboarding';
import { Baby } from './types';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from './lib/firebase';
import { cn, OperationType, handleFirestoreError } from './lib/utils';

function MainApp() {
  const { user, signIn, logout, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'home' | 'growth' | 'vaccine' | 'guide'>(() => {
    return (
      (localStorage.getItem('activeTab') as
        | 'home'
        | 'growth'
        | 'vaccine'
        | 'guide') || 'home'
    );
  });

  const [baby, setBaby] = useState<Baby | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (!user) {
      setBaby(null);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'babies'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          setBaby({
            id: snapshot.docs[0].id,
            ...snapshot.docs[0].data(),
          } as Baby);
        } else {
          setBaby(null);
        }

        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'babies');
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [user]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-blue-bg">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-brand-blue-accent border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-blue-bg p-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md"
        >
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-8 shadow-sm border-4 border-brand-pink-bg overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-4xl"
            >
              🤱
            </motion.div>
          </div>

          <h1 className="text-4xl font-black mb-4 text-[#4A4A4A] tracking-tight">
            Shishu-Sneh
          </h1>

          <p className="text-text-muted mb-8 font-medium">
            Supporting mothers with love and expertise.
          </p>

          <button
            onClick={() => {
              signIn();
            }}
            className="w-full bg-brand-blue-accent text-white py-4 px-8 rounded-2xl font-bold hover:opacity-90 transition-opacity shadow-lg"
          >
            Namaste, Sign In
          </button>
        </motion.div>
      </div>
    );
  }

  if (!baby) {
    return <Onboarding onComplete={() => {}} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <Dashboard baby={baby} onNavigate={setActiveTab} />;

      case 'growth':
        return <GrowthTracker baby={baby} />;

      case 'vaccine':
        return <VaccinationList baby={baby} />;

      case 'guide':
        return <FeedingGuide baby={baby} />;

      default:
        return <Dashboard baby={baby} onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-brand-blue-bg pb-32 font-sans text-text-main">
      <header className="px-6 pt-10 pb-6 flex justify-between items-center bg-transparent backdrop-blur-sm sticky top-0 z-20 max-w-xl mx-auto w-full">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-brand-pink-bg rounded-full border-4 border-white shadow-sm flex items-center justify-center overflow-hidden text-2xl">
            🤱
          </div>

          <div>
            <h2 className="text-2xl font-bold text-[#4A4A4A] tracking-tight">
              Shishu-Sneh
            </h2>

            <p className="text-text-muted text-sm font-medium">
              Namaste, {user.displayName?.split(' ')[0] || 'Mother'}
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="p-2 text-text-muted hover:text-red-500 transition-colors bg-white rounded-full shadow-sm border border-border-soft"
        >
          <LogOut size={18} />
        </button>
      </header>

      <main className="max-w-xl mx-auto relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="p-6"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-border-soft px-8 py-5 flex justify-between items-center max-w-xl mx-auto shadow-[0_-4px_30px_rgba(0,0,0,0.05)] rounded-t-[40px] z-50">
        <NavButton
          active={activeTab === 'home'}
          onClick={() => setActiveTab('home')}
          icon="🏠"
          label="HOME"
        />

        <NavButton
          active={activeTab === 'growth'}
          onClick={() => setActiveTab('growth')}
          icon="📈"
          label="GROWTH"
        />

        <NavButton
          active={activeTab === 'vaccine'}
          onClick={() => setActiveTab('vaccine')}
          icon="🛡️"
          label="VACCINE"
        />

        <NavButton
          active={activeTab === 'guide'}
          onClick={() => setActiveTab('guide')}
          icon="📖"
          label="GUIDE"
        />
      </nav>
    </div>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        onClick();
      }}
      className={cn(
        "flex flex-col items-center gap-1 transition-all duration-300",
        active ? "scale-105" : "opacity-40"
      )}
    >
      <div
        className={cn(
          "w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-all",
          active && "bg-brand-pink-bg shadow-sm"
        )}
      >
        {icon}
      </div>

      <span
        className={cn(
          "text-[10px] font-black tracking-tighter",
          active ? "text-brand-pink-accent" : "text-text-main"
        )}
      >
        {label}
      </span>
    </button>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}