const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { loadApp } = require('./simulation-harness.cjs');

async function viewer({ inline = false, resultsAvailable = true } = {}) {
  const elements = new Map();
  class Element {
    constructor(attributes = {}) { this.attributes = attributes; this.checked = true; this.style = {}; this.listeners = {}; this.classList = { toggle() {} }; }
    addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); }
    getAttribute(name) { return this.attributes[name]; }
    appendChild() {}
    closest() { return null; }
    fire(type) { for (const fn of this.listeners[type] || []) fn({ target: this, stopPropagation() {} }); }
  }
  const element = (selector, attributes) => {
    if (!elements.has(selector)) elements.set(selector, new Element(attributes));
    return elements.get(selector);
  };
  const selectors = {};
  for (const attribute of ['data-section-card', 'data-section-toggle', 'data-focus-section']) {
    selectors[`[${attribute}]`] = [0, 1].map(index => element(`[${attribute}="${index}"]`, { [attribute]: String(index) }));
  }
  selectors['[data-section-view]'] = [0, 1].flatMap(index => ['original', 'analysis'].map(view => element(
    `[data-section-view="${view}"][data-section-view-index="${index}"]`, { 'data-section-view': view, 'data-section-view-index': String(index) }
  )));
  class LatLng { constructor(lat, lng) { this.lat = lat; this.lng = lng; } }
  class Bounds {
    constructor() { this.points = []; }
    extend(point) { this.points.push(point); }
    isEmpty() { return !this.points.length; }
  }
  class MapObject {
    constructor(options) { this.options = options; this.map = options.map || null; }
    setMap(map) { this.map = map; }
    getMap() { return this.map; }
    setOptions(options) { Object.assign(this.options, options); }
  }
  class FakeMap {
    constructor() { this.fitted = null; }
    getBounds() { throw new Error('must not reuse viewport bounds'); }
    setBounds(bounds) { this.fitted = bounds; }
  }
  const coordinates = [0, 1, 2].map(index => ({lat:37.55 + index * .001, lng:127}));
  const sections = [0, 1].map(index => ({
    sectionIndex: index + 1, originalCoordinates: coordinates.slice(index, index + 2),
    originalCoordinateGroups: [coordinates.slice(index, index + 2)], analysisCoordinates: coordinates.slice(index, index + 2),
    stops: coordinates.slice(index, index + 2).map((point, i) => ({ ...point, name: `stop${index + i}` })),
    originalDistanceMeters: 111, analysisDistanceMeters: 111, analysisDriveSeconds: 30, totalSeconds: 56,
  }));
  const payload = { reportId:'existing-report', sections, originalPath: coordinates, analysisPath: coordinates, routeName: 'test' };
  const app = loadApp({ config: { appKey:'test' }, getRouteTimeSimulationMapWindowPayload: () => payload });
  const html = app.buildRouteTimeSimulationMapWindowHtml('test', 'test', { researchProfile: {pathMode:'drawn'}, departureTime:'202609080700' });
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  const document = {
    getElementById: id => element(`#${id}`),
    querySelector: selector => element(selector),
    querySelectorAll: selector => selectors[selector] || [],
    createElement: () => new Element(),
    head: { appendChild(script) { script.onload(); } },
  };
  const openedReports = [];
  let closes = 0;
  const host = { __wonderLinxRouteTime: { showResults(reportId) {
    openedReports.push(reportId);
    return resultsAvailable;
  } } };
  const context = vm.createContext({ document, console, setTimeout, window: {
    addEventListener() {}, setTimeout,
    opener: inline ? null : host, parent: inline ? host : null, frameElement: inline ? {} : null,
    close() { closes++; },
    kakao: {maps: { LatLng, LatLngBounds: Bounds, Map: FakeMap, Polyline: MapObject, CustomOverlay: MapObject,
      event: {addListener() {}}, load(callback) { callback(); } }},
  }});
  vm.runInContext(script, context);
  await new Promise(resolve => setImmediate(resolve));
  return {
    context, payload,
    openedReports, closeCount: () => closes,
    run: code => vm.runInContext(code, context),
    toggle(id, checked) { const target = element(`#${id}`); target.checked = checked; target.fire('change'); },
    section(index, checked) { const target = selectors['[data-section-toggle]'][index]; target.checked = checked; target.fire('change'); },
    click(selector) { element(selector).fire('click'); },
    checked: id => element(`#${id}`).checked,
  };
}

