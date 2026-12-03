(function () {
  const SYMBOLS = { library: "도", sports: "체", culture: "문", welfare: "복" };
  const LABELS = { library: "도서관", sports: "체육시설", culture: "문화시설", welfare: "복지시설" };
  const MISSING_LOCATION = "위치 미확인";
  const isDistrictAddress = (value, district) => (value || "").trim().split(/\s+/).slice(0, 2).includes(district);
  const nameKey = (value) => String(value || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const DETAIL_ORDER = ["welfare", "library", "sports", "culture"];

  function buildingAddress(value, district) {
    const address = String(value || "").normalize("NFKC").trim()
      .replace(/^(?:서울(?:특별시|시)?\s+)+/, "")
      .replace(/\s+/g, " ")
      .replace(/([가-힣])\s+(\d+[가-힣]?(?:번)?길)/g, "$1$2");
    const local = address.startsWith(`${district} `) ? address.slice(district.length + 1) : address;
    const match = local.match(/^(.+?(?:대로|로|길|동|가|리))\s*(산\s*)?(\d+(?:\s*-\s*\d+)?)(?=$|[\s,.(])/);
    if (!match) return "";
    return `서울특별시 ${district} ${match[1]} ${match[2] ? "산 " : ""}${match[3].replace(/\s/g, "")}`;
  }

  function createLayer(map, maps) {
    const panel = document.getElementById("public-facilities-panel");
    if (!panel) return;
    const districtSelect = panel.querySelector("#public-facilities-district");
    const inputs = [...panel.querySelectorAll("[data-facility-type]")];
    const focus = panel.querySelector("#public-facilities-focus");
    const status = panel.querySelector("#public-facilities-status");
    const geocoder = maps.services?.Geocoder ? new maps.services.Geocoder() : null;
    const places = maps.services?.Places ? new maps.services.Places() : null;
    const addressResults = new Map();
    const markers = new Map();
    let categories = new Map();
    let popup = null;
    let popupKey = null;

    function search(searcher, filter) {
      return new Promise((resolve) => {
        const timeout = window.setTimeout(() => resolve(null), 6000);
        try {
          searcher((results, resultStatus) => {
            window.clearTimeout(timeout);
            const entry = resultStatus === maps.services.Status.OK && results?.find(filter);
            if (!entry || !Number.isFinite(Number(entry.y)) || !Number.isFinite(Number(entry.x))) {
              resolve(null);
              return;
            }
            resolve({ lat: Number(entry.y), lng: Number(entry.x), address: resultAddress(entry) });
          });
        } catch {
          window.clearTimeout(timeout);
          resolve(null);
        }
      });
    }

    function resultAddress(entry) {
      return entry.road_address?.address_name || entry.road_address_name || entry.address?.address_name || entry.address_name;
    }

    async function locate(facility, district) {
      const address = buildingAddress(facility.address, district);
      if (facility.coordinates) return { ...facility.coordinates, address, basis: "서울시 제공 좌표" };
      if (geocoder && address) {
        if (!addressResults.has(address)) {
          addressResults.set(address, search((callback) => geocoder.addressSearch(address, callback),
            (entry) => isDistrictAddress(resultAddress(entry), district)));
        }
        const coords = await addressResults.get(address);
        if (coords) return { ...coords, address: buildingAddress(coords.address, district) || address, basis: "주소 검색 위치" };
      }
      if (places) {
        const coords = await search((callback) => places.keywordSearch(`서울 ${district} ${facility.name}`, callback),
          (entry) => isDistrictAddress(entry.road_address_name || entry.address_name, district)
            && nameKey(entry.place_name) === nameKey(facility.name));
        if (coords) return { ...coords, address: buildingAddress(coords.address, district) || address, basis: "시설명 검색 위치" };
      }
      return null;
    }

    function appendText(container, tag, value) {
      if (!value) return;
      const element = document.createElement(tag);
      element.textContent = value;
      container.append(element);
    }

    function appendSource(container, sourceUrl) {
      const source = document.createElement("a");
      source.href = sourceUrl;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.textContent = "서울 열린데이터광장";
      container.append(source);
    }

    function openDetails(key, members, position) {
      popup?.close();
      const content = document.createElement("div");
      content.className = "public-facility-info";
      const [{ facility, coords, sourceUrl }] = members;
      if (members.length === 1) {
        appendText(content, "strong", facility.name);
        for (const detail of [facility.address || coords.address,
          [facility.detail, facility.operator, facility.status].filter(Boolean).join(" · "), facility.hours, coords.basis]) {
          appendText(content, "p", detail);
        }
        appendSource(content, sourceUrl);
      } else {
        content.classList.add("is-group");
        appendText(content, "strong", coords.address);
        const seen = new Set();
        for (const type of DETAIL_ORDER) {
          const typeMembers = members.filter((item) => item.type === type && !seen.has(nameKey(item.facility.name)));
          if (!typeMembers.length) continue;
          appendText(content, "h4", LABELS[type]);
          const list = document.createElement("ul");
          for (const { facility: item } of typeMembers) {
            const name = nameKey(item.name);
            if (seen.has(name)) continue;
            seen.add(name);
            appendText(list, "li", item.name);
          }
          content.append(list);
          appendSource(content, typeMembers[0].sourceUrl);
        }
      }
      popup = new maps.InfoWindow({ position, content, removable: true, zIndex: 55 });
      popupKey = key;
      popup.open(map);
    }

    function buildMarker(key, members) {
      const [{ facility, coords }] = members;
      const types = new Set(members.map(({ type }) => type));
      const count = new Set(members.map(({ facility: item }) => nameKey(item.name))).size;
      const type = types.has("welfare") ? "welfare" : types.size > 1 ? "mixed" : members[0].type;
      const label = count === 1 ? facility.name : `${coords.address} 공공시설 ${count}곳`;
      const position = new maps.LatLng(coords.lat, coords.lng);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "public-facility-symbol public-facility-marker";
      button.dataset.type = type;
      button.title = label;
      button.setAttribute("aria-label", label);
      button.textContent = count > 1 ? String(count) : SYMBOLS[type];
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        openDetails(key, members, position);
      });
      return {
        members, position, button, coordinateKey: `${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`,
        overlay: new maps.CustomOverlay({ position, content: button, clickable: true, xAnchor: 0.5, yAnchor: 0.5, zIndex: 5 }),
      };
    }

    function render() {
      const addressGroups = new Map();
      const messages = [];
      for (const input of inputs) {
        const type = input.dataset.facilityType;
        const category = categories.get(type);
        const count = panel.querySelector(`[data-facility-count="${type}"]`);
        count.textContent = "";
        if (!category) continue;
        const { entries, loading, missing, error, sourceNotice } = category;
        count.textContent = loading ? "불러오는 중" : error ? "조회 실패" : `${entries.length}곳`;
        if (!input.checked) continue;
        for (const entry of entries) {
          const key = entry.coords.address ? entry.coords.address.replace(/\s/g, "") : entry;
          if (!addressGroups.has(key)) addressGroups.set(key, []);
          addressGroups.get(key).push(entry);
        }
        if (error) messages.push(error);
        if (missing) messages.push(`${LABELS[type]} ${MISSING_LOCATION} ${missing}곳`);
        if (sourceNotice) messages.push(sourceNotice);
      }

      for (const [key, marker] of markers) {
        const members = addressGroups.get(key);
        if (members?.length === marker.members.length && members.every((entry, index) => entry === marker.members[index])) continue;
        marker.overlay.setMap(null);
        markers.delete(key);
        if (popupKey === key) {
          popup?.close();
          popup = null;
          popupKey = null;
        }
      }
      for (const [key, members] of addressGroups) {
        if (markers.has(key)) continue;
        const marker = buildMarker(key, members);
        marker.overlay.setMap(map);
        markers.set(key, marker);
      }
      const positionGroups = new Map();
      for (const marker of markers.values()) {
        if (!positionGroups.has(marker.coordinateKey)) positionGroups.set(marker.coordinateKey, []);
        positionGroups.get(marker.coordinateKey).push(marker);
      }
      for (const group of positionGroups.values()) {
        group.forEach((marker, index) => marker.button.style.setProperty("--facility-offset", `${(index - (group.length - 1) / 2) * 24}px`));
      }
      focus.disabled = markers.size === 0;
      status.textContent = Array.from(new Set(messages)).join(" · ");
    }

    async function load(type) {
      const district = districtSelect.value;
      const selection = categories;
      const category = { entries: [], loading: true, missing: 0, error: "", sourceNotice: "" };
      selection.set(type, category);
      render();
      try {
        const query = new URLSearchParams({ type, district });
        const response = await fetch(`/api/public-facilities?${query}`);
        const data = await response.json();
        if (selection !== categories) return;
        if (!response.ok) throw new Error(data.error);
        if (data.bundled || data.stale) {
          const day = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" }).format(new Date(data.updatedAt));
          category.sourceNotice = `${day} 조회한 저장 자료를 표시합니다.`;
        }
        for (let start = 0; start < data.facilities.length; start += 6) {
          const batch = data.facilities.slice(start, start + 6);
          const coordinates = await Promise.all(batch.map((facility) => locate(facility, district)));
          if (selection !== categories) return;
          coordinates.forEach((coords, index) => {
            if (coords) category.entries.push({ type, facility: batch[index], coords, sourceUrl: data.sourceUrl });
            else category.missing += 1;
          });
        }
      } catch (error) {
        category.error = `${error.message || "공공시설을 불러오지 못했습니다."} 체크를 껐다 켜면 다시 시도합니다.`;
      } finally {
        category.loading = false;
        if (selection === categories) render();
      }
    }

    for (const input of inputs) {
      input.disabled = false;
      input.checked = false;
      input.addEventListener("change", () => {
        const type = input.dataset.facilityType;
        const category = categories.get(type);
        if (input.checked && (!category || category.error)) void load(type);
        else render();
      });
    }

    function focusFacilities() {
      const positions = [...markers.values()].map((marker) => marker.position);
      if (!positions.length) return;
      if (positions.every((point) => point.equals(positions[0]))) {
        map.panTo(positions[0]);
        return;
      }
      const bounds = new maps.LatLngBounds();
      positions.forEach((position) => bounds.extend(position));
      map.setBounds(bounds, 64, 64, 64, 64);
    }

    districtSelect.disabled = false;
    districtSelect.addEventListener("change", async () => {
      const selection = new Map();
      categories = selection;
      render();
      await Promise.all(inputs.filter((input) => input.checked).map((input) => load(input.dataset.facilityType)));
      if (categories === selection) focusFacilities();
    });
    focus.addEventListener("click", focusFacilities);
  }

  window.createWonderLinxPublicFacilities = createLayer;
})();
