"use client";

export type Mood = "idle" | "happy" | "sad" | "cheer";

export function Mascot({
  mood = "idle",
  size = 96,
  className,
}: {
  mood?: Mood;
  size?: number;
  className?: string;
}) {
  const wing =
    mood === "cheer" ? -48 : mood === "happy" ? -26 : mood === "sad" ? 8 : 0;
  const body = mood === "sad" ? "#e04852" : "#f2444e";

  const wingShape = (
    <g transform={`rotate(${wing} 52 104)`}>
      <path
        d="M50 98 C20 108, 16 160, 46 174 C58 152, 60 122, 50 98Z"
        fill="#ffc53d"
        stroke="#e0a100"
        strokeWidth="2"
      />
      <path
        d="M40 150 C24 158, 30 178, 48 174 C54 166, 50 156, 40 150Z"
        fill="#35b8ff"
      />
    </g>
  );

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="لورو الببغاء"
    >
      {/* الذيل */}
      <path d="M58 160 L30 196 L66 182 Z" fill="#1596db" />
      <path d="M70 166 L54 198 L88 184 Z" fill="#ffc53d" />
      {/* القدمان */}
      <path
        d="M80 180 h14 M106 180 h14"
        stroke="#dd6a1c"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* الجسم */}
      <ellipse cx="100" cy="116" rx="60" ry="66" fill={body} />
      <ellipse cx="100" cy="138" rx="40" ry="40" fill="#ff7a82" opacity="0.55" />
      {/* الأجنحة */}
      {wingShape}
      <g transform="translate(200,0) scale(-1,1)">{wingShape}</g>
      {/* الوجه */}
      <ellipse cx="100" cy="90" rx="42" ry="32" fill="#fff" />
      {/* العيون */}
      {mood === "happy" || mood === "cheer" ? (
        <g
          fill="none"
          stroke="#2b2540"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M74 90 Q84 78 94 90" />
          <path d="M106 90 Q116 78 126 90" />
        </g>
      ) : (
        <g>
          <circle cx="84" cy="88" r="10" fill="#2b2540" />
          <circle cx="116" cy="88" r="10" fill="#2b2540" />
          <circle cx="87.5" cy="84.5" r="3.4" fill="#fff" />
          <circle cx="119.5" cy="84.5" r="3.4" fill="#fff" />
          {mood === "sad" ? (
            <g stroke="#2b2540" strokeWidth="4.5" strokeLinecap="round">
              <path d="M72 74 L92 70" />
              <path d="M128 74 L108 70" />
            </g>
          ) : null}
        </g>
      )}
      {/* المنقار */}
      <path
        d="M88 102 Q100 92 112 102 Q106 112 100 112 Q94 112 88 102Z"
        fill="#ffe2a6"
        stroke="#e0a100"
        strokeWidth="1.5"
      />
      {mood === "cheer" || mood === "happy" ? (
        <path
          d="M91 108 Q100 116 109 108 Q108 130 100 134 Q92 130 91 108Z"
          fill="#3b3355"
        />
      ) : (
        <path
          d="M92 108 Q100 113 108 108 Q106 124 100 128 Q94 124 92 108Z"
          fill="#3b3355"
        />
      )}
      {/* العُرف */}
      <path
        d="M86 58 Q80 30 96 44 Q104 22 112 46 Q128 38 116 60Z"
        fill={body}
      />
      {/* لمسات */}
      {mood === "cheer" ? (
        <g fill="#ffc53d">
          <path d="M22 44 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5z" />
          <path d="M178 34 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z" />
          <path d="M170 150 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
        </g>
      ) : null}
      {mood === "sad" ? (
        <path
          d="M138 70 q7 10 0 15 q-7 -5 0 -15z"
          fill="#35b8ff"
          opacity="0.85"
        />
      ) : null}
    </svg>
  );
}
