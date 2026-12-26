// Add the resort's WhatsApp number (country code + number, digits only), e.g. '91XXXXXXXXXX'
const WHATSAPP_NUMBER = '';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const layouts = $$('.layout'), btn = $('#switch');
let current = 0, busy = false;

function show(i) {
  layouts.forEach((l, n) => l.hidden = n !== i);
  current = i;
  $('span', btn).textContent = `${i + 1} / ${layouts.length} · ${layouts[i].dataset.name}`;
  $$('.bar').forEach(b => b.classList.remove('open'));
  window.scrollTo({ top: 0, behavior: 'instant' });
  pan();
  try { localStorage.setItem('bl-layout', i); } catch (e) {}
}
btn.addEventListener('click', () => {
  if (busy) return;
  const next = (current + 1) % layouts.length;
  if (document.startViewTransition) return void document.startViewTransition(() => show(next));
  busy = true;
  layouts[current].classList.add('fading');
  setTimeout(() => {
    layouts[current].classList.remove('fading');
    layouts[next].classList.add('fading');
    show(next);
    requestAnimationFrame(() => requestAnimationFrame(() => { layouts[next].classList.remove('fading'); busy = false; }));
  }, 250);
});

// reveal on scroll
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: .08 });
$$('.rv').forEach(el => io.observe(el));

// menus and nav highlight
$$('.menu').forEach(m => m.addEventListener('click', () => m.setAttribute('aria-expanded', m.parentElement.classList.toggle('open'))));
$$('.bar nav a').forEach(a => a.addEventListener('click', () => a.closest('.bar').classList.remove('open')));
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) $$('.bar nav a', e.target.closest('.layout')).forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach(s => spy.observe(s));

function swap(img, src) {
  if (img.getAttribute('src') === src) return;
  img.style.opacity = 0;
  setTimeout(() => { img.src = src; img.style.opacity = 1; }, 220);
}
const only = (items, chosen, attr) => items.forEach(x => x.setAttribute(attr, x === chosen));

// 1: venue index
const rows = $$('.a-index li');
const pick = li => { rows.forEach(r => r.classList.toggle('on', r === li)); swap($('.a-preview img'), li.dataset.img); };
rows.forEach(li => ['mouseenter', 'focus', 'click'].forEach(ev => li.addEventListener(ev, () => pick(li))));
rows[0].classList.add('on');
// 1: drag the facilities strip
const strip = $('.a-strip'); let startX = null, startScroll = 0;
strip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { startX = e.clientX; startScroll = strip.scrollLeft; strip.style.scrollSnapType = 'none'; e.preventDefault(); } });
addEventListener('pointermove', e => { if (startX !== null) strip.scrollLeft = startScroll - (e.clientX - startX); });
addEventListener('pointerup', () => { startX = null; strip.style.scrollSnapType = ''; });

// 2: scroll-driven venue gallery
const tall = $('.b-weddings'), track = $('.b-track');
function pan() {
  if (layouts[current].id !== 'layout-b') return;
  const r = tall.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  track.style.transform = `translateX(${-p * (track.scrollWidth - document.documentElement.clientWidth)}px)`;
}
addEventListener('scroll', pan, { passive: true });
addEventListener('resize', pan);
// keyboard users: bring a focused slide into view
$$('.b-track a').forEach((a, i, all) => a.addEventListener('focus', () => {
  $('.b-pin').scrollLeft = 0;
  scrollTo({ top: tall.offsetTop + (tall.offsetHeight - innerHeight) * i / (all.length - 1) });
}));
$$('.b-row').forEach(row => ['mouseenter', 'focus', 'click'].forEach(ev => row.addEventListener(ev, () => {
  only($$('.b-row'), row, 'aria-pressed'); swap($('.b-stage img'), row.dataset.img);
})));
$('.b-row').setAttribute('aria-pressed', 'true');
$$('.b-tabs button').forEach(t => t.addEventListener('click', () => {
  only($$('.b-tabs button'), t, 'aria-selected'); $('.b-out').textContent = t.dataset.text;
}));
const panels = $$('.b-acc button');
panels.forEach(p => ['mouseenter', 'focus', 'click'].forEach(ev => p.addEventListener(ev, () => panels.forEach(x => x.classList.toggle('on', x === p)))));
panels[0].classList.add('on');

// 3: occasion picker, guest finder, beds
$$('.c-pick button').forEach(t => t.addEventListener('click', () => {
  only($$('.c-pick button'), t, 'aria-selected');
  swap($('.c-arch img'), t.dataset.img);
  $('.c-desc').textContent = t.dataset.text;
  $('.c-go').hash = t.dataset.go;
}));
const range = $('#guests'), venues = $$('.c-finder li');
function match() {
  const n = +range.value;
  $('.c-finder output').textContent = n.toLocaleString('en-IN');
  const fits = venues.filter(v => +v.dataset.cap >= n);
  const best = Math.min(...fits.map(v => +v.dataset.cap));
  venues.forEach(v => { v.classList.toggle('fit', fits.includes(v)); v.classList.toggle('best', +v.dataset.cap === best); });
}
range.addEventListener('input', match); match();
$$('.c-beds button').forEach(b => b.addEventListener('click', () => {
  only($$('.c-beds button'), b, 'aria-pressed');
  $('.c-bed').textContent = `${b.textContent === '8' ? 'An' : 'A'} ${b.textContent}-bed AC room.`;
}));
$('.c-beds button').setAttribute('aria-pressed', 'true');

// enquiry links preselect the service
$$('[data-service]').forEach(a => a.addEventListener('click', () => {
  $('select[name=service]', a.closest('.layout')).value = a.dataset.service;
}));

// WhatsApp + form (no backend: the enquiry is handed to WhatsApp)
const openWA = text => window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
$$('.wa').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  if (WHATSAPP_NUMBER) openWA('Hello Blue Lagoon, I would like to make an enquiry.');
  else a.textContent = 'WhatsApp number not added yet';
}));
$$('.enq').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  const out = $('.status', f);
  if (!f.reportValidity()) return;
  if (!WHATSAPP_NUMBER) { out.textContent = 'Preview only: nothing was sent. The resort WhatsApp number has not been added yet.'; return; }
  const text = [...new FormData(f)].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
  openWA('Blue Lagoon enquiry\n' + text);
  out.textContent = 'WhatsApp is opening. Press send there to deliver your enquiry.';
}));

let saved = 0;
try { saved = +localStorage.getItem('bl-layout') || 0; } catch (e) {}
show(saved >= 0 && saved < layouts.length ? saved : 0);
