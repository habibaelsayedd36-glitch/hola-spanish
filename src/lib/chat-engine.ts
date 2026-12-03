import type { Character, Scene } from "./content/characters";
import { VERBS, VERB_BY_INF, conjugate } from "./content/verbs";
import { normEs } from "./normalize";
import { dateInSpanish, timeInSpanish } from "./spanish";

export type Memory = {
  name?: string;
  origin?: string;
  age?: string;
  job?: string;
  likes: string[];
  languages: string[];
};

export type Correction = { original: string; corrected: string; note: string };
export type Reply = { es: string; ar: string; suggestions: string[] };

export type EngineResult = {
  reply: Reply;
  correction: Correction | null;
  memory: Memory;
  goalDone: string | null;
  goalIndex: number;
  sceneDone: boolean;
};

export function emptyMemory(): Memory {
  return { likes: [], languages: [] };
}

// ───────────────────────── تصحيح الأخطاء ─────────────────────────

const VERB_FORMS = new Map<string, { inf: string; person: number }[]>();
for (const v of VERBS) {
  conjugate(v, "presente").forEach((f, i) => {
    const k = normEs(f);
    const list = VERB_FORMS.get(k) ?? [];
    list.push({ inf: v.inf, person: i });
    VERB_FORMS.set(k, list);
  });
}

const PRONOUN_PERSON: Record<string, number> = {
  yo: 0,
  tu: 1,
  el: 2,
  ella: 2,
  usted: 2,
  nosotros: 3,
  nosotras: 3,
  ellos: 5,
  ellas: 5,
  ustedes: 5,
};

// صيغ تُستخدم أسماءً أيضاً، فلا نعتبرها أخطاء
const AMBIGUOUS = new Set([
  "trabajo", "estudio", "cocina", "ayuda", "compra", "nada", "bebe", "juego", "habla", "como",
  "termino", "visita", "encuentro", "se", "vivo", "uso", "deseo", "canto", "leo", "abro", "conozco",
]);

const FEMININE = [
  "casa", "mano", "mesa", "puerta", "ventana", "calle", "ciudad", "playa", "montana", "farmacia",
  "estacion", "tienda", "maleta", "habitacion", "cuenta", "carta", "reunion", "entrevista", "empresa",
  "oficina", "clase", "tarea", "palabra", "frase", "pregunta", "respuesta", "idea", "amiga", "hermana",
  "madre", "hija", "abuela", "chica", "mujer", "nina", "persona", "vez", "comida", "cena", "salida",
  "llave", "toalla", "ducha", "cocina", "biblioteca", "libreria", "foto", "pelicula", "cancion", "musica",
];
const MASCULINE = [
  "libro", "cafe", "restaurante", "hotel", "banco", "museo", "barrio", "piso", "edificio", "aeropuerto",
  "avion", "vuelo", "tren", "coche", "mercado", "precio", "kilo", "pan", "queso", "pollo", "pescado",
  "arroz", "huevo", "desayuno", "amigo", "hermano", "padre", "hijo", "abuelo", "chico", "hombre", "nino",
  "ano", "dia", "mes", "problema", "mapa", "idioma", "sistema", "centro", "medico", "hospital", "ascensor",
  "bano", "pasaporte", "billete", "equipaje", "trabajo", "estudio", "ordenador", "movil", "telefono",
  "correo", "periodico", "parque", "jardin", "pueblo", "pais", "examen", "curso", "viaje", "asiento",
];

const PROFESSIONS =
  "medico|medica|profesor|profesora|estudiante|ingeniero|ingeniera|doctor|doctora|abogado|abogada|enfermero|enfermera|maestro|maestra|arquitecto|programador|disenador|camarero|cocinero|piloto|policia|bombero|traductor|escritor|artista|musico|actor|actriz|periodista|fotografo|empresario|autonomo|jubilado";
const STATES =
  "bien|mal|regular|cansado|cansada|triste|feliz|contento|contenta|aburrido|aburrida|enfermo|enferma|nervioso|preocupado";
