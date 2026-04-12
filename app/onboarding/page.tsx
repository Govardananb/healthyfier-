'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const slides = [
  {
    icon: 'restaurant',
    tag: 'Welcome',
    headline: ['Eat Smarter,', 'Live Better'],
    body: 'Track your meals and get personalized insights into your nutrition journey.',
    bg: 'from-emerald-50 to-teal-50',
  },
  {
    icon: 'qr_code_scanner',
    tag: 'AI Scanner',
    headline: ['Scan Any', 'Meal Instantly'],
    body: 'Point your camera at any food — Gemini Vision identifies it and gives you the full nutritional breakdown in seconds.',
    bg: 'from-teal-50 to-sky-50',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const isLast = step === slides.length - 1;
  const slide = slides[step];

  const handleNext = () => {
    if (!isLast) { setStep((s) => s + 1); return; }
    router.replace('/login');
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br ${slide.bg} flex flex-col transition-all duration-500`}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 pt-14 pb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>eco</span>
          </div>
          <span className="text-lg font-extrabold text-primary">Healthyfier</span>
        </div>
        <button
          onClick={() => router.replace('/login')}
          className="text-sm font-semibold text-outline hover:text-on-surface transition-colors"
        >
          Skip
        </button>
      </header>

      {/* Hero visual */}
      <div className="relative mx-6 mt-6 rounded-3xl overflow-hidden shadow-2xl shadow-primary/10 flex-shrink-0 max-h-64 aspect-square">
        <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary-container/20 flex items-center justify-center">
          <div className="w-32 h-32 rounded-full bg-white/60 backdrop-blur-sm flex items-center justify-center shadow-xl">
            <span
              className="material-symbols-outlined text-primary"
              style={{ fontSize: 72, fontVariationSettings: "'FILL' 1" }}
            >
              {slide.icon}
            </span>
          </div>
        </div>
        <div className="absolute bottom-4 right-4 glass p-3 rounded-2xl flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>nutrition</span>
          </div>
          <div>
            <div className="text-[9px] font-bold text-outline tracking-widest uppercase">Daily Goal</div>
            <div className="text-xs font-bold text-on-surface">Nutrients Tracked</div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-8 pt-10 pb-8">
        <span className="text-xs font-bold text-primary uppercase tracking-[0.2em] mb-2">{slide.tag}</span>
        <h1 className="text-4xl font-extrabold text-on-background leading-tight tracking-tight mb-4">
          {slide.headline[0]}<br />
          <span className="text-primary">{slide.headline[1]}</span>
        </h1>
        <p className="text-base text-outline leading-relaxed font-medium mb-auto">{slide.body}</p>

        {/* Dot indicators */}
        <div className="flex gap-2 mt-8 mb-8">
          {slides.map((_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-8 gradient-primary' : 'w-2 bg-surface-container-highest'}`}
            />
          ))}
        </div>

        <button
          onClick={handleNext}
          className="w-full h-14 gradient-primary text-on-primary rounded-full font-bold text-base shadow-xl shadow-primary/25 flex items-center justify-center gap-2 active:scale-95 transition-transform duration-150"
        >
          {isLast ? 'Get Started' : 'Next'}
          <span className="material-symbols-outlined text-xl">arrow_forward</span>
        </button>
        <p className="text-center text-sm text-outline mt-6 font-medium">
          Already have an account?{' '}
          <button onClick={() => router.push('/login')} className="text-primary font-bold hover:underline underline-offset-4">
            Log In
          </button>
        </p>
      </div>
    </div>
  );
}
