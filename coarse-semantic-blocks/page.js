'use strict';
const $ = selector => document.querySelector(selector);

// Replay measured assignments and Eq. 2 scores from generate_attention_trace.py.
// Colors and the left-to-right order identify clusters within one partition.
function makeDiagram() {
  const svg = $('#ribbons'), targets = $('#targets'), passage = $('#passage');
  const positions = $('#positions'), sequence = $('.sequence');
  const picker = $('#examples');
  // Remember layer and head independently for each example.
  const views = examples.map(example => ({layer: example.startLayer, head: 0}));
  let current = 0, words, overview;
  const settings = $('.settings'), hint = $('#hint');
  const choices = [...document.querySelectorAll('[data-query]')];
  const palette = ['#9c55ac', '#df622f', '#c84870', '#cf9316', '#098571', '#2459d9'];
  const order = [4, 0, 5, 3, 1, 2];
  let query = null, pinned = null, partition, groups;
  const layers = Object.keys(examples[0].layers).map(Number);
  const heads = examples[0].layers[layers[0]].length;
  const buttons = [];
  for (let head = 0; head < heads; head++) {
    const row = document.createElement('span');
    row.textContent = 'KV head ' + (head + 1);
    settings.append(row);
    for (const layer of layers) {
      const button = document.createElement('button');
      button.textContent = 'L' + layer;
      button.title = 'Layer ' + layer + ', ' + row.textContent;
      button.setAttribute('aria-label', button.title);
      button.onclick = () => {
        if (views[current].layer === layer && views[current].head === head) return;
        views[current] = {layer, head};
        draw();
      };
      buttons.push(button);
      settings.append(button);
    }
  }

  // One Tab stop for the selector. Arrow keys follow the rows and columns.
  settings.onkeydown = e => {
    const index = buttons.indexOf(e.target);
    if (index < 0) return;
    const col = index % layers.length;
    const row = Math.floor(index / layers.length);
    const next = {
      ArrowLeft: col > 0 ? index - 1 : index,
      ArrowRight: col < layers.length - 1 ? index + 1 : index,
      ArrowUp: row > 0 ? index - layers.length : index,
      ArrowDown: row < heads - 1 ? index + layers.length : index,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    buttons[next].click();
    buttons[next].focus({preventScroll: true});
  };

  const tabs = examples.map(({name}, i) => {
    const button = document.createElement('button');
    button.textContent = name;
    button.onclick = () => { if (i !== current) loadExample(i); };
    picker.append(button);
    return button;
  });

  function loadExample(i) {
    current = i;
    const example = examples[i];
    tabs.forEach((el, j) => el.setAttribute('aria-pressed', j === i));
    query = null;
    overview = example.tokens.length + ' prompt keys <i class="arrow"></i> 6 blocks';
    choices.forEach((button, j) => {
      const phrase = example.phrases[j];
      const last = phrase.lastIndexOf(' ') + 1;
      const word = document.createElement('strong');
      word.textContent = phrase.slice(last);
      button.replaceChildren(phrase.slice(0, last), word);
    });
    passage.replaceChildren();
    positions.replaceChildren();
    words = example.tokens.map(makeWord);
    draw(true);
  }

  function makeWord(token, i) {
    const el = document.createElement('span');
    // Preserve spaces and subword boundaries without inserting new ones.
    el.textContent = token;
    const marker = document.createElement('span');
    positions.append(marker);
    for (const target of [el, marker]) {
      target.addEventListener('click', () => inspect(partition.block[i]));
      target.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse' && !passage.classList.contains('pinned')) render(partition.block[i], i);
      });
      target.addEventListener('pointerleave', () => render());
    }
    passage.append(el);
    return el;
  }

  function inspect(id) {
    pinned = pinned === id ? null : id;
    query = null;
    render();
  }

  function topBlock(scores) {
    return scores.indexOf(Math.max(...scores));
  }

  function render(hover = null, index = null) {
    const scores = query === null ? null : partition.score[query];
    const selected = scores ? topBlock(scores) : pinned;
    const active = hover ?? selected;
    passage.classList.toggle('pinned', selected !== null);
    if (index === null) sequence.innerHTML = overview;
    else {
      const token = examples[current].tokens[index].trim() || 'space';
      sequence.textContent = 'Token ' + (index + 1) + ' of ' + words.length + '  ·  “' + token + '”';
    }
    svg.querySelector('.traced')?.classList.remove('traced');
    if (index !== null) svg.querySelector('[data-position="' + index + '"]').classList.add('traced');
    groups.forEach(({group, button, count}, id) => {
      group.classList.toggle('dim', active !== null && active !== id);
      group.classList.toggle('active', active === id);
      button.classList.toggle('active', active === id);
      button.setAttribute('aria-pressed', selected === id);
      button.textContent = count;
    });
    choices.forEach((el, i) => el.setAttribute('aria-pressed', query === i));
    $('#reset').disabled = selected === null;
    passage.classList.toggle('filtered', active !== null);
    words.forEach((el, i) => {
      el.classList.toggle('hit', partition.block[i] === active);
      el.classList.toggle('traced', index === i);
    });
    const shared = $('#shared');
    shared.textContent = '';
    if (scores) {
      const others = examples[current].phrases.filter((_, i) =>
        i !== query && topBlock(partition.score[i]) === active);
      if (others.length === 2) shared.textContent = 'All three phrases select this block in this head.';
      if (others.length === 1) shared.textContent = '“' + others[0] + '” selects this block too.';
    }
    if (active === null) {
      hint.textContent = 'Choose a phrase to see which block its last token selects.';
    } else {
      const {count} = groups[active];
      const mass = scores && partition.mass[query][active];
      const amount = '<b>' + count + ' of ' + words.length + ' keys</b>';
      hint.innerHTML = scores
        ? 'The query for “' + choices[query].querySelector('strong').textContent +
          '” selects ' + amount + ', covering <b>' + (100 * mass).toFixed(1) + '%</b> of dense attention to the passage.'
        : 'This block contains ' + amount + '. Choose a phrase to see which block its last token selects.';
    }
  }

  function draw(intro = false) {
    const {layer, head} = views[current];
    const active = head * layers.length + layers.indexOf(layer);
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === active);
      button.tabIndex = i === active ? 0 : -1;
    });
    svg.classList.toggle('intro', intro);
    partition = examples[current].layers[layer][head];
    const keys = partition.block;
    const pitch = 1200 / keys.length, gap = 26;
    const packed = (1200 - gap * (order.length - 1)) / keys.length;
    const bar = pitch * .79, endBar = packed * .82;
    let start = 0;
    pinned = null;
    groups = [];
    svg.replaceChildren();
    targets.replaceChildren();
    svg.setAttribute('viewBox', '0 0 1200 198');
    const lines = order.map(id => {
      const group = document.createElementNS(svg.namespaceURI, 'g');
      const color = palette[id];
      const paths = [], bars = [];
      let count = 0;
      keys.forEach((block, i) => {
        if (block !== id) return;
        const a = (i + .5) * pitch;
        const b = start + (count++ + .5) * packed;
        const opacity = .74 + .26 * ((i * 13) % 17) / 16;
        words[i].style.setProperty('--accent', color);
        paths.push(`<path data-position="${i}" stroke="${color}" d="M${a} 22 C${a} 100 ${b} 98 ${b} 176"
          stroke-width="3.2" fill="none" pathLength="1" style="--delay:${i * 3}ms"/>`);
        bars.push(`<rect x="${a-bar/2}" width="${bar}" height="23" rx=".8" opacity="${opacity}"/>
          <rect x="${b-endBar/2}" y="175" width="${endBar}" height="23" rx=".8" opacity="${opacity}"/>`);
      });
      group.setAttribute('fill', color);
      group.innerHTML = paths.join('') + bars.join('');
      const button = document.createElement('button');
      button.setAttribute('aria-label', 'Trace block of ' + count + ' keys, position ' + (order.indexOf(id)+1));
      button.style.left = (start / 12) + '%';
      button.style.width = (count * packed / 12) + '%';
      button.style.setProperty('--accent', color);
      button.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse' && pinned === null && query === null) render(id);
      });
      button.addEventListener('pointerleave', () => render());
      button.addEventListener('click', () => inspect(id));
      targets.append(button);
      groups[id] = {group, button, count};
      start += count * packed + gap;
      return group;
    });
    svg.append(...lines);
    render();
  }

  choices.forEach((el, i) => {
    el.onclick = () => {
      query = query === i ? null : i;
      pinned = null;
      render();
    };
  });
  $('#reset').onclick = () => { pinned = query = null; render(); };
  $('#flow').addEventListener('keydown', e => {
    if (e.key === 'Escape') $('#reset').click();
  });
  loadExample(0);
}
makeDiagram();

