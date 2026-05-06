/* ============================================================
   MARLOWE: CASE FILES — Frontend Logic
   - Rain animation
   - Socket.io real-time story
   - Radar chart (Chart.js)
   - Gauge updater
   - Evidence board renderer
   - Typewriter text effect
   ============================================================ */

// ── Socket.IO connection ──────────────────────────────────────
const socket = io();

// ── DOM refs ─────────────────────────────────────────────────
const storyFeed  = document.getElementById('storyFeed');
const userInput  = document.getElementById('userInput');
const sendBtn    = document.getElementById('sendBtn');
const resetBtn   = document.getElementById('resetBtn');
const templatesEl= document.getElementById('templates');
const actNumber  = document.getElementById('actNumber');
const actBars    = [document.getElementById('actBar1'), document.getElementById('actBar2'), document.getElementById('actBar3')];

const gauges = {
  danger:     { bar: document.getElementById('gaugeDanger'),     val: document.getElementById('valDanger') },
  suspicion:  { bar: document.getElementById('gaugeSuspicion'),  val: document.getElementById('valSuspicion') },
  confidence: { bar: document.getElementById('gaugeConfidence'), val: document.getElementById('valConfidence') },
  tension:    { bar: document.getElementById('gaugeTension'),    val: document.getElementById('valTension') },
  mystery:    { bar: document.getElementById('gaugeMystery'),    val: document.getElementById('valMystery') },
};

const evidenceMaps = {
  suspects: document.getElementById('tagsSuspects'),
  locations: document.getElementById('tagsLocations'),
  clues: document.getElementById('tagsClues'),
  weapons: document.getElementById('tagsWeapons'),
};

// ── Rain Canvas ───────────────────────────────────────────────
(function initRain() {
  const canvas = document.getElementById('rain');
  const ctx = canvas.getContext('2d');
  let drops = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    drops = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: 10 + Math.random() * 20,
      speed: 6 + Math.random() * 8,
      opacity: 0.2 + Math.random() * 0.5,
      width: 0.5 + Math.random(),
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of drops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.15, d.y + d.len);
      ctx.strokeStyle = `rgba(200,180,140,${d.opacity})`;
      ctx.lineWidth = d.width;
      ctx.stroke();
      d.y += d.speed;
      d.x -= d.speed * 0.15;
      if (d.y > canvas.height + 30) {
        d.y = -30;
        d.x = Math.random() * canvas.width;
      }
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
})();

// ── Radar Chart ───────────────────────────────────────────────
let radarChart;
(function initRadar() {
  const ctx = document.getElementById('radarChart').getContext('2d');
  radarChart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Danger', 'Suspicion', 'Confidence', 'Tension', 'Mystery'],
      datasets: [{
        label: 'Atmosphere',
        data: [10, 20, 30, 15, 70],
        backgroundColor: 'rgba(200,146,42,0.15)',
        borderColor: 'rgba(200,146,42,0.7)',
        pointBackgroundColor: 'rgba(200,146,42,0.9)',
        pointRadius: 3,
        borderWidth: 1.5,
      }],
    },
    options: {
      animation: { duration: 800 },
      scales: {
        r: {
          min: 0, max: 100,
          ticks: { display: false },
          grid: { color: 'rgba(92,74,48,0.3)' },
          angleLines: { color: 'rgba(92,74,48,0.4)' },
          pointLabels: {
            font: { family: "'Special Elite', serif", size: 9 },
            color: 'rgba(200,180,130,0.7)',
          },
        },
      },
      plugins: { legend: { display: false } },
    },
  });
})();

// ── Update gauges ─────────────────────────────────────────────
function updateGauges(atmosphere) {
  for (const [key, els] of Object.entries(gauges)) {
    const val = atmosphere[key] ?? 0;
    els.bar.style.width = val + '%';
    els.val.textContent = val + '%';
  }
  // Radar chart
  radarChart.data.datasets[0].data = [
    atmosphere.danger ?? 0,
    atmosphere.suspicion ?? 0,
    atmosphere.confidence ?? 0,
    atmosphere.tension ?? 0,
    atmosphere.mystery ?? 0,
  ];
  radarChart.update();
}

// ── Update act indicator ──────────────────────────────────────
const ACT_NUMERALS = ['', 'I', 'II', 'III'];
function updateAct(act) {
  actNumber.textContent = ACT_NUMERALS[act] || 'I';
  actBars.forEach((bar, i) => {
    bar.classList.toggle('active', i < act);
  });
}

// ── Evidence board ─────────────────────────────────────────────
const evidenceState = { suspects: new Set(), locations: new Set(), clues: new Set(), weapons: new Set() };