test('all 32 source/master/section checkbox combinations match actual map objects', async () => {
  const v = await viewer();
  for (let mask = 0; mask < 32; mask++) {
    const [original, analysis, master, first, second] = [0,1,2,3,4].map(bit => Boolean(mask & (1 << bit)));
    v.section(0, first); v.section(1, second);
    v.toggle('toggle-sections', master);
    v.toggle('toggle-original-path', original); v.toggle('toggle-analysis-path', analysis);
    assert.equal(v.run('!!originalPolyline.getMap()'), original && !master);
    assert.equal(v.run('fullAnalysisPolylines.some(line => line.getMap())'), analysis && !master);
    for (let i = 0; i < 2; i++) {
      const selected = [first, second][i];
      assert.equal(v.run(`!!originalSectionPolylines[${i}][0].getMap()`), original && master && selected);
      assert.equal(v.run(`!!analysisSectionPolylines[${i}][0].getMap()`), analysis && master && selected);
      assert.equal(v.run(`!!analysisDirectionOverlays[${i}][0].getMap()`), analysis && (!master || selected));
      assert.equal(v.run(`!!stopMarkers[${i}][0].getMap()`), (original || analysis) && master && selected);
      assert.equal(v.run(`!!sectionLabels[${i}].getMap()`), (original || analysis) && master && selected);
    }
  }
});

test('checking a second section leaves single-section focus and displays both selections', async () => {
  const v = await viewer();
  v.run('focusSection(0)');
  assert.equal(v.run('!!analysisSectionPolylines[1][0].getMap()'), false);
  v.section(1, true);
  assert.equal(v.run('activeSectionIndex'), -1);
  assert.equal(v.run('!!analysisSectionPolylines[1][0].getMap()'), true);
});

test('focus enables an unchecked target; source changes exit original-only view', async () => {
  const v = await viewer();
  v.section(1, false); v.toggle('toggle-sections', false);
  v.run('focusSection(1, "original")');
  assert.equal(v.run('sectionVisible[1]'), true);
  assert.equal(v.checked('toggle-sections'), true);
  assert.equal(v.run('!!analysisSectionPolylines[1][0].getMap()'), false);
  v.toggle('toggle-analysis-path', true);
  assert.equal(v.run('!!analysisSectionPolylines[1][0].getMap()'), true);
  v.click('#show-selected-sections');
  assert.equal(v.run('activeSectionIndex'), -1);
});

test('refresh and late rendering preserve disabled source layers', async () => {
  const v = await viewer();
  v.toggle('toggle-original-path', false);
  v.toggle('toggle-analysis-path', false);
  v.run('refreshPayload(payload)');
  assert.equal(v.run('!!originalPolyline.getMap() || fullAnalysisPolylines.some(line => line.getMap())'), false);
  assert.equal(v.run('stopMarkers.flat().some(item => item.getMap())'), false);
  v.toggle('toggle-analysis-path', true);
  assert.equal(v.run('!!analysisSectionPolylines[0][0].getMap()'), true);
});

test('initial bounds and focused bounds only contain route geometry', async () => {
  const v = await viewer();
  assert.ok(v.run('map.fitted.points.every(point => point.lat >= 37.55 && point.lat <= 37.552)'));
  v.run('focusSection(0)');
  assert.ok(v.run('map.fitted.points.every(point => point.lat <= 37.551)'));
});

test('arrows are spaced by distance, cover short paths and distinguish opposite directions', async () => {
  const v = await viewer();
  const north = v.run('buildDirectionArrowOverlays([{lat:37,lng:127},{lat:37,lng:127},{lat:37.001,lng:127}])');
  const east = v.run('buildDirectionArrowOverlays([{lat:37,lng:127},{lat:37,lng:127.001}])');
  const west = v.run('buildDirectionArrowOverlays([{lat:37,lng:127.001},{lat:37,lng:127}])');
  assert.equal(north.length, 1);
  assert.equal(north[0].options.position.lat, 37.0005);
  assert.equal(east[0].options.position.lng, west[0].options.position.lng);
  assert.match(north[0].options.content, /rotate\(0deg\)/);
  assert.match(east[0].options.content, /rotate\(90deg\) translateX\(9px\)/);
  assert.match(west[0].options.content, /rotate\(-90deg\) translateX\(9px\)/);
  assert.equal(v.run('buildDirectionArrowOverlays([{lat:37,lng:127},{lat:37.01,lng:127}]).length'), 4);
});

test('return to simulation results reuses the current report in the popup and inline view', async () => {
  const popup = await viewer();
  popup.click('#back-to-simulation-results');
  assert.deepEqual(popup.openedReports, ['existing-report']);
  assert.equal(popup.closeCount(), 1);

  const inline = await viewer({ inline:true });
  inline.click('#back-to-simulation-results');
  assert.deepEqual(inline.openedReports, ['existing-report']);
  assert.equal(inline.closeCount(), 0);

  const unavailable = await viewer({ resultsAvailable:false });
  unavailable.click('#back-to-simulation-results');
  assert.equal(unavailable.closeCount(), 0);
});