const SUBJ_MAP: Record<string, string> = {
  vienes: "vengas", vas: "vayas", hablas: "hables", comes: "comas", vives: "vivas",
  estudias: "estudies", trabajas: "trabajes", tienes: "tengas", puedes: "puedas",
  haces: "hagas", dices: "digas", sales: "salgas",
};
const PLACES: Record<string, string> = {
  egipto: "Egipto", espana: "España", mexico: "México", argentina: "Argentina", chile: "Chile",
  peru: "Perú", colombia: "Colombia", venezuela: "Venezuela", uruguay: "Uruguay", brasil: "Brasil",
  francia: "Francia", alemania: "Alemania", italia: "Italia", inglaterra: "Inglaterra",
  "estados unidos": "Estados Unidos", maruecos: "Marruecos", argelia: "Argelia", tunez: "Túnez",
  sudan: "Sudán", siria: "Siria", irak: "Irak", jordania: "Jordania", libano: "Líbano",
  palestina: "Palestina", turquia: "Turquía", rusia: "Rusia", china: "China", japon: "Japón",
  corea: "Corea", india: "India", pakistan: "Pakistán", canada: "Canadá", australia: "Australia",
  madrid: "Madrid", barcelona: "Barcelona", sevilla: "Sevilla", valencia: "Valencia",
  "el cairo": "El Cairo", alejandria: "Alejandría", londres: "Londres", paris: "París", berlin: "Berlín",
  roma: "Roma", tokio: "Tokio", "nueva york": "Nueva York", "buenos aires": "Buenos Aires",
  bogota: "Bogotá", lima: "Lima", santiago: "Santiago", montevideo: "Montevideo", caracas: "Caracas",
  quito: "Quito", "la paz": "La Paz", panama: "Panamá", "la habana": "La Habana",
};
const ACCENTS: Record<string, string> = {
  tambien: "también", aqui: "aquí", alli: "allí", dias: "días", anos: "años", ademas: "además",
  despues: "después", rapido: "rápido", facil: "fácil", dificil: "difícil", telefono: "teléfono",
  medico: "médico", pais: "país", estacion: "estación", leccion: "lección", informacion: "información",
  habitacion: "habitación", reunion: "reunión", avion: "avión", cafe: "café", musica: "música",
  pelicula: "película", cancion: "canción", sabado: "sábado", miercoles: "miércoles", lunes: "lunes",
  numero: "número", codigo: "código", examen: "examen", problema: "problema", idioma: "idioma",
};
const QUESTION_WORDS: Record<string, string> = {
  que: "qué", como: "cómo", donde: "dónde", cuando: "cuándo", cuanto: "cuánto", cuantos: "cuántos",
  cuantas: "cuántas", quien: "quién", quienes: "quiénes", cual: "cuál", cuales: "cuáles",
};

const PHRASE_RULES: [RegExp, string, string][] = [
  [/\bsoy\s+(muy\s+)?(bien|mal|regular|cansado|cansada|triste|feliz|contento|contenta|aburrido|aburrida|enfermo|enferma|nervioso|preocupado)\b/i, "estoy $1$2", "الحال يُوصف بـ estar: estoy cansado / estoy bien"],
  [new RegExp(`\\bestoy\\s+(muy\\s+)?(${PROFESSIONS})\\b`, "i"), "soy $1$2", "المهنة مع ser: soy profesor"],
  [/\bestoy\s+de\b/i, "soy de", "الأصل مع ser: soy de Egipto"],
  [/\bmi\s+llamo\b/i, "me llamo", "ضمير المتكلم: me llamo"],
  [/\bme\s+gusto\b/i, "me gusta", "gustar لا يُصرّف مع المتكلم: me gusta"],
  [/\bme\s+gusta\s+(los|las)\s+/i, "me gustan $1 ", "الجمع يأخذ gustan: me gustan los libros"],
  [/\b(soy|estoy)\s+(tengo|estoy|soy)\b/i, "$2", "لا يجتمع فعلان معاً: tengo"],
  [/\besta\s+(un|una|unos|unas|algunos|algunas)\b/i, "hay $1", "مع النكرة نستخدم hay: hay un banco"],
  [/\bmuchos\s+gracias\b/i, "muchas gracias", "gracias مؤنث: muchas gracias"],
  [/\bporqu[eé]\b/i, "por qué", "السؤال عن السبب: ¿por qué?"],
];
const SUBJ_RULE = new RegExp(
  `\\b(quiero|espero|te recomiendo|te aconsejo|es importante|es necesario|ojala)\\s+que\\s+(${Object.keys(SUBJ_MAP).join("|")})\\b`,
  "i",
);

