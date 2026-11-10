const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const demoFile = process.env.BENCHMARK_DEMO_FILE || (fs.existsSync(path.join(__dirname, 'benchmark-interactive-demo.html')) ? 'benchmark-interactive-demo.html' : 'index.html');
const production = demoFile === 'index.html';
const configurationCount = production ? 72 : 58;
const html = fs.readFileSync(path.join(__dirname, demoFile), 'utf8');
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id, {
    id, dataset: {}, value: 'all', textContent: '', innerHTML: '', hidden: false,
    childMatches: {}, animationCalls: [], focusCount: 0,
    querySelectorAll(selector) { return this.childMatches[selector] || []; },
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; },
    animate(frames, options) { const animation = { frames, options, canceled: false, cancel() { this.canceled = true; } }; this.animationCalls.push(animation); return animation; },
    listeners: {}, open: false, isConnected: true,
    classList: { values: new Set(), add(v) { this.values.add(v); }, remove(v) { this.values.delete(v); }, contains(v) { return this.values.has(v); } },
    setAttribute(k, v) { this[k] = v; },
    removeAttribute(k) { delete this[k]; },
    addEventListener(k, fn) { this.listeners[k] = fn; },
    contains(target) { return this === target || target?.parent === this; },
    focus() { this.focusCount++; document.activeElement = this; },
    showModal() { this.open = true; },
    close() { this.open = false; this.listeners.close?.(); }
  });
  return nodes.get(id);
}
const themes = ['graphite', 'paper', 'carbon', 'midnight'];
const views = ['home', 'gpu', 'cpu', 'battery', 'thermals', 'pcmark', 'gpu-database', 'cpu-database', 'compare', 'full'];
const themeButtons = themes.map(theme => Object.assign(node(theme), { dataset: { theme } }));
const viewButtons = views.map(view => Object.assign(node(view), { dataset: { view } }));
const listeners = {};
const document = {
  documentElement: node('html'), activeElement: node('show-comparison'),
  hidden: false, getElementById: node, querySelector: () => node('app'),
  querySelectorAll(selector) {
    return selector === '.themes button' ? themeButtons : selector === '[data-view]' ? viewButtons : [];
  },
  addEventListener(name, callback) { (listeners[name] ||= []).push(callback); }
};
const motion = { matches: false, addEventListener() {} };
const timers = new Map(); let timerId = 0;
const timeouts = new Map();
const location = { hash: '' };
const context = vm.createContext({
  document, location, URLSearchParams,
  window: { matchMedia: () => motion, addEventListener() {} },
  history: { replaceState(a, b, hash) { location.hash = hash; } },
  setInterval(callback) { timers.set(++timerId, callback); return timerId; },
  clearInterval(id) { timers.delete(id); },
  setTimeout(callback, delay) { assert.equal(delay, 180); timeouts.set(++timerId, callback); return timerId; },
  clearTimeout(id) { timeouts.delete(id); }
});
const run = code => vm.runInContext(code, context);
run(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert.equal(node('app').dataset.view, 'home');
assert.equal(run('D.length'), configurationCount);
if (production) {
  assert.equal(run('number(null)'), '');
  assert.equal(run('number(undefined)'), '');
  assert.equal(run('number(0)'), '0');
  assert.equal(run('number("73 / 85")'), '73 / 85');
  assert.equal(run('metricKeys.has("cbR26GPU")'), true);
  assert.equal(run('D.find(l=>l.cbR26S!==null).cbR26S'), 601);
  assert.equal(run('D.find(l=>l.cbR26GPU!==null).cbR26GPU'), 37732);
}
assert.equal(timers.size, 1);
assert(!/undefined|NaN|Infinity/.test(node('winners').innerHTML));
for (const theme of themes) for (const view of views) {
  location.hash = '#' + theme + '/' + view; run('render()');
  assert.equal(node('app').dataset.view, view);
  assert.equal(node('app').dataset.theme, theme);
  assert.equal(node('home-panel').hidden, view !== 'home');
  assert.equal(timers.size, view === 'home' ? 1 : 0);
  if (view !== 'home') assert(!/undefined|NaN|Infinity|\[object Object\]/.test(node('results-panel').innerHTML));
  assert.equal(node('selection-tray').hidden, view !== 'compare');
  if (view !== 'compare') {
    assert(!node('results-panel').innerHTML.includes('data-select='));
    assert.equal(node('selection-tray').innerHTML, '');
  }
}
location.hash = '#graphite/compare'; run('render()');
for (let i = 0; i < 7; i++) run('toggleSelection(' + i + ')');
assert.equal(run('selected.size'), 6);
assert(node('demo-status').textContent.includes('limited to 6'));
run('toggleSelection(0)'); run('toggleSelection(6)');
assert.equal(run('selected.size'), 6);
assert(run('selected.has(6)'));
run('toggleSelection(-1)'); run('toggleSelection(9999)');
assert.equal(run('selected.size'), 6);
run("location.hash=stateHash('gpu'); render()");
assert.equal(run('selected.size'), 6);
assert(!location.hash.includes('compare='));
run('toggleSelection(6)');
assert.equal(run('selected.size'), 6, 'Selection cannot be changed outside Compare');
run("brand='Acer';query='no matching laptop anywhere';renderResults()");
assert.equal(run('getFiltered().length'), 0);
assert.equal(run('selected.size'), 6);
assert(node('results-panel').innerHTML.includes('No recorded results'));
run("location.hash=stateHash('compare');render()");
assert(!node('results-panel').innerHTML.includes('Selected laptop comparison'));
assert(node('results-panel').innerHTML.includes('No configurations match'));
assert(node('selection-tray').innerHTML.includes('Show Comparison'));
run('openComparison()');
assert(node('compare-dialog').open);
assert(node('compare-dialog-content').innerHTML.includes('Selected laptop comparison'));
assert(!node('compare-dialog-content').innerHTML.includes('data-select='));
assert(document.documentElement.classList.contains('comparison-open'));
run('closeComparison()');
assert(node('compare-dialog').open, 'Modal remains open during exit animation');
assert.equal(timeouts.size, 1);
[...timeouts.values()][0]();
assert(!node('compare-dialog').open);
assert.equal(timeouts.size, 0);
assert.equal(run('selected.size'), 6);
assert.equal(node('compare-dialog-content').innerHTML, '');
assert(!document.documentElement.classList.contains('comparison-open'));

const savedSelection = run('JSON.stringify([...selected])');
run('selected.clear();selected.add(0);openComparison()');
assert(!node('compare-dialog').open, 'At least two laptops are required');
run('selected.add(1);openComparison()');
assert(node('compare-dialog').open);
let prevented = false;
node('compare-dialog').listeners.cancel({ preventDefault() { prevented = true; } });
assert(prevented);
[...timeouts.values()][0]();
assert(!node('compare-dialog').open, 'Escape closes the modal after animation');
run('openComparison()');
motion.matches = true;
run('closeComparison()');
assert(!node('compare-dialog').open);
assert.equal(timeouts.size, 0, 'Reduced motion skips the exit animation');
motion.matches = false;
run('openComparison();closeComparison();');
assert.equal(timeouts.size, 1);
location.hash = '#graphite/gpu'; run('render()');
assert(!node('compare-dialog').open);
assert.equal(timeouts.size, 0, 'Navigation clears a pending close animation');
run('openComparison()');
assert(!node('compare-dialog').open, 'Comparison modal cannot open in other categories');
run('selected.clear();'+JSON.parse(savedSelection).map(id=>'selected.add('+id+');').join(''));

location.hash = '#graphite/full?page=999&sort=battery&dir=asc'; run('render()');
assert.equal(run('page'), Math.ceil(configurationCount / 15) - 1);
assert(node('results-panel').innerHTML.includes('Page '+Math.ceil(configurationCount / 15)+' of '+Math.ceil(configurationCount / 15)));
assert(node('results-panel').innerHTML.includes('aria-sort="ascending"'));
assert(run('compareNumbers({id:1,battery:null},{id:2,battery:0},"battery",1)') > 0);
assert(run('compareNumbers({id:1,battery:null},{id:2,battery:0},"battery",-1)') > 0);
assert(run('compareNumbers({id:1,battery:0},{id:2,battery:1},"battery",1)') < 0);
location.hash = '#midnight/thermals'; run('render()');
let thermal = node('results-panel').innerHTML;
assert(thermal.includes('Full Load'));
assert(thermal.includes('CPU temperature'));
assert.equal((thermal.match(/<tbody>/g) || []).length, 1);
assert.equal((thermal.match(/scope="row"/g) || []).length, run('D.filter(l=>["cpuIdle","cpuLoad"].some(k=>Number.isFinite(l[k]))).length'));
function clickDataset(dataset) {
  const button = { dataset, disabled: false, hasAttribute: () => false };
  for (const callback of listeners.click) callback({ target: { closest: () => button } });
}
clickDataset({ thermal: 'gpu' });
thermal = node('results-panel').innerHTML;
assert(thermal.includes('GPU temperature'));
assert(thermal.includes('45°C'));
assert(thermal.includes('76°C'));
assert(location.hash.includes('thermal=gpu'));
assert.equal((thermal.match(/scope="row"/g) || []).length, run('D.filter(l=>["gpuIdle","gpuLoad"].some(k=>Number.isFinite(l[k]))).length'));

assert.equal(run('componentInfo({spec:"Core Ultra 9 275HX+ RTX 5080 175W"}).cpu'), 'Core Ultra 9 275HX');
assert.equal(run('componentInfo({spec:"Ryzen AI Max+ 395 + RX 8060S 55W"}).cpu'), 'Ryzen AI Max+ 395');
assert.equal(run('componentInfo({spec:"Ryzen AI Max+ 395 + RX 8060S 55W"}).gpu'), 'RX 8060S');
assert.equal(run('componentInfo({spec:"Ryzen AI 9 465 + RTX 5060 TGP 100W"}).power'), 100);
assert.equal(run('componentInfo({spec:"i5-12450HX + RTX 3050 6GB 95W"}).gpu'), 'RTX 3050 6GB');
assert.equal(run('componentInfo({spec:"Core 5 210H + 5050 75W"}).gpu'), '5050');
assert.equal(run('componentInfo({spec:"Unknown"}).power'), null);
assert.equal(run('relativeResult(250,100)'), 250);
assert.equal(run('relativeResult(250,0)'), null);
assert.equal(run('relativeResult(null,100)'), null);
location.hash = '#midnight/gpu-database?component=RTX+5060&power=115'; run('render()');
assert.equal(run('metric'), 'tsGfx');
assert(run('getDatabaseRows(getFiltered()).length') > 0);
assert(run('getDatabaseRows(getFiltered()).every(l=>componentInfo(l).gpu==="RTX 5060"&&componentInfo(l).power===115)'));
assert(node('results-panel').innerHTML.includes('GPU Power'));
assert.equal(node('results-panel').innerHTML.includes('100% · Base'), !production && demoFile !== 'benchmark-agentvet-demo.html');
assert(!node('results-panel').innerHTML.includes('data-select='));
location.hash = '#graphite/cpu-database?component=Core+Ultra+9+275HX'; run('render()');
assert.equal(run('metric'), 'cbR23M');
assert(run('getDatabaseRows(getFiltered()).every(l=>componentInfo(l).cpu==="Core Ultra 9 275HX")'));
assert(!node('results-panel').innerHTML.includes('GPU Power'));
location.hash = '#graphite/gpu-database?component=RTX+5090&power=55'; run('render()');
assert(node('results-panel').innerHTML.includes('No configurations match'));
assert.equal(run('dbBaseline'), null);
location.hash = '#graphite/spec'; run('render()');
assert.equal(node('app').dataset.view, 'gpu-database');
location.hash = '#graphite/full?year=1900&series=Unknown'; run('render()');
assert.equal(run('getFiltered().length'), configurationCount);
assert(!location.hash.includes('year='));
assert(!location.hash.includes('series='));
location.hash = '#unknown/missing?compare=0,0,-1,999,1,2,3,4,5,6,7&sort=bad&brand=bad'; run('render()');
assert.equal(node('app').dataset.theme, 'graphite');
assert.equal(node('app').dataset.view, 'home');
assert.equal(run('selected.size'), 6);
assert.equal(run('sortKey'), 'timeSpy');
assert.equal(run('brand'), 'all');
assert.equal(run('escapeText("<img src=x onerror=alert(1)>")'), '&lt;img src=x onerror=alert(1)&gt;');
const initial = run('featuredIndex');
run('stepFeatured(-1)'); run('stepFeatured(1)'); assert.equal(run('featuredIndex'), initial);
node('pause-rotation').listeners.click(); assert.equal(timers.size, 0);
node('pause-rotation').listeners.click(); assert.equal(timers.size, 1);
motion.matches = true; run('syncRotation()'); assert.equal(timers.size, 0);
motion.matches = false;
node('showcase').listeners.focusin(); assert.equal(timers.size, 0);
node('showcase').listeners.focusout({ relatedTarget: null }); assert.equal(timers.size, 1);
document.hidden = true; run('syncRotation()'); assert.equal(timers.size, 0);

const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8'));
if (production) assert.equal(run('D.length'), data.filter(l => typeof l.brand === 'string' && typeof l.model === 'string' && typeof l.spec === 'string' && Number.isInteger(l.year)).length);
assert(!/[\u0e00-\u0e7f]|\p{Extended_Pictographic}/u.test(html));
assert(!/<script[^>]+src=|<link[^>]+href=/.test(html));
assert(!html.includes('id="year-filter"'));
assert(!html.includes('id="series-filter"'));
assert(!html.includes('id="dataset-count"'));
assert(!html.includes('LAPTOP TESTS / 2024–2026'));
assert(!html.includes('data-view="spec"'));
assert(!/\.app\[data-view=home\] \.navigation(?: button)?\{/.test(html));
assert(html.includes('.app[data-theme] .workspace{display:grid;grid-template-columns:160px minmax(0,1fr)'));
assert(html.includes('grid-template-columns:104px minmax(0,1fr)'));
if (demoFile === 'benchmark-agentvet-demo.html' || production) {
  const photoSources = JSON.parse(fs.readFileSync(path.join(__dirname, 'assets/laptops/sources.json'), 'utf8'));
  assert.equal(photoSources.length, 44);
  assert.equal(run('featuredPhotos.length'), photoSources.length);
  for (const expected of photoSources) {
    const expression = 'samples.findIndex(l=>l.brand===' + JSON.stringify(expected.brand) + '&&l.model===' + JSON.stringify(expected.model) + '&&l.year===' + expected.year + ')';
    const index = run(expression);
    assert(index >= 0);
    run('featuredIndex=' + index + ';renderFeatured()');
    const photo = run('featuredPhotos.find(p=>p.brand===samples[featuredIndex].brand&&p.model===samples[featuredIndex].model&&p.year===samples[featuredIndex].year)');
    assert(photo, 'Every carousel configuration has a matching product image');
    assert.equal(node('featured-photo').src, photo.src);
    assert.equal(node('featured-photo').hidden, false);
    assert(node('featured-photo').alt.includes(photo.model));
    assert.equal(node('featured-image-source').href, photo.page);
    const source = photoSources.find(p=>p.brand===photo.brand&&p.model===photo.model&&p.year===photo.year);
    const embedded = Buffer.from(photo.src.split(',')[1], 'base64');
    if (!production) {
      const local = fs.readFileSync(path.join(__dirname, 'assets/laptops', source.file));
      assert(embedded.equals(local), 'Embedded image matches the downloaded source asset');
    }
    assert.equal(require('crypto').createHash('sha256').update(embedded).digest('hex'), source.sha256);
    assert(photo.src.startsWith('data:' + source.mime + ';base64,'));
    assert.equal(photo.width, source.width);
    assert.equal(photo.height, source.height);
    if (source.mime === 'image/png') assert.equal(embedded.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    else if (source.mime === 'image/jpeg') assert.equal(embedded.subarray(0, 3).toString('hex'), 'ffd8ff');
    else if (source.mime === 'image/webp') assert.equal(embedded.subarray(8, 12).toString(), 'WEBP');
    else assert.fail('Unsupported image format: ' + source.mime);
  }
  node('featured-photo').listeners.error();
  assert(node('featured-photo').hidden);
  assert.equal(node('featured-image-source').textContent, 'Product image unavailable');
  run('renderFeatured()');
  assert(!node('featured-photo').hidden);
  assert(!html.includes('CONCEPT ILLUSTRATION / NOT MODEL PHOTOGRAPHY'));
  assert.equal(run('samples.length'), run('D.length'));
  assert.equal(run('new Set(samples.map(l=>l.id)).size'), run('D.length'));
  const sourceIds = run('JSON.stringify(D.map(l=>l.id))');
  const shuffledIds = run('JSON.stringify(shuffleConfigurations(D).map(l=>l.id).sort((a,b)=>a-b))');
  assert.equal(shuffledIds, sourceIds, 'Shuffling must preserve every configuration');
  assert.equal(run('JSON.stringify(D.map(l=>l.id))'), sourceIds, 'Shuffling does not mutate source data');
  run('featuredIndex=0;renderFeatured()');
  const roundIds = [];
  for (let i = 0; i < run('D.length'); i++) {
    roundIds.push(run('samples[featuredIndex].id'));
    assert.equal(node('featured-photo').hidden, !run('featuredPhotos.some(p=>p.brand===samples[featuredIndex].brand&&p.model===samples[featuredIndex].model&&p.year===samples[featuredIndex].year)'), 'Mapped images render; new unmapped models show an explicit placeholder');
    if (!node('featured-photo').hidden) assert(!String(node('featured-photo').src).includes('undefined'));
    run('stepFeatured(1,false)');
  }
  assert.equal(new Set(roundIds).size, run('D.length'));
  assert.notEqual(run('samples[featuredIndex].id'), roundIds.at(-1), 'Cycle boundary must not repeat the last model');
  const firstOfNextRound = run('samples[featuredIndex].id');
  run('stepFeatured(-1,false)');
  assert.equal(run('samples[featuredIndex].id'), roundIds.at(-1), 'Previous crosses into the prior shuffled round');
  run('stepFeatured(1,false)');
  assert.equal(run('samples[featuredIndex].id'), firstOfNextRound);
  const missingPhotoIndex = run('samples.findIndex(l=>!featuredPhotos.some(p=>p.brand===l.brand&&p.model===l.model&&p.year===l.year))');
  if (!production) assert.equal(missingPhotoIndex, -1, 'All demo configurations must have photos');
  run('var savedPhotoSample=samples[featuredIndex];samples[featuredIndex]={...savedPhotoSample,model:"Unmapped test model"};renderFeatured()');
  assert(node('featured-photo').hidden);
  assert(!node('featured-photo-placeholder').hidden);
  assert.equal(node('photo-placeholder-model').textContent, run('samples[featuredIndex].model'));
  run('samples[featuredIndex]=savedPhotoSample;renderFeatured()');
  assert(html.indexOf('class="landing-search"') < html.indexOf('class="showcase"'));
  assert(html.indexOf('class="showcase"') < html.indexOf('class="winner-heading"'));
  assert(!html.includes('<nav class="themes"'));
  assert(html.includes('NotebookSPEC / Test Results'));
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.equal(html.includes('benchmark-interactive-demo.html'), !production);
  let prevented = false;
  node('landing-search').value = '  RTX 5060  ';
  node('landing-search-form').listeners.submit({ preventDefault() { prevented = true; } });
  assert(prevented);
  assert(location.hash.includes('/gpu?'));
  run('render()');
  assert.equal(run('query'), 'RTX 5060');
  assert.equal(run('brand'), 'all');
  assert(run('getFiltered().length') > 0);
  assert(run('getFiltered().every(l=>l.spec.includes("RTX 5060"))'));

  location.hash = '#graphite/gpu-database'; run('render()');
  const nextBaseline = run('ranked(getFiltered(),metric).find(l=>l.id!==dbBaseline&&l[metric]>0).id');
  const metricSelect = node('metric-filter'); metricSelect.parent = node('results-panel');
  document.activeElement = metricSelect;
  const focusBefore = metricSelect.focusCount;
  const scrollArea = { scrollLeft: 180, scrollTop: 70 };
  node('results-panel').childMatches['.table-wrap,.rank-list'] = [scrollArea];
  run('setBaseline(' + nextBaseline + ')');
  assert.equal(run('dbBaseline'), nextBaseline);
  assert(location.hash.includes('baseline=' + nextBaseline));
  assert(node('results-panel').innerHTML.includes('baseline-row'));
  assert(node('results-panel').innerHTML.includes('Set as Baseline'));
  assert(metricSelect.focusCount > focusBefore, 'Dropdown focus is restored after repaint');
  assert.equal(scrollArea.scrollLeft, 180);
  assert.equal(scrollArea.scrollTop, 70);
  run('setBaseline(-1)'); assert.equal(run('dbBaseline'), nextBaseline);
  run('setBaseline(9999)'); assert.equal(run('dbBaseline'), nextBaseline);
  delete node('results-panel').childMatches['.table-wrap,.rank-list'];
  metricSelect.parent = null;

  location.hash = '#graphite/compare?compare=0,1,2,3,4,5'; run('render()');
  assert(run('buttonFor(D[6])').includes('disabled'));
  assert(!run('buttonFor(D[0])').includes(' disabled'));
  assert(node('results-panel').innerHTML.includes('picker-card is-selected'));
  run('toggleSelection(0)');
  assert(!run('buttonFor(D[6])').includes('disabled'));
  run('openComparison()');
  assert(node('compare-dialog-content').innerHTML.includes('comparison-group-cpu'));
  assert(html.includes('data-jump-comparison="cpu"'));
  const header = { getBoundingClientRect: () => ({ height: 80 }) };
  const popupScroller = {
    scrollTop: 40, querySelector: () => header,
    getBoundingClientRect: () => ({ top: 100 }),
    scrollTo(value) { this.lastScroll = value; }
  };
  node('compare-dialog-content').childMatches['.table-wrap'] = [popupScroller];
  node('comparison-group-cpu').getBoundingClientRect = () => ({ top: 500 });
  run("jumpComparison('cpu')");
  assert.equal(popupScroller.lastScroll.top, 360);
  assert.equal(popupScroller.lastScroll.behavior, 'smooth');
  motion.matches = true;
  run("jumpComparison('all')");
  assert.equal(popupScroller.lastScroll.top, 0);
  assert.equal(popupScroller.lastScroll.behavior, 'auto');
  run('closeComparison(false)');
  delete node('compare-dialog-content').childMatches['.table-wrap'];
  motion.matches = false;

  const bar = {
    dataset: { barKey: 'test-score' }, value: '75%', calls: [],
    style: { getPropertyValue() { return bar.value; } },
    animate(frames, options) { this.calls.push({ frames, options }); }
  };
  node('test-bars').childMatches['[data-bar-key]'] = [bar];
  document.activeElement = node('test-idle');
  run("animateBars(document.getElementById('test-bars'))");
  assert.equal(bar.calls[0].frames[0].width, '0%');
  assert.equal(bar.calls[0].frames[1].width, '75%');
  assert.equal(bar.calls[0].options.duration, 300);
  bar.value = '50%';
  run("animateBars(document.getElementById('test-bars'))");
  assert.equal(bar.calls[1].frames[0].width, '75%');
  motion.matches = true; bar.value = '25%';
  run("animateBars(document.getElementById('test-bars'))");
  assert.equal(bar.calls.length, 2, 'Reduced motion skips bar animation');
  motion.matches = false; document.activeElement = node('demo-search'); bar.value = '30%';
  run("animateBars(document.getElementById('test-bars'))");
  assert.equal(bar.calls.length, 2, 'Typing does not repeatedly animate results');
  document.activeElement = node('test-idle');
  location.hash = '#graphite/gpu'; run('render()');
  const sectionCalls = node('results-panel').animationCalls.length;
  run('renderResults()');
  assert.equal(node('results-panel').animationCalls.length, sectionCalls, 'Filters do not replay the page entrance');
  assert(html.includes('min-width:110px;max-width:110px'));
  for (const databaseView of ['gpu-database', 'cpu-database']) {
    location.hash = '#graphite/' + databaseView; run('render()');
    assert.equal(run('dbBaseline'), null, 'Opening a database never selects an automatic baseline');
    assert(!node('results-panel').innerHTML.includes('class="baseline-row"'));
    const eligibleId = run('ranked(getFiltered(),metric).filter(l=>l[metric]>0).at(-1).id');
    run('setBaseline(' + eligibleId + ');page=2;renderResults()');
    const body = node('results-panel').innerHTML.match(/<tbody>([\s\S]*?)<\/tbody>/)[1];
    assert(body.startsWith('<tr data-config-id="' + eligibleId + '" class="baseline-row">'));
    assert.equal((body.match(/class="baseline-row"/g) || []).length, 1);
    const rowIds = [...body.matchAll(/data-config-id="(\d+)"/g)].map(m=>m[1]);
    assert.equal(new Set(rowIds).size, rowIds.length, 'Pinned baseline is never duplicated on the page');
    const baselineModel = run('componentInfo(D.find(l=>l.id===dbBaseline))[currentView==="gpu-database"?"gpu":"cpu"]');
    const otherModel = run('D.map(l=>componentInfo(l)[currentView==="gpu-database"?"gpu":"cpu"]).find(m=>m!==' + JSON.stringify(baselineModel) + ')');
    for (const change of listeners.change) change({ target: { id: 'db-component', value: otherModel } });
    assert.equal(run('dbBaseline'), eligibleId, 'Changing component keeps the chosen baseline');
    if (databaseView === 'gpu-database') {
      for (const change of listeners.change) change({ target: { id: 'db-power', value: '55' } });
      assert.equal(run('dbBaseline'), eligibleId, 'Changing GPU power keeps the chosen baseline');
    }
    run('brand="Nonmatching brand";query="No matching laptop";renderResults();saveState()');
    assert.equal(run('dbBaseline'), eligibleId);
    assert(node('results-panel').innerHTML.includes('data-config-id="' + eligibleId + '" class="baseline-row"'));
    run('render()');
    assert.equal(run('dbBaseline'), eligibleId, 'Reloading a filtered URL preserves the chosen baseline');
    for (const change of listeners.change) change({ target: { id: 'metric-filter', value: run('optionsFor(currentView)[1][1]') } });
    assert.equal(run('dbBaseline'), eligibleId, 'Changing test keeps the chosen configuration');
    const baselineButton = { disabled: false, dataset: { baseline: String(eligibleId) }, hasAttribute: () => false };
    for (const click of listeners.click) click({ target: { closest: () => baselineButton } });
    assert.equal(run('dbBaseline'), null, 'Clicking the selected Baseline cancels it even outside filters');
    assert(!location.hash.includes('baseline='));
    assert(!node('results-panel').innerHTML.includes('class="baseline-row"'));
    run('brand="all";query="";dbComponent="all";dbPower="all";renderResults()');
    assert.equal(run('dbBaseline'), null, 'Clearing filters does not select another baseline');
  }
  const tableStyle = {};
  const testHeader = { getBoundingClientRect: () => ({ height: 96 }) };
  const testTable = { querySelector: () => testHeader, style: { setProperty(k, v) { tableStyle[k] = v; } } };
  node('results-panel').childMatches['.database-table'] = [testTable];
  run('updateDatabasePinning()');
  assert.equal(tableStyle['--database-header-height'], '96px');
  delete node('results-panel').childMatches['.database-table'];
  assert(html.includes('top:var(--database-header-height,80px)'));
  for (const width of [320, 360, 390, 430]) {
    const availableContent = width - 24 - 104 - 14;
    assert(availableContent > 110, 'Sticky column must leave score space at width ' + width);
  }
  const oldQuery = run('query');
  node('demo-search').value = 'RTX 5090';
  node('demo-search').listeners.input({ isComposing: true });
  assert.equal(run('query'), oldQuery);
  node('demo-search').listeners.compositionend();
  assert.equal(run('query'), 'RTX 5090');
  const brandButton = node('brand-ASUS');
  brandButton.dataset.brand = 'ASUS';
  document.activeElement = brandButton;
  const brandFocusBefore = brandButton.focusCount;
  location.hash = '#graphite/gpu?brand=ASUS'; run('render()');
  assert(brandButton.focusCount > brandFocusBefore, 'Brand filter focus survives regeneration');
}
console.log('PASS: comparison modal selection gating, table rendering, animated close, Escape, reduced motion, navigation cleanup and preserved selection; 40 theme/routes and existing database, thermal, filtering and carousel checks.');
