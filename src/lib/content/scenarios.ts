export type Reply = { es: string; ar: string; ok: boolean; fb?: string; next?: string };
export type ScenarioNode = { bot: string; botAr: string; replies: Reply[] };
export type Scenario = {
  id: string;
  title: string;
  titleAr: string;
  icon: string;
  level: string;
  setting: string;
  start: string;
  nodes: Record<string, ScenarioNode>;
  end: { es: string; ar: string };
};

export const SCENARIOS: Scenario[] = [
  {
    id: "cafe",
    title: "En el café",
    titleAr: "في المقهى",
    icon: "☕",
    level: "A1",
    setting: "أنت في مقهى بمدريد. الجرسون يسألك ماذا تريد.",
    start: "n1",
    nodes: {
      n1: {
        bot: "¡Buenos días! ¿Qué desea tomar?",
        botAr: "صباح الخير! ماذا تود أن تشرب؟",
        replies: [
          { es: "Un café con leche, por favor.", ar: "قهوة بالحليب، من فضلك.", ok: true, next: "n2" },
          {
            es: "Me llamo Ahmed.",
            ar: "اسمي أحمد.",
            ok: false,
            fb: "هذه تعريف بنفسك، لكن الجرسون يسأل عن الطلب. جرّب: Un café con leche, por favor.",
          },
          {
            es: "La cuenta, por favor.",
            ar: "الحساب، من فضلك.",
            ok: false,
            fb: "الحساب يُطلب في النهاية. الآن اطلب مشروباً أولاً.",
          },
        ],
      },
      n2: {
        bot: "¿Algo más para desayunar?",
        botAr: "أي شيء آخر للفطور؟",
        replies: [
          { es: "Sí, una tostada con tomate.", ar: "نعم، خبز محمص بالطماطم.", ok: true, next: "n3" },
          { es: "No, nada más. Gracias.", ar: "لا، لا شيء آخر. شكراً.", ok: true, next: "n3" },
          {
            es: "Tengo hambre.",
            ar: "أنا جائع.",
            ok: false,
            fb: "الجملة صحيحة، لكن الجرسون ينتظر طلباً محدداً. قل مثلاً: Sí, una tostada.",
          },
        ],
      },
      n3: {
        bot: "Son cuatro euros. ¿Cómo va a pagar?",
        botAr: "الحساب أربعة يورو. كيف ستدفع؟",
        replies: [
          { es: "Con tarjeta.", ar: "بالبطاقة.", ok: true, next: "n4" },
          { es: "En efectivo.", ar: "نقداً.", ok: true, next: "n4" },
          {
            es: "Son las cuatro.",
            ar: "الساعة الرابعة.",
            ok: false,
            fb: "Son las cuatro تعني «الساعة الرابعة». للسعر نقول: Son cuatro euros.",
          },
        ],
      },
      n4: {
        bot: "¡Perfecto! Aquí tiene su café. ¡Buen provecho!",
        botAr: "ممتاز! تفضّل قهوتك. بالهناء والشفاء!",
        replies: [
          { es: "¡Gracias! ¡Hasta luego!", ar: "شكراً! أراك لاحقاً!", ok: true },
          { es: "¡Buen provecho!", ar: "بالهناء والشفاء!", ok: true },
          {
            es: "De nada.",
            ar: "على الرحب والسعة.",
            ok: false,
            fb: "«De nada» تُقال رداً على الشكر، لا بعد تمنّي «بالهناء». الأفضل: ¡Gracias!",
          },
        ],
      },
    },
    end: { es: "¡Hasta luego! ¡Que tenga un buen día!", ar: "أراك لاحقاً! أتمنى لك يوماً سعيداً!" },
  },
  {
    id: "aeropuerto",
    title: "En el aeropuerto",
    titleAr: "في المطار",
    icon: "✈️",
    level: "A2",
    setting: "في مطار مدريد. موظف الطيران يحتاج جواز سفرك ويشرح لك الإجراءات.",
    start: "n1",
    nodes: {
      n1: {
        bot: "¡Buenas tardes! ¿Me muestra su pasaporte y su billete, por favor?",
        botAr: "مساء الخير! هل تريني جواز سفرك وتذكرتك، من فضلك؟",
        replies: [
          { es: "Aquí tiene.", ar: "تفضّل.", ok: true, next: "n2" },
          { es: "Sí, claro. Aquí están.", ar: "نعم، بالتأكيد. ها هما.", ok: true, next: "n2" },
          {
            es: "Tengo una maleta.",
            ar: "عندي حقيبة.",
            ok: false,
            fb: "الجملة صحيحة، لكنها لا تجيب عن الطلب. قل: Aquí tiene (تفضّل).",
          },
        ],
      },
      n2: {
        bot: "¿Tiene alguna maleta para facturar?",
        botAr: "هل لديك حقيبة لتسجيلها؟",
        replies: [
          { es: "Sí, tengo una maleta.", ar: "نعم، عندي حقيبة.", ok: true, next: "n3" },
          { es: "No, solo llevo esta mochila.", ar: "لا، أحمل هذه الحقيبة الصغيرة فقط.", ok: true, next: "n3" },
          {
            es: "El avión es grande.",
            ar: "الطائرة كبيرة.",
            ok: false,
            fb: "هذا وصف للطائرة. السؤال عن الحقيبة: Sí, tengo una maleta.",
          },
        ],
      },
      n3: {
        bot: "¿Prefiere asiento en ventana o en pasillo?",
        botAr: "هل تفضّل مقعداً عند النافذة أم عند الممر؟",
        replies: [
          { es: "En ventana, por favor.", ar: "عند النافذة، من فضلك.", ok: true, next: "n4" },
          { es: "En pasillo, por favor.", ar: "عند الممر، من فضلك.", ok: true, next: "n4" },
          {
            es: "La puerta está lejos.",
            ar: "البوابة بعيدة.",
            ok: false,
            fb: "هذا عن مكان البوابة. المطلوب اختيار المقعد: En ventana / En pasillo.",
          },
        ],
      },
      n4: {
        bot: "Su puerta de embarque es la doce. El embarque empieza a las seis.",
        botAr: "بوابة صعودك هي الثانية عشرة. الصعود يبدأ الساعة السادسة.",
        replies: [
          { es: "Gracias. ¿Dónde está la puerta doce?", ar: "شكراً. أين البوابة الثانية عشرة؟", ok: true },
          { es: "Entendido, gracias.", ar: "مفهوم، شكراً.", ok: true },
          {
            es: "El vuelo está retrasado.",
            ar: "الرحلة متأخرة.",
            ok: false,
            fb: "الجملة صحيحة لكنها لا تناسب السياق. ردّ مثلاً: Entendido, gracias.",
          },
        ],
      },
    },
    end: { es: "¡Buen vuelo! ¡Bienvenido a España!", ar: "رحلة سعيدة! مرحباً بك في إسبانيا!" },
  },
  {
    id: "amigos",
    title: "Conociendo a alguien",
    titleAr: "التعرف على صديق",
    icon: "🤝",
    level: "A1",
    setting: "في حفلة. آنا تعرّف نفسها وتريد التعرف عليك.",
    start: "n1",
    nodes: {
      n1: {
        bot: "¡Hola! Soy Ana. ¿Cómo te llamas?",
        botAr: "مرحباً! أنا آنا. ما اسمك؟",
        replies: [
          { es: "Me llamo Karim. Mucho gusto.", ar: "اسمي كريم. تشرفت بك.", ok: true, next: "n2" },
          {
            es: "Estoy bien, gracias.",
            ar: "أنا بخير، شكراً.",
            ok: false,
            fb: "هذه إجابة عن «كيف حالك؟». للسؤال عن الاسم قل: Me llamo...",
          },
          {
            es: "Soy de Egipto.",
            ar: "أنا من مصر.",
            ok: true,
            fb: "صحيح، لكن كان الأفضل أن تذكر اسمك أولاً.",
            next: "n2",
          },
        ],
      },
      n2: {
        bot: "¿De dónde eres?",
        botAr: "من أين أنت؟",
        replies: [
          { es: "Soy de Egipto.", ar: "أنا من مصر.", ok: true, next: "n3" },
          { es: "Vivo en El Cairo.", ar: "أسكن في القاهرة.", ok: true, next: "n3" },
          {
            es: "Tengo veinte años.",
            ar: "عمري عشرون عاماً.",
            ok: false,
            fb: "هذه إجابة عن العمر. للسؤال عن الأصل: Soy de Egipto.",
          },
        ],
      },
      n3: {
        bot: "¿Qué idiomas hablas?",
        botAr: "ما اللغات التي تتحدثها؟",
        replies: [
          { es: "Hablo árabe y un poco de español.", ar: "أتحدث العربية وقليلاً من الإسبانية.", ok: true, next: "n4" },
          { es: "Hablo árabe y aprendo español.", ar: "أتحدث العربية وأتعلم الإسبانية.", ok: true, next: "n4" },
          {
            es: "Me gusta el café.",
            ar: "أحب القهوة.",
            ok: false,
            fb: "الجملة صحيحة لكنها عن القهوة. السؤال عن اللغات: Hablo árabe y...",
          },
        ],
      },
      n4: {
        bot: "¿Qué te gusta hacer en tu tiempo libre?",
        botAr: "ماذا تحب أن تفعل في وقت فراغك؟",
        replies: [
          { es: "Me gusta jugar al fútbol.", ar: "أحب لعب كرة القدم.", ok: true, next: "n5" },
          { es: "Me encanta viajar.", ar: "أعشق السفر.", ok: true, next: "n5" },
          {
            es: "Son las cinco.",
            ar: "الساعة الخامسة.",
            ok: false,
            fb: "هذه إجابة عن الوقت. اذكر هواية: Me gusta jugar al fútbol.",
          },
        ],
      },
      n5: {
        bot: "¡Qué bien! ¿Quieres tomar un café conmigo?",
        botAr: "يا سلام! هل تريد أن نشرب قهوة معاً؟",
        replies: [
          { es: "¡Claro! Vamos.", ar: "طبعاً! هيا بنا.", ok: true },
          { es: "Sí, me encantaría.", ar: "نعم، يسعدني ذلك.", ok: true },
          {
            es: "No hablo español.",
            ar: "لا أتحدث الإسبانية.",
            ok: false,
            fb: "أنت تتحدث الإسبانية الآن! للقبول قل: ¡Claro! Vamos.",
          },
        ],
      },
    },
    end: { es: "¡Genial! Vamos a un café aquí cerca.", ar: "رائع! هيا بنا إلى مقهى قريب من هنا." },
  },
  {
    id: "tienda",
    title: "En la tienda de ropa",
    titleAr: "في محل الملابس",
    icon: "👕",
    level: "A2",
    setting: "تريد شراء قميص. البائع يساعدك في المقاس واللون.",
    start: "n1",
    nodes: {
      n1: {
        bot: "¡Hola! ¿Puedo ayudarle?",
        botAr: "مرحباً! هل يمكنني مساعدتك؟",
        replies: [
          { es: "Sí, busco una camisa.", ar: "نعم، أبحث عن قميص.", ok: true, next: "n2" },
          { es: "Sí, quiero probarme este pantalón.", ar: "نعم، أريد تجربة هذا البنطلون.", ok: true, next: "n2" },
          {
            es: "La cuenta, por favor.",
            ar: "الحساب، من فضلك.",
            ok: false,
            fb: "«La cuenta» في المطاعم والمقاهي. في محل الملابس قل ما تبحث عنه.",
          },
        ],
      },
      n2: {
        bot: "¿Qué talla usa?",
        botAr: "ما المقاس الذي ترتديه؟",
        replies: [
          { es: "Uso la talla mediana.", ar: "أرتدي المقاس المتوسط.", ok: true, next: "n3" },
          { es: "La talla grande, por favor.", ar: "المقاس الكبير، من فضلك.", ok: true, next: "n3" },
          {
            es: "Es azul.",
            ar: "إنه أزرق.",
            ok: false,
            fb: "هذا عن اللون. السؤال عن المقاس (la talla): Uso la talla mediana.",
          },
        ],
      },
      n3: {
        bot: "¿Qué color prefiere?",
        botAr: "أي لون تفضّل؟",
        replies: [
          { es: "Prefiero el azul.", ar: "أفضّل الأزرق.", ok: true, next: "n4" },
          { es: "Me gusta el blanco.", ar: "يعجبني الأبيض.", ok: true, next: "n4" },
          {
            es: "Son veinte euros.",
            ar: "السعر عشرون يورو.",
            ok: false,
            fb: "هذه إجابة عن السعر. السؤال عن اللون: Prefiero el azul.",
          },
        ],
      },
      n4: {
        bot: "Esta camisa cuesta treinta euros. ¿Se la lleva?",
        botAr: "هذا القميص يكلف ثلاثين يورو. هل ستأخذه؟",
        replies: [
          { es: "Sí, me la llevo.", ar: "نعم، سآخذه.", ok: true },
          {
            es: "Es un poco cara. ¿Tiene algo más barato?",
            ar: "غالية قليلاً. هل لديك شيء أرخص؟",
            ok: true,
          },
          {
            es: "Mucho gusto.",
            ar: "تشرفت بك.",
            ok: false,
            fb: "«Mucho gusto» عند التعارف. للشراء قل: Sí, me la llevo.",
          },
        ],
      },
    },
    end: { es: "¡Perfecto! Aquí tiene su camisa. ¡Gracias!", ar: "ممتاز! تفضّل قميصك. شكراً!" },
  },
];

export const SCENARIO_BY_ID: Record<string, Scenario> = Object.fromEntries(
  SCENARIOS.map((s) => [s.id, s]),
);
