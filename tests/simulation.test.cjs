const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, readRoutes } = require('./simulation-harness.cjs');
const app = loadApp();
const point = (x, y, name = '') => ({ lat: 37 + y / 111195, lng: 127 + x / (111195 * Math.cos(37 * Math.PI / 180)), name });
const distance = groups => groups.reduce((sum, group) => sum + app.measureCoordinatePathDistance(group), 0);
const close = (actual, expected, tolerance = 1) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

function contextFor(route) {
  return loadApp({
    config: { appKey: 'test-only' },
    getPointsInRoute: () => route.points,
    getPathsInRoute: () => route.paths,
    getOperationalPointsInRoute: () => route.points.filter(stop => !stop.isVirtual),
  });
}

function verifyRoute(route) {
  const a = contextFor(route);
  const options = { pathMode: 'drawn', busDelayPercent: 9, selectedDate: '2026-09-08' };
  const prepared = a.buildRouteTimeSimulationSegments(route.name, options);
  const response = a.buildDrawnRouteTimeSimulationResponse([prepared], [{ label: '07:00', departureTime: '202609080700' }], options);
  const report = a.buildRouteTimeSimulationReport(response, options);
  const row = report.rows[0];
  a.latestRouteTimeSimulationReport = report;
  const payload = a.getRouteTimeSimulationMapWindowPayload(report.id, route.name, row.departureTime);
  assert.equal(row.stopTimeline.length, route.points.filter(stop => !stop.isVirtual).length - 1);
  assert.equal(row.stopTimeline.at(-1).elapsedSeconds, row.totalSeconds);
  assert.equal(row.chunkTimeProfiles.reduce((sum, chunk) => sum + chunk.totalSeconds, 0), row.totalSeconds);
  close(row.distanceMeters, distance(prepared.drawnPathMatch.groups), 1);
  close(a.measureCoordinatePathDistance(payload.analysisPath), row.distanceMeters, 1);
  for (let index = 0; index < row.chunks.length; index++) {
    const chunk = row.chunks[index];
    const section = payload.sections[index];
    close(section.originalDistanceMeters, chunk.distanceMeters);
    close(a.measureCoordinatePathDistance(section.analysisCoordinates), chunk.distanceMeters);
    close(chunk.coordinateGroups.reduce((sum, group) => sum + a.measureCoordinatePathDistance(group), 0), chunk.distanceMeters);
    if (index) {
      const previous = row.chunks[index - 1];
      close(a.distanceInMeters(previous.coordinates.at(-1), chunk.coordinates[0]), 0, 0.01);
      close(previous.stops.at(-1).snappedLat, chunk.stops[0].snappedLat, 1e-10);
    }
  }
  const matches = prepared.drawnPathMatch.matches;
  matches.slice(1).forEach((match, index) => assert.ok(match.measure >= matches[index].measure - 0.001));
  const rawDrive = row.chunks.reduce((sum, chunk) => sum + chunk.driveSeconds, 0);
  assert.equal(row.totalSeconds, rawDrive + Math.round(rawDrive * 0.09) + row.dwellSecondsTotal);
  const html = a.buildRouteTimeSimulationMapWindowHtml(report.id, route.name, row);
  for (const script of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(script[1]);
  const workbook = a.buildRouteTimeSimulationExcelWorkbook(report);
  assert.ok(workbook.includes('path_warnings'));
  row.pathWarnings.forEach(warning => {
    assert.ok(html.includes(a.escapeHtml(warning)));
    assert.ok(workbook.includes(a.escapeSpreadsheetXml(warning)));
  });
  return { row, prepared, payload };
}

test('sparse vertices: two stops on the same long segment use their projections', () => {
  const result = app.matchDrawnRoutePath([point(0, 0), point(2000, 0)], [point(500, 2), point(800, 2)]);
  close(distance(result.groups), 300);
  close(result.matches[0].distanceMeters, 2);
});

test('outbound and return occurrences follow the full itinerary across chunk boundaries', () => {
  const path = [point(0, 0), point(2000, 0), point(2000, 500), point(0, 500), point(0, 10), point(2000, 10)];
  const points = [point(0, 0), point(500, 0), point(1000, 6), point(1500, 0), point(2000, 0), point(2000, 500), point(0, 500), point(0, 10), point(1000, 10), point(2000, 10)];
  const result = verifyRoute({ name: '반복 통과', points, paths: [{ coordinates: path }] });
  assert.equal(result.prepared.drawnPathMatch.matches[2].segmentIndex, 0);
  close(result.row.distanceMeters, app.measureCoordinatePathDistance(path));
});

test('reversed KML geometry preserves stop order and length', () => {
  const result = app.matchDrawnRoutePath([point(2000, 0), point(0, 0)], [point(200, 0), point(800, 0), point(1600, 0)]);
  close(distance(result.groups), 1400);
});

test('real loop is retained even when first and last stops coincide', () => {
  const path = [point(0, 0), point(2000, 0), point(2000, 2000), point(0, 2000), point(0, 0)];
  const result = app.matchDrawnRoutePath(path, [point(0, 0), point(0, 0)]);
  close(distance(result.groups), app.measureCoordinatePathDistance(path));
  assert.ok(result.warnings.some(warning => warning.includes('순환 구간')));
});

test('closed line may start at a different location than the first stop', () => {
  const path = [point(0, 0), point(2000, 0), point(2000, 2000), point(0, 2000), point(0, 0)];
  const stops = [point(1000, 0), point(2000, 1000), point(1000, 2000), point(0, 1000), point(1000, 0)];
  close(distance(app.matchDrawnRoutePath(path, stops).groups), app.measureCoordinatePathDistance(path));
});

test('coincident distinct stops are kept and contribute dwell, not artificial driving distance', () => {
  const points = [point(0, 0, 'A'), point(500, 0, 'B'), point(500, 0, 'C'), point(1000, 0, 'D')];
  const { row } = verifyRoute({ name: '동일 좌표 정류장', points, paths: [{ coordinates: [point(0, 0), point(1000, 0)] }] });
  assert.equal(row.stopTimeline[1].driveSeconds, 0);
  assert.equal(row.dwellSecondsTotal, 3 * 15);
});

test('virtual waypoint preserves geometry without adding a dwell stop', () => {
  const points = [point(0, 0, 'A'), { ...point(300, 0, '가상'), isVirtual: true }, point(600, 0, 'B'), point(1000, 0, 'C')];
  verifyRoute({ name: '가상', points, paths: [{ coordinates: [point(0, 0), point(1000, 0)] }] });
});

test('guidance waypoints are reordered by drawn path position before matching', () => {
  const points = [
    { ...point(0, 0, 'A'), createdOrder: 1 },
    { ...point(1500, 0, '경로유도점 2'), isVirtual: true, createdOrder: 2 },
    { ...point(1000, 0, 'B'), createdOrder: 3 },
    { ...point(500, 0, '경로유도점 1'), isVirtual: true, createdOrder: 4 },
    { ...point(2000, 0, 'C'), createdOrder: 5 },
  ];
  const route = { name: '유도점 순서', points, paths: [{ coordinates: [point(0, 0), point(2000, 0)] }] };
  const prepared = contextFor(route).buildRouteTimeSimulationSegments(route.name, { pathMode: 'drawn' });
  const orderedNames = prepared.segments.flatMap((segment, index) => (
    segment.slice(index ? 1 : 0).map((item) => item.name)
  ));
  assert.equal(orderedNames.join('|'), 'A|경로유도점 1|B|경로유도점 2|C');
  const matchMeasures = prepared.drawnPathMatch.matches.map((item) => item.measure);
  assert.ok(matchMeasures.every((measure, index) => index === 0 || measure >= matchMeasures[index - 1]));

  const verified = verifyRoute(route);
  assert.equal(verified.payload.sections[0].guidancePoints.map((item) => item.name).join('|'), '경로유도점 1|경로유도점 2');
  assert.equal(verified.payload.sections[1].guidancePoints.length, 0);
  assert.equal(verified.payload.sections[1].timelineSegments[0].fromStopName, 'B');

  const kakaoContext = contextFor(route);
  kakaoContext.applyRouteSimulationCorrection = (_name, segment) => segment;
  const kakaoPrepared = kakaoContext.buildRouteTimeSimulationSegments(route.name, { pathMode: 'kakao' });
  const kakaoNames = kakaoPrepared.segments.flatMap((segment, index) => (
    segment.slice(index ? 1 : 0).map((item) => item.name)
  ));
  assert.equal(kakaoNames.join('|'), 'A|경로유도점 1|B|경로유도점 2|C');
});

test('a new guidance point uses the gap between nearby existing guidance points', () => {
  const points = [
    point(0, 0, 'A'),
    { ...point(250, 0, 'guide 1'), isVirtual: true },
    { ...point(650, 0, 'guide 2'), isVirtual: true },
    point(1000, 0, 'B'),
  ];
  const path = [points[3], points[0]];
  assert.equal(app.findGuidancePointInsertion(points, path, point(450, 5)).index, 2);
  assert.match(app.findGuidancePointInsertion(points, path, point(450, 200)).warning, /150m/);
});

test('a saved return-leg guidance point keeps its position in both simulation modes', () => {
  const start = { ...point(0, 0, 'start'), id: 'start' };
  const turn = { ...point(1000, 0, 'turn'), id: 'turn' };
  const terminal = { ...start, name: 'terminal', id: 'terminal' };
  const path = [start, turn, terminal];
  const points = [start, turn, terminal];
  const clicked = point(500, 0, 'return guide');
  assert.equal(app.findGuidancePointInsertion(points, path, clicked).ambiguous, true);
  const { index } = app.findGuidancePointInsertion(points, path, clicked, turn.id);
  assert.equal(index, 2);
  points.splice(index, 0, {
    ...clicked, isVirtual: true,
    extendedData: [{ name: 'guidanceOrderLocked', value: 'true' }],
  });

  const route = { name: '왕복', points, paths: [{ coordinates: path }] };
  const context = contextFor(route);
  context.applyRouteSimulationCorrection = (_name, segment) => segment;
  for (const pathMode of ['drawn', 'kakao']) {
    const prepared = context.buildRouteTimeSimulationSegments(route.name, { pathMode });
    const ordered = prepared.segments.flatMap((segment, index) => segment.slice(index ? 1 : 0));
    assert.equal(ordered.map(item => item.name).join('|'), 'start|turn|return guide|terminal');
    assert.equal(prepared.stopCount, 3);
  }
});

test('Kakao map cards keep both routes on the full request, including guide-only chunks', () => {
  const positions = [0, 300, 450, 500, 600, 1000];
  const names = ['A', 'guide 1', 'guide 2', 'guide 3', 'B', 'C'];
  const points = positions.map((x, index) => ({
    ...point(x, 0, names[index]),
    isVirtual: index >= 1 && index <= 3,
    routeStopIndex: index,
  }));
  const route = { name: 'guide boundaries', points, paths: [{ coordinates: [points[0], points.at(-1)] }] };
  const context = contextFor(route);
  const chunks = [points.slice(0, 2), points.slice(1, 4), points.slice(3)].map((stops, index) => ({
    chunkIndex: index + 1,
    stops,
    coordinates: stops.slice(),
    driveSeconds: 100,
    distanceMeters: positions[stops.at(-1).routeStopIndex] - positions[stops[0].routeStopIndex],
  }));
  const departureTime = '202609080700';
  const report = context.buildRouteTimeSimulationReport({ routes: [{
    routeName: route.name, stopCount: 3, segmentCount: 3,
    simulations: [{ label: '07:00', departureTime, driveSeconds: 300, distanceMeters: 1000, chunks }],
  }] }, { pathMode: 'kakao', busDelayPercent: 0 });
  context.latestRouteTimeSimulationReport = report;

  const { sections } = context.getRouteTimeSimulationMapWindowPayload(report.id, route.name, departureTime);
  assert.equal(sections[1].stops.length, 0);
  assert.equal(sections[1].baseStops.map(stop => stop.name).join('|'), 'guide 1|guide 2|guide 3');
  close(sections[1].originalDistanceMeters, 200);
  close(context.measureCoordinatePathDistance(sections[1].analysisCoordinates), 200);
  assert.deepEqual(sections[2].analysisCoordinates, chunks[2].coordinates);
  assert.equal(sections[2].timelineSegments[0].fromStopName, 'A');
  close(sections[2].originalDistanceMeters, 500);

  const corrected = context.mergeSegmentPointsWithCorrections(chunks[1].stops, [{ name: 'forced', requestedOrder: 999 }]);
  assert.equal(corrected.map(stop => stop.name).join('|'), 'guide 1|guide 2|forced|guide 3');
});

function loadRouteValidationServer(fetch) {
  const serverFile = require.resolve('../server.js');
  const requireFromServer = require('node:module').createRequire(serverFile);
  const source = fs.readFileSync(serverFile, 'utf8').split(/^http\s*\.createServer/m)[0];
  const context = vm.createContext({
    __dirname: path.dirname(serverFile),
    require: name => name === 'fs' ? { existsSync: () => false } : requireFromServer(name),
    process: { env: {} }, fetch, URLSearchParams, AbortSignal,
  }, { name: 'simulation-server' });
  vm.runInContext(source, context);
  return context;
}

function simulateServerResponse(distance, coordinates, resultCode = 0) {
  const vertexes = coordinates.flatMap(({ lng, lat }) => [lng, lat]);
  return { ok: true, json: async () => ({ routes: [{
    result_code: resultCode, result_msg: '길찾기 결과', sections: [{ duration: 120, distance, roads: [{ vertexes }] }],
  }] }) };
}

function simulateServerSections(legs) {
  return { ok: true, json: async () => ({ routes: [{ result_code: 0, sections: legs.map(({ distance, coordinates }) => ({
    duration: 60,
    distance,
    roads: [{ vertexes: coordinates.flatMap(({ lng, lat }) => [lng, lat]) }],
  })) }] }) };
}

async function runRouteValidationServer(fetch) {
  const context = loadRouteValidationServer(fetch);
  const start = point(0, 0);
  const end = point(1000, 0);
  const segment = [start, end].map(value => ({ ...value, candidateCoordinates: [value] }));
  return context.requestKakaoFutureDirectionsSafe(segment, '202609080700', {
    coordinates: [start, end], originLegMeters: 1000, destinationLegMeters: 1000,
  });
}

test('nearby guides keep the requested endpoints and include the final approach', async () => {
  const requests = [];
  const start = point(0, 0);
  const end = point(1000, 0);
  const result = await runRouteValidationServer(async url => {
    const query = new URL(url).searchParams;
    requests.push(query);
    if (requests.length === 1) return simulateServerResponse(21000, [start, point(500, 10000), end]);
    const [lng, lat] = query.get('waypoints').split(',').map(Number);
    const guide = { lat, lng };
    return simulateServerSections([
      { distance:950, coordinates:[start, guide] },
      { distance:50, coordinates:[guide, requests.length === 2 ? point(950, 0) : end] },
    ]);
  });
  assert.equal(result.distanceMeters, 1000);
  assert.equal(result.driveSeconds, 120);
  assert.equal(result.validation.automaticGuideCount, 1);
  assert.equal(result.routeCoordinates.at(-1).lng, end.lng);
  assert.match(result.validation.rejectedReason, /21\.00km/);
  assert.equal(requests.length, 3);
  for (const query of requests.slice(1)) {
    assert.equal(query.get('origin'), requests[0].get('origin'));
    assert.equal(query.get('destination'), requests[0].get('destination'));
    assert.equal(query.get('departure_time'), requests[0].get('departure_time'));
    assert(query.get('waypoints'));
  }
});

test('a Kakao response that stops fifty metres early cannot be used as a full prediction', async () => {
  const result = await runRouteValidationServer(async url => {
    const waypoint = new URL(url).searchParams.get('waypoints');
    const start = point(0, 0);
    const earlyEnd = point(950, 0);
    if (!waypoint) return simulateServerResponse(950, [start, earlyEnd]);
    const [lng, lat] = waypoint.split(',').map(Number);
    const guide = { lat, lng };
    return simulateServerSections([
      { distance:900, coordinates:[start, guide] },
      { distance:50, coordinates:[guide, earlyEnd] },
    ]);
  });
  assert.equal(result.validation.status, 'review');
  assert.match(result.validation.reason, /도착점까지 카카오 경로가 약 50m 비어/);
  assert.equal(result.driveSeconds, undefined);
  assert.equal(result.distanceMeters, undefined);
});

test('a stop-to-stop detour hidden in the total gets a retry with the original direction and a guide', async () => {
  const stops = [point(0, 0, 'A'), point(0, 125, 'B'), point(1100, 125, 'C')]
    .map(stop => ({ ...stop, candidateCoordinates: [stop] }));
  const [start, middle, end] = stops;
  const legs = [[start, middle], [middle, end]];
  const requests = [];
  const server = loadRouteValidationServer(async url => {
    const query = new URL(url).searchParams;
    requests.push(query);
    if (requests.length === 1) return simulateServerSections([
      { distance:600, coordinates:[start, point(100, -100), point(0, -150), start, middle] },
      { distance:1100, coordinates:[middle, end] },
    ]);
    const [guideParam] = query.get('waypoints').split('|');
    const [lng, lat] = guideParam.split(',').map(Number);
    const guide = { lat, lng };
    return simulateServerSections([
      { distance:41, coordinates:[start, guide] },
      { distance:84, coordinates:[guide, middle] },
      { distance:1100, coordinates:[middle, end] },
    ]);
  });
  const reference = server.normalizeSimulationRouteReference({
    coordinates: stops, legs, originLegMeters:125, destinationLegMeters:1100,
  });
  const result = await server.requestKakaoFutureDirectionsSafe(stops, '202612111700', reference);
  assert.equal(requests.length, 2);
  assert.match(requests[0].get('origin'), /,angle=0$/);
  assert.equal(requests[0].get('origin'), requests[1].get('origin'));
  assert.equal(requests[0].get('destination'), requests[1].get('destination'));
  assert.equal(requests[1].get('waypoints').split('|').length, 2);
  assert.equal(requests[1].get('departure_time'), requests[0].get('departure_time'));
  assert.equal(result.distanceMeters, 1225);
  assert.equal(result.validation.status, 'accepted');
  assert.equal(result.validation.automaticGuideCount, 1);
  assert.match(result.validation.rejectedReason, /A → B/);
  const chunk = server.buildSimulationChunkPayload(stops, 1, result);
  assert.equal(chunk.originHeadingDegrees, 0);
  assert.deepEqual(Array.from(chunk.stops, stop => stop.name), ['A', 'B', 'C']);
  assert.match(app.formatSimulationChunkValidation(chunk), /자동 유도점 1개/);
});

test('a detour retries the affected stop with its original position before adding guides', async () => {
  const start = point(0, 0, 'A');
  const middle = point(500, 0, 'B');
  const end = point(1000, 0, 'C');
  const original = point(1000, 10);
  const requests = [];
  const server = loadRouteValidationServer(async url => {
    const query = new URL(url).searchParams;
    requests.push(query);
    return simulateServerSections([
      { distance: 500, coordinates: [start, middle] },
      requests.length === 1
        ? { distance: 1350, coordinates: [middle, point(1400, 0), end] }
        : { distance: 500, coordinates: [middle, end] },
    ]);
  });
  const stops = [start, middle, { ...end, originalLat: original.lat, originalLng: original.lng }];
  const reference = server.normalizeSimulationRouteReference({
    coordinates: [start, middle, end], legs: [[start, middle], [middle, end]],
    originLegMeters: 500, destinationLegMeters: 500,
  });
  const result = await server.requestKakaoFutureDirectionsSafe(stops, '202612111900', reference);
  assert.equal(requests.length, 2);
  for (const field of ['origin', 'waypoints', 'departure_time', 'priority']) {
    assert.equal(requests[1].get(field), requests[0].get(field));
  }
  assert.equal(requests[1].get('destination'), `${+original.lng.toFixed(7)},${+original.lat.toFixed(7)}`);
  assert.equal(result.distanceMeters, 1000);
  assert.equal(result.validation.status, 'accepted');
  assert.match(app.formatSimulationChunkValidation(server.buildSimulationChunkPayload(stops, 1, result)), /정류장 원본 좌표 적용 \(C\)/);
});

test('a remaining detour uses the closest usable result and preserves its warning', async () => {
  const start = point(0, 0, 'A');
  const middle = point(500, 0, 'B');
  const end = point(1000, 0, 'C');
  const original = point(500, 10);
  const requests = [];
  const server = loadRouteValidationServer(async url => {
    const query = new URL(url).searchParams;
    const waypoints = query.get('waypoints').split('|');
    requests.push(waypoints);
    if (waypoints.length !== 1) return simulateServerResponse(0, [], 1);
    return simulateServerSections([
      { distance: 500, coordinates: [start, middle] },
      waypoints[0] === `${+original.lng.toFixed(7)},${+original.lat.toFixed(7)}`
        ? { distance: 900, coordinates: [middle, point(1200, 0), end] }
        : { distance: 1350, coordinates: [middle, point(1400, 0), end] },
    ]);
  });
  const reference = server.normalizeSimulationRouteReference({
    coordinates: [start, middle, end], legs: [[start, middle], [middle, end]],
    originLegMeters: 500, destinationLegMeters: 500,
  });
  const stops = [start, { ...middle, originalLat: original.lat, originalLng: original.lng }, end];
  const result = await server.requestKakaoFutureDirectionsSafe(stops, '202612111900', reference);
  assert.notDeepEqual(requests[1], requests[0]);
  assert.equal(result.distanceMeters, 1400);
  assert.equal(result.validation.status, 'review');
  assert.match(result.validation.reason, /B → C/);
  assert.equal(result.validation.originalStopNames[0], 'B');
});

test('an original stop coordinate cannot move the end of an overlapping section away from the route', async () => {
  const start = point(0, 0, 'A');
  const end = point(1000, 0, 'B');
  const original = point(1060, 0);
  const server = loadRouteValidationServer(async url => {
    const query = new URL(url).searchParams;
    if (query.has('waypoints')) return simulateServerResponse(0, [], 1);
    if (query.get('destination') === `${+original.lng.toFixed(7)},${+original.lat.toFixed(7)}`) {
      return simulateServerResponse(1060, [start, original]);
    }
    return simulateServerResponse(1850, [start, point(1425, 0), end]);
  });
  const result = await server.requestKakaoFutureDirectionsSafe(
    [start, { ...end, originalLat: original.lat, originalLng: original.lng }], '202612111900',
    server.normalizeSimulationRouteReference({ coordinates: [start, end] })
  );
  assert.equal(result.distanceMeters, 1850);
  assert.equal(result.validation.status, 'review');
  assert.equal(result.validation.originalStopNames.length, 0);
});

test('a usable Kakao detour keeps the time, geometry and warning throughout the report', async () => {
  let attempts = 0;
  const detour = [point(0, 0), point(0, 500), point(1000, 500), point(1000, 0)];
  const prediction = await runRouteValidationServer(async url => {
    attempts += 1;
    if (attempts === 1) return simulateServerResponse(0, [], 1);
    const distance = attempts === 2 ? 1100 : 1200;
    const waypoint = new URL(url).searchParams.get('waypoints');
    if (!waypoint) return simulateServerResponse(distance, detour);
    const [lng, lat] = waypoint.split(',').map(Number);
    const guide = { lat, lng };
    return simulateServerSections([
      { distance:distance - 25, coordinates:[...detour.slice(0, -1), guide] },
      { distance:25, coordinates:[guide, detour.at(-1)] },
    ]);
  });
  assert.equal(attempts, 6);
  assert.equal(prediction.attempts, 6);
  assert.equal(prediction.validation.status, 'review');
  assert.match(prediction.validation.reason, /그린 경로에서/);
  assert.equal(prediction.driveSeconds, 120);
  assert.equal(prediction.distanceMeters, 1100);

  const route = { name: '확인 노선', points: [point(0, 0, 'A'), point(1000, 0, 'B')], paths: [] };
  const app = contextFor(route);
  const departureTime = '202609080700';
  const chunk = loadRouteValidationServer().buildSimulationChunkPayload(route.points, 1, prediction);
  const report = app.buildRouteTimeSimulationReport({ routes: [{
    routeName: route.name, stopCount: 2, segmentCount: 1,
    simulations: [{ label: '07:00', departureTime, driveSeconds: 120, distanceMeters: 1100, chunks: [chunk] }],
  }] }, { pathMode: 'kakao', stopDwellSeconds: 5, busDelayPercent: 10 });
  const row = report.rows[0];
  assert.equal(row.totalSeconds, 137);
  assert.equal(row.distanceMeters, 1100);
  assert.equal(row.stopTimeline.at(-1).elapsedSeconds, 137);
  const table = app.buildRouteTimeSimulationRowsHtml(report.routes[0]);
  assert.match(table, /<td>2분 0초<\/td>/);
  assert.match(table, /<strong>2분 17초<\/strong>/);
  assert.match(table, /확인 필요 · 구간 1/);
  assert.match(table, /정류장별 시간/);
  assert.match(app.buildRouteTimeSimulationResultsWindowHtml(report), /경로유도점을 조정하세요/);
  const workbook = app.buildRouteTimeSimulationExcelWorkbook(report);
  assert.match(workbook, /2분 17초/);
  assert.match(workbook, /구간 1: 확인 필요/);
  const log = app.buildRouteTimeSimulationLogText(row);
  assert.match(log, /총 운행시간: 2분 17초/);
  assert.match(log, /- drive: 2분 0초/);
  app.latestRouteTimeSimulationReport = report;
  const [section] = app.getRouteTimeSimulationMapWindowPayload(report.id, route.name, departureTime).sections;
  assert.equal(section.analysisCoordinates, chunk.coordinates);
  assert.equal(section.analysisSummary, '2분 0초 / 1.10km');
  assert.match(section.validationMessage, /확인 필요/);

  row.chunks[0] = { ...chunk, driveSeconds: 100, distanceMeters: 1000, validation: { status: 'accepted' } };
  app.recomputeSimulationDurations(row);
  assert.equal(row.totalSeconds, 115);
  assert.equal(row.needsReview, false);
});

test('endpoint road events recover with a labeled Kakao prediction at the same points and time', async () => {
  const start = point(0, 0, 'A');
  const middle = point(500, 0, 'B');
  const end = point(1000, 0, 'C');
  const stops = [start, middle, end].map(stop => ({ ...stop, candidateCoordinates: [stop] }));
  const departureTime = '202612111800';
  for (const code of [105, 106]) {
    const requests = [];
    const server = loadRouteValidationServer(async url => {
      const query = new URL(url).searchParams;
      requests.push(query);
      return query.has('roadevent')
        ? simulateServerSections([
          { distance: 500, coordinates: [start, middle] },
          { distance: 500, coordinates: [middle, end] },
        ])
        : simulateServerResponse(0, [], code);
    });
    const result = await server.requestKakaoFutureDirectionsSafe(stops, departureTime);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].get('roadevent'), '1');
    requests[1].delete('roadevent');
    assert.equal(requests[1].toString(), requests[0].toString());
    const chunk = server.buildSimulationChunkPayload(stops, 1, result);
    assert.equal(chunk.attempts, 2);
    assert.equal(chunk.driveSeconds, 120);
    assert.equal(chunk.validation.status, 'review');
    assert.equal(chunk.validation.roadEventCode, code);

    const route = { name: '도로 통제 보조 예측', points: stops, paths: [] };
    const context = contextFor(route);
    const report = context.buildRouteTimeSimulationReport({ routes: [{
      routeName: route.name, stopCount: stops.length, segmentCount: 1,
      simulations: [{ label: '18:00', departureTime, driveSeconds: 120, distanceMeters: 1000, chunks: [chunk] }],
    }] }, { pathMode: 'kakao', stopDwellSeconds: 5, busDelayPercent: 10 });
    const row = report.rows[0];
    assert.equal(row.totalSeconds, 142);
    assert.match(context.buildRouteTimeSimulationRowsHtml(report.routes[0]), /보조 예측 · 구간 1/);
    assert.match(context.buildRouteTimeSimulationResultsWindowHtml(report), /주변의 도로 통제를 제외해 계산/);
    assert.match(context.buildRouteTimeSimulationExcelWorkbook(report), /보조 예측 · 출발·도착점 주변 도로 통제 제외/);
    assert.match(context.buildRouteTimeSimulationLogText(row), new RegExp(`카카오 ${code}\\)`));
    context.latestRouteTimeSimulationReport = report;
    const [section] = context.getRouteTimeSimulationMapWindowPayload(report.id, route.name, departureTime).sections;
    assert.match(section.validationMessage, /보조 예측 · 출발·도착점 주변 도로 통제 제외/);
  }
});

