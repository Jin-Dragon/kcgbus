const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createSeoulStopRidership, parseNearbyQuery } = require("./seoul-stop-ridership");
const { createSeoulPublicFacilities } = require("./seoul-public-facilities");

const PORT = 8080;
const HOST = "0.0.0.0";
const ROOT = __dirname;
const EXPORTS_DIR = path.join(ROOT, "exports");
const TEMP_EXPORTS_DIR = path.join(os.tmpdir(), "kml-kakao-map-autosaves");
const seoulStopRidership = createSeoulStopRidership();
const seoulPublicFacilities = createSeoulPublicFacilities();
const DEBUG_RENAME_LOG = path.join(ROOT, "rename-debug.log");
const LOCAL_SERVER_ENV_PATH = path.join(ROOT, "server.local.env");
const RIDERSHIP_STORE_PATH = path.join(EXPORTS_DIR, "stop-ridership.json");
const LOCAL_SERVER_ENV = readLocalServerEnv(LOCAL_SERVER_ENV_PATH);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || LOCAL_SERVER_ENV.OPENAI_API_KEY || "";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-5.4";
const KAKAO_MOBILITY_REST_API_KEY = process.env.KAKAO_MOBILITY_REST_API_KEY || LOCAL_SERVER_ENV.KAKAO_MOBILITY_REST_API_KEY || "";
const SERVER_BUILD_TAG = "2026-12-11-simulation-routing";
const DEFAULT_STOP_DWELL_SECONDS = 15;
const MAX_SIMULATION_ROUTE_ATTEMPTS = 6;
const SIMULATION_ROUTE_CORRIDOR_METERS = 120;
const SIMULATION_MAX_ENDPOINT_GAP_METERS = 25;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".kml": "application/vnd.google-earth.kml+xml; charset=utf-8",
};

function readLocalServerEnv(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return {};
    }
    const raw = fs.readFileSync(filePath, "utf8");
    return raw.split(/\r?\n/).reduce((accumulator, line) => {
      const trimmed = String(line || "").trim();
      if (!trimmed || trimmed.startsWith("#")) {
        return accumulator;
      }
      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex <= 0) {
        return accumulator;
      }
      const key = trimmed.slice(0, separatorIndex).trim();
      const value = trimmed.slice(separatorIndex + 1).trim();
      if (key) {
        accumulator[key] = value;
      }
      return accumulator;
    }, {});
  } catch (error) {
    console.warn(`Failed to read local server env: ${error.message}`);
    return {};
  }
}

function send(res, statusCode, body, contentType, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": contentType,
    ...extraHeaders,
  });
  res.end(body);
}

function sendJson(res, statusCode, data) {
  send(res, statusCode, JSON.stringify(data), "application/json; charset=utf-8");
}

function parseJsonBody(rawBody) {
  return JSON.parse(rawBody || "{}");
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function ensureDir(targetDir, callback) {
  fs.mkdir(targetDir, { recursive: true }, callback);
}

function readJsonFile(filePath, fallbackValue) {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, "utf8", (error, content) => {
      if (error) {
        if (error.code === "ENOENT") {
          resolve(fallbackValue);
          return;
        }
        reject(error);
        return;
      }

      try {
        resolve(JSON.parse(content));
      } catch (parseError) {
        reject(parseError);
      }
    });
  });
}

function writeJsonFile(filePath, data) {
  return new Promise((resolve, reject) => {
    ensureDir(path.dirname(filePath), (mkdirError) => {
      if (mkdirError) {
        reject(mkdirError);
        return;
      }

      fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8", (writeError) => {
        if (writeError) {
          reject(writeError);
          return;
        }
        resolve();
      });
    });
  });
}

function normalizeRidershipCount(value) {
  if (value == null || value === "") {
    return null;
  }

  const normalized = Number(String(value).trim().replace(/,/g, ""));
  if (!Number.isFinite(normalized) || normalized < 0) {
    return null;
  }

  return Math.round(normalized);
}

function normalizeRidershipRecord(record) {
  const stopKey = String(record?.stopKey || "").trim();
  if (!stopKey) {
    return null;
  }

  const lat = Number(record?.lat);
  const lng = Number(record?.lng);

  return {
    stopKey,
    routeName: String(record?.routeName || "").trim(),
    stopName: String(record?.stopName || "").trim(),
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    boardingCount: normalizeRidershipCount(record?.boardingCount),
    updatedAt: new Date().toISOString(),
  };
}

async function readRidershipStore() {
  const parsed = await readJsonFile(RIDERSHIP_STORE_PATH, { updatedAt: null, records: [] });
  const records = Array.isArray(parsed?.records)
    ? parsed.records.map(normalizeRidershipRecord).filter((record) => record && record.boardingCount != null)
    : [];

  return {
    updatedAt: parsed?.updatedAt || null,
    records,
  };
}

function normalizeDesignRouteOptions(value) {
  const current = value && typeof value === "object" ? value : {};
  const options = {};
  const allowedPriority = ["RECOMMEND", "TIME", "DISTANCE"];
  const allowedAvoid = ["motorway", "toll", "uturn", "schoolzone", "ferries"];

  options.priority = allowedPriority.includes(String(current.priority)) ? String(current.priority) : "RECOMMEND";

  const avoid = Array.isArray(current.avoid)
    ? current.avoid.filter((item, index, array) => allowedAvoid.includes(String(item)) && array.indexOf(item) === index)
    : [];
  if (avoid.length) {
    options.avoid = avoid;
  }

  return options;
}