function updateEvidence(evidence) {
  const catMap = {
    suspects:  { el: evidenceMaps.suspects,  cls: 'etag-suspect'  },
    locations: { el: evidenceMaps.locations, cls: 'etag-location' },
    clues:     { el: evidenceMaps.clues,     cls: 'etag-clue'     },
    weapons:   { el: evidenceMaps.weapons,   cls: 'etag-weapon'   },
  };

  for (const [cat, { el, cls }] of Object.entries(catMap)) {
    const items = evidence[cat] || [];
    let added = false;
    for (const item of items) {
      if (!evidenceState[cat].has(item)) {
        evidenceState[cat].add(item);
        added = true;
        // Remove "empty" placeholder
        const empty = el.querySelector('em.empty');
        if (empty) empty.remove();
        // Add tag
        const tag = document.createElement('span');
        tag.className = `etag ${cls}`;
        tag.textContent = item;
        el.appendChild(tag);
      }
    }
  }
}

function clearEvidence() {
  for (const cat of Object.keys(evidenceState)) {
    evidenceState[cat].clear();
    const el = evidenceMaps[cat];
    if (el) {
      el.innerHTML = '<em class="empty">None yet</em>';
    }
  }
}

// ── Typewriter text effect ─────────────────────────────────────
function typewriterText(el, rawText, speed = 14) {
  // Step 1: convert \n to a placeholder so DOMParser doesn't swallow it
  const NEWLINE = '\x00NL\x00';
  const escaped = rawText.replace(/\n/g, NEWLINE);

  // Step 2: parse inline markdown
  const html = escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Step 3: parse as DOM
  const parser = new DOMParser();
  const doc = parser.parseFromString('<div>' + html + '</div>', 'text/html');
  const container = doc.body.firstChild;

  el.innerHTML = '';

  // Step 4: flatten DOM tree into a character queue
  // Each item is either { type:'text', text, parent } or { type:'br', parent }
  let queue = [];

  function flatten(node, targetEl) {
    if (node.nodeType === Node.TEXT_NODE) {
      // Split on our newline placeholder
      const parts = node.textContent.split(NEWLINE);
      parts.forEach((part, i) => {
        if (part.length) queue.push({ type: 'text', text: part, parent: targetEl });
        if (i < parts.length - 1) queue.push({ type: 'br', parent: targetEl });
      });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName.toLowerCase();
      const newEl = document.createElement(tag);
      targetEl.appendChild(newEl);
      for (const child of node.childNodes) flatten(child, newEl);
    }
  }

  for (const child of container.childNodes) flatten(child, el);

  // Cursor blink span
  const cursor = document.createElement('span');
  cursor.className = 'cursor';
  cursor.innerHTML = '&nbsp;';
  el.appendChild(cursor);

  // Step 5: animate
  const totalLen = queue.reduce((acc, c) => acc + (c.type === 'text' ? c.text.length : 1), 0);
  const ms = totalLen > 400 ? 8 : speed;

  let qi = 0, ci = 0;

  function tick() {
    if (qi >= queue.length) { cursor.remove(); return; }
    const chunk = queue[qi];

    if (chunk.type === 'br') {
      chunk.parent.appendChild(document.createElement('br'));
      qi++;
      setTimeout(tick, ms);
      return;
    }

    // text chunk
    if (ci < chunk.text.length) {
      chunk.parent.appendChild(document.createTextNode(chunk.text[ci]));
      ci++;
    } else {
      qi++;
      ci = 0;
    }
    setTimeout(tick, ms);
  }

  setTimeout(tick, 10);
}

// ── Append message to feed ─────────────────────────────────────
function appendMessage(role, text, isEnding = false) {
  const wrap = document.createElement('div');
  wrap.className = `message ${role}${isEnding ? ' ending' : ''}`;

  const label = document.createElement('div');
  label.className = 'msg-label';
  label.textContent = role === 'marlowe' ? '— Philip Marlowe' : '— Detective';
  wrap.appendChild(label);

  const body = document.createElement('div');
  body.className = 'msg-body';
  wrap.appendChild(body);

  storyFeed.appendChild(wrap);

  if (role === 'marlowe') {
    typewriterText(body, text, 14);
  } else {
    body.textContent = text;
  }

  setTimeout(() => {
    storyFeed.scrollTop = storyFeed.scrollHeight;
  }, 100);
}

// ── Socket events ─────────────────────────────────────────────
socket.on('story', (data) => {
  appendMessage('marlowe', data.text, data.ending);
  if (data.atmosphere) updateGauges(data.atmosphere);
  if (data.act) updateAct(data.act);
  if (data.evidence) updateEvidence(data.evidence);
});

socket.on('templates', (templates) => {
  templatesEl.innerHTML = '';
  for (const t of templates) {
    const btn = document.createElement('button');
    btn.className = 'template-btn';
    btn.textContent = t.label;
    btn.title = t.text;
    btn.addEventListener('click', () => {
      userInput.value = t.text;
      sendMessage();
    });
    templatesEl.appendChild(btn);
  }
});

// ── Send message ──────────────────────────────────────────────
function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;
  appendMessage('user', text);
  socket.emit('message', text);
  userInput.value = '';
  userInput.focus();
}

sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// ── Reset ─────────────────────────────────────────────────────
resetBtn.addEventListener('click', () => {
  storyFeed.innerHTML = '';
  clearEvidence();
  updateAct(1);
  updateGauges({ danger: 10, suspicion: 20, confidence: 30, tension: 15, mystery: 70 });
  socket.emit('reset');
});