function fixAgreement(text: string): { text: string; note: string } | null {
  const tokens = [...text.matchAll(/\p{L}+/gu)].map((m) => ({ w: m[0], s: m.index ?? 0, e: (m.index ?? 0) + m[0].length }));
  let out = text;
  let note: string | null = null;
  for (let i = 0; i < tokens.length - 1; i++) {
    const p = PRONOUN_PERSON[normEs(tokens[i].w)];
    if (p === undefined) continue;
    let j = i + 1;
    if (normEs(tokens[j].w) === "no" && j + 1 < tokens.length) j += 1;
    const key = normEs(tokens[j].w);
    const cands = VERB_FORMS.get(key);
    if (!cands || AMBIGUOUS.has(key)) continue;
    if (cands.some((c) => c.person === p)) continue;
    const verb = VERB_BY_INF[cands[0].inf];
    const expected = conjugate(verb, "presente")[p];
    out = out.slice(0, tokens[j].s) + expected + out.slice(tokens[j].e);
    note = `الفعل يتبع الضمير: ${tokens[i].w} ${expected}`;
    break;
  }
  return note ? { text: out, note } : null;
}

function fixGender(text: string): { text: string; note: string } | null {
  let out = text;
  let note: string | null = null;
  const f = new RegExp(`\\b(el)\\s+(${FEMININE.join("|")})\\b`, "i");
  const m = new RegExp(`\\b(la)\\s+(${MASCULINE.join("|")})\\b`, "i");
  if (f.test(out)) {
    out = out.replace(f, (_x, _a, noun: string) => `la ${noun}`);
    note = "الأداة تتبع الاسم في الجنس: la casa";
  } else if (m.test(out)) {
    out = out.replace(m, (_x, _a, noun: string) => `el ${noun}`);
    note = "الأداة تتبع الاسم في الجنس: el libro";
  }
  return note ? { text: out, note } : null;
}

/** يصحّح الأخطاء الشائعة في جملة إسبانية ويرجع التصحيح مع ملاحظة بالعربية */
export function checkSpanish(input: string): Correction | null {
  const original = input.trim().replace(/\s+/g, " ");
  if (!original) return null;
  let out = original;
  const notes: string[] = [];
  const add = (n: string) => {
    if (!notes.includes(n)) notes.push(n);
  };

  for (const [re, rep, note] of PHRASE_RULES) {
    if (re.test(out)) {
      out = out.replace(re, rep);
      add(note);
    }
  }
  const subj = out.match(SUBJ_RULE);
  if (subj) {
    out = out.replace(SUBJ_RULE, (_x, a: string, b: string) => `${a} que ${SUBJ_MAP[normEs(b)]}`);
    add("بعد هذه العبارات نستخدم subjuntivo: quiero que vengas");
  }
  const ag = fixAgreement(out);
  if (ag) {
    out = ag.text;
    add(ag.note);
  }
  const gd = fixGender(out);
  if (gd) {
    out = gd.text;
    add(gd.note);
  }

  const lower = out.toLowerCase();
  const questionPhrase =
    /\b(como estas|como te llamas|como se dice|que significa|que quieres|que haces|que te gusta|que opinas|donde esta|donde vives|donde estas|quien es|cual es|cual prefieres|por que)\b/.test(
      lower,
    );
  const temporalClause = /^cuando\s+(llegue|vaya|vengas|tenga|pueda|sea|este|haya|empiece|termine)\b/.test(lower);
  const isQuestion =
    !temporalClause &&
    (/\?\s*$/.test(out) ||
      questionPhrase ||
      new RegExp(`^(${Object.keys(QUESTION_WORDS).join("|")})\\b`).test(lower) ||
      /^por que\b/.test(lower));
  const accentWords: string[] = [];
  out = out.replace(/\p{L}+/gu, (w) => {
    const k = normEs(w);
    let fixed: string | undefined;
    if (isQuestion && QUESTION_WORDS[k] && k !== "que") fixed = QUESTION_WORDS[k];
    else if (isQuestion && k === "estas" && /\bcomo\s+estas\b/.test(lower)) fixed = "estás";
    else if (isQuestion && k === "que" && new RegExp(`\\bque\\s+(es|significa|quieres|haces|te|opinas|crees|pasa|hay|tienes|cuesta)\\b`).test(lower)) fixed = "qué";
    else if (isQuestion && /^por que\b/.test(lower) && k === "que") fixed = "qué";
    else if (ACCENTS[k]) fixed = ACCENTS[k];
    else if (PLACES[k] && PLACES[k].toLowerCase() === k) fixed = PLACES[k];
    if (!fixed) return w;
    if (fixed !== w) accentWords.push(fixed);
    return w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase()
      ? fixed.charAt(0).toUpperCase() + fixed.slice(1)
      : fixed;
  });
  if (accentWords.length) add(`علامات النبر: ${[...new Set(accentWords)].slice(0, 3).join("، ")}`);

  if (isQuestion) {
    const bare = out.replace(/^[¿\s]+/, "").replace(/[?\s]+$/, "");
    const formatted = `¿${bare.charAt(0).toUpperCase()}${bare.slice(1)}?`;
    if (formatted !== out) {
      out = formatted;
      if (!notes.length) add("السؤال يبدأ بـ ¿ وينتهي بـ ?");
    }
  } else if (/^(hola|buenos dias|buenas tardes|buenas noches|muchas gracias|que bien|que interesante|increible|perfecto)\b/i.test(out) && !/[!¡]/.test(out)) {
    out = `¡${out.charAt(0).toUpperCase()}${out.slice(1)}!`;
    if (!notes.length) add("التحية تأخذ علامة تعجب: ¡Hola!");
  }

  if (out === original) return null;
  return { original: input, corrected: out, note: notes.slice(0, 2).join(" · ") || "تصحيح بسيط" };
}