function normalizeSimulationPoint(point) {
  const lat = Number(point?.lat);
  const lng = Number(point?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return {
    name: String(point?.name || "정류장").trim() || "정류장",
    lat,
    lng,
  };
}

function normalizeDepartureSlot(slot) {
  const label = String(slot?.label || "").trim();
  const departureTime = String(slot?.departureTime || "").trim();
  if (!label || !departureTime) {
    return null;
  }
  return {
    label,
    departureTime,
  };
}

function normalizeSimulationPointWithCandidates(point) {
  const lat = Number(point?.lat);
  const lng = Number(point?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  const originalLat = point.originalLat == null ? lat : Number(point.originalLat);
  const originalLng = point.originalLng == null ? lng : Number(point.originalLng);
  const candidateCoordinates = Array.isArray(point?.candidateCoordinates)
    ? point.candidateCoordinates
      .map((item) => {
        const candidateLat = Number(item?.lat);
        const candidateLng = Number(item?.lng);
        if (!Number.isFinite(candidateLat) || !Number.isFinite(candidateLng)) {
          return null;
        }
        return {
          lat: candidateLat,
          lng: candidateLng,
        };
      })
      .filter(Boolean)
    : [];
  return {
    name: String(point?.name || "정류장").trim() || "정류장",
    lat,
    lng,
    candidateCoordinates: candidateCoordinates.length ? candidateCoordinates : [{ lat, lng }],
    originalLat: Number.isFinite(originalLat) ? originalLat : lat,
    originalLng: Number.isFinite(originalLng) ? originalLng : lng,
    snappedToPath: point?.snappedToPath === true,
    snapDistanceMeters: Number.isFinite(Number(point?.snapDistanceMeters)) ? Number(point.snapDistanceMeters) : null,
    isVirtual: point?.isVirtual === true,
    isSimulationCorrection: point?.isSimulationCorrection === true,
    pathIndex: Number.isFinite(Number(point?.pathIndex)) ? Number(point.pathIndex) : null,
    routeStopIndex: Number.isFinite(Number(point?.routeStopIndex)) ? Number(point.routeStopIndex) : null,
    requestedOrder: Number.isFinite(Number(point?.requestedOrder)) ? Math.round(Number(point.requestedOrder)) : null,
  };
}

function convertVertexesToCoordinates(vertexes) {
  const coordinates = [];
  for (let index = 0; index < vertexes.length - 1; index += 2) {
    const lng = Number(vertexes[index]);
    const lat = Number(vertexes[index + 1]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      coordinates.push({ lat, lng });
    }
  }
  return coordinates;
}

function extractRouteCoordinatesFromSections(sections) {
  const coordinates = [];
  (Array.isArray(sections) ? sections : []).forEach((section) => {
    (section?.roads || []).forEach((road) => {
      convertVertexesToCoordinates(road.vertexes || []).forEach((coordinate) => {
        const last = coordinates[coordinates.length - 1];
        if (!last || last.lat !== coordinate.lat || last.lng !== coordinate.lng) {
          coordinates.push(coordinate);
        }
      });
    });
  });
  return coordinates;
}

function normalizeStopDwellSeconds(value) {
  if (value == null || (typeof value === "string" && value.trim() === "")) {
    return DEFAULT_STOP_DWELL_SECONDS;
  }
  const seconds = Number(value);
  if (!["number", "string"].includes(typeof value) || !Number.isFinite(seconds) || seconds < 0) {
    throw new Error("정류장별 기본 대기시간은 0 이상의 숫자(초)로 입력하세요.");
  }
  return seconds;
}

function normalizeRouteTimeSimulationPayload(payload) {
  const options = payload?.options && typeof payload.options === "object" ? payload.options : {};
  const routes = Array.isArray(payload?.routes)
    ? payload.routes.map((route) => {
      const routeName = String(route?.routeName || "").trim();
      const requests = Array.isArray(route?.segments)
        ? route.segments
          .map((segment, index) => ({
            segment: Array.isArray(segment) ? segment.map(normalizeSimulationPointWithCandidates).filter(Boolean) : [],
            reference: normalizeSimulationRouteReference(route.segmentReferences?.[index]),
          }))
          .filter(({ segment }) => segment.length >= 2)
        : [];
      return {
        routeName,
        stopCount: Number(route?.stopCount) || 0,
        segmentCount: Number(route?.segmentCount) || requests.length,
        segments: requests.map(({ segment }) => segment),
        segmentReferences: requests.map(({ reference }) => reference),
      };
    }).filter((route) => route.routeName && route.segments.length)
    : [];
  const departureSlots = Array.isArray(payload?.departureSlots)
    ? payload.departureSlots.map(normalizeDepartureSlot).filter(Boolean)
    : [];

  return {
    options: {
      stopDwellSeconds: normalizeStopDwellSeconds(options.stopDwellSeconds),
    },
    routes,
    departureSlots,
  };
}

function normalizeSimulationRouteReference(value) {
  if (value == null) return null;
  const normalizeCoordinates = coordinates => Array.isArray(coordinates) ? coordinates.filter(point => (
    Number.isFinite(point?.lat) && Math.abs(point.lat) <= 90 && Number.isFinite(point?.lng) && Math.abs(point.lng) <= 180
  )).map(({ lat, lng }) => ({ lat, lng })) : [];
  return {
    coordinates: normalizeCoordinates(value.coordinates),
    legs: Array.isArray(value.legs) ? value.legs.map(normalizeCoordinates) : [],
    originLegMeters: Math.max(0, Number(value.originLegMeters) || 0),
    destinationLegMeters: Math.max(0, Number(value.destinationLegMeters) || 0),
  };
}

function toSimulationRouteMeters(coordinates, origin) {
  const longitudeScale = Math.cos(origin.lat * Math.PI / 180) * 111195;
  return coordinates.map(({ lat, lng }) => ({ x: (lng - origin.lng) * longitudeScale, y: (lat - origin.lat) * 111195 }));
}

function measureSimulationRoutePath(path) {
  return path.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - path[index].x, point.y - path[index].y), 0);
}

function measureRouteOutsideCorridor(reference, actual) {
  const referenceEdges = reference.slice(1).map((end, index) => {
    const start = reference[index];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    return { ...start, dx, dy, squaredLength: dx * dx + dy * dy };
  });
  let outsideMeters = 0;
  for (let index = 1; index < actual.length; index += 1) {
    const start = actual[index - 1];
    const dx = actual[index].x - start.x;
    const dy = actual[index].y - start.y;
    const length = Math.hypot(dx, dy);
    const steps = Math.ceil(length / 60);
    for (let step = 0; step < steps; step += 1) {
      const x = start.x + dx * (step + 0.5) / steps;
      const y = start.y + dy * (step + 0.5) / steps;
      const withinCorridor = referenceEdges.some(edge => {
        const localX = x - edge.x;
        const localY = y - edge.y;
        const t = edge.squaredLength ? Math.max(0, Math.min(1, (localX * edge.dx + localY * edge.dy) / edge.squaredLength)) : 0;
        return (localX - t * edge.dx) ** 2 + (localY - t * edge.dy) ** 2 <= SIMULATION_ROUTE_CORRIDOR_METERS ** 2;
      });
      if (!withinCorridor) outsideMeters += length / steps;
    }
  }
  return outsideMeters;
}

