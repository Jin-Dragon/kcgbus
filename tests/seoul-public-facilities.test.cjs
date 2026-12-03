const assert = require("node:assert/strict");
const test = require("node:test");
const { createSeoulPublicFacilities, normalizeFacilities } = require("../seoul-public-facilities");

test("the library layer filters district and deduplicates public records with validated coordinates", () => {
  const row = {
    LBRRY_SEQ_NO: 1, LBRRY_NAME: "답십리도서관", CODE_VALUE: "동대문구",
    ADRES: "서울특별시 동대문구 서울시립대로4길 75", XCNTS: "37.57319319", YDNTS: "127.0503606",
  };
  const districts = normalizeFacilities("library", [
    { ...row, XCNTS: "0", YDNTS: "0" }, row,
    { ...row, LBRRY_NAME: "성동도서관", ADRES: "서울특별시 성동구 고산자로 270" },
    { ...row, ADRES: "경기도 성남시 분당구" },
  ]);
  const records = districts.get("동대문구");
  assert.equal(records.length, 1);
  assert.deepEqual(records[0].coordinates, { lat: 37.57319319, lng: 127.0503606 });
  assert.equal(records[0].id, "library:1");
  assert.equal(districts.get("성동구")[0].name, "성동도서관");
  assert.equal(districts.size, 2);
});

test("public facility sources normalize different schemas and omit unnecessary welfare fields", () => {
  const gym = { FT_TITLE: "동대문구체육관", AR_CD_NAME: "동대문", FT_ADDR: "서울특별시 동대문구 답십리로 210-3" };
  const sports = normalizeFacilities("sports", [
    { ...gym, BK_CD_NAME: "공공체육시설" }, { ...gym, BK_CD_NAME: "학교체육시설" },
    { FT_IDX: "827", FT_TITLE: "중랑천제1체육공원 인라인스케이트장", BK_CD_NAME: "공공체육시설", AR_CD_NAME: "동대문" },
    { FT_IDX: 1103, FT_TITLE: "장평테니스장", BK_CD_NAME: "공공체육시설", AR_CD_NAME: "동대문" },
  ]).get("동대문구");
  assert.equal(sports.length, 2);
  assert.equal(sports[0].coordinates, null);
  assert.equal(sports[1].name, "장안1수변공원 인라인스케이트장");
  assert.equal(sports[1].address, "서울특별시 동대문구 장안동 25-2");
  const culture = { GNGU: "동대문구", X_COORD: "37.57", Y_COORD: "127.06" };
  const cultureByDistrict = normalizeFacilities("culture", [
    { ...culture, FAC_NAME: "답십리 영화미디어아트센터" }, { ...culture, FAC_NAME: "민간 갤러리" },
    { ...culture, GNGU: "서초구", FAC_NAME: "국립국악원", X_COORD: "37.48", Y_COORD: "127.01" },
    { ...culture, GNGU: "서초구", FAC_NAME: "구립 도서관", SUBJCODE: "도서관" },
  ]);
  assert.deepEqual(cultureByDistrict.get("동대문구").map(({ name }) => name), ["답십리 영화미디어아트센터"]);
  assert.deepEqual(cultureByDistrict.get("서초구").map(({ name }) => name), ["국립국악원"]);
  assert.deepEqual(cultureByDistrict.get("서초구")[0].coordinates, { lat: 37.48, lng: 127.01 });

  const welfare = {
    FCLT_CD: "A", JRSD_SGG_CD: "1123000000", FCLT_NM: "동대문구가족센터",
    FCLT_ADDR: "서울특별시 동대문구 청계천로", FCLT_DTL_1ADDR: "521 (용두동)",
    RPRS_NM: "대표자", BIZNO: "123", FCLT_MAIL_ADDR: "private@example.com",
  };
  const welfareByDistrict = normalizeFacilities("welfare", [welfare, {
    ...welfare, JRSD_SGG_CD: "1165000000", FCLT_NM: "서초구가족센터", FCLT_ADDR: "서울특별시 서초구 강남대로",
  }]);
  const [center] = welfareByDistrict.get("동대문구");
  assert.equal(center.address, "서울특별시 동대문구 청계천로 521");
  assert.equal(center.coordinates, null);
  assert.ok(!JSON.stringify(center).includes("private@example.com"));
  assert.ok(!Object.hasOwn(center, "BIZNO"));
  assert.equal(welfareByDistrict.get("서초구")[0].name, "서초구가족센터");
});

test("concurrent requests share a paginated load and upstream credentials stay on the server", async () => {
  const service = "SeoulPublicLibraryInfo";
  const requests = [];
  const client = createSeoulPublicFacilities({
    env: { SEOUL_FACILITIES_LIBRARY_API_KEY: "test-server-key" }, localKeys: {},
    request: async (address) => {
      const [, key, format, name, first, last] = new URL(address).pathname.split("/");
      assert.equal(key, "test-server-key");
      assert.equal(format, "json");
      assert.equal(name, service);
      requests.push([Number(first), Number(last)]);
      return { ok: true, json: async () => ({ [service]: {
        list_total_count: 1001, RESULT: { CODE: "INFO-000" },
        row: Array.from({ length: Number(last) - Number(first) + 1 }, (_, index) => ({
          LBRRY_SEQ_NO: Number(first) + index, LBRRY_NAME: `도서관 ${Number(first) + index}`,
          CODE_VALUE: Number(first) === 1001 ? "서초구" : "동대문구",
        })),
      } }) };
    },
  });
  const [left, right] = await Promise.all([client.get("library"), client.get("library", "서초구")]);
  assert.deepEqual(requests, [[1, 1000], [1001, 1001]]);
  assert.deepEqual(await client.get("library"), left);
  assert.equal(left.district, "동대문구");
  assert.equal(left.facilities.length, 1000);
  assert.equal(right.district, "서초구");
  assert.equal(right.facilities.length, 1);
  assert.deepEqual((await client.get("library", "종로구")).facilities, []);
  assert.ok(!JSON.stringify(left).includes("test-server-key"));
  assert.equal(client.supports("constructor"), false);
  assert.equal(client.supportsDistrict("양평군"), false);
});

test("every district in the selector is accepted by the facility API", () => {
  const html = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "index.html"), "utf8");
  const selector = html.match(/<select id="public-facilities-district"[^>]*>([\s\S]*?)<\/select>/)[1];
  const districts = [...selector.matchAll(/<option\b[^>]*>([^<]+)<\/option>/g)].map(([, name]) => name);
  const client = createSeoulPublicFacilities({ localKeys: {} });
  assert.equal(new Set(districts).size, 25);
  assert.ok(districts.every(client.supportsDistrict));
});

test("a server without facility credentials serves the dated public data bundle by district", async () => {
  const client = createSeoulPublicFacilities({
    env: {}, localKeys: {}, request: async () => assert.fail("a keyless request must use the bundled data"),
  });
  const [library, welfare] = await Promise.all([client.get("library", "서초구"), client.get("welfare", "동대문구")]);
  assert.equal(library.bundled, true);
  assert.equal(library.district, "서초구");
  assert.ok(library.facilities.length > 0);
  assert.ok(Number.isFinite(Date.parse(library.updatedAt)));
  assert.ok(welfare.facilities.every(({ operator }) => !operator));
});
