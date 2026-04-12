'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import CalorieRing from '@/components/CalorieRing';
import { getMealsForDate, getUserProfile, type Meal } from '@/lib/storage';

function getMealEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('coffee') || n.includes('tea')) return '☕';
  if (n.includes('egg') || n.includes('omelet') || n.includes('omelette')) return '🥚';
  if (n.includes('toast') || n.includes('bread')) return '🍞';
  if (n.includes('avocado')) return '🥑';
  if (n.includes('salad')) return '🥗';
  if (n.includes('rice') || n.includes('biryani')) return '🍚';
  if (n.includes('chicken') || n.includes('meat')) return '🍗';
  if (n.includes('fish') || n.includes('salmon')) return '🐟';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('burger')) return '🍔';
  if (n.includes('pasta') || n.includes('noodle')) return '🍝';
  if (n.includes('fruit') || n.includes('apple')) return '🍎';
  if (n.includes('smoothie') || n.includes('shake')) return '🥤';
  if (n.includes('idli') || n.includes('sambar') || n.includes('dosa')) return '🥘';
  if (n.includes('dal') || n.includes('curry')) return '🍛';
  return '🍽️';
}

function getMealType(timestamp: number): string {
  const h = new Date(timestamp).getHours();
  if (h < 10) return 'Breakfast';
  if (h < 13) return 'Morning Snack';
  if (h < 15) return 'Lunch';
  if (h < 18) return 'Afternoon Snack';
  return 'Dinner';
}

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [profile, setProfile] = useState({ calorieGoal: 2000, proteinGoal: 120 });
  const [greeting, setGreeting] = useState('Good morning');
  const [dateStr, setDateStr] = useState('');
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    const now = new Date();
    const h = now.getHours();
    setGreeting(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
    setDateStr(now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));

    setDataLoading(true);
    Promise.all([
      getMealsForDate(user.uid, now),
      getUserProfile(user.uid),
    ]).then(([todayMeals, p]) => {
      setMeals(todayMeals);
      if (p) setProfile({ calorieGoal: p.calorieGoal, proteinGoal: p.proteinGoal });
    }).finally(() => setDataLoading(false));
  }, [user]);

  const totals = meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.protein,
      carbs: acc.carbs + m.carbs,
      fat: acc.fat + m.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const displayName = user?.displayName?.split(' ')[0] || 'there';

  if (loading || dataLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-32">
      <TopBar />

      <main className="pt-24 px-5 max-w-screen-md mx-auto">
        {/* Greeting */}
        <section className="mb-8 animate-fade-up">
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
            {greeting}, {displayName} 👋
          </h1>
          <p className="text-on-surface-variant font-medium mt-1 opacity-75">{dateStr}</p>
        </section>

        {/* Calorie + Macro Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-7">
          {/* Calorie Ring */}
          <div className="bg-surface-container-lowest rounded-3xl p-6 flex flex-col items-center justify-center shadow-sm">
            <CalorieRing consumed={totals.calories} goal={profile.calorieGoal} size={180} />
            <p className="mt-5 text-on-surface-variant font-bold text-xs uppercase tracking-widest">Daily Goal Progress</p>
          </div>

          {/* Macros */}
          <div className="bg-surface-container-low rounded-3xl p-6 flex flex-col justify-between shadow-sm">
            <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-4">Macronutrients</span>
            <div className="space-y-3">
              {[
                { label: 'Protein', value: totals.protein, unit: 'g', color: 'bg-primary', text: 'text-primary', bg: 'bg-primary/10' },
                { label: 'Carbs', value: totals.carbs, unit: 'g', color: 'bg-secondary', text: 'text-secondary', bg: 'bg-secondary/10' },
                { label: 'Fat', value: totals.fat, unit: 'g', color: 'bg-tertiary', text: 'text-tertiary', bg: 'bg-tertiary/10' },
              ].map(({ label, value, unit, color, text, bg }) => (
                <div key={label} className={`flex items-center justify-between ${bg} p-3 rounded-2xl`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-8 rounded-full ${color}`} />
                    <span className={`font-bold ${text}`}>{label}</span>
                  </div>
                  <span className={`font-mono font-bold ${text}`}>{value}{unit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Today's Meals */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-on-surface">Today&apos;s Meals</h2>
            <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
              {meals.length} logged
            </span>
          </div>

          {meals.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-3xl p-10 flex flex-col items-center text-center shadow-sm">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-primary text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>restaurant</span>
              </div>
              <p className="text-on-surface font-bold mb-1">No meals logged yet</p>
              <p className="text-on-surface-variant text-sm">Scan your first meal to get started!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {meals.map((meal) => (
                <div
                  key={meal.id}
                  className="bg-surface-container-lowest rounded-2xl p-4 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/10 to-primary-container/10 flex items-center justify-center text-3xl flex-shrink-0">
                    {getMealEmoji(meal.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-on-surface truncate">{meal.name}</h3>
                    <p className="text-sm text-on-surface-variant font-medium">
                      {getMealType(meal.timestamp)} •{' '}
                      {new Date(meal.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="block font-extrabold text-primary text-xl">{meal.calories}</span>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-tight">kcal</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* FAB */}
      <div className="fixed bottom-28 left-0 w-full flex justify-center pointer-events-none z-40">
        <button
          onClick={() => router.push('/scan')}
          className="pointer-events-auto gradient-primary text-on-primary px-8 py-4 rounded-full flex items-center gap-3 shadow-2xl shadow-primary/30 transition-all active:scale-95 hover:brightness-105 font-bold"
        >
          <span className="material-symbols-outlined">qr_code_scanner</span>
          Scan food
        </button>
      </div>

      <BottomNav />
    </div>
  );
}