function assessSimulationRoute(reference, result, isLeg = false) {
  const source = reference.coordinates[0];
  const referencePath = toSimulationRouteMeters(reference.coordinates, source);
  const referenceMeters = measureSimulationRoutePath(referencePath);
  const distanceMeters = result.distanceMeters;
  const minimumDifferenceMeters = isLeg ? 100 : 350;
  const maximumDistanceRatio = isLeg ? 1.5 : 1.8;
  const distanceDifference = Math.abs(distanceMeters - referenceMeters);
  const tooLong = (referenceMeters <= 30 && distanceMeters > 120)
    || (distanceMeters > referenceMeters * maximumDistanceRatio && distanceDifference > minimumDifferenceMeters);
  const actualPath = toSimulationRouteMeters(result.routeCoordinates, source);
  const outsideMeters = measureRouteOutsideCorridor(referencePath, actualPath);
  const outsideCorridor = outsideMeters > Math.max(minimumDifferenceMeters, measureSimulationRoutePath(actualPath) * 0.3);
  const distanceLabel = `원본 ${(referenceMeters / 1000).toFixed(2)}km / 카카오 ${(distanceMeters / 1000).toFixed(2)}km`;
  let reason = "";
  if (referenceMeters > 30 && distanceMeters === 0) {
    reason = `카카오 주행 거리가 0m로 반환됐습니다 (${distanceLabel}).`;
  } else if (referenceMeters <= 30 && tooLong) {
    reason = `짧은 정류장 구간에 우회가 생겼습니다 (${distanceLabel}).`;
  } else if (tooLong || (distanceMeters < referenceMeters * 0.65 && distanceDifference > minimumDifferenceMeters)) {
    reason = `경로 거리 차이가 큽니다 (${distanceLabel}).`;
  } else if (distanceMeters > 0 && actualPath.length < 2) {
    reason = "카카오 응답에 경로 좌표가 없습니다.";
  } else if (outsideCorridor) {
    reason = `그린 경로에서 약 ${Math.round(outsideMeters)}m 벗어납니다 (${distanceLabel}).`;
  }
  return { reason, deviationMeters: distanceDifference + outsideMeters, hasDetour: tooLong || outsideCorridor };
}

function getSimulationReferenceOffsetPoint(coordinates, offsetMeters) {
  const path = toSimulationRouteMeters(coordinates, coordinates[0]);
  let remaining = offsetMeters;
  for (let index = 1; index < path.length; index += 1) {
    const length = Math.hypot(path[index].x - path[index - 1].x, path[index].y - path[index - 1].y);
    if (length > 0 && remaining <= length) {
      const start = coordinates[index - 1];
      const end = coordinates[index];
      return { lat: start.lat + (end.lat - start.lat) * remaining / length, lng: start.lng + (end.lng - start.lng) * remaining / length };
    }
    remaining -= length;
  }
  return null;
}

function getSimulationOriginHeading(reference) {
  const coordinates = reference?.coordinates || [];
  if (coordinates.length < 2) return null;
  const ahead = getSimulationReferenceOffsetPoint(coordinates, 8) || coordinates.at(-1);
  const [offset] = toSimulationRouteMeters([ahead], coordinates[0]);
  if (Math.hypot(offset.x, offset.y) < 1) return null;
  return (Math.round(Math.atan2(offset.x, offset.y) * 180 / Math.PI) + 360) % 360;
}

function assessSimulationLegs(reference, requestStops, sections) {
  const baseStops = requestStops.map((stop, index) => ({ stop, index }))
    .filter(({ stop }) => !stop.isSimulationCorrection);
  if (reference.legs?.length !== baseStops.length - 1) return [];

  return reference.legs.flatMap((coordinates, index) => {
    if (coordinates.length < 2) return [];
    const from = baseStops[index];
    const to = baseStops[index + 1];
    const legSections = sections.slice(from.index, to.index);
    const assessment = assessSimulationRoute({ coordinates }, {
      distanceMeters: legSections.reduce((sum, section) => sum + section.distance, 0),
      routeCoordinates: extractRouteCoordinatesFromSections(legSections),
    }, true);
    return [{
      ...assessment,
      coordinates,
      fromIndex: from.index,
      before: to.index,
      canInsertGuide: to.index - from.index === 1,
      reason: assessment.reason ? `${from.stop.name} → ${to.stop.name} · ${assessment.reason}` : "",
    }];
  });
}

function buildSimulationOriginalStopAttempts(originalStops, detourLegs) {
  const arrivals = detourLegs.length ? detourLegs.map(leg => leg.before) : [originalStops.length - 1];
  const departures = detourLegs.length ? detourLegs.map(leg => leg.fromIndex) : [0];
  const combined = detourLegs.length ? [...arrivals, ...departures] : originalStops.map((_, index) => index);
  return [arrivals, departures, combined].flatMap(indexes => {
    const originalStopIndexes = [...new Set(indexes)].filter(index => originalStops[index]);
    return originalStopIndexes.length ? [{ originalStopIndexes }] : [];
  });
}

function buildSimulationGuideAttempts(candidate, legIssues, segmentLength) {
  const available = 7 - segmentLength; // Kakao allows five waypoints plus the two endpoints.
  if (available <= 0) return [];
  const legs = legIssues.filter(issue => issue.canInsertGuide).slice(0, available);
  return [0.33, 0.67].flatMap(fraction => {
    const guides = legs.flatMap(({ coordinates, before }) => {
      const meters = measureSimulationRoutePath(toSimulationRouteMeters(coordinates, coordinates[0]));
      const point = meters >= 60 ? getSimulationReferenceOffsetPoint(coordinates, meters * fraction) : null;
      return point ? [{ before, point }] : [];
    });
    return guides.length ? [{ ...candidate, guides }] : [];
  });
}

function buildSimulationBoundaryGuideAttempts(segment, reference) {
  if (!reference || segment.length >= 7) return [];
  const attempts = [];
  const reverse = reference.coordinates.slice().reverse();
  const boundaries = [
    { before: segment.length - 1, coordinates: reverse, legMeters: reference.destinationLegMeters, adjacent: segment.at(-2) },
    { before: 1, coordinates: reference.coordinates, legMeters: reference.originLegMeters, adjacent: segment[1] },
  ];
  for (const boundary of boundaries) {
    if (boundary.adjacent.isSimulationCorrection) continue;
    for (const meters of [25, 50]) {
      if (meters >= boundary.legMeters / 2) continue;
      const point = getSimulationReferenceOffsetPoint(boundary.coordinates, meters);
      if (point) attempts.push({ guides: [{ before: boundary.before, point }] });
    }
  }
  return attempts;
}