test('a road-event fallback with a missing endpoint leaves the prediction unavailable', async () => {
  const start = point(0, 0, 'A');
  const end = point(1000, 0, 'B');
  const server = loadRouteValidationServer(async url => new URL(url).searchParams.has('roadevent')
    ? simulateServerResponse(900, [point(100, 0), end])
    : simulateServerResponse(0, [], 105));
  const stops = [start, end];
  const result = await server.requestKakaoFutureDirectionsSafe(stops, '202612111800');
  const chunk = server.buildSimulationChunkPayload(stops, 1, result);
  assert.equal(chunk.attempts, 2);
  assert.equal(chunk.driveSeconds, null);
  assert.equal(chunk.validation.roadEventCode, undefined);
});

test('missing Kakao predictions never produce a zero or partial route total', async () => {
  const server = loadRouteValidationServer(async url => {
    assert.equal(new URL(url).searchParams.has('roadevent'), false);
    return simulateServerResponse(0, [], 107);
  });
  const start = point(0, 0, 'A');
  const end = point(1000, 0, 'B');
  const stops = [start, end].map(stop => ({ ...stop, candidateCoordinates: [stop] }));
  const missing = await server.requestKakaoFutureDirectionsSafe(stops, '202609080700');
  const chunk = server.buildSimulationChunkPayload(stops, 1, missing);
  assert.equal(chunk.driveSeconds, null);
  assert.equal(chunk.distanceMeters, null);
  const route = { name: '응답 누락', points: stops, paths: [] };
  const app = contextFor(route);
  const report = app.buildRouteTimeSimulationReport({ routes: [{
    routeName: route.name, stopCount: 2, segmentCount: 1,
    simulations: [{ label: '07:00', departureTime: '202609080700', driveSeconds: null, distanceMeters: null, chunks: [chunk] }],
  }] }, { pathMode: 'kakao', stopDwellSeconds: 5, busDelayPercent: 0 });
  const row = report.rows[0];
  assert.equal(row.totalSeconds, null);
  assert.equal(row.distanceMeters, null);
  assert.equal(row.stopTimeline.length, 0);
  const table = app.buildRouteTimeSimulationRowsHtml(report.routes[0]);
  assert.match(table, /<strong>시간 산출 불가<\/strong>/);
  assert.match(table, /확인 필요 · 구간 1/);
  assert.doesNotMatch(table, /data-route-detail-toggle/);
});

