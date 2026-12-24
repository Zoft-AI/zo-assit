// Zo demo: a scripted chat that shows the real flow.
// You ask -> Zo plans -> you approve -> Zo calls -> done.
// Nothing here makes a real call; every reply is written below.

const SCENARIOS = {
  book: {
    ask: 'Book a dentist tomorrow evening',
    match: /dentist|doctor|clinic|appointment|book|table|haircut|slot|reserve|plumber/i,
    plan: 'I found three clinics that are open tomorrow evening. Which one should I call?',
    options: [
      ['Smile Dental', '1.2 km · open till 8 pm'],
      ['City Dental Care', '2.0 km · open till 7 pm'],
      ['Bright Teeth Clinic', '3.4 km · open till 9 pm']
    ],
    who: 'Smile Dental',
    request: 'Tomorrow, around 6 pm',
    language: 'English',
    fee: '$1, only if booked',
    callTitle: (who) => 'On a call with ' + who,
    lines: [
      ['Zo', 'Hello, I’m Zo, an AI assistant calling to book a dental appointment.'],
      ['Clinic', 'Sure. When would you like?'],
      ['Zo', 'Tomorrow around 6 pm, please.'],
      ['Clinic', 'We have 6:15 pm. I’ll book it.']
    ],
    duration: '1 min 12 s',
    resultTitle: 'Booked',
    result: (who) => [['Where', who], ['When', 'Tomorrow, 6:15 pm'], ['Call', '1 min 12 s · recording saved']],
    actions: ['Add to calendar', 'Directions'],
    saved: 'About 12 minutes',
    bye: 'All set. I’ll remind you an hour before.'
  },
  refund: {
    ask: 'My mixer refund hasn’t come in 10 days',
    match: /refund|money|return|order|parcel|delivery|customer care|complain|bill|charge/i,
    plan: 'I’ll call the shop’s customer care, wait on hold, and find out where your refund is.',
    who: 'Shop customer care',
    request: 'Where the mixer refund is',
    language: 'English',
    fee: '$1, only if you get an answer',
    callTitle: () => 'On a call with customer care',
    lines: [
      [null, 'On hold. Zo is waiting so you don’t have to.'],
      ['Zo', 'Hello, I’m Zo, an AI assistant calling for a customer. Their refund is 10 days late.'],
      ['Agent', 'Let me check. It was processed this morning.'],
      ['Zo', 'When will it reach the account?'],
      ['Agent', 'Within 3 working days.']
    ],
    duration: '6 min 40 s',
    resultTitle: 'Refund confirmed',
    result: () => [['Status', 'Processed today'], ['Arrives', 'Within 3 working days'], ['Call', '6 min 40 s · recording saved']],
    actions: ['Remind me in 3 days', 'Done'],
    saved: 'About 15 minutes',
    bye: 'I’ll check again in 3 days and tell you if it hasn’t arrived.'
  },
  ask: {
    ask: 'Does Glow Salon have a slot on Saturday?',
    match: /salon|open|available|price|cost|stock|does |do they|is there|ask|check|spanish/i,
    plan: 'I’ll call Glow Salon and ask. They speak Spanish, so I will too.',
    who: 'Glow Salon',
    request: 'A slot on Saturday morning',
    language: 'Spanish',
    fee: '$1, only if you get an answer',
    callTitle: (who) => 'On a call with ' + who,
    lines: [
      ['Zo', 'Hola, soy Zo, un asistente de IA. ¿Tienen hueco el sábado por la mañana?', 'Hi, I’m Zo, an AI assistant. Do you have a slot on Saturday morning?'],
      ['Salon', 'Sí, a las 11.', 'Yes, at 11.'],
      ['Zo', 'Perfecto, gracias.', 'Perfect, thank you.']
    ],
    duration: '48 s',
    resultTitle: 'Saturday 11 am is free',
    result: (who) => [['Where', who], ['Answer', 'A slot at 11 am on Saturday'], ['Call', '48 s · recording saved']],
    actions: ['Book it', 'Not now'],
    saved: 'About 8 minutes',
    bye: 'Say the word and I’ll call back to book it.'
  }
};

const chat = document.getElementById('chat');
const form = document.getElementById('compose');
const box = document.getElementById('box');
const send = document.getElementById('send');
const statusText = document.getElementById('status');
const dot = document.getElementById('dot');
const stepItems = Array.from(document.querySelectorAll('.steps li'));
const picks = Array.from(document.querySelectorAll('.pick'));
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const CHECK = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0B6E6E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';

