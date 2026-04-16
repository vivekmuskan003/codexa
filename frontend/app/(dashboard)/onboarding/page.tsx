'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/axios';
import { useUserStore } from '@/store/userStore';

const ROLES = ['Solo Developer', 'Team Lead', 'Freelancer', 'Student', 'Other'];
const LANGUAGES = ['JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'Rust', 'PHP', 'Ruby', 'C#', 'C++', 'Kotlin', 'Swift', 'Other'];

export default function OnboardingPage() {
  const router = useRouter();
  const { updateUser } = useUserStore();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);

  const toggleLang = (l: string) => setLanguages((prev) => prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]);

  const handleFinish = async () => {
    try {
      await api.post('/api/user/onboarding', { role, languages });
      updateUser({ onboardingComplete: true });
      toast.success('Welcome to Codexa!');
      router.push('/dashboard');
    } catch { toast.error('Something went wrong'); }
  };

  return (
    <div className="max-w-lg mx-auto py-12">
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className={`flex-1 h-1.5 rounded-full transition-colors ${s <= step ? 'bg-primary' : 'bg-border'}`} />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h1 className="text-2xl font-bold mb-2">What best describes you?</h1>
            <p className="text-text-secondary mb-6">Help us personalize your experience</p>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {ROLES.map((r) => (
                <button key={r} onClick={() => setRole(r)} className={`p-4 rounded-xl border text-left transition-all ${role === r ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/30'}`}>
                  {role === r && <Check size={14} className="mb-1" />}
                  <span className="font-medium text-sm">{r}</span>
                </button>
              ))}
            </div>
            <button onClick={() => role && setStep(2)} disabled={!role} className="btn-primary w-full flex items-center justify-center gap-2">
              Continue <ArrowRight size={16} />
            </button>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h1 className="text-2xl font-bold mb-2">Which languages do you use?</h1>
            <p className="text-text-secondary mb-6">Select all that apply</p>
            <div className="flex flex-wrap gap-2 mb-8">
              {LANGUAGES.map((l) => (
                <button key={l} onClick={() => toggleLang(l)} className={`px-3 py-1.5 rounded-full border text-sm transition-all ${languages.includes(l) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-text-secondary hover:border-primary/30'}`}>
                  {l}
                </button>
              ))}
            </div>
            <button onClick={() => setStep(3)} className="btn-primary w-full flex items-center justify-center gap-2">
              Continue <ArrowRight size={16} />
            </button>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="text-center">
            <div className="text-6xl mb-4">🚀</div>
            <h1 className="text-2xl font-bold mb-2">You&apos;re all set!</h1>
            <p className="text-text-secondary mb-8">Your workspace is ready. Start with a free code review.</p>
            <button onClick={handleFinish} className="btn-primary px-8 py-3 text-lg">
              Go to dashboard
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