test('far stops, incompatible order, and empty geometry fail explicitly', () => {
  assert.throws(() => app.matchDrawnRoutePath([point(0, 0), point(2000, 0)], [point(0, 0), point(1000, 500)]), /정류장/);
  assert.throws(() => app.matchDrawnRoutePath([point(0, 0), point(2000, 0)], [point(0, 0), point(1800, 0), point(300, 0), point(2000, 0)]), /순서/);
  assert.throws(() => app.matchDrawnRoutePath([point(0, 0), point(0, 0)], [point(0, 0), point(0, 0)]), /0m/);
});

test('separate paths do not silently create a straight connecting road', () => {
  const route = { name: '단절', points: [point(0, 0), point(3000, 0)], paths: [{coordinates: [point(0, 0), point(1000, 0)]}, {coordinates: [point(2000, 0), point(3000, 0)]}] };
  assert.throws(() => contextFor(route).buildRouteTimeSimulationSegments(route.name, { pathMode: 'drawn' }), /연결되지/);
});

test('large stop offset is reported instead of silently trusting its name', () => {
  const match = app.matchDrawnRoutePath([point(0, 0), point(2000, 0)], [point(0, 0), point(1000, 137), point(2000, 0)]);
  assert.ok(match.warnings.some(warning => warning.includes('137m')));
});

