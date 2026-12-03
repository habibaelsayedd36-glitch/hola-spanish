import { normEs } from "../normalize";

export type WritingCriterion = {
  label: string;
  test?: RegExp;
  minWords?: number;
  hint: string;
};

export type WritingPrompt = {
  id: string;
  title: string;
  icon: string;
  level: "A1" | "A2" | "B1" | "B2";
  task: string;
  minWords: number;
  criteria: WritingCriterion[];
  model: string;
  modelAr: string;
};

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: "intro",
    title: "عرّف بنفسك",
    icon: "👋",
    level: "A1",
    task: "اكتب 3 جمل تعرّف فيها بنفسك: اسمك، من أين أنت، وماذا تحب.",
    minWords: 12,
    criteria: [
      { label: "ذكرت اسمك", test: /\b(me llamo|mi nombre es|soy)\b/, hint: "استخدم Me llamo ... أو Soy ..." },
      { label: "ذكرت بلدك أو مدينتك", test: /\b(soy de|vivo en|estoy de)\b/, hint: "استخدم Soy de ... أو Vivo en ..." },
      { label: "استخدمت فعلاً في المضارع", test: /\b(hablo|estudio|trabajo|vivo|me gusta|tengo|soy|estoy|aprendo)\b/, hint: "أضف جملة عن شيء تفعله: Hablo ..., Me gusta ..." },
      { label: "كتبت 12 كلمة على الأقل", minWords: 12, hint: "اكتب جملاً كاملة وليس كلمات متفرقة." },
    ],
    model: "Me llamo Karim. Soy de Egipto y vivo en El Cairo. Me gusta aprender español.",
    modelAr: "اسمي كريم. أنا من مصر وأسكن في القاهرة. أحب تعلم الإسبانية.",
  },
  {
    id: "family",
    title: "عائلتي",
    icon: "👨‍👩‍👧‍👦",
    level: "A1",
    task: "اكتب 3 جمل عن عائلتك: من فيها وماذا يعملون.",
    minWords: 12,
    criteria: [
      { label: "ذكرت فرداً من العائلة", test: /\b(madre|padre|hermano|hermana|familia|padres|hijo|hija|abuelo|abuela)\b/, hint: "استخدم mi madre, mi padre, mi hermano..." },
      { label: "استخدمت tengo أو tiene", test: /\b(tengo|tiene|tenemos)\b/, hint: "قل مثلاً: Tengo dos hermanos." },
      { label: "وصفت شخصاً بصفة", test: /\b(grande|pequen|alt|simpatic|amable|trabajador|inteligente|bonit)\w*/, hint: "أضف صفة: Mi padre es simpático." },
      { label: "كتبت 12 كلمة على الأقل", minWords: 12, hint: "اكتب جملاً كاملة." },
    ],
    model: "Tengo una familia pequeña. Mi padre es médico y mi madre es profesora. Tengo un hermano que vive en Londres.",
    modelAr: "عندي عائلة صغيرة. أبي طبيب وأمي معلمة. عندي أخ يسكن في لندن.",
  },
  {
    id: "weekend",
    title: "عطلة نهاية الأسبوع",
    icon: "🎉",
    level: "A2",
    task: "احكِ ماذا فعلت في عطلة نهاية الأسبوع (4 جمل) بصيغة الماضي.",
    minWords: 20,
    criteria: [
      { label: "استخدمت زمن الماضي", test: /\b(fui|fue|fuimos|comi|comimos|vi|vimos|hablé|hablamos|estuve|estuvimos|hice|hicimos|sali|salimos|jugué|jugamos|cene|cenamos|compre|compramos|visite|visitamos)\b/, hint: "استخدم صيغة الماضي: fui, comí, vi, hablé..." },
      { label: "ذكرت وقتاً في الماضي", test: /\b(ayer|anoche|el sabado|el domingo|el fin de semana|la semana pasada|el viernes)\b/, hint: "ابدأ بـ El sábado pasado أو Ayer." },
      { label: "استخدمت رابطاً بين الجمل", test: /\b(y|pero|porque|tambien|ademas|despues)\b/, hint: "اربط الجمل بـ y أو pero أو después." },
      { label: "كتبت 20 كلمة على الأقل", minWords: 20, hint: "اكتب أربع جمل كاملة." },
    ],
    model: "El sábado pasado fui al cine con mis amigos. Vimos una película muy divertida. Después cenamos en un restaurante italiano. El domingo estuve en casa y descansé.",
    modelAr: "السبت الماضي ذهبت إلى السينما مع أصدقائي. شاهدنا فيلماً ممتعاً جداً. بعد ذلك تعشينا في مطعم إيطالي. يوم الأحد بقيت في البيت واسترحت.",
  },
  {
    id: "trip",
    title: "رحلتي المفضلة",
    icon: "✈️",
    level: "A2",
    task: "صف رحلة قمت بها: إلى أين، مع مَن، وماذا فعلت.",
    minWords: 25,
    criteria: [
      { label: "ذكرت مكان الرحلة", test: /\b(viaje a|fui a|estuve en|visitamos|visite)\b/, hint: "قل مثلاً: Viajé a España / Estuve en Madrid." },
      { label: "استخدمت أفعال الماضي", test: /\b(fui|fue|fuimos|visite|visitamos|comi|comimos|estuve|estuvimos|conoci|conocimos|camine|caminamos)\b/, hint: "احكِ الأحداث بصيغة الماضي." },
      { label: "أبديت رأيك في الرحلة", test: /\b(me gusto|me encanto|fue|era|disfrute|lo pase)\b/, hint: "أضف جملة مثل: Me encantó / Fue un viaje maravilloso." },
      { label: "استخدمت صفة أو وصفاً", test: /\b(bonito|bonita|increible|maravillos|hermos|grande|pequen|tranquil|divertid)\w*/, hint: "صف المكان: una ciudad bonita." },
      { label: "كتبت 25 كلمة على الأقل", minWords: 25, hint: "اكتب أربع جمل أو أكثر." },
    ],
    model: "El año pasado viajé a España con mi familia. Estuvimos una semana en Madrid y visitamos el Museo del Prado. Comimos paella y me encantó. Fue un viaje maravilloso.",
    modelAr: "العام الماضي سافرت إلى إسبانيا مع عائلتي. بقينا أسبوعاً في مدريد وزرنا متحف برادو. أكلنا باييا وأعجبتني كثيراً. كانت رحلة رائعة.",
  },
  {
    id: "future",
    title: "خططي للمستقبل",
    icon: "🚀",
    level: "B1",
    task: "اكتب عن خططك للسنة القادمة (4 جمل).",
    minWords: 22,
    criteria: [
      { label: "استخدمت صيغة المستقبل", test: /\b(voy a|vamos a|ire|trabajare|estudiare|vivire|tendre|podre|hare|sere|quiero|planeo)\b/, hint: "استخدم Voy a + مصدر أو صيغة المستقبل: trabajaré." },
      { label: "ذكرت هدفاً واضحاً", test: /\b(trabajar|estudiar|aprender|viajar|vivir|comprar|ahorrar|terminar|empezar)\b/, hint: "اذكر ماذا تريد أن تفعل." },
      { label: "استخدمت رابطاً", test: /\b(y|pero|porque|tambien|ademas|por eso|si)\b/, hint: "اربط أفكارك بـ y أو también أو porque." },
      { label: "كتبت 22 كلمة على الأقل", minWords: 22, hint: "اكتب أربع جمل كاملة." },
    ],
    model: "El próximo año voy a terminar mis estudios. Después quiero trabajar en una empresa grande. También voy a seguir practicando español todos los días. Si tengo tiempo, viajaré a México.",
    modelAr: "العام القادم سوف أنهي دراستي. بعد ذلك أريد العمل في شركة كبيرة. وسوف أواصل التدرب على الإسبانية كل يوم. وإذا كان عندي وقت، فسأسافر إلى المكسيك.",
  },
  {
    id: "opinion",
    title: "رأيي في تعلّم اللغات",
    icon: "🗣️",
    level: "B2",
    task: "اكتب فقرة (5 جمل) عن رأيك في تعلّم اللغات ولماذا تفيد.",
    minWords: 30,
    criteria: [
      { label: "أبديت رأياً", test: /\b(creo que|pienso que|opino que|para mi|en mi opinion|me parece que)\b/, hint: "ابدأ بـ Creo que ... أو Para mí ..." },
      { label: "استخدمت صيغة subjuntivo", test: /\b(sea|sean|vaya|vayan|tenga|tengan|pueda|puedan|sepa|sepan|conozcan)\b/, hint: "جرّب: No creo que sea difícil." },
      { label: "ذكرت فائدة", test: /\b(ayuda|mejora|abre|permite|facilita|importante|util|viajar|trabajar|comunicar)\w*/, hint: "اذكر فائدة مثل: ayuda a communicate / es útil para viajar." },
      { label: "استخدمت روابط", test: /\b(porque|por eso|ademas|tambien|sin embargo|ya que|asi que)\b/, hint: "استخدم porque أو además للربط." },
      { label: "كتبت 30 كلمة على الأقل", minWords: 30, hint: "اكتب خمس جمل كاملة." },
    ],
    model: "Creo que aprender idiomas es muy importante. Me ayuda a comunicarme con personas de otros países. Además, no creo que sea difícil si practicas un poco todos los días. Por eso estudio español.",
    modelAr: "أظن أن تعلم اللغات مهم جداً. يساعدني على التواصل مع أشخاص من بلدان أخرى وفهم ثقافات أخرى. علاوة على ذلك، هو مفيد للسفر وللحصول على عمل أفضل. لذلك أدرس الإسبانية كل يوم.",
  },
];

export const WRITING_BY_ID: Record<string, WritingPrompt> = Object.fromEntries(
  WRITING_PROMPTS.map((p) => [p.id, p]),
);

export function evaluateWriting(
  prompt: WritingPrompt,
  text: string,
): { score: number; words: number; checks: { label: string; ok: boolean; hint: string }[] } {
  const n = normEs(text);
  const words = n ? n.split(" ").filter(Boolean).length : 0;
  const checks = prompt.criteria.map((c) => ({
    label: c.label,
    hint: c.hint,
    ok: c.minWords !== undefined ? words >= c.minWords : !!c.test && c.test.test(n),
  }));
  const passed = checks.filter((c) => c.ok).length;
  return { score: Math.round((passed / checks.length) * 100), words, checks };
}
