'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { getUserProfile, saveUserProfile, clearAllData, type UserProfile } from '@/lib/storage';

export default function ProfilePage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ calorieGoal: 2000, proteinGoal: 120, waterGoal: 2.5, weight: 70, height: 170, age: 25 });
  const [saved, setSaved] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    setDataLoading(true);
    getUserProfile(user.uid).then((p) => {
      if (p) {
        setProfile(p);
        setForm({
          calorieGoal: p.calorieGoal,
          proteinGoal: p.proteinGoal,
          waterGoal: p.waterGoal,
          weight: p.weight,
          height: p.height,
          age: p.age,
        });
      } else {
        // First time — initialize profile from Firebase Auth user
        const newProfile: UserProfile = {
          uid: user.uid,
          displayName: user.displayName || 'User',
          email: user.email || '',
          photoURL: user.photoURL || undefined,
          calorieGoal: 2000,
          proteinGoal: 120,
          waterGoal: 2.5,
          weight: 70,
          height: 170,
          age: 25,
        };
        saveUserProfile(newProfile).then(() => setProfile(newProfile));
      }
    }).finally(() => setDataLoading(false));
  }, [user]);

  const handleSave = async () => {
    if (!profile || !user) return;
    const updated: UserProfile = { ...profile, ...form };
    await saveUserProfile(updated);
    setProfile(updated);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleDeleteData = async () => {
    if (!user) return;
    if (confirm('Clear all your meal and profile data? This cannot be undone.')) {
      await clearAllData(user.uid);
      router.replace('/onboarding');
    }
  };

  const settingsGroups = [
    {
      title: 'Account Settings',
      items: [
        { icon: 'person_outline', label: 'Edit Profile', action: () => setEditing(true) },
        { icon: 'notifications_none', label: 'Notifications', action: () => {} },
        { icon: 'lock_outline', label: 'Privacy', action: () => {} },
        { icon: 'language', label: 'Language', badge: 'English', action: () => {} },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: 'help_outline', label: 'Help Center', action: () => {} },
        { icon: 'rate_review', label: 'Send Feedback', action: () => {} },
      ],
    },
  ];

  if (loading || dataLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-32">
      <TopBar />

      <main className="pt-24 px-5 max-w-screen-sm mx-auto space-y-6">
        {/* Profile Header */}
        <section className="flex flex-col items-center text-center space-y-3 animate-fade-up">
          <div className="relative">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-lg bg-surface-container-high flex items-center justify-center">
              {user?.photoURL ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photoURL} alt={user.displayName || 'Profile'} className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 56 }}>person</span>
              )}
            </div>
            <button className="absolute bottom-1 right-1 bg-primary text-white p-2 rounded-full border-2 border-white shadow-sm">
              <span className="material-symbols-outlined text-sm">edit</span>
            </button>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-on-surface">
              {user?.displayName || 'User'}
            </h1>
            <p className="text-on-surface-variant text-sm font-medium">{user?.email}</p>
          </div>
        </section>

        {/* Health Stats */}
        <section className="grid grid-cols-3 gap-3">
          {[
            { label: 'Weight', value: form.weight, unit: 'kg', key: 'weight' },
            { label: 'Height', value: form.height, unit: 'cm', key: 'height' },
            { label: 'Age', value: form.age, unit: 'yrs', key: 'age' },
          ].map(({ label, value, unit, key }) => (
            <div key={key} className="bg-surface-container-low p-4 rounded-2xl text-center">
              <span className="text-xs font-bold text-primary uppercase tracking-widest block mb-1">{label}</span>
              {editing ? (
                <input
                  type="number"
                  value={form[key as keyof typeof form]}
                  onChange={e => setForm(f => ({ ...f, [key]: Number(e.target.value) }))}
                  className="text-lg font-extrabold text-on-surface text-center w-full bg-transparent focus:outline-none"
                />
              ) : (
                <span className="text-lg font-extrabold text-on-surface">
                  {value}<span className="text-sm font-medium ml-0.5">{unit}</span>
                </span>
              )}
            </div>
          ))}
        </section>

        {/* Health Goals */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-on-surface">Health Goals</h2>
            {!editing ? (
              <button onClick={() => setEditing(true)} className="text-primary text-sm font-bold hover:opacity-80">Edit</button>
            ) : (
              <div className="flex gap-3">
                <button onClick={() => setEditing(false)} className="text-on-surface-variant text-sm font-bold">Cancel</button>
                <button onClick={handleSave} className="text-primary text-sm font-bold">Save</button>
              </div>
            )}
          </div>

          {saved && (
            <div className="bg-primary/10 text-primary text-sm font-bold px-4 py-3 rounded-2xl flex items-center gap-2">
              <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              Profile saved!
            </div>
          )}

          <div className="bg-surface-container-lowest border border-outline-variant/15 rounded-2xl overflow-hidden shadow-sm">
            {[
              { icon: 'local_fire_department', label: 'Daily Calorie Goal', sub: 'Energy target', key: 'calorieGoal', unit: 'kcal', color: 'text-primary' },
              { icon: 'restaurant', label: 'Protein Target', sub: 'Muscle support', key: 'proteinGoal', unit: 'g', color: 'text-secondary' },
              { icon: 'water_drop', label: 'Water Goal', sub: 'Optimal hydration', key: 'waterGoal', unit: 'L', color: 'text-tertiary' },
            ].map(({ icon, label, sub, key, unit, color }) => (
              <div key={key} className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/10 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center">
                    <span className={`material-symbols-outlined text-lg ${color}`}>{icon}</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-on-surface">{label}</p>
                    <p className="text-xs text-on-surface-variant">{sub}</p>
                  </div>
                </div>
                {editing ? (
                  <input
                    type="number"
                    value={form[key as keyof typeof form]}
                    onChange={e => setForm(f => ({ ...f, [key]: Number(e.target.value) }))}
                    className={`text-sm font-extrabold ${color} w-20 text-right bg-surface-container-low rounded-xl px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary/20`}
                  />
                ) : (
                  <span className={`text-sm font-extrabold ${color}`}>
                    {form[key as keyof typeof form]} {unit}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Settings groups */}
        {settingsGroups.map(group => (
          <section key={group.title} className="space-y-2">
            <h2 className="text-base font-bold text-on-surface pl-1">{group.title}</h2>
            <div className="bg-surface-container-low rounded-2xl overflow-hidden shadow-sm">
              {group.items.map(({ icon, label, badge, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-surface-container transition-colors text-left border-b border-outline-variant/10 last:border-0"
                >
                  <div className="flex items-center gap-4">
                    <span className="material-symbols-outlined text-outline text-[20px]">{icon}</span>
                    <span className="text-sm font-medium text-on-surface">{label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {badge && <span className="text-xs font-bold text-primary">{badge}</span>}
                    <span className="material-symbols-outlined text-outline text-[18px]">chevron_right</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}

        {/* Danger zone */}
        <section className="space-y-2">
          <div className="bg-surface-container-low rounded-2xl overflow-hidden shadow-sm">
            <button
              onClick={handleDeleteData}
              className="w-full flex items-center gap-4 px-5 py-4 hover:bg-error/5 transition-colors text-left border-b border-outline-variant/10"
            >
              <span className="material-symbols-outlined text-error text-[20px]">delete_forever</span>
              <span className="text-sm font-bold text-error">Clear All Data</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-4 px-5 py-4 hover:bg-error/5 transition-colors text-left"
            >
              <span className="material-symbols-outlined text-error text-[20px]">logout</span>
              <span className="text-sm font-bold text-error">Logout</span>
            </button>
          </div>
        </section>

        <footer className="text-center pb-6">
          <p className="text-[10px] font-bold tracking-widest text-outline-variant uppercase">
            Healthyfier v1.0.0 • Powered by Gemini AI
          </p>
        </footer>
      </main>

      <BottomNav />
    </div>
  );
}
