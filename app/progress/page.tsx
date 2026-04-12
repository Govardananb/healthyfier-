'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import MacroRing from '@/components/MacroRing';
import {
  getWeeklyData,
  getStreak,
  getUserProfile,
  getWeightHistory,
  logWeight,
  getMealsForMonth,
  type Meal,
  type WeightEntry,
} from '@/lib/storage';
import { generateWeeklyTip } from '@/lib/gemini';

type Tab = 'week' | 'calendar';
type WeeklyItem = { day: string; date: Date; calories: number; protein: number; carbs: number; fat: number };

// ── Weight trend SVG line chart ───────────────────────────────────────────────

function WeightTrend({ entries }: { entries: WeightEntry[] }) {
  if (entries.length < 2) return null;
  const W = 300; const H = 60;
  const weights = entries.map((e) => e.weight);
  const minW = Math.min(...weights) - 1.5;
  const maxW = Math.max(...weights) + 1.5;
  const range = maxW - minW || 1;

  const toX = (i: number) => (i / (entries.length - 1)) * W;
  const toY = (w: number) => H - ((w - minW) / range) * H;

  const points = entries.map((e, i) => `${toX(i)},${toY(e.weight)}`).join(' ');

  return (
    <svg viewBox={`-4 -4 ${W + 8} ${H + 8}`} className="w-full h-16" preserveAspectRatio="none">
      {/* Area fill */}
      <defs>
        <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polyline
        points={[`0,${H}`, ...entries.map((e, i) => `${toX(i)},${toY(e.weight)}`), `${W},${H}`].join(' ')}
        fill="url(#weightGrad)"
        stroke="none"
      />
      {/* Line */}
      <polyline
        points={points}
        fill="none"
        stroke="#22c55e"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Dots */}
      {entries.map((e, i) => (
        <circle key={i} cx={toX(i)} cy={toY(e.weight)} r="3.5" fill="#22c55e" />
      ))}
    </svg>
  );
}

// ── Calendar helpers ─────────────────────────────────────────────────────────

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ── Main progress page ────────────────────────────────────────────────────────