// ───────────────────────── الذاكرة ─────────────────────────

const PROFESSION_RE = new RegExp(`\\bsoy\\s+(${PROFESSIONS})\\b`);

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function extractMemory(text: string, memory: Memory): Memory {
  const n = normEs(text);
  const next: Memory = { ...memory, likes: [...memory.likes], languages: [...memory.languages] };
  let m = n.match(/\b(?:me llamo|mi nombre es)\s+([a-z]+)/);
  if (m) next.name = cap(m[1]);
  else if (!next.name) {
    const s = n.match(/^soy\s+([a-z]+)$/);
    if (s && !PROFESSION_RE.test(n)) next.name = cap(s[1]);
  }
  m = n.match(/\b(?:soy de|vivo en|estoy de)\s+([a-z]+(?: [a-z]+)?)/);
  if (m) next.origin = PLACES[m[1]] ?? cap(m[1]);
  m = n.match(/\btengo\s+(\d+)\s+anos\b/);
  if (m) next.age = m[1];
  m = n.match(/\b(?:estudio|trabajo en|trabajo de)\s+([a-z]+(?: [a-z]+)?)/);
  if (m) next.job = m[1];
  else {
    const p = n.match(PROFESSION_RE);
    if (p) next.job = p[1];
  }
  m = n.match(/\b(?:me gusta|me encanta|me interesan?)\s+([a-z]+(?: [a-z]+)?)/);
  if (m && !next.likes.includes(m[1])) next.likes.push(m[1]);
  m = n.match(/\b(?:hablo|aprendo)\s+([a-z]+(?: y [a-z]+)?)/);
  if (m && !next.languages.includes(m[1])) next.languages.push(m[1]);
  return next;
}

// ───────────────────────── المحادثة العامة ─────────────────────────

type Ctx = { char: Character; memory: Memory; n: string };

type Intent = {
  id: string;
  re: RegExp;
  reply: (c: Ctx) => Reply;
};

const R = (es: string, ar: string, suggestions: string[] = []): Reply => ({ es, ar, suggestions });

