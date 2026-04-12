'use client';

interface MacroRingProps {
  protein: number; // grams
  carbs: number;   // grams
  fat: number;     // grams
  size?: number;
}

const R = 38;
const CX = 50;
const CY = 50;
const C = 2 * Math.PI * R; // ≈ 238.76

const COLORS = {
  protein: '#22c55e',
  carbs:   '#38bdf8',
  fat:     '#f97316',
};

export default function MacroRing({ protein, carbs, fat, size = 150 }: MacroRingProps) {
  const segments = [
    { label: 'Protein', cal: protein * 4, color: COLORS.protein, textColor: 'text-green-600' },
    { label: 'Carbs',   cal: carbs * 4,   color: COLORS.carbs,   textColor: 'text-sky-500' },
    { label: 'Fat',     cal: fat * 9,     color: COLORS.fat,     textColor: 'text-orange-500' },
  ];

  const totalCal = segments.reduce((s, g) => s + g.cal, 0);

  if (totalCal === 0) {
    return (
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        <svg width={size} height={size} viewBox="0 0 100 100">
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="#e5e7eb" strokeWidth="11" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] font-bold text-outline uppercase tracking-widest">No data</span>
        </div>
      </div>
    );
  }

  // Gap between segments in circumference units
  const GAP = 5;
  const available = C - GAP * segments.length;

  let cursor = 0;
  const arcs = segments.map((seg) => {
    const len = (seg.cal / totalCal) * available;
    const start = cursor;
    cursor += len + GAP;
    return { ...seg, len, start };
  });

  return (
    <div style={{ width: size, height: size }} className="relative">
      {/* SVG ring — rotated so first segment starts at 12 o'clock */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={{ transform: 'rotate(-90deg)' }}
      >
        {/* Track */}
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#f1f5f9" strokeWidth="11" />

        {arcs.map((arc, i) =>
          arc.len > 0.5 ? (
            <circle
              key={i}
              cx={CX}
              cy={CY}
              r={R}
              fill="none"
              stroke={arc.color}
              strokeWidth="11"
              strokeDasharray={`${arc.len} ${C}`}
              strokeDashoffset={-arc.start}
              strokeLinecap="butt"
            />
          ) : null
        )}
      </svg>

      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-[9px] font-bold text-outline uppercase tracking-widest leading-none mb-0.5">Macros</span>
        <span className="text-base font-extrabold text-on-surface leading-none">
          {totalCal >= 1000
            ? `${(totalCal / 1000).toFixed(1)}k`
            : Math.round(totalCal)}
        </span>
        <span className="text-[9px] font-medium text-outline leading-none mt-0.5">kcal</span>
      </div>
    </div>
  );
}