// Tables 13 and 31. Each pair is [dense, semantic blocks].
const latency = {
  '35': { prefill: [[4.75,3.31],[14.77,7.76],[49.19,20.73],[173.49,57.42]],
          decode:  [[5.72,4.91],[6.64,4.98],[8.68,5.15],[12.87,5.71]] },
  '4':  { prefill: [[4.18,3.11],[12.37,7.06],[40.69,17.39],[144.08,49.30]],
          decode:  [[4.87,4.07],[6.14,4.16],[8.69,4.41],[13.93,4.84]] }
};
const lengths = [...document.querySelectorAll('.lengths button')];
const models = [...document.querySelectorAll('[data-model]')];
const scoreCells = [...document.querySelectorAll('#scores td + td')];
const quality = {
  '35': {scores: scoreCells.map(c => c.textContent), text: $('#quality').textContent},
  '4': {scores: ['63.2%','55.2%','55.7%','54.5%','0.574','0.561','0.412','0.399'],
        text: 'At 1M, the RULER average drops by 8 points, mostly on multi-key retrieval. LongBench v2 accuracy drops by 1.2 points.'}
};
let model = '35', lengthIndex = 3;
function drawGraph(which, max) {
  const data = latency[model][which];
  const x = i => 35 + 102 * i, y = v => 196 - v * 176 / max;
  const desc = data.map(([a,b],i) => lengths[i].textContent + ': ' + a + ' dense, ' + b + ' sparse').join('. ');
  let html = `<svg viewBox="0 0 376 229" role="img" aria-label="${desc}">
    <g fill="#585d68" text-anchor="end">`;
  for (let t = 0; t <= max; t += max / 4) {
    html += `<path d="M35 ${y(t)}h316" stroke="#dbdbd8"/><text x="26" y="${y(t)+4}">${t}</text>`;
  }
  html += `</g><path d="M${x(lengthIndex)} 20V196" stroke="#acafba" stroke-dasharray="3 3"/>`;
  lengths.forEach((button,i) => {
    html += `<text x="${x(i)}" y="218" fill="${i === lengthIndex ? '#204ec6' : '#585d68'}" text-anchor="middle">${button.textContent}</text>`;
  });
  ['#676b74','#204ec6'].forEach((ink, series) => {
    const points = data.map((pair, i) => [x(i), y(pair[series])]);
    html += `<polyline points="${points.join(' ')}" fill="none" stroke="${ink}" stroke-width="2.3"/>`;
    points.forEach(([cx,cy],i) => {
      html += `<circle cx="${cx}" cy="${cy}" r="${i === lengthIndex ? 5 : 3.6}" fill="${ink}"/>`;
    });
  });
  const [a,b] = data[lengthIndex];
  const tx = x(lengthIndex), ty = y(a) + .65 * (y(b)-y(a));
  if (y(b) - y(a) >= 44) {
    html += `<text x="${tx - 12}" y="${ty+5}" fill="#204ec6" text-anchor="end" font-size="16" font-weight="600">${(a/b).toFixed(1)}×</text>`;
  }
  $('#' + which).innerHTML = html + '</svg>';
}
function update() {
  models.forEach(el => el.setAttribute('aria-pressed', el.dataset.model === model));
  lengths.forEach((el, i) => el.setAttribute('aria-pressed', i === lengthIndex));
  drawGraph('prefill', 200);
  drawGraph('decode', 16);
  $('#readout').innerHTML = ['prefill','decode'].map((key, i) => {
    const [dense, sparse] = latency[model][key][lengthIndex];
    return `<span>${i ? 'Decoding' : 'Prefill'} <b>${(dense/sparse).toFixed(1)}×</b> (${dense.toFixed(2)} → ${sparse.toFixed(2)} ${i ? 'ms/token' : 's'})</span>`;
  }).join(' ');
  $('#quality').textContent = quality[model].text;
  scoreCells.forEach((cell,i) => cell.textContent = quality[model].scores[i]);
}
models.forEach(el => el.onclick = () => { model = el.dataset.model; update(); });
lengths.forEach((el,i) => el.onclick = () => { lengthIndex = i; update(); });
update();

const dialog = $('dialog'), video = $('video'), lang = $('dialog select');
function playVideo(time = 0, play = true) {
  video.src = $('#watch').href.replace(/-en\.mp4$/, '-' + lang.value + '.mp4');
  video.lang = lang.value;
  video.onloadedmetadata = () => { video.currentTime = time; };
  if (play) video.play().catch(() => { /* Native controls remain available. */ });
}
$('#watch').onclick = e => {
  if (!dialog.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  dialog.showModal();
  playVideo();
};
lang.onchange = () => playVideo(video.currentTime, !video.paused);
dialog.onclose = () => video.pause();
dialog.addEventListener('click', e => {
  if (e.target === dialog) dialog.close();
});

const copy = $('.copy');
copy.onclick = async () => {
  const code = $('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    copy.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(code);
    copy.textContent = 'Text selected';
  }
  setTimeout(() => copy.textContent = 'Copy BibTeX', 2300);
};