test('Kakao path mode keeps its separate routing and corrections workflow', () => {
  const route = { name: 'Kakao', points: [point(0, 0), point(1000, 500)], paths: [{ coordinates: [point(0, 0), point(1000, 0)] }] };
  const a = contextFor(route);
  let calls = 0;
  a.applyRouteSimulationCorrection = (_name, stops) => { calls++; return stops; };
  const result = a.buildRouteTimeSimulationSegments(route.name, {pathMode: 'kakao'});
  assert.equal(result.drawnPathMatch, null);
  assert.equal(calls, result.segmentCount);
});

if (process.env.SIMULATION_TEST_KML) {
  const routes = readRoutes(process.env.SIMULATION_TEST_KML);
  assert.equal(routes.length, 9);
  for (const route of routes) test(`actual KML: ${route.name}`, () => {
    const { row } = verifyRoute(route);
    const original = app.measureCoordinatePathDistance(route.paths.flatMap(path => path.coordinates));
    assert.ok(row.distanceMeters < original + 31, 'must not add repeated loops');
    assert.ok(row.distanceMeters > original * 0.9, 'must not remove most of an intended route');
    if (route.name === '1-1 노선') {
      close(row.chunks[1].distanceMeters, 1105.7);
      close(row.distanceMeters, 8564.3);
      close(app.measureCoordinatePathDistance(row.chunks[1].coordinateGroups[2]), 316, 3);
    }
    console.log(`${route.name}: ${original}m -> ${row.distanceMeters}m; ${row.totalSeconds}s; section2=${row.chunkTimeProfiles[1]?.totalSeconds}s; warnings=${row.pathWarnings.join(' / ')}`);
  });
}