const INTENTS: Intent[] = [
  {
    id: "goodbye",
    re: /\b(adios|hasta luego|hasta pronto|hasta manana|chao|nos vemos|me voy|tengo que irme|hablamos luego)\b/,
    reply: () => R("¡Hasta luego! Ha sido un placer hablar contigo.", "أراك لاحقاً! كان من دواعي سروري التحدث معك."),
  },
  {
    id: "thanks",
    re: /\b(gracias|te lo agradezco|mil gracias)\b/,
    reply: () => R("¡De nada! ¿En qué más puedo ayudarte?", "على الرحب والسعة! كيف يمكنني مساعدتك أيضاً؟", ["Tengo una pregunta.", "Quiero practicar más.", "Nada más, gracias."]),
  },
  {
    id: "sorry",
    re: /\b(perdon|perdone|disculpa|disculpe|lo siento)\b/,
    reply: () => R("No pasa nada. ¿Seguimos?", "لا بأس. هل نكمل؟", ["Sí, claro.", "Tengo una pregunta.", "Repite, por favor."]),
  },
  {
    id: "how_are_you",
    re: /\b(como estas|como te encuentras|que tal estas|como te va|estas bien|como te sientes)\b/,
    reply: () => R("Estoy muy bien, gracias. ¿Y tú?", "أنا بخير جداً، شكراً. وأنت؟", ["Estoy bien, gracias.", "Un poco cansado.", "Muy bien."]),
  },
  {
    id: "greeting",
    re: /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal|que pasa)\b/,
    reply: (c) =>
      R(
        c.memory.name ? `¡Hola, ${c.memory.name}! ¿Qué tal todo?` : "¡Hola! ¿Qué tal todo?",
        c.memory.name ? `مرحباً يا ${c.memory.name}! كيف حالك؟` : "مرحباً! كيف حالك؟",
        ["Muy bien, gracias.", "Bien, ¿y tú?", "Me alegro de saludarte."],
      ),
  },
  {
    id: "state",
    re: /\b(estoy (muy |un poco |bastante )?(bien|genial|feliz|contento|cansado|triste|aburrido|enfermo|emocionado|preocupado|nervioso|regular|mal)|muy bien|mas o menos|todo bien)\b/,
    reply: (c) => {
      const n = c.n;
      if (/cansado/.test(n)) return R("¡Descansa un poco! ¿Has trabajado mucho?", "استرح قليلاً! هل عملت كثيراً؟", ["Sí, mucho.", "No, es el clima.", "Estoy mejor ahora."]);
      if (/triste|preocupado|nervioso/.test(n)) return R("¡Ánimo! ¿Qué te pasa?", "تشجيعاً! ما بك؟", ["Nada, estoy bien.", "Es por el trabajo.", "Prefiero no hablar de eso."]);
      if (/aburrido/.test(n)) return R("¡Vamos a hacer algo divertido! ¿Qué te gusta hacer?", "هيا نفعل شيئاً ممتعاً! ماذا تحب أن تفعل؟", ["Me gusta viajar.", "Jugar al fútbol.", "Ver películas."]);
      if (/enfermo/.test(n)) return R("¡Que te mejores pronto! Cuídate.", "شفاءً عاجلاً! اعتنِ بنفسك.", ["Gracias.", "Sí, voy a descansar.", "No es grave."]);
      if (/regular|mas o menos|mal\b/.test(n)) return R("¡Vaya! ¿Qué te ocurre?", "يا إلهي! ما الذي حدث لك؟", ["Nada, estoy bien.", "Estoy cansado.", "Es un mal día."]);
      return R("¡Me alegro mucho! ¿Qué has hecho hoy?", "يسعدني ذلك! ماذا فعلت اليوم؟", ["He trabajado.", "He estudiado español.", "Nada especial."]);
    },
  },
  {
    id: "ask_name",
    re: /\b(como te llamas|cual es tu nombre|quien eres|como se llama)\b/,
    reply: (c) => R(`Me llamo ${c.char.name}. Soy ${c.char.roleEs}.`, `اسمي ${c.char.name}. أنا ${c.char.role}.`, ["¿De dónde eres?", "¿Qué te gusta hacer?", "¿Cuántos años tienes?"]),
  },
  {
    id: "name",
    re: /\b(me llamo|mi nombre es)\s+[a-z]+/,
    reply: (c) =>
      R(
        `¡Mucho gusto, ${c.memory.name ?? ""}! Yo soy ${c.char.name}. ¿De dónde eres?`,
        `تشرفت بك يا ${c.memory.name ?? ""}! أنا ${c.char.name}. من أين أنت؟`,
        ["Soy de Egipto.", "Vivo en El Cairo.", "¿Y tú, de dónde eres?"],
      ),
  },
  {
    id: "ask_origin",
    re: /\b(de donde eres|de donde es|donde vives|donde estas|donde esta tu)\b/,
    reply: (c) => R(`Soy de ${c.char.city}, ${c.char.country}. ¿Y tú?`, `أنا من ${c.char.city}، ${c.char.country}. وأنت؟`, ["Soy de Egipto.", "Vivo en El Cairo.", "¿Qué hay para ver allí?"]),
  },
  {
    id: "origin",
    re: /\b(soy de|vivo en|estoy de)\s+[a-z]+/,
    reply: (c) =>
      R(
        `¡Qué interesante! Me gustaría visitar ${c.memory.origin ?? "tu ciudad"}. ¿Qué te gusta de allí?`,
        `مثير للاهتمام! أودّ زيارة ${c.memory.origin ?? "مدينتك"}. ماذا يعجبك فيها؟`,
        ["Me gusta mucho.", "Es una ciudad grande.", "¿Y tú, dónde vives?"],
      ),
  },
  {
    id: "ask_age",
    re: /\b(cuantos anos tienes|cual es tu edad|que edad tienes)\b/,
    reply: (c) => R(`Tengo ${c.char.age} años. ¿Y tú?`, `عمري ${c.char.age} سنة. وأنت؟`, ["Tengo veinte años.", "Soy mayor que tú.", "No quiero decirlo."]),
  },
  {
    id: "age",
    re: /\btengo\s+\d+\s+anos\b/,
    reply: (c) => R(`¡Qué bien! Yo tengo ${c.char.age} años.`, `رائع! أنا عمري ${c.char.age} سنة.`, ["¿Qué te gusta hacer?", "¿Dónde vives?", "Cuéntame algo de ti."]),
  },
  {
    id: "ask_job",
    re: /\b(que haces|que trabajas|donde trabajas|que estudias|cual es tu trabajo|cual es tu profesion|a que te dedicas)\b/,
    reply: (c) => R(`Soy ${c.char.roleEs}. Me encanta mi trabajo.`, `أنا ${c.char.role}. أحب عملي كثيراً.`, ["¿Te gusta tu trabajo?", "¿Desde cuándo?", "¿Qué es lo mejor?"]),
  },
  {
    id: "job",
    re: new RegExp(`\\b(estudio|trabajo en|trabajo de)\\s+[a-z]+|\\bsoy\\s+(${PROFESSIONS})\\b`),
    reply: (c) =>
      R(
        `¡Qué interesante! ¿Te gusta ${c.memory.job ?? "tu trabajo"}?`,
        `مثير للاهتمام! هل يعجبك ${c.memory.job ?? "عملك"}؟`,
        ["Sí, me gusta mucho.", "Es difícil pero interesante.", "¿Y tú, qué haces?"],
      ),
  },
  {
    id: "ask_languages",
    re: /\b(que idiomas hablas|que lenguas hablas|hablas ingles|hablas arabe|hablas espanol)\b/,
    reply: () => R("Hablo español y un poco de inglés. ¿Y tú?", "أتحدث الإسبانية وقليلاً من الإنجليزية. وأنت؟", ["Hablo árabe.", "Hablo árabe y aprendo español.", "Solo español."]),
  },
  {
    id: "languages",
    re: /\b(hablo|aprendo)\s+[a-z]+/,
    reply: () => R("¡Qué bien! Yo hablo español y un poco de inglés.", "رائع! أنا أتحدث الإسبانية وقليلاً من الإنجليزية.", ["¿Qué otros idiomas hablas?", "Aprendo español.", "¿Qué te gusta de España?"]),
  },
  {
    id: "ask_likes",
    re: /\b(que te gusta|que te encanta|cuales son tus hobbies|que haces en tu tiempo libre|que haces cuando no trabajas)\b/,
    reply: (c) => R(`Me gusta ${c.char.hobby.es}. ¿Y a ti?`, `أحب ${c.char.hobby.ar}. وأنت؟`, ["Me gusta viajar.", "Me encanta la música.", "Prefiero leer."]),
  },
  {
    id: "likes",
    re: /\b(me gusta|me encanta|me interesan?)\s+[a-z]+/,
    reply: (c) => {
      const x = c.memory.likes[c.memory.likes.length - 1] ?? "eso";
      return R(`¡Qué bien! ¿Qué te gusta de ${x}?`, `رائع! ما الذي يعجبك في ${x}؟`, ["Es muy divertido.", "Me relaja mucho.", "Es mi hobby favorito."]);
    },
  },
  {
    id: "family",
    re: /\b(mi (madre|padre|hermano|hermana|familia|abuelo|abuela|hijo|hija|esposo|esposa)|tengo (un|una|dos|tres) (hermano|hermana|hijo|hija))\b/,
    reply: () => R("¡Qué bonita familia! ¿Viven todos juntos?", "يا لها من عائلة جميلة! هل يعيشون كلهم معاً؟", ["Sí, vivimos juntos.", "No, viven en otra ciudad.", "Tengo una familia grande."]),
  },
  {
    id: "food",
    re: /\b(comida|comer|hambre|restaurante|paella|tacos|pizza|cafe|te|desayuno|cena|almuerzo|postre|helado)\b/,
    reply: () => R("¡Me encanta hablar de comida! ¿Qué plato prefieres?", "أحب الحديث عن الطعام! أي طبق تفضّل؟", ["Me gusta la paella.", "Prefiero el pescado.", "No como carne."]),
  },
  {
    id: "travel",
    re: /\b(viajar|viaje|vuelo|avion|hotel|ciudad|pais|playa|montana|vacaciones|turismo)\b/,
    reply: () => R("¡Me encanta viajar! ¿Cuál es el lugar que más te ha gustado?", "أعشق السفر! ما المكان الذي أعجبك أكثر؟", ["Me gustó mucho España.", "Quiero ir a Japón.", "Prefiero la playa."]),
  },
  {
    id: "weather",
    re: /\b(clima|tiempo|llueve|lluvia|sol|calor|frio|viento|nieva|nublado)\b/,
    reply: () => R("Hoy hace buen tiempo aquí. ¿Qué tiempo hace en tu ciudad?", "الطقس جميل هنا اليوم. كيف الطقس في مدينتك؟", ["Hace calor.", "Está lloviendo.", "Hace frío."]),
  },
  {
    id: "time",
    re: /\b(que hora es|que dia es|que fecha|cual es la fecha|que dia es hoy)\b/,
    reply: () => {
      const now = new Date();
      return R(`${timeInSpanish(now)} ${dateInSpanish(now)}`, `الوقت الآن: ${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")} — ${dateInSpanish(now)}`, ["Gracias.", "¿Qué tiempo hace?", "Tengo otra pregunta."]);
    },
  },
  {
    id: "plans",
    re: /\b(voy a|quiero|planeo|tengo planes)\s+[a-z]+/,
    reply: () => R("¡Qué buen plan! ¿Con quién vas?", "يا لها من خطة رائعة! مع مَن ستذهب؟", ["Con mis amigos.", "Con mi familia.", "Voy solo."]),
  },
  {
    id: "past",
    re: /\b(ayer|anoche|la semana pasada|el ano pasado|fui|comi|vi|estuve|hice|sali|jugue|cene)\b/,
    reply: () => R("¡Qué interesante! Cuéntame más. ¿Qué más hiciste?", "مثير للاهتمام! احكِ لي أكثر. ماذا فعلت أيضاً؟", ["Nada más, fue tranquilo.", "Después fui al cine.", "Lo pasé muy bien."]),
  },
  {
    id: "opinion",
    re: /\b(creo que|pienso que|opino que|me parece que)\b/,
    reply: () => R("Es una buena opinión. Yo pienso algo parecido. ¿Por qué crees eso?", "رأي جيد. أنا أفكر بطريقة مشابهة. لماذا تعتقد ذلك؟", ["Porque tengo experiencia.", "Es lo que pienso.", "¿Tú qué opinas?"]),
  },
  {
    id: "help",
    re: /\b(puedes ayudarme|necesito ayuda|como se dice|que significa|ayudame)\b/,
    reply: () => R("¡Claro! Dime, ¿en qué te ayudo?", "طبعاً! قل لي، كيف أساعدك؟", ["¿Cómo se dice «gracias»?", "¿Qué significa «hola»?", "Quiero practicar conversación."]),
  },
  {
    id: "compliment",
    re: /\b(eres muy|que bien|me caes bien|hablas muy bien|que bonito|que interesante|increible|me encanta)\b/,
    reply: () => R("¡Gracias! Eres muy amable. ¿Seguimos?", "شكراً! أنت لطيف جداً. هل نكمل؟", ["Sí, claro.", "Cuéntame más.", "Tengo una pregunta."]),
  },
  {
    id: "yesno",
    re: /^(si|no|claro|por supuesto|vale|ok|esta bien|exacto|asi es)$/,
    reply: () => R("Entiendo. ¿Y qué más me cuentas?", "أفهم. وماذا تحكي لي أيضاً؟", ["Me gusta viajar.", "Trabajo mucho.", "No sé qué decir."]),
  },
  {
    id: "question",
    re: /^(que|como|donde|cuando|cuanto|quien|por que|cual|te|gusta|quieres|puedes|hay|tienes)\b/,
    reply: () => R("Es una buena pregunta. Creo que sí. ¿Qué piensas tú?", "سؤال جيد. أظن ذلك. ما رأيك أنت؟", ["Creo que sí.", "No estoy seguro.", "Depende."]),
  },
];