const completedReport = {
  id: 'completed-report', options: {}, routes: [], rows: [],
  summary: { routeCount: 1, timeSlotCount: 1, simulationRowCount: 1 },
};

function clickResultsBack(app, inline) {
  const html = app.buildRouteTimeSimulationResultsWindowHtml(completedReport);
  assert.match(html, /실행 콘솔로 돌아가기/);
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const message = { hidden: true };
  let click;
  let closed = false;
  const button = { addEventListener(event, handler) { if (event === 'click') click = handler; } };
  const host = { __wonderLinxRouteTime: { showConsole: app.showRouteTimeSimulationConsole } };
  vm.runInNewContext(script, {
    document: {
      getElementById(id) {
        if (id === 'back-to-simulation-console') return button;
        if (id === 'simulation-console-unavailable') return message;
        return null;
      },
      querySelectorAll: () => [],
    },
    window: {
      parent: inline ? host : null, opener: inline ? null : host, frameElement: inline ? {} : null,
      close() { closed = true; },
    },
  });
  assert.equal(button.hidden, inline);
  click();
  return { closed, unavailable: !message.hidden };
}

test('results back restores the same inline console through map and results navigation', () => {
  let frames = [];
  const title = { textContent: '' };
  const headerBack = { hidden: true };
  const app = loadApp({
    routeTimeInlineWindowMode: '', routeTimeInlineFrameEl: null, routeTimeInlineConsoleFrameEl: null,
    routeTimeConsoleReportId: completedReport.id,
    routeTimeInlineModalTitleEl: title,
    routeTimeInlineModalBackEl: headerBack,
    routeTimeInlineModalEl: { classList: { remove() {} }, setAttribute() {} },
    routeTimeInlineModalBodyEl: {
      replaceChildren(...children) { frames = children; },
      append(frame) { frames.push(frame); },
    },
    document: {
      createElement() {
        const frame = {
          hidden: false, contentWindow: { focus() {} }, setAttribute() {},
          remove() { frames = frames.filter(item => item !== frame); },
        };
        return frame;
      },
    },
    setStatus() {},
  });
  const consoleWindow = app.openRouteTimeInlineWindow('<p>완료</p>', '실행 콘솔', 'console');
  app.routeTimeConsoleWindowRef = consoleWindow;
  consoleWindow.lines = ['시뮬레이션이 완료되었습니다.'];
  consoleWindow.reportId = completedReport.id;
  assert.equal(app.openRouteTimeSimulationResultsWindow(completedReport), true);
  assert.equal(headerBack.hidden, false);
  app.openRouteTimeInlineWindow('<p>경로보기</p>', '경로보기', 'map');
  assert.equal(headerBack.hidden, true);
  assert.equal(app.openRouteTimeSimulationResultsWindow(completedReport), true);
  assert.deepEqual(frames.map(frame => frame.hidden), [true, false]);
  assert.deepEqual(clickResultsBack(app, true), { closed: false, unavailable: false });
  assert.equal(frames.length, 1);
  assert.equal(frames[0].hidden, false);
  assert.equal(frames[0].contentWindow, consoleWindow);
  assert.deepEqual(consoleWindow.lines, ['시뮬레이션이 완료되었습니다.']);
  assert.equal(consoleWindow.reportId, completedReport.id);
  assert.equal(title.textContent, '실행 콘솔');
  assert.equal(app.routeTimeInlineWindowMode, 'console');
  assert.equal(headerBack.hidden, true);
  assert.equal(app.openRouteTimeSimulationResultsWindow(completedReport), true);
});

test('results back focuses the matching console popup and keeps results open if it is gone', () => {
  let focuses = 0;
  const consoleWindow = { closed: false, focus() { focuses++; } };
  const app = loadApp({
    routeTimeInlineWindowMode: '', routeTimeInlineConsoleFrameEl: null,
    routeTimeConsoleWindowRef: consoleWindow, routeTimeConsoleReportId: completedReport.id,
  });
  assert.deepEqual(clickResultsBack(app, false), { closed: true, unavailable: false });
  assert.equal(focuses, 1);
  assert.equal(app.showRouteTimeSimulationConsole('another-report'), false);
  consoleWindow.closed = true;
  assert.deepEqual(clickResultsBack(app, false), { closed: false, unavailable: true });
});
