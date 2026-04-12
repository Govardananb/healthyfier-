'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { saveUserProfile, setOnboarded, logWeight } from '@/lib/storage';

export default function SetupPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Pre-fill name from Google/Auth display name
  useEffect(() => {
    if (!loading && !user) router.replace('/login');
    if (user?.displayName) setName(user.displayName.split(' ')[0]);
  }, [user, loading, router]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Please enter your name';
    if (!age || Number(age) < 10 || Number(age) > 100) e.age = 'Enter a valid age (10–100)';
    if (!height || Number(height) < 100 || Number(height) > 250) e.height = 'Enter height in cm (100–250)';
    if (!weight || Number(weight) < 20 || Number(weight) > 400) e.weight = 'Enter weight in kg (20–400)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || !user) return;
    setSaving(true);
    try {
      await saveUserProfile({
        uid: user.uid,
        displayName: name.trim(),
        email: user.email || '',
        photoURL: user.photoURL || undefined,
        calorieGoal: 2000,
        proteinGoal: 120,
        waterGoal: 2.5,
        weight: Number(weight),
        height: Number(height),
        age: Number(age),
      });
      await logWeight(user.uid, Number(weight));
      await setOnboarded(user.uid);
      router.replace('/home');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    {
      key: 'name',
      label: 'Your Name',
      icon: 'person',
      type: 'text',
      value: name,
      onChange: setName,
      placeholder: 'e.g. Alex',
      unit: '',
    },
    {
      key: 'age',
      label: 'Age',
      icon: 'cake',
      type: 'number',
      value: age,
      onChange: setAge,
      placeholder: 'e.g. 25',
      unit: 'yrs',
    },
    {
      key: 'height',
      label: 'Height',
      icon: 'height',
      type: 'number',
      value: height,
      onChange: setHeight,
      placeholder: 'e.g. 170',
      unit: 'cm',
    },
    {
      key: 'weight',
      label: 'Current Weight',
      icon: 'monitor_weight',
      type: 'number',
      value: weight,
      onChange: setWeight,
      placeholder: 'e.g. 70',
      unit: 'kg',
    },
  ];

  if (loading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="fixed -top-32 -right-32 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed -bottom-32 -left-32 w-96 h-96 bg-secondary-container/15 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm animate-fade-up">
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mb-4 shadow-xl shadow-primary/20">
            <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              waving_hand
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-on-surface tracking-tight text-center">
            Welcome{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}!
          </h1>
          <p className="text-sm text-on-surface-variant font-medium mt-1 text-center">
            Just a few details to personalize your experience
          </p>
        </div>

        {/* Form fields */}
        <div className="space-y-3 mb-6">
          {fields.map(({ key, label, icon, type, value, onChange, placeholder, unit }) => (
            <div key={key}>
              <div className={`flex items-center gap-3 bg-surface-container-lowest border rounded-2xl px-4 py-3 transition-all ${
                errors[key] ? 'border-error' : 'border-outline-variant/20 focus-within:border-primary'
              }`}>
                <span className="material-symbols-outlined text-outline text-xl flex-shrink-0">{icon}</span>
                <div className="flex-1">
                  <label className="text-[10px] font-bold text-outline-variant uppercase tracking-widest block mb-0.5">
                    {label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type={type}
                      value={value}
                      onChange={(e) => {
                        onChange(e.target.value);
                        setErrors((prev) => ({ ...prev, [key]: '' }));
                      }}
                      placeholder={placeholder}
                      className="flex-1 text-base font-bold text-on-surface bg-transparent focus:outline-none placeholder:text-outline placeholder:font-normal"
                    />
                    {unit && <span className="text-xs font-bold text-outline flex-shrink-0">{unit}</span>}
                  </div>
                </div>
              </div>
              {errors[key] && (
                <p className="text-xs text-error font-medium mt-1 ml-2">{errors[key]}</p>
              )}
            </div>
          ))}
        </div>

        {/* Note */}
        <div className="flex items-start gap-2 bg-primary/5 rounded-2xl px-4 py-3 mb-6">
          <span className="material-symbols-outlined text-primary text-base mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
            info
          </span>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Your calorie goal is set to <strong className="text-on-surface">2000 kcal</strong> by default. You can adjust this anytime from your profile.
          </p>
        </div>

        {/* Submit */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full h-14 gradient-primary text-on-primary rounded-full font-bold text-base shadow-xl shadow-primary/25 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-70"
        >
          {saving ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              Let&apos;s Go!
              <span className="material-symbols-outlined text-xl">rocket_launch</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
