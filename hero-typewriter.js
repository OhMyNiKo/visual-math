(() => {
  'use strict';
  const style = document.createElement('style');
  style.textContent = '\n/* Keep the original heading typography while reserving three stable lines. */\n.hero-copy{min-width:0}\n.hero h1.hero-typewriter{position:relative}\n.hero-type-row{display:block;min-height:1.01em;white-space:pre}\n.hero-type-cursor{display:inline-block;width:0;height:.8em;border-right:.025em solid var(--accent);margin-left:.045em;vertical-align:-.025em;animation:hero-caret 1s step-end infinite}\n.hero-typewriter[data-writing] .hero-type-cursor{animation:none}\n.hero-type-probes{position:absolute;inset:0 auto auto 0;visibility:hidden;pointer-events:none}\n.hero-type-probe{display:block;width:max-content;white-space:pre}\n@keyframes hero-caret{0%,48%{opacity:1}49%,100%{opacity:0}}\n@media(prefers-reduced-motion:reduce){.hero-type-cursor{display:none}}\n';
  document.head.append(style);
  const heading = document.getElementById('hero-title');
  if (!heading) return;
  const phrases = [
    ['Make the', 'invisible', 'intuitive.'],
    ['See what', 'equations', 'mean.'],
    ['Play with ideas.', 'Build', 'intuition.'],
    ['Discover the', 'why behind', 'the how.']
  ];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const holdDuration = 3000;
  let phrase = 0;
  let row = 0;
  let stage = 'type';
  let timer = null;
  let due = 0;
  let remaining = 450;
  const rows = [];
  const text = [];
  heading.classList.add('hero-typewriter');
  heading.setAttribute('aria-label', phrases[0].join(' '));
  heading.replaceChildren();
  for (let i = 0; i < 3; i++) {
    const line = document.createElement('span');
    line.className = 'hero-type-row';
    line.setAttribute('aria-hidden', 'true');
    const content = document.createElement(i === 2 ? 'em' : 'span');
    const value = document.createElement('span');
    content.append(value);
    line.append(content);
    heading.append(line);
    rows.push(content);
    text.push(value);
  }
  const cursor = document.createElement('span');
  cursor.className = 'hero-type-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  const probes = document.createElement('span');
  probes.className = 'hero-type-probes';
  probes.setAttribute('aria-hidden', 'true');
  for (const parts of phrases) {
    parts.forEach((part, i) => {
      const probe = document.createElement(i === 2 ? 'em' : 'span');
      probe.className = 'hero-type-probe';
      probe.textContent = part;
      probes.append(probe);
    });
  }
  heading.append(probes);
  function fit() {
    heading.style.removeProperty('font-size');
    const available = heading.clientWidth - 12;
    const width = Math.max(...Array.from(probes.children, probe => probe.getBoundingClientRect().width));
    if (width > available && available > 0) {
      const size = parseFloat(getComputedStyle(heading).fontSize);
      heading.style.fontSize = `${size * available / width}px`;
    }
  }
  function schedule(delay) {
    clearTimeout(timer);
    remaining = delay;
    if (document.hidden || motion.matches) return;
    due = performance.now() + delay;
    timer = setTimeout(tick, delay);
  }
  function tick() {
    timer = null;
    if (motion.matches) return;
    rows[row].append(cursor);
    heading.setAttribute('data-writing', '');
    if (stage === 'type') {
      const target = phrases[phrase][row];
      const index = text[row].textContent.length;
      const char = target[index];
      text[row].textContent += char;
      if (index + 1 < target.length) {
        schedule(58 + (index * 17 + row * 11) % 34 + (char === ' ' ? 65 : 0));
      } else if (row < 2) {
        row++;
        heading.removeAttribute('data-writing');
        schedule(180);
      } else {
        stage = 'hold';
        heading.removeAttribute('data-writing');
        schedule(holdDuration);
      }
    } else if (stage === 'hold') {
      stage = 'erase';
      tick();
    } else {
      text[row].textContent = text[row].textContent.slice(0, -1);
      if (text[row].textContent.length) {
        schedule(26);
      } else if (row > 0) {
        row--;
        schedule(90);
      } else {
        phrase = (phrase + 1) % phrases.length;
        stage = 'type';
        heading.removeAttribute('data-writing');
        schedule(260);
      }
    }
  }
  function reset() {
    clearTimeout(timer);
    phrase = row = 0;
    stage = 'type';
    heading.removeAttribute('data-writing');
    text.forEach((value, i) => { value.textContent = motion.matches ? phrases[0][i] : ''; });
    cursor.remove();
    if (!motion.matches) {
      rows[0].append(cursor);
      schedule(450);
    }
    fit();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (timer !== null) {
        remaining = Math.max(0, due - performance.now());
        clearTimeout(timer);
        timer = null;
      }
    } else if (!motion.matches) {
      schedule(remaining);
    }
  });
  motion.addEventListener('change', reset);
  window.addEventListener('resize', fit);
  new ResizeObserver(fit).observe(heading.parentElement);
  if (document.fonts) document.fonts.ready.then(fit);
  reset();
})();
