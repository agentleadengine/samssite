(() => {
  const es = document.documentElement.lang === 'es';
  const text = (a,b) => es ? b : a;
  const format = options => new Intl.DateTimeFormat(text('en-US','es-US'),{timeZone:'America/New_York',...options});
  const time = format({hour:'numeric',minute:'2-digit'});
  const dates = document.querySelector('#dates'), detail = document.querySelector('#detail');
  function node(tag,label,cls) {
    const el = document.createElement(tag);
    if (label) el.textContent=label;
    if (cls) el.className=cls;
    return el;
  }
  const groups = new Map();
  for(const ev of window.SAM_CLASSES.filter(e=>Date.parse(e.end)>Date.now()).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start))) {
    const key=ev.start.slice(0,10);
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(ev);
  }
  const utc = str => new Date(str).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  function calendar(ev,title) {
    const link=node('a',text('Add to calendar','Agregar al calendario')+' ('+(ev.session || 'EN/ES').toUpperCase()+')');
    const escape = s=>s.replace(/([,;\\])/g,'\\$1').replace(/\r?\n/g,'\\n');
    const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AI with Sam//Classes//EN','BEGIN:VEVENT',
      'UID:'+utc(ev.start)+'@samuelochoa.com','DTSTAMP:'+utc(Date.now()),'DTSTART:'+utc(ev.start),'DTEND:'+utc(ev.end),
      'SUMMARY:'+escape(title+' ('+(ev.session||'EN/ES').toUpperCase()+')'),'LOCATION:'+escape(ev.venue+', '+ev.address),'URL:'+(ev.registrationPending?'https://samuelochoa.com/es/newsletter':ev.url),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
    link.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(content);
    link.download='AI-with-Sam-'+ev.start.slice(0,10)+'-'+(ev.session||'both')+'.ics';
    return link;
  }
  function select(btn,events) {
    for (const b of dates.children) b.setAttribute('aria-pressed',String(btn===b));
    const ev=events[0], copy=es?ev.es:ev.en;
    document.querySelector('.place').replaceChildren(ev.venue,node('br'),ev.address);
    detail.replaceChildren(node('h3',copy.title),node('p',copy.blurb));
    const times=node('p','','times');
    times.append(node('strong',format({weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(ev.start))));
    for(const item of events) {
      const name=item.session==='es'?text('Spanish','Español'):item.session==='en'?text('English','Inglés'):text('Bilingual','Bilingüe');
      times.append(node('br'),name+' · '+time.format(new Date(item.start))+text(' to ',' a ')+time.format(new Date(item.end))+' ET');
    }
    const act=node('div','','actions'),register=node('a',text('Register for free','Inscríbete gratis'),'cta');
    register.href=ev.url;
    const pending=events.find(item=>item.registrationPending);
    if (pending) {
      const note = node('p',text(
        'The center’s form lists the English class only. For the Spanish class, email me before registering.',
        'El formulario del centro solo muestra la clase en inglés. Para la clase en español, escríbeme antes de inscribirte.'
      ),'registration-note');
      const ask=node('a',text('Ask about the Spanish class','Pregúntame por la clase en español'));
      ask.href='mailto:sam@samuelochoa.com?subject='+encodeURIComponent('Taller en español · '+pending.start.slice(0,10));
      note.append(' ',ask);
      register.textContent=text('Register for the English class','Inscríbete en la clase en inglés');
      detail.append(times,note);
    } else detail.append(times);
    if (events.some(item=>!item.registrationPending)) act.append(register);
    for(const item of events) act.append(calendar(item,copy.title));
    detail.append(act);
  }
  for(const events of groups.values()){
    const date=new Date(events[0].start),btn=node('button',format({month:'short'}).format(date));
    btn.append(node('b',format({day:'numeric'}).format(date)),format({weekday:'short'}).format(date));
    btn.setAttribute('aria-label',format({dateStyle:'full'}).format(date));
    btn.onclick=()=>select(btn,events);
    dates.append(btn);
  }
  if(dates.firstChild) dates.firstChild.click();
  else {
    document.querySelector('.place').hidden=true;
    detail.textContent=text('Join my newsletter for new dates.','Suscríbete a mi boletín para recibir las próximas fechas.');
  }
})();
