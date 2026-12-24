/* Upcoming classes on samuelochoa.com.
   Edit this one file to add, change or remove a class.

   Each class needs:
     start, end  Date and time in New York, with the -05:00 (winter) or -04:00 (summer) offset.
     url         The event or registration page.
     venue       Building name.
     address     Street, city, state and ZIP.
     en, es      Title and one-line description for each language.

   Classes past their end time stay in this file but drop off the home page by themselves. */
window.SAM_CLASSES = [
  {
    start: "2026-12-20T14:00:00-05:00",
    end: "2026-12-20T15:30:00-05:00",
    url: "https://luma.com/6qpxe5le",
    venue: "John J. Byrne Community Center",
    address: "925 Jerusalem Ave, Uniondale, NY 11553",
    en: {
      title: "Save 5 Hours a Week With Free AI Tools",
      blurb: "Turn messy notes into a clear message, set up a free AI tool safely, and catch AI mistakes before you send."
    },
    es: {
      title: "Ahorra 5 horas a la semana con IA gratis",
      blurb: "Convierte notas sueltas en un mensaje claro, configura una herramienta gratis de IA con seguridad y detecta errores de la IA antes de enviar."
    }
  },
  {
    start: "2027-01-10T14:00:00-05:00",
    end: "2027-01-10T15:30:00-05:00",
    url: "https://byrncenter.org/event/free-ai-workshop-jan-10-email-files-calendar/",
    venue: "John J. Byrne Community Center",
    address: "925 Jerusalem Ave, Uniondale, NY 11553",
    en: {
      title: "Using AI With Your Email, Files, and Calendar",
      blurb: "Check spreadsheets, summarize messages, and draft replies around your schedule while keeping control of your privacy."
    },
    es: {
      title: "Cómo Usar la IA con tu Correo, Archivos y Calendario",
      blurb: "Aprende a revisar hojas de pedidos, resumir mensajes y redactar respuestas con herramientas gratuitas, manteniendo el control de tu privacidad."
    }
  },
  {
    start: "2027-01-17T14:00:00-05:00",
    end: "2027-01-17T15:30:00-05:00",
    url: "https://byrncenter.org/event/free-ai-workshop-jan-17-automating-routine-tasks/",
    venue: "John J. Byrne Community Center",
    address: "925 Jerusalem Ave, Uniondale, NY 11553",
    en: {
      title: "Automating One Routine Task Without Writing Code",
      blurb: "Turn a busy list of callbacks, order checks, and reminders into a simple, reliable checklist for you or your staff."
    },
    es: {
      title: "Cómo Automatizar una Tarea Diaria sin Programar",
      blurb: "Convierte una lista de llamadas pendientes y recordatorios en un checklist claro y confiable para ti o tu equipo."
    }
  },
  {
    start: "2027-01-24T14:00:00-05:00",
    end: "2027-01-24T15:30:00-05:00",
    url: "https://byrncenter.org/event/free-ai-workshop-jan-24-customer-replies-estimates-reviews/",
    venue: "John J. Byrne Community Center",
    address: "925 Jerusalem Ave, Uniondale, NY 11553",
    en: {
      title: "AI for Customer Replies, Estimates, and Reviews",
      blurb: "Turn rough job notes or voice memos into clear work descriptions, follow-ups, and review replies without letting AI invent a price or deadline."
    },
    es: {
      title: "IA para Presupuestos, Seguimiento y Reseñas de Clientes",
      blurb: "Convierte notas rápidas o notas de voz en descripciones de trabajo, seguimientos y respuestas a reseñas, sin que la IA invente precios ni fechas."
    }
  },
  {
    start: "2027-01-31T14:00:00-05:00",
    end: "2027-01-31T15:30:00-05:00",
    url: "https://byrncenter.org/event/free-ai-workshop-jan-31-one-page-ai-safety-guide/",
    venue: "John J. Byrne Community Center",
    address: "925 Jerusalem Ave, Uniondale, NY 11553",
    en: {
      title: "Building Your One-Page AI Safety and Work Guide",
      blurb: "Write clear house rules on a single page so your family, church office, or small team knows which tools are okay and what never gets pasted in."
    },
    es: {
      title: "Crea tu Guía de Seguridad y Uso de IA en Una Página",
      blurb: "Pon reglas claras en una sola hoja para que tu familia, oficina o pequeño negocio sepa qué herramientas usar, qué datos nunca pegar y quién revisa antes de enviar."
    }
  },
  {
    start: "2027-02-07T14:00:00-05:00",
    end: "2027-02-07T15:30:00-05:00",
    url: "https://byrncenter.org/event/free-ai-workshop-feb-7-spotting-ai-voice-scams/",
    venue: "John J. Byrne Community Center",
    address: "925 Jerusalem Ave, Uniondale, NY 11553",
    en: {
      title: "Spotting AI Voice Scams, Fake Texts, and Phone Safety",
      blurb: "Protect yourself and older relatives from cloned-voice emergency calls and fake bank or delivery texts."
    },
    es: {
      title: "Cómo Detectar Estafas con Voces de IA y Mensajes Falsos",
      blurb: "Protégete y protege a tu familia de llamadas falsas de emergencia con voces clonadas y mensajes fraudulentos de bancos o entregas."
    }
  }
];

// The Center approved two separate 90-minute sessions on each winter date.
window.SAM_CLASSES = window.SAM_CLASSES.flatMap(function (event) {
  if (!['2027-01-10','2027-01-17','2027-01-24','2027-01-31','2027-02-07'].includes(event.start.slice(0,10)) ||
      !event.url.startsWith('https://byrncenter.org/event/')) return [event];
  const day=event.start.slice(0,10);
  const common={...event,url:'https://community.byrncenter.org/event-registration'};
  return [{...common,session:'en'},{...common,session:'es',registrationPending:true,start:day+'T16:00:00-05:00',end:day+'T17:30:00-05:00'}];
});
