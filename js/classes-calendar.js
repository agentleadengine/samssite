/* Renders upcoming classes from js/classes-data.js into #classes-list.
   Past classes hide themselves once their end time has passed.
   Also adds schema.org Event data so search engines can read the dates. */
(function () {
  'use strict';

  var section = document.getElementById('classes');
  var list = document.getElementById('classes-list');
  if (!section || !list) return;

  var events = Array.isArray(window.SAM_CLASSES) ? window.SAM_CLASSES : [];
  var lang = (document.documentElement.lang || 'en').toLowerCase().indexOf('es') === 0 ? 'es' : 'en';

  var text = lang === 'es' ? {
    months: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    weekdays: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    rangeJoin: ' a ',
    am: 'a. m.',
    pm: 'p. m.',
    free: 'Gratis',
    bilingual: 'En español e inglés',
    details: 'Detalles e inscripción',
    detailsAria: 'Detalles e inscripción: ',
    ics: 'Agregar al calendario (.ics)',
    icsAria: 'Agregar al calendario: ',
    none: 'Pronto habrá nuevas fechas. Mira el calendario del centro'
  } : {
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    rangeJoin: ' to ',
    am: 'AM',
    pm: 'PM',
    free: 'Free',
    bilingual: 'In English and Spanish',
    details: 'Details and RSVP',
    detailsAria: 'Details and RSVP: ',
    ics: 'Add to calendar (.ics)',
    icsAria: 'Add to calendar: ',
    none: 'New dates are coming. See the center’s calendar'
  };

  function sessionName(ev) {
    if (!ev.session) return text.bilingual;
    if (ev.session === 'es') return lang === 'es' ? 'Español' : 'Spanish';
    return lang === 'es' ? 'Inglés' : 'English';
  }

  function parts(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '');
    if (!m) return null;
    return { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5] };
  }

  function timeLabel(iso) {
    var p = parts(iso);
    if (!p) return '';
    var hour = p.h % 12;
    if (hour === 0) hour = 12;
    var minutes = ':' + (p.mi < 10 ? '0' + p.mi : p.mi);
    var suffix = p.h < 12 ? text.am : text.pm;
    return hour + minutes + ' ' + suffix;
  }

  function el(tag, className, label) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (label != null) node.textContent = label;
    return node;
  }

  function icsEscape(value) {
    return String(value)
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function icsDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/[-:]/g, '');
  }

  function fold(line) {
    var encoder = new TextEncoder();
    var out = [];
    var current = '';
    var currentBytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      var code = line.codePointAt(i);
      if (code > 0xFFFF) { ch = line.substr(i, 2); i++; }
      var size = encoder.encode(ch).length;
      var limit = out.length ? 74 : 75;
      if (currentBytes + size > limit) {
        out.push(current);
        current = ' ' + ch;
        currentBytes = 1 + size;
      } else {
        current += ch;
        currentBytes += size;
      }
    }
    out.push(current);
    return out.join('\r\n');
  }

  function buildIcs(ev, copy) {
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//samuelochoa.com//Upcoming classes//' + (lang === 'es' ? 'ES' : 'EN'),
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:' + icsDate(ev.start) + '@samuelochoa.com',
      'DTSTAMP:' + icsDate(new Date().toISOString()),
      'DTSTART:' + icsDate(ev.start),
      'DTEND:' + icsDate(ev.end || ev.start),
      'SUMMARY:' + icsEscape(copy.title + ' (' + sessionName(ev) + ')'),
      'LOCATION:' + icsEscape(ev.venue + ', ' + ev.address),
      'DESCRIPTION:' + icsEscape(copy.blurb + ' ' + text.free + ', ' + sessionName(ev) + '. ' + (ev.registrationPending ? 'https://samuelochoa.com/es/newsletter' : ev.url)),
      'URL:' + (ev.registrationPending ? 'https://samuelochoa.com/es/newsletter' : ev.url),
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  var now = Date.now();
  var upcoming = events.filter(function (ev) {
    if (!ev || !ev.url || !parts(ev.start)) return false;
    var end = Date.parse(ev.end || ev.start);
    return !isNaN(end) && end > now;
  }).sort(function (a, b) {
    return Date.parse(a.start) - Date.parse(b.start);
  });

  if (!upcoming.length) {
    // The menu links here, so keep the section and point to the center's calendar.
    var lead = section.querySelector('.lead');
    var note = el('p', 'lead');
    var calendar = el('a', 'class-link', text.none);
    calendar.href = 'https://byrncenter.org/events/';
    note.appendChild(calendar);
    if (lead) lead.replaceWith(note); else section.appendChild(note);
    list.remove();
    return;
  }

  upcoming.forEach(function (ev) {
    var copy = (ev[lang] && ev[lang].title) ? ev[lang] : ev.en;
    if (!copy) return;
    var p = parts(ev.start);
    var weekday = text.weekdays[new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay()];
    var range = timeLabel(ev.start) + text.rangeJoin + timeLabel(ev.end || ev.start);

    var item = el('li', 'class-item');

    var date = el('time', 'class-date');
    date.setAttribute('datetime', ev.start);
    date.appendChild(el('span', 'class-month', text.months[p.mo - 1]));
    date.appendChild(el('span', 'class-day', String(p.d)));
    date.appendChild(el('span', 'class-weekday', weekday));

    var body = el('div', 'class-body');
    body.appendChild(el('h3', 'class-title', copy.title));
    body.appendChild(el('p', 'class-meta', [sessionName(ev), range, text.free, ev.venue + ', ' + ev.address].join(' · ')));
    body.appendChild(el('p', 'class-blurb', copy.blurb));

    var actions = el('p', 'class-actions');

    var details = el('a', 'class-link');
    details.href = ev.registrationPending
      ? 'mailto:sam@samuelochoa.com?subject=' + encodeURIComponent('Taller en español · ' + ev.start.slice(0,10))
      : ev.url;
    var detailsLabel = ev.registrationPending
      ? (lang === 'es' ? 'Pregúntame por la inscripción en español' : 'Ask about Spanish registration')
      : text.details;
    details.target = '_blank';
    details.rel = 'noopener';
    details.setAttribute('aria-label', detailsLabel + ': ' + copy.title);
    details.appendChild(document.createTextNode(detailsLabel + ' '));
    var arrow = el('span', null, '→');
    arrow.setAttribute('aria-hidden', 'true');
    details.appendChild(arrow);

    var ics = el('a', 'class-ics', text.ics);
    ics.setAttribute('aria-label', text.icsAria + copy.title);
    ics.setAttribute('download', ev.start.slice(0, 10) + '-' + (ev.session || 'class') + '.ics');
    try {
      var blob = new Blob([buildIcs(ev, copy)], { type: 'text/calendar;charset=utf-8' });
      ics.href = URL.createObjectURL(blob);
    } catch (err) {
      ics.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(buildIcs(ev, copy));
    }

    actions.appendChild(details);
    actions.appendChild(ics);
    body.appendChild(actions);

    item.appendChild(date);
    item.appendChild(body);
    list.appendChild(item);
  });

  var schema = document.createElement('script');
  schema.type = 'application/ld+json';
  schema.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': upcoming.map(function (ev) {
      var copy = (ev[lang] && ev[lang].title) ? ev[lang] : ev.en;
      var address = /^(.*), ([^,]+), ([A-Z]{2}) (\d{5})$/.exec(ev.address) || [];
      return {
        '@type': 'EducationEvent',
        name: copy.title + ' (' + sessionName(ev) + ')',
        description: copy.blurb,
        startDate: ev.start,
        endDate: ev.end,
        url: ev.registrationPending ? 'https://samuelochoa.com/es/newsletter' : ev.url,
        image: 'https://samuelochoa.com/sam-real.jpg',
        inLanguage: ev.session || ['en', 'es'],
        isAccessibleForFree: true,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: ev.venue,
          address: {
            '@type': 'PostalAddress',
            streetAddress: address[1] || ev.address,
            addressLocality: address[2],
            addressRegion: address[3],
            postalCode: address[4],
            addressCountry: 'US'
          }
        },
        offers: {
          '@type': 'Offer',
          price: 0,
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          url: ev.url
        },
        performer: { '@type': 'Person', name: 'Samuel Ochoa', url: 'https://samuelochoa.com/' },
        organizer: { '@type': 'Organization', name: ev.venue, url: 'https://byrncenter.org/' }
      };
    })
  });
  document.head.appendChild(schema);
})();