export default function ProgressPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>('week');
  const [dataLoading, setDataLoading] = useState(true);

  // Week tab data
  const [weekData, setWeekData] = useState<WeeklyItem[]>([]);
  const [streak, setStreak] = useState(0);
  const [calorieGoal, setCalorieGoal] = useState(2000);
  const [tip, setTip] = useState('');
  const [tipLoading, setTipLoading] = useState(false);

  // Weight tracking
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [weightInput, setWeightInput] = useState('');
  const [loggingWeight, setLoggingWeight] = useState(false);
  const [weightSaved, setWeightSaved] = useState(false);

  // Calendar tab data
  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [monthMeals, setMonthMeals] = useState<Record<string, Meal[]>>({});
  const [calLoading, setCalLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const bottomSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [user, loading, router]);

  // ── Load week data ────────────────────────────────────────────────────────

  const loadData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [data, streakCount, profile, weights] = await Promise.all([
        getWeeklyData(user.uid),
        getStreak(user.uid),
        getUserProfile(user.uid),
        getWeightHistory(user.uid, 10),
      ]);
      setWeekData(data as WeeklyItem[]);
      setStreak(streakCount);
      if (profile) {
        setCalorieGoal(profile.calorieGoal);
        if (weights.length === 0) setWeightInput(String(profile.weight));
      }
      setWeightHistory(weights);
      if (weights.length > 0) setWeightInput(String(weights[weights.length - 1].weight));
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Load calendar month data ─────────────────────────────────────────────

  const loadMonthMeals = useCallback(async () => {
    if (!user) return;
    setCalLoading(true);
    try {
      const meals = await getMealsForMonth(user.uid, calYear, calMonth);
      setMonthMeals(meals);
    } finally {
      setCalLoading(false);
    }
  }, [user, calYear, calMonth]);

  useEffect(() => {
    if (activeTab === 'calendar') loadMonthMeals();
  }, [activeTab, loadMonthMeals]);

  // ── AI tip ────────────────────────────────────────────────────────────────

  const fetchTip = useCallback(async () => {
    if (!weekData.length) return;
    setTipLoading(true);
    try {
      setTip(await generateWeeklyTip(weekData));
    } catch {
      setTip('Keep tracking consistently — every meal logged is a step toward better health!');
    } finally {
      setTipLoading(false);
    }
  }, [weekData]);

  useEffect(() => { if (weekData.length) fetchTip(); }, [weekData, fetchTip]);

  // ── Handle weight log ─────────────────────────────────────────────────────

  const handleLogWeight = async () => {
    if (!user || !weightInput) return;
    const w = parseFloat(weightInput);
    if (isNaN(w) || w < 20 || w > 400) return;
    setLoggingWeight(true);
    try {
      await logWeight(user.uid, w);
      const updated = await getWeightHistory(user.uid, 10);
      setWeightHistory(updated);
      setWeightSaved(true);
      setTimeout(() => setWeightSaved(false), 2000);
    } finally {
      setLoggingWeight(false);
    }
  };

  // ── Computed week analytics ───────────────────────────────────────────────

  const maxCal = Math.max(...weekData.map((d) => d.calories), calorieGoal, 1);
  const totalCalories = weekData.reduce((s, d) => s + d.calories, 0);
  const daysWithData = weekData.filter((d) => d.calories > 0);
  const avgCalories = daysWithData.length ? Math.round(totalCalories / daysWithData.length) : 0;
  const avgProtein = daysWithData.length
    ? Math.round(weekData.reduce((s, d) => s + d.protein, 0) / daysWithData.length) : 0;
  const avgCarbs = daysWithData.length
    ? Math.round(weekData.reduce((s, d) => s + d.carbs, 0) / daysWithData.length) : 0;
  const avgFat = daysWithData.length
    ? Math.round(weekData.reduce((s, d) => s + d.fat, 0) / daysWithData.length) : 0;
  const loggedDays = daysWithData.length;

  // Adherence: days where calories are within 10% of goal
  const adherentDays = weekData.filter(
    (d) => d.calories > 0 && Math.abs(d.calories - calorieGoal) / calorieGoal <= 0.1
  ).length;
  const adherencePct = loggedDays > 0 ? Math.round((adherentDays / 7) * 100) : 0;

  // Total macros for the week
  const totalProtein = weekData.reduce((s, d) => s + d.protein, 0);
  const totalCarbs = weekData.reduce((s, d) => s + d.carbs, 0);
  const totalFat = weekData.reduce((s, d) => s + d.fat, 0);

  // ── Calendar grid ─────────────────────────────────────────────────────────

  const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const todayKey = toDateKey(today);

  const calendarCells: (number | null)[] = [
    ...Array(firstDayOfMonth).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const prevMonth = () => {
    if (calMonth === 0) { setCalYear((y) => y - 1); setCalMonth(11); }
    else setCalMonth((m) => m - 1);
    setSelectedDay(null);
  };
  const nextMonth = () => {
    if (calMonth === 11) { setCalYear((y) => y + 1); setCalMonth(0); }
    else setCalMonth((m) => m + 1);
    setSelectedDay(null);
  };

  // ── Loading state ─────────────────────────────────────────────────────────

  if (loading || dataLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  );

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background pb-32">
      <TopBar />

      <main className="pt-24 max-w-screen-md mx-auto">
        {/* Page header */}
        <div className="px-5 mb-5">
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">Progress</h1>
          <p className="text-on-surface-variant font-medium mt-1 text-sm">Track your nutrition & body metrics</p>
        </div>

        {/* ── Tab switcher (sticky) ── */}
        <div className="sticky top-[72px] z-20 px-5 mb-5">
          <div className="flex bg-surface-container-low rounded-2xl p-1 shadow-sm">
            {(['week', 'calendar'] as Tab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  activeTab === tab
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-sm">
                  {tab === 'week' ? 'bar_chart' : 'calendar_month'}
                </span>
                {tab === 'week' ? 'This Week' : 'Calendar'}
              </button>
            ))}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════════
            THIS WEEK TAB
        ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'week' && (
          <div className="px-5 space-y-5">

            {/* 1. Calorie bar chart */}
            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-on-surface">Daily Calorie Trends</h2>
                <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
                  {loggedDays}/7 days
                </span>
              </div>

              <div className="relative h-44 mb-2">
                {/* Goal line */}
                <div
                  className="absolute w-full border-t-2 border-dashed border-primary/30 z-10"
                  style={{ bottom: `${(calorieGoal / maxCal) * 100}%` }}
                >
                  <span className="absolute -top-5 right-0 text-[10px] font-bold text-primary/60">Goal</span>
                </div>
                <div className="absolute inset-0 flex items-end justify-between gap-1.5">
                  {weekData.map((day, i) => {
                    const height = day.calories > 0 ? Math.max((day.calories / maxCal) * 100, 4) : 4;
                    const isToday = day.date.toDateString() === today.toDateString();
                    const overGoal = day.calories > calorieGoal;
                    return (
                      <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
                        {day.calories > 0 && (
                          <span className="text-[9px] font-bold text-on-surface-variant">
                            {day.calories > 999 ? `${(day.calories / 1000).toFixed(1)}k` : day.calories}
                          </span>
                        )}
                        <div
                          className={`w-full rounded-t-2xl transition-all duration-700 ${
                            day.calories === 0 ? 'bg-surface-container-high'
                            : overGoal ? 'bg-error/60'
                            : isToday ? 'bg-gradient-to-t from-primary to-primary/60'
                            : 'bg-primary/80'
                          } ${isToday ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface-container-lowest' : ''}`}
                          style={{ height: `${height}%` }}
                        />
                        <span className={`text-[10px] font-bold uppercase ${isToday ? 'text-primary' : 'text-on-surface-variant'}`}>
                          {day.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-surface-container-low flex items-center justify-between">
                <p className="text-on-surface-variant text-xs font-medium">
                  Avg: <span className="text-primary font-bold">{avgCalories.toLocaleString()} kcal</span>
                </p>
                <div className="flex items-center gap-1.5">
                  <div className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    adherencePct >= 70 ? 'bg-primary/10 text-primary'
                    : adherencePct >= 40 ? 'bg-tertiary/10 text-tertiary'
                    : 'bg-error-container text-on-error-container'
                  }`}>
                    {adherencePct}% goal adherence
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Macro ring + Adherence score side by side */}
            <div className="grid grid-cols-2 gap-4">
              {/* Macro ring */}
              <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm flex flex-col items-center">
                <p className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-3">Weekly Macros</p>
                <MacroRing protein={totalProtein} carbs={totalCarbs} fat={totalFat} size={130} />
                <div className="flex flex-col gap-1.5 mt-3 w-full">
                  {[
                    { label: 'Protein', color: 'bg-green-500', pct: totalProtein * 4 },
                    { label: 'Carbs',   color: 'bg-sky-400',   pct: totalCarbs * 4 },
                    { label: 'Fat',     color: 'bg-orange-400', pct: totalFat * 9 },
                  ].map(({ label, color, pct }) => {
                    const total = totalProtein * 4 + totalCarbs * 4 + totalFat * 9 || 1;
                    return (
                      <div key={label} className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${color} flex-shrink-0`} />
                        <span className="text-[10px] font-bold text-on-surface-variant flex-1">{label}</span>
                        <span className="text-[10px] font-bold text-on-surface">{Math.round(pct / total * 100)}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Streak + stats */}
              <div className="flex flex-col gap-3">
                <div className="bg-primary-container rounded-3xl p-4 flex-1 relative overflow-hidden shadow-lg shadow-primary/10">
                  <div className="relative z-10">
                    <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center mb-2">
                      <span className="material-symbols-outlined text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
                    </div>
                    <p className="text-3xl font-extrabold text-white leading-none">{streak}</p>
                    <p className="text-xs font-bold text-white/80 mt-0.5">Day Streak</p>
                  </div>
                  <div className="absolute -right-3 -bottom-3 opacity-10">
                    <span className="material-symbols-outlined text-white" style={{ fontSize: 70 }}>verified</span>
                  </div>
                  <p className="text-[10px] text-white/70 font-medium relative z-10 mt-2">
                    {streak === 0 ? 'Start today!' : streak >= 7 ? '🔥 Amazing!' : 'Keep it up!'}
                  </p>
                </div>

                <div className="bg-surface-container-lowest rounded-2xl p-3 shadow-sm">
                  <p className="text-[10px] font-bold text-outline-variant uppercase tracking-wide mb-0.5">Avg Protein</p>
                  <p className="text-lg font-bold text-on-surface">{avgProtein}g <span className="text-xs text-primary font-medium">/ day</span></p>
                </div>
              </div>
            </div>

            {/* 3. Nutrition summary table */}
            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm">
              <h2 className="text-base font-bold text-on-surface mb-4">Weekly Nutrition Summary</h2>
              <div className="space-y-2">
                {[
                  { label: 'Calories',  total: totalCalories,  avg: avgCalories,  unit: 'kcal', color: 'text-primary' },
                  { label: 'Protein',   total: totalProtein,   avg: avgProtein,   unit: 'g',    color: 'text-green-600' },
                  { label: 'Carbs',     total: totalCarbs,     avg: avgCarbs,     unit: 'g',    color: 'text-sky-500' },
                  { label: 'Fat',       total: totalFat,       avg: avgFat,       unit: 'g',    color: 'text-orange-500' },
                ].map(({ label, total, avg, unit, color }) => (
                  <div key={label} className="flex items-center bg-surface-container-low rounded-2xl px-4 py-3">
                    <span className="text-sm font-bold text-on-surface w-20 flex-shrink-0">{label}</span>
                    <div className="flex-1 flex justify-between items-center">
                      <div className="text-center">
                        <p className={`text-sm font-extrabold ${color}`}>{total.toLocaleString()}{unit}</p>
                        <p className="text-[9px] font-bold text-outline-variant uppercase tracking-wide">Total</p>
                      </div>
                      <div className="w-px h-8 bg-surface-container-high mx-4" />
                      <div className="text-center">
                        <p className={`text-sm font-extrabold ${color}`}>{avg}{unit}</p>
                        <p className="text-[9px] font-bold text-outline-variant uppercase tracking-wide">Avg / day</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Weight tracking */}
            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-on-surface">Weight Trend</h2>
                {weightHistory.length > 0 && (
                  <span className="text-xs font-bold text-on-surface-variant bg-surface-container-low px-3 py-1 rounded-full">
                    {weightHistory.length} entries
                  </span>
                )}
              </div>

              {weightHistory.length >= 2 ? (
                <div className="mb-4">
                  <WeightTrend entries={weightHistory} />
                  <div className="flex justify-between mt-1 px-1">
                    <span className="text-[10px] font-medium text-outline">
                      {weightHistory[0].date.slice(5)}
                    </span>
                    <span className="text-[10px] font-medium text-outline">
                      {weightHistory[weightHistory.length - 1].date.slice(5)}
                    </span>
                  </div>
                  {weightHistory.length >= 2 && (
                    <p className="text-xs font-medium text-on-surface-variant mt-2 text-center">
                      {(() => {
                        const diff = weightHistory[weightHistory.length - 1].weight - weightHistory[0].weight;
                        return diff === 0 ? 'Weight stable 📊'
                          : diff < 0 ? `↓ ${Math.abs(diff).toFixed(1)}kg lost 🎉`
                          : `↑ ${diff.toFixed(1)}kg gained`;
                      })()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="h-16 flex items-center justify-center mb-4">
                  <p className="text-xs text-outline font-medium">Log at least 2 entries to see your trend</p>
                </div>
              )}

              {/* Log weight input */}
              <div className="flex gap-3 items-center">
                <div className="flex-1 relative">
                  <input
                    type="number"
                    min={20}
                    max={400}
                    step={0.1}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="e.g. 72.5"
                    className="w-full h-12 px-4 pr-14 bg-surface-container-low border border-outline-variant/20 rounded-2xl font-bold text-on-surface text-base focus:outline-none focus:border-primary transition-all"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-outline">kg</span>
                </div>
                <button
                  onClick={handleLogWeight}
                  disabled={loggingWeight}
                  className={`h-12 px-5 rounded-2xl font-bold text-sm flex items-center gap-2 transition-all active:scale-95 ${
                    weightSaved
                      ? 'bg-primary/10 text-primary'
                      : 'gradient-primary text-on-primary shadow-lg shadow-primary/20'
                  } disabled:opacity-60`}
                >
                  {loggingWeight ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : weightSaved ? (
                    <><span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> Saved!</>
                  ) : (
                    <>Log</>
                  )}
                </button>
              </div>
            </div>

            {/* 5. AI Tip */}
            <div className="bg-surface-container-low rounded-3xl p-5 flex gap-4 items-start shadow-sm">
              <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-primary text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
              </div>
              <div className="flex-1">
                <span className="text-xs font-bold text-primary uppercase tracking-widest mb-2 block">✨ AI Tip</span>
                {tipLoading ? (
                  <div className="space-y-2">
                    <div className="h-3.5 bg-surface-container-highest rounded animate-pulse w-full" />
                    <div className="h-3.5 bg-surface-container-highest rounded animate-pulse w-3/4" />
                  </div>
                ) : tip ? (
                  <p className="text-on-surface text-sm leading-relaxed">{tip}</p>
                ) : (
                  <p className="text-on-surface-variant text-sm">Log a few meals to get personalized tips!</p>
                )}
              </div>
              {tip && !tipLoading && (
                <button onClick={fetchTip} className="text-primary hover:opacity-70 flex-shrink-0">
                  <span className="material-symbols-outlined text-xl">refresh</span>
                </button>
              )}
            </div>

          </div> /* end week tab */
        )}

        {/* ════════════════════════════════════════════════════════════════════
            CALENDAR TAB
        ════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'calendar' && (
          <div className="px-5 space-y-4">
            {/* Month navigation */}
            <div className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <button
                  onClick={prevMonth}
                  className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-colors"
                >
                  <span className="material-symbols-outlined text-xl">chevron_left</span>
                </button>
                <h2 className="text-lg font-extrabold text-on-surface">
                  {MONTH_NAMES[calMonth]} {calYear}
                </h2>
                <button
                  onClick={nextMonth}
                  disabled={calYear === today.getFullYear() && calMonth === today.getMonth()}
                  className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-30"
                >
                  <span className="material-symbols-outlined text-xl">chevron_right</span>
                </button>
              </div>

              {/* Day labels */}
              <div className="grid grid-cols-7 mb-2">
                {DAY_NAMES.map((d) => (
                  <div key={d} className="text-center text-[10px] font-bold text-outline-variant uppercase tracking-wide py-1">
                    {d}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              {calLoading ? (
                <div className="h-48 flex items-center justify-center">
                  <div className="animate-spin w-6 h-6 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((day, i) => {
                    if (!day) return <div key={`empty-${i}`} />;
                    const dateKey = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const hasMeals = !!monthMeals[dateKey]?.length;
                    const isToday = dateKey === todayKey;
                    const isSelected = dateKey === selectedDay;
                    const totalCal = monthMeals[dateKey]?.reduce((s, m) => s + m.calories, 0) || 0;

                    return (
                      <button
                        key={dateKey}
                        onClick={() => setSelectedDay(isSelected ? null : dateKey)}
                        className={`relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all active:scale-90 ${
                          isSelected
                            ? 'bg-primary text-white shadow-md shadow-primary/30'
                            : isToday
                            ? 'bg-primary/10 text-primary ring-2 ring-primary'
                            : hasMeals
                            ? 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                            : 'text-on-surface-variant hover:bg-surface-container-low'
                        }`}
                      >
                        <span className={`text-sm font-bold leading-none ${isSelected ? 'text-white' : ''}`}>{day}</span>
                        {hasMeals && !isSelected && (
                          <div className="absolute bottom-1.5 flex gap-0.5">
                            <div className={`w-1.5 h-1.5 rounded-full ${isToday ? 'bg-primary' : 'bg-primary/60'}`} />
                            {totalCal > 0 && monthMeals[dateKey].length > 1 && (
                              <div className={`w-1.5 h-1.5 rounded-full ${isToday ? 'bg-primary/60' : 'bg-primary/40'}`} />
                            )}
                          </div>
                        )}
                        {hasMeals && isSelected && (
                          <span className="text-[8px] font-bold text-white/80 leading-none mt-0.5">
                            {monthMeals[dateKey].length} meal{monthMeals[dateKey].length > 1 ? 's' : ''}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Legend */}
              <div className="flex items-center gap-4 mt-4 pt-3 border-t border-surface-container-low">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-primary" />
                  <span className="text-[10px] font-bold text-outline-variant">Meals logged</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-lg bg-primary/10 ring-2 ring-primary" />
                  <span className="text-[10px] font-bold text-outline-variant">Today</span>
                </div>
              </div>
            </div>

            {/* Selected day detail card */}
            {selectedDay && (
              <div
                ref={bottomSheetRef}
                className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm animate-fade-up"
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-on-surface">
                      {new Date(selectedDay + 'T12:00:00').toLocaleDateString('en-US', {
                        weekday: 'long', month: 'long', day: 'numeric'
                      })}
                    </h3>
                    <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                      {monthMeals[selectedDay]?.length || 0} meal{(monthMeals[selectedDay]?.length || 0) !== 1 ? 's' : ''} logged
                    </p>
                  </div>
                  <button onClick={() => setSelectedDay(null)}>
                    <span className="material-symbols-outlined text-outline text-xl">close</span>
                  </button>
                </div>

                {!monthMeals[selectedDay] || monthMeals[selectedDay].length === 0 ? (
                  <div className="py-8 flex flex-col items-center text-center">
                    <span className="material-symbols-outlined text-outline text-4xl mb-2">restaurant</span>
                    <p className="text-sm font-bold text-on-surface">No meals logged</p>
                    <p className="text-xs text-outline mt-1">Nothing was tracked on this day</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 mb-4">
                      {monthMeals[selectedDay].map((meal) => (
                        <div key={meal.id} className="flex items-center gap-3 bg-surface-container-low rounded-2xl px-4 py-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-on-surface truncate">{meal.name}</p>
                            <p className="text-[11px] text-on-surface-variant font-medium">
                              {new Date(meal.timestamp).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <span className="text-base font-extrabold text-primary">{meal.calories}</span>
                            <span className="text-[10px] font-bold text-on-surface-variant ml-0.5">kcal</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Day total */}
                    <div className="bg-primary/8 rounded-2xl px-4 py-3 flex justify-between items-center">
                      <span className="text-sm font-bold text-on-surface">Day Total</span>
                      <span className="text-base font-extrabold text-primary">
                        {monthMeals[selectedDay].reduce((s, m) => s + m.calories, 0).toLocaleString()} kcal
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </div> /* end calendar tab */
        )}

      </main>
      <BottomNav />
    </div>
  );
}
