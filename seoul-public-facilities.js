const { readFileSync } = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { gunzipSync } = require("node:zlib");

const SEOUL_API = "http://openapi.seoul.go.kr:8088";
const CACHE_MS = 6 * 60 * 60 * 1000;
const PAGE_SIZE = 1000;
const DEFAULT_DISTRICT = "동대문구";
const DISTRICTS = new Map([
  ["11110", "종로구"], ["11140", "중구"], ["11170", "용산구"], ["11200", "성동구"], ["11215", "광진구"],
  ["11230", "동대문구"], ["11260", "중랑구"], ["11290", "성북구"], ["11305", "강북구"], ["11320", "도봉구"],
  ["11350", "노원구"], ["11380", "은평구"], ["11410", "서대문구"], ["11440", "마포구"], ["11470", "양천구"],
  ["11500", "강서구"], ["11530", "구로구"], ["11545", "금천구"], ["11560", "영등포구"], ["11590", "동작구"],
  ["11620", "관악구"], ["11650", "서초구"], ["11680", "강남구"], ["11710", "송파구"], ["11740", "강동구"],
]);
const DISTRICT_NAMES = new Set(DISTRICTS.values());

// 서울시 문화공간 자료에는 민간 시설도 있으므로, 사업 대상은 주민이 이용할 수 있는 공공 문화 거점으로 시작한다.
const DONGDAEMUN_CULTURE_NAMES = new Set([
  "답십리영화미디어아트센터", "동대문문화원", "서울시립대학교박물관", "서울한방진흥센터",
  "서울약령시한의약박물관", "선농단역사문화관", "서울풍물시장전통문화체험관",
  "서울풍물시장청춘일번가", "세종대왕기념관", "kocca콘텐츠문화광장",
]);
const RESIDENT_WELFARE_NAME = /사회복지관|노인(?:종합)?복지관|장애인복지관|경로당|어르신(?:문화|복지)센터|(?:가족|정신건강복지|수어통역)센터|우리동네키움센터|지역아동센터/;

// 서울시 체육시설 상세 페이지의 현행 명칭과 지번을 반영한다.
// https://sports.seoul.go.kr/main/facilities/facilities_view.do?ft_idx=827
const PUBLIC_SPORTS_LOCATIONS = new Map([
  ["827", {
    name: "장안1수변공원 인라인스케이트장", address: "서울특별시 동대문구 장안동 25-2",
    operator: "동대문구시설관리공단", detail: "인라인스케이트장",
  }],
]);

// 동대문구 문화체육시설 안내에서 폐쇄를 확인한 장평테니스장.
// https://www.ddm.go.kr/www/contents.do?key=846
const CLOSED_SPORTS_IDS = new Set(["1103"]);

// 동대문구 종합사회복지관 현황과 대조한 도로명 주소.
const PUBLIC_WELFARE_ADDRESSES = new Map([
  ["장안종합사회복지관", "서울특별시 동대문구 한천로18길 48"],
  ["휘경이문누리종합사회복지관", "서울특별시 동대문구 외대역동로 51"],
]);

const SOURCES = {
  library: {
    service: "SeoulPublicLibraryInfo", dataset: "OA-15480",
    select: (row) => ({
      id: row.LBRRY_SEQ_NO, name: row.LBRRY_NAME, district: row.CODE_VALUE, address: row.ADRES,
      lat: row.XCNTS, lng: row.YDNTS, detail: row.LBRRY_SE_NAME, hours: row.OP_TIME,
    }),
  },
  sports: {
    service: "facilities", dataset: "OA-21779",
    select: (row) => clean(row.BK_CD_NAME) === "공공체육시설" && !CLOSED_SPORTS_IDS.has(clean(row.FT_IDX)) && ({
      id: row.FT_IDX, name: row.FT_TITLE, district: row.AR_CD_NAME, address: row.FT_ADDR,
      operator: row.FT_ORG, detail: row.FT_KIND_NAME, hours: row.FT_WD_TIME, status: row.FT_OPERATION_NAME,
      ...PUBLIC_SPORTS_LOCATIONS.get(clean(row.FT_IDX)),
    }),
  },
  culture: {
    service: "culturalSpaceInfo", dataset: "OA-15487",
    select: (row) => ({
      id: row.NUM, name: row.FAC_NAME, district: row.GNGU, address: row.ADDR,
      lat: row.X_COORD, lng: row.Y_COORD, detail: row.SUBJCODE, hours: row.OPENHOUR, website: row.HOMEPAGE,
    }),
  },
  welfare: {
    service: "welfareEqpDef", dataset: "OA-23025",
    select: (row) => {
      const code = clean(row.JRSD_SGG_CD).match(/^(\d{5})(?:00000)?$/)?.[1];
      const district = DISTRICTS.get(code);
      if (!district || !RESIDENT_WELFARE_NAME.test(nameKey(row.FCLT_NM))) return null;
      return {
        id: row.FCLT_CD, name: row.FCLT_NM, district,
        address: (district === DEFAULT_DISTRICT && PUBLIC_WELFARE_ADDRESSES.get(nameKey(row.FCLT_NM))) || welfareAddress(row),
        detail: row.CFB_NM,
      };
    },
  },
};