const FALLBACKS: Reply[] = [
  R("Perdona, no te he entendido bien. ¿Puedes decirlo de otra manera?", "عذراً، لم أفهمك جيداً. هل يمكنك قولها بطريقة أخرى؟", ["Me gusta viajar.", "Trabajo en una empresa.", "¿Qué te gusta hacer?"]),
  R("¡Qué interesante! Cuéntame más.", "مثير للاهتمام! احكِ لي أكثر.", ["Vivo en El Cairo.", "Me gusta la música.", "Tengo dos hermanos."]),
  R("No estoy seguro de entenderte. ¿Puedes explicarlo?", "لست متأكداً من فهمك. هل يمكنك التوضيح؟", ["Soy de Egipto.", "Estudio español.", "¿Qué haces tú?"]),
];

function smallTalk(char: Character, n: string, memory: Memory, turn: number): Reply {
  const ctx: Ctx = { char, memory, n };
  for (const intent of INTENTS) {
    if (intent.re.test(n)) return intent.reply(ctx);
  }
  return FALLBACKS[turn % FALLBACKS.length];
}

// ───────────────────────── المهام ─────────────────────────

const detectCache = new Map<string, RegExp>();
function goalRe(detect: string): RegExp {
  let re = detectCache.get(detect);
  if (!re) {
    re = new RegExp(`\\b(?:${detect})\\b`);
    detectCache.set(detect, re);
  }
  return re;
}

