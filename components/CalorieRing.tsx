'use client';

interface CalorieRingProps {
  consumed: number;
  goal: number;
  size?: number;
  strokeWidth?: number;
}

export default function CalorieRing({
  consumed,
  goal,
  size = 192,
  strokeWidth = 14,
}: CalorieRingProps) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(consumed / goal, 1);
  const offset = circumference - progress * circumference;
  const center = size / 2;
  const percentage = Math.round(progress * 100);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        {/* Background track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="#f2f4f3"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke={progress >= 1 ? '#ba1a1a' : '#00694c'}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className="font-extrabold text-on-surface leading-none"
          style={{ fontSize: size * 0.2 }}
        >
          {consumed.toLocaleString()}
        </span>
        <span
          className="font-bold text-on-surface-variant mt-1"
          style={{ fontSize: size * 0.07 }}
        >
          / {goal.toLocaleString()} kcal
        </span>
        <span
          className="font-bold mt-1"
          style={{
            fontSize: size * 0.065,
            color: progress >= 1 ? '#ba1a1a' : '#00694c',
          }}
        >
          {percentage}%
        </span>
      </div>
    </div>
  );
}