function getSimulationEndpointGap(coordinates, origin, destination, originName, destinationName) {
  if (coordinates.length < 2) return "";
  const endpointGaps = [
    { coordinate: coordinates[0], requested: origin, name: originName, label: "출발점" },
    { coordinate: coordinates.at(-1), requested: destination, name: destinationName, label: "도착점" },
  ];
  return endpointGaps.flatMap(({ coordinate, requested, name, label }) => {
    const [offset] = toSimulationRouteMeters([coordinate], requested);
    const gap = Math.hypot(offset.x, offset.y);
    return gap > SIMULATION_MAX_ENDPOINT_GAP_METERS
      ? [`${name} ${label}까지 카카오 경로가 약 ${Math.round(gap)}m 비어 있습니다.`]
      : [];
  }).join(" / ");
}

async function requestKakaoFutureDirections(segment, departureTime) {
  const origin = segment[0];
  const destination = segment[segment.length - 1];
  const waypoints = segment.slice(1, -1);
  const formatLocationParam = (point) => `${point.lng},${point.lat}`;
  const originCandidates = Array.isArray(origin.candidateCoordinates) && origin.candidateCoordinates.length
    ? origin.candidateCoordinates
    : [{ lat: origin.lat, lng: origin.lng }];
  const destinationCandidates = Array.isArray(destination.candidateCoordinates) && destination.candidateCoordinates.length
    ? destination.candidateCoordinates
    : [{ lat: destination.lat, lng: destination.lng }];
  const waypointsParam = waypoints.length ? waypoints.map(formatLocationParam).join("|") : "";
  let lastErrorText = "";
  let lastOriginParam = "";
  let lastDestinationParam = "";
  let attempts = 0;

  for (const originCandidate of originCandidates.slice(0, 10)) {
    const originParam = formatLocationParam(originCandidate);
    lastOriginParam = originParam;
    for (const destinationCandidate of destinationCandidates.slice(0, 10)) {
      const destinationParam = formatLocationParam(destinationCandidate);
      lastDestinationParam = destinationParam;
      attempts += 1;

      const query = new URLSearchParams({
        origin: originParam,
        destination: destinationParam,
        departure_time: departureTime,
        priority: "RECOMMEND",
        car_type: "3",
        car_fuel: "DIESEL",
        summary: "false",
      });

      if (waypointsParam) {
        query.set("waypoints", waypointsParam);
      }

      const kakaoResponse = await fetch(`https://apis-navi.kakaomobility.com/v1/future/directions?${query.toString()}`, {
        method: "GET",
        headers: {
          Authorization: `KakaoAK ${KAKAO_MOBILITY_REST_API_KEY}`,
        },
      });

      if (!kakaoResponse.ok) {
        lastErrorText = await kakaoResponse.text();
        if (lastErrorText.includes("출발지가 유효하지 않습니다.") || lastErrorText.includes("목적지가 유효하지 않습니다.")) {
          continue;
        }
        throw new Error(`카카오 미래 길찾기 요청 실패: ${lastErrorText} / origin=${originParam} / destination=${destinationParam} / waypoints=${waypointsParam || "-"} / departure_time=${departureTime}`);
      }

      const result = await kakaoResponse.json();
      const route = Array.isArray(result?.routes) ? result.routes[0] : null;
      if (!route) {
        throw new Error("카카오 미래 길찾기 결과가 비어 있습니다.");
      }

      const sections = Array.isArray(route.sections) ? route.sections : [];
      const driveSeconds = sections.reduce((sum, section) => sum + (Number(section?.duration) || 0), 0);
      const distanceMeters = sections.reduce((sum, section) => sum + (Number(section?.distance) || 0), 0);
      const routeCoordinates = extractRouteCoordinatesFromSections(sections);

      return {
        driveSeconds,
        distanceMeters,
        routeCoordinates,
        attempts,
        originParam,
        destinationParam,
      };
    }
  }

  throw new Error(`카카오 미래 길찾기 요청 실패: ${lastErrorText || "유효한 출발지/목적지 좌표를 찾지 못했습니다."} / origin=${lastOriginParam} / destination=${lastDestinationParam} / waypoints=${waypointsParam || "-"} / departure_time=${departureTime} / attempts=${attempts}`);
}

async function requestKakaoFutureDirectionsSafe(segment, departureTime, reference = null) {
  const normal = await searchKakaoFutureSimulationRoute(segment, departureTime, reference);
  if (!normal.endpointRoadEventCode) return normal;

  let fallback;
  try {
    fallback = await searchKakaoFutureSimulationRoute(segment, departureTime, reference, true);
  } catch {
    return {
      ...normal,
      validation: { ...normal.validation, reason: `${normal.validation.reason} / 보조 예측 요청 실패` },
    };
  }

  const attempts = normal.attempts + fallback.attempts;
  if (!Number.isFinite(fallback.driveSeconds) || !Number.isFinite(fallback.distanceMeters)
    || (fallback.routeCoordinates?.length || 0) < 2) {
    return { ...normal, attempts };
  }

  const reason = `보조 예측 · 출발·도착점 주변 도로 통제 제외 (카카오 ${normal.endpointRoadEventCode})`;
  return {
    ...fallback,
    attempts,
    validation: {
      ...fallback.validation,
      status: "review",
      roadEventCode: normal.endpointRoadEventCode,
      reason: [reason, fallback.validation?.reason].filter(Boolean).join(" / "),
    },
  };
}