export function goalMatches(goal: { detect: string }, text: string): boolean {
  return goalRe(goal.detect).test(normEs(text));
}

/** يردّ الشخصية على رسالة المستخدم (وضع التدريب المحلي) */
export function respond(
  char: Character,
  text: string,
  ctx: { memory: Memory; scene?: Scene | null; goalIndex?: number; turn?: number },
): EngineResult {
  const n = normEs(text);
  const correction = checkSpanish(text);
  const memory = extractMemory(text, ctx.memory);
  const scene = ctx.scene ?? null;
  const gi = ctx.goalIndex ?? 0;
  const turn = ctx.turn ?? 0;

  if (scene) {
    const goal = scene.goals[gi];
    if (goal && goalRe(goal.detect).test(n)) {
      const nextIndex = gi + 1;
      const done = nextIndex >= scene.goals.length;
      const nextGoal = scene.goals[nextIndex];
      return {
        reply: {
          es: done ? `${goal.reply} ${scene.closing}` : `${goal.reply} ${nextGoal.ask}`,
          ar: done ? `${goal.replyAr} ${scene.closingAr}` : `${goal.replyAr} ${nextGoal.askAr}`,
          suggestions: done ? [] : nextGoal.suggest,
        },
        correction,
        memory,
        goalDone: goal.id,
        goalIndex: nextIndex,
        sceneDone: done,
      };
    }
    const small = smallTalk(char, n, memory, turn);
    if (small.es.startsWith("¡Hasta luego")) {
      return { reply: small, correction, memory, goalDone: null, goalIndex: gi, sceneDone: false };
    }
    return {
      reply: {
        es: goal ? `${small.es} ${goal.ask}` : small.es,
        ar: goal ? `${small.ar} ${goal.askAr}` : small.ar,
        suggestions: goal ? goal.suggest : small.suggestions,
      },
      correction,
      memory,
      goalDone: null,
      goalIndex: gi,
      sceneDone: false,
    };
  }

  return {
    reply: smallTalk(char, n, memory, turn),
    correction,
    memory,
    goalDone: null,
    goalIndex: gi,
    sceneDone: false,
  };
}

/** رسائل بداية المحادثة */
export function opening(char: Character, scene?: Scene | null): { es: string; ar: string }[] {
  if (scene) {
    const g = scene.goals[0];
    return [
      { es: char.greeting, ar: char.greetingAr },
      { es: g.ask, ar: g.askAr },
    ];
  }
  return [
    { es: char.greeting, ar: char.greetingAr },
    { es: "¿De qué te gustaría hablar hoy?", ar: "عن ماذا تحب أن نتحدث اليوم؟" },
  ];
}

/** جمل لتدريب النطق مع الشخصية (التقليد) */
export function shadowLines(char: Character): { es: string; ar: string }[] {
  const seen = new Set<string>();
  const out: { es: string; ar: string }[] = [];
  const push = (es: string, ar: string) => {
    const k = normEs(es);
    if (seen.has(k) || out.length >= 8) return;
    seen.add(k);
    out.push({ es, ar });
  };
  push(char.greeting, char.greetingAr);
  for (const sc of char.scenes) {
    for (const g of sc.goals) {
      push(g.ask, g.askAr);
      push(g.reply, g.replyAr);
    }
  }
  return out;
}
