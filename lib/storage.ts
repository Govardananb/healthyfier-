// Firestore-backed data layer for meals, user profile, weight log, and daily progress
import { db } from './firebase';
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface Meal {
  id: string;
  name: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  timestamp: number; // Unix ms
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  calorieGoal: number;
  proteinGoal: number;
  waterGoal: number;
  weight: number; // kg
  height: number; // cm
  age: number;
}

export interface WeightEntry {
  date: string;   // YYYY-MM-DD
  weight: number; // kg
}

// ── User Profile ──────────────────────────────────────────────────────────────

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    uid,
    displayName: data.displayName ?? '',
    email: data.email ?? '',
    photoURL: data.photoURL,
    calorieGoal: data.calorieGoal ?? 2000,
    proteinGoal: data.proteinGoal ?? 120,
    waterGoal: data.waterGoal ?? 2.5,
    weight: data.weight ?? 70,
    height: data.height ?? 170,
    age: data.age ?? 25,
  };
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await setDoc(
    doc(db, 'users', profile.uid),
    { ...profile, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function isOnboarded(uid: string): Promise<boolean> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return false;
  return snap.data()?.onboarded === true;
}

export async function setOnboarded(uid: string): Promise<void> {
  await setDoc(
    doc(db, 'users', uid),
    { onboarded: true, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

// ── Meals ─────────────────────────────────────────────────────────────────────

export async function addMeal(
  uid: string,
  meal: Omit<Meal, 'id'>
): Promise<Meal> {
  const mealsRef = collection(db, 'users', uid, 'meals');
  const docRef = await addDoc(mealsRef, {
    ...meal,
    timestamp: Timestamp.fromMillis(meal.timestamp),
    createdAt: serverTimestamp(),
  });
  return { ...meal, id: docRef.id };
}

export async function deleteMeal(uid: string, mealId: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid, 'meals', mealId));
}

export async function getMealsForDate(
  uid: string,
  date: Date
): Promise<Meal[]> {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const q = query(
    collection(db, 'users', uid, 'meals'),
    where('timestamp', '>=', Timestamp.fromDate(start)),
    where('timestamp', '<=', Timestamp.fromDate(end)),
    orderBy('timestamp', 'desc')
  );

  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name,
      description: data.description,
      calories: data.calories,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fat,
      fiber: data.fiber,
      mealType: data.mealType,
      timestamp:
        data.timestamp instanceof Timestamp
          ? data.timestamp.toMillis()
          : data.timestamp,
    } as Meal;
  });
}

// Returns all meals in a calendar month, grouped by YYYY-MM-DD key
export async function getMealsForMonth(
  uid: string,
  year: number,
  month: number // 0-indexed (Jan = 0)
): Promise<Record<string, Meal[]>> {
  const start = new Date(year, month, 1, 0, 0, 0, 0);
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999);

  const q = query(
    collection(db, 'users', uid, 'meals'),
    where('timestamp', '>=', Timestamp.fromDate(start)),
    where('timestamp', '<=', Timestamp.fromDate(end)),
    orderBy('timestamp', 'asc')
  );

  const snap = await getDocs(q);
  const mealsByDate: Record<string, Meal[]> = {};

  snap.docs.forEach((d) => {
    const data = d.data();
    const ts =
      data.timestamp instanceof Timestamp
        ? data.timestamp.toMillis()
        : data.timestamp;
    const meal: Meal = {
      id: d.id,
      name: data.name,
      description: data.description,
      calories: data.calories,
      protein: data.protein,
      carbs: data.carbs,
      fat: data.fat,
      fiber: data.fiber,
      mealType: data.mealType,
      timestamp: ts,
    };
    // Use local date string as key
    const d2 = new Date(ts);
    const dateKey = `${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, '0')}-${String(d2.getDate()).padStart(2, '0')}`;
    if (!mealsByDate[dateKey]) mealsByDate[dateKey] = [];
    mealsByDate[dateKey].push(meal);
  });

  return mealsByDate;
}

export async function getWeeklyData(uid: string): Promise<
  { day: string; date: Date; calories: number; protein: number; carbs: number }[]
> {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const results = await Promise.all(
    Array.from({ length: 7 }, async (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const meals = await getMealsForDate(uid, d);
      return {
        day: dayNames[d.getDay()],
        date: d,
        calories: meals.reduce((sum, m) => sum + m.calories, 0),
        protein: meals.reduce((sum, m) => sum + m.protein, 0),
        carbs: meals.reduce((sum, m) => sum + m.carbs, 0),
        fat: meals.reduce((sum, m) => sum + m.fat, 0),
      };
    })
  );
  return results;
}

export async function getStreak(uid: string): Promise<number> {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const meals = await getMealsForDate(uid, d);
    if (meals.length > 0) streak++;
    else break;
  }
  return streak;
}

// ── Weight Log ────────────────────────────────────────────────────────────────

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export async function logWeight(uid: string, weight: number, date?: Date): Promise<void> {
  const dateKey = toDateKey(date || new Date());
  await setDoc(
    doc(db, 'users', uid, 'weightLog', dateKey),
    { weight, date: dateKey, loggedAt: serverTimestamp() },
    { merge: false }
  );
}

export async function getWeightHistory(uid: string, limit = 30): Promise<WeightEntry[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'weightLog'));
  return snap.docs
    .map((d) => ({ date: d.id, weight: d.data().weight as number }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-limit);
}

// ── Clear all user data ───────────────────────────────────────────────────────

export async function clearAllData(uid: string): Promise<void> {
  const [mealsSnap, weightSnap] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'meals')),
    getDocs(collection(db, 'users', uid, 'weightLog')),
  ]);
  await Promise.all([
    ...mealsSnap.docs.map((d) => deleteDoc(d.ref)),
    ...weightSnap.docs.map((d) => deleteDoc(d.ref)),
  ]);
  await setDoc(
    doc(db, 'users', uid),
    { onboarded: false, updatedAt: serverTimestamp() },
    { merge: true }
  );
}
