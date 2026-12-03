export type VariantPair = { ar: string; es: string; latam: string };
export type VariantCategory = { title: string; icon: string; pairs: VariantPair[] };

export const VARIANT_CATEGORIES: VariantCategory[] = [
  {
    title: "الطعام",
    icon: "🥘",
    pairs: [
      { ar: "البطاطس", es: "patata", latam: "papa" },
      { ar: "العصير", es: "zumo", latam: "jugo" },
      { ar: "الفول السوداني", es: "cacahuete", latam: "maní" },
      { ar: "الموز", es: "plátano", latam: "banana" },
      { ar: "الخوخ", es: "melocotón", latam: "durazno" },
      { ar: "الكعكة", es: "pastel", latam: "torta" },
      { ar: "الكزبرة", es: "cilantro", latam: "culantro" },
    ],
  },
  {
    title: "المواصلات",
    icon: "🚗",
    pairs: [
      { ar: "السيارة", es: "coche", latam: "auto / carro" },
      { ar: "التذكرة", es: "billete", latam: "boleto" },
      { ar: "المترو", es: "metro", latam: "subte / metro" },
      { ar: "يقود", es: "conducir", latam: "manejar" },
      { ar: "محطة الحافلة", es: "parada", latam: "parada / paradero" },
    ],
  },
  {
    title: "التقنية",
    icon: "💻",
    pairs: [
      { ar: "الحاسوب", es: "ordenador", latam: "computadora" },
      { ar: "الهاتف المحمول", es: "móvil", latam: "celular" },
      { ar: "الفأرة", es: "ratón", latam: "mouse" },
      { ar: "الحاسوب المحمول", es: "portátil", latam: "laptop" },
    ],
  },
  {
    title: "الملابس",
    icon: "👕",
    pairs: [
      { ar: "النظارة", es: "gafas", latam: "lentes" },
      { ar: "الجوارب", es: "calcetines", latam: "medias" },
      { ar: "السترة", es: "chaqueta", latam: "chamarra / campera" },
      { ar: "ملابس السباحة", es: "bañador", latam: "traje de baño" },
      { ar: "الكنزة", es: "jersey", latam: "suéter" },
    ],
  },
  {
    title: "المنزل",
    icon: "🏠",
    pairs: [
      { ar: "الشقة", es: "piso", latam: "apartamento" },
      { ar: "الثلاجة", es: "nevera", latam: "refrigerador" },
      { ar: "الغرفة", es: "habitación", latam: "cuarto" },
      { ar: "الصنبور", es: "grifo", latam: "llave" },
      { ar: "الأرضية", es: "suelo", latam: "piso" },
      { ar: "الخزانة", es: "armario", latam: "clóset" },
    ],
  },
  {
    title: "كلمات عامة",
    icon: "💬",
    pairs: [
      { ar: "المال", es: "dinero", latam: "plata (بعض الدول)" },
      { ar: "العمل", es: "trabajo", latam: "chamba (المكسيك)" },
      { ar: "الولد", es: "niño", latam: "chamaco (المكسيك)" },
      { ar: "يأخذ", es: "coger", latam: "tomar" },
    ],
  },
];

export const VARIANT_NOTES: { title: string; body: string }[] = [
  {
    title: "النطق",
    body: "في إسبانيا تُنطق z و ce/ci بصوت «ث» (como «think»). في أمريكا اللاتينية تُنطق «س» (seseo): gracias تُنطق «غراثياس» في إسبانيا و«غراسياس» في أمريكا.",
  },
  {
    title: "الضمائر",
    body: "في إسبانيا تُستخدم vosotros للجمع غير الرسمي، وفي أمريكا اللاتينية تُستخدم ustedes فقط. في الأرجنتين وأوروغواي يستخدمون vos بدل tú: hablás، comés، vivís، sos.",
  },
  {
    title: "تنبيه مهم",
    body: "كلمة coger في إسبانيا تعني «يأخذ» وهي عادية تماماً، لكنها في أمريكا اللاتينية كلمة بذيئة. استخدم tomar بدلاً منها.",
  },
  {
    title: "أيهما أختار؟",
    body: "كلاهما صحيح. اختر اللهجة التي تناسب هدفك: إسبانيا إذا كنت ستسافر إليها أو تدرس فيها، وأمريكا اللاتينية إذا كان هدفك أمريكا الجنوبية أو المكسيك. المهم أن تلتزم باختيار واحد.",
  },
];
