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
  return (
    <svg
      viewBox="0 0 220 250"
      width={size}
      height={size * 250 / 220}
      className={`lolo-character lolo-${mood} ${className ?? ""}`}
      role="img"
      aria-label="لولو، شخصية مدرّس الإسباني"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="loloBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff777b" />
          <stop offset="1" stopColor="#e94e61" />
        </linearGradient>
        <linearGradient id="loloBelly" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff5e8" />
          <stop offset="1" stopColor="#f7ddc8" />
        </linearGradient>
      </defs>
      <g className="lolo-shadow"><ellipse cx="110" cy="232" rx="53" ry="8" fill="#20243a" opacity=".13" /></g>
      <g className="lolo-whole">
        {/* Feet and legs: move independently while hopping */}
        <g className="lolo-leg lolo-leg-left">
          <path d="M88 193 Q85 211 82 219" fill="none" stroke="#b95a2a" strokeWidth="9" strokeLinecap="round"/>
          <path d="M82 217 Q62 214 59 225 Q58 233 80 233 L99 231 Q105 226 94 220Z" fill="#ffad32" stroke="#d77b22" strokeWidth="2"/>
          <path d="M68 226h13 M71 231h12" stroke="#ffdc83" strokeWidth="2" strokeLinecap="round"/>
        </g>
        <g className="lolo-leg lolo-leg-right">
          <path d="M132 193 Q135 211 138 219" fill="none" stroke="#b95a2a" strokeWidth="9" strokeLinecap="round"/>
          <path d="M138 217 Q158 214 161 225 Q162 233 140 233 L121 231 Q115 226 126 220Z" fill="#ffad32" stroke="#d77b22" strokeWidth="2"/>
          <path d="M139 226h13 M137 231h12" stroke="#ffdc83" strokeWidth="2" strokeLinecap="round"/>
        </g>
        {/* Arms / wings */}
        <g className="lolo-arm lolo-arm-left">
          <path d="M57 112 Q30 119 26 151 Q26 170 43 171 Q61 161 69 133Z" fill="#2588db" stroke="#1767b3" strokeWidth="2"/>
          <path d="M37 145 Q23 135 18 148 Q15 163 31 169 Q43 170 48 157Z" fill="#ffc64c"/>
          <path d="M34 151q-7 5-5 12" fill="none" stroke="#ffe28a" strokeWidth="3" strokeLinecap="round"/>
        </g>
        <g className="lolo-arm lolo-arm-right">
          <path d="M163 112 Q190 119 194 151 Q194 170 177 171 Q159 161 151 133Z" fill="#2588db" stroke="#1767b3" strokeWidth="2"/>
          <path d="M183 145 Q197 135 202 148 Q205 163 189 169 Q177 170 172 157Z" fill="#ffc64c"/>
          <path d="M186 151q7 5 5 12" fill="none" stroke="#ffe28a" strokeWidth="3" strokeLinecap="round"/>
        </g>
        {/* Body */}
        <g className="lolo-body">
          <ellipse cx="110" cy="139" rx="68" ry="77" fill="url(#loloBody)" stroke="#d94359" strokeWidth="2"/>
          <ellipse cx="110" cy="159" rx="43" ry="48" fill="url(#loloBelly)"/>
          <path d="M88 157q9 14 18 0q9 14 18 0" fill="none" stroke="#e8c5ae" strokeWidth="4" strokeLinecap="round" opacity=".65"/>
          {/* Face */}
          <ellipse cx="110" cy="91" rx="55" ry="48" fill="#fff5e9"/>
          <g className="lolo-eyes">
            {mood === "happy" || mood === "cheer" ? (
              <g fill="none" stroke="#25243b" strokeWidth="7" strokeLinecap="round">
                <path d="M77 91q13-15 26 0"/><path d="M117 91q13-15 26 0"/>
              </g>
            ) : (
              <g>
                <ellipse cx="86" cy="91" rx="12" ry="16" fill="#25243b"/>
                <ellipse cx="134" cy="91" rx="12" ry="16" fill="#25243b"/>
                <circle cx="90" cy="85" r="4.5" fill="white"/><circle cx="138" cy="85" r="4.5" fill="white"/>
              </g>
            )}
          </g>
          <path d="M96 111q14-15 28 0q-7 13-14 13t-14-13" fill="#ffad27" stroke="#df7918" strokeWidth="2"/>
          <g className="lolo-mouth">
            <path d="M100 119q10 6 20 0q-1 16-10 17q-9-1-10-17" fill="#8d2945"/>
            <path d="M104 122q6 3 12 0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
          </g>
          {/* Tuft */}
          <path d="M85 49q-11-24 8-17q8-27 19-3q17-15 18 9q17-2 7 17" fill="#f15d6d" stroke="#dc485e" strokeWidth="2"/>
          <circle cx="66" cy="117" r="6" fill="#ff9b91" opacity=".65"/><circle cx="154" cy="117" r="6" fill="#ff9b91" opacity=".65"/>
        </g>
      </g>
    </svg>
  );
}
