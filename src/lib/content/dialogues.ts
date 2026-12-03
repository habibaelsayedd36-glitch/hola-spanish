export type Dialogue = {
  a: string;
  arA: string;
  b: string;
  arB: string;
  wrong: [string, string];
};

export const DIALOGUES: Record<string, Dialogue> = {
  "u1-l1": { a: "¡Hola! ¿Cómo estás?", arA: "مرحباً! كيف حالك؟", b: "Muy bien, gracias. ¿Y tú?", arB: "بخير جداً، شكراً. وأنت؟", wrong: ["Me llamo Ana.", "Hasta luego."] },
  "u1-l2": { a: "¿De dónde eres?", arA: "من أين أنت؟", b: "Soy de Egipto.", arB: "أنا من مصر.", wrong: ["Estoy bien.", "Tengo un libro."] },
  "u1-l3": { a: "¿Qué es esto?", arA: "ما هذا؟", b: "Es un libro.", arB: "إنه كتاب.", wrong: ["Es una libro.", "Soy libro."] },
  "u1-l4": { a: "¿Dónde está el baño?", arA: "أين الحمّام؟", b: "Está a la derecha.", arB: "إنه على اليمين.", wrong: ["Son las tres.", "Tengo dos hermanos."] },
  "u2-l1": { a: "¿Tienes hermanos?", arA: "هل عندك إخوة؟", b: "Sí, tengo dos hermanos.", arB: "نعم، عندي أخوان.", wrong: ["Sí, tengo hambre.", "Mi padre es médico."] },
  "u2-l2": { a: "¿Qué desea tomar?", arA: "ماذا تود أن تشرب؟", b: "Un café con leche, por favor.", arB: "قهوة بالحليب، من فضلك.", wrong: ["La cuenta, por favor.", "Me gusta el pollo."] },
  "u2-l3": { a: "¿Qué quieres cenar?", arA: "ماذا تريد أن تتعشى؟", b: "Quiero comer pescado.", arB: "أريد أن آكل سمكاً.", wrong: ["Puedo cocinar.", "El desayuno está listo."] },
  "u2-l4": { a: "¿Cuánto cuesta el kilo de manzanas?", arA: "كم سعر كيلو التفاح؟", b: "Cuesta dos euros.", arB: "يكلف يوروَين.", wrong: ["Es muy barato.", "Tengo cincuenta libras."] },
  "u3-l1": { a: "¿Hay una farmacia cerca?", arA: "هل توجد صيدلية قريبة؟", b: "Sí, hay una en la plaza.", arB: "نعم، توجد واحدة في الميدان.", wrong: ["La estación está lejos.", "La ciudad es bonita."] },
  "u3-l2": { a: "¿Cómo voy al hotel?", arA: "كيف أصل إلى الفندق؟", b: "Sigue todo recto y gira a la derecha.", arB: "كمّل مباشرة ولفّ يميناً.", wrong: ["Voy a la estación.", "Está entre el banco."] },
  "u3-l3": { a: "¿Cuánto cuesta esta camisa?", arA: "كم سعر هذا القميص؟", b: "Cuesta treinta euros.", arB: "يكلف ثلاثين يورو.", wrong: ["Es demasiado grande.", "Me llevo esta camisa."] },
  "u3-l4": { a: "¿Qué hora es?", arA: "كم الساعة؟", b: "Son las tres y media.", arB: "الساعة الثالثة والنصف.", wrong: ["Hoy hace mucho calor.", "Ahora no puedo."] },
  "u4-l1": { a: "¿Tiene alguna maleta para facturar?", arA: "هل لديك حقيبة لتسجيلها؟", b: "Sí, tengo una maleta.", arB: "نعم، عندي حقيبة.", wrong: ["El avión despega ahora.", "Mi vuelo sale a las ocho."] },
  "u4-l2": { a: "¿A qué hora es el desayuno?", arA: "متى موعد الفطور؟", b: "Es a las ocho.", arB: "الساعة الثامنة.", wrong: ["Necesito otra llave.", "El hotel es tranquilo."] },
  "u4-l3": { a: "¿Qué vas a hacer mañana?", arA: "ماذا ستفعل غداً؟", b: "Voy a visitar Madrid.", arB: "سوف أزور مدريد.", wrong: ["No voy a trabajar hoy.", "El próximo verano voy a la playa."] },
  "u4-l4": { a: "¿Qué te pasa?", arA: "ما بك؟", b: "Me duele la cabeza.", arB: "رأسي يؤلمني.", wrong: ["Llama a un médico.", "Tengo una maleta."] },
  "u5-l1": { a: "¿A qué hora te levantas?", arA: "في أي ساعة تنهض؟", b: "Me levanto a las siete.", arB: "أنهض الساعة السابعة.", wrong: ["Me acuesto a las once.", "Me ducho por la mañana."] },
  "u5-l2": { a: "¿Dónde trabajas?", arA: "أين تعمل؟", b: "Trabajo en una empresa.", arB: "أعمل في شركة.", wrong: ["La clase empieza a las nueve.", "Tengo un examen mañana."] },
  "u5-l3": { a: "¿Qué te gusta hacer?", arA: "ماذا تحب أن تفعل؟", b: "Me gusta jugar al fútbol.", arB: "أحب لعب كرة القدم.", wrong: ["Vamos al cine.", "Sé tocar la guitarra."] },
  "u5-l4": { a: "¿Qué haces el sábado?", arA: "ماذا تفعل يوم السبت؟", b: "Voy a cenar con mis amigos.", arB: "سوف أتعشى مع أصدقائي.", wrong: ["Es mi cumpleaños.", "Gracias por el regalo."] },
  "u6-l1": { a: "¿Qué has hecho hoy?", arA: "ماذا فعلت اليوم؟", b: "He trabajado mucho.", arB: "عملت كثيراً.", wrong: ["No he desayunado.", "Hemos estado en Madrid."] },
  "u6-l2": { a: "¿Qué hiciste ayer?", arA: "ماذا فعلت أمس؟", b: "Comí con mi familia.", arB: "أكلت مع عائلتي.", wrong: ["Hablé con mi jefe.", "Nací en El Cairo."] },
  "u6-l3": { a: "¿Dónde vivías antes?", arA: "أين كنت تسكن قبل؟", b: "Vivía en Londres.", arB: "كنت أسكن في لندن.", wrong: ["Iba al colegio en autobús.", "Siempre tomaba café."] },
  "u6-l4": { a: "¿Qué tal el viaje?", arA: "كيف كانت الرحلة؟", b: "Fue un viaje increíble.", arB: "كانت رحلة رائعة.", wrong: ["Perdí mi maleta.", "Estuvimos una semana."] },
  "u7-l1": { a: "¿Qué harás mañana?", arA: "ماذا ستفعل غداً؟", b: "Iré al médico.", arB: "سأذهب إلى الطبيب.", wrong: ["Tendré una reunión.", "Te diré la verdad."] },
  "u7-l2": { a: "¿Qué harías tú?", arA: "ماذا كنت ستفعل؟", b: "Yo iría contigo.", arB: "سأذهب معك.", wrong: ["Deberías descansar.", "Me gustaría viajar más."] },
  "u7-l3": { a: "¿Por qué estudias español?", arA: "لماذا تدرس الإسبانية؟", b: "Para viajar a España.", arB: "من أجل السفر إلى إسبانيا.", wrong: ["Por la mañana.", "Porque estaba cansado."] },
  "u7-l4": { a: "¿Vas a venir a la fiesta?", arA: "هل ستأتي إلى الحفلة؟", b: "Espero que sí. Ojalá pueda.", arB: "آمل ذلك. يا ليت أستطيع.", wrong: ["Quiero que hables español.", "Es importante que descanses."] },
  "u8-l1": { a: "¿Puedes enviarme el informe?", arA: "هل يمكنك إرسال التقرير لي؟", b: "Sí, te lo envío ahora.", arB: "نعم، سأرسله لك الآن.", wrong: ["La reunión es a las diez.", "Disculpe, llego tarde."] },
  "u8-l2": { a: "¿En qué puedo ayudarle?", arA: "كيف يمكنني مساعدتك؟", b: "Me gustaría pedir una cita.", arB: "أودّ حجز موعد.", wrong: ["Perdone, ¿me trae la cuenta?", "¿Puedes hablar más despacio?"] },
  "u8-l3": { a: "¿Dónde está el libro?", arA: "أين الكتاب؟", b: "Lo tengo yo.", arB: "عندي أنا.", wrong: ["Le escribí un correo.", "No los tengo."] },
  "u8-l4": { a: "¿Quién es ese chico?", arA: "مَن ذلك الولد؟", b: "Es el chico que vive arriba.", arB: "إنه الولد الذي يسكن فوق.", wrong: ["La tienda donde compro pan.", "No entiendo lo que dices."] },
  "u9-l1": { a: "¿Qué pasó cuando llegaste?", arA: "ماذا حدث عندما وصلت؟", b: "Ya había comido.", arB: "كنت قد أكلت بالفعل.", wrong: ["Todavía no había terminado.", "Habíamos reservado la mesa."] },
  "u9-l2": { a: "¿Cuándo terminarás el proyecto?", arA: "متى ستنهي المشروع؟", b: "Para mañana lo habré terminado.", arB: "بحلول الغد سأكون قد أنهيته.", wrong: ["No lo habré olvidado.", "En un mes habré ahorrado."] },
  "u9-l3": { a: "Si hubieras tenido tiempo, ¿qué habrías hecho?", arA: "لو كان عندك وقت، ماذا كنت ستفعل؟", b: "Habría viajado.", arB: "كنت سأسافر.", wrong: ["Si tengo tiempo, viajaré.", "Yo te habría ayudado."] },
  "u9-l4": { a: "¿Crees que lloverá?", arA: "هل تظن أنها ستمطر؟", b: "No creo que llueva.", arB: "لا أظن أنها ستمطر.", wrong: ["Me alegra que hayas venido.", "Te aconsejo que descanses."] },
  "u10-l1": { a: "¿Qué se vende aquí?", arA: "ماذا يُباع هنا؟", b: "Se venden pisos.", arB: "تُباع شقق.", wrong: ["La carta fue escrita por Ana.", "Se dice que va a llover."] },
  "u10-l2": { a: "¿Qué te dijo Ana?", arA: "ماذا قالت لك آنا؟", b: "Me dijo que vendría mañana.", arB: "قالت لي إنها ستأتي غداً.", wrong: ["Preguntó si queríamos café.", "Me explicó cómo funcionaba."] },
  "u10-l3": { a: "¿Qué te pasa?", arA: "ما بك؟", b: "Estoy harto de esperar.", arB: "سئمت من الانتظار.", wrong: ["Me da igual lo que digan.", "Has dado en el clavo."] },
  "u10-l4": { a: "Mi amiga está embarazada.", arA: "صديقتي حامل.", b: "¡Qué alegría! ¿De cuántos meses?", arB: "يا لها من فرحة! في أي شهر؟", wrong: ["El examen fue un éxito.", "Me di cuenta tarde."] },
};