// Keep the newest message in view whenever anything is added.
new MutationObserver(() => { chat.scrollTop = chat.scrollHeight; }).observe(chat, { childList: true, subtree: true });

let run = 0;          // changes on every restart, so old timers stop quietly
let timers = [];

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
function add(node) {
  chat.appendChild(node);
  chat.scrollTop = chat.scrollHeight;
  return node;
}
function wait(ms) {
  const mine = run;
  return new Promise((resolve) => {
    timers.push(setTimeout(() => { if (mine === run) resolve(); }, calm.matches ? Math.min(ms, 250) : ms));
  });
}
function setStep(n) {
  stepItems.forEach((li, i) => {
    li.classList.toggle('on', i === n);
    li.classList.toggle('done', i < n);
    if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}
function setStatus(text, busy) {
  statusText.textContent = text;
  dot.classList.toggle('busy', !!busy);
}
function setCompose(on, placeholder) {
  box.disabled = !on;
  send.disabled = !on;
  box.placeholder = placeholder;
}
function button(cls, text, onClick) {
  const b = el('button', cls, text);
  b.type = 'button';
  if (onClick) b.addEventListener('click', onClick);
  return b;
}
function rows(card, list) {
  list.forEach(([k, v]) => {
    const r = el('div', 'row');
    r.append(el('span', null, k), el('span', null, v));
    card.appendChild(r);
  });
}
async function zoSays(text) {
  const dots = add(el('div', 'typing'));
  dots.setAttribute('aria-hidden', 'true');
  dots.append(el('i'), el('i'), el('i'));
  await wait(900);
  dots.remove();
  return add(el('div', 'msg zo', text));
}

function chips(hint) {
  const wrap = el('div', 'chips');
  wrap.appendChild(el('div', 'hint', hint));
  Object.keys(SCENARIOS).forEach((key) => {
    wrap.appendChild(button('chip', SCENARIOS[key].ask, () => start(key)));
  });
  return add(wrap);
}

function reset() {
  run += 1;
  timers.forEach(clearTimeout);
  timers = [];
  chat.textContent = '';
  picks.forEach((p) => p.setAttribute('aria-pressed', 'false'));
  setStep(0);
  setStatus('Ready when you are', false);
  setCompose(true, 'Ask Zo to book, chase or check');
  add(el('div', 'msg zo', 'Hi, I’m Zo. What can I take off your hands today?'));
  chips('Tap one, or type your own');
}

async function start(key, typed) {
  const s = SCENARIOS[key];
  const mine = run;
  chat.querySelectorAll('.chips').forEach((c) => c.remove());
  picks.forEach((p) => p.setAttribute('aria-pressed', p.dataset.scenario === key ? 'true' : 'false'));
  setCompose(false, 'Zo is on it…');
  add(el('div', 'msg me', typed || s.ask));
  setStep(1);
  setStatus('Thinking…', true);
  await zoSays(s.plan);
  if (mine !== run) return;

  let who = s.who;
  if (s.options) {
    setStatus('Waiting for you', false);
    const card = add(el('div', 'card'));
    who = await new Promise((resolve) => {
      s.options.forEach(([name, meta]) => {
        const row = el('div', 'opt');
        const info = el('div');
        info.append(el('b', null, name), el('small', null, meta));
        const pick = button('ghost', 'Pick', () => resolve(name));
        pick.setAttribute('aria-label', 'Pick ' + name);
        row.append(info, pick);
        card.appendChild(row);
      });
    });
    if (mine !== run) return;
    card.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    add(el('div', 'msg me', who));
  }

  // You approve
  setStep(2);
  setStatus('Waiting for your go-ahead', false);
  await wait(400);
  const approve = add(el('div', 'card tint'));
  approve.appendChild(el('h3', null, 'Ready to call'));
  rows(approve, [['Who', who], ['Ask for', s.request], ['Language', s.language], ['Fee', s.fee]]);
  const choice = el('div', 'btns');
  approve.appendChild(choice);
  const approved = await new Promise((resolve) => {
    choice.append(button('solid', 'Approve and call', () => resolve(true)), button('ghost', 'Cancel', () => resolve(false)));
  });
  if (mine !== run) return;
  choice.remove();
  if (!approved) {
    approve.appendChild(el('div', 'badge', 'Cancelled'));
    await zoSays('No problem. I didn’t call anyone and nothing was charged.');
    return finish(mine, false);
  }
  const ok = el('div', 'badge');
  ok.innerHTML = CHECK;
  ok.append('Approved');
  approve.appendChild(ok);

  // Zo calls
  setStep(3);
  setStatus('On a call…', true);
  const call = add(el('div', 'card call'));
  const head = el('div', 'callhead');
  const title = el('span', null, s.callTitle(who));
  const wave = el('span', 'wave');
  wave.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 5; i++) wave.appendChild(el('i'));
  head.append(title, wave);
  call.appendChild(head);
  const transcript = el('div');
  transcript.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  call.appendChild(transcript);
  const controls = el('div', 'btns');
  call.appendChild(controls);

  let stopped = null;
  const listen = button('ghost', 'Listen in', () => {
    const on = listen.getAttribute('aria-pressed') !== 'true';
    listen.setAttribute('aria-pressed', String(on));
    listen.textContent = on ? 'Listening' : 'Listen in';
  });
  listen.setAttribute('aria-pressed', 'false');
  controls.append(listen, button('ghost', 'Take over', () => { stopped = 'took'; }), button('solid', 'End', () => { stopped = 'ended'; }));

  for (const [speaker, text, english] of s.lines) {
    await wait(1500);
    if (mine !== run) return;
    if (stopped) break;
    const line = el('div', speaker ? 'line' : 'line sys');
    if (speaker) line.appendChild(el('b', null, speaker + ': '));
    line.append(text);
    if (english) line.appendChild(el('small', null, english));
    transcript.appendChild(line);
    chat.scrollTop = chat.scrollHeight;
  }
  if (!stopped) await wait(1200);
  if (mine !== run) return;
  controls.remove();
  wave.remove();

  if (stopped) {
    title.textContent = stopped === 'took' ? 'You took over the call' : 'You ended the call';
    await zoSays(stopped === 'took'
      ? 'You’re on the line now and I’ve gone quiet. Nothing was charged.'
      : 'Call ended. Nothing was charged, because the job wasn’t finished.');
    return finish(mine, false);
  }
  title.textContent = 'Call ended · ' + s.duration;

  // Done
  setStep(4);
  setStatus('Done', false);
  const result = add(el('div', 'card'));
  const h = el('h3');
  h.innerHTML = CHECK;
  h.append(s.resultTitle);
  result.appendChild(h);
  rows(result, s.result(who));
  const acts = el('div', 'btns');
  acts.append(button('solid', s.actions[0], (e) => { e.target.textContent = 'Done ✓'; e.target.disabled = true; }), button('ghost', s.actions[1]));
  result.appendChild(acts);
  await wait(700);
  if (mine !== run) return;
  const receipt = add(el('div', 'card'));
  rows(receipt, [['Paid', '$1.00'], ['Time saved', s.saved]]);
  await zoSays(s.bye);
  finish(mine, true);
}

async function finish(mine, worked) {
  if (mine !== run) return;
  if (!worked) { setStep(0); stepItems.forEach((li) => li.classList.remove('on', 'done')); }
  setStatus('Ready when you are', false);
  await wait(600);
  if (mine !== run) return;
  const end = add(el('div', 'card tint end'));
  end.appendChild(el('h3', null, worked ? 'That’s one errand off your list' : 'You stay in charge, always'));
  end.appendChild(el('p', null, 'This was a demo. Join the list and Zo will make your real calls.'));
  const link = el('a', null, 'Get your invite');
  link.href = '/#invite';
  end.appendChild(link);
  chips('Try another errand');
  setCompose(true, 'Ask Zo to book, chase or check');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = box.value.trim();
  if (!text || box.disabled) return;
  box.value = '';
  const key = Object.keys(SCENARIOS).find((k) => SCENARIOS[k].match.test(text));
  if (key) return start(key, text);
  // Anything else: be honest that the demo only knows three errands.
  const mine = run;
  chat.querySelectorAll('.chips').forEach((c) => c.remove());
  add(el('div', 'msg me', text));
  setCompose(false, 'Zo is on it…');
  await zoSays('The real Zo could take that on. In this demo I can show you three errands.');
  if (mine !== run) return;
  chips('Pick one to watch');
  setCompose(true, 'Ask Zo to book, chase or check');
});

picks.forEach((p) => p.addEventListener('click', () => { reset(); start(p.dataset.scenario); }));
document.getElementById('restart').addEventListener('click', reset);
reset();