function clean(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function nameKey(value) {
  return clean(value).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function welfareAddress(row) {
  const base = clean(row.FCLT_ADDR);
  const detail = clean(row.FCLT_DTL_1ADDR);
  // 주소 본문에 도로명까지만 있고 건물번호가 상세 필드에 오는 경우가 많다.
  const number = detail.match(/^\d+(?:-\d+)?(?=$|[\s,(])/)?.[0];
  return number && base && !/\d$/.test(base) ? `${base} ${number}` : base;
}

function facilityDistrict(district, address) {
  const withoutSeoul = address.replace(/^서울(?:특별시|시)?\s+/, "");
  if (withoutSeoul === address && /^(?:[가-힣]+(?:시|도)|경기|인천|부산|대구|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주)\s/.test(address)) return null;
  const addressDistrict = withoutSeoul.match(/^([가-힣]+구)(?=\s|$)/)?.[1];
  const normalized = addressDistrict || (district.endsWith("구") ? district : `${district}구`);
  return DISTRICT_NAMES.has(normalized) ? normalized : null;
}

function isPublicCulture(fields, district) {
  const key = nameKey(fields.name);
  if (district === DEFAULT_DISTRICT) return DONGDAEMUN_CULTURE_NAMES.has(key);
  if (clean(fields.detail) === "도서관") return false;
  const districtPrefix = district.slice(0, -1);
  return /^(?:국립|서울(?:특별)?시립|구립|시립)/.test(key)
    || /생활문화센터$/.test(key)
    || ["문화원", "문화예술회관", "문화회관", "아트센터", "구민회관"].some((suffix) => key === `${districtPrefix}${suffix}`)
    || /^(?:https?:\/\/)?(?:[\w-]+\.)+go\.kr(?:[/:?#]|$)/i.test(clean(fields.website));
}

function normalizeFacilities(type, rows) {
  const source = SOURCES[type];
  const byDistrict = new Map();
  for (const row of rows) {
    const fields = source.select(row);
    if (!fields) continue;
    const name = clean(fields.name);
    const address = clean(fields.address);
    const district = facilityDistrict(clean(fields.district), address);
    if (!name || !district || (type === "culture" && !isPublicCulture(fields, district))) continue;
    const lat = Number(fields.lat);
    const lng = Number(fields.lng);
    const coordinates = lat >= 37.40 && lat <= 37.72 && lng >= 126.73 && lng <= 127.20
      ? { lat, lng } : null;
    if (!byDistrict.has(district)) byDistrict.set(district, new Map());
    const records = byDistrict.get(district);
    const id = clean(fields.id);
    const unique = `${nameKey(name)}|${address.replace(/\s+/g, "") || id}`;
    const previous = records.get(unique);
    if (previous?.coordinates || (previous && !coordinates)) continue;
    records.set(unique, {
      id: `${type}:${id || unique}`, name, address, coordinates,
      operator: clean(fields.operator), detail: clean(fields.detail), hours: clean(fields.hours), status: clean(fields.status),
    });
  }
  for (const [district, records] of byDistrict) {
    byDistrict.set(district, [...records.values()].sort((left, right) => left.name.localeCompare(right.name, "ko")));
  }
  return byDistrict;
}

function readLocalKeys() {
  try {
    const config = path.join(process.env.LOCALAPPDATA || os.homedir(), "WonderLinx", "seoul-public-facilities", "local.env");
    return Object.fromEntries(readFileSync(config, "utf8").split(/\r?\n/)
      .map((line) => line.match(/^(SEOUL_FACILITIES_[A-Z]+_API_KEY)\s*=\s*(\w+)\s*$/))
      .filter(Boolean).map(([, key, value]) => [key, value]));
  } catch {
    return {};
  }
}

function createSeoulPublicFacilities({
  request = fetch, env = process.env, localKeys = readLocalKeys(),
  fallbackPath = path.join(__dirname, "data", "seoul-public-facilities-snapshot.json.gz"),
} = {}) {
  const cache = new Map();
  const pending = new Map();
  let bundled;

  function fallbackFor(type) {
    if (bundled === undefined) {
      try {
        bundled = JSON.parse(gunzipSync(readFileSync(fallbackPath)));
      } catch {
        bundled = null;
      }
    }
    const source = bundled?.sources?.[type];
    return source && {
      type, sourceUrl: source.sourceUrl, updatedAt: source.updatedAt,
      byDistrict: new Map(Object.entries(source.districts)), bundled: true,
    };
  }

  function apiKey(type) {
    const name = `SEOUL_FACILITIES_${type.toUpperCase()}_API_KEY`;
    return env[name] || localKeys[name] || env.SEOUL_OPEN_DATA_API_KEY;
  }

  async function load(type) {
    const { service, dataset } = SOURCES[type];
    const key = apiKey(type);
    if (!key) {
      const fallback = fallbackFor(type);
      if (fallback) return fallback;
      throw new Error("서울시 공공시설 자료를 불러올 수 없습니다.");
    }

    async function fetchPage(first, last) {
      let payload;
      try {
        const response = await request(`${SEOUL_API}/${encodeURIComponent(key)}/json/${service}/${first}/${last}/`, {
          redirect: "error", signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) throw new Error();
        payload = await response.json();
      } catch {
        throw new Error("서울 열린데이터광장에 연결할 수 없습니다. 잠시 뒤 다시 시도하세요.");
      }
      const data = payload[service];
      const code = data?.RESULT?.CODE || payload.RESULT?.CODE;
      const total = Number(data?.list_total_count);
      if (code === "INFO-200") return { total: 0, rows: [] };
      if (code !== "INFO-000" || !Number.isSafeInteger(total) || total < 1 || total > 30000
          || !Array.isArray(data.row) || data.row.length !== Math.min(last, total) - first + 1) {
        throw new Error("서울시 공공시설 자료를 읽지 못했습니다. API 연결을 확인하세요.");
      }
      return { total, rows: data.row };
    }

    const first = await fetchPage(1, PAGE_SIZE);
    const pages = [first];
    for (let start = PAGE_SIZE + 1; start <= first.total; start += PAGE_SIZE * 3) {
      const requests = [];
      for (let page = start; page < start + PAGE_SIZE * 3 && page <= first.total; page += PAGE_SIZE) {
        requests.push(fetchPage(page, Math.min(page + PAGE_SIZE - 1, first.total)));
      }
      pages.push(...await Promise.all(requests));
    }
    if (pages.some((page) => page.total !== first.total)) throw new Error("공공시설 자료가 갱신 중입니다. 다시 시도하세요.");
    return {
      type, sourceUrl: `https://data.seoul.go.kr/dataList/${dataset}/S/1/datasetView.do`,
      updatedAt: new Date().toISOString(), byDistrict: normalizeFacilities(type, pages.flatMap((page) => page.rows)),
    };
  }

  function getSource(type) {
    const previous = cache.get(type);
    if (previous && previous.expiresAt > Date.now()) return Promise.resolve(previous.result);
    if (!pending.has(type)) {
      const promise = load(type).then((result) => {
        cache.set(type, { expiresAt: Date.now() + CACHE_MS, result });
        return result;
      }).catch((error) => {
        const cached = previous?.result || fallbackFor(type);
        if (!cached) throw error;
        const result = { ...cached, stale: true };
        cache.set(type, { expiresAt: Date.now() + 60000, result });
        return result;
      }).finally(() => pending.delete(type));
      pending.set(type, promise);
    }
    return pending.get(type);
  }

  async function get(type, district = DEFAULT_DISTRICT) {
    const { byDistrict, ...source } = await getSource(type);
    return { ...source, district, facilities: byDistrict.get(district) || [] };
  }

  return { get, supports: (type) => Object.hasOwn(SOURCES, type), supportsDistrict: (district) => DISTRICT_NAMES.has(district) };
}

module.exports = { createSeoulPublicFacilities, normalizeFacilities };
