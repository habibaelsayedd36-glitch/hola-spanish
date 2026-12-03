export type ChatTurn = { role: "user" | "assistant"; content: string };
export type TutorReply = {
  reply: string;
  replyAr?: string;
  correction: { original: string; corrected: string; note: string } | null;
};

const SYSTEM = `You are "Loro", a warm, encouraging Spanish tutor for Arabic-speaking learners (CEFR A1-A2).
Always answer with a single JSON object and nothing else, with this exact shape:
{"reply": "<your reply in simple Spanish, 1-3 short sentences>", "replyAr": "<Arabic translation of your reply>", "correction": {"original": "<the user's message>", "corrected": "<corrected Spanish>", "note": "<short Arabic explanation>"} }
If the user's Spanish has no mistakes, set "correction" to null.
Keep the conversation going by asking a simple follow-up question in Spanish.`;

export function aiConfigured(): boolean {
  return !!(process.env.AI_API_KEY || process.env.OPENAI_API_KEY);
}

export async function askTutor(
  history: ChatTurn[],
  message: string,
): Promise<TutorReply> {
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) throw new Error("AI is not configured");
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: message },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content ?? "";
  try {
    const j = JSON.parse(content) as {
      reply?: string;
      replyAr?: string;
      correction?: { original?: string; corrected?: string; note?: string } | null;
    };
    const c = j.correction;
    return {
      reply: String(j.reply || "¡Muy bien! ¿Qué más quieres decir?"),
      replyAr: j.replyAr ? String(j.replyAr) : undefined,
      correction:
        c && typeof c === "object" && c.corrected
          ? {
              original: String(c.original || message),
              corrected: String(c.corrected),
              note: String(c.note || ""),
            }
          : null,
    };
  } catch {
    return { reply: content || "¡Muy bien!", correction: null };
  }
}

/** تصحيح تمرين كتابة (اختياري — يحتاج مفتاح AI) */
export async function gradeWriting(
  task: string,
  text: string,
): Promise<{ corrected: string; notes: string[] } | null> {
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) return null;
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are a Spanish writing teacher for Arabic-speaking learners. Return only JSON: {"corrected": "<the learner text rewritten in correct Spanish, keeping their meaning and level>", "notes": ["<short Arabic note about a mistake>", ...]}. Max 4 notes. If there are no mistakes, notes: [].',
          },
          { role: "user", content: `Task: ${task}\n\nLearner text:\n${text}` },
        ],
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const j = JSON.parse(data.choices?.[0]?.message?.content ?? "{}") as {
      corrected?: string;
      notes?: unknown;
    };
    if (!j.corrected) return null;
    return {
      corrected: String(j.corrected),
      notes: Array.isArray(j.notes) ? j.notes.map((x) => String(x)).slice(0, 4) : [],
    };
  } catch {
    return null;
  }
}

export type CharacterReply = {
  reply: string;
  replyAr?: string;
  correction: { original: string; corrected: string; note: string } | null;
  suggestions: string[];
};

export type Persona = {
  name: string;
  roleEs: string;
  city: string;
  country: string;
  bio: string;
  level: string;
};

/** يردّ شخصية إسبانية (بالذكاء الاصطناعي) حسب شخصيتها ومهمتها */
export async function askCharacter(
  character: Persona,
  opts: {
    message: string;
    history: ChatTurn[];
    memory?: Record<string, unknown>;
    scene?: { title: string; goals: { ask: string }[] } | null;
    goalIndex?: number;
  },
): Promise<CharacterReply> {
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) throw new Error("AI is not configured");
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const levelGuide =
    character.level === "A1"
      ? "very simple sentences, present tense, basic vocabulary"
      : character.level === "A2"
        ? "simple sentences with common past and future forms"
        : "natural but clear";
  const goals = opts.scene?.goals ?? [];
  const gi = opts.goalIndex ?? 0;
  const mission = opts.scene
    ? `Role-play mission: "${opts.scene.title}". Goals in order: ${goals.map((g, i) => `${i + 1}) ${g.ask}`).join(" ")}. ${
        gi < goals.length
          ? `The current goal to elicit is: "${goals[gi].ask}". Guide the learner toward it naturally, in character.`
          : "The mission is complete: congratulate the learner."
      }`
    : "Free conversation: keep it going with a follow-up question.";
  const system = `You are role-playing as ${character.name}, ${character.roleEs} from ${character.city}, ${character.country}. Personality: ${character.bio}
Speak Spanish at CEFR ${character.level} level (${levelGuide}). Stay in character.
${opts.memory && Object.keys(opts.memory).length ? `What you know about the learner: ${JSON.stringify(opts.memory)}` : ""}
${mission}
Always answer with a single JSON object and nothing else:
{"reply": "<your reply in Spanish, 1-3 short sentences>", "replyAr": "<Arabic translation of your reply>", "correction": {"original": "<the learner's message>", "corrected": "<corrected Spanish>", "note": "<short Arabic explanation>"} or null, "suggestions": ["<short Spanish reply the learner could say next>", "<another>", "<another>"]}
If the learner's Spanish has no mistakes, set "correction" to null.`;

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        ...opts.history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: opts.message },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content ?? "";
  try {
    const j = JSON.parse(content) as {
      reply?: string;
      replyAr?: string;
      correction?: { original?: string; corrected?: string; note?: string } | null;
      suggestions?: unknown;
    };
    const c = j.correction;
    return {
      reply: String(j.reply || "¡Muy bien! ¿Qué más quieres decir?"),
      replyAr: j.replyAr ? String(j.replyAr) : undefined,
      correction:
        c && typeof c === "object" && c.corrected
          ? { original: String(c.original || opts.message), corrected: String(c.corrected), note: String(c.note || "") }
          : null,
      suggestions: Array.isArray(j.suggestions) ? j.suggestions.map((x) => String(x)).slice(0, 3) : [],
    };
  } catch {
    return { reply: content || "¡Muy bien!", correction: null, suggestions: [] };
  }
}