async function searchKakaoFutureSimulationRoute(segment, departureTime, reference, ignoreEndpointRoadEvents = false) {
  const origin = segment[0];
  const destination = segment[segment.length - 1];
  const formatLocationParam = (point) => `${Number(point.lng.toFixed(7))},${Number(point.lat.toFixed(7))}`;
  const baseStops = segment.slice();
  baseStops[0] = { ...origin, ...origin.candidateCoordinates?.[0] };
  baseStops[baseStops.length - 1] = { ...destination, ...destination.candidateCoordinates?.[0] };
  const originalStops = baseStops.map(stop => {
    if (stop.isVirtual || stop.isSimulationCorrection || !Number.isFinite(stop.originalLat)
      || !Number.isFinite(stop.originalLng) || Math.abs(stop.originalLat) > 90 || Math.abs(stop.originalLng) > 180) return null;
    const original = { ...stop, lat: stop.originalLat, lng: stop.originalLng };
    return formatLocationParam(stop) === formatLocationParam(original) ? null : original;
  });
  let originParam = formatLocationParam(baseStops[0]);
  let destinationParam = formatLocationParam(baseStops.at(-1));
  let waypointsParam = "";
  let originHeadingDegrees = null;
  let firstRejectedReason = "";
  let endpointGapReason = "";
  let unverifiedResult = null;
  let bestDeviation = Infinity;
  let lastErrorText = "";
  let endpointRoadEventCode = null;
  let attempts = 0;
  let triedAutomaticGuide = false;
  let triedOriginalStops = false;
  if (reference && !reference.coordinates.length) {
    return { validation: { status: "review", reason: "그린 경로에서 요청 구간의 기준 선형을 확인할 수 없습니다." } };
  }

  const referenceHeading = getSimulationOriginHeading(reference);
  const requestAttempts = [{}, ...buildSimulationBoundaryGuideAttempts(segment, reference)];
  if (referenceHeading != null) requestAttempts.push({ omitHeading: true });
  const tried = new Set();
  while (requestAttempts.length && attempts < MAX_SIMULATION_ROUTE_ATTEMPTS) {
    const candidate = requestAttempts.shift();
    const originalStopIndexes = candidate.originalStopIndexes || [];
    const candidateStops = originalStopIndexes.length
      ? baseStops.map((stop, index) => originalStopIndexes.includes(index) ? originalStops[index] : stop)
      : baseStops;
    const originCoordinate = candidateStops[0];
    const destinationCoordinate = candidateStops.at(-1);
    originParam = formatLocationParam(originCoordinate);
    destinationParam = formatLocationParam(destinationCoordinate);
    originHeadingDegrees = candidate.omitHeading ? null : referenceHeading;
    const requestOrigin = originHeadingDegrees == null ? originParam : `${originParam},angle=${originHeadingDegrees}`;
    const requestStops = candidate.guides
      ? candidateStops.flatMap((stop, index) => [
        ...candidate.guides.filter(guide => guide.before === index).map(({ point }) => ({ ...point, isSimulationCorrection: true })),
        stop,
      ])
      : candidateStops;
    waypointsParam = requestStops.slice(1, -1).map(formatLocationParam).join("|");
    const requestKey = `${requestOrigin}|${destinationParam}|${waypointsParam}`;
    if (tried.has(requestKey)) continue;
    tried.add(requestKey);
    attempts += 1;
    const query = new URLSearchParams({
      origin: requestOrigin,
      destination: destinationParam,
      departure_time: departureTime,
      priority: "RECOMMEND",
      car_type: "3",
      car_fuel: "DIESEL",
      summary: "false",
    });
    if (waypointsParam) query.set("waypoints", waypointsParam);
    if (ignoreEndpointRoadEvents) query.set("roadevent", "1");

    const response = await fetch(`https://apis-navi.kakaomobility.com/v1/future/directions?${query.toString()}`, {
      headers: { Authorization: `KakaoAK ${KAKAO_MOBILITY_REST_API_KEY}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      lastErrorText = await response.text();
      if (response.status !== 400 || /departure_time/.test(lastErrorText)) {
        throw new Error(`카카오 미래 길찾기 요청 실패 (${response.status}): ${lastErrorText}`);
      }
      continue;
    }
    const route = (await response.json())?.routes?.[0];
    const sections = Array.isArray(route?.sections) ? route.sections : [];
    if (route?.result_code === 105 || route?.result_code === 106) {
      endpointRoadEventCode = route.result_code;
    }
    if (route?.result_code !== 0 || sections.length !== requestStops.length - 1 || sections.some(section => (
      !Number.isFinite(section?.duration) || section.duration < 0 || !Number.isFinite(section?.distance) || section.distance < 0
    ))) {
      lastErrorText = route?.result_msg || "경유지 사이의 경로를 모두 받지 못했습니다.";
      continue;
    }
    const result = {
      driveSeconds: sections.reduce((sum, section) => sum + section.duration, 0),
      distanceMeters: sections.reduce((sum, section) => sum + section.distance, 0),
      routeCoordinates: extractRouteCoordinatesFromSections(sections),
      attempts, originParam, originHeadingDegrees, destinationParam, waypointsParam,
      sectionCount: sections.length,
    };
    const endpointGap = getSimulationEndpointGap(
      result.routeCoordinates, originCoordinate, destinationCoordinate, origin.name, destination.name
    ) || (originalStopIndexes.length ? getSimulationEndpointGap(
      result.routeCoordinates, baseStops[0], baseStops.at(-1), origin.name, destination.name
    ) : "");
    if (endpointGap) {
      endpointGapReason ||= endpointGap;
      continue;
    }
    if (reference) {
      const legs = assessSimulationLegs(reference, requestStops, sections);
      const legIssues = legs.filter(leg => leg.reason);
      const assessment = assessSimulationRoute(reference, result);
      const reason = legIssues.map(issue => issue.reason).join(" / ") || assessment.reason;
      const originalStopNames = originalStopIndexes.map(index => candidateStops[index].name);
      if (reason) {
        firstRejectedReason ||= reason;
        const deviation = legs.length && legs.length === reference.legs.length
          ? legs.reduce((sum, leg) => sum + leg.deviationMeters, 0)
          : assessment.deviationMeters;
        if (result.routeCoordinates.length >= 2 && result.distanceMeters > 0 && result.driveSeconds > 0
          && deviation < bestDeviation) {
          bestDeviation = deviation;
          unverifiedResult = { ...result, validation: { status: "review", reason, originalStopNames } };
        }
        if (!candidate.guides && !triedAutomaticGuide && legIssues.length) {
          const guideAttempts = buildSimulationGuideAttempts(candidate, legIssues, segment.length);
          requestAttempts.unshift(...guideAttempts);
          triedAutomaticGuide = guideAttempts.length > 0;
        }
        const detourLegs = legIssues.filter(leg => leg.hasDetour);
        if (!candidate.guides && !triedOriginalStops && (assessment.hasDetour || detourLegs.length)) {
          triedOriginalStops = true;
          requestAttempts.unshift(...buildSimulationOriginalStopAttempts(originalStops, detourLegs));
        }
        continue;
      }
      result.validation = {
        status: "accepted",
        automaticGuideCount: candidate.guides?.length || 0,
        originalStopNames,
        rejectedReason: firstRejectedReason,
      };
    }
    return result;
  }

  if (unverifiedResult) return { ...unverifiedResult, attempts };

  return {
    attempts, originParam, originHeadingDegrees, destinationParam, waypointsParam,
    endpointRoadEventCode,
    validation: { status: "review", reason: endpointGapReason || firstRejectedReason || lastErrorText || "그린 경로와 일치하는 결과를 찾을 수 없습니다." },
  };
}

function buildSimulationChunkPayload(segment, segmentIndex, segmentResult) {
  return {
    chunkIndex: Number(segmentIndex || 1),
    originParam: segmentResult.originParam,
    originHeadingDegrees: segmentResult.originHeadingDegrees ?? null,
    destinationParam: segmentResult.destinationParam,
    waypointsParam: segmentResult.waypointsParam || "",
    attempts: Number(segmentResult.attempts || 0),
    distanceMeters: segmentResult.distanceMeters ?? null,
    driveSeconds: segmentResult.driveSeconds ?? null,
    sectionCount: Number(segmentResult.sectionCount || 0),
    coordinates: Array.isArray(segmentResult.routeCoordinates) ? segmentResult.routeCoordinates : [],
    validation: segmentResult.validation,
    stops: (Array.isArray(segment) ? segment : []).map((point) => ({
      name: point.name,
      lat: point.lat,
      lng: point.lng,
      candidateCoordinates: point.candidateCoordinates,
      originalLat: Number.isFinite(point.originalLat) ? point.originalLat : point.lat,
      originalLng: Number.isFinite(point.originalLng) ? point.originalLng : point.lng,
      snappedLat: point.lat,
      snappedLng: point.lng,
      snappedToPath: Boolean(point.snappedToPath),
      snapDistanceMeters: point.snapDistanceMeters == null ? null : Number(point.snapDistanceMeters),
      isVirtual: point.isVirtual === true,
      isSimulationCorrection: point.isSimulationCorrection === true,
      pathIndex: Number.isFinite(point.pathIndex) ? Number(point.pathIndex) : null,
      routeStopIndex: Number.isFinite(point.routeStopIndex) ? Number(point.routeStopIndex) : null,
      requestedOrder: Number.isFinite(point.requestedOrder) ? Number(point.requestedOrder) : null,
    })),
  };
}

function saveExportFile(fileName, content, res, successPayloadBuilder, targetDir = EXPORTS_DIR) {
  const requestedFileName = String(fileName || "export.txt");
  const safeFileName = path.basename(requestedFileName).replace(/[^\w.-]/g, "_") || "export.txt";
  const outputPath = path.join(targetDir, safeFileName);

  ensureDir(targetDir, (mkdirError) => {
    if (mkdirError) {
      sendJson(res, 500, { error: "Failed to prepare export directory" });
      return;
    }

    fs.writeFile(outputPath, content, "utf8", (writeError) => {
      if (writeError) {
        sendJson(res, 500, { error: "Failed to write export file" });
        return;
      }

      sendJson(res, 200, successPayloadBuilder(outputPath));
    });
  });
}

function appendDebugLog(payload, res) {
  const line = `${new Date().toISOString()} ${JSON.stringify(payload)}${os.EOL}`;
  fs.appendFile(DEBUG_RENAME_LOG, line, "utf8", (error) => {
    if (error) {
      sendJson(res, 500, { error: "Failed to write debug log" });
      return;
    }
    sendJson(res, 200, { ok: true });
  });
}

async function requestOpenAiAnalysis(payload) {
  if (!OPENAI_API_KEY) {
    return {
      model: null,
      message:
        "OPENAI_API_KEY가 설정되지 않아 로컬 분석 결과만 저장했습니다. 환경변수를 설정하면 GPT 요약과 최적화 제안을 함께 생성합니다.",
    };
  }

  const prompt = [
    "당신은 버스/정류장 노선 데이터 분석가입니다.",
    "입력 데이터에는 노선별 포인트와 경로 좌표, 그리고 로컬 분석 결과가 포함됩니다.",
    "해야 할 일:",
    "1. 반경 30m 내 중복 정류장 후보를 해석한다.",
    "2. 노선 간 경로 중복 구간 후보를 해석한다.",
    "3. 운영상 의미 있는 중복과 단순 근접을 구분한다.",
    "4. 최적화 우선순위를 제안한다.",
    "출력 형식:",
    "- summary: 4문장 이내 요약",
    "- duplicate_stop_insights: 문자열 배열",
    "- overlapping_path_insights: 문자열 배열",
    "- optimization_actions: 문자열 배열",
    "- risks: 문자열 배열",
    "",
    JSON.stringify(payload),
  ].join("\n");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: "route_analysis",
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              summary: { type: "string" },
              duplicate_stop_insights: {
                type: "array",
                items: { type: "string" },
              },
              overlapping_path_insights: {
                type: "array",
                items: { type: "string" },
              },
              optimization_actions: {
                type: "array",
                items: { type: "string" },
              },
              risks: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: [
              "summary",
              "duplicate_stop_insights",
              "overlapping_path_insights",
              "optimization_actions",
              "risks",
            ],
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API request failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();
  let parsed = null;

  if (result.output_text) {
    parsed = JSON.parse(result.output_text);
  } else if (Array.isArray(result.output)) {
    for (const item of result.output) {
      for (const content of item.content || []) {
        if (content.type === "output_text" && content.text) {
          parsed = JSON.parse(content.text);
          break;
        }
      }
      if (parsed) {
        break;
      }
    }
  }

  if (!parsed) {
    throw new Error("OpenAI response did not contain parseable analysis output");
  }

  return {
    model: OPENAI_MODEL,
    message: "GPT 분석이 포함되었습니다.",
    analysis: parsed,
  };
}

http
  .createServer((req, res) => {
    const host = req.headers.host || "";

    if (host.startsWith("127.0.0.1:")) {
      res.writeHead(302, {
        Location: `http://localhost:${PORT}${req.url || "/"}`,
      });
      res.end();
      return;
    }

    if (req.method === "GET" && req.url === "/health") {
      sendJson(res, 200, {
        ok: true,
        port: PORT,
        build: SERVER_BUILD_TAG,
        openAiConfigured: Boolean(OPENAI_API_KEY),
        kakaoMobilityConfigured: Boolean(KAKAO_MOBILITY_REST_API_KEY),
        kakaoMobilityKeySource: process.env.KAKAO_MOBILITY_REST_API_KEY ? "env" : (LOCAL_SERVER_ENV.KAKAO_MOBILITY_REST_API_KEY ? "server.local.env" : "missing"),
      });
      return;
    }

    if (req.method === "POST" && req.url === "/api/save-kml") {
      readRequestBody(req)
        .then((rawBody) => {
          const payload = parseJsonBody(rawBody);
          const requestedFileName = String(payload.fileName || "autosaved-map.kml");
          const safeFileName = path.basename(requestedFileName).replace(/[^\w.-]/g, "_") || "autosaved-map.kml";
          const fileName = safeFileName.toLowerCase().endsWith(".kml") ? safeFileName : `${safeFileName}.kml`;
          const content = String(payload.content || "");
          const targetDir = payload.storage === "temp" ? TEMP_EXPORTS_DIR : EXPORTS_DIR;

          if (!content.trim()) {
            sendJson(res, 400, { error: "Missing KML content" });
            return;
          }

          saveExportFile(fileName, content, res, (outputPath) => ({
                ok: true,
                savedPath: outputPath,
              }), targetDir);
        })
        .catch(() => {
          sendJson(res, 400, { error: "Invalid JSON payload" });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/save-analysis") {
      readRequestBody(req)
        .then((rawBody) => {
          const payload = parseJsonBody(rawBody);
          const content = JSON.stringify(payload.report || {}, null, 2);
          saveExportFile("analysis-report.json", content, res, (outputPath) => ({
            ok: true,
            savedPath: outputPath,
          }));
        })
        .catch(() => {
          sendJson(res, 400, { error: "Invalid JSON payload" });
        });
      return;
    }

    if (req.method === "GET" && req.url === "/api/stop-ridership") {
      readRidershipStore()
        .then((store) => {
          sendJson(res, 200, {
            ok: true,
            updatedAt: store.updatedAt,
            records: store.records,
          });
        })
        .catch((error) => {
          sendJson(res, 500, { error: error.message || "Failed to read stop ridership store" });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/stop-ridership-import") {
      readRequestBody(req)
        .then(async (rawBody) => {
          const payload = parseJsonBody(rawBody);
          const incomingRecords = Array.isArray(payload.records) ? payload.records : [];
          const parsedRecords = incomingRecords.map(normalizeRidershipRecord).filter(Boolean);
          const existingStore = await readRidershipStore();
          const recordMap = new Map(existingStore.records.map((record) => [record.stopKey, record]));
          let savedCount = 0;
          let clearedCount = 0;

          parsedRecords.forEach((record) => {
            if (record.boardingCount == null) {
              if (recordMap.delete(record.stopKey)) {
                clearedCount += 1;
              }
              return;
            }

            recordMap.set(record.stopKey, record);
            savedCount += 1;
          });

          const nextStore = {
            updatedAt: new Date().toISOString(),
            records: Array.from(recordMap.values()).sort((left, right) =>
              String(left.stopKey).localeCompare(String(right.stopKey), "ko")
            ),
          };

          await writeJsonFile(RIDERSHIP_STORE_PATH, nextStore);
          sendJson(res, 200, {
            ok: true,
            updatedAt: nextStore.updatedAt,
            recordCount: nextStore.records.length,
            savedCount,
            clearedCount,
          });
        })
        .catch((error) => {
          sendJson(res, 400, { error: error.message || "Invalid ridership import payload" });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/analyze-routes") {
      readRequestBody(req)
        .then(async (rawBody) => {
          const payload = parseJsonBody(rawBody);
          const dataset = payload.dataset || {};
          const localReport = payload.localReport || {};

          const gptResult = await requestOpenAiAnalysis({
            requested_at: new Date().toISOString(),
            dataset,
            local_report: localReport,
          });

          sendJson(res, 200, {
            ok: true,
            gpt: gptResult.analysis || null,
            model: gptResult.model,
            message: gptResult.message,
          });
        })
        .catch((error) => {
          sendJson(res, 500, { error: error.message || "Analysis request failed" });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/design-route") {
      readRequestBody(req)
        .then(async (rawBody) => {
          if (!KAKAO_MOBILITY_REST_API_KEY) {
            sendJson(res, 500, { error: "KAKAO_MOBILITY_REST_API_KEY 환경변수가 설정되지 않았습니다." });
            return;
          }

          const payload = parseJsonBody(rawBody);
          const points = Array.isArray(payload.points) ? payload.points : [];
          const designOptions = normalizeDesignRouteOptions(payload.options);
          const routeName = String(payload.routeName || "설계 노선");

          if (points.length < 2) {
            sendJson(res, 400, { error: "노선 설계를 하려면 포인트가 2개 이상 필요합니다." });
            return;
          }

          const origin = points[0];
          const destination = points[points.length - 1];
          const waypoints = points.slice(1, -1).map((point) => ({
            x: Number(point.lng),
            y: Number(point.lat),
            name: String(point.name || "경유지"),
          }));

          const kakaoResponse = await fetch("https://apis-navi.kakaomobility.com/v1/waypoints/directions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `KakaoAK ${KAKAO_MOBILITY_REST_API_KEY}`,
            },
            body: JSON.stringify({
              origin: {
                x: Number(origin.lng),
                y: Number(origin.lat),
                name: String(origin.name || "출발지"),
              },
              destination: {
                x: Number(destination.lng),
                y: Number(destination.lat),
                name: String(destination.name || "도착지"),
              },
              waypoints,
              summary: false,
              ...designOptions,
            }),
          });

          if (!kakaoResponse.ok) {
            const errorText = await kakaoResponse.text();
            sendJson(res, kakaoResponse.status, {
              error: `카카오 모빌리티 노선 설계 요청 실패: ${errorText}`,
            });
            return;
          }

          const result = await kakaoResponse.json();
          sendJson(res, 200, {
            ok: true,
            routeName,
            options: designOptions,
            routes: result.routes || [],
          });
        })
        .catch((error) => {
          sendJson(res, 500, { error: error.message || "Route design request failed" });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/simulate-route-times") {
      readRequestBody(req)
        .then(async (rawBody) => {
          if (!KAKAO_MOBILITY_REST_API_KEY) {
            sendJson(res, 500, { error: "KAKAO_MOBILITY_REST_API_KEY 환경변수가 설정되지 않았습니다." });
            return;
          }

          const payload = normalizeRouteTimeSimulationPayload(parseJsonBody(rawBody));
          if (!payload.routes.length) {
            sendJson(res, 400, { error: "시뮬레이션할 노선 정보가 없습니다." });
            return;
          }
          if (!payload.departureSlots.length) {
            sendJson(res, 400, { error: "시뮬레이션할 시간대 정보가 없습니다." });
            return;
          }

          const routes = [];
          for (const route of payload.routes) {
            const simulations = [];
            for (const slot of payload.departureSlots) {
              let driveSeconds = 0;
              let distanceMeters = 0;
              const chunks = [];
              let chunkIndex = 0;
              for (const segment of route.segments) {
                const segmentResult = await requestKakaoFutureDirectionsSafe(segment, slot.departureTime, route.segmentReferences[chunkIndex]);
                driveSeconds += Number(segmentResult.driveSeconds || 0);
                distanceMeters += Number(segmentResult.distanceMeters || 0);
                chunkIndex += 1;
                chunks.push(buildSimulationChunkPayload(segment, chunkIndex, segmentResult));
              }

              const dwellSecondsTotal = Math.max(0, route.stopCount - 1) * payload.options.stopDwellSeconds;
              const needsReview = chunks.some(chunk => chunk.validation?.status === "review");
              const hasCompleteEstimate = chunks.every(chunk => Number.isFinite(chunk.driveSeconds) && Number.isFinite(chunk.distanceMeters));
              simulations.push({
                label: slot.label,
                departureTime: slot.departureTime,
                needsReview,
                driveSeconds: hasCompleteEstimate ? Math.round(driveSeconds) : null,
                dwellSecondsTotal: Math.round(dwellSecondsTotal),
                totalSeconds: hasCompleteEstimate ? Math.round(driveSeconds + dwellSecondsTotal) : null,
                distanceMeters: hasCompleteEstimate ? Number(distanceMeters.toFixed(1)) : null,
                chunks,
              });
            }

            routes.push({
              routeName: route.routeName,
              stopCount: route.stopCount,
              segmentCount: route.segmentCount,
              segmentReferences: route.segmentReferences,
              simulations,
            });
          }

          sendJson(res, 200, {
            ok: true,
            generatedAt: new Date().toISOString(),
            departureSlots: payload.departureSlots,
            routes,
          });
        })
        .catch((error) => {
          sendJson(res, 500, { error: `[${SERVER_BUILD_TAG}] ${error.message || "Route time simulation request failed"}` });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/recalculate-route-time-segment") {
      readRequestBody(req)
        .then(async (rawBody) => {
          if (!KAKAO_MOBILITY_REST_API_KEY) {
            sendJson(res, 500, { error: "KAKAO_MOBILITY_REST_API_KEY ?섍꼍蹂?섍? ?ㅼ젙?섏? ?딆븯?듬땲??" });
            return;
          }
          const payload = parseJsonBody(rawBody);
          const routeName = String(payload?.routeName || "").trim();
          const departureTime = String(payload?.departureTime || "").trim();
          const segmentIndex = Math.max(1, Math.round(Number(payload?.segmentIndex || 1)));
          const segment = Array.isArray(payload?.segment)
            ? payload.segment.map(normalizeSimulationPointWithCandidates).filter(Boolean)
            : [];
          if (!routeName || !departureTime || segment.length < 2) {
            sendJson(res, 400, { error: "구간 재계산 요청 정보가 올바르지 않습니다." });
            return;
          }
          const segmentResult = await requestKakaoFutureDirectionsSafe(segment, departureTime, normalizeSimulationRouteReference(payload.reference));
          sendJson(res, 200, {
            ok: true,
            routeName,
            departureTime,
            segmentIndex,
            chunk: buildSimulationChunkPayload(segment, segmentIndex, segmentResult),
          });
        })
        .catch((error) => {
          sendJson(res, 500, { error: `[${SERVER_BUILD_TAG}] ${error.message || "Segment recalculation failed"}` });
        });
      return;
    }

    if (req.method === "POST" && req.url === "/api/debug-rename-route") {
      readRequestBody(req)
        .then((rawBody) => {
          const payload = parseJsonBody(rawBody);
          appendDebugLog(payload, res);
        })
        .catch(() => {
          sendJson(res, 400, { error: "Invalid JSON payload" });
        });
      return;
    }

    const requestUrl = new URL(req.url || "/", `http://${host || `localhost:${PORT}`}`);
    if (req.method === "GET" && requestUrl.pathname === "/api/public-facilities") {
      const type = requestUrl.searchParams.get("type");
      const district = requestUrl.searchParams.get("district") ?? undefined;
      if (!seoulPublicFacilities.supports(type)) {
        sendJson(res, 400, { error: "표시할 공공시설 유형을 선택하세요." });
        return;
      }
      if (district !== undefined && !seoulPublicFacilities.supportsDistrict(district)) {
        sendJson(res, 400, { error: "서울시 자치구를 선택하세요." });
        return;
      }
      seoulPublicFacilities.get(type, district)
        .then((result) => sendJson(res, 200, result))
        .catch((error) => sendJson(res, 503, { error: error.message }));
      return;
    }
    if (req.method === "GET" && requestUrl.pathname === "/api/stop-ridership/nearby") {
      const query = parseNearbyQuery(requestUrl.searchParams);
      if (!query) {
        sendJson(res, 400, { error: "정류장 좌표와 100m·300m·500m 중 하나의 반경을 입력하세요." });
        return;
      }
      seoulStopRidership.nearby(query)
        .then((summary) => sendJson(res, 200, summary))
        .catch((error) => sendJson(res, 503, { error: error.message }));
      return;
    }

    const urlPath = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
    const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(ROOT, safePath);

    if (!filePath.startsWith(ROOT)) {
      send(res, 403, "Forbidden", "text/plain; charset=utf-8");
      return;
    }

    fs.readFile(filePath, (error, data) => {
      if (error) {
        send(res, 404, "Not Found", "text/plain; charset=utf-8");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      const cacheHeaders =
        ext === ".html" || ext === ".js" || ext === ".css"
          ? {
              "Cache-Control": "no-store, no-cache, must-revalidate",
              Pragma: "no-cache",
              Expires: "0",
            }
          : {};
      send(res, 200, data, contentType, cacheHeaders);
    });
  })
  .listen(PORT, HOST, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Server build: ${SERVER_BUILD_TAG}`);
    console.log(`Kakao Mobility configured: ${Boolean(KAKAO_MOBILITY_REST_API_KEY)} (source: ${process.env.KAKAO_MOBILITY_REST_API_KEY ? "env" : (LOCAL_SERVER_ENV.KAKAO_MOBILITY_REST_API_KEY ? LOCAL_SERVER_ENV_PATH : "missing")})`);
  });
