(function () {
  const CUSTOM_POINTS_KEY = "kml-kakao-map.custom-points";
  const CUSTOM_PATHS_KEY = "kml-kakao-map.custom-paths";
  const OVERRIDES_KEY = "kml-kakao-map.point-overrides";
  const PATH_OVERRIDES_KEY = "kml-kakao-map.path-overrides";
  const ROUTE_SETTINGS_KEY = "kml-kakao-map.route-settings";
  const ROUTE_LIST_TITLES_KEY = "kml-kakao-map.route-list-titles";
  const ROUTE_GROUPS_KEY = "kml-kakao-map.route-groups";
  const UPLOADED_POINTS_KEY = "kml-kakao-map.uploaded-points";
  const UPLOADED_PATHS_KEY = "kml-kakao-map.uploaded-paths";
  const UPLOADED_FILE_SUMMARIES_KEY = "kml-kakao-map.uploaded-file-summaries";
  const OBSERVATION_AREAS_KEY = "kml-kakao-map.observation-areas";
  const UI_STATE_KEY = "kml-kakao-map.ui-state";
  const NEW_ROUTE_VALUE = "__new_route__";
  const TEMP_NEW_ROUTE_NAME = "__temp_new_route__";
  const DEFAULT_ROUTE_NAME = "기본 노선";
  const AUTO_SAVE_FILENAME = "autosaved-map.kml";
  const AUTO_SAVE_INTERVAL_MS = 10 * 60 * 1000;
  const UNDO_HISTORY_LIMIT = 10;
  const OPTIMIZATION_FEATURE_ENABLED = false;
  const ROUTE_TIME_SIMULATION_CHUNK_STOP_COUNT = 5;
  const ROUTE_TIME_SIMULATION_BASE_STOP_COUNT = ROUTE_TIME_SIMULATION_CHUNK_STOP_COUNT - 1;
  const ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN = "drawn";
  const ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO = "kakao";
  const RESEARCH_BASE_DWELL_SECONDS = 15;
  const DEFAULT_BUS_DELAY_PERCENT = 0;
  const OVERLAP_DISTANCE_THRESHOLD_METERS = 20;
  const POINT_CREATION_KIND_STOP = "stop";
  const POINT_CREATION_KIND_GUIDANCE = "guidance";
  const REGION_AVERAGE_SPEED_KMH = {
    "서울": { weekday: 13.9, saturday: 14.4, sunday: 15.2 },
    "부산": { weekday: 16.4, saturday: 16.8, sunday: 17.4 },
    "대구": { weekday: 15.9, saturday: 16.1, sunday: 16.4 },
    "인천": { weekday: 15.5, saturday: 15.7, sunday: 16.1 },
    "광주": { weekday: 16.7, saturday: 17.2, sunday: 17.3 },
    "대전": { weekday: 16.1, saturday: 16.4, sunday: 16.8 },
    "울산": { weekday: 21.8, saturday: 22.6, sunday: 23.7 },
    "세종": { weekday: 25.8, saturday: 26.4, sunday: 26.8 },
    "경기": { weekday: 21.6, saturday: 22.1, sunday: 22.9 },
    "강원": { weekday: 25.4, saturday: 26.0, sunday: 26.6 },
    "충북": { weekday: 23.8, saturday: 24.1, sunday: 24.6 },
    "충남": { weekday: 23.2, saturday: 23.7, sunday: 24.4 },
    "전북": { weekday: 22.1, saturday: 22.8, sunday: 23.7 },
    "전남": { weekday: 25.3, saturday: 25.3, sunday: 26.5 },
    "경북": { weekday: 27.1, saturday: 27.6, sunday: 28.2 },
    "경남": { weekday: 24.5, saturday: 25.2, sunday: 26.1 },
    "제주": { weekday: 25.6, saturday: 26.2, sunday: 26.5 },
  };
  const REGION_DETECTION_RULES = [
    { name: "서울", minLat: 37.41, maxLat: 37.72, minLng: 126.76, maxLng: 127.18 },
    { name: "인천", minLat: 37.33, maxLat: 37.75, minLng: 126.37, maxLng: 126.86 },
    { name: "경기", minLat: 36.88, maxLat: 38.30, minLng: 126.45, maxLng: 127.90 },
    { name: "부산", minLat: 35.01, maxLat: 35.39, minLng: 128.78, maxLng: 129.35 },
    { name: "대구", minLat: 35.71, maxLat: 36.02, minLng: 128.35, maxLng: 128.78 },
    { name: "광주", minLat: 35.05, maxLat: 35.28, minLng: 126.74, maxLng: 127.02 },
    { name: "대전", minLat: 36.20, maxLat: 36.50, minLng: 127.24, maxLng: 127.55 },
    { name: "울산", minLat: 35.35, maxLat: 35.75, minLng: 129.06, maxLng: 129.47 },
    { name: "세종", minLat: 36.43, maxLat: 36.67, minLng: 127.18, maxLng: 127.38 },
    { name: "강원", minLat: 37.02, maxLat: 38.62, minLng: 127.10, maxLng: 129.40 },
    { name: "충북", minLat: 36.08, maxLat: 37.30, minLng: 127.27, maxLng: 128.70 },
    { name: "충남", minLat: 35.97, maxLat: 37.10, minLng: 125.98, maxLng: 127.70 },
    { name: "전북", minLat: 35.23, maxLat: 36.15, minLng: 126.47, maxLng: 127.95 },
    { name: "전남", minLat: 34.17, maxLat: 35.53, minLng: 125.06, maxLng: 127.65 },
    { name: "경북", minLat: 35.53, maxLat: 37.30, minLng: 128.03, maxLng: 129.62 },
    { name: "경남", minLat: 34.58, maxLat: 35.90, minLng: 127.56, maxLng: 129.05 },
    { name: "제주", minLat: 33.10, maxLat: 33.60, minLng: 126.10, maxLng: 126.98 },
  ];

  const config = window.KAKAO_MAP_CONFIG || {};
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("file-input");
  const statusEl = document.getElementById("status");
  const fileCountEl = document.getElementById("file-count");
  const pointCountEl = document.getElementById("point-count");
  const fileListEl = document.getElementById("file-list");
  const saveKmlButtonEl = document.getElementById("save-kml-button");
  const saveResetButtonEl = document.getElementById("save-reset-button");
  const exportRidershipCsvButtonEl = document.getElementById("export-ridership-csv-button");
  const importRidershipCsvButtonEl = document.getElementById("import-ridership-csv-button");
  const ridershipFileInputEl = document.getElementById("ridership-file-input");
  const analyzeRoutesButtonEl = document.getElementById("analyze-routes-button");
  const compareRouteGroupsButtonEl = document.getElementById("compare-route-groups-button");
  const optimizeRoutesButtonEl = document.getElementById("optimize-routes-button");
  const showAllRoutesButtonEl = document.getElementById("show-all-routes-button");
  const hideAllRoutesButtonEl = document.getElementById("hide-all-routes-button");
  const routeGroupsEl = document.getElementById("route-groups");
  const routeGroupTemplateEl = document.getElementById("route-group-template");
  const routeGroupDialogEl = document.getElementById("route-group-dialog");
  const routePointListEl = document.getElementById("route-point-list");
  const routeMergePanelEl = document.getElementById("route-merge-panel");
  const routeMergeSummaryEl = document.getElementById("route-merge-summary");
  const mergeRouteASelectEl = document.getElementById("merge-route-a-select");
  const mergeRouteBSelectEl = document.getElementById("merge-route-b-select");
  const simpleMergeCheckboxEl = document.getElementById("simple-merge-checkbox");
  const mergeRoutesButtonEl = document.getElementById("merge-routes-button");
  const viewMergedRouteButtonEl = document.getElementById("view-merged-route-button");
  const pointDetailsSectionEl = document.getElementById("point-details-section");
  const pointDetailsToggleEl = document.getElementById("point-details-toggle");
  const pointFormSectionEl = document.getElementById("point-form-section");
  const pointFormToggleEl = document.getElementById("point-form-toggle");
  const pointDetailsEl = document.getElementById("point-details");
  const pointFormEl = document.getElementById("point-form");
  const pathDetailsEl = document.getElementById("path-details");
  const pathFormEl = document.getElementById("path-form");
  const addPointButtonEl = document.getElementById("add-point-button");
  const addGuidancePointButtonEl = document.getElementById("add-guidance-point-button");
  const resetPointButtonEl = document.getElementById("reset-point-button");
  const deletePointButtonEl = document.getElementById("delete-point-button");
  const moveRouteSelectEl = document.getElementById("move-route-select");
  const movePointButtonEl = document.getElementById("move-point-button");
  const formRouteSelectEl = document.getElementById("form-route-select");
  const newRouteFieldEl = document.getElementById("new-route-field");
  const newRouteNameEl = document.getElementById("form-new-route-name");
  const pathRouteSelectEl = document.getElementById("path-route-select");
  const pathNewRouteFieldEl = document.getElementById("path-new-route-field");
  const pathNewRouteNameEl = document.getElementById("path-new-route-name");
  const startPathDrawButtonEl = document.getElementById("start-path-draw-button");
  const startPathEditButtonEl = document.getElementById("start-path-edit-button");
  const designRouteButtonEl = document.getElementById("design-route-button");
  const resetDesignedRouteButtonEl = document.getElementById("reset-designed-route-button");
  const villageBusDesignPanelEl = document.getElementById("village-bus-design-panel");
  const villageBusRouteCaptionEl = document.getElementById("village-bus-route-caption");
  const villageBusDesignSummaryEl = document.getElementById("village-bus-design-summary");
  const designVillageBusRouteButtonEl = document.getElementById("design-village-bus-route-button");
  const resetVillageBusRouteButtonEl = document.getElementById("reset-village-bus-route-button");
  const villagePrioritySelectEl = document.getElementById("village-priority-select");
  let saveDesignedPathButtonEl = document.getElementById("save-designed-path-button");
  const editPointButtonEl = document.getElementById("edit-point-button");
  const finishPathButtonEl = document.getElementById("finish-path-button");
  const cancelPathButtonEl = document.getElementById("cancel-path-button");
  const deletePathButtonEl = document.getElementById("delete-path-button");
  const pathEditorHelpEl = document.getElementById("path-editor-help");
  const analysisModalEl = document.getElementById("analysis-modal");
  const analysisModalBodyEl = document.getElementById("analysis-modal-body");
  const analysisModalCloseEl = document.getElementById("analysis-modal-close");
  const analysisOverlapToggleEl = document.getElementById("analysis-overlap-toggle");
  const analysisCopyButtonEl = document.getElementById("analysis-copy-button");
  const routeTimeInlineModalEl = document.getElementById("route-time-inline-modal");
  const routeTimeInlineModalTitleEl = document.getElementById("route-time-inline-modal-title");
  const routeTimeInlineModalBodyEl = document.getElementById("route-time-inline-modal-body");
  const routeTimeInlineModalBackEl = document.getElementById("route-time-inline-modal-back");
  const routeTimeInlineModalCloseEl = document.getElementById("route-time-inline-modal-close");
  const mapWrapEl = document.querySelector(".map-wrap");
  const mapSearchPanelEl = document.getElementById("map-search-panel");
  const mapSearchToggleEl = document.getElementById("map-search-toggle");
  const mapSearchFormEl = document.getElementById("map-search-form");
  const mapSearchInputEl = document.getElementById("map-search-input");
  const mapSearchButtonEl = document.getElementById("map-search-button");
  const mapSearchClearEl = document.getElementById("map-search-clear");
  const roadviewToggleEl = document.getElementById("roadview-toggle");
  const roadviewPanelEl = document.getElementById("roadview-panel");
  const roadviewCloseEl = document.getElementById("roadview-close");
  const roadviewResizeHandleEl = document.getElementById("roadview-resize-handle");
  const roadviewEl = document.getElementById("roadview");
  const helpButtonEl = document.getElementById("help-button");
  const observationAreaNameEl = document.getElementById("observation-area-name");
  const observationAreaColorEl = document.getElementById("observation-area-color");
  const startObservationAreaButtonEl = document.getElementById("start-observation-area-button");
  const updateObservationAreaButtonEl = document.getElementById("update-observation-area-button");
  const moveObservationAreaButtonEl = document.getElementById("move-observation-area-button");
  const editObservationAreaButtonEl = document.getElementById("edit-observation-area-button");
  const saveObservationAreaButtonEl = document.getElementById("save-observation-area-button");
  const cancelObservationAreaButtonEl = document.getElementById("cancel-observation-area-button");
  const observationAreaListEl = document.getElementById("observation-area-list");

  const formEls = {
    name: document.getElementById("form-name"),
    fileName: document.getElementById("form-file-name"),
    lat: document.getElementById("form-lat"),
    lng: document.getElementById("form-lng"),
    isVirtual: document.getElementById("form-is-virtual"),
    description: document.getElementById("form-description"),
  };

  const pathFormEls = {
    name: document.getElementById("path-name"),
    description: document.getElementById("path-description"),
  };

  let map = null;
  let mapReady = false;
  let populationGridLayer = null;
  let stopEvidenceRadius = 300;
  let countedStopOverlay = null;
  let addPointMode = false;
  let addPointModeKind = POINT_CREATION_KIND_STOP;
  let guidanceInsertionAfterPointId = null;
  let drawPathMode = false;
  let editPathMode = false;
  let pathExtendMode = false;
  let selectedPathVertexIndex = null;
  let relocatePointId = null;
  let selectedRouteName = null;
  let mergeRouteAName = null;
  let mergeRouteBName = null;
  let latestMergedRouteName = null;
  let selectedPointId = null;
  let selectedPathId = null;
  let draggedRoutePointId = null;
  let draggedRouteName = null;
  let editingRouteName = null;
  let editingPointId = null;
  let copiedPointSnapshot = null;
  let routeCreationDialogEl = null;
  let routeCreationGroup = "default";
  let routeColorDialogEl = null;
  let routeColorTargetName = null;
  let pointListSearchQuery = "";
  let hasClearedSelection = false;
  let mapMouseMoveHandler = null;
  let activeAnalysisGroup = null;
  let highlightedRouteNames = [];

  let markers = [];
  let infoWindows = [];
  let polylines = [];
  let directionOverlays = [];
  let pathVertexMarkers = [];
  let pathPreviewPolyline = null;
  let pathPreviewDirectionOverlays = [];
  let pathContextMenuOverlay = null;
  let pointListContextMenuEl = null;
  let draftMarker = null;
  let analysisMarkers = [];
  let analysisPolylines = [];
  let analysisCircles = [];
  let analysisInfoWindows = [];
  let ridershipFocusMarkers = [];
  let ridershipFocusInfoWindows = [];
  let observationAreaPolygons = [];
  let observationAreaBorders = [];
  let observationAreaLabels = [];
  let observationAreaVertexMarkers = [];
  let observationAreaPreviewPolygon = null;
  let observationAreaEditMarkers = [];
  let hoveredObservationAreaId = null;
  let designedRouteInfoWindows = [];
  let mapSearchPlaces = null;
  let mapSearchMarker = null;
  let mapSearchInfoWindow = null;
  let mapSearchResultPosition = null;
  let roadview = null;
  let roadviewClient = null;
  let roadviewOverlay = null;
  let roadviewMarker = null;
  let roadviewDirectionOverlay = null;
  let roadviewDirectionAngle = 0;
  let roadviewPlacementActive = false;
  let roadviewAwaitingPlacement = false;
  let roadviewPanelOpen = false;
  let roadviewResizeObserver = null;
  let roadviewResizeState = null;
  let roadviewPositionListenerBound = false;
  let roadviewViewpointListenerBound = false;
  let latestAnalysisReport = null;
  let latestOptimizationPlan = null;
  let latestRidershipAnalysisReport = null;
  let latestRouteTimeSimulationReport = null;
  let analysisActive = false;
  let analysisOverlapVisible = true;
  let analysisCopyResetTimer = null;
  let observationAreas = loadJsonArray(OBSERVATION_AREAS_KEY).map(normalizeObservationArea);
  let observationAreaDrawMode = false;
  let observationAreaMoveMode = false;
  let observationAreaEditMode = false;
  let workingObservationAreaPoints = [];
  let selectedObservationAreaId = null;
  let observationAreaDragState = null;

  let uploadedPoints = loadJsonArray(UPLOADED_POINTS_KEY);
  let uploadedPaths = loadJsonArray(UPLOADED_PATHS_KEY);
  let uploadedFileSummaries = loadJsonArray(UPLOADED_FILE_SUMMARIES_KEY);
  let customPoints = loadJsonArray(CUSTOM_POINTS_KEY).map(normalizeCustomPoint);
  let customPaths = loadJsonArray(CUSTOM_PATHS_KEY);
  let pointOverrides = loadJsonObject(OVERRIDES_KEY);
  let pathOverrides = loadJsonObject(PATH_OVERRIDES_KEY);
  let routeSettings = loadJsonObject(ROUTE_SETTINGS_KEY);
  let routeGroups = loadRouteGroups();
  const savedUiState = loadJsonObject(UI_STATE_KEY);
  let workingPathCoordinates = [];
  let autoSaveTimer = null;
  let shouldFitMapToData = true;
  let undoHistory = [];
  let isRestoringUndo = false;
  let ridershipResultsWindowRef = null;
  let routeTimeConsoleWindowRef = null;
  let routeTimeConsoleReportId = null;
  let routeTimeSettingsWindowRef = null;
  let routeTimeInlineWindowMode = "";
  let routeTimeInlineFrameEl = null;
  let routeTimeInlineConsoleFrameEl = null;

  function setStatus(message, isError) {
    statusEl.textContent = message;
    statusEl.classList.toggle("error", Boolean(isError));
  }

  function normalizeRidershipValue(value) {
    if (value == null || value === "") {
      return null;
    }
    const normalized = Number(String(value).trim().replace(/,/g, ""));
    if (!Number.isFinite(normalized) || normalized < 0) {
      return null;
    }
    return Math.round(normalized);
  }

  function formatRidershipValue(value) {
    const normalized = normalizeRidershipValue(value);
    return normalized == null ? "" : normalized.toLocaleString("ko-KR");
  }

  function buildStopKey(routeName, stopName, lat, lng) {
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
      return "";
    }
    return [
      normalizeRouteName(routeName || DEFAULT_ROUTE_NAME),
      String(stopName || "").trim(),
      Number(lat).toFixed(6),
      Number(lng).toFixed(6),
    ].join("|");
  }

  function getPointStopKey(point) {
    if (!point) {
      return "";
    }
    return buildStopKey(point.routeName, point.name, point.lat, point.lng);
  }

  function logRenameRouteDebug(stage, payload = {}) {
    window.fetch("/api/debug-rename-route", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        stage,
        payload,
      }),
    }).catch(() => {});
  }

  function clearMapSearchResult() {
    if (mapSearchMarker) {
      mapSearchMarker.setMap(null);
      mapSearchMarker = null;
    }
    if (mapSearchInfoWindow) {
      mapSearchInfoWindow.close();
    }
    mapSearchResultPosition = null;
  }

  function setMapSearchCollapsed(collapsed) {
    const nextCollapsed = collapsed === true;
    mapSearchPanelEl?.classList.toggle("is-collapsed", nextCollapsed);
    if (mapSearchToggleEl) {
      mapSearchToggleEl.setAttribute("aria-expanded", String(!nextCollapsed));
      mapSearchToggleEl.setAttribute("aria-label", nextCollapsed ? "검색 펼치기" : "검색 접기");
      mapSearchToggleEl.textContent = nextCollapsed ? "+" : "−";
    }
  }

  function ensureRoadviewTools() {
    if (!window.kakao?.maps?.Roadview || !window.kakao?.maps?.RoadviewClient) {
      return false;
    }
    if (!roadview && roadviewEl) {
      roadview = new window.kakao.maps.Roadview(roadviewEl);
    }
    if (roadview && !roadviewPositionListenerBound) {
      roadviewPositionListenerBound = true;
      window.kakao.maps.event.addListener(roadview, "position_changed", syncRoadviewMarkerPosition);
    }
    if (roadview && !roadviewViewpointListenerBound) {
      roadviewViewpointListenerBound = true;
      window.kakao.maps.event.addListener(roadview, "viewpoint_changed", syncRoadviewMarkerDirection);
    }
    if (!roadviewClient) {
      roadviewClient = new window.kakao.maps.RoadviewClient();
    }
    if (!roadviewResizeObserver && roadviewPanelEl && typeof ResizeObserver === "function") {
      roadviewResizeObserver = new ResizeObserver(() => {
        if (roadview && typeof roadview.relayout === "function") {
          roadview.relayout();
        }
      });
      roadviewResizeObserver.observe(roadviewPanelEl);
    }
    return Boolean(roadview && roadviewClient);
  }

  function syncRoadviewMarkerPosition() {
    if (!roadviewPlacementActive || !roadview || !roadviewMarker) {
      return;
    }
    const position = typeof roadview.getPosition === "function" ? roadview.getPosition() : null;
    if (!position) {
      return;
    }
    setRoadviewMarkerPosition(position);
  }

  function syncRoadviewMarkerDirection() {
    if (!roadview || typeof roadview.getViewpoint !== "function") {
      return;
    }
    const viewpoint = roadview.getViewpoint();
    roadviewDirectionAngle = Number(viewpoint?.pan || 0);
    updateRoadviewDirectionOverlay();
  }

  function updateRoadviewButtonState() {
    if (!roadviewToggleEl) {
      return;
    }
    roadviewToggleEl.classList.toggle("is-active", roadviewPlacementActive);
    roadviewToggleEl.setAttribute("aria-pressed", String(roadviewPlacementActive));
    roadviewToggleEl.setAttribute("aria-label", roadviewPlacementActive ? "로드뷰 종료" : "로드뷰");
    roadviewToggleEl.setAttribute("title", roadviewPlacementActive ? "로드뷰 종료" : "로드뷰");
  }

  function setRoadviewPanelOpen(open) {
    roadviewPanelOpen = open === true;
    roadviewPanelEl?.classList.toggle("is-open", roadviewPanelOpen);
    roadviewPanelEl?.setAttribute("aria-hidden", String(!roadviewPanelOpen));
    window.setTimeout(() => {
      if (roadview && typeof roadview.relayout === "function") {
        roadview.relayout();
      }
    }, 80);
  }

  function closeRoadviewPanel() {
    setRoadviewPanelOpen(false);
    setStatus("로드뷰 창을 닫았습니다.", false);
  }

  function relayoutRoadviewSoon() {
    window.setTimeout(() => {
      if (roadview && typeof roadview.relayout === "function") {
        roadview.relayout();
      }
    }, 40);
  }

  function beginRoadviewResize(event) {
    if (!roadviewPanelEl) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const rect = roadviewPanelEl.getBoundingClientRect();
    roadviewResizeState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: rect.width,
      startHeight: rect.height,
    };
    roadviewPanelEl.classList.add("is-resizing");
    roadviewResizeHandleEl?.setPointerCapture?.(event.pointerId);
    window.addEventListener("pointermove", resizeRoadviewPanel);
    window.addEventListener("pointerup", finishRoadviewResize);
    window.addEventListener("pointercancel", finishRoadviewResize);
  }

  function resizeRoadviewPanel(event) {
    if (!roadviewResizeState || !roadviewPanelEl) {
      return;
    }
    const maxWidth = Math.max(320, window.innerWidth - 36);
    const maxHeight = Math.max(260, window.innerHeight - 36);
    const minWidth = 300;
    const minHeight = 220;
    const nextWidth = Math.min(maxWidth, Math.max(minWidth, roadviewResizeState.startWidth + (roadviewResizeState.startX - event.clientX)));
    const nextHeight = Math.min(maxHeight, Math.max(minHeight, roadviewResizeState.startHeight + (roadviewResizeState.startY - event.clientY)));
    roadviewPanelEl.style.width = `${Math.round(nextWidth)}px`;
    roadviewPanelEl.style.height = `${Math.round(nextHeight)}px`;
    if (roadview && typeof roadview.relayout === "function") {
      roadview.relayout();
    }
  }

  function finishRoadviewResize(event) {
    if (!roadviewResizeState) {
      return;
    }
    roadviewResizeHandleEl?.releasePointerCapture?.(roadviewResizeState.pointerId);
    roadviewResizeState = null;
    roadviewPanelEl?.classList.remove("is-resizing");
    window.removeEventListener("pointermove", resizeRoadviewPanel);
    window.removeEventListener("pointerup", finishRoadviewResize);
    window.removeEventListener("pointercancel", finishRoadviewResize);
    relayoutRoadviewSoon();
  }

  function setRoadviewMarkerPosition(position) {
    if (!position) {
      return;
    }
    if (roadviewMarker) {
      roadviewMarker.setPosition(position);
    }
    if (roadviewDirectionOverlay) {
      roadviewDirectionOverlay.setPosition(position);
    }
  }

  function ensureRoadviewDirectionOverlay(position) {
    if (!window.kakao?.maps?.CustomOverlay || !position) {
      return null;
    }
    if (!roadviewDirectionOverlay) {
      const content = document.createElement("div");
      content.className = "roadview-direction-overlay";
      const needle = document.createElement("div");
      needle.className = "roadview-direction-needle";
      content.appendChild(needle);
      roadviewDirectionOverlay = new window.kakao.maps.CustomOverlay({
        position,
        xAnchor: 0.5,
        yAnchor: 0.68,
        zIndex: 23,
        content,
      });
    } else {
      roadviewDirectionOverlay.setPosition(position);
    }
    roadviewDirectionOverlay.setMap(map);
    updateRoadviewDirectionOverlay();
    return roadviewDirectionOverlay;
  }

  function updateRoadviewDirectionOverlay() {
    const root = roadviewDirectionOverlay?.getContent?.();
    const element = root?.querySelector?.(".roadview-direction-needle");
    if (element) {
      element.style.transform = `translate(-50%, -100%) rotate(${roadviewDirectionAngle}deg)`;
    }
  }

  function createRoadviewMarker(position) {
    if (!mapReady || !map || !position) {
      return null;
    }
    const markerImage = createRoadviewMarkerImage();
    if (!roadviewMarker) {
      roadviewMarker = new window.kakao.maps.Marker({
        map,
        position,
        draggable: true,
        image: markerImage,
        title: "로드뷰 위치",
      });
      window.kakao.maps.event.addListener(roadviewMarker, "dragend", () => {
        openRoadviewAtPosition(roadviewMarker.getPosition());
      });
      window.kakao.maps.event.addListener(roadviewMarker, "click", () => {
        openRoadviewAtPosition(roadviewMarker.getPosition());
      });
    } else {
      roadviewMarker.setMap(map);
      if (markerImage && typeof roadviewMarker.setImage === "function") {
        roadviewMarker.setImage(markerImage);
      }
    }
    setRoadviewMarkerPosition(position);
    ensureRoadviewDirectionOverlay(position);
    return roadviewMarker;
  }

  function createRoadviewMarkerImage() {
    if (!window.kakao?.maps?.MarkerImage || !window.kakao?.maps?.Size || !window.kakao?.maps?.Point) {
      return null;
    }
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="42" height="48" viewBox="0 0 42 48">
        <filter id="shadow" x="-40%" y="-30%" width="180%" height="180%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#14315a" flood-opacity=".28"/>
        </filter>
        <g filter="url(#shadow)">
          <path d="M21 46c8-9 14-17 14-27C35 10.7 28.7 4 21 4S7 10.7 7 19c0 10 6 18 14 27z" fill="#fff" stroke="#1f6feb" stroke-width="2"/>
          <circle cx="21" cy="18" r="9" fill="#1f6feb"/>
          <circle cx="21" cy="18" r="4" fill="#fff"/>
          <path d="M15 31h12" stroke="#1f6feb" stroke-width="3" stroke-linecap="round"/>
        </g>
      </svg>
    `;
    const src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
    return new window.kakao.maps.MarkerImage(
      src,
      new window.kakao.maps.Size(42, 48),
      { offset: new window.kakao.maps.Point(21, 46) }
    );
  }

  function setRoadviewPlacementActive(active) {
    const nextActive = active === true;
    if (nextActive && !ensureRoadviewTools()) {
      setStatus("카카오 로드뷰 기능을 아직 사용할 수 없습니다.", true);
      return;
    }
    roadviewPlacementActive = nextActive;
    roadviewAwaitingPlacement = nextActive;
    mapWrapEl?.classList.toggle("is-roadview-placement", roadviewPlacementActive);
    updateRoadviewButtonState();
    if (roadviewPlacementActive) {
      if (!roadviewOverlay && window.kakao?.maps?.RoadviewOverlay) {
        roadviewOverlay = new window.kakao.maps.RoadviewOverlay();
      }
      roadviewOverlay?.setMap(map);
      createRoadviewMarker(mapSearchResultPosition || map.getCenter());
      setStatus("로드뷰가 가능한 길이 표시됩니다. 마우스에 붙은 로드뷰 아이콘을 원하는 도로 위에 놓고 클릭하세요.", false);
    } else {
      roadviewOverlay?.setMap(null);
      if (roadviewMarker) {
        roadviewMarker.setMap(null);
      }
      roadviewDirectionOverlay?.setMap(null);
      setRoadviewPanelOpen(false);
      setStatus("로드뷰 모드를 종료했습니다.", false);
    }
  }

  function openRoadviewAtPosition(position) {
    if (!mapReady || !position) {
      setStatus("로드뷰를 열 지도 위치를 찾지 못했습니다.", true);
      return;
    }
    if (!ensureRoadviewTools()) {
      setStatus("카카오 로드뷰 기능을 아직 사용할 수 없습니다.", true);
      return;
    }
    roadviewAwaitingPlacement = false;
    createRoadviewMarker(position);
    roadviewClient.getNearestPanoId(position, 80, (panoId) => {
      if (!panoId) {
        setStatus("현재 위치 주변에서 로드뷰를 찾지 못했습니다.", true);
        return;
      }
      setRoadviewPanelOpen(true);
      roadview.setPanoId(panoId, position);
      window.setTimeout(syncRoadviewMarkerDirection, 80);
      setStatus("로드뷰 위치를 표시했습니다.", false);
    });
  }

  function toggleRoadviewPlacement() {
    setRoadviewPlacementActive(!roadviewPlacementActive);
  }

  function handleRoadviewPointerMove(mouseEvent) {
    if (!roadviewPlacementActive || !roadviewAwaitingPlacement || !mouseEvent?.latLng) {
      return;
    }
    createRoadviewMarker(mouseEvent.latLng);
  }

  function getObservationAreaCenter(points) {
    if (!Array.isArray(points) || !points.length) {
      return null;
    }
    const total = points.reduce(
      (sum, point) => ({
        lat: sum.lat + Number(point.lat || 0),
        lng: sum.lng + Number(point.lng || 0),
      }),
      { lat: 0, lng: 0 }
    );
    return {
      lat: total.lat / points.length,
      lng: total.lng / points.length,
    };
  }

  function normalizeHexColor(value, fallback = "#2f8cff") {
    const normalized = String(value || "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(normalized) ? normalized.toLowerCase() : fallback;
  }

  function hexToRgba(hexColor, alpha) {
    const color = normalizeHexColor(hexColor);
    const r = Number.parseInt(color.slice(1, 3), 16);
    const g = Number.parseInt(color.slice(3, 5), 16);
    const b = Number.parseInt(color.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function buildObservationAreaPath(points) {
    return (Array.isArray(points) ? points : []).map(
      (point) => new window.kakao.maps.LatLng(Number(point.lat), Number(point.lng))
    );
  }

  function clearObservationAreaOverlays() {
    observationAreaPolygons.forEach((item) => item.setMap(null));
    observationAreaBorders.forEach((item) => item.setMap(null));
    observationAreaLabels.forEach((item) => item.setMap(null));
    observationAreaVertexMarkers.forEach((item) => item.setMap(null));
    observationAreaEditMarkers.forEach((item) => item.setMap(null));
    observationAreaPolygons = [];
    observationAreaBorders = [];
    observationAreaLabels = [];
    observationAreaVertexMarkers = [];
    observationAreaEditMarkers = [];
    if (observationAreaPreviewPolygon) {
      observationAreaPreviewPolygon.setMap(null);
      observationAreaPreviewPolygon = null;
    }
  }

  function renderObservationAreas() {
    clearObservationAreaOverlays();
    if (!mapReady || !map) {
      return;
    }

    observationAreas.forEach((area) => {
      if (area.hidden || !Array.isArray(area.points) || area.points.length < 3) {
        return;
      }

      const path = buildObservationAreaPath(area.points);
      const polygon = new window.kakao.maps.Polygon({
        map,
        path,
        strokeWeight: area.id === selectedObservationAreaId ? 3 : 1,
        strokeColor: normalizeHexColor(area.color, "#2f8cff"),
        strokeOpacity: area.id === selectedObservationAreaId ? 0.92 : 0.38,
        fillColor: normalizeHexColor(area.color, "#2f8cff"),
        fillOpacity: area.id === selectedObservationAreaId ? 0.32 : 0.22,
      });
      observationAreaPolygons.push(polygon);

      const borderPath = path.length >= 2 ? [...path, path[0]] : path;
      const border = new window.kakao.maps.Polyline({
        map,
        path: borderPath,
        strokeWeight: area.id === selectedObservationAreaId ? 5 : 2,
        strokeColor: normalizeHexColor(area.color, "#2f8cff"),
        strokeOpacity: area.id === selectedObservationAreaId ? 0.98 : 0.55,
      });
      observationAreaBorders.push(border);

      const center = getObservationAreaCenter(area.points);
      if (center && hoveredObservationAreaId === area.id) {
        const label = new window.kakao.maps.CustomOverlay({
          map,
          position: new window.kakao.maps.LatLng(center.lat, center.lng),
          yAnchor: 1.2,
          content: `<div style="padding:6px 10px;border:1px solid ${hexToRgba(area.color, 0.24)};border-radius:999px;background:rgba(255,255,255,0.96);font-size:12px;font-weight:700;color:#20476f;box-shadow:0 10px 18px rgba(38,65,96,0.12);">${escapeHtml(area.name)}</div>`,
        });
        observationAreaLabels.push(label);
      }

      const selectObservationArea = () => {
        selectedObservationAreaId = area.id;
        refreshUI();
      };
      const showObservationAreaLabel = () => {
        if (hoveredObservationAreaId === area.id) {
          return;
        }
        hoveredObservationAreaId = area.id;
        renderObservationAreas();
      };
      const hideObservationAreaLabel = () => {
        if (hoveredObservationAreaId !== area.id) {
          return;
        }
        hoveredObservationAreaId = null;
        renderObservationAreas();
      };

      window.kakao.maps.event.addListener(polygon, "click", selectObservationArea);
      window.kakao.maps.event.addListener(border, "click", selectObservationArea);
      window.kakao.maps.event.addListener(polygon, "mouseover", showObservationAreaLabel);
      window.kakao.maps.event.addListener(border, "mouseover", showObservationAreaLabel);
      window.kakao.maps.event.addListener(polygon, "mouseout", hideObservationAreaLabel);
      window.kakao.maps.event.addListener(border, "mouseout", hideObservationAreaLabel);

      window.kakao.maps.event.addListener(polygon, "mousedown", (mouseEvent) => {
        beginObservationAreaDrag(area.id, mouseEvent);
      });

      if (area.id === selectedObservationAreaId && observationAreaEditMode) {
        observationAreaEditMarkers = area.points.map((point, index) => {
          const marker = new window.kakao.maps.Marker({
            map,
            position: new window.kakao.maps.LatLng(point.lat, point.lng),
            title: `${area.name} 꼭짓점 ${index + 1}`,
            draggable: true,
          });
          window.kakao.maps.event.addListener(marker, "dragstart", () => {
            pushUndoSnapshot();
          });
          window.kakao.maps.event.addListener(marker, "dragend", () => {
            const dragged = marker.getPosition();
            updateObservationAreaVertex(area.id, index, Number(dragged.getLat().toFixed(7)), Number(dragged.getLng().toFixed(7)));
          });
          window.kakao.maps.event.addListener(marker, "rightclick", () => {
            showPathContextMenu(marker.getPosition(), [
              {
                label: "포인트 삭제",
                danger: true,
                onClick: () => {
                  deleteObservationAreaVertex(area.id, index);
                },
              },
              {
                label: "포인트 추가",
                onClick: () => {
                  insertObservationAreaVertex(area.id, index);
                },
              },
            ]);
          });
          return marker;
        });
      }
    });

    if (observationAreaDrawMode && workingObservationAreaPoints.length) {
      observationAreaVertexMarkers = workingObservationAreaPoints.map((point, index) => new window.kakao.maps.Marker({
        map,
        position: new window.kakao.maps.LatLng(point.lat, point.lng),
        title: `관찰 구역 점 ${index + 1}`,
      }));

      observationAreaPreviewPolygon = new window.kakao.maps.Polygon({
        map,
        path: buildObservationAreaPath(workingObservationAreaPoints),
        strokeWeight: 2,
        strokeColor: normalizeHexColor(observationAreaColorEl?.value, "#2f8cff"),
        strokeOpacity: 0.95,
        strokeStyle: "shortdash",
        fillColor: normalizeHexColor(observationAreaColorEl?.value, "#2f8cff"),
        fillOpacity: workingObservationAreaPoints.length >= 3 ? 0.18 : 0.08,
      });
    }
  }

  function beginObservationAreaDrag(areaId, mouseEvent) {
    if (!observationAreaMoveMode || areaId !== selectedObservationAreaId) {
      return;
    }
    const lat = Number(mouseEvent?.latLng?.getLat?.().toFixed(7));
    const lng = Number(mouseEvent?.latLng?.getLng?.().toFixed(7));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }
    pushUndoSnapshot();
    observationAreaDragState = {
      areaId,
      lastLat: lat,
      lastLng: lng,
    };
    if (window.kakao?.maps?.event) {
      window.kakao.maps.event.preventMap();
    }
    setStatus("관찰 구역을 드래그해 이동 중입니다. 마우스를 놓으면 위치가 저장됩니다.", false);
  }

  function handleObservationAreaDrag(mouseEvent) {
    if (!observationAreaDragState) {
      return;
    }
    const lat = Number(mouseEvent?.latLng?.getLat?.().toFixed(7));
    const lng = Number(mouseEvent?.latLng?.getLng?.().toFixed(7));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return;
    }

    const deltaLat = lat - observationAreaDragState.lastLat;
    const deltaLng = lng - observationAreaDragState.lastLng;
    if (!deltaLat && !deltaLng) {
      return;
    }

    updateObservationArea(
      observationAreaDragState.areaId,
      (area) => ({
        ...area,
        points: area.points.map((point) => ({
          lat: Number((point.lat + deltaLat).toFixed(7)),
          lng: Number((point.lng + deltaLng).toFixed(7)),
        })),
      }),
      { persist: false }
    );
    observationAreaDragState.lastLat = lat;
    observationAreaDragState.lastLng = lng;
    renderObservationAreas();
  }

  function finishObservationAreaDrag() {
    if (!observationAreaDragState) {
      return;
    }
    const area = observationAreas.find((item) => item.id === observationAreaDragState.areaId);
    observationAreaDragState = null;
    saveObservationAreas();
    refreshUI();
    if (area) {
      setStatus(`"${area.name}" 구역 위치를 저장했습니다.`, false);
    }
  }

  function showMapSearchResult(place) {
    if (!mapReady || !place) {
      return;
    }

    clearMapSearchResult();

    const lat = Number(place.y);
    const lng = Number(place.x);
    const position = new window.kakao.maps.LatLng(lat, lng);
    mapSearchResultPosition = position;
    mapSearchMarker = new window.kakao.maps.Marker({
      map,
      position,
      title: place.place_name || place.address_name || "검색 결과",
    });

    if (mapSearchInfoWindow) {
      mapSearchInfoWindow.setContent(
        `<div style="padding:7px 10px;font-size:12px;line-height:1.45;"><strong>${escapeHtml(
          place.place_name || place.address_name || "검색 결과"
        )}</strong></div>`
      );
      mapSearchInfoWindow.open(map, mapSearchMarker);
    }

    map.setLevel(4);
    map.panTo(position);
    if (roadviewPlacementActive) {
      openRoadviewAtPosition(position);
    }
  }

  function handleMapSearchSubmit(event) {
    event?.preventDefault?.();

    const query = mapSearchInputEl?.value?.trim();
    if (!query) {
      setStatus("검색할 지역이나 장소 이름을 입력하세요.", true);
      return;
    }

    if (!mapReady || !mapSearchPlaces) {
      setStatus("카카오 검색 기능을 아직 사용할 수 없습니다.", true);
      return;
    }

    mapSearchButtonEl.disabled = true;
    mapSearchPlaces.keywordSearch(query, (data, status) => {
      mapSearchButtonEl.disabled = false;

      if (status !== window.kakao.maps.services.Status.OK || !Array.isArray(data) || !data.length) {
        clearMapSearchResult();
        setStatus(`"${query}" 검색 결과를 찾지 못했습니다.`, true);
        return;
      }

      showMapSearchResult(data[0]);
      setStatus(`"${query}" 검색 결과를 지도에 표시했습니다.`, false);
    });
  }

  function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function captureMapView() {
    if (!mapReady || !map) {
      return null;
    }

    const center = map.getCenter();
    return {
      lat: Number(center.getLat().toFixed(7)),
      lng: Number(center.getLng().toFixed(7)),
      level: map.getLevel(),
    };
  }

  function createUndoSnapshot() {
    return {
      uploadedPoints: cloneJson(uploadedPoints),
      uploadedPaths: cloneJson(uploadedPaths),
      uploadedFileSummaries: cloneJson(uploadedFileSummaries),
      customPoints: cloneJson(customPoints),
      customPaths: cloneJson(customPaths),
      pointOverrides: cloneJson(pointOverrides),
      pathOverrides: cloneJson(pathOverrides),
      routeSettings: cloneJson(routeSettings),
      routeGroups: cloneJson(routeGroups),
      observationAreas: cloneJson(observationAreas),
      selectedRouteName,
      mergeRouteAName,
      mergeRouteBName,
      latestMergedRouteName,
      selectedPointId,
      selectedPathId,
      selectedObservationAreaId,
      addPointMode,
      observationAreaDrawMode,
      drawPathMode,
      editPathMode,
      pathExtendMode,
      selectedPathVertexIndex,
      relocatePointId,
      hasClearedSelection,
      workingPathCoordinates: cloneJson(workingPathCoordinates),
      workingObservationAreaPoints: cloneJson(workingObservationAreaPoints),
      mapView: captureMapView(),
    };
  }

  function persistWorkspaceState() {
    window.localStorage.setItem(CUSTOM_POINTS_KEY, JSON.stringify(customPoints));
    window.localStorage.setItem(CUSTOM_PATHS_KEY, JSON.stringify(customPaths));
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(pointOverrides));
    window.localStorage.setItem(PATH_OVERRIDES_KEY, JSON.stringify(pathOverrides));
    window.localStorage.setItem(ROUTE_SETTINGS_KEY, JSON.stringify(routeSettings));
    saveRouteGroups();
    window.localStorage.setItem(UPLOADED_POINTS_KEY, JSON.stringify(uploadedPoints));
    window.localStorage.setItem(UPLOADED_PATHS_KEY, JSON.stringify(uploadedPaths));
    window.localStorage.setItem(UPLOADED_FILE_SUMMARIES_KEY, JSON.stringify(uploadedFileSummaries));
    window.localStorage.setItem(OBSERVATION_AREAS_KEY, JSON.stringify(observationAreas));
    saveUiState();
  }

  function pushUndoSnapshot() {
    if (isRestoringUndo) {
      return;
    }

    const snapshot = createUndoSnapshot();
    const serialized = JSON.stringify(snapshot);
    const latestEntry = undoHistory[undoHistory.length - 1];
    if (latestEntry?.serialized === serialized) {
      return;
    }

    undoHistory.push({ snapshot, serialized });
    if (undoHistory.length > UNDO_HISTORY_LIMIT) {
      undoHistory = undoHistory.slice(-UNDO_HISTORY_LIMIT);
    }
  }

  function restoreUndoSnapshot(snapshot) {
    isRestoringUndo = true;

    stopPathModes();
    stopRelocateMode();
    setAddPointMode(false);
    clearDraftMarker();
    closeAnalysisModal();

    uploadedPoints = cloneJson(snapshot.uploadedPoints || []);
    uploadedPaths = cloneJson(snapshot.uploadedPaths || []);
    uploadedFileSummaries = cloneJson(snapshot.uploadedFileSummaries || []);
    customPoints = cloneJson(snapshot.customPoints || []).map(normalizeCustomPoint);
    customPaths = cloneJson(snapshot.customPaths || []);
    pointOverrides = cloneJson(snapshot.pointOverrides || {});
    pathOverrides = cloneJson(snapshot.pathOverrides || {});
    routeSettings = cloneJson(snapshot.routeSettings || {});
    routeGroups = snapshot.routeGroups || defaultRouteGroups();
    observationAreas = cloneJson(snapshot.observationAreas || []).map(normalizeObservationArea);
    selectedRouteName = typeof snapshot.selectedRouteName === "string" ? snapshot.selectedRouteName : null;
    mergeRouteAName = typeof snapshot.mergeRouteAName === "string" ? snapshot.mergeRouteAName : null;
    mergeRouteBName = typeof snapshot.mergeRouteBName === "string" ? snapshot.mergeRouteBName : null;
    latestMergedRouteName = typeof snapshot.latestMergedRouteName === "string" ? snapshot.latestMergedRouteName : null;
    selectedPointId = typeof snapshot.selectedPointId === "string" ? snapshot.selectedPointId : null;
    selectedPathId = typeof snapshot.selectedPathId === "string" ? snapshot.selectedPathId : null;
    selectedObservationAreaId = typeof snapshot.selectedObservationAreaId === "string" ? snapshot.selectedObservationAreaId : null;
    addPointMode = snapshot.addPointMode === true;
    observationAreaDrawMode = snapshot.observationAreaDrawMode === true;
    drawPathMode = snapshot.drawPathMode === true;
    editPathMode = snapshot.editPathMode === true;
    pathExtendMode = snapshot.pathExtendMode === true;
    selectedPathVertexIndex = Number.isInteger(snapshot.selectedPathVertexIndex) ? snapshot.selectedPathVertexIndex : null;
    relocatePointId = typeof snapshot.relocatePointId === "string" ? snapshot.relocatePointId : null;
    hasClearedSelection = snapshot.hasClearedSelection === true;
    workingPathCoordinates = cloneJson(snapshot.workingPathCoordinates || []);
    workingObservationAreaPoints = cloneJson(snapshot.workingObservationAreaPoints || []);
    latestAnalysisReport = null;
    latestOptimizationPlan = null;
    analysisActive = false;
    shouldFitMapToData = false;

    persistWorkspaceState();
    fileCountEl.textContent = String(uploadedFileSummaries.length);
    renderFileList(uploadedFileSummaries);
    refreshUI();

    if (mapReady && map && snapshot.mapView) {
      map.setLevel(snapshot.mapView.level);
      map.setCenter(new window.kakao.maps.LatLng(snapshot.mapView.lat, snapshot.mapView.lng));
    }

    isRestoringUndo = false;
  }

  function handleUndo() {
    const entry = undoHistory.pop();
    if (!entry) {
      setStatus("되돌릴 작업이 없습니다.", true);
      return;
    }

    restoreUndoSnapshot(entry.snapshot);
    setStatus("직전 작업을 되돌렸습니다.", false);
  }

  function isEditableTarget(target) {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
  }

  function addHighlightedRoute(routeName) {
    const normalizedRouteName = normalizeRouteName(routeName);
    if (!normalizedRouteName) {
      return;
    }
    if (!highlightedRouteNames.includes(normalizedRouteName)) {
      highlightedRouteNames = [...highlightedRouteNames, normalizedRouteName];
    }
  }

  function clearHighlightedRoutes() {
    highlightedRouteNames = [];
  }

  function syncHighlightedRoutes() {
    const routes = getRoutes();
    highlightedRouteNames = highlightedRouteNames.filter((routeName) => routes.includes(routeName));
  }

  function normalizeSearchText(value) {
    return String(value || "").trim().toLowerCase();
  }

  function syncOptimizationFeatureVisibility() {
    if (!optimizeRoutesButtonEl) {
      return;
    }
    optimizeRoutesButtonEl.hidden = !OPTIMIZATION_FEATURE_ENABLED;
    optimizeRoutesButtonEl.setAttribute("aria-hidden", OPTIMIZATION_FEATURE_ENABLED ? "false" : "true");
    optimizeRoutesButtonEl.disabled = !OPTIMIZATION_FEATURE_ENABLED;
  }

  function ensureSaveDesignedPathButton() {
    if (saveDesignedPathButtonEl || !resetVillageBusRouteButtonEl?.parentElement) {
      return;
    }

    const button = document.createElement("button");
    button.id = "save-designed-path-button";
    button.type = "button";
    button.className = "secondary-button sky-button";
    button.textContent = "경로 저장";
    resetVillageBusRouteButtonEl.insertAdjacentElement("afterend", button);
    saveDesignedPathButtonEl = button;
  }

  function defaultRouteGroups() {
    return [
      { id: "default", name: "기존 노선" },
      { id: "merged", name: "개선 노선" },
    ];
  }

  function normalizeRouteGroups(values) {
    const groups = new Map();
    for (const { id, name } of Array.isArray(values) ? values.filter(Boolean) : []) {
      if (
        typeof id === "string"
        && /^(?:default|merged|group-[a-z\d-]+)$/.test(id)
        && typeof name === "string"
        && name.trim()
        && !groups.has(id)
      ) {
        groups.set(id, { id, name: name.trim() });
      }
    }
    return [...groups.values()];
  }

  function loadRouteGroups() {
    const groups = normalizeRouteGroups(loadJsonArray(ROUTE_GROUPS_KEY));
    if (groups.length) {
      return groups;
    }
    const titles = loadJsonObject(ROUTE_LIST_TITLES_KEY);
    return defaultRouteGroups().map((group) => {
      const original = group.id === "default";
      const title = String(titles[original ? "original" : "merged"] || "").trim();
      return title && title !== (original ? "불러온 노선" : "병합된 노선") ? { ...group, name: title } : group;
    });
  }

  function saveRouteGroups() {
    window.localStorage.setItem(ROUTE_GROUPS_KEY, JSON.stringify(routeGroups));
  }

  function getRouteGroupLabel(groupKey) {
    const groupId = groupKey === "original" ? "default" : groupKey;
    return routeGroups.find((group) => group.id === groupId)?.name || "노선 묶음";
  }

  function setRouteGroupOptions(select, groups, selectedId) {
    select.replaceChildren(...groups.map((group) => new Option(group.name, group.id)));
    if (groups.some((group) => group.id === selectedId)) {
      select.value = selectedId;
    }
  }

  function openRouteGroupDialog({ title, message = "", name, choices = [], compare = false, submitLabel, onSubmit }) {
    const form = routeGroupDialogEl.querySelector("form");
    const nameInput = form.querySelector("#route-group-name");
    const firstSelect = form.querySelector("#route-group-first");
    const secondSelect = form.querySelector("#route-group-second");
    const error = form.querySelector(".route-group-dialog-error");
    form.querySelector("#route-group-dialog-title").textContent = title;
    const messageEl = form.querySelector(".route-group-dialog-message");
    messageEl.textContent = message;
    messageEl.hidden = !message;
    nameInput.value = name ?? "";
    nameInput.disabled = name === undefined;
    nameInput.required = !nameInput.disabled;
    nameInput.parentElement.hidden = nameInput.disabled;
    firstSelect.parentElement.hidden = !choices.length;
    secondSelect.parentElement.hidden = !compare;
    form.querySelector("#route-group-first-label").textContent = compare ? "기준 묶음" : "이동할 묶음";
    setRouteGroupOptions(firstSelect, choices, compare ? "default" : null);
    setRouteGroupOptions(secondSelect, compare ? choices : [], "merged");
    if (compare && firstSelect.value === secondSelect.value) {
      secondSelect.value = choices.find((group) => group.id !== firstSelect.value).id;
    }
    const submit = form.querySelector('button[type="submit"]');
    submit.textContent = submitLabel;
    error.hidden = true;
    form.onsubmit = (event) => {
      event.preventDefault();
      const message = onSubmit({
        name: nameInput.value.trim(),
        firstId: firstSelect.value,
        secondId: secondSelect.value,
      });
      if (message) {
        error.textContent = message;
        error.hidden = false;
        return;
      }
      routeGroupDialogEl.close();
    };
    routeGroupDialogEl.showModal();
    if (!nameInput.disabled) {
      nameInput.focus();
      nameInput.select();
    } else if (choices.length) {
      firstSelect.focus();
    } else {
      form.querySelector(".route-group-dialog-cancel").focus();
    }
  }

  function editRouteGroup(group) {
    openRouteGroupDialog({
      title: group ? "묶음 이름 변경" : "노선 묶음 추가",
      name: group?.name || "",
      submitLabel: group ? "저장" : "추가",
      onSubmit: ({ name }) => {
        const current = group ? routeGroups.find((item) => item.id === group.id) : null;
        if (group && !current) {
          return "변경할 묶음을 찾을 수 없습니다.";
        }
        if (!name) {
          return "묶음 이름을 입력하세요.";
        }
        if (routeGroups.some((item) => item.id !== group?.id && normalizeSearchText(item.name) === normalizeSearchText(name))) {
          return "같은 이름의 묶음이 이미 있습니다.";
        }
        if (name === current?.name) {
          return;
        }
        pushUndoSnapshot();
        if (current) {
          current.name = name;
        } else {
          const id = `group-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
          routeGroups.push({ id, name });
        }
        saveRouteGroups();
        renderRouteList();
        setStatus(group ? `묶음 이름을 "${name}"으로 변경했습니다.` : `"${name}" 묶음을 추가했습니다.`, false);
      },
    });
  }

  function deleteRouteGroup(group) {
    const targets = routeGroups.filter((item) => item.id !== group.id);
    const routeNames = getRouteNamesByGroup(group.id);
    openRouteGroupDialog({
      title: `"${group.name}" 묶음 삭제`,
      message: routeNames.length
        ? `소속 노선 ${routeNames.length}개를 옮길 묶음을 선택하세요.`
        : "이 묶음을 삭제할까요?",
      choices: routeNames.length ? targets : [],
      submitLabel: "삭제",
      onSubmit: ({ firstId }) => {
        const remainingGroups = routeGroups.filter((item) => item.id !== group.id);
        if (!remainingGroups.length) {
          return "노선 묶음은 최소 하나가 필요합니다.";
        }
        const currentRouteNames = getRouteNamesByGroup(group.id);
        if (currentRouteNames.length && !remainingGroups.some((item) => item.id === firstId)) {
          return "다른 묶음을 선택해야 소속 노선을 옮길 수 있습니다. 창을 닫고 다시 시도하세요.";
        }
        pushUndoSnapshot();
        if (currentRouteNames.length) {
          assignRoutesToGroup(currentRouteNames, firstId);
          saveRouteSettings();
        }
        routeGroups = remainingGroups;
        saveRouteGroups();
        if (analysisActive && (activeAnalysisGroup === group.id || activeAnalysisGroup === firstId)) {
          stopAnalysisView();
        } else {
          refreshUI();
        }
        setStatus(`"${group.name}" 묶음을 삭제했습니다.`, false);
      },
    });
  }

  function ensurePointListSearchInput() {
    if (!routePointListEl?.parentElement) {
      return;
    }

    const sectionEl = routePointListEl.parentElement;
    let inputEl = sectionEl.querySelector('.list-search-input[data-search-group="points"]');
    if (!inputEl) {
      inputEl = document.createElement("input");
      inputEl.type = "search";
      inputEl.className = "list-search-input";
      inputEl.dataset.searchGroup = "points";
      inputEl.placeholder = "정류장 이름 검색";
      inputEl.addEventListener("input", () => {
        pointListSearchQuery = inputEl.value;
        renderRoutePointList();
      });
      sectionEl.insertBefore(inputEl, routePointListEl);
    }

    inputEl.value = pointListSearchQuery;
  }

  function getRouteNamesByGroup(groupKey) {
    const groupId = groupKey === "original" ? "default" : groupKey;
    return getRoutes().filter((routeName) => getRouteSetting(routeName).routeGroup === groupId);
  }

  function syncStatLabels() {
    const statLabels = document.querySelectorAll(".stats .stat-label");
    if (statLabels[0]) {
      statLabels[0].textContent = "노선수";
    }
    if (statLabels[1]) {
      statLabels[1].textContent = "정류장";
    }
  }

  function syncSectionTitles() {
    const appTitle = document.querySelector(".panel > h1");
    const fileToolsTitle = document.querySelector(".file-tools-section .section-title");
    const routeToolsTitle = document.querySelector(".route-tools-section .section-title");
    const routeDesignTitle = document.querySelector("#village-bus-design-panel .tool-panel-title");

    if (appTitle) {
      appTitle.textContent = "WONDER Linx";
    }

    if (fileToolsTitle) {
      fileToolsTitle.innerHTML = "<span>노선</span><span>저장</span>";
      fileToolsTitle.classList.add("section-title-accent");
    }

    if (routeToolsTitle) {
      routeToolsTitle.innerHTML = "<span>노선/정류장</span><span>수정</span>";
      routeToolsTitle.classList.add("section-title-accent");
    }

    if (routeDesignTitle) {
      routeDesignTitle.textContent = "경로 설계";
    }
  }

  function updateAnalyzeButtonState() {
    if (!analyzeRoutesButtonEl) {
      return;
    }
    analyzeRoutesButtonEl.textContent = analysisActive ? "정류장 분석 종료" : "정류장 분석";
    analyzeRoutesButtonEl.hidden = true;
    analyzeRoutesButtonEl.setAttribute("aria-hidden", "true");
    routeGroupsEl?.querySelectorAll(".list-analyze-button").forEach((buttonEl) => {
      const isActiveGroup = analysisActive && activeAnalysisGroup === buttonEl.closest(".route-bundle").dataset.group;
      buttonEl.textContent = isActiveGroup ? "정류장 분석 종료" : "정류장 분석";
      buttonEl.classList.toggle("is-active", isActiveGroup);
    });
  }

  function updatePointModeButtons() {
    const isGuidanceMode = addPointMode && addPointModeKind === POINT_CREATION_KIND_GUIDANCE;
    const isStopMode = addPointMode && addPointModeKind === POINT_CREATION_KIND_STOP;
    const canAddGuidancePoint = Boolean(
      selectedRouteName
      && getRoutes().includes(selectedRouteName)
      && isRouteGuidanceVisible(selectedRouteName)
      && !drawPathMode
      && !editPathMode
    );

    addPointButtonEl.classList.toggle("is-active", isStopMode);
    editPointButtonEl.classList.toggle("is-active", Boolean(relocatePointId));
    editPointButtonEl.hidden = true;
    editPointButtonEl.setAttribute("aria-hidden", "true");
    addPointButtonEl.textContent = isStopMode
      ? "\uC815\uB958\uC7A5 \uCD94\uAC00 \uC885\uB8CC"
      : "\uC815\uB958\uC7A5 \uCD94\uAC00";
    if (addGuidancePointButtonEl) {
      addGuidancePointButtonEl.disabled = !canAddGuidancePoint;
      addGuidancePointButtonEl.classList.toggle("is-active", isGuidanceMode);
      addGuidancePointButtonEl.textContent = isGuidanceMode
        ? "경로유도점 추가 종료"
        : "경로유도점 추가";
      addGuidancePointButtonEl.setAttribute("aria-pressed", isGuidanceMode ? "true" : "false");
    }
    if (formEls.isVirtual) {
      formEls.isVirtual.disabled = isGuidanceMode;
      if (isGuidanceMode) {
        formEls.isVirtual.checked = true;
      }
    }
    editPointButtonEl.textContent = relocatePointId
      ? "\uC815\uB958\uC7A5 \uC218\uC815 \uC885\uB8CC"
      : "\uC815\uB958\uC7A5 \uC218\uC815";
  }

  function updateObservationAreaButtons() {
    if (!startObservationAreaButtonEl || !saveObservationAreaButtonEl || !cancelObservationAreaButtonEl) {
      return;
    }
    const selectedArea = observationAreas.find((area) => area.id === selectedObservationAreaId) || null;
    startObservationAreaButtonEl.classList.toggle("is-active", observationAreaDrawMode);
    startObservationAreaButtonEl.textContent = observationAreaDrawMode ? "구역 표시 중" : "구역 그리기";
    updateObservationAreaButtonEl.disabled = !selectedArea || observationAreaDrawMode;
    moveObservationAreaButtonEl.disabled = !selectedArea || observationAreaDrawMode;
    editObservationAreaButtonEl.disabled = !selectedArea || observationAreaDrawMode;
    moveObservationAreaButtonEl.classList.toggle("is-active", observationAreaMoveMode);
    editObservationAreaButtonEl.classList.toggle("is-active", observationAreaEditMode);
    moveObservationAreaButtonEl.textContent = observationAreaMoveMode ? "이동 위치 선택 중" : "구역 이동";
    editObservationAreaButtonEl.textContent = observationAreaEditMode ? "수정 종료" : "구역 수정";
    saveObservationAreaButtonEl.disabled = !observationAreaDrawMode || workingObservationAreaPoints.length < 3;
    cancelObservationAreaButtonEl.disabled = !observationAreaDrawMode;
  }

  function renderObservationAreaPanel() {
    if (!observationAreaListEl || !observationAreaNameEl || !observationAreaColorEl) {
      return;
    }

    const selectedArea = observationAreas.find((area) => area.id === selectedObservationAreaId) || null;
    const canEditFields = observationAreaDrawMode || Boolean(selectedArea);
    observationAreaNameEl.disabled = !canEditFields;
    observationAreaColorEl.disabled = !canEditFields;
    if (observationAreaDrawMode) {
      if (!observationAreaNameEl.value.trim()) {
        observationAreaNameEl.value = `관찰 구역 ${observationAreas.length + 1}`;
      }
    } else if (selectedArea) {
      observationAreaNameEl.value = selectedArea.name;
      observationAreaColorEl.value = normalizeHexColor(selectedArea.color, "#2f8cff");
    } else {
      observationAreaNameEl.value = "";
      observationAreaColorEl.value = "#2f8cff";
    }
    updateObservationAreaButtons();

    observationAreaListEl.innerHTML = "";
    if (!observationAreas.length) {
      observationAreaListEl.innerHTML = '<div class="observation-area-empty">저장된 관찰 구역이 없습니다. 구역 그리기로 새 구역을 만들어 보세요.</div>';
      return;
    }

    observationAreas.forEach((area) => {
      const itemEl = document.createElement("div");
      itemEl.className = "observation-area-item";
      if (area.id === selectedObservationAreaId) {
        itemEl.classList.add("is-selected");
      }
      itemEl.style.setProperty("--area-color", normalizeHexColor(area.color, "#2f8cff"));
      itemEl.addEventListener("click", () => {
        selectedObservationAreaId = area.id;
        refreshUI();
        setStatus(`"${area.name}" 구역을 선택했습니다.`, false);
      });
      const metaEl = document.createElement("div");
      metaEl.innerHTML = `<strong>${escapeHtml(area.name)}</strong><span>꼭짓점 ${area.points.length}개</span>`;

      const actionsEl = document.createElement("div");
      actionsEl.className = "observation-area-actions";

      const hiddenLabel = document.createElement("label");
      const hiddenCheckbox = document.createElement("input");
      hiddenCheckbox.type = "checkbox";
      hiddenCheckbox.checked = area.hidden === true;
      hiddenCheckbox.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      hiddenCheckbox.addEventListener("change", (event) => {
        event.stopPropagation();
        setObservationAreaHidden(area.id, hiddenCheckbox.checked);
      });
      const hiddenText = document.createElement("span");
      hiddenText.textContent = "숨김";
      hiddenLabel.appendChild(hiddenCheckbox);
      hiddenLabel.appendChild(hiddenText);

      const focusButton = document.createElement("button");
      focusButton.type = "button";
      focusButton.className = "observation-area-chip";
      focusButton.textContent = "보기";
      focusButton.addEventListener("click", (event) => {
        event.stopPropagation();
        focusObservationArea(area.id);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "observation-area-chip";
      deleteButton.textContent = "삭제";
      deleteButton.addEventListener("click", (event) => {
        event.stopPropagation();
        removeObservationArea(area.id);
      });

      actionsEl.appendChild(hiddenLabel);
      actionsEl.appendChild(focusButton);
      actionsEl.appendChild(deleteButton);
      itemEl.appendChild(metaEl);
      itemEl.appendChild(actionsEl);
      observationAreaListEl.appendChild(itemEl);
    });
  }

  function stopObservationAreaDrawMode() {
    observationAreaDrawMode = false;
    observationAreaMoveMode = false;
    observationAreaEditMode = false;
    observationAreaDragState = null;
    workingObservationAreaPoints = [];
    if (observationAreaNameEl) {
      observationAreaNameEl.value = "";
    }
    if (observationAreaColorEl) {
      observationAreaColorEl.value = "#2f8cff";
    }
    updateObservationAreaButtons();
  }

  function startObservationAreaDrawMode() {
    stopPathModes();
    stopRelocateMode();
    setAddPointMode(false);
    observationAreaDrawMode = true;
    observationAreaMoveMode = false;
    observationAreaEditMode = false;
    workingObservationAreaPoints = [];
    renderObservationAreas();
    renderObservationAreaPanel();
    setStatus("관찰 구역 그리기 모드입니다. 지도에서 꼭짓점을 차례대로 클릭한 뒤 구역 저장을 누르세요.", false);
  }

  function updateObservationArea(areaId, updater, options = {}) {
    const { persist = true } = options;
    const index = observationAreas.findIndex((area) => area.id === areaId);
    if (index < 0) {
      return null;
    }
    const current = normalizeObservationArea(observationAreas[index]);
    const next = normalizeObservationArea(updater(current) || current);
    observationAreas[index] = next;
    if (persist) {
      saveObservationAreas();
    }
    return next;
  }

  function setObservationAreaHidden(areaId, hidden) {
    pushUndoSnapshot();
    const updated = updateObservationArea(areaId, (area) => ({
      ...area,
      hidden,
    }));
    if (!updated) {
      return;
    }
    if (hidden && selectedObservationAreaId === areaId) {
      selectedObservationAreaId = areaId;
    }
    refreshUI();
    setStatus(`"${updated.name}" 구역을 ${hidden ? "숨김" : "표시"} 상태로 변경했습니다.`, false);
  }

  function updateSelectedObservationAreaSettings() {
    const selectedArea = observationAreas.find((area) => area.id === selectedObservationAreaId);
    if (!selectedArea) {
      setStatus("수정할 관찰 구역을 먼저 선택하세요.", true);
      return;
    }
    pushUndoSnapshot();
    const updated = updateObservationArea(selectedArea.id, (area) => ({
      ...area,
      name: String(observationAreaNameEl?.value || "").trim() || area.name,
      color: normalizeHexColor(observationAreaColorEl?.value, area.color),
    }));
    if (!updated) {
      return;
    }
    refreshUI();
    setStatus(`"${updated.name}" 구역 설정을 저장했습니다.`, false);
  }

  function updateObservationAreaVertex(areaId, pointIndex, lat, lng) {
    const updated = updateObservationArea(areaId, (area) => ({
      ...area,
      points: area.points.map((point, index) => (
        index === pointIndex ? { lat, lng } : point
      )),
    }));
    if (!updated) {
      return;
    }
    refreshUI();
    setStatus(`"${updated.name}" 구역 꼭짓점을 수정했습니다.`, false);
  }

  function deleteObservationAreaVertex(areaId, pointIndex) {
    const area = observationAreas.find((item) => item.id === areaId);
    if (!area) {
      return;
    }
    if (area.points.length <= 3) {
      setStatus("관찰 구역은 최소 3개의 포인트가 필요합니다.", true);
      return;
    }
    pushUndoSnapshot();
    const updated = updateObservationArea(areaId, (currentArea) => ({
      ...currentArea,
      points: currentArea.points.filter((point, index) => index !== pointIndex),
    }));
    if (!updated) {
      return;
    }
    refreshUI();
    setStatus(`"${updated.name}" 구역 포인트를 삭제했습니다.`, false);
  }

  function insertObservationAreaVertex(areaId, pointIndex) {
    const area = observationAreas.find((item) => item.id === areaId);
    if (!area || area.points.length < 2) {
      return;
    }
    const currentPoint = area.points[pointIndex];
    const nextPoint = area.points[(pointIndex + 1) % area.points.length];
    if (!currentPoint || !nextPoint) {
      return;
    }
    const newPoint = {
      lat: Number(((currentPoint.lat + nextPoint.lat) / 2).toFixed(7)),
      lng: Number(((currentPoint.lng + nextPoint.lng) / 2).toFixed(7)),
    };
    pushUndoSnapshot();
    const updated = updateObservationArea(areaId, (currentArea) => {
      const nextPoints = currentArea.points.map((point) => ({ ...point }));
      nextPoints.splice(pointIndex + 1, 0, newPoint);
      return {
        ...currentArea,
        points: nextPoints,
      };
    });
    if (!updated) {
      return;
    }
    refreshUI();
    setStatus(`"${updated.name}" 구역에 새 포인트를 추가했습니다.`, false);
  }

  function toggleObservationAreaEditMode() {
    const selectedArea = observationAreas.find((area) => area.id === selectedObservationAreaId);
    if (!selectedArea) {
      setStatus("수정할 관찰 구역을 먼저 선택하세요.", true);
      return;
    }
    observationAreaMoveMode = false;
    observationAreaEditMode = !observationAreaEditMode;
    refreshUI();
    setStatus(
      observationAreaEditMode
        ? `"${selectedArea.name}" 구역 수정 모드입니다. 지도 위 꼭짓점을 드래그해 형태를 조정하세요.`
        : "관찰 구역 수정 모드를 종료했습니다.",
      false
    );
  }

  function toggleObservationAreaMoveMode() {
    const selectedArea = observationAreas.find((area) => area.id === selectedObservationAreaId);
    if (!selectedArea) {
      setStatus("이동할 관찰 구역을 먼저 선택하세요.", true);
      return;
    }
    observationAreaEditMode = false;
    observationAreaMoveMode = !observationAreaMoveMode;
    refreshUI();
    setStatus(
      observationAreaMoveMode
        ? `"${selectedArea.name}" 구역 이동 모드입니다. 지도 위 구역을 마우스로 잡고 드래그하세요.`
        : "관찰 구역 이동 모드를 종료했습니다.",
      false
    );
  }

  function saveObservationAreaDraft() {
    if (!observationAreaDrawMode || workingObservationAreaPoints.length < 3) {
      setStatus("관찰 구역을 저장하려면 꼭짓점이 3개 이상 필요합니다.", true);
      return;
    }

    const areaName = String(observationAreaNameEl?.value || "").trim() || `관찰 구역 ${observationAreas.length + 1}`;
    const areaColor = normalizeHexColor(observationAreaColorEl?.value, "#2f8cff");
    pushUndoSnapshot();
    observationAreas = observationAreas.concat([
      normalizeObservationArea({
        id: `observation-${Date.now()}`,
        name: areaName,
        color: areaColor,
        hidden: false,
        points: workingObservationAreaPoints,
        createdAt: new Date().toISOString(),
      }),
    ]);
    selectedObservationAreaId = observationAreas[observationAreas.length - 1].id;
    saveObservationAreas();
    stopObservationAreaDrawMode();
    refreshUI();
    setStatus(`"${areaName}" 관찰 구역을 저장했습니다.`, false);
  }

  function focusObservationArea(areaId) {
    const area = observationAreas.find((item) => item.id === areaId);
    if (!area || !mapReady || !map || area.points.length < 3) {
      return;
    }
    selectedObservationAreaId = area.id;
    const bounds = new window.kakao.maps.LatLngBounds();
    area.points.forEach((point) => {
      bounds.extend(new window.kakao.maps.LatLng(point.lat, point.lng));
    });
    map.setBounds(bounds);
    refreshUI();
    setStatus(`"${area.name}" 구역으로 지도를 이동했습니다.`, false);
  }

  function removeObservationArea(areaId) {
    const area = observationAreas.find((item) => item.id === areaId);
    if (!area) {
      return;
    }
    if (!window.confirm(`"${area.name}" 관찰 구역을 삭제하시겠습니까?`)) {
      return;
    }
    pushUndoSnapshot();
    observationAreas = observationAreas.filter((item) => item.id !== areaId);
    if (selectedObservationAreaId === areaId) {
      selectedObservationAreaId = null;
    }
    saveObservationAreas();
    refreshUI();
    setStatus(`"${area.name}" 관찰 구역을 삭제했습니다.`, false);
  }

  function setCollapsibleSectionExpanded(sectionEl, toggleEl, expanded) {
    if (!sectionEl || !toggleEl) {
      return;
    }
    sectionEl.classList.toggle("is-collapsed", !expanded);
    toggleEl.setAttribute("aria-expanded", expanded ? "true" : "false");
    const indicator = toggleEl.querySelector(".section-toggle-indicator");
    if (indicator) {
      indicator.textContent = expanded ? "\uB2EB\uAE30" : "\uC5F4\uAE30";
    }
  }

  function toggleCollapsibleSection(sectionEl, toggleEl) {
    const expanded = sectionEl.classList.contains("is-collapsed");
    setCollapsibleSectionExpanded(sectionEl, toggleEl, expanded);
  }

  function setToolPanelExpanded(panelEl, expanded) {
    if (!panelEl) {
      return;
    }
    panelEl.classList.toggle("is-collapsed", !expanded);
    const toggleButton = panelEl.querySelector(".tool-panel-toggle");
    if (toggleButton) {
      toggleButton.setAttribute("aria-expanded", expanded ? "true" : "false");
      toggleButton.textContent = expanded ? "닫기" : "열기";
    }
  }

  function bindCollapsibleToolPanels() {
    document.querySelectorAll('.tool-panel[data-collapsible="true"]').forEach((panelEl) => {
      const toggleButton = panelEl.querySelector(".tool-panel-toggle");
      if (!toggleButton || toggleButton.dataset.bound === "true") {
        return;
      }
      toggleButton.dataset.bound = "true";
      setToolPanelExpanded(panelEl, !panelEl.classList.contains("is-collapsed"));
      toggleButton.addEventListener("click", () => {
        const expanded = panelEl.classList.contains("is-collapsed");
        setToolPanelExpanded(panelEl, expanded);
      });
    });
  }

  function openPointDetailsSection() {
    setCollapsibleSectionExpanded(pointDetailsSectionEl, pointDetailsToggleEl, true);
  }

  function openPointFormSection() {
    setCollapsibleSectionExpanded(pointFormSectionEl, pointFormToggleEl, true);
  }

  function setEmptyDetails() {
    clearCountedStopOverlay();
    pointDetailsEl.classList.add("empty");
    pointDetailsEl.innerHTML = '<p class="details-empty">노선과 정류장을 선택하세요.</p>';
  }

  function loadJsonArray(key) {
    try {
      const raw = window.localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function loadJsonObject(key) {
    try {
      const raw = window.localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function saveCustomPoints() {
    window.localStorage.setItem(CUSTOM_POINTS_KEY, JSON.stringify(customPoints));
    scheduleAutoSaveKml();
  }

  function saveCustomPaths() {
    window.localStorage.setItem(CUSTOM_PATHS_KEY, JSON.stringify(customPaths));
    scheduleAutoSaveKml();
  }

  function saveOverrides() {
    window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(pointOverrides));
    scheduleAutoSaveKml();
  }

  function savePathOverrides() {
    window.localStorage.setItem(PATH_OVERRIDES_KEY, JSON.stringify(pathOverrides));
    scheduleAutoSaveKml();
  }

  function saveRouteSettings() {
    window.localStorage.setItem(ROUTE_SETTINGS_KEY, JSON.stringify(routeSettings));
  }

  function saveUploadedWorkspace() {
    window.localStorage.setItem(UPLOADED_POINTS_KEY, JSON.stringify(uploadedPoints));
    window.localStorage.setItem(UPLOADED_PATHS_KEY, JSON.stringify(uploadedPaths));
    window.localStorage.setItem(UPLOADED_FILE_SUMMARIES_KEY, JSON.stringify(uploadedFileSummaries));
  }

  function saveObservationAreas() {
    window.localStorage.setItem(OBSERVATION_AREAS_KEY, JSON.stringify(observationAreas));
  }

  function saveUiState() {
    window.localStorage.setItem(
      UI_STATE_KEY,
      JSON.stringify({
        selectedRouteName,
        selectedPointId,
        selectedPathId,
      })
    );
  }

  function normalizeExtendedData(value) {
    return Array.isArray(value)
      ? value.map((item) => ({
          name: String(item?.name || "value"),
          value: String(item?.value || ""),
        }))
      : [];
  }

  function getRidershipFromExtendedData(value) {
    const extendedData = normalizeExtendedData(value);
    const keys = ["ridership", "boardingCount", "passengerCount", "탑승객 수", "탑승객수"];
    for (const key of keys) {
      const ridership = normalizeRidershipValue(getExtendedDataValue(extendedData, key));
      if (ridership != null) {
        return ridership;
      }
    }
    return null;
  }

  function withRidershipExtendedData(value, ridership) {
    const normalizedRidership = normalizeRidershipValue(ridership);
    const excludedNames = new Set(["ridership", "boardingCount", "passengerCount", "탑승객 수", "탑승객수"]);
    const next = normalizeExtendedData(value).filter((item) => !excludedNames.has(String(item.name || "").trim()));
    if (normalizedRidership != null) {
      next.push({
        name: "ridership",
        value: String(normalizedRidership),
      });
    }
    return next;
  }

  function getVirtualFlagFromExtendedData(value) {
    const extendedData = normalizeExtendedData(value);
    const raw = getExtendedDataValue(extendedData, "virtual");
    return String(raw || "").trim().toLowerCase() === "true";
  }

  function withVirtualExtendedData(value, isVirtual) {
    const next = normalizeExtendedData(value).filter((item) => String(item?.name || "").trim() !== "virtual");
    if (isVirtual === true) {
      next.push({
        name: "virtual",
        value: "true",
      });
    }
    return next;
  }

  function isVirtualRoutingPoint(point) {
    return point?.isVirtual === true;
  }

  function getOperationalPoints() {
    return getAllPoints().filter((point) => !isVirtualRoutingPoint(point));
  }

  function getOperationalPointsInRoute(routeName) {
    return getPointsInRoute(routeName).filter((point) => !isVirtualRoutingPoint(point));
  }

  function normalizeSimulationCorrectionWaypoint(point) {
    const lat = Number(point?.lat);
    const lng = Number(point?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    const order = Number.isFinite(Number(point?.order)) ? Math.round(Number(point.order)) : null;
    return {
      lat,
      lng,
      ...(order != null ? { order } : {}),
    };
  }

  function normalizeSimulationCorrectionOrder(value, min = 2, max = Number.MAX_SAFE_INTEGER) {
    const order = Math.round(Number(value));
    if (!Number.isFinite(order)) {
      return null;
    }
    return Math.min(Math.max(order, min), max);
  }

  function normalizeSimulationCorrections(value, routeName = "") {
    const raw = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const segmentCorrections = {};
    const sourceSegments = raw.segmentCorrections && typeof raw.segmentCorrections === "object" && !Array.isArray(raw.segmentCorrections)
      ? raw.segmentCorrections
      : {};
    Object.keys(sourceSegments).forEach((segmentKey) => {
      const normalizedKey = String(segmentKey || "").trim();
      if (!/^\d+$/.test(normalizedKey)) {
        return;
      }
      const entry = sourceSegments[segmentKey];
      const normalizedWaypoints = (Array.isArray(entry?.waypoints) ? entry.waypoints : [])
        .map(normalizeSimulationCorrectionWaypoint)
        .filter(Boolean);
      if (!normalizedWaypoints.length && entry?.enabled !== true) {
        return;
      }
      segmentCorrections[normalizedKey] = {
        enabled: entry?.enabled !== false,
        waypoints: normalizedWaypoints,
        note: String(entry?.note || "").trim(),
      };
    });
    return {
      version: Number.isFinite(Number(raw.version)) ? Number(raw.version) : 1,
      routeName: normalizeRouteName(raw.routeName || routeName || DEFAULT_ROUTE_NAME),
      updatedAt: typeof raw.updatedAt === "string" && raw.updatedAt.trim() ? raw.updatedAt : "",
      segmentCorrections,
    };
  }

  function hasSimulationCorrections(value) {
    const normalized = normalizeSimulationCorrections(value);
    return Object.keys(normalized.segmentCorrections).length > 0;
  }

  function getSimulationCorrectionsFromExtendedData(value, routeName = "") {
    const extendedData = normalizeExtendedData(value);
    const raw = getExtendedDataValue(extendedData, "simulationCorrections");
    if (!raw) {
      return normalizeSimulationCorrections(null, routeName);
    }
    try {
      return normalizeSimulationCorrections(JSON.parse(raw), routeName);
    } catch (error) {
      return normalizeSimulationCorrections(null, routeName);
    }
  }

  function normalizeObservationArea(area) {
    const points = Array.isArray(area?.points)
      ? area.points
          .map((point) => ({
            lat: Number(point?.lat),
            lng: Number(point?.lng),
          }))
          .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng))
      : [];

    return {
      id: String(area?.id || `observation-${Date.now()}`),
      fileName: area?.fileName ? String(area.fileName) : "",
      name: String(area?.name || "관찰 구역").trim() || "관찰 구역",
      color: normalizeHexColor(area?.color, "#2f8cff"),
      hidden: area?.hidden === true,
      points,
      createdAt: typeof area?.createdAt === "string" ? area.createdAt : new Date().toISOString(),
    };
  }

  function normalizeRouteName(value) {
    return String(value || "").trim() || DEFAULT_ROUTE_NAME;
  }

  function colorFromRouteName(routeName) {
    const palette = [
      "#0f6cbd",
      "#bf5b2c",
      "#2f855a",
      "#8b5cf6",
      "#d97706",
      "#dc2626",
      "#0284c7",
      "#7c3aed",
    ];
    let hash = 0;
    for (const char of routeName) {
      hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    }
    return palette[hash % palette.length];
  }

  function getDefaultVillageBusDesignSettings() {
    return {
      priority: "RECOMMEND",
      avoid: [],
      roadevent: 1,
      alternatives: false,
      roadDetails: false,
      carType: 3,
      carFuel: "",
      carHipass: false,
    };
  }

  function normalizeVillageBusDesignSettings(value) {
    const defaults = getDefaultVillageBusDesignSettings();
    const current = value && typeof value === "object" ? value : {};
    const allowedAvoids = ["motorway", "toll", "uturn", "schoolzone", "ferries"];
    const avoid = Array.isArray(current.avoid)
      ? current.avoid.filter((item, index, array) => allowedAvoids.includes(item) && array.indexOf(item) === index)
      : defaults.avoid;
    const priority = ["RECOMMEND", "TIME", "DISTANCE"].includes(current.priority) ? current.priority : defaults.priority;
    const roadevent = [0, 1, 2].includes(Number(current.roadevent)) ? Number(current.roadevent) : defaults.roadevent;
    const carType = 3;
    const carFuel = "";

    return {
      priority,
      avoid: [],
      roadevent,
      alternatives: false,
      roadDetails: false,
      carType,
      carFuel,
      carHipass: false,
    };
  }

  function getRouteSetting(routeName) {
    const normalizedRouteName = normalizeRouteName(routeName);
    const current = routeSettings[normalizedRouteName] || {};
    const defaultGroup = isMergedRouteName(normalizedRouteName) ? "merged" : "default";
    const routeGroup = [current.routeGroup, defaultGroup, "default"].find(
      (groupId) => routeGroups.some((group) => group.id === groupId)
    ) || routeGroups[0].id;
    return {
      color: current.color || colorFromRouteName(normalizedRouteName),
      visible: current.visible !== false,
      guidanceVisible: current.guidanceVisible === true,
      deleted: current.deleted === true,
      createdRoute: current.createdRoute === true,
      routeGroup,
      routeOrder: Number.isFinite(Number(current.routeOrder)) ? Number(current.routeOrder) : null,
      villageBusDesign: normalizeVillageBusDesignSettings(current.villageBusDesign),
      simulationCorrections: normalizeSimulationCorrections(current.simulationCorrections, normalizedRouteName),
    };
  }

  function ensureRouteSettings() {
    let changed = false;
    getRoutes().forEach((routeName, index) => {
      if (!routeSettings[routeName]) {
        routeSettings[routeName] = getRouteSetting(routeName);
        changed = true;
      }
      if (!Number.isFinite(Number(getRouteSetting(routeName).routeOrder))) {
        routeSettings[routeName] = {
          ...getRouteSetting(routeName),
          routeOrder: index + 1,
        };
        changed = true;
      }
    });

    if (changed) {
      saveRouteSettings();
    }
  }

  function isRouteVisible(routeName) {
    return getRouteSetting(routeName).visible;
  }

  function isRouteGuidanceVisible(routeName) {
    return getRouteSetting(routeName).guidanceVisible;
  }

  function isMainMapPointVisible(point) {
    return Boolean(point)
      && isRouteVisible(point.routeName)
      && (!isVirtualRoutingPoint(point) || isRouteGuidanceVisible(point.routeName));
  }

  function getVisiblePointsInRoute(routeName) {
    return getPointsInRoute(routeName).filter((point) => (
      !isVirtualRoutingPoint(point) || isRouteGuidanceVisible(routeName)
    ));
  }

  function isRouteDeleted(routeName) {
    return getRouteSetting(routeName).deleted;
  }

  function normalizeCustomPoint(point) {
    const lat = Number(point.lat);
    const lng = Number(point.lng);
    const extendedData = normalizeExtendedData(point.extendedData);
    const isVirtual = point.isVirtual === true || getVirtualFlagFromExtendedData(extendedData);
    const ridership = normalizeRidershipValue(
      point.ridership != null ? point.ridership : getRidershipFromExtendedData(extendedData)
    );

    return {
      id: String(point.id),
      source: "custom",
      createdOrder: Number.isFinite(Number(point.createdOrder))
        ? Number(point.createdOrder)
        : Number(String(point.id).match(/^custom-(\d+)/)?.[1] || Date.now()),
      routeName: normalizeRouteName(point.routeName),
      fileName: point.fileName || "직접 추가",
      name: point.name || "이름 없음",
      description: point.description || "",
      address: point.address || "",
      phoneNumber: point.phoneNumber || "",
      styleUrl: point.styleUrl || "",
      rawCoordinates: point.rawCoordinates || `${lng},${lat}`,
      lat,
      lng,
      altitude: point.altitude == null || point.altitude === "" ? null : Number(point.altitude),
      isVirtual,
      ridership,
      extendedData: withVirtualExtendedData(withRidershipExtendedData(extendedData, ridership), isVirtual),
    };
  }

  function normalizeUploadedPoint(point) {
    const override = pointOverrides[point.id] || {};
    const extendedData = normalizeExtendedData(
      Object.prototype.hasOwnProperty.call(override, "extendedData") ? override.extendedData : point.extendedData
    );
    const isVirtual = Object.prototype.hasOwnProperty.call(override, "isVirtual")
      ? override.isVirtual === true
      : (point.isVirtual === true || getVirtualFlagFromExtendedData(extendedData));
    const ridership = normalizeRidershipValue(
      Object.prototype.hasOwnProperty.call(override, "ridership")
        ? override.ridership
        : (point.ridership != null ? point.ridership : getRidershipFromExtendedData(extendedData))
    );

    return {
      ...point,
      ...override,
      source: "uploaded",
      createdOrder: Number.isFinite(Number(override.createdOrder))
        ? Number(override.createdOrder)
        : (Number.isFinite(Number(point.createdOrder)) ? Number(point.createdOrder) : null),
      routeName: normalizeRouteName(override.routeName || point.routeName || point.fileName),
      isVirtual,
      ridership,
      extendedData: withVirtualExtendedData(withRidershipExtendedData(extendedData, ridership), isVirtual),
    };
  }

  function normalizeUploadedPath(pathItem) {
    const override = pathOverrides[pathItem.id] || {};
    return {
      ...pathItem,
      ...override,
      source: "uploaded-path",
      routeName: normalizeRouteName(override.routeName || pathItem.routeName || pathItem.fileName),
      coordinates: Array.isArray(override.coordinates) && override.coordinates.length >= 2
        ? override.coordinates
        : pathItem.coordinates,
      deleted: override.deleted === true,
    };
  }

  function normalizeCustomPath(pathItem) {
    return {
      ...pathItem,
      source: "custom-path",
      routeName: normalizeRouteName(pathItem.routeName),
      fileName: pathItem.fileName || "직접 추가",
      name: pathItem.name || "이름 없는 경로",
      description: pathItem.description || "",
      coordinates: Array.isArray(pathItem.coordinates) ? pathItem.coordinates : [],
      totalDistanceMeters: Number(pathItem.totalDistanceMeters) || 0,
      totalDurationSeconds: Number(pathItem.totalDurationSeconds) || 0,
      designedRoute: pathItem.designedRoute === true,
      deleted: pathItem.deleted === true,
    };
  }

  function getAllPoints() {
    return [...uploadedPoints.map(normalizeUploadedPoint), ...customPoints].filter(
      (point) => !point.deleted && !isRouteDeleted(point.routeName)
    );
  }

  function getPointById(pointId) {
    return getAllPoints().find((point) => point.id === pointId) || null;
  }

  function getUploadedPointSource(pointId) {
    return uploadedPoints.find((point) => point.id === pointId) || null;
  }

  function getAllPaths() {
    return [...uploadedPaths.map(normalizeUploadedPath), ...customPaths.map(normalizeCustomPath)]
      .filter((pathItem) => !pathItem.deleted && !isRouteDeleted(pathItem.routeName));
  }

  function getPathById(pathId) {
    return getAllPaths().find((pathItem) => pathItem.id === pathId) || null;
  }

  function getRoutes() {
    const explicitRouteNames = Object.entries(routeSettings)
      .filter(([, setting]) => setting?.createdRoute === true && setting?.deleted !== true)
      .map(([routeName]) => normalizeRouteName(routeName));
    const routeNames = explicitRouteNames.concat(getAllPoints()
      .map((point) => normalizeRouteName(point.routeName))
      .concat(getAllPaths().map((pathItem) => normalizeRouteName(pathItem.routeName))));

    return [...new Set(routeNames)].sort((a, b) => {
      const settingA = getRouteSetting(a);
      const settingB = getRouteSetting(b);
      const orderA = Number.isFinite(Number(settingA.routeOrder)) ? Number(settingA.routeOrder) : Number.MAX_SAFE_INTEGER;
      const orderB = Number.isFinite(Number(settingB.routeOrder)) ? Number(settingB.routeOrder) : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) {
        return orderA - orderB;
      }
      return a.localeCompare(b, "ko");
    });
  }

  function getPointOrderValue(point) {
    if (Number.isFinite(Number(point.createdOrder))) {
      return Number(point.createdOrder);
    }

    if (point.source === "custom") {
      const customMatch = String(point.id).match(/^custom-(\d+)/);
      if (customMatch) {
        return Number(customMatch[1]);
      }
    }

    const uploadedMatch = String(point.id).match(/-point-(\d+)$/);
    if (uploadedMatch) {
      return Number(uploadedMatch[1]);
    }

    return Number.MAX_SAFE_INTEGER;
  }

  function comparePointsByOrder(a, b) {
    const orderDiff = getPointOrderValue(a) - getPointOrderValue(b);
    if (orderDiff !== 0) {
      return orderDiff;
    }

    return String(a.id).localeCompare(String(b.id), "ko");
  }

  function getPointsInSelectedRoute() {
    if (!selectedRouteName) {
      return [];
    }

    return getAllPoints().filter((point) => point.routeName === selectedRouteName).sort(comparePointsByOrder);
  }

  function getPointsInRoute(routeName) {
    if (!routeName) {
      return [];
    }

    return getAllPoints().filter((point) => point.routeName === routeName).sort(comparePointsByOrder);
  }

  function getPathsInRoute(routeName) {
    if (!routeName) {
      return [];
    }
    return getAllPaths().filter((pathItem) => pathItem.routeName === routeName);
  }

  function isMergedRouteName(routeName) {
    return String(routeName || "").endsWith(" 병합");
  }

  function renameRoute(oldRouteName, nextRouteName) {
    const previousName = normalizeRouteName(oldRouteName);
    const renamedRouteName = normalizeRouteName(nextRouteName);
    const beforeRoutes = getRoutes();
    const routePoints = getAllPoints().filter((point) => normalizeRouteName(point.routeName) === previousName);
    const routePaths = getAllPaths().filter((pathItem) => normalizeRouteName(pathItem.routeName) === previousName);
    const customPointIds = new Set(routePoints.filter((point) => point.source === "custom").map((point) => point.id));
    const uploadedPointIds = new Set(routePoints.filter((point) => point.source !== "custom").map((point) => point.id));
    const customPathIds = new Set(routePaths.filter((pathItem) => pathItem.source === "custom-path").map((pathItem) => pathItem.id));
    const uploadedPathIds = new Set(routePaths.filter((pathItem) => pathItem.source !== "custom-path").map((pathItem) => pathItem.id));

    if (!previousName || !renamedRouteName) {
      throw new Error("노선명을 입력하세요.");
    }
    if (previousName === renamedRouteName) {
      return renamedRouteName;
    }
    if (getRoutes().includes(renamedRouteName)) {
      throw new Error("같은 이름의 노선이 이미 있습니다.");
    }

    pushUndoSnapshot();
    const previousSetting = getRouteSetting(previousName);
    logRenameRouteDebug("before-rename", {
      previousName,
      renamedRouteName,
      previousSetting,
      selectedRouteName,
      mergeRouteAName,
      mergeRouteBName,
      latestMergedRouteName,
      beforeRoutes,
    });
    customPoints = customPoints.map((point) => (
      customPointIds.has(point.id)
        ? { ...point, routeName: renamedRouteName }
        : point
    ));
    saveCustomPoints();

    uploadedPoints
      .filter((point) => uploadedPointIds.has(point.id))
      .forEach((point) => {
        pointOverrides[point.id] = {
          ...(pointOverrides[point.id] || {}),
          routeName: renamedRouteName,
        };
      });
    saveOverrides();

    customPaths = customPaths.map((pathItem) => (
      customPathIds.has(pathItem.id)
        ? { ...pathItem, routeName: renamedRouteName }
        : pathItem
    ));
    saveCustomPaths();

    uploadedPaths
      .filter((pathItem) => uploadedPathIds.has(pathItem.id))
      .forEach((pathItem) => {
        pathOverrides[pathItem.id] = {
          ...(pathOverrides[pathItem.id] || {}),
          routeName: renamedRouteName,
        };
      });
    savePathOverrides();

    routeSettings[renamedRouteName] = {
      ...previousSetting,
    };
    delete routeSettings[previousName];
    saveRouteSettings();

    if (selectedRouteName === previousName) {
      selectedRouteName = renamedRouteName;
    }
    if (mergeRouteAName === previousName) {
      mergeRouteAName = renamedRouteName;
    }
    if (mergeRouteBName === previousName) {
      mergeRouteBName = renamedRouteName;
    }
    if (latestMergedRouteName === previousName) {
      latestMergedRouteName = renamedRouteName;
    }
    highlightedRouteNames = highlightedRouteNames.map((routeName) => (
      routeName === previousName ? renamedRouteName : routeName
    ));

    logRenameRouteDebug("after-rename", {
      previousName,
      renamedRouteName,
      renamedSetting: routeSettings[renamedRouteName],
      selectedRouteName,
      mergeRouteAName,
      mergeRouteBName,
      latestMergedRouteName,
      afterRoutes: getRoutes(),
      routeGroup: getRouteSetting(renamedRouteName).routeGroup,
      routeOrder: getRouteSetting(renamedRouteName).routeOrder,
      oldPointCount: getAllPoints().filter((point) => normalizeRouteName(point.routeName) === previousName).length,
      newPointCount: getAllPoints().filter((point) => normalizeRouteName(point.routeName) === renamedRouteName).length,
      oldPathCount: getAllPaths().filter((pathItem) => normalizeRouteName(pathItem.routeName) === previousName).length,
      newPathCount: getAllPaths().filter((pathItem) => normalizeRouteName(pathItem.routeName) === renamedRouteName).length,
    });

    return renamedRouteName;
  }

  function renamePoint(pointId, nextPointName) {
    const point = getPointById(pointId);
    const renamedPointName = String(nextPointName || "").trim();

    if (!point) {
      throw new Error("정류장을 찾을 수 없습니다.");
    }
    if (!renamedPointName) {
      throw new Error("정류장명을 입력하세요.");
    }
    if (point.name === renamedPointName) {
      return renamedPointName;
    }

    pushUndoSnapshot();

    if (point.source === "custom") {
      const customIndex = customPoints.findIndex((item) => item.id === point.id);
      if (customIndex >= 0) {
        customPoints[customIndex] = {
          ...customPoints[customIndex],
          name: renamedPointName,
        };
        saveCustomPoints();
      }
      return renamedPointName;
    }

    const current = normalizeUploadedPoint(point);
    pointOverrides[point.id] = {
      routeName: current.routeName,
      name: renamedPointName,
      fileName: current.fileName,
      lat: current.lat,
      lng: current.lng,
      altitude: current.altitude,
      phoneNumber: current.phoneNumber,
      address: current.address,
      description: current.description,
      rawCoordinates: current.rawCoordinates,
      extendedData: current.extendedData,
      createdOrder: current.createdOrder,
    };
    saveOverrides();
    return renamedPointName;
  }

  function ensureSelectedPath() {
    if (selectedPathId && !getPathById(selectedPathId)) {
      selectedPathId = null;
    }
  }

  function ensureSelectedRoute() {
    const routes = getRoutes();
    syncHighlightedRoutes();
    if (!routes.length) {
      selectedRouteName = null;
      clearHighlightedRoutes();
      hasClearedSelection = false;
      return;
    }

    if (hasClearedSelection) {
      selectedRouteName = null;
      clearHighlightedRoutes();
      return;
    }

    if (!selectedRouteName || !routes.includes(selectedRouteName)) {
      selectedRouteName = routes[0];
    }
  }

  function ensureMergeRoutes() {
    const routes = getRoutes();
    if (routes.length < 2) {
      mergeRouteAName = null;
      mergeRouteBName = null;
      return;
    }

    if (!mergeRouteAName || !routes.includes(mergeRouteAName)) {
      mergeRouteAName = selectedRouteName && routes.includes(selectedRouteName) ? selectedRouteName : routes[0];
    }

    if (!mergeRouteBName || !routes.includes(mergeRouteBName) || mergeRouteBName === mergeRouteAName) {
      mergeRouteBName = routes.find((routeName) => routeName !== mergeRouteAName) || null;
    }
  }

  function ensureSelectedPoint() {
    if (addPointMode) {
      return;
    }

    const points = getVisiblePointsInRoute(selectedRouteName);
    if (!points.length) {
      selectedPointId = null;
      return;
    }

    if (!selectedPointId || !points.some((point) => point.id === selectedPointId)) {
      selectedPointId = points[0].id;
    }
  }

  function updateCounts() {
    const routes = getRoutes();
    const points = getOperationalPoints();
    const hasDefaultGroups = routeGroups.length === 2 && defaultRouteGroups().every(({ id, name }) => (
      routeGroups.some((group) => group.id === id && group.name === name)
    ));
    if (!hasDefaultGroups) {
      fileCountEl.innerHTML = `${routes.length}<small>노선 묶음 ${routeGroups.length}개</small>`;
      pointCountEl.textContent = String(points.length);
      return;
    }
    const existingRouteCount = routes.filter((routeName) => getRouteSetting(routeName).routeGroup !== "merged").length;
    const newRouteCount = routes.length - existingRouteCount;
    const existingPointCount = points.filter((point) => getRouteSetting(point.routeName).routeGroup !== "merged").length;
    const newPointCount = points.length - existingPointCount;

    fileCountEl.innerHTML = `${routes.length}<small>기존 ${existingRouteCount} / 신규 ${newRouteCount}</small>`;
    pointCountEl.innerHTML = `${points.length}<small>기존 ${existingPointCount} / 신규 ${newPointCount}</small>`;
  }

  function toRadians(value) {
    return (value * Math.PI) / 180;
  }

  function distanceInMeters(a, b) {
    const earthRadius = 6371000;
    const dLat = toRadians(b.lat - a.lat);
    const dLng = toRadians(b.lng - a.lng);
    const lat1 = toRadians(a.lat);
    const lat2 = toRadians(b.lat);
    const sinLat = Math.sin(dLat / 2);
    const sinLng = Math.sin(dLng / 2);
    const haversine =
      sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
    return 2 * earthRadius * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  }

  function midpointOf(a, b) {
    return {
      lat: (a.lat + b.lat) / 2,
      lng: (a.lng + b.lng) / 2,
    };
  }

  function directionVector(points, index) {
    const current = points[index];
    const prev = points[index - 1] || null;
    const next = points[index + 1] || null;

    if (!current) {
      return null;
    }

    const start = prev || current;
    const end = next || current;
    const dx = Number(end.lng) - Number(start.lng);
    const dy = Number(end.lat) - Number(start.lat);
    const length = Math.hypot(dx, dy);

    if (!Number.isFinite(length) || length === 0) {
      return null;
    }

    return {
      dx: dx / length,
      dy: dy / length,
    };
  }

  function directionSimilarity(pointsA, indexA, pointsB, indexB) {
    const vectorA = directionVector(pointsA, indexA);
    const vectorB = directionVector(pointsB, indexB);

    if (!vectorA || !vectorB) {
      return 0;
    }

    return vectorA.dx * vectorB.dx + vectorA.dy * vectorB.dy;
  }

  function formatDistanceKm(distanceMeters) {
    return (Number(distanceMeters || 0) / 1000).toFixed(1);
  }

  function formatDurationMinutes(durationSeconds) {
    return Math.round(Number(durationSeconds || 0) / 60);
  }

  function formatPercent(value, digits = 1) {
    return `${(Number(value || 0) * 100).toFixed(digits)}%`;
  }

  function formatAreaSquareKm(value) {
    return `${(Number(value || 0)).toFixed(2)}km²`;
  }

  function calculateChangeRate(beforeValue, afterValue, mode = "decrease-good") {
    const before = Number(beforeValue || 0);
    const after = Number(afterValue || 0);
    if (before <= 0) {
      return 0;
    }
    if (mode === "increase-good") {
      return (after - before) / before;
    }
    return (before - after) / before;
  }

  function calculatePathDistanceMeters(pathItem) {
    const coordinates = Array.isArray(pathItem?.coordinates) ? pathItem.coordinates : [];
    if (coordinates.length < 2) {
      return 0;
    }

    let total = 0;
    for (let index = 0; index < coordinates.length - 1; index += 1) {
      total += segmentLengthMeters(coordinates[index], coordinates[index + 1]);
    }
    return total;
  }

  function formatPathDuration(pathItem) {
    const totalDurationSeconds = Number(pathItem?.totalDurationSeconds || pathItem?.estimatedDurationSeconds) || 0;
    return totalDurationSeconds > 0 ? `${formatDurationMinutes(totalDurationSeconds)}분` : "-";
  }

  function getDuplicateGroupVisual(groupSize) {
    if (groupSize >= 5) {
      return { stroke: "#dc2626", fill: "#fecaca" };
    }
    if (groupSize === 4) {
      return { stroke: "#2563eb", fill: "#bfdbfe" };
    }
    if (groupSize === 3) {
      return { stroke: "#16a34a", fill: "#bbf7d0" };
    }
    return { stroke: "#eab308", fill: "#fef08a" };
  }

  function averagePoint(points) {
    if (!points.length) {
      return { lat: 0, lng: 0 };
    }

    const sum = points.reduce(
      (acc, point) => ({
        lat: acc.lat + point.lat,
        lng: acc.lng + point.lng,
      }),
      { lat: 0, lng: 0 }
    );

    return {
      lat: sum.lat / points.length,
      lng: sum.lng / points.length,
    };
  }

  function segmentLengthMeters(start, end) {
    return distanceInMeters(start, end);
  }

  function projectCoordinateForDistance(coordinate, originLat) {
    const latFactor = 111320;
    const lngFactor = Math.cos(toRadians(originLat || coordinate.lat || 0)) * 111320;
    return {
      x: Number(coordinate.lng) * lngFactor,
      y: Number(coordinate.lat) * latFactor,
    };
  }

  function pointToSegmentMetrics(point, start, end) {
    const projectedPoint = projectCoordinateForDistance(point, point.lat);
    const projectedStart = projectCoordinateForDistance(start, point.lat);
    const projectedEnd = projectCoordinateForDistance(end, point.lat);
    const dx = projectedEnd.x - projectedStart.x;
    const dy = projectedEnd.y - projectedStart.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            ((projectedPoint.x - projectedStart.x) * dx + (projectedPoint.y - projectedStart.y) * dy) / lengthSquared
          )
        );
    const nearest = {
      x: projectedStart.x + dx * t,
      y: projectedStart.y + dy * t,
    };
    const offsetX = projectedPoint.x - nearest.x;
    const offsetY = projectedPoint.y - nearest.y;
    const cross = dx * (projectedPoint.y - projectedStart.y) - dy * (projectedPoint.x - projectedStart.x);
    return {
      distanceMeters: Math.sqrt(offsetX * offsetX + offsetY * offsetY),
      cross,
      t,
    };
  }

  function inferPointTravelSide(point) {
    const candidatePaths = getAllPaths().filter(
      (pathItem) => pathItem.routeName === point.routeName && Array.isArray(pathItem.coordinates) && pathItem.coordinates.length >= 2
    );
    let bestMatch = null;

    candidatePaths.forEach((pathItem) => {
      for (let index = 0; index < pathItem.coordinates.length - 1; index += 1) {
        const start = pathItem.coordinates[index];
        const end = pathItem.coordinates[index + 1];
        const metrics = pointToSegmentMetrics(point, start, end);
        if (!bestMatch || metrics.distanceMeters < bestMatch.distanceMeters) {
          bestMatch = {
            ...metrics,
            routeName: pathItem.routeName,
          };
        }
      }
    });

    if (!bestMatch || bestMatch.distanceMeters > 80) {
      return "unknown";
    }

    if (Math.abs(bestMatch.cross) < 1) {
      return "unknown";
    }

    return bestMatch.cross < 0 ? "right" : "left";
  }

  function interpolateCoordinate(start, end, ratio) {
    return {
      lat: start.lat + (end.lat - start.lat) * ratio,
      lng: start.lng + (end.lng - start.lng) * ratio,
    };
  }

  function bearingDegrees(start, end) {
    return (Math.atan2(end.lat - start.lat, end.lng - start.lng) * 180) / Math.PI;
  }

  function buildAnalysisDataset(routeNames = getRoutes()) {
    const routeNameSet = new Set(routeNames);
    const points = getOperationalPoints().filter((point) => routeNameSet.has(point.routeName));
    const paths = getAllPaths().filter((pathItem) => routeNameSet.has(pathItem.routeName));

    return {
      routes: routeNames.map((routeName) => ({
        routeName,
        points: points
          .filter((point) => point.routeName === routeName)
          .map((point) => ({
            id: point.id,
            name: point.name,
            lat: point.lat,
            lng: point.lng,
          })),
        paths: paths
          .filter((pathItem) => pathItem.routeName === routeName)
          .map((pathItem) => ({
            id: pathItem.id,
            name: pathItem.name,
            coordinates: pathItem.coordinates.map((coordinate) => ({
              lat: coordinate.lat,
              lng: coordinate.lng,
            })),
          })),
      })),
    };
  }

  function detectDuplicatePoints(thresholdMeters = 30, routeNames = getRoutes()) {
    const routeNameSet = new Set(routeNames);
    const points = getOperationalPoints().filter((point) => routeNameSet.has(point.routeName));
    const pointMap = new Map(
      points.map((point) => [
        point.id,
        {
          id: point.id,
          routeName: point.routeName,
          name: point.name,
          lat: point.lat,
          lng: point.lng,
        },
      ])
    );
    const adjacency = new Map(points.map((point) => [point.id, new Set()]));
    const edgeDistances = new Map();

    for (let index = 0; index < points.length; index += 1) {
      for (let otherIndex = index + 1; otherIndex < points.length; otherIndex += 1) {
        const current = points[index];
        const other = points[otherIndex];

        if (current.routeName === other.routeName) {
          continue;
        }

        const distance = distanceInMeters(current, other);

        if (distance > thresholdMeters) {
          continue;
        }

        adjacency.get(current.id).add(other.id);
        adjacency.get(other.id).add(current.id);
        edgeDistances.set(`${current.id}__${other.id}`, distance);
        edgeDistances.set(`${other.id}__${current.id}`, distance);
      }
    }

    const visited = new Set();
    const duplicates = [];

    points.forEach((point) => {
      if (visited.has(point.id) || !adjacency.get(point.id).size) {
        return;
      }

      const stack = [point.id];
      const groupIds = [];

      while (stack.length) {
        const currentId = stack.pop();
        if (visited.has(currentId)) {
          continue;
        }

        visited.add(currentId);
        groupIds.push(currentId);
        adjacency.get(currentId).forEach((neighborId) => {
          if (!visited.has(neighborId)) {
            stack.push(neighborId);
          }
        });
      }

      const groupPoints = groupIds.map((id) => pointMap.get(id)).filter(Boolean);
      const routeNames = [...new Set(groupPoints.map((item) => item.routeName))];

      if (groupPoints.length < 2 || routeNames.length < 2) {
        return;
      }

      let minDistance = Number.POSITIVE_INFINITY;
      for (let index = 0; index < groupPoints.length; index += 1) {
        for (let otherIndex = index + 1; otherIndex < groupPoints.length; otherIndex += 1) {
          const distance = edgeDistances.get(`${groupPoints[index].id}__${groupPoints[otherIndex].id}`);
          if (distance != null) {
            minDistance = Math.min(minDistance, distance);
          }
        }
      }

      duplicates.push({
        id: `duplicate-group-${groupIds.slice().sort().join("__")}`,
        distanceMeters: Number((Number.isFinite(minDistance) ? minDistance : 0).toFixed(1)),
        center: averagePoint(groupPoints),
        routeNames,
        points: groupPoints.sort((a, b) =>
          `${a.routeName} ${a.name}`.localeCompare(`${b.routeName} ${b.name}`, "ko")
        ),
      });
    });

    return duplicates.sort((a, b) => a.distanceMeters - b.distanceMeters);
  }

  function detectOverlappingSegments(thresholdMeters = 30, routeNames = getRoutes()) {
    const routeNameSet = new Set(routeNames);
    const paths = getAllPaths().filter((pathItem) => (
      routeNameSet.has(pathItem.routeName) &&
      Array.isArray(pathItem.coordinates) &&
      pathItem.coordinates.length >= 2
    ));

    function projectPoint(point, originLat) {
      const projected = projectCoordinateForDistance(point, originLat);
      return { x: projected.x, y: projected.y };
    }

    function projectPointToLine(point, start, end, originLat) {
      const projectedPoint = projectPoint(point, originLat);
      const projectedStart = projectPoint(start, originLat);
      const projectedEnd = projectPoint(end, originLat);
      const dx = projectedEnd.x - projectedStart.x;
      const dy = projectedEnd.y - projectedStart.y;
      const lengthSquared = dx * dx + dy * dy;
      if (!lengthSquared) {
        return { distanceMeters: Number.POSITIVE_INFINITY, ratio: 0 };
      }

      const ratio = (
        (projectedPoint.x - projectedStart.x) * dx +
        (projectedPoint.y - projectedStart.y) * dy
      ) / lengthSquared;
      const cross = dx * (projectedPoint.y - projectedStart.y) - dy * (projectedPoint.x - projectedStart.x);
      return {
        distanceMeters: Math.abs(cross) / Math.sqrt(lengthSquared),
        ratio,
      };
    }

    function buildPathSegments(pathItem) {
      const segments = [];
      let cumulativeDistanceMeters = 0;
      for (let index = 0; index < pathItem.coordinates.length - 1; index += 1) {
        const start = pathItem.coordinates[index];
        const end = pathItem.coordinates[index + 1];
        const lengthMeters = distanceInMeters(start, end);
        if (!Number.isFinite(lengthMeters) || lengthMeters <= 0) {
          continue;
        }
        segments.push({
          id: `${pathItem.id}-${index}`,
          index,
          routeName: pathItem.routeName,
          pathId: pathItem.id,
          pathName: pathItem.name,
          start,
          end,
          lengthMeters,
          cumulativeStartMeters: cumulativeDistanceMeters,
          cumulativeEndMeters: cumulativeDistanceMeters + lengthMeters,
        });
        cumulativeDistanceMeters += lengthMeters;
      }
      return segments;
    }

    function getCoordinateAtDistance(segments, distanceMeters) {
      if (!segments.length) {
        return null;
      }

      const totalDistanceMeters = segments[segments.length - 1].cumulativeEndMeters;
      const targetDistanceMeters = Math.max(0, Math.min(totalDistanceMeters, distanceMeters));
      const segment = segments.find((item) => item.cumulativeEndMeters >= targetDistanceMeters) || segments[segments.length - 1];
      const ratio = segment.lengthMeters <= 0
        ? 0
        : (targetDistanceMeters - segment.cumulativeStartMeters) / segment.lengthMeters;

      return {
        coordinate: interpolateCoordinate(segment.start, segment.end, Math.max(0, Math.min(1, ratio))),
        segment,
      };
    }

    function buildSampleDistances(segments, stepMeters) {
      if (!segments.length) {
        return [];
      }

      const totalDistanceMeters = segments[segments.length - 1].cumulativeEndMeters;
      const distances = [0];
      for (let distance = stepMeters; distance < totalDistanceMeters; distance += stepMeters) {
        distances.push(distance);
      }
      segments.forEach((segment) => {
        distances.push(segment.cumulativeStartMeters, segment.cumulativeEndMeters);
      });
      distances.push(totalDistanceMeters);

      return [...new Set(distances.map((distance) => Number(distance.toFixed(3))))]
        .sort((left, right) => left - right);
    }

    function findNearestPathPoint(point, segments, sourceSegment = null) {
      const candidates = [];
      segments.forEach((segment) => {
        const originLat = Number(point.lat) || 0;
        const projectedPoint = projectPoint(point, originLat);
        const projectedStart = projectPoint(segment.start, originLat);
        const projectedEnd = projectPoint(segment.end, originLat);
        const dx = projectedEnd.x - projectedStart.x;
        const dy = projectedEnd.y - projectedStart.y;
        const lengthSquared = dx * dx + dy * dy;
        if (!lengthSquared) {
          return;
        }

        const ratio = Math.max(
          0,
          Math.min(
            1,
            ((projectedPoint.x - projectedStart.x) * dx + (projectedPoint.y - projectedStart.y) * dy) / lengthSquared
          )
        );
        const nearestPoint = {
          x: projectedStart.x + dx * ratio,
          y: projectedStart.y + dy * ratio,
        };
        const distanceMeters = Math.hypot(
          projectedPoint.x - nearestPoint.x,
          projectedPoint.y - nearestPoint.y
        );
        candidates.push({
          distanceMeters,
          pathDistanceMeters: segment.cumulativeStartMeters + segment.lengthMeters * ratio,
          coordinate: interpolateCoordinate(segment.start, segment.end, ratio),
          segment,
        });
      });

      if (!candidates.length) {
        return null;
      }

      const compatibleCandidates = sourceSegment
        ? candidates.filter((candidate) => getDirectionSimilarity(sourceSegment, candidate.segment) >= 0.45)
        : candidates;
      return (compatibleCandidates.length ? compatibleCandidates : candidates)
        .sort((left, right) => left.distanceMeters - right.distanceMeters)[0];
    }

    function getDirectionSimilarity(sourceSegment, targetSegment) {
      if (!sourceSegment || !targetSegment) {
        return 0;
      }

      const originLat = (
        Number(sourceSegment.start.lat) + Number(sourceSegment.end.lat) +
        Number(targetSegment.start.lat) + Number(targetSegment.end.lat)
      ) / 4;
      const sourceStart = projectPoint(sourceSegment.start, originLat);
      const sourceEnd = projectPoint(sourceSegment.end, originLat);
      const targetStart = projectPoint(targetSegment.start, originLat);
      const targetEnd = projectPoint(targetSegment.end, originLat);
      const sourceVector = {
        x: sourceEnd.x - sourceStart.x,
        y: sourceEnd.y - sourceStart.y,
      };
      const targetVector = {
        x: targetEnd.x - targetStart.x,
        y: targetEnd.y - targetStart.y,
      };
      const sourceLength = Math.hypot(sourceVector.x, sourceVector.y);
      const targetLength = Math.hypot(targetVector.x, targetVector.y);
      if (!sourceLength || !targetLength) {
        return 0;
      }

      return Math.abs(
        (sourceVector.x * targetVector.x + sourceVector.y * targetVector.y) /
        (sourceLength * targetLength)
      );
    }

    function getPathDirectionSimilarity(sourceSegments, sourceDistanceMeters, targetSegments, targetDistanceMeters) {
      const windowMeters = 12;
      const sourceTotalDistanceMeters = sourceSegments[sourceSegments.length - 1]?.cumulativeEndMeters || 0;
      const targetTotalDistanceMeters = targetSegments[targetSegments.length - 1]?.cumulativeEndMeters || 0;
      const sourceBefore = getCoordinateAtDistance(
        sourceSegments,
        Math.max(0, sourceDistanceMeters - windowMeters)
      )?.coordinate;
      const sourceAfter = getCoordinateAtDistance(
        sourceSegments,
        Math.min(sourceTotalDistanceMeters, sourceDistanceMeters + windowMeters)
      )?.coordinate;
      const targetBefore = getCoordinateAtDistance(
        targetSegments,
        Math.max(0, targetDistanceMeters - windowMeters)
      )?.coordinate;
      const targetAfter = getCoordinateAtDistance(
        targetSegments,
        Math.min(targetTotalDistanceMeters, targetDistanceMeters + windowMeters)
      )?.coordinate;
      if (!sourceBefore || !sourceAfter || !targetBefore || !targetAfter) {
        return 0;
      }

      const originLat = (
        Number(sourceBefore.lat) + Number(sourceAfter.lat) +
        Number(targetBefore.lat) + Number(targetAfter.lat)
      ) / 4;
      const sourceStart = projectPoint(sourceBefore, originLat);
      const sourceEnd = projectPoint(sourceAfter, originLat);
      const targetStart = projectPoint(targetBefore, originLat);
      const targetEnd = projectPoint(targetAfter, originLat);
      const sourceVector = {
        x: sourceEnd.x - sourceStart.x,
        y: sourceEnd.y - sourceStart.y,
      };
      const targetVector = {
        x: targetEnd.x - targetStart.x,
        y: targetEnd.y - targetStart.y,
      };
      const sourceLength = Math.hypot(sourceVector.x, sourceVector.y);
      const targetLength = Math.hypot(targetVector.x, targetVector.y);
      if (!sourceLength || !targetLength) {
        return 0;
      }

      return Math.abs(
        (sourceVector.x * targetVector.x + sourceVector.y * targetVector.y) /
        (sourceLength * targetLength)
      );
    }

    function buildSampledOverlapRuns(sourceSegments, targetSegments, stepMeters) {
      const evaluateDistance = (distanceMeters) => {
        const sourcePoint = getCoordinateAtDistance(sourceSegments, distanceMeters);
        const nearestTarget = findNearestPathPoint(sourcePoint.coordinate, targetSegments, sourcePoint.segment);
        const directionSimilarity = nearestTarget
          ? getPathDirectionSimilarity(
            sourceSegments,
            distanceMeters,
            targetSegments,
            nearestTarget.pathDistanceMeters
          )
          : 0;
        return {
          distanceMeters,
          coordinate: sourcePoint.coordinate,
          nearestTarget,
          directionSimilarity,
          isMatch: Boolean(
            nearestTarget &&
            nearestTarget.distanceMeters <= thresholdMeters &&
            directionSimilarity >= 0.65
          ),
        };
      };
      const samples = buildSampleDistances(sourceSegments, stepMeters).map(evaluateDistance);

      // A vertex can make the local direction change abruptly even though the
      // road remains continuous. Bridge one such sample only when both sides
      // are already matching and the point is still close to the target line.
      for (let index = 1; index < samples.length - 1; index += 1) {
        const sample = samples[index];
        if (
          sample.isMatch ||
          !samples[index - 1].isMatch ||
          !samples[index + 1].isMatch ||
          !sample.nearestTarget ||
          sample.nearestTarget.distanceMeters > thresholdMeters * 1.35 ||
          sample.directionSimilarity < 0.35
        ) {
          continue;
        }
        sample.isMatch = true;
      }

      const runs = [];
      let runStartIndex = null;
      const refineBoundary = (outsideSample, insideSample) => {
        if (!outsideSample || !insideSample) {
          return insideSample?.distanceMeters || 0;
        }

        let low = Math.min(outsideSample.distanceMeters, insideSample.distanceMeters);
        let high = Math.max(outsideSample.distanceMeters, insideSample.distanceMeters);
        const insideIsAfterOutside = insideSample.distanceMeters > outsideSample.distanceMeters;
        for (let iteration = 0; iteration < 8; iteration += 1) {
          const midpoint = (low + high) / 2;
          const midpointIsMatch = evaluateDistance(midpoint).isMatch;
          if (midpointIsMatch === insideSample.isMatch) {
            if (insideIsAfterOutside) {
              high = midpoint;
            } else {
              low = midpoint;
            }
          } else if (insideIsAfterOutside) {
            low = midpoint;
          } else {
            high = midpoint;
          }
        }
        return (low + high) / 2;
      };
      const finishRun = (runEndIndex) => {
        if (runStartIndex == null) {
          return;
        }

        const first = samples[runStartIndex];
        const last = samples[runEndIndex];
        const previous = samples[runStartIndex - 1];
        const next = samples[runEndIndex + 1];
        const startMeters = previous
          ? refineBoundary(previous, first)
          : first.distanceMeters;
        const endMeters = next
          ? refineBoundary(next, last)
          : last.distanceMeters;
        const matchedSamples = samples.slice(runStartIndex, runEndIndex + 1);
        const targetDistances = matchedSamples
          .map((sample) => sample.nearestTarget?.pathDistanceMeters)
          .filter((distance) => Number.isFinite(distance));
        const runLengthMeters = endMeters - startMeters;
        const minimumLengthMeters = Math.max(20, thresholdMeters * 1.2);

        if (targetDistances.length >= 2 && runLengthMeters >= minimumLengthMeters) {
          runs.push({
            startMeters,
            endMeters,
            targetStartMeters: Math.min(...targetDistances),
            targetEndMeters: Math.max(...targetDistances),
            averageDistanceMeters: matchedSamples.reduce(
              (sum, sample) => sum + (sample.nearestTarget?.distanceMeters || 0),
              0
            ) / matchedSamples.length,
          });
        }
        runStartIndex = null;
      };

      samples.forEach((sample, index) => {
        if (sample.isMatch) {
          if (runStartIndex == null) {
            runStartIndex = index;
          }
          return;
        }
        finishRun(index - 1);
      });
      finishRun(samples.length - 1);
      return runs;
    }

    function buildSampledOverlapCandidates(leftPath, rightPath, leftSegments, rightSegments) {
      const sampleStepMeters = Math.max(8, Math.min(12, thresholdMeters * 0.75));
      const leftRuns = buildSampledOverlapRuns(leftSegments, rightSegments, sampleStepMeters);
      const rightRuns = buildSampledOverlapRuns(rightSegments, leftSegments, sampleStepMeters);
      const targetRangeToleranceMeters = Math.max(sampleStepMeters * 2, thresholdMeters * 2);
      const candidates = [];

      leftRuns.forEach((leftRun, runIndex) => {
        const leftMidpoint = getCoordinateAtDistance(
          leftSegments,
          (leftRun.startMeters + leftRun.endMeters) / 2
        )?.coordinate;
        const matchingRightRun = rightRuns
          .map((rightRun) => {
            const rightMidpoint = getCoordinateAtDistance(
              rightSegments,
              (rightRun.startMeters + rightRun.endMeters) / 2
            )?.coordinate;
            return {
              rightRun,
              intervalGapMeters: intervalGap(
                leftRun.targetStartMeters,
                leftRun.targetEndMeters,
                rightRun.startMeters,
                rightRun.endMeters
              ),
              midpointDistanceMeters: leftMidpoint && rightMidpoint
                ? distanceInMeters(leftMidpoint, rightMidpoint)
                : Number.POSITIVE_INFINITY,
            };
          })
          .filter((item) => (
            item.intervalGapMeters <= targetRangeToleranceMeters &&
            item.midpointDistanceMeters <= thresholdMeters * 1.35 &&
            item.rightRun.averageDistanceMeters <= thresholdMeters * 1.1
          ))
          .sort((left, right) => (
            left.intervalGapMeters - right.intervalGapMeters ||
            left.midpointDistanceMeters - right.midpointDistanceMeters
          ))[0];

        if (!matchingRightRun) {
          return;
        }

        const leftStart = getCoordinateAtDistance(leftSegments, leftRun.startMeters)?.coordinate;
        const leftEnd = getCoordinateAtDistance(leftSegments, leftRun.endMeters)?.coordinate;
        if (!leftStart || !leftEnd) {
          return;
        }

        candidates.push({
          leftPathId: leftPath.id,
          rightPathId: rightPath.id,
          leftSegmentId: `sampled-${runIndex}-${leftRun.startMeters.toFixed(1)}`,
          rightSegmentId: `sampled-${runIndex}-${matchingRightRun.rightRun.startMeters.toFixed(1)}`,
          leftIntervalStartMeters: leftRun.startMeters,
          leftIntervalEndMeters: leftRun.endMeters,
          rightIntervalStartMeters: matchingRightRun.rightRun.startMeters,
          rightIntervalEndMeters: matchingRightRun.rightRun.endMeters,
          coordinates: [leftStart, leftEnd],
        });
      });

      return candidates;
    }

    function getSegmentOverlap(left, right) {
      const originLat = (
        Number(left.start.lat) + Number(left.end.lat) + Number(right.start.lat) + Number(right.end.lat)
      ) / 4;
      const leftStart = projectPoint(left.start, originLat);
      const leftEnd = projectPoint(left.end, originLat);
      const rightStart = projectPoint(right.start, originLat);
      const rightEnd = projectPoint(right.end, originLat);
      const leftVector = { x: leftEnd.x - leftStart.x, y: leftEnd.y - leftStart.y };
      const rightVector = { x: rightEnd.x - rightStart.x, y: rightEnd.y - rightStart.y };
      const leftPlanarLength = Math.hypot(leftVector.x, leftVector.y);
      const rightPlanarLength = Math.hypot(rightVector.x, rightVector.y);
      if (!leftPlanarLength || !rightPlanarLength) {
        return null;
      }

      const directionSimilarity = Math.abs(
        (leftVector.x * rightVector.x + leftVector.y * rightVector.y) /
        (leftPlanarLength * rightPlanarLength)
      );
      if (directionSimilarity < 0.8) {
        return null;
      }

      const rightStartOnLeft = projectPointToLine(right.start, left.start, left.end, originLat);
      const rightEndOnLeft = projectPointToLine(right.end, left.start, left.end, originLat);
      const leftStartOnRight = projectPointToLine(left.start, right.start, right.end, originLat);
      const leftEndOnRight = projectPointToLine(left.end, right.start, right.end, originLat);
      const lineDistances = [
        rightStartOnLeft.distanceMeters,
        rightEndOnLeft.distanceMeters,
        leftStartOnRight.distanceMeters,
        leftEndOnRight.distanceMeters,
      ];
      if (lineDistances.some((distance) => distance > thresholdMeters)) {
        return null;
      }

      const leftRatioStart = Math.max(0, Math.min(rightStartOnLeft.ratio, rightEndOnLeft.ratio));
      const leftRatioEnd = Math.min(1, Math.max(rightStartOnLeft.ratio, rightEndOnLeft.ratio));
      const rightRatioStart = Math.max(0, Math.min(leftStartOnRight.ratio, leftEndOnRight.ratio));
      const rightRatioEnd = Math.min(1, Math.max(leftStartOnRight.ratio, leftEndOnRight.ratio));
      if (leftRatioEnd <= leftRatioStart || rightRatioEnd <= rightRatioStart) {
        return null;
      }

      const leftOverlapStart = interpolateCoordinate(left.start, left.end, leftRatioStart);
      const leftOverlapEnd = interpolateCoordinate(left.start, left.end, leftRatioEnd);
      const rightOverlapStart = interpolateCoordinate(right.start, right.end, rightRatioStart);
      const rightOverlapEnd = interpolateCoordinate(right.start, right.end, rightRatioEnd);
      const midpointLeft = interpolateCoordinate(leftOverlapStart, leftOverlapEnd, 0.5);
      const midpointRight = interpolateCoordinate(rightOverlapStart, rightOverlapEnd, 0.5);
      if (
        pointToSegmentMetrics(midpointLeft, right.start, right.end).distanceMeters > thresholdMeters ||
        pointToSegmentMetrics(midpointRight, left.start, left.end).distanceMeters > thresholdMeters
      ) {
        return null;
      }

      return {
        leftRatioStart,
        leftRatioEnd,
        rightRatioStart,
        rightRatioEnd,
        leftIntervalStartMeters: left.cumulativeStartMeters + left.lengthMeters * leftRatioStart,
        leftIntervalEndMeters: left.cumulativeStartMeters + left.lengthMeters * leftRatioEnd,
        rightIntervalStartMeters: right.cumulativeStartMeters + right.lengthMeters * rightRatioStart,
        rightIntervalEndMeters: right.cumulativeStartMeters + right.lengthMeters * rightRatioEnd,
        coordinates: [leftOverlapStart, leftOverlapEnd],
      };
    }

    function intervalGap(leftStart, leftEnd, rightStart, rightEnd) {
      if (leftEnd < rightStart) {
        return rightStart - leftEnd;
      }
      if (rightEnd < leftStart) {
        return leftStart - rightEnd;
      }
      return 0;
    }

    function mergeIntervals(intervals) {
      const sorted = intervals
        .map((interval) => ({ start: interval.start, end: interval.end }))
        .filter((interval) => interval.end > interval.start)
        .sort((left, right) => left.start - right.start);
      const merged = [];
      sorted.forEach((interval) => {
        const previous = merged[merged.length - 1];
        if (!previous || interval.start > previous.end) {
          merged.push({ ...interval });
          return;
        }
        previous.end = Math.max(previous.end, interval.end);
      });
      return merged;
    }

    function buildOverlapGroups(leftPath, rightPath) {
      const leftSegments = buildPathSegments(leftPath);
      const rightSegments = buildPathSegments(rightPath);
      const candidates = [];

      function slicePathCoordinates(segments, startMeters, endMeters) {
        const sliced = [];
        segments.forEach((segment) => {
          const sliceStartMeters = Math.max(startMeters, segment.cumulativeStartMeters);
          const sliceEndMeters = Math.min(endMeters, segment.cumulativeEndMeters);
          if (sliceEndMeters <= sliceStartMeters) {
            return;
          }

          const startRatio = (sliceStartMeters - segment.cumulativeStartMeters) / segment.lengthMeters;
          const endRatio = (sliceEndMeters - segment.cumulativeStartMeters) / segment.lengthMeters;
          const sliceStart = interpolateCoordinate(segment.start, segment.end, startRatio);
          const sliceEnd = interpolateCoordinate(segment.start, segment.end, endRatio);
          const previous = sliced[sliced.length - 1];
          if (!previous || distanceInMeters(previous, sliceStart) > 0.5) {
            sliced.push(sliceStart);
          }
          if (!sliced.length || distanceInMeters(sliced[sliced.length - 1], sliceEnd) > 0.5) {
            sliced.push(sliceEnd);
          }
        });
        return sliced;
      }

      leftSegments.forEach((leftSegment) => {
        rightSegments.forEach((rightSegment) => {
          const overlap = getSegmentOverlap(leftSegment, rightSegment);
          if (!overlap) {
            return;
          }
          candidates.push({
            leftPathId: leftPath.id,
            rightPathId: rightPath.id,
            leftSegmentId: leftSegment.id,
            rightSegmentId: rightSegment.id,
            leftIntervalStartMeters: overlap.leftIntervalStartMeters,
            leftIntervalEndMeters: overlap.leftIntervalEndMeters,
            rightIntervalStartMeters: overlap.rightIntervalStartMeters,
            rightIntervalEndMeters: overlap.rightIntervalEndMeters,
            coordinates: overlap.coordinates,
          });
        });
      });

      candidates.push(...buildSampledOverlapCandidates(leftPath, rightPath, leftSegments, rightSegments));

      const groups = [];
      candidates.forEach((candidate) => {
        const matchingGroupIndexes = [];
        groups.forEach((group, groupIndex) => {
          const connected = group.some((item) => (
            intervalGap(
              item.leftIntervalStartMeters,
              item.leftIntervalEndMeters,
              candidate.leftIntervalStartMeters,
              candidate.leftIntervalEndMeters
            ) <= thresholdMeters &&
            intervalGap(
              item.rightIntervalStartMeters,
              item.rightIntervalEndMeters,
              candidate.rightIntervalStartMeters,
              candidate.rightIntervalEndMeters
            ) <= thresholdMeters
          ));
          if (connected) {
            matchingGroupIndexes.push(groupIndex);
          }
        });

        if (!matchingGroupIndexes.length) {
          groups.push([candidate]);
          return;
        }

        const mergedGroup = [candidate];
        matchingGroupIndexes.slice().reverse().forEach((groupIndex) => {
          mergedGroup.push(...groups[groupIndex]);
          groups.splice(groupIndex, 1);
        });
        groups.push(mergedGroup);
      });

      return groups.map((group, groupIndex) => {
        const leftIntervals = mergeIntervals(group.map((item) => ({
          start: item.leftIntervalStartMeters,
          end: item.leftIntervalEndMeters,
        })));
        const rightIntervals = mergeIntervals(group.map((item) => ({
          start: item.rightIntervalStartMeters,
          end: item.rightIntervalEndMeters,
        })));
        const leftLengthMeters = leftIntervals.reduce((sum, interval) => sum + interval.end - interval.start, 0);
        const rightLengthMeters = rightIntervals.reduce((sum, interval) => sum + interval.end - interval.start, 0);
        const overlapLengthMeters = Math.min(leftLengthMeters, rightLengthMeters);
        const first = group.reduce((current, item) => (
          item.leftIntervalStartMeters < current.leftIntervalStartMeters ? item : current
        ), group[0]);
        const last = group.reduce((current, item) => (
          item.leftIntervalEndMeters > current.leftIntervalEndMeters ? item : current
        ), group[0]);
        const coordinateGroups = leftIntervals
          .map((interval) => slicePathCoordinates(leftSegments, interval.start, interval.end))
          .filter((coordinates) => coordinates.length >= 2);
        const rightCoordinateGroups = rightIntervals
          .map((interval) => slicePathCoordinates(rightSegments, interval.start, interval.end))
          .filter((coordinates) => coordinates.length >= 2);
        return {
          id: `overlap-group-${groupIndex}-${leftPath.id}-${rightPath.id}`,
          routeNames: [leftPath.routeName, rightPath.routeName].sort((left, right) => left.localeCompare(right, "ko")),
          pathNames: [leftPath.name, rightPath.name],
          matchedFragmentCount: new Set(group.map((item) => item.leftSegmentId)).size,
          overlapLengthMeters: Number(overlapLengthMeters.toFixed(1)),
          averageLengthMeters: Number(overlapLengthMeters.toFixed(1)),
          coordinates: [first.coordinates[0], last.coordinates[1]],
          coordinateGroups,
          rightCoordinateGroups,
        };
      }).filter((item) => item.overlapLengthMeters > 0);
    }

    const overlaps = [];
    for (let index = 0; index < paths.length; index += 1) {
      for (let otherIndex = index + 1; otherIndex < paths.length; otherIndex += 1) {
        const current = paths[index];
        const other = paths[otherIndex];
        if (current.routeName === other.routeName) {
          continue;
        }
        overlaps.push(...buildOverlapGroups(current, other));
      }
    }

    function getCoordinateGroups(item) {
      if (Array.isArray(item?.coordinateGroups) && item.coordinateGroups.length) {
        return item.coordinateGroups;
      }
      return Array.isArray(item?.coordinates) && item.coordinates.length >= 2 ? [item.coordinates] : [];
    }

    function getPolylineDistances(sourceGroups, targetGroups) {
      return sourceGroups
        .flatMap((sourceGroup) => sourceGroup)
        .map((point) => {
          let minimumDistanceMeters = Number.POSITIVE_INFINITY;
          targetGroups.forEach((targetGroup) => {
            for (let index = 0; index < targetGroup.length - 1; index += 1) {
              minimumDistanceMeters = Math.min(
                minimumDistanceMeters,
                pointToSegmentMetrics(point, targetGroup[index], targetGroup[index + 1]).distanceMeters
              );
            }
          });
          return minimumDistanceMeters;
        })
        .filter((distance) => Number.isFinite(distance));
    }

    function areSpatiallyDuplicateOverlaps(left, right) {
      if (!left?.routeNames || !right?.routeNames || left.routeNames.join("\u0000") !== right.routeNames.join("\u0000")) {
        return false;
      }

      const mergeToleranceMeters = Math.max(4, thresholdMeters * 0.5);
      const leftGroups = getCoordinateGroups(left);
      const rightGroups = getCoordinateGroups(right);
      if (!leftGroups.length || !rightGroups.length) {
        return false;
      }

      const hasSimilarPolyline = (sourceGroups, targetGroups) => {
        const distances = getPolylineDistances(sourceGroups, targetGroups);
        if (distances.length < 2) {
          return false;
        }
        const averageDistanceMeters = distances.reduce((sum, distance) => sum + distance, 0) / distances.length;
        const closeVertexRatio = distances.filter((distance) => distance <= mergeToleranceMeters).length / distances.length;
        return averageDistanceMeters <= mergeToleranceMeters && closeVertexRatio >= 0.6;
      };

      return hasSimilarPolyline(leftGroups, rightGroups) && hasSimilarPolyline(rightGroups, leftGroups);
    }

    function consolidateSpatiallyDuplicateOverlaps(items) {
      const consolidated = [];
      items.forEach((item) => {
        const existing = consolidated.find((candidate) => areSpatiallyDuplicateOverlaps(candidate, item));
        if (!existing) {
          consolidated.push(item);
          return;
        }

        if (item.overlapLengthMeters > existing.overlapLengthMeters) {
          existing.coordinates = item.coordinates;
          existing.coordinateGroups = item.coordinateGroups;
          existing.rightCoordinateGroups = item.rightCoordinateGroups;
          existing.overlapLengthMeters = item.overlapLengthMeters;
          existing.averageLengthMeters = item.averageLengthMeters;
        }
        existing.matchedFragmentCount = Math.max(existing.matchedFragmentCount, item.matchedFragmentCount);
      });
      return consolidated;
    }

    return consolidateSpatiallyDuplicateOverlaps(overlaps)
      .sort((left, right) => right.overlapLengthMeters - left.overlapLengthMeters);
  }

  function summarizeLocalAnalysis(routeNames = getRoutes()) {
    const duplicatePoints = detectDuplicatePoints(30, routeNames);
    const overlappingSegments = detectOverlappingSegments(OVERLAP_DISTANCE_THRESHOLD_METERS, routeNames);
    const overlapRouteSummary = summarizeOverlapRoutes(overlappingSegments);

    return {
      analyzedAt: new Date().toISOString(),
      routeNames: Array.isArray(routeNames) ? routeNames.slice() : [],
      duplicatePointCount: duplicatePoints.length,
      overlappingSegmentCount: overlappingSegments.length,
      ...overlapRouteSummary,
      duplicatePoints,
      overlappingSegments,
    };
  }

  function buildRidershipCandidateAnalysis(routeNames = getRoutes()) {
    const routeList = Array.isArray(routeNames) && routeNames.length ? routeNames : getRoutes();
    const routeNameSet = new Set(routeList);
    const points = getOperationalPoints().filter((point) => routeNameSet.has(point.routeName));
    const thresholds = {
      maxRidership: 20,
      maxUtilizationRate: 0.03,
    };
    const candidates = [];
    let ridershipPointCount = 0;
    let missingRidershipCount = 0;

    points.forEach((point) => {
      const ridership = normalizeRidershipValue(point.ridership);
      if (ridership == null) {
        missingRidershipCount += 1;
        return;
      }

      ridershipPointCount += 1;
      const populationEstimate = estimatePointPopulation(point, 100);
      const estimatedPopulation = Math.max(1, Number(populationEstimate.estimatedPopulation) || 0);
      const utilizationRate = estimatedPopulation > 0 ? ridership / estimatedPopulation : 0;
      const boardingPerHundredResidents = utilizationRate * 100;
      const isLowUtilization = ridership <= thresholds.maxRidership || utilizationRate <= thresholds.maxUtilizationRate;

      candidates.push({
        id: point.id,
        routeName: point.routeName,
        name: point.name,
        ridership,
        estimatedPopulation,
        estimatedHouseholds: populationEstimate.estimatedHouseholds,
        utilizationRate,
        boardingPerHundredResidents,
        nearbyStopCount: populationEstimate.nearbyStopCount,
        residentialNearbyCount: populationEstimate.residentialNearbyCount,
        basisText: populationEstimate.basisText,
        isLowUtilization,
      });
    });

    candidates.sort((left, right) => {
      if (left.utilizationRate !== right.utilizationRate) {
        return left.utilizationRate - right.utilizationRate;
      }
      if (left.ridership !== right.ridership) {
        return left.ridership - right.ridership;
      }
      return right.estimatedPopulation - left.estimatedPopulation;
    });

    const lowUtilizationCandidates = candidates.filter((item) => item.isLowUtilization);
    return {
      analyzedPointCount: points.length,
      ridershipPointCount,
      missingRidershipCount,
      candidateCount: lowUtilizationCandidates.length,
      thresholds,
      candidates: lowUtilizationCandidates.slice(0, 10),
      rankedCandidates: candidates.slice(0, 10),
    };
  }

  function normalizeRidershipAnalysisOptions(options = {}) {
    const lowContributionPercent = Math.min(50, Math.max(5, Number(options.lowContributionPercent) || 20));
    const highContributionPercent = Math.min(50, Math.max(5, Number(options.highContributionPercent) || 20));
    const duplicateRadiusMeters = Math.min(100, Math.max(20, Number(options.duplicateRadiusMeters) || 40));
    const consecutiveStopCount = Math.min(5, Math.max(2, Number(options.consecutiveStopCount) || 2));

    return {
      lowContributionPercent,
      highContributionPercent,
      duplicateRadiusMeters,
      consecutiveStopCount,
      useMedianGuard: options.useMedianGuard !== false,
      discardRequiresDuplicate: options.discardRequiresDuplicate !== false,
    };
  }

  function calculateMedian(values) {
    const numbers = values
      .map((value) => Number(value))
      .filter((value) => Number.isFinite(value))
      .sort((a, b) => a - b);
    if (!numbers.length) {
      return 0;
    }
    const middle = Math.floor(numbers.length / 2);
    return numbers.length % 2 === 0 ? (numbers[middle - 1] + numbers[middle]) / 2 : numbers[middle];
  }

  function buildDuplicatePointIdSet(routeNames, duplicateRadiusMeters) {
    const duplicateGroups = detectDuplicatePoints(duplicateRadiusMeters, routeNames);
    const duplicatePointIds = new Set();
    duplicateGroups.forEach((group) => {
      group.points.forEach((point) => duplicatePointIds.add(point.id));
    });
    return duplicatePointIds;
  }

  function buildRidershipAnalysisReport(routeNames, rawOptions = {}) {
    const options = normalizeRidershipAnalysisOptions(rawOptions);
    const duplicatePointIds = buildDuplicatePointIdSet(routeNames, options.duplicateRadiusMeters);
    const routes = routeNames
      .map((routeName) => {
        const routePoints = getOperationalPoints()
          .filter((point) => point.routeName === routeName)
          .sort(comparePointsByOrder)
          .map((point) => ({
            id: point.id,
            routeName: point.routeName,
            name: point.name,
            lat: Number(point.lat),
            lng: Number(point.lng),
            ridership: normalizeRidershipValue(point.ridership),
          }))
          .filter((point) => point.ridership != null);

        const totalRidership = routePoints.reduce((sum, point) => sum + point.ridership, 0);
        const medianRidership = calculateMedian(routePoints.map((point) => point.ridership));
        const sortedByRidership = routePoints.slice().sort((a, b) => a.ridership - b.ridership);
        const rankIndexMap = new Map(sortedByRidership.map((point, index) => [point.id, index]));

        const analyzedPoints = routePoints.map((point) => {
          const rankIndex = rankIndexMap.get(point.id) || 0;
          const rankPercent = routePoints.length ? ((rankIndex + 1) / routePoints.length) * 100 : 100;
          const contributionPercent = totalRidership > 0 ? (point.ridership / totalRidership) * 100 : 0;
          const lowContribution = rankPercent <= options.lowContributionPercent;
          const highContribution = rankPercent > 100 - options.highContributionPercent;
          const lowUsage = lowContribution && (!options.useMedianGuard || point.ridership <= medianRidership);
          const highUsage = highContribution && point.ridership >= medianRidership;

          return {
            ...point,
            rankPercent,
            contributionPercent,
            lowContribution,
            highContribution,
            lowUsage,
            highUsage,
            duplicateNearby: duplicatePointIds.has(point.id),
            discardCandidate: false,
            partOfConsecutiveLowRun: false,
          };
        });

        let currentRun = [];
        const flushRun = () => {
          if (currentRun.length >= options.consecutiveStopCount) {
            currentRun.forEach((item) => {
              item.partOfConsecutiveLowRun = true;
            });
          }
          currentRun = [];
        };

        analyzedPoints.forEach((point) => {
          if (point.lowUsage) {
            currentRun.push(point);
          } else {
            flushRun();
          }
        });
        flushRun();

        analyzedPoints.forEach((point) => {
          point.discardCandidate = point.lowUsage && (
            point.partOfConsecutiveLowRun || (!options.discardRequiresDuplicate || point.duplicateNearby)
          );
        });

        return {
          routeName,
          pointCount: routePoints.length,
          totalRidership,
          medianRidership,
          points: analyzedPoints,
        };
      })
      .filter((route) => route.pointCount > 0);

    const allPoints = routes.flatMap((route) => route.points);
    const lowUsageLowContribution = allPoints.filter((point) => point.lowUsage);
    const discardCandidates = allPoints.filter((point) => point.discardCandidate);
    const highUsageHighContribution = allPoints.filter((point) => point.highUsage);

    return {
      id: `ridership-analysis-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      routeNames: routeNames.slice(),
      options,
      routes,
      summary: {
        routeCount: routes.length,
        analyzedStopCount: allPoints.length,
        lowUsageLowContributionCount: lowUsageLowContribution.length,
        discardCandidateCount: discardCandidates.length,
        highUsageHighContributionCount: highUsageHighContribution.length,
      },
      lowUsageLowContribution,
      discardCandidates,
      highUsageHighContribution,
    };
  }

  function getRidershipAnalysisCategoryItems(report, categoryKey) {
    if (!report) {
      return [];
    }
    if (categoryKey === "discard") {
      return report.discardCandidates || [];
    }
    if (categoryKey === "high") {
      return report.highUsageHighContribution || [];
    }
    return report.lowUsageLowContribution || [];
  }

  function getRidershipCategoryMeta(categoryKey) {
    if (categoryKey === "discard") {
      return {
        label: "폐기 검토 후보",
        color: "#d9485f",
      };
    }
    if (categoryKey === "high") {
      return {
        label: "고이용 고기여",
        color: "#138a5b",
      };
    }
    return {
      label: "저이용 저기여",
      color: "#d78612",
    };
  }

  function showRidershipAnalysisCategoryOnMap(report, categoryKey) {
    clearRidershipFocusOverlays();
    if (!mapReady || !report) {
      return;
    }

    const items = getRidershipAnalysisCategoryItems(report, categoryKey);
    const meta = getRidershipCategoryMeta(categoryKey);
    if (!items.length) {
      setStatus(`${meta.label}에 해당하는 정류장이 없습니다.`, true);
      return;
    }

    const bounds = new window.kakao.maps.LatLngBounds();
    items.forEach((item) => {
      const position = new window.kakao.maps.LatLng(item.lat, item.lng);
      const marker = new window.kakao.maps.Marker({
        map,
        position,
        title: `${meta.label} ${item.routeName} / ${item.name}`,
        image: createMarkerImage(meta.color, true),
      });
      const infoWindow = new window.kakao.maps.InfoWindow({
        content: `
          <div style="display:inline-block;padding:8px 10px;font-size:12px;line-height:1.5;white-space:nowrap;">
            <strong>${escapeHtml(meta.label)}</strong><br>
            ${escapeHtml(item.routeName)} / ${escapeHtml(item.name)}<br>
            탑승객 ${escapeHtml(String(item.ridership))}명<br>
            노선 내 비중 ${escapeHtml(item.contributionPercent.toFixed(2))}%<br>
            하위 순위 ${escapeHtml(item.rankPercent.toFixed(1))}%
          </div>
        `,
      });
      window.kakao.maps.event.addListener(marker, "click", () => {
        ridershipFocusInfoWindows.forEach((entry) => entry.close());
        infoWindow.open(map, marker);
      });
      ridershipFocusMarkers.push(marker);
      ridershipFocusInfoWindows.push(infoWindow);
      bounds.extend(position);
    });

    if (!bounds.isEmpty()) {
      map.setBounds(bounds, 40, 40, 40, 40);
    }
    setStatus(`${meta.label} ${items.length}개 정류장을 지도에 표시했습니다.`, false);
  }

  function clearRidershipAnalysisMapFocus() {
    clearRidershipFocusOverlays();
    setStatus("탑승객 분석 정류장 강조를 해제했습니다.", false);
  }

  function buildRidershipSettingsWindowHtml(groupKey, groupLabel, defaults) {
    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(groupLabel)} 탑승객 분석</title>
  <style>
    :root { color-scheme: light; --bg:#f3f7fc; --card:#ffffff; --line:#d7e1ee; --text:#172033; --muted:#607088; --accent:#1f6feb; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; background:linear-gradient(180deg,#f9fbff 0%,#eef4fb 100%); color:var(--text); font:14px/1.5 "Segoe UI","Malgun Gothic",sans-serif; }
    .wrap { max-width:840px; margin:0 auto; display:grid; gap:16px; }
    .card { padding:18px; border:1px solid var(--line); border-radius:18px; background:var(--card); box-shadow:0 12px 28px rgba(16,24,40,.06); }
    h1 { margin:0 0 8px; font-size:28px; }
    p { margin:0; color:var(--muted); }
    .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; margin-top:14px; }
    label { display:grid; gap:6px; font-weight:600; }
    input[type="number"], input[type="date"] { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:10px; font:inherit; }
    .check { display:flex; align-items:center; gap:8px; font-weight:600; }
    .actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:16px; }
    button { padding:11px 16px; border:1px solid var(--line); border-radius:999px; background:#fff; color:var(--text); font:inherit; cursor:pointer; }
    .primary { border-color:#bcd3ff; background:#eaf2ff; color:var(--accent); font-weight:700; }
    .note { font-size:12px; color:var(--muted); margin-top:10px; }
    @media (max-width: 720px) { body { padding:16px; } .grid { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>${escapeHtml(groupLabel)} 탑승객 분석</h1>
      <p>탑승객 기준과 중복/연속 조건을 직접 정한 뒤 최적화 분석을 실행합니다.</p>
    </div>
    <form id="ridership-analysis-form" class="card">
      <div class="grid">
        <label>저기여 하위 기준 (%)
          <input name="lowContributionPercent" type="number" min="5" max="50" value="${escapeHtml(String(defaults.lowContributionPercent))}">
        </label>
        <label>고기여 상위 기준 (%)
          <input name="highContributionPercent" type="number" min="5" max="50" value="${escapeHtml(String(defaults.highContributionPercent))}">
        </label>
        <label>중복 반경 (m)
          <input name="duplicateRadiusMeters" type="number" min="20" max="100" value="${escapeHtml(String(defaults.duplicateRadiusMeters))}">
        </label>
        <label>연속 저수요 기준 (정류장 수)
          <input name="consecutiveStopCount" type="number" min="2" max="5" value="${escapeHtml(String(defaults.consecutiveStopCount))}">
        </label>
      </div>
      <div class="grid">
        <label class="check"><input name="useMedianGuard" type="checkbox" ${defaults.useMedianGuard ? "checked" : ""}>노선 중앙값 이하일 때만 저이용으로 인정</label>
        <label class="check"><input name="discardRequiresDuplicate" type="checkbox" ${defaults.discardRequiresDuplicate ? "checked" : ""}>폐기 검토 후보는 중복 조건 필수</label>
      </div>
      <div class="actions">
        <button class="primary" type="submit">최적화 분석 실행</button>
        <button type="button" id="close-window-button">닫기</button>
      </div>
      <div class="note">현재 그룹: ${escapeHtml(groupLabel)} / 결과는 새 창으로 열리고, 결과 창 버튼으로 메인 지도에 정류장만 강조 표시할 수 있습니다.</div>
    </form>
  </div>
  <script>
    const form = document.getElementById("ridership-analysis-form");
    const closeButton = document.getElementById("close-window-button");
    closeButton.addEventListener("click", () => window.close());
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const options = {
        lowContributionPercent: Number(data.get("lowContributionPercent")),
        highContributionPercent: Number(data.get("highContributionPercent")),
        duplicateRadiusMeters: Number(data.get("duplicateRadiusMeters")),
        consecutiveStopCount: Number(data.get("consecutiveStopCount")),
        useMedianGuard: data.get("useMedianGuard") === "on",
        discardRequiresDuplicate: data.get("discardRequiresDuplicate") === "on",
      };
      if (window.opener && window.opener.__wonderLinxRidership) {
        window.opener.__wonderLinxRidership.run(${JSON.stringify(groupKey)}, options);
      }
    });
  </script>
</body>
</html>`;
  }

  function buildRidershipResultsRows(items) {
    return items.slice(0, 60).map((item) => `
      <tr>
        <td>${escapeHtml(item.routeName)}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(String(item.ridership))}</td>
        <td>${escapeHtml(item.contributionPercent.toFixed(2))}%</td>
        <td>${escapeHtml(item.rankPercent.toFixed(1))}%</td>
        <td>${item.duplicateNearby ? "중복" : "-"}</td>
        <td>${item.partOfConsecutiveLowRun ? "연속" : "-"}</td>
      </tr>
    `).join("");
  }

  function buildRidershipResultsWindowHtml(report) {
    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>탑승객 분석 결과</title>
  <style>
    :root { color-scheme: light; --bg:#f4f7fb; --card:#ffffff; --line:#d8e1ec; --text:#172033; --muted:#64758d; --warn:#b26a00; --danger:#c24157; --good:#117a55; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; background:linear-gradient(180deg,#fbfdff 0%,#eef3f9 100%); color:var(--text); font:14px/1.5 "Segoe UI","Malgun Gothic",sans-serif; }
    .wrap { max-width:1280px; margin:0 auto; display:grid; gap:16px; }
    .hero, .card { padding:18px; border:1px solid var(--line); border-radius:18px; background:var(--card); box-shadow:0 12px 28px rgba(16,24,40,.06); }
    .hero h1 { margin:0 0 6px; font-size:28px; }
    .hero p { margin:0; color:var(--muted); }
    .cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
    .stat strong { display:block; font-size:30px; }
    .stat p { margin:4px 0 0; color:var(--muted); }
    .actions { display:flex; gap:10px; flex-wrap:wrap; }
    button { padding:10px 14px; border:1px solid var(--line); border-radius:999px; background:#fff; color:var(--text); font:inherit; cursor:pointer; }
    .warn { background:#fff4dd; color:var(--warn); border-color:#efd6a8; }
    .danger { background:#ffe9ee; color:var(--danger); border-color:#efc0ca; }
    .good { background:#e8f8f0; color:var(--good); border-color:#bfe5d2; }
    table { width:100%; border-collapse:collapse; font-size:13px; }
    th, td { padding:10px 12px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }
    thead th { background:#f8fbff; position:sticky; top:0; }
    .table-wrap { max-height:360px; overflow:auto; border:1px solid var(--line); border-radius:14px; }
    .grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
    h2 { margin:0 0 10px; font-size:18px; }
    .meta { color:var(--muted); font-size:12px; }
    @media (max-width: 900px) { body { padding:16px; } .cards, .grid { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>탑승객 분석 결과</h1>
      <p>노선 ${escapeHtml(String(report.summary.routeCount))}개 / 정류장 ${escapeHtml(String(report.summary.analyzedStopCount))}개 분석</p>
      <p class="meta">생성 시각: ${escapeHtml(new Date(report.generatedAt).toLocaleString("ko-KR"))}</p>
    </div>
    <div class="cards">
      <div class="card stat"><strong>${escapeHtml(String(report.summary.lowUsageLowContributionCount))}</strong><p>저이용 저기여 후보</p></div>
      <div class="card stat"><strong>${escapeHtml(String(report.summary.discardCandidateCount))}</strong><p>폐기 검토 후보</p></div>
      <div class="card stat"><strong>${escapeHtml(String(report.summary.highUsageHighContributionCount))}</strong><p>고이용 고기여 정류장</p></div>
    </div>
    <div class="card">
      <h2>지도 보기</h2>
      <div class="actions">
        <button class="warn" type="button" data-map-category="low">저이용 저기여 보기</button>
        <button class="danger" type="button" data-map-category="discard">폐기 검토 후보 보기</button>
        <button class="good" type="button" data-map-category="high">고이용 고기여 보기</button>
        <button type="button" id="clear-map-focus-button">지도 강조 해제</button>
      </div>
    </div>
    <div class="grid">
      <div class="card">
        <h2>저이용 저기여</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>노선</th><th>정류장</th><th>탑승객</th><th>비중</th><th>하위순위</th><th>중복</th><th>연속</th></tr></thead>
            <tbody>${buildRidershipResultsRows(report.lowUsageLowContribution) || "<tr><td colspan=\"7\">없음</td></tr>"}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <h2>폐기 검토 후보</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>노선</th><th>정류장</th><th>탑승객</th><th>비중</th><th>하위순위</th><th>중복</th><th>연속</th></tr></thead>
            <tbody>${buildRidershipResultsRows(report.discardCandidates) || "<tr><td colspan=\"7\">없음</td></tr>"}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <h2>고이용 고기여</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>노선</th><th>정류장</th><th>탑승객</th><th>비중</th><th>하위순위</th><th>중복</th><th>연속</th></tr></thead>
            <tbody>${buildRidershipResultsRows(report.highUsageHighContribution) || "<tr><td colspan=\"7\">없음</td></tr>"}</tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
  <script>
    document.querySelectorAll("[data-map-category]").forEach((button) => {
      button.addEventListener("click", () => {
        if (window.opener && window.opener.__wonderLinxRidership) {
          window.opener.__wonderLinxRidership.showMap(${JSON.stringify(report.id)}, button.dataset.mapCategory);
        }
      });
    });
    document.getElementById("clear-map-focus-button").addEventListener("click", () => {
      if (window.opener && window.opener.__wonderLinxRidership) {
        window.opener.__wonderLinxRidership.clearMap();
      }
    });
  </script>
</body>
</html>`;
  }

  function openRidershipAnalysisSettingsWindow(groupKey) {
    const defaults = normalizeRidershipAnalysisOptions();
    const groupLabel = getRouteGroupLabel(groupKey);
    const settingsWindow = window.open("", `ridership-analysis-settings-${groupKey}`, "width=920,height=760,resizable=yes,scrollbars=yes");
    if (!settingsWindow) {
      setStatus("팝업이 차단되었습니다. 탑승객 분석 설정 창을 허용해 주세요.", true);
      return;
    }
    settingsWindow.document.open();
    settingsWindow.document.write(buildRidershipSettingsWindowHtml(groupKey, groupLabel, defaults));
    settingsWindow.document.close();
    settingsWindow.focus();
  }

  function openRidershipResultsWindow(report) {
    const resultsWindow = window.open("", "ridership-analysis-results", "width=1520,height=980,resizable=yes,scrollbars=yes");
    if (!resultsWindow) {
      setStatus("팝업이 차단되었습니다. 탑승객 분석 결과 창을 허용해 주세요.", true);
      return false;
    }
    ridershipResultsWindowRef = resultsWindow;
    resultsWindow.document.open();
    resultsWindow.document.write(buildRidershipResultsWindowHtml(report));
    resultsWindow.document.close();
    resultsWindow.focus();
    return true;
  }

  function runRidershipGroupAnalysis(groupKey, options = {}) {
    const routeNames = getRouteNamesByGroup(groupKey);
    if (!routeNames.length) {
      setStatus("탑승객 분석을 할 노선이 없습니다.", true);
      return null;
    }
    const report = buildRidershipAnalysisReport(routeNames, options);
    latestRidershipAnalysisReport = report;
    openRidershipResultsWindow(report);
    return report;
  }

  function formatDateTimeLocalValue(date) {
    const current = date instanceof Date ? date : new Date(date);
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, "0");
    const day = String(current.getDate()).padStart(2, "0");
    const hour = String(current.getHours()).padStart(2, "0");
    const minute = String(current.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hour}:${minute}`;
  }

  function formatKakaoDepartureTimeValue(date) {
    const current = date instanceof Date ? date : new Date(date);
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, "0");
    const day = String(current.getDate()).padStart(2, "0");
    const hour = String(current.getHours()).padStart(2, "0");
    const minute = String(current.getMinutes()).padStart(2, "0");
    return `${year}${month}${day}${hour}${minute}`;
  }

  function formatSimulationDurationLabel(seconds) {
    const normalized = Math.max(0, Math.round(Number(seconds || 0)));
    const hours = Math.floor(normalized / 3600);
    const minutes = Math.floor((normalized % 3600) / 60);
    const remainingSeconds = normalized % 60;
    if (hours > 0) {
      return `${hours}시간 ${minutes}분 ${remainingSeconds}초`;
    }
    if (minutes > 0) {
      return `${minutes}분 ${remainingSeconds}초`;
    }
    return `${remainingSeconds}초`;
  }

  function normalizeStopDwellSeconds(value) {
    if (value == null || (typeof value === "string" && value.trim() === "")) {
      return RESEARCH_BASE_DWELL_SECONDS;
    }
    const seconds = Number(value);
    if (!["number", "string"].includes(typeof value) || !Number.isFinite(seconds) || seconds < 0) {
      throw new Error("정류장별 기본 대기시간은 0 이상의 숫자(초)로 입력하세요.");
    }
    return seconds;
  }

  function normalizeRouteTimeSimulationOptions(value = {}) {
    const current = value && typeof value === "object" ? value : {};
    const requestedPathMode = String(current.pathMode || "").trim().toLowerCase();
    const pathMode = requestedPathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN
      ? ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN
      : ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO;
    const startHour = Number.isFinite(Number(current.startHour))
      ? Math.min(23, Math.max(0, Math.round(Number(current.startHour))))
      : 6;
    const endHour = Number.isFinite(Number(current.endHour))
      ? Math.min(23, Math.max(0, Math.round(Number(current.endHour))))
      : 22;
    const intervalMinutes = Number.isFinite(Number(current.intervalMinutes))
      ? Math.min(240, Math.max(15, Math.round(Number(current.intervalMinutes))))
      : 60;
    const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(current.selectedDate || "").trim())
      ? String(current.selectedDate).trim()
      : formatDateInputValue(new Date());
    const busDelayPercent = Number.isFinite(Number(current.busDelayPercent))
      ? Math.min(30, Math.max(0, Number(current.busDelayPercent)))
      : DEFAULT_BUS_DELAY_PERCENT;

    return {
      pathMode,
      selectedRouteNames: Array.isArray(current.selectedRouteNames)
        ? current.selectedRouteNames.map((item) => String(item || "").trim()).filter(Boolean)
        : [],
      selectedDate,
      startHour,
      endHour: Math.max(startHour, endHour),
      intervalMinutes,
      busDelayPercent: Math.round(busDelayPercent * 10) / 10,
      stopDwellSeconds: normalizeStopDwellSeconds(current.stopDwellSeconds),
    };
  }

  function formatDateInputValue(date) {
    const current = date instanceof Date ? date : new Date(date);
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, "0");
    const day = String(current.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getSimulationDayType(dateValue) {
    const current = /^\d{4}-\d{2}-\d{2}$/.test(String(dateValue || "").trim())
      ? new Date(`${String(dateValue).trim()}T00:00:00`)
      : new Date();
    const day = current.getDay();
    if (day === 0) {
      return { key: "sunday", label: "일요일" };
    }
    if (day === 6) {
      return { key: "saturday", label: "토요일" };
    }
    return { key: "weekday", label: "평일" };
  }

  function detectRegionFromCoordinates(coordinates) {
    const valid = (Array.isArray(coordinates) ? coordinates : []).filter((item) => (
      Number.isFinite(Number(item?.lat)) && Number.isFinite(Number(item?.lng))
    ));
    if (!valid.length) {
      return "서울";
    }
    const center = valid.reduce((sum, item) => ({
      lat: sum.lat + Number(item.lat),
      lng: sum.lng + Number(item.lng),
    }), { lat: 0, lng: 0 });
    const centerLat = center.lat / valid.length;
    const centerLng = center.lng / valid.length;
    const matched = REGION_DETECTION_RULES.find((rule) => (
      centerLat >= rule.minLat
      && centerLat <= rule.maxLat
      && centerLng >= rule.minLng
      && centerLng <= rule.maxLng
    ));
    return matched?.name || "서울";
  }

  function getRegionAverageSpeedKmh(regionName, dayTypeKey) {
    const region = REGION_AVERAGE_SPEED_KMH[regionName] || REGION_AVERAGE_SPEED_KMH["서울"];
    return Number(region?.[dayTypeKey] || region?.weekday || 13.9);
  }

  function getRouteCoordinatesForRegionDetection(routeName) {
    const points = getPointsInRoute(routeName).map((point) => ({ lat: Number(point.lat), lng: Number(point.lng) }));
    if (points.length) {
      return points;
    }
    const coordinates = [];
    getPathsInRoute(routeName).forEach((pathItem) => {
      appendUniqueCoordinates(coordinates, Array.isArray(pathItem.coordinates) ? pathItem.coordinates : []);
    });
    return coordinates;
  }

  function getRouteRidershipProfile(routeName) {
    const points = getOperationalPointsInRoute(routeName);
    const normalized = points.map((point, index) => ({
      point,
      index,
      ridership: normalizeRidershipValue(point.ridership),
    }));
    const valid = normalized.filter((item) => item.ridership != null);
    const totalRidership = valid.reduce((sum, item) => sum + Number(item.ridership || 0), 0);
    return {
      points,
      totalRidership,
      ridershipStopCount: valid.length,
    };
  }

  function getRidershipDwellWeight(ridership, totalRidership) {
    if (!Number.isFinite(Number(ridership)) || !Number.isFinite(Number(totalRidership)) || totalRidership <= 0) {
      return 1;
    }
    const share = Number(ridership) / Number(totalRidership);
    if (share >= 0.15) {
      return 1.35;
    }
    if (share >= 0.08) {
      return 1.2;
    }
    if (share >= 0.04) {
      return 1.08;
    }
    if (share <= 0.015) {
      return 0.9;
    }
    return 1;
  }

  function buildRouteResearchProfile(routeName, distanceMeters, options = {}) {
    const baseDwellSeconds = normalizeStopDwellSeconds(options.stopDwellSeconds);
    const ridershipProfile = getRouteRidershipProfile(routeName);
    const virtualStopCount = getPointsInRoute(routeName).filter((point) => isVirtualRoutingPoint(point)).length;
    const dayType = getSimulationDayType(options.selectedDate);
    const region = detectRegionFromCoordinates(getRouteCoordinatesForRegionDetection(routeName));
    const regionAverageSpeedKmh = getRegionAverageSpeedKmh(region, dayType.key);
    const regionalDriveSeconds = regionAverageSpeedKmh > 0 && Number(distanceMeters || 0) > 0
      ? (Number(distanceMeters) / 1000 / regionAverageSpeedKmh) * 3600
      : 0;
    const lastOperationalIndex = Math.max(-1, ridershipProfile.points.length - 1);
    const stopDetails = ridershipProfile.points.map((point, index) => {
      const ridership = normalizeRidershipValue(point.ridership);
      const dwellWeight = getRidershipDwellWeight(ridership, ridershipProfile.totalRidership);
      const dwellSeconds = index === lastOperationalIndex
        ? 0
        : Math.round(baseDwellSeconds * dwellWeight);
      const sharePercent = ridershipProfile.totalRidership > 0 && ridership != null
        ? (ridership / ridershipProfile.totalRidership) * 100
        : null;
      return {
        name: point.name,
        routeStopIndex: index,
        ridership,
        sharePercent,
        dwellWeight,
        dwellSeconds,
        isTerminal: index === lastOperationalIndex,
      };
    });
    return {
      pathMode: options.pathMode || ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN,
      selectedDate: options.selectedDate || formatDateInputValue(new Date()),
      dayTypeLabel: dayType.label,
      region,
      regionAverageSpeedKmh,
      regionalDriveSeconds: Math.round(regionalDriveSeconds),
      busDelayPercent: Number.isFinite(Number(options.busDelayPercent))
        ? Number(options.busDelayPercent)
        : DEFAULT_BUS_DELAY_PERCENT,
      baseDwellSeconds,
      ridershipStopCount: ridershipProfile.ridershipStopCount,
      virtualStopCount,
      totalRidership: ridershipProfile.totalRidership,
      totalDwellSeconds: stopDetails.reduce((sum, item) => sum + Number(item.dwellSeconds || 0), 0),
      stopDetails,
    };
  }

  function getRouteSimulationCandidates(groupKey) {
    return getRouteNamesByGroup(groupKey)
      .map((routeName) => {
        const points = getPointsInRoute(routeName);
        const hasDrawnPath = buildRouteSimulationAnchorCoordinates(routeName).length >= 2;
        const operationalPoints = points.filter((point) => !isVirtualRoutingPoint(point));
        return {
          routeName,
          stopCount: operationalPoints.length,
          chunkCount: points.length >= 2
            ? Math.max(1, 1 + Math.ceil(Math.max(0, points.length - ROUTE_TIME_SIMULATION_BASE_STOP_COUNT) / Math.max(1, ROUTE_TIME_SIMULATION_BASE_STOP_COUNT - 1)))
            : 0,
          disabled: points.length < 2 || operationalPoints.length < 2 || !hasDrawnPath,
          disabledReason: !hasDrawnPath ? " / 지도 경로 없음" : "",
        };
      });
  }

  function buildRouteTimeSimulationSettingsWindowHtml(groupKey, groupLabel, routeItems, defaults) {
    const stopDwellInputValue = String(normalizeStopDwellSeconds(defaults.stopDwellSeconds));
    const routeItemsHtml = routeItems.map((item) => `
      <label class="route-item${item.disabled ? " is-disabled" : ""}">
        <input name="routeNames" type="checkbox" value="${escapeHtml(item.routeName)}" ${item.disabled ? "disabled" : "checked"}>
        <span>
          <strong>${escapeHtml(item.routeName)}</strong>
          <small>정류장 ${escapeHtml(String(item.stopCount))}개 / 예상 청크 ${escapeHtml(String(item.chunkCount))}개${item.disabled ? ` / 시뮬레이션 불가${escapeHtml(item.disabledReason || "")}` : ""}</small>
        </span>
      </label>
    `).join("");

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(groupLabel)} 운행시간 시뮬레이션</title>
  <style>
    :root { color-scheme: light; --bg:#f3f7fc; --card:#ffffff; --line:#d7e1ee; --text:#172033; --muted:#607088; --accent:#1f6feb; --soft:#eef4ff; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; background:linear-gradient(180deg,#f9fbff 0%,#eef4fb 100%); color:var(--text); font:14px/1.5 "Segoe UI","Malgun Gothic",sans-serif; }
    .wrap { max-width:960px; margin:0 auto; display:grid; gap:16px; }
    .card { padding:18px; border:1px solid var(--line); border-radius:18px; background:var(--card); box-shadow:0 12px 28px rgba(16,24,40,.06); }
    h1 { margin:0 0 8px; font-size:28px; }
    h2 { margin:0 0 12px; font-size:18px; }
    p { margin:0; color:var(--muted); }
    .grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
    label.field { display:grid; gap:6px; font-weight:600; }
    input[type="number"], input[readonly] { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:10px; font:inherit; background:#fff; color:var(--text); }
    input[readonly] { background:#f8fbff; }
    .route-actions { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px; }
    .route-items { display:grid; gap:10px; max-height:360px; overflow:auto; padding-right:4px; }
    .route-item { display:flex; align-items:flex-start; gap:10px; padding:12px 14px; border:1px solid var(--line); border-radius:14px; background:#fcfdff; }
    .route-item strong { display:block; }
    .route-item small { color:var(--muted); }
    .route-item.is-disabled { opacity:.55; background:#f5f7fa; }
    .actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:16px; }
    button { padding:11px 16px; border:1px solid var(--line); border-radius:999px; background:#fff; color:var(--text); font:inherit; cursor:pointer; }
    .primary { border-color:#bcd3ff; background:#eaf2ff; color:var(--accent); font-weight:700; }
    .note { font-size:12px; color:var(--muted); margin-top:10px; }
    .log-box { margin-top:16px; border:1px solid var(--line); border-radius:14px; background:#f8fbff; padding:12px; min-height:120px; max-height:220px; overflow:auto; font:12px/1.5 Consolas,"Malgun Gothic",monospace; white-space:pre-wrap; }
    .log-line { color:var(--text); }
    .log-line.error { color:#b42318; }
    code { background:var(--soft); padding:2px 6px; border-radius:8px; }
    @media (max-width: 720px) { body { padding:16px; } .grid { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>${escapeHtml(groupLabel)} 운행시간 시뮬레이션</h1>
      <p>카카오 미래 길찾기로 시간대별 예상 주행시간을 계산합니다.</p>
    </div>
    <form id="route-time-simulation-form" class="card">
      <div class="card" style="padding:0; border:none; box-shadow:none; background:transparent;">
        <h2>노선 선택</h2>
        <div class="route-actions">
          <button type="button" id="select-all-routes-button">전체선택</button>
          <button type="button" id="clear-all-routes-button">전체해제</button>
        </div>
        <div class="route-items">${routeItemsHtml || "<p>선택 가능한 노선이 없습니다.</p>"}</div>
      </div>
      <div class="grid" style="margin-top:14px;">
        <label class="field">운행 날짜
          <input name="selectedDate" type="date" value="${escapeHtml(String(defaults.selectedDate || formatDateInputValue(new Date())))}">
        </label>
      </div>
      <div class="grid" style="margin-top:14px; grid-template-columns:repeat(3,minmax(0,1fr));">
        <label class="field">시작 시각(시)
          <input name="startHour" type="number" min="0" max="23" step="1" value="${escapeHtml(String(defaults.startHour))}">
        </label>
        <label class="field">종료 시각(시)
          <input name="endHour" type="number" min="0" max="23" step="1" value="${escapeHtml(String(defaults.endHour))}">
        </label>
        <label class="field">시뮬레이션 간격(분)
          <input name="intervalMinutes" type="number" min="15" max="240" step="15" value="${escapeHtml(String(defaults.intervalMinutes))}">
        </label>
      </div>
      <div class="grid" style="margin-top:14px;">
        <label class="field">경로 적용 방식
          <input type="text" value="카카오 미래 길찾기 경로" readonly>
        </label>
        <label class="field">버스지체보정률(%)
          <input name="busDelayPercent" type="number" min="0" max="30" step="0.5" value="${escapeHtml(String(defaults.busDelayPercent ?? DEFAULT_BUS_DELAY_PERCENT))}">
        </label>
      </div>
      <div class="grid" style="margin-top:14px;">
        <label class="field">정류장별 기본 대기시간(초)
          <input name="stopDwellSeconds" type="number" min="0" step="any" value="${escapeHtml(stopDwellInputValue)}" placeholder="미입력 시 기본값 ${RESEARCH_BASE_DWELL_SECONDS}초">
        </label>
      </div>
      <div class="note">비워두면 기본 ${RESEARCH_BASE_DWELL_SECONDS}초, 숫자를 입력하면 해당 초를 기준으로 계산합니다. 0초도 적용됩니다. 기존 승객 비중 가중치를 적용해 초 단위로 반올림하며, 마지막 정류장과 경로유도점에는 대기시간을 추가하지 않습니다.</div>
      <div class="actions">
        <button class="primary" type="submit">시뮬레이션 실행</button>
        <button type="button" id="close-window-button">닫기</button>
      </div>
      <div id="route-time-log" class="log-box"></div>
    </form>
  </div>
  <script>
    const hostWindow = window.opener || window.parent;
    const form = document.getElementById("route-time-simulation-form");
    const closeButton = document.getElementById("close-window-button");
    const selectAllButton = document.getElementById("select-all-routes-button");
    const clearAllButton = document.getElementById("clear-all-routes-button");
    const routeCheckboxes = Array.from(document.querySelectorAll('input[name="routeNames"]'));
    const logBox = document.getElementById("route-time-log");

    function appendLog(message, isError = false, replace = false) {
      if (!logBox) {
        return;
      }
      if (replace) {
        logBox.innerHTML = "";
      }
      const line = document.createElement("div");
      line.className = "log-line" + (isError ? " error" : "");
      line.textContent = "[" + new Date().toLocaleTimeString("ko-KR", { hour12: false }) + "] " + message;
      logBox.appendChild(line);
      logBox.scrollTop = logBox.scrollHeight;
    }

    window.__setRouteTimeLog = appendLog;
    window.__wonderLinxRouteTime = {
      showResults(reportId) {
        if (hostWindow && hostWindow.__wonderLinxRouteTime) {
          hostWindow.__wonderLinxRouteTime.showResults(reportId);
        }
      },
    };
    appendLog("운행시간 시뮬레이션 설정을 준비했습니다.", false, true);

    function setRoutesChecked(checked) {
      routeCheckboxes.forEach((checkbox) => {
        if (!checkbox.disabled) {
          checkbox.checked = checked;
        }
      });
    }

    selectAllButton?.addEventListener("click", () => setRoutesChecked(true));
    clearAllButton?.addEventListener("click", () => setRoutesChecked(false));
    closeButton?.addEventListener("click", () => {
      if (window.frameElement && hostWindow?.__wonderLinxRouteTime?.closeInlineWindow) {
        hostWindow.__wonderLinxRouteTime.closeInlineWindow();
      } else {
        window.close();
      }
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const selectedRouteNames = routeCheckboxes
        .filter((checkbox) => checkbox.checked && !checkbox.disabled)
        .map((checkbox) => checkbox.value);
      const options = {
        selectedRouteNames,
        pathMode: ${JSON.stringify(ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO)},
        selectedDate: String(data.get("selectedDate") || ""),
        startHour: Number(data.get("startHour")),
        endHour: Number(data.get("endHour")),
        intervalMinutes: Number(data.get("intervalMinutes") || 60),
        busDelayPercent: Number(data.get("busDelayPercent") || ${DEFAULT_BUS_DELAY_PERCENT}),
        stopDwellSeconds: data.get("stopDwellSeconds"),
      };
      appendLog("시뮬레이션 실행을 요청했습니다.");
      if (hostWindow?.__wonderLinxRouteTime?.startFromSettings) {
        hostWindow.__wonderLinxRouteTime.startFromSettings(${JSON.stringify(groupKey)}, options);
      } else {
        appendLog("메인 창과 연결되지 않아 시뮬레이션을 시작할 수 없습니다.", true);
      }
    });
  </script>
</body>
</html>`;
  }

  function buildSimulationDepartureSlots(options) {
    const slots = [];
    const base = options.selectedDate ? new Date(`${options.selectedDate}T00:00:00`) : new Date();
    base.setSeconds(0, 0);
    let current = new Date(base.getFullYear(), base.getMonth(), base.getDate(), options.startHour, 0, 0, 0);
    let end = new Date(base.getFullYear(), base.getMonth(), base.getDate(), options.endHour, 0, 0, 0);
    if (end < current) {
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
    }
    while (current <= end) {
      slots.push({
        label: `${String(current.getHours()).padStart(2, "0")}:${String(current.getMinutes()).padStart(2, "0")}`,
        departureTime: formatKakaoDepartureTimeValue(current),
      });
      current = new Date(current.getTime() + options.intervalMinutes * 60 * 1000);
    }
    return slots;
  }

  function buildRouteSimulationAnchorCoordinates(routeName) {
    const coordinates = [];
    getPathsInRoute(routeName).forEach((pathItem) => {
      appendUniqueCoordinates(coordinates, Array.isArray(pathItem.coordinates) ? pathItem.coordinates : []);
    });
    return coordinates;
  }

  function buildOriginalChunkPathGroups(routeCoordinates, stops) {
    if (!Array.isArray(routeCoordinates) || routeCoordinates.length < 2) {
      return [];
    }
    const normalizedStops = (Array.isArray(stops) ? stops : [])
      .map((stop) => ({
        ...stop,
        lat: Number.isFinite(stop?.originalLat) ? Number(stop.originalLat) : Number(stop?.lat),
        lng: Number.isFinite(stop?.originalLng) ? Number(stop.originalLng) : Number(stop?.lng),
      }))
      .filter((stop) => Number.isFinite(stop?.lat) && Number.isFinite(stop?.lng));
    if (normalizedStops.length < 2) {
      return [];
    }

    const groups = [];
    let searchIndex = 0;
    for (let index = 0; index < normalizedStops.length - 1; index += 1) {
      const startStop = normalizedStops[index];
      const endStop = normalizedStops[index + 1];
      const forwardSlice = sliceCoordinatesBetweenPointsForward(routeCoordinates, startStop, endStop, searchIndex, 280);
      if (forwardSlice.coordinates.length >= 2) {
        groups.push(forwardSlice.coordinates);
        searchIndex = Math.max(searchIndex, forwardSlice.endIndex);
        continue;
      }
      const slicedCoordinates = sliceCoordinatesBetweenPoints(routeCoordinates, startStop, endStop, 220);
      if (slicedCoordinates.length >= 2) {
        groups.push(slicedCoordinates);
      }
    }
    return groups;
  }

  function buildOriginalSimulationChunkGroups(routeCoordinates, chunks, allowApproximate = true) {
    const itinerary = [];
    const ranges = chunks.map((chunk) => {
      const points = getSimulationSectionBaseStops(chunk.stops);
      const overlaps = isSameSimulationStop(itinerary.at(-1), points[0]);
      const start = overlaps ? itinerary.length - 1 : itinerary.length;
      itinerary.push(...points.slice(overlaps ? 1 : 0));
      return { points, start };
    });
    try {
      // Match the full itinerary first so a repeated road is assigned to the right pass.
      const match = matchDrawnRoutePath(routeCoordinates, itinerary.map((stop) => ({
        lat: stop.originalLat ?? stop.lat,
        lng: stop.originalLng ?? stop.lng,
      })));
      return ranges.map(({ points, start }) => match.groups.slice(start, start + Math.max(0, points.length - 1)));
    } catch (_error) {
      return ranges.map(({ points }) => allowApproximate ? buildOriginalChunkPathGroups(routeCoordinates, points) : []);
    }
  }

  function buildSimulationRouteReference(groups = []) {
    return {
      coordinates: flattenCoordinateGroups(groups),
      legs: groups,
      originLegMeters: measureCoordinatePathDistance(groups[0] || []),
      destinationLegMeters: measureCoordinatePathDistance(groups.at(-1) || []),
    };
  }

  function snapPointToRoutePathCoordinate(routeName, point) {
    const anchorCoordinates = buildRouteSimulationAnchorCoordinates(routeName);
    if (!anchorCoordinates.length) {
      return {
        ...point,
        snappedToPath: false,
        snapDistanceMeters: null,
        pathIndex: -1,
        candidateCoordinates: [{ lat: point.lat, lng: point.lng }],
      };
    }

    const nearest = findNearestCoordinateIndex(anchorCoordinates, point);
    if (nearest.index < 0 || !Number.isFinite(nearest.distanceMeters)) {
      return {
        ...point,
        snappedToPath: false,
        snapDistanceMeters: null,
        pathIndex: -1,
        candidateCoordinates: [{ lat: point.lat, lng: point.lng }],
      };
    }

    const coordinate = anchorCoordinates[nearest.index];
    const candidateCoordinates = [];
    for (let offset = 0; offset <= 10; offset += 1) {
      const candidateIndexes = offset === 0 ? [nearest.index] : [nearest.index + offset, nearest.index - offset];
      candidateIndexes.forEach((candidateIndex) => {
        const candidate = anchorCoordinates[candidateIndex];
        if (!candidate) {
          return;
        }
        const exists = candidateCoordinates.some((item) => (
          Math.abs(item.lat - Number(candidate.lat)) < 0.000001
          && Math.abs(item.lng - Number(candidate.lng)) < 0.000001
        ));
        if (!exists) {
          candidateCoordinates.push({
            lat: Number(candidate.lat),
            lng: Number(candidate.lng),
          });
        }
      });
      if (candidateCoordinates.length >= 12) {
        break;
      }
    }
    if (!candidateCoordinates.length) {
      candidateCoordinates.push({ lat: point.lat, lng: point.lng });
    }
    return {
      ...point,
      lat: Number(coordinate.lat),
      lng: Number(coordinate.lng),
      snappedToPath: nearest.distanceMeters <= 120,
      snapDistanceMeters: Number(nearest.distanceMeters.toFixed(1)),
      originalLat: point.lat,
      originalLng: point.lng,
      pathIndex: nearest.index,
      candidateCoordinates,
    };
  }

  function getRouteSimulationCorrection(routeName, segmentIndex) {
    const corrections = getRouteSetting(routeName).simulationCorrections;
    const entry = corrections?.segmentCorrections?.[String(segmentIndex)] || null;
    if (!entry || entry.enabled === false || !Array.isArray(entry.waypoints) || !entry.waypoints.length) {
      return null;
    }
    return entry;
  }

  function buildCorrectionSimulationPoint(routeName, segmentIndex, point, correctionIndex, totalPointCount) {
    const normalized = normalizeSimulationCorrectionWaypoint(point);
    if (!normalized) {
      return null;
    }
    const snappedPoint = snapPointToRoutePathCoordinate(routeName, {
      name: `강제포인트 ${segmentIndex}-${correctionIndex + 1}`,
      lat: Number(normalized.lat),
      lng: Number(normalized.lng),
      originalLat: Number(normalized.lat),
      originalLng: Number(normalized.lng),
      isSimulationCorrection: true,
    });
    return {
      name: `강제포인트 ${segmentIndex}-${correctionIndex + 1}`,
      lat: Number(normalized.lat),
      lng: Number(normalized.lng),
      originalLat: Number(normalized.lat),
      originalLng: Number(normalized.lng),
      candidateCoordinates: [{ lat: Number(normalized.lat), lng: Number(normalized.lng) }],
      snappedToPath: snappedPoint.snappedToPath === true,
      snapDistanceMeters: snappedPoint.snapDistanceMeters,
      isSimulationCorrection: true,
      pathIndex: Number.isFinite(snappedPoint.pathIndex) ? Number(snappedPoint.pathIndex) : Number.MAX_SAFE_INTEGER,
      requestedOrder: normalizeSimulationCorrectionOrder(
        normalized.order,
        2,
        Math.max(2, Number(totalPointCount || 2))
      ) ?? Math.max(2, Number(totalPointCount || 2)),
    };
  }

  function mergeSegmentPointsWithCorrections(baseStops, correctionPoints) {
    const normalizedBaseStops = Array.isArray(baseStops) ? baseStops.slice() : [];
    const normalizedCorrectionPoints = Array.isArray(correctionPoints) ? correctionPoints.filter(Boolean) : [];
    if (!normalizedCorrectionPoints.length) {
      return normalizedBaseStops;
    }
    const lastWaypointOrder = normalizedBaseStops.length;
    return normalizedBaseStops
      .map((point, index) => ({
        ...point,
        __sortKey: (index + 1) * 2,
      }))
      .concat(normalizedCorrectionPoints.map((point, index) => ({
        ...point,
        requestedOrder: normalizeSimulationCorrectionOrder(point.requestedOrder, 2, lastWaypointOrder) ?? lastWaypointOrder,
        __sortKey: ((normalizeSimulationCorrectionOrder(point.requestedOrder, 2, lastWaypointOrder) ?? lastWaypointOrder) * 2) - 1 + (index / 1000),
      })))
      .sort((left, right) => left.__sortKey - right.__sortKey)
      .map((point) => {
        const next = { ...point };
        delete next.__sortKey;
        return next;
      });
  }

  function getSimulationSectionBaseStops(stops, limit = ROUTE_TIME_SIMULATION_BASE_STOP_COUNT) {
    const maxBaseStops = Math.max(2, Number(limit || ROUTE_TIME_SIMULATION_BASE_STOP_COUNT));
    return (Array.isArray(stops) ? stops : [])
      .filter((stop) => stop?.isSimulationCorrection !== true)
      .slice(0, maxBaseStops);
  }

  function getSimulationSectionForcedStops(stops, baseLimit = ROUTE_TIME_SIMULATION_BASE_STOP_COUNT) {
    const baseStops = getSimulationSectionBaseStops(stops, baseLimit);
    const availableCorrectionSlots = Math.max(0, ROUTE_TIME_SIMULATION_CHUNK_STOP_COUNT - baseStops.length);
    if (availableCorrectionSlots <= 0) {
      return [];
    }
    return (Array.isArray(stops) ? stops : [])
      .filter((stop) => stop?.isSimulationCorrection === true)
      .slice(0, availableCorrectionSlots);
  }

  function applyRouteSimulationCorrection(routeName, segmentPoints, segmentIndex) {
    const correction = getRouteSimulationCorrection(routeName, segmentIndex);
    if (!correction || !Array.isArray(segmentPoints) || segmentPoints.length < 2) {
      return segmentPoints;
    }
    const availableCorrectionSlots = Math.max(0, ROUTE_TIME_SIMULATION_CHUNK_STOP_COUNT - segmentPoints.length);
    if (availableCorrectionSlots <= 0) {
      return segmentPoints;
    }

    const correctionPoints = correction.waypoints
      .slice(0, availableCorrectionSlots)
      .map((point, correctionIndex) => buildCorrectionSimulationPoint(
        routeName,
        segmentIndex,
        point,
        correctionIndex,
        segmentPoints.length
      ))
      .filter((point) => Number.isFinite(point?.lat) && Number.isFinite(point?.lng));
    if (!correctionPoints.length) {
      return segmentPoints;
    }
    return mergeSegmentPointsWithCorrections(segmentPoints, correctionPoints);
  }

  function buildRouteTimeSimulationSegments(routeName, options = {}) {
    const points = getPointsInRoute(routeName);
    const pathCoordinates = buildRouteSimulationAnchorCoordinates(routeName);
    const orderedPoints = orderGuidancePointsAlongDrawnPath(points, pathCoordinates);
    const normalizedPoints = [];
    orderedPoints.forEach((point) => {
      const lat = Number(point.lat);
      const lng = Number(point.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return;
      }
      normalizedPoints.push({
        name: point.name,
        lat,
        lng,
        originalLat: lat,
        originalLng: lng,
        isVirtual: point.isVirtual === true,
        routeStopIndex: normalizedPoints.length,
      });
    });

    if (normalizedPoints.length < 2) {
      throw new Error(`노선 "${routeName}" 은(는) 시뮬레이션할 정류장이 부족합니다.`);
    }
    if (pathCoordinates.length < 2) {
      throw new Error(`노선 "${routeName}" 은(는) 지도에 그려진 경로가 없어 시뮬레이션할 수 없습니다.`);
    }

    const isDrawnPath = options.pathMode !== ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO;
    const paths = getPathsInRoute(routeName);
    const connected = paths.every((path, index) => index === 0 || (
      paths[index - 1].coordinates?.length && path.coordinates?.length
      && distanceInMeters(paths[index - 1].coordinates.at(-1), path.coordinates[0]) <= 1
    ));
    if (isDrawnPath && !connected) {
      throw new Error(`노선 "${routeName}"의 경로 선들이 연결되지 않았습니다. 경로 연결과 진행 방향을 확인하세요.`);
    }
    // Match the entire itinerary once. Chunk boundaries must not restart route selection.
    const drawnPathMatch = isDrawnPath ? matchDrawnRoutePath(pathCoordinates, normalizedPoints) : null;

    const preparedPoints = normalizedPoints.map((point, index) => {
      const projection = drawnPathMatch?.matches[index];
      const snapped = projection ? {
        candidateCoordinates: [projection.coordinate],
        snappedToPath: true,
        snapDistanceMeters: Number(projection.distanceMeters.toFixed(1)),
        pathIndex: projection.segmentIndex,
      } : snapPointToRoutePathCoordinate(routeName, point);
      return {
        ...point,
        candidateCoordinates: Array.isArray(snapped.candidateCoordinates) ? snapped.candidateCoordinates : [{ lat: point.lat, lng: point.lng }],
        snappedToPath: snapped.snappedToPath === true,
        snapDistanceMeters: snapped.snapDistanceMeters,
        pathIndex: Number.isFinite(snapped.pathIndex) ? Number(snapped.pathIndex) : -1,
      };
    });

    const segments = [];
    const baseStopCount = Math.max(2, ROUTE_TIME_SIMULATION_BASE_STOP_COUNT);
    const step = Math.max(1, baseStopCount - 1);
    for (let startIndex = 0; startIndex < preparedPoints.length - 1; startIndex += step) {
      const segmentPoints = preparedPoints.slice(startIndex, startIndex + baseStopCount);
      if (segmentPoints.length >= 2) {
        segments.push(options.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO
          ? applyRouteSimulationCorrection(routeName, segmentPoints, segments.length + 1)
          : segmentPoints);
      }
    }
    if (!segments.length) {
      segments.push(options.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO
        ? applyRouteSimulationCorrection(routeName, preparedPoints, 1)
        : preparedPoints);
    }
    const referenceGroups = !isDrawnPath && connected
      ? buildOriginalSimulationChunkGroups(pathCoordinates, segments.map(stops => ({ stops })), false)
      : [];
    return {
      routeName,
      stopCount: getOperationalPointsInRoute(routeName).length,
      segmentCount: segments.length,
      segments,
      segmentReferences: isDrawnPath ? [] : segments.map((_segment, index) => buildSimulationRouteReference(referenceGroups[index])),
      pathCoordinates,
      totalDistanceMeters: Number(measureCoordinatePathDistance(pathCoordinates).toFixed(1)),
      snappedPointCount: preparedPoints.filter((point) => point.snappedToPath).length,
      snappedStopCount: preparedPoints.filter((point) => point.snappedToPath && !isVirtualRoutingPoint(point)).length,
      drawnPathMatch,
    };
  }

  function projectSimulationStopToSegment(stop, start, end, segmentIndex, offsetMeters) {
    const scale = Math.cos(toRadians((start.lat + end.lat + stop.lat) / 3));
    const dx = (end.lng - start.lng) * scale;
    const dy = end.lat - start.lat;
    const px = (stop.lng - start.lng) * scale;
    const py = stop.lat - start.lat;
    const squaredLength = dx * dx + dy * dy;
    const fraction = squaredLength > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / squaredLength)) : 0;
    const coordinate = {
      lat: start.lat + (end.lat - start.lat) * fraction,
      lng: start.lng + (end.lng - start.lng) * fraction,
    };
    return {
      coordinate,
      segmentIndex,
      fraction,
      measure: offsetMeters + distanceInMeters(start, end) * fraction,
      distanceMeters: distanceInMeters(stop, coordinate),
    };
  }

  function sliceMatchedDrawnPath(coordinates, start, end) {
    const group = [start.coordinate];
    for (let index = start.segmentIndex + 1; index <= end.segmentIndex; index += 1) {
      appendUniqueCoordinates(group, [coordinates[index]]);
    }
    appendUniqueCoordinates(group, [end.coordinate]);
    return group;
  }

  function buildDrawnCoordinateOrders(routeCoordinates, stops) {
    const orders = [];
    for (const coordinates of [routeCoordinates, routeCoordinates.slice().reverse()]) {
      orders.push({ coordinates, closureMeters: 0 });
      const closureMeters = distanceInMeters(coordinates[0], coordinates[coordinates.length - 1]);
      const endpointGap = Math.min(distanceInMeters(stops[0], coordinates[0]), distanceInMeters(stops[0], coordinates[coordinates.length - 1]));
      // Closed KMLs may begin at an arbitrary vertex instead of the first stop.
      // Rotate one lap at the first stop; never duplicate a whole loop per chunk.
      if (closureMeters > 30 || endpointGap <= 30 || distanceInMeters(stops[0], stops[stops.length - 1]) > 150) continue;
      let offset = 0;
      const projections = coordinates.slice(0, -1).map((start, index) => {
        const projection = projectSimulationStopToSegment(stops[0], start, coordinates[index + 1], index, offset);
        offset += distanceInMeters(start, coordinates[index + 1]);
        return projection;
      });
      const nearest = projections.reduce((value, candidate) => Math.min(value, candidate.distanceMeters), Infinity);
      for (const candidate of projections.filter(item => item.distanceMeters <= nearest + 10)) {
        const rotated = [candidate.coordinate];
        appendUniqueCoordinates(rotated, coordinates.slice(candidate.segmentIndex + 1));
        appendUniqueCoordinates(rotated, coordinates.slice(0, candidate.segmentIndex + 1));
        appendUniqueCoordinates(rotated, [candidate.coordinate]);
        orders.push({ coordinates: rotated, closureMeters });
      }
    }
    return orders;
  }

  function matchDrawnRoutePath(routeCoordinates, stops, toleranceMeters = 150) {
    if (routeCoordinates.length < 2 || stops.length < 2 || [...routeCoordinates, ...stops].some(point => (
      !Number.isFinite(point.lat) || !Number.isFinite(point.lng) || Math.abs(point.lat) > 90 || Math.abs(point.lng) > 180
    ))) {
      throw new Error("그린 경로와 정류장의 좌표를 확인하세요.");
    }
    if (measureCoordinatePathDistance(routeCoordinates) <= 0) throw new Error("그린 경로의 길이가 0m입니다. 경로 좌표를 확인하세요.");
    let best = null;
    const failures = [];
    for (const { coordinates, closureMeters } of buildDrawnCoordinateOrders(routeCoordinates, stops)) {
      const offsets = [0];
      for (let index = 1; index < coordinates.length; index += 1) {
        offsets.push(offsets[index - 1] + distanceInMeters(coordinates[index - 1], coordinates[index]));
      }
      const candidateSets = stops.map((stop, stopIndex) => {
        const candidates = coordinates.slice(0, -1).map((start, index) => (
          projectSimulationStopToSegment(stop, start, coordinates[index + 1], index, offsets[index])
        )).filter(candidate => candidate.distanceMeters <= toleranceMeters);
        // Preserve a route's start/end and a full circular trip when the stops are at its ends.
        const endpointIndex = stopIndex === 0 ? 0 : stopIndex === stops.length - 1 ? coordinates.length - 1 : -1;
        if (endpointIndex >= 0 && candidates.length) {
          const endpoint = coordinates[endpointIndex];
          const gap = distanceInMeters(stop, endpoint);
          const nearest = candidates.reduce((value, candidate) => Math.min(value, candidate.distanceMeters), Infinity);
          if (gap <= 30 && gap <= nearest + 10) {
            return [{ coordinate: endpoint, segmentIndex: endpointIndex === 0 ? 0 : endpointIndex - 1,
              fraction: endpointIndex === 0 ? 0 : 1, measure: offsets[endpointIndex], distanceMeters: gap }];
          }
        }
        return candidates.filter((candidate, index) => index === 0 || Math.abs(candidate.measure - candidates[index - 1].measure) > 0.001);
      });
      let states = candidateSets[0].map(candidate => ({ ...candidate, cost: candidate.distanceMeters ** 2, previous: null }));
      let failedIndex = 0;
      for (let stopIndex = 1; states.length && stopIndex < stops.length; stopIndex += 1) {
        const nextStates = [];
        // Candidates are ordered by distance along the line. A prefix minimum avoids quadratic matching.
        let cursor = 0;
        let previousBest = null;
        for (const candidate of candidateSets[stopIndex]) {
          while (cursor < states.length && states[cursor].measure <= candidate.measure + 0.001) {
            const state = states[cursor++];
            if (!previousBest || state.cost - state.measure * 0.0001 < previousBest.cost - previousBest.measure * 0.0001) previousBest = state;
          }
          if (previousBest) nextStates.push({ ...candidate, previous: previousBest,
            cost: previousBest.cost + candidate.distanceMeters ** 2 + Math.max(0, candidate.measure - previousBest.measure) * 0.0001 });
        }
        states = nextStates;
        failedIndex = stopIndex;
      }
      if (!states.length) {
        failures.push(failedIndex);
        continue;
      }
      const last = states.reduce((a, b) => a.cost <= b.cost ? a : b);
      const matches = [];
      for (let state = last; state; state = state.previous) {
        const { previous, cost, ...match } = state;
        matches.unshift(match);
      }
      const groups = matches.slice(1).map((match, index) => sliceMatchedDrawnPath(coordinates, matches[index], match));
      const warnings = [];
      if (closureMeters > 1) warnings.push(`순환 경로의 시작점을 첫 정류장에 맞췄습니다. KML 양 끝의 ${closureMeters.toFixed(1)}m 간격을 연결했습니다.`);
      const unusedMeters = matches[0].measure + offsets[offsets.length - 1] - matches[matches.length - 1].measure;
      if (unusedMeters > 50) warnings.push(`첫·마지막 정류장 바깥의 경로 ${Math.round(unusedMeters)}m는 운행시간에서 제외했습니다. 정류장 위치를 확인하세요.`);
      matches.forEach((match, index) => {
        if (match.distanceMeters > 50) warnings.push(`${stops[index].name || `정류장 ${index + 1}`}: 경로와 ${Math.round(match.distanceMeters)}m 떨어져 있습니다.`);
        if (!index) return;
        const length = match.measure - matches[index - 1].measure;
        const direct = distanceInMeters(stops[index - 1], stops[index]);
        if (length > 1000 && length > Math.max(100, direct) * 5) warnings.push(`${stops[index - 1].name} → ${stops[index].name}: 그린 경로가 크게 돌아갑니다. 의도한 순환 구간인지 확인하세요.`);
      });
      if (!best || last.cost < best.cost) best = { matches, groups, warnings, cost: last.cost, coordinates };
    }
    if (!best) {
      const index = Math.max(...failures, 0);
      throw new Error(`정류장 "${stops[index]?.name || index + 1}"까지 그린 경로를 순서대로 연결할 수 없습니다. 정류장 순서·위치와 경로 진행 방향을 확인하세요(경로 허용 거리 ${toleranceMeters}m).`);
    }
    return best;
  }

  function projectPointToDrawnPath(coordinates, point, minMeasure = -Infinity, maxMeasure = Infinity) {
    if (!Array.isArray(coordinates) || coordinates.length < 2 || !point) return null;
    let offsetMeters = 0;
    let best = null;
    for (let index = 0; index < coordinates.length - 1; index += 1) {
      const start = coordinates[index];
      const end = coordinates[index + 1];
      const projection = projectSimulationStopToSegment(point, start, end, index, offsetMeters);
      const edgeMeters = distanceInMeters(start, end);
      offsetMeters += edgeMeters;
      if (projection.measure < minMeasure - 0.001 || projection.measure > maxMeasure + 0.001) continue;
      if (projection.distanceMeters > 150) continue;
      if (!best || projection.distanceMeters < best.distanceMeters
        || (projection.distanceMeters === best.distanceMeters && projection.measure < best.measure)) {
        best = projection;
      }
    }
    return best;
  }

  function orderGuidancePointsAlongDrawnPath(points, routeCoordinates) {
    if (!Array.isArray(points) || !Array.isArray(routeCoordinates) || routeCoordinates.length < 2) return points;
    const needsPlacement = (point) => isVirtualRoutingPoint(point)
      && getExtendedDataValue(point.extendedData, "guidanceOrderLocked") !== "true";
    const guidanceEntries = points
      .map((point, index) => ({ point, index }))
      .filter(({ point }) => needsPlacement(point));
    if (!guidanceEntries.length) return points;

    // Keep the saved positions of waypoints placed by the editor, including on repeated roads.
    const anchors = points.filter((point) => !needsPlacement(point));
    if (anchors.length < 2) return points;

    let anchorMatch;
    try {
      anchorMatch = matchDrawnRoutePath(routeCoordinates, anchors);
    } catch (error) {
      // The normal route validation below should report the original geometry problem.
      return points;
    }
    const matches = anchorMatch?.matches;
    const coordinates = anchorMatch?.coordinates;
    if (!Array.isArray(matches) || matches.length !== anchors.length
      || !Array.isArray(coordinates) || coordinates.length < 2) return points;

    const buckets = Array.from({ length: anchors.length - 1 }, () => []);
    let unresolved = false;
    guidanceEntries.forEach(({ point, index }) => {
      let best = null;
      for (let interval = 0; interval < matches.length - 1; interval += 1) {
        const fromMeasure = matches[interval].measure;
        const toMeasure = matches[interval + 1].measure;
        if (toMeasure < fromMeasure) continue;
        const projection = projectPointToDrawnPath(coordinates, point, fromMeasure, toMeasure);
        if (!projection) continue;
        const candidate = { point, index, interval, projection };
        if (!best || projection.distanceMeters < best.projection.distanceMeters
          || (projection.distanceMeters === best.projection.distanceMeters
            && projection.measure < best.projection.measure)) best = candidate;
      }
      if (best) buckets[best.interval].push(best);
      else unresolved = true;
    });
    if (unresolved) return points;

    const ordered = [];
    anchors.forEach((point, index) => {
      ordered.push(point);
      if (index >= buckets.length) return;
      buckets[index]
        .sort((a, b) => a.projection.measure - b.projection.measure || a.index - b.index)
        .forEach(({ point: guidancePoint }) => ordered.push(guidancePoint));
    });
    return ordered;
  }

  function findGuidancePointInsertion(points, routeCoordinates, position, previousPointId) {
    let match;
    try {
      match = matchDrawnRoutePath(routeCoordinates, points);
    } catch (error) {
      return { warning: "기존 정류장과 유도점을 경로에 순서대로 연결할 수 없어 자동 순서를 정할 수 없습니다." };
    }

    const candidates = [];
    match.groups.forEach((coordinates, index) => {
      const projection = projectPointToDrawnPath(coordinates, position);
      if (projection) {
        candidates.push({
          index: index + 1,
          measure: match.matches[index].measure + projection.measure,
          distance: projection.distanceMeters,
        });
      }
    });
    candidates.sort((a, b) => a.distance - b.distance);
    const closest = candidates[0];
    if (!closest) {
      return { warning: "정류장 사이의 그린 경로에서 150m 이내 위치를 찾을 수 없어 자동 순서를 정할 수 없습니다." };
    }

    // Treat near ties on separate passes as ambiguous, but not projections beside the same stop.
    const alternatives = candidates.filter((candidate) => candidate.distance <= closest.distance + 3
      && Math.abs(candidate.measure - closest.measure) > 10);
    const choice = alternatives.length
      ? [closest, ...alternatives].find(({ index }) => points[index - 1].id === previousPointId)
      : closest;
    return choice ? { index: choice.index } : { ambiguous: true };
  }

  function getGuidancePointPlacement(routeName, position) {
    const points = getPointsInRoute(routeName);
    const paths = getPathsInRoute(routeName);
    const connected = paths.every((path, index) => index === 0 || (
      paths[index - 1].coordinates?.length && path.coordinates?.length
      && distanceInMeters(paths[index - 1].coordinates.at(-1), path.coordinates[0]) <= 1
    ));
    const placement = connected
      ? findGuidancePointInsertion(points, buildRouteSimulationAnchorCoordinates(routeName), position, guidanceInsertionAfterPointId)
      : { warning: "노선의 경로 선이 끊겨 있어 자동 순서를 정할 수 없습니다." };
    if (placement.ambiguous) {
      return {
        ...placement,
        message: "이 위치를 여러 번 지납니다. 추가 모드를 끄고 원하는 구간의 직전 정류장이나 유도점을 선택한 뒤 다시 찍으세요.",
      };
    }
    if (placement.warning) {
      return { ...placement, message: `${placement.warning} 저장 후 목록에서 순서를 지정할 수 있습니다.` };
    }
    return {
      points,
      index: placement.index,
      message: `${points[placement.index - 1].name} → ${points[placement.index].name} 사이`,
    };
  }

  function buildDrawnRouteSimulationChunk(segment, segmentIndex, routeCoordinates, averageSpeedKmh, drawnPathMatch) {
    const startIndex = Number(segment[0]?.routeStopIndex || 0);
    const match = drawnPathMatch || matchDrawnRoutePath(routeCoordinates, segment);
    const offset = drawnPathMatch ? startIndex : 0;
    const coordinateGroups = match.groups.slice(offset, offset + segment.length - 1);
    if (coordinateGroups.length < Math.max(1, segment.length - 1)) {
      throw new Error(`그린 경로에서 시뮬레이션 구간 ${segmentIndex}의 선형을 확인하지 못했습니다.`);
    }
    const coordinates = flattenCoordinateGroups(coordinateGroups);
    const distanceMeters = Number(Math.max(0, measureCoordinatePathDistance(coordinates)).toFixed(1));
    const speed = Number(averageSpeedKmh);
    const driveSeconds = speed > 0 && distanceMeters > 0
      ? Math.round((distanceMeters / 1000 / speed) * 3600)
      : 0;
    const origin = segment[0];
    const destination = segment[segment.length - 1];
    return {
      chunkIndex: Number(segmentIndex || 1),
      originParam: `${origin.lng},${origin.lat}`,
      destinationParam: `${destination.lng},${destination.lat}`,
      waypointsParam: segment.slice(1, -1).map((point) => `${point.lng},${point.lat}`).join("|"),
      attempts: 0,
      distanceMeters,
      driveSeconds,
      sectionCount: 1,
      coordinates,
      coordinateGroups,
      pathMode: ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN,
      stops: segment.map((point, index) => ({
        name: point.name,
        lat: point.lat,
        lng: point.lng,
        originalLat: Number.isFinite(point.originalLat) ? point.originalLat : point.lat,
        originalLng: Number.isFinite(point.originalLng) ? point.originalLng : point.lng,
        snappedLat: match.matches[offset + index].coordinate.lat,
        snappedLng: match.matches[offset + index].coordinate.lng,
        snappedToPath: true,
        snapDistanceMeters: Number(match.matches[offset + index].distanceMeters.toFixed(1)),
        isVirtual: point.isVirtual === true,
        isSimulationCorrection: point.isSimulationCorrection === true,
        pathIndex: match.matches[offset + index].segmentIndex,
        routeStopIndex: Number.isFinite(point.routeStopIndex) ? Number(point.routeStopIndex) : null,
        requestedOrder: Number.isFinite(point.requestedOrder) ? Number(point.requestedOrder) : null,
      })),
    };
  }

  function buildDrawnRouteTimeSimulationResponse(routePayload, departureSlots, options) {
    const routes = routePayload.map((route) => {
      const researchProfile = buildRouteResearchProfile(route.routeName, route.totalDistanceMeters || 0, options);
      const simulations = departureSlots.map((slot) => {
        const chunks = route.segments.map((segment, index) => buildDrawnRouteSimulationChunk(
          segment,
          index + 1,
          route.pathCoordinates,
          researchProfile.regionAverageSpeedKmh,
          route.drawnPathMatch
        ));
        const driveSeconds = chunks.reduce((sum, chunk) => sum + Number(chunk.driveSeconds || 0), 0);
        const distanceMeters = Number(chunks.reduce((sum, chunk) => sum + Number(chunk.distanceMeters || 0), 0).toFixed(1));
        return {
          label: slot.label,
          departureTime: slot.departureTime,
          driveSeconds,
          dwellSecondsTotal: 0,
          totalSeconds: driveSeconds,
          distanceMeters,
          chunks,
          pathWarnings: route.drawnPathMatch?.warnings || [],
        };
      });
      return {
        routeName: route.routeName,
        stopCount: route.stopCount,
        segmentCount: route.segmentCount,
        simulations,
      };
    });
    return {
      ok: true,
      generatedAt: new Date().toISOString(),
      departureSlots,
      routes,
    };
  }

  function flattenCoordinateGroups(groups) {
    const coordinates = [];
    (Array.isArray(groups) ? groups : []).forEach((group) => {
      appendUniqueCoordinates(coordinates, Array.isArray(group) ? group : []);
    });
    return coordinates;
  }

  function getChunkOriginalCoordinates(chunk) {
    const grouped = flattenCoordinateGroups(chunk?.originalChunkCoordinateGroups);
    if (grouped.length >= 2) {
      return grouped;
    }
    return Array.isArray(chunk?.originalChunkCoordinates) ? chunk.originalChunkCoordinates : [];
  }

  function getChunkAnalysisCoordinates(chunk) {
    return Array.isArray(chunk?.coordinates) ? chunk.coordinates : [];
  }

  function distanceFromPointToPath(point, coordinates) {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return Number.POSITIVE_INFINITY;
    }
    return findNearestCoordinateIndex(coordinates, point).distanceMeters;
  }

  function isDisplayableSimulationStop(stop) {
    return Boolean(stop) && stop.isSimulationCorrection !== true && stop.isVirtual !== true;
  }

  function getSimulationStopCoordinate(stop) {
    return {
      lat: Number.isFinite(Number(stop?.snappedLat)) ? Number(stop.snappedLat) : Number(stop?.lat),
      lng: Number.isFinite(Number(stop?.snappedLng)) ? Number(stop.snappedLng) : Number(stop?.lng),
    };
  }

  function isSameSimulationStop(left, right) {
    if (!left || !right) {
      return false;
    }
    if (Number.isFinite(left.routeStopIndex) && Number.isFinite(right.routeStopIndex)) {
      return Number(left.routeStopIndex) === Number(right.routeStopIndex);
    }
    return (
      String(left.name || "") === String(right.name || "")
      && Math.abs(Number(left.originalLat ?? left.lat ?? 0) - Number(right.originalLat ?? right.lat ?? 0)) < 0.000001
      && Math.abs(Number(left.originalLng ?? left.lng ?? 0) - Number(right.originalLng ?? right.lng ?? 0)) < 0.000001
      && Boolean(left.isVirtual) === Boolean(right.isVirtual)
      && Boolean(left.isSimulationCorrection) === Boolean(right.isSimulationCorrection)
    );
  }

  function allocateSecondsByWeights(totalSeconds, weights) {
    const normalizedTotal = Math.max(0, Math.round(Number(totalSeconds || 0)));
    const normalizedWeights = (Array.isArray(weights) ? weights : []).map((weight) => {
      const value = Number(weight);
      return Number.isFinite(value) && value > 0 ? value : 0;
    });
    if (!normalizedWeights.length) {
      return [];
    }
    let activeWeights = normalizedWeights;
    if (!activeWeights.some((weight) => weight > 0)) {
      activeWeights = normalizedWeights.map(() => 1);
    }
    const totalWeight = activeWeights.reduce((sum, weight) => sum + weight, 0);
    const allocations = activeWeights.map((weight) => Math.floor((normalizedTotal * weight) / totalWeight));
    let remainder = normalizedTotal - allocations.reduce((sum, value) => sum + value, 0);
    const rankedIndexes = activeWeights
      .map((weight, index) => ({
        index,
        remainder: ((normalizedTotal * weight) / totalWeight) - allocations[index],
      }))
      .sort((left, right) => right.remainder - left.remainder);
    for (let index = 0; index < rankedIndexes.length && remainder > 0; index += 1, remainder -= 1) {
      allocations[rankedIndexes[index].index] += 1;
    }
    return allocations;
  }

  function buildChunkDriveEdges(chunk, adjustedDriveSeconds) {
    const routingStops = Array.isArray(chunk?.stops) ? chunk.stops : [];
    if (routingStops.length < 2) {
      return [];
    }
    const coordinates = getChunkAnalysisCoordinates(chunk);
    let searchIndex = 0;
    const edgeMeta = [];
    const edgeWeights = [];
    for (let index = 0; index < routingStops.length - 1; index += 1) {
      const fromStop = routingStops[index];
      const toStop = routingStops[index + 1];
      const fromCoordinate = getSimulationStopCoordinate(fromStop);
      const toCoordinate = getSimulationStopCoordinate(toStop);
      const storedGroup = chunk.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN ? chunk.coordinateGroups?.[index] : null;
      const sliced = storedGroup ? { coordinates: storedGroup, endIndex: -1 }
        : sliceCoordinatesBetweenPointsForward(coordinates, fromCoordinate, toCoordinate, searchIndex, 250);
      const slicedCoordinates = storedGroup || (Array.isArray(sliced.coordinates) && sliced.coordinates.length >= 2
        ? sliced.coordinates
        : [fromCoordinate, toCoordinate]);
      const distanceMeters = Math.max(
        0,
        storedGroup ? measureCoordinatePathDistance(storedGroup)
          : measureCoordinatePathDistance(slicedCoordinates) || distanceInMeters(fromCoordinate, toCoordinate)
      );
      if (sliced.endIndex >= 0) {
        searchIndex = sliced.endIndex;
      }
      edgeMeta.push({
        fromStop,
        toStop,
        distanceMeters,
      });
      edgeWeights.push(distanceMeters);
    }
    const allocations = allocateSecondsByWeights(adjustedDriveSeconds, edgeWeights);
    return edgeMeta.map((edge, index) => ({
      ...edge,
      driveSeconds: allocations[index] || 0,
    }));
  }

  function buildChunkVisibleSegments(chunk, adjustedDriveSeconds, previousVisibleStop = null, pendingDriveSeconds = 0, pendingHiddenStopCount = 0) {
    const edges = buildChunkDriveEdges(chunk, adjustedDriveSeconds);
    const visibleSegments = [];
    let currentVisibleStop = isDisplayableSimulationStop(previousVisibleStop) ? previousVisibleStop : null;
    let accumulatedDriveSeconds = Math.max(0, Number(pendingDriveSeconds) || 0);
    let hiddenStopCount = Math.max(0, Number(pendingHiddenStopCount) || 0);
    edges.forEach((edge) => {
      if (!currentVisibleStop && isDisplayableSimulationStop(edge.fromStop)) {
        currentVisibleStop = edge.fromStop;
      }
      accumulatedDriveSeconds += Number(edge.driveSeconds || 0);
      if (!isDisplayableSimulationStop(edge.toStop)) {
        hiddenStopCount += 1;
        return;
      }
      const fromStop = currentVisibleStop || edge.fromStop;
      if (!isDisplayableSimulationStop(fromStop)) {
        return;
      }
      visibleSegments.push({
        chunkIndex: Number(chunk?.chunkIndex || 0),
        fromStop,
        toStop: edge.toStop,
        driveSeconds: Math.round(accumulatedDriveSeconds),
        hiddenStopCount,
      });
      currentVisibleStop = edge.toStop;
      accumulatedDriveSeconds = 0;
      hiddenStopCount = 0;
    });
    return {
      segments: visibleSegments,
      lastVisibleStop: currentVisibleStop,
      pendingDriveSeconds: accumulatedDriveSeconds,
      pendingHiddenStopCount: hiddenStopCount,
    };
  }

  function normalizeDisplaySimulationStop(stop) {
    if (!stop) {
      return null;
    }
    const lat = Number(stop.originalLat ?? stop.lat);
    const lng = Number(stop.originalLng ?? stop.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    return {
      name: stop.name || "",
      lat,
      lng,
      originalLat: lat,
      originalLng: lng,
      routeStopIndex: Number.isFinite(Number(stop.routeStopIndex)) ? Number(stop.routeStopIndex) : null,
      isVirtual: false,
      isSimulationCorrection: false,
    };
  }

  function buildSimulationStopTimeline(simulation) {
    if (!simulation || !simulation.researchProfile) {
      return {
        segments: [],
        sections: [],
        visibleStopCount: 0,
      };
    }
    const chunks = Array.isArray(simulation.chunks) ? simulation.chunks : [];
    const rawChunkDriveWeights = chunks.map((chunk) => Math.max(0, Number(chunk?.driveSeconds || 0)));
    const fallbackChunkWeights = chunks.map((chunk) => Math.max(0, Number(chunk?.distanceMeters || 0)));
    const chunkDriveAllocations = allocateSecondsByWeights(
      Number(simulation.driveSeconds || 0),
      rawChunkDriveWeights.some((weight) => weight > 0) ? rawChunkDriveWeights : fallbackChunkWeights
    );
    const routeSegments = [];
    let previousVisibleStop = null;
    let pendingDriveSeconds = 0;
    let pendingHiddenStopCount = 0;
    chunks.forEach((chunk, chunkIndex) => {
      const visibleResult = buildChunkVisibleSegments(
        chunk,
        chunkDriveAllocations[chunkIndex] || 0,
        previousVisibleStop,
        pendingDriveSeconds,
        pendingHiddenStopCount
      );
      visibleResult.segments.forEach((segment) => {
        routeSegments.push(segment);
      });
      if (visibleResult.lastVisibleStop) previousVisibleStop = visibleResult.lastVisibleStop;
      pendingDriveSeconds = visibleResult.pendingDriveSeconds;
      pendingHiddenStopCount = visibleResult.pendingHiddenStopCount;
    });
    if (!routeSegments.length) {
      return {
        segments: [],
        sections: [],
        visibleStopCount: 0,
      };
    }

    let elapsedSeconds = 0;
    const timelineSegments = routeSegments.map((segment, index) => {
      const stopDetail = simulation.researchProfile?.stopDetails?.[index] || {};
      const dwellSeconds = Math.round(Number(stopDetail.dwellSeconds || 0));
      const totalSeconds = Math.round(Number(segment.driveSeconds || 0) + dwellSeconds);
      elapsedSeconds += totalSeconds;
      return {
        order: index + 1,
        chunkIndex: Number(segment.chunkIndex || 0),
        fromStop: normalizeDisplaySimulationStop(segment.fromStop),
        toStop: normalizeDisplaySimulationStop(segment.toStop),
        fromStopName: segment.fromStop?.name || `정류장 ${index + 1}`,
        toStopName: segment.toStop?.name || `정류장 ${index + 2}`,
        fromRouteStopIndex: Number.isFinite(Number(segment.fromStop?.routeStopIndex)) ? Number(segment.fromStop.routeStopIndex) : null,
        toRouteStopIndex: Number.isFinite(Number(segment.toStop?.routeStopIndex)) ? Number(segment.toStop.routeStopIndex) : null,
        hiddenStopCount: Number(segment.hiddenStopCount || 0),
        driveSeconds: Math.round(Number(segment.driveSeconds || 0)),
        dwellSeconds,
        totalSeconds,
        elapsedSeconds,
      };
    });

    const sections = [];
    timelineSegments.forEach((segment) => {
      let section = sections[sections.length - 1];
      if (!section || section.sectionIndex !== segment.chunkIndex) {
        section = {
          sectionIndex: segment.chunkIndex,
          segments: [],
          totalSeconds: 0,
        };
        sections.push(section);
      }
      section.segments.push(segment);
      section.totalSeconds += Number(segment.totalSeconds || 0);
    });

    return {
      segments: timelineSegments,
      sections,
      visibleStopCount: timelineSegments.length + 1,
    };
  }

  function hasSimulationChunkEstimate(chunk) {
    return Number.isFinite(chunk.driveSeconds) && Number.isFinite(chunk.distanceMeters);
  }

  function hydrateSimulationStopTimeline(simulation) {
    const chunks = simulation.chunks || [];
    simulation.needsReview = chunks.some(chunk => chunk.validation?.status === "review");
    const hasCompleteEstimate = chunks.length > 0 && chunks.every(hasSimulationChunkEstimate);
    if (!hasCompleteEstimate) {
      simulation.driveSeconds = null;
      simulation.totalSeconds = null;
      simulation.distanceMeters = null;
    }
    const timeline = hasCompleteEstimate ? buildSimulationStopTimeline(simulation) : { segments: [], sections: [], visibleStopCount: 0 };
    simulation.stopTimeline = timeline.segments;
    simulation.chunkTimeProfiles = timeline.sections;
    simulation.visibleStopCount = timeline.visibleStopCount;
    return simulation;
  }

  async function requestRouteTimeSegmentRecalculation(payload) {
    const response = await window.fetch("/api/recalculate-route-time-segment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || "구간 경로 재설정 요청에 실패했습니다.");
    }
    return result;
  }

  function updateRouteSimulationCorrection(routeName, segmentIndex, waypoints, note = "") {
    const routeNameKey = normalizeRouteName(routeName);
    const currentSetting = getRouteSetting(routeNameKey);
    const currentCorrections = normalizeSimulationCorrections(currentSetting.simulationCorrections, routeNameKey);
    const nextSegmentCorrections = {
      ...currentCorrections.segmentCorrections,
      [String(segmentIndex)]: {
        enabled: true,
        waypoints: (Array.isArray(waypoints) ? waypoints : []).map(normalizeSimulationCorrectionWaypoint).filter(Boolean),
        note: String(note || "").trim(),
      },
    };
    routeSettings[routeNameKey] = {
      ...currentSetting,
      simulationCorrections: normalizeSimulationCorrections({
        ...currentCorrections,
        routeName: routeNameKey,
        updatedAt: new Date().toISOString(),
        segmentCorrections: nextSegmentCorrections,
      }, routeNameKey),
    };
    saveRouteSettings();
  }

  function clearRouteSimulationCorrection(routeName, segmentIndex) {
    const routeNameKey = normalizeRouteName(routeName);
    const currentSetting = getRouteSetting(routeNameKey);
    const currentCorrections = normalizeSimulationCorrections(currentSetting.simulationCorrections, routeNameKey);
    if (!currentCorrections.segmentCorrections[String(segmentIndex)]) {
      return;
    }
    const nextSegmentCorrections = {
      ...currentCorrections.segmentCorrections,
    };
    delete nextSegmentCorrections[String(segmentIndex)];
    routeSettings[routeNameKey] = {
      ...currentSetting,
      simulationCorrections: normalizeSimulationCorrections({
        ...currentCorrections,
        routeName: routeNameKey,
        updatedAt: new Date().toISOString(),
        segmentCorrections: nextSegmentCorrections,
      }, routeNameKey),
    };
    saveRouteSettings();
  }

  function syncUpdatedSimulationToReport(simulation) {
    if (!latestRouteTimeSimulationReport || !simulation) {
      return;
    }
    latestRouteTimeSimulationReport.routes.forEach((route) => {
      if (route.routeName !== simulation.routeName) {
        return;
      }
      (route.simulations || []).forEach((item) => {
        if (item.departureTime === simulation.departureTime) {
          item.driveSeconds = simulation.driveSeconds;
          item.distanceMeters = simulation.distanceMeters;
          item.totalSeconds = simulation.totalSeconds;
          item.chunks = simulation.chunks;
          item.dwellSecondsTotal = simulation.dwellSecondsTotal;
          item.researchProfile = simulation.researchProfile;
          item.stopTimeline = simulation.stopTimeline;
          item.chunkTimeProfiles = simulation.chunkTimeProfiles;
          item.visibleStopCount = simulation.visibleStopCount;
          item.needsReview = simulation.needsReview;
        }
      });
    });
  }

  async function recalculateRouteTimeSegment(reportId, routeName, departureTime, segmentIndex, forcedWaypoint = null, forcedWaypointOrder = null) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      throw new Error("최신 운행시간 시뮬레이션 결과를 찾지 못했습니다.");
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      throw new Error("재설정할 분석구간 결과를 찾지 못했습니다.");
    }
    const chunk = simulation.chunks?.[segmentIndex - 1];
    if (!chunk) {
      throw new Error("재설정할 분석구간을 찾지 못했습니다.");
    }
    const manualWaypoint = forcedWaypoint
      ? normalizeSimulationCorrectionWaypoint({
        ...forcedWaypoint,
        order: forcedWaypointOrder ?? forcedWaypoint?.order,
      })
      : null;
    const savedCorrection = getRouteSimulationCorrection(routeName, segmentIndex);
    const correctionWaypoints = manualWaypoint
      ? [manualWaypoint]
      : (Array.isArray(savedCorrection?.waypoints) ? savedCorrection.waypoints.map(normalizeSimulationCorrectionWaypoint).filter(Boolean).slice(0, 1) : []);
    if (!correctionWaypoints.length) {
      throw new Error("먼저 강제 포인트를 추가하세요.");
    }
    const baseStops = getSimulationSectionBaseStops(chunk.stops);
    const allPoints = mergeSegmentPointsWithCorrections(
      baseStops,
      correctionWaypoints.map((point, index) => buildCorrectionSimulationPoint(
        routeName,
        segmentIndex,
        point,
        index,
        baseStops.length + correctionWaypoints.length
      ))
    );
    const result = await requestRouteTimeSegmentRecalculation({
      routeName,
      departureTime,
      segmentIndex,
      segment: allPoints,
      reference: chunk.routeReference ?? buildSimulationRouteReference(chunk.originalChunkCoordinateGroups),
    });
    const updatedChunk = result.chunk;
    updatedChunk.routeReference = chunk.routeReference;
    updatedChunk.originalChunkCoordinateGroups = chunk.originalChunkCoordinateGroups;
    updatedChunk.originalChunkCoordinates = chunk.originalChunkCoordinates;
    simulation.chunks[segmentIndex - 1] = updatedChunk;
    recomputeSimulationDurations(simulation);
    updateRouteSimulationCorrection(routeName, segmentIndex, correctionWaypoints, "사용자 강제 포인트");
    syncUpdatedSimulationToReport(simulation);
    return {
      simulation,
      updatedChunk,
      correctionWaypoints,
    };
  }

  async function clearRouteTimeSegmentCorrection(reportId, routeName, departureTime, segmentIndex) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      throw new Error("최신 운행시간 시뮬레이션 결과를 찾지 못했습니다.");
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      throw new Error("초기화할 분석구간 결과를 찾지 못했습니다.");
    }
    const chunk = simulation.chunks?.[segmentIndex - 1];
    if (!chunk) {
      throw new Error("초기화할 분석구간을 찾지 못했습니다.");
    }
    const baseStops = getSimulationSectionBaseStops(chunk.stops);
    if (baseStops.length < 2) {
      throw new Error("기본 정류장 정보가 부족해 포인트를 초기화할 수 없습니다.");
    }
    const result = await requestRouteTimeSegmentRecalculation({
      routeName,
      departureTime,
      segmentIndex,
      segment: baseStops,
      reference: chunk.routeReference ?? buildSimulationRouteReference(chunk.originalChunkCoordinateGroups),
    });
    const updatedChunk = result.chunk;
    updatedChunk.routeReference = chunk.routeReference;
    updatedChunk.originalChunkCoordinateGroups = chunk.originalChunkCoordinateGroups;
    updatedChunk.originalChunkCoordinates = chunk.originalChunkCoordinates;
    simulation.chunks[segmentIndex - 1] = updatedChunk;
    recomputeSimulationDurations(simulation);
    clearRouteSimulationCorrection(routeName, segmentIndex);
    syncUpdatedSimulationToReport(simulation);
    return {
      simulation,
      updatedChunk,
    };
  }

  function recomputeSimulationDurations(simulation) {
    if (!simulation || !simulation.researchProfile) {
      return simulation;
    }
    const rawDriveSeconds = Math.round(simulation.chunks.reduce((sum, item) => sum + Number(item.driveSeconds || 0), 0));
    const baseDriveSeconds = rawDriveSeconds;
    const busDelaySeconds = Math.round(baseDriveSeconds * (Number(simulation.researchProfile.busDelayPercent || 0) / 100));
    const isDrawnPathMode = simulation.researchProfile.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN;
    simulation.researchProfile.drawnPathDriveSeconds = isDrawnPathMode ? rawDriveSeconds : 0;
    simulation.researchProfile.kakaoDriveSeconds = isDrawnPathMode ? 0 : rawDriveSeconds;
    simulation.researchProfile.baseAppliedDriveSeconds = Math.round(baseDriveSeconds);
    simulation.researchProfile.busDelaySeconds = Math.round(busDelaySeconds);
    simulation.researchProfile.appliedDriveSeconds = Math.round(baseDriveSeconds + busDelaySeconds);
    simulation.driveSeconds = Math.round(baseDriveSeconds + busDelaySeconds);
    simulation.distanceMeters = Number(simulation.chunks.reduce((sum, item) => sum + Number(item.distanceMeters || 0), 0).toFixed(1));
    simulation.totalSeconds = Math.round(simulation.driveSeconds + Number(simulation.dwellSecondsTotal || 0));
    hydrateSimulationStopTimeline(simulation);
    return simulation;
  }

  function buildRouteTimeSimulationReport(responsePayload, options, excludedRoutes = []) {
    options = normalizeRouteTimeSimulationOptions(options);
    const routes = Array.isArray(responsePayload?.routes) ? responsePayload.routes : [];
    const rows = [];
    routes.forEach((route) => {
      const originalPathCoordinates = buildRouteSimulationAnchorCoordinates(route.routeName);
      const isDrawnPathMode = options.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN;
      const originalGroupsByChunk = isDrawnPathMode ? [] : buildOriginalSimulationChunkGroups(
        originalPathCoordinates, route.simulations?.[0]?.chunks || []
      );
      route.simulations = (route.simulations || []).map((item) => {
        const researchProfile = buildRouteResearchProfile(route.routeName, item.distanceMeters, options);
        const baseDriveSeconds = Number(item.driveSeconds || 0);
        const busDelaySeconds = Math.round(baseDriveSeconds * (Number(researchProfile.busDelayPercent || 0) / 100));
        const adjustedDriveSeconds = baseDriveSeconds + busDelaySeconds;
        const adjustedDwellSeconds = Number(researchProfile.totalDwellSeconds || 0);
        researchProfile.pathMode = options.pathMode || ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN;
        researchProfile.drawnPathDriveSeconds = isDrawnPathMode ? Math.round(baseDriveSeconds) : 0;
        researchProfile.kakaoDriveSeconds = isDrawnPathMode ? 0 : Math.round(Number(item.driveSeconds || 0));
        researchProfile.baseAppliedDriveSeconds = Math.round(baseDriveSeconds);
        researchProfile.busDelaySeconds = Math.round(busDelaySeconds);
        researchProfile.appliedDriveSeconds = Math.round(adjustedDriveSeconds);
        const chunks = (Array.isArray(item.chunks) ? item.chunks : []).map((chunk, index) => {
          const originalChunkCoordinateGroups = isDrawnPathMode ? chunk.coordinateGroups : originalGroupsByChunk[index];
          return {
            ...chunk,
            chunkIndex: Number(chunk?.chunkIndex || index + 1),
            routeReference: route.segmentReferences?.[index],
            originalChunkCoordinateGroups,
            originalChunkCoordinates: flattenCoordinateGroups(originalChunkCoordinateGroups),
          };
        });
        const simulationRow = {
          routeName: route.routeName,
          stopCount: route.stopCount,
          segmentCount: route.segmentCount,
          timeLabel: item.label,
          departureTime: item.departureTime,
          driveSeconds: Math.round(adjustedDriveSeconds),
          dwellSecondsTotal: Math.round(adjustedDwellSeconds),
          totalSeconds: Math.round(adjustedDriveSeconds + adjustedDwellSeconds),
          distanceMeters: item.distanceMeters,
          chunks,
          originalPathCoordinates,
          researchProfile,
          pathWarnings: item.pathWarnings || [],
        };
        hydrateSimulationStopTimeline(simulationRow);
        rows.push(simulationRow);
        return {
          ...item,
          driveSeconds: simulationRow.driveSeconds,
          dwellSecondsTotal: simulationRow.dwellSecondsTotal,
          totalSeconds: simulationRow.totalSeconds,
          distanceMeters: simulationRow.distanceMeters,
          chunks,
          researchProfile,
          stopTimeline: simulationRow.stopTimeline,
          chunkTimeProfiles: simulationRow.chunkTimeProfiles,
          visibleStopCount: simulationRow.visibleStopCount,
          needsReview: simulationRow.needsReview,
        };
      });
      route.originalPathCoordinates = originalPathCoordinates;
    });

    return {
      id: `route-time-simulation-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      options,
      summary: {
        routeCount: routes.length,
        simulationRowCount: rows.length,
        timeSlotCount: Array.isArray(responsePayload?.departureSlots) ? responsePayload.departureSlots.length : 0,
      },
      departureSlots: responsePayload?.departureSlots || [],
      routes,
      rows,
      excludedRoutes,
    };
  }

  function escapeSpreadsheetXml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function buildSpreadsheetCellXml(value) {
    if (value == null || value === "") {
      return "<Cell><Data ss:Type=\"String\"></Data></Cell>";
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return `<Cell><Data ss:Type="Number">${value}</Data></Cell>`;
    }
    return `<Cell><Data ss:Type="String">${escapeSpreadsheetXml(value)}</Data></Cell>`;
  }

  function buildSpreadsheetWorksheetXml(name, rows) {
    const rowXml = (Array.isArray(rows) ? rows : [])
      .map((row) => `<Row>${(Array.isArray(row) ? row : []).map(buildSpreadsheetCellXml).join("")}</Row>`)
      .join("");
    return `<Worksheet ss:Name="${escapeSpreadsheetXml(name)}"><Table>${rowXml}</Table></Worksheet>`;
  }

  function buildStopTimelineInlineText(segments) {
    if (!Array.isArray(segments) || !segments.length) {
      return "정류장별 운행시간 정보가 없습니다.";
    }
    const parts = [String(segments[0].fromStopName || "-")];
    segments.forEach((segment) => {
      parts.push(`(${formatSimulationDurationLabel(segment.totalSeconds || 0)})`);
      parts.push(String(segment.toStopName || "-"));
    });
    return parts.join(" - ");
  }

  function buildStopTimelinePanelHtml(segments) {
    if (!Array.isArray(segments) || !segments.length) {
      return `<div class="timeline-empty">정류장별 운행시간 정보가 없습니다.</div>`;
    }
    const inlineText = buildStopTimelineInlineText(segments);
    const cardsHtml = segments.map((segment) => `
      <div class="timeline-card">
        <div class="timeline-card-route">${escapeHtml(segment.fromStopName || "-")} <span class="timeline-arrow">→</span> ${escapeHtml(segment.toStopName || "-")}</div>
        <div class="timeline-card-meta">
          <span>구간합 ${escapeHtml(formatSimulationDurationLabel(segment.totalSeconds || 0))}</span>
          <span>주행 ${escapeHtml(formatSimulationDurationLabel(segment.driveSeconds || 0))}</span>
          <span>정차 ${escapeHtml(formatSimulationDurationLabel(segment.dwellSeconds || 0))}</span>
          <span>누적 ${escapeHtml(formatSimulationDurationLabel(segment.elapsedSeconds || 0))}</span>
          ${segment.hiddenStopCount > 0 ? `<span>숨김포인트 ${escapeHtml(String(segment.hiddenStopCount))}개 포함</span>` : ""}
        </div>
      </div>
    `).join("");
    return `
      <div class="timeline-inline">${escapeHtml(inlineText)}</div>
      <div class="timeline-grid">${cardsHtml}</div>
    `;
  }

  function buildRouteTimeSimulationExcelWorkbook(report) {
    const summaryRows = [
      ["route_name", "time_label", "departure_time", "stop_count", "segment_count", "base_drive_minutes", "base_drive_time", "dwell_minutes", "dwell_time", "bus_delay_minutes", "bus_delay_time", "total_minutes", "total_time", "distance_km", "path_warnings", "base_dwell_seconds"],
    ];
    const stopRows = [
      ["route_name", "time_label", "departure_time", "stop_order", "stop_name", "ridership", "ridership_share_percent", "dwell_weight", "base_dwell_seconds", "applied_dwell_seconds", "applied_dwell_time", "is_terminal"],
    ];
    const timelineRows = [
      ["route_name", "time_label", "departure_time", "segment_order", "from_stop", "to_stop", "drive_seconds", "drive_time", "dwell_seconds", "dwell_time", "segment_total_seconds", "segment_total_time", "elapsed_seconds", "elapsed_time", "hidden_point_count"],
    ];

    report.rows.forEach((row) => {
      const baseDriveSeconds = row.researchProfile?.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN
        ? Number(row.researchProfile?.drawnPathDriveSeconds || 0)
        : Number(row.researchProfile?.kakaoDriveSeconds || 0);
      const dwellSeconds = Number(row.dwellSecondsTotal || 0);
      const busDelaySeconds = Number(row.researchProfile?.busDelaySeconds || 0);
      const totalSeconds = row.totalSeconds;
      const hasEstimate = Number.isFinite(totalSeconds);
      summaryRows.push([
        row.routeName,
        row.timeLabel,
        row.departureTime,
        Number(row.stopCount || 0),
        Number(row.segmentCount || 0),
        hasEstimate ? Number((baseDriveSeconds / 60).toFixed(1)) : "",
        hasEstimate ? formatSimulationDurationLabel(baseDriveSeconds) : "",
        Number((dwellSeconds / 60).toFixed(1)),
        formatSimulationDurationLabel(dwellSeconds),
        hasEstimate ? Number((busDelaySeconds / 60).toFixed(1)) : "",
        hasEstimate ? formatSimulationDurationLabel(busDelaySeconds) : "",
        hasEstimate ? Number((totalSeconds / 60).toFixed(1)) : "",
        hasEstimate ? formatSimulationDurationLabel(totalSeconds) : "시간 산출 불가",
        hasEstimate ? Number((row.distanceMeters / 1000).toFixed(2)) : "",
        [...(row.pathWarnings || []), ...getSimulationValidationMessages(row)].join("\n"),
        Number(row.researchProfile?.baseDwellSeconds ?? normalizeStopDwellSeconds(report.options?.stopDwellSeconds)),
      ]);

      (row.researchProfile?.stopDetails || []).forEach((stop, index) => {
        const appliedDwellSeconds = Number(stop.dwellSeconds || 0);
        stopRows.push([
          row.routeName,
          row.timeLabel,
          row.departureTime,
          index + 1,
          stop.name || "",
          stop.ridership == null ? "" : Number(stop.ridership),
          stop.sharePercent == null ? "" : Number(Number(stop.sharePercent).toFixed(2)),
          stop.dwellWeight == null ? "" : Number(Number(stop.dwellWeight).toFixed(2)),
          Number(row.researchProfile?.baseDwellSeconds ?? normalizeStopDwellSeconds(report.options?.stopDwellSeconds)),
          appliedDwellSeconds,
          formatSimulationDurationLabel(appliedDwellSeconds),
          stop.isTerminal === true ? "Y" : "",
        ]);
      });

      (row.stopTimeline || []).forEach((segment) => {
        const driveSeconds = Number(segment.driveSeconds || 0);
        const segmentDwellSeconds = Number(segment.dwellSeconds || 0);
        const segmentTotalSeconds = Number(segment.totalSeconds || 0);
        const elapsedSeconds = Number(segment.elapsedSeconds || 0);
        timelineRows.push([
          row.routeName,
          row.timeLabel,
          row.departureTime,
          Number(segment.order || 0),
          segment.fromStopName || "",
          segment.toStopName || "",
          driveSeconds,
          formatSimulationDurationLabel(driveSeconds),
          segmentDwellSeconds,
          formatSimulationDurationLabel(segmentDwellSeconds),
          segmentTotalSeconds,
          formatSimulationDurationLabel(segmentTotalSeconds),
          elapsedSeconds,
          formatSimulationDurationLabel(elapsedSeconds),
          Number(segment.hiddenStopCount || 0),
        ]);
      });
    });

    const worksheets = [
      buildSpreadsheetWorksheetXml("Simulation Summary", summaryRows),
      buildSpreadsheetWorksheetXml("Stop Details", stopRows),
      buildSpreadsheetWorksheetXml("Stop Timeline", timelineRows),
    ];
    if (report.excludedRoutes?.length) {
      worksheets.push(buildSpreadsheetWorksheetXml("제외된 노선", [
        ["노선", "제외 사유"],
        ...report.excludedRoutes.map(({ routeName, reason }) => [routeName, reason]),
      ]));
    }

    return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?>` +
      `<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet" xmlns:html="http://www.w3.org/TR/REC-html40">` +
      `<DocumentProperties xmlns="urn:schemas-microsoft-com:office:office"><Author>OpenAI Codex</Author><Created>${escapeSpreadsheetXml(new Date().toISOString())}</Created></DocumentProperties>` +
      `<Styles><Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Bottom"/><Borders/><Font/><Interior/><NumberFormat/><Protection/></Style></Styles>` +
      `${worksheets.join("")}</Workbook>`;
  }

  function downloadRouteTimeSimulationExcel(report = latestRouteTimeSimulationReport) {
    if (!report || !report.rows?.length) {
      setStatus("다운로드할 운행시간 시뮬레이션 결과가 없습니다.", true);
      return;
    }
    const workbookXml = buildRouteTimeSimulationExcelWorkbook(report);
    const blob = new Blob(["\uFEFF", workbookXml], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `route-time-simulation-${formatAutoSaveTimestamp()}.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatus(`운행시간 시뮬레이션 결과 ${report.rows.length}행을 3시트 엑셀로 다운로드했습니다.`, false);
  }

  function formatSimulationChunkValidation(chunk) {
    const validation = chunk?.validation;
    const originalStops = validation?.originalStopNames?.length
      ? `정류장 원본 좌표 적용 (${validation.originalStopNames.join(", ")})`
      : "";
    if (validation?.status === "review") {
      const label = hasSimulationChunkEstimate(chunk) ? "확인 필요" : "예측값 없음";
      return [label, validation.reason, originalStops].filter(Boolean).join(" · ");
    }
    const offsets = [
      validation?.originOffsetMeters ? `출발 좌표 ${validation.originOffsetMeters}m 진행 방향으로` : "",
      validation?.destinationOffsetMeters ? `도착 좌표 ${validation.destinationOffsetMeters}m 앞당김` : "",
      originalStops,
      validation?.automaticGuideCount ? `자동 유도점 ${validation.automaticGuideCount}개` : "",
    ].filter(Boolean);
    return offsets.length ? `카카오 요청 보정 · ${offsets.join(" / ")}${validation.rejectedReason ? ` · ${validation.rejectedReason}` : ""}` : "";
  }

  function getSimulationValidationMessages(simulation) {
    return (simulation.chunks || []).flatMap((chunk) => {
      const message = formatSimulationChunkValidation(chunk);
      return message ? [`구간 ${chunk.chunkIndex}: ${message}`] : [];
    });
  }

  function buildRouteTimeSimulationRowsHtml(route) {
    return (route.simulations || []).map((item) => {
      const baseDriveSeconds = item.researchProfile?.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN
        ? Number(item.researchProfile?.drawnPathDriveSeconds || 0)
        : Number(item.researchProfile?.kakaoDriveSeconds || 0);
      const hasEstimate = Number.isFinite(item.totalSeconds);
      const reviewSections = (item.chunks || []).filter(chunk => chunk.validation?.status === "review");
      const reviewLabels = [
        ["확인 필요", reviewSections.filter(chunk => !chunk.validation.roadEventCode)],
        ["보조 예측", reviewSections.filter(chunk => chunk.validation.roadEventCode)],
      ].filter(([, sections]) => sections.length).map(([label, sections]) => {
        const numbers = sections.map(chunk => chunk.chunkIndex).join(", ");
        const details = sections.map(chunk => `구간 ${chunk.chunkIndex} · ${chunk.validation.reason}`).join("\n");
        return `<span class="simulation-review" title="${escapeHtml(details)}">${escapeHtml(`${label} · 구간 ${numbers}`)}</span>`;
      }).join("");
      return `
      <tr class="simulation-row">
        <td>${escapeHtml(item.label)}</td>
        <td>${escapeHtml(item.departureTime)}</td>
        <td>${hasEstimate ? escapeHtml(formatSimulationDurationLabel(baseDriveSeconds)) : "-"}</td>
        <td>${escapeHtml(formatSimulationDurationLabel(item.dwellSecondsTotal))}</td>
        <td>${hasEstimate ? escapeHtml(formatSimulationDurationLabel(item.researchProfile?.busDelaySeconds || 0)) : "-"}</td>
        <td><strong>${hasEstimate ? escapeHtml(formatSimulationDurationLabel(item.totalSeconds)) : "시간 산출 불가"}</strong>
          ${reviewLabels}
        </td>
        <td>${hasEstimate ? `${escapeHtml((item.distanceMeters / 1000).toFixed(2))}km` : "-"}</td>
        <td style="white-space:nowrap;display:flex;gap:8px;flex-wrap:wrap;">
          ${hasEstimate ? `<button type="button" data-route-detail-toggle="${escapeHtml(route.routeName)}" data-route-time="${escapeHtml(item.departureTime)}">정류장별 시간</button>` : ""}
          <button type="button" data-route-map="${escapeHtml(route.routeName)}" data-route-time="${escapeHtml(item.departureTime)}">경로보기</button>
          <button type="button" data-route-log="${escapeHtml(route.routeName)}" data-route-time="${escapeHtml(item.departureTime)}">계산로그</button>
        </td>
      </tr>
      <tr class="timeline-detail-row" data-route-detail-row="${escapeHtml(route.routeName)}" data-route-time="${escapeHtml(item.departureTime)}" hidden>
        <td colspan="8">
          ${buildStopTimelinePanelHtml(item.stopTimeline || [])}
        </td>
      </tr>
    `;
    }).join("");
  }

  function buildRouteTimeSimulationLogText(simulation) {
    if (!simulation) {
      return "계산 로그를 찾지 못했습니다.";
    }
    const research = simulation.researchProfile || {};
    const baseDwellSeconds = normalizeStopDwellSeconds(research.baseDwellSeconds);
    const hasEstimate = Number.isFinite(simulation.totalSeconds);
    const durationLabel = seconds => hasEstimate ? formatSimulationDurationLabel(seconds) : "시간 산출 불가";
    const lines = [
      `노선: ${simulation.routeName || "-"}`,
      `시간대: ${simulation.timeLabel || "-"}`,
      `출발시각: ${simulation.departureTime || "-"}`,
      `정류장 수: ${simulation.stopCount || 0}`,
      `구간 수: ${simulation.segmentCount || 0}`,
      `총 주행시간: ${durationLabel(simulation.driveSeconds)}`,
      `총 정차 보정: ${formatSimulationDurationLabel(simulation.dwellSecondsTotal || 0)}`,
      `총 운행시간: ${durationLabel(simulation.totalSeconds)}`,
      `총 거리: ${hasEstimate ? `${(simulation.distanceMeters / 1000).toFixed(2)}km` : "-"}`,
      ...(simulation.needsReview && hasEstimate ? ["확인 필요 · 아래 구간별 계산 로그에서 경로와 도로 통제 조건을 확인하세요."] : []),
      "",
      "[연구 기반 적용값]",
      `경로 기준: ${research.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO ? "카카오 미래 길찾기 경로" : "사용자 KML 그린 경로 고정"}`,
      `기준 날짜: ${research.selectedDate || "-"}`,
      `요일 유형: ${research.dayTypeLabel || "-"}`,
      `자동 감지 권역: ${research.region || "-"}`,
      `권역 평균 버스속도: ${Number(research.regionAverageSpeedKmh || 0).toFixed(1)}km/h`,
      `버스지체보정률: ${Number(research.busDelayPercent ?? DEFAULT_BUS_DELAY_PERCENT).toFixed(1)}%`,
      `기준 정류장 대기시간: ${baseDwellSeconds}초`,
      `탑승자 입력 정류장: ${research.ridershipStopCount || 0}개 / 총합 ${Number(research.totalRidership || 0).toLocaleString("ko-KR")}`,
      `경로유도점 수: ${research.virtualStopCount || 0}개`,
      `권역 속도 기준 주행시간: ${durationLabel(research.regionalDriveSeconds)}`,
      `기준 주행시간: ${research.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO ? `카카오 미래 길찾기 ${durationLabel(research.kakaoDriveSeconds)}` : `KML 선형거리 / 권역 평균속도 ${durationLabel(research.drawnPathDriveSeconds)}`} / 권역속도 참고값 ${durationLabel(research.regionalDriveSeconds)}`,
      `버스지체보정 추가시간: ${durationLabel(research.busDelaySeconds)}`,
      `최종 적용 주행시간: 기준 주행시간 + 버스지체보정 = ${durationLabel(simulation.driveSeconds)}`,
      `최종 적용 정차보정: 마지막 정류장 제외, 정류장별 ${baseDwellSeconds}초 x 승객비중 가중치 = ${formatSimulationDurationLabel(simulation.dwellSecondsTotal || 0)}`,
      `적용식: ${research.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO ? "(카카오 미래 길찾기 주행시간 x (1 + 버스지체보정률))" : "(KML 그린 경로 거리 / 권역 평균 버스속도 x (1 + 버스지체보정률))"} + 정류장별 정차보정`,
      "",
      "[구간별 계산 로그]",
    ];
    (simulation.pathWarnings || []).forEach(warning => lines.push(`경로 확인: ${warning}`));
    (simulation.chunks || []).forEach((chunk, index) => {
      const validation = formatSimulationChunkValidation(chunk);
      const hasChunkEstimate = hasSimulationChunkEstimate(chunk);
      const stopLines = (chunk.stops || []).map((stop, stopIndex) => (
        `  ${stopIndex + 1}. ${stop.name || "-"}${stop.isSimulationCorrection ? " [보정포인트]" : (stop.isVirtual ? " [가상]" : "")}`
        + ` / 원본=(${Number((Number.isFinite(stop.originalLng) ? stop.originalLng : stop.lng) || 0).toFixed(7)}, ${Number((Number.isFinite(stop.originalLat) ? stop.originalLat : stop.lat) || 0).toFixed(7)})`
        + ` / 스냅=(${Number((Number.isFinite(stop.snappedLng) ? stop.snappedLng : stop.lng) || 0).toFixed(7)}, ${Number((Number.isFinite(stop.snappedLat) ? stop.snappedLat : stop.lat) || 0).toFixed(7)})`
        + ` / 스냅거리=${stop.snapDistanceMeters == null ? "-" : `${stop.snapDistanceMeters}m`}`
      ));
      lines.push(
        `구간 ${index + 1}`,
        ...(validation ? [`- ${validation}`] : []),
        `- 포함 정류장: ${(chunk.stops || []).filter(isDisplayableSimulationStop).length}개`,
        `- 포함 경로유도점: ${(chunk.stops || []).filter((stop) => isVirtualRoutingPoint(stop) && !stop.isSimulationCorrection).length}개`,
        `- origin: ${chunk.originParam || "-"}`,
        ...(Number.isFinite(chunk.originHeadingDegrees) ? [`- 출발 방향 ${chunk.originHeadingDegrees}°`] : []),
        `- destination: ${chunk.destinationParam || "-"}`,
        `- waypoints: ${chunk.waypointsParam || "-"}`,
        `- attempts: ${chunk.attempts || 0}`,
        `- sections: ${chunk.sectionCount || 0}`,
        `- drive: ${hasChunkEstimate ? formatSimulationDurationLabel(chunk.driveSeconds) : "예측값 없음"}`,
        `- distance: ${hasChunkEstimate ? `${(chunk.distanceMeters / 1000).toFixed(2)}km` : "-"}`,
        `- 최종 요청 순서:`,
        ...((chunk.stops || []).map((stop, orderIndex) => {
          const pointType = stop.isSimulationCorrection ? "강제포인트" : (stop.isVirtual ? "가상포인트" : "정류장");
          const pathOrder = Number.isFinite(Number(stop.pathIndex)) ? String(stop.pathIndex) : "-";
          const requestedOrder = Number.isFinite(Number(stop.requestedOrder)) ? String(stop.requestedOrder) : "-";
          return `  ${orderIndex + 1}. [${pointType}] ${stop.name || "-"} / pathIndex=${pathOrder} / requestedOrder=${requestedOrder}`;
        })),
        `- 정류장 목록:`,
        ...stopLines,
        ""
      );
    });
    return lines.join("\n");
  }

  function openRouteTimeSimulationLogWindow(reportId, routeName, departureTime) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      setStatus("표시할 운행시간 시뮬레이션 로그를 찾지 못했습니다. 다시 실행해 주세요.", true);
      return;
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      setStatus("표시할 계산 로그 결과를 찾지 못했습니다.", true);
      return;
    }
    if (routeTimeInlineWindowMode) {
      const logText = buildRouteTimeSimulationLogText(simulation);
      const inlineLogHtml = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(routeName)} 계산 로그</title><style>:root{color-scheme:light;--line:#d8e1ec;--text:#172033;--muted:#64758d;}*{box-sizing:border-box;}body{margin:0;padding:24px;background:linear-gradient(180deg,#fbfdff 0%,#eef3f9 100%);color:var(--text);font:14px/1.6 "Segoe UI","Malgun Gothic",sans-serif;}.wrap{max-width:1080px;margin:0 auto;display:grid;gap:16px;}.card{padding:18px;border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:0 12px 28px rgba(16,24,40,.06);}h1{margin:0 0 6px;font-size:26px;}p{margin:0;color:var(--muted);}.actions{display:flex;gap:10px;flex-wrap:wrap;}button{padding:10px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--text);font:inherit;cursor:pointer;}pre{margin:0;white-space:pre-wrap;word-break:break-word;font:13px/1.7 Consolas,"Courier New",monospace;color:#1e293b;background:#f8fbff;border:1px solid var(--line);border-radius:14px;padding:16px;min-height:420px;}</style></head><body><div class="wrap"><div class="card"><h1>${escapeHtml(routeName)} 계산 로그</h1><p>${escapeHtml(departureTime)} 기준 시뮬레이션 세부 계산값입니다.</p></div><div class="card"><div class="actions"><button type="button" id="inline-log-close">닫기</button></div></div><div class="card"><pre>${escapeHtml(logText || "계산 로그가 비어 있습니다.")}</pre></div></div><script>document.getElementById("inline-log-close")?.addEventListener("click",()=>window.parent.__wonderLinxRouteTime?.closeInlineWindow());</script></body></html>`;
      const inlineWindow = openRouteTimeInlineWindow(inlineLogHtml, `${routeName} 계산 로그`, "log");
      if (!inlineWindow) {
        setStatus("팝업과 인앱 창을 모두 열 수 없습니다. 브라우저 창 설정을 확인해 주세요.", true);
        return;
      }
      setStatus("Codex 인앱 창에서 계산 로그를 열었습니다.", false);
      return;
    }
    const logWindow = window.open("", `route-time-log-${routeName}-${departureTime}`, "width=980,height=860,resizable=yes,scrollbars=yes");
    if (!logWindow) {
      setStatus("팝업이 차단되었습니다. 계산 로그 창을 허용해 주세요.", true);
      return;
    }
    const logText = buildRouteTimeSimulationLogText(simulation);
    logWindow.document.open();
    logWindow.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(routeName)} 계산 로그</title><style>:root{color-scheme:light;--line:#d8e1ec;--text:#172033;--muted:#64758d;}*{box-sizing:border-box;}body{margin:0;padding:24px;background:linear-gradient(180deg,#fbfdff 0%,#eef3f9 100%);color:var(--text);font:14px/1.6 "Segoe UI","Malgun Gothic",sans-serif;}.wrap{max-width:1080px;margin:0 auto;display:grid;gap:16px;}.card{padding:18px;border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:0 12px 28px rgba(16,24,40,.06);}h1{margin:0 0 6px;font-size:26px;}p{margin:0;color:var(--muted);}.actions{display:flex;gap:10px;flex-wrap:wrap;}button{padding:10px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--text);font:inherit;cursor:pointer;}pre{margin:0;white-space:pre-wrap;word-break:break-word;font:13px/1.7 Consolas,"Courier New",monospace;color:#1e293b;background:#f8fbff;border:1px solid var(--line);border-radius:14px;padding:16px;min-height:420px;}</style></head><body><div class="wrap"><div class="card"><h1>${escapeHtml(routeName)} 계산 로그</h1><p>${escapeHtml(departureTime)} 기준 시뮬레이션 세부 계산값입니다.</p></div><div class="card"><div class="actions"><button type="button" onclick="window.close()">닫기</button></div></div><div class="card"><pre>${escapeHtml(logText || "계산 로그가 비어 있습니다.")}</pre></div></div></body></html>`);
    logWindow.document.close();
    logWindow.focus();
  }

  function buildRouteTimeSimulationResultsWindowHtml(report) {
    const isDrawnPathMode = report.options?.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN;
    const baseDwellSeconds = normalizeStopDwellSeconds(report.options?.stopDwellSeconds);
    const excludedRoutes = report.excludedRoutes || [];
    const reviewChunks = report.rows.filter(row => Number.isFinite(row.totalSeconds))
      .flatMap(row => (row.chunks || []).filter(chunk => chunk.validation?.status === "review"));
    const routeCards = (report.routes || []).map((route) => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <h2>${escapeHtml(route.routeName)}</h2>
            <p class="meta">정류장 ${escapeHtml(String(route.stopCount))}개 / 청크 ${escapeHtml(String(route.segmentCount))}개</p>
            ${(route.simulations?.[0]?.pathWarnings || []).map(warning => `<p>${escapeHtml(warning)}</p>`).join("")}
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>시간대</th><th>출발시각</th><th>예상 주행시간</th><th>정차 보정</th><th>버스지체보정</th><th>예상 총 운행시간</th><th>거리</th><th>지도</th></tr></thead>
            <tbody>${buildRouteTimeSimulationRowsHtml(route) || "<tr><td colspan=\"8\">결과 없음</td></tr>"}</tbody>
          </table>
        </div>
      </div>
    `).join("");

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>운행시간 시뮬레이션 결과</title>
  <style>
    :root { color-scheme: light; --bg:#f4f7fb; --card:#ffffff; --line:#d8e1ec; --text:#172033; --muted:#64758d; --accent:#1f6feb; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; background:linear-gradient(180deg,#fbfdff 0%,#eef3f9 100%); color:var(--text); font:14px/1.5 "Segoe UI","Malgun Gothic",sans-serif; }
    .wrap { max-width:1440px; margin:0 auto; display:grid; gap:16px; }
    .hero, .card { padding:18px; border:1px solid var(--line); border-radius:18px; background:var(--card); box-shadow:0 12px 28px rgba(16,24,40,.06); }
    .hero h1 { margin:0 0 6px; font-size:28px; }
    .hero p, .meta { margin:0; color:var(--muted); }
    .actions { display:flex; gap:10px; flex-wrap:wrap; }
    button { padding:10px 14px; border:1px solid var(--line); border-radius:999px; background:#fff; color:var(--text); font:inherit; cursor:pointer; }
    .primary { border-color:#bcd3ff; background:#eaf2ff; color:var(--accent); font-weight:700; }
    .cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }
    .stat strong { display:block; font-size:30px; }
    .stat p { margin:4px 0 0; color:var(--muted); }
    .results { display:grid; gap:14px; }
    table { width:100%; border-collapse:collapse; font-size:13px; }
    th, td { padding:10px 12px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }
    thead th { background:#f8fbff; position:sticky; top:0; }
    .table-wrap { max-height:320px; overflow:auto; border:1px solid var(--line); border-radius:14px; margin-top:12px; }
    .note { color:var(--muted); font-size:12px; }
    .simulation-row { background:#fff; }
    .simulation-review { display:block; margin-top:4px; color:#92400e; font-size:12px; font-weight:600; }
    .timeline-detail-row td { background:#f8fbff; }
    .timeline-inline { padding:12px 14px; border:1px solid var(--line); border-radius:12px; background:#fff; font-weight:600; line-height:1.7; }
    .timeline-grid { display:grid; gap:10px; margin-top:12px; }
    .timeline-card { padding:12px 14px; border:1px solid var(--line); border-radius:12px; background:#fff; }
    .timeline-card-route { font-weight:700; }
    .timeline-card-meta { display:flex; gap:10px; flex-wrap:wrap; margin-top:6px; color:var(--muted); font-size:12px; }
    .timeline-arrow { color:var(--muted); }
    .timeline-empty { padding:14px; border:1px dashed var(--line); border-radius:12px; color:var(--muted); background:#fff; }
    @media (max-width: 900px) { body { padding:16px; } .cards { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>운행시간 시뮬레이션 결과</h1>
      <p>노선 ${escapeHtml(String(report.summary.routeCount))}개 / 시간대 ${escapeHtml(String(report.summary.timeSlotCount))}개 / 결과 ${escapeHtml(String(report.summary.simulationRowCount))}행</p>
      <p class="meta">생성 시각: ${escapeHtml(new Date(report.generatedAt).toLocaleString("ko-KR"))}</p>
      <p class="meta">경로 기준: ${isDrawnPathMode ? "사용자 KML 그린 경로 고정 · 카카오 경로 재탐색 없음" : "카카오 미래 길찾기 경로"}</p>
      <p class="meta">기준 날짜: ${escapeHtml(String(report.options?.selectedDate || "-"))} / 버스지체보정률: ${escapeHtml(String(Number(report.options?.busDelayPercent ?? DEFAULT_BUS_DELAY_PERCENT).toFixed(1)))}% / 정류장별 기본 대기시간: ${escapeHtml(String(baseDwellSeconds))}초 / 계산식: <code>${isDrawnPathMode ? "(KML 그린 경로 거리 / 권역 평균 버스속도 x (1 + 버스지체보정률)) + 정류장별 정차보정" : "(카카오 미래 길찾기 주행시간 x (1 + 버스지체보정률)) + 정류장별 정차보정"}</code></p>
    </div>
    <div class="cards">
      <div class="card stat"><strong>${escapeHtml(String(report.summary.routeCount))}</strong><p>분석 노선</p></div>
      <div class="card stat"><strong>${escapeHtml(String(report.summary.timeSlotCount))}</strong><p>시간대 개수</p></div>
      <div class="card stat"><strong>${escapeHtml(String(report.summary.simulationRowCount))}</strong><p>결과 행 수</p></div>
    </div>
    <div class="card">
      <div class="actions">
        <button type="button" id="back-to-simulation-console"><span aria-hidden="true">←</span> 실행 콘솔로 돌아가기</button>
        <button class="primary" type="button" id="download-simulation-csv-button">엑셀 다운로드</button>
        <button type="button" id="close-window-button">닫기</button>
      </div>
      <p class="note" id="simulation-console-unavailable" role="status" hidden>이전 실행 콘솔이 닫혀 있습니다.</p>
      <p class="note" style="margin-top:12px;">${isDrawnPathMode ? "결과는 사용자가 그린 KML 선형의 정류장 구간별 거리에 권역 평균 버스속도와 버스지체보정률을 적용한 값입니다." : "결과는 카카오 미래 길찾기 주행시간에 버스지체보정률을 적용한 값입니다."} 정류장별 기본 대기시간 ${escapeHtml(String(baseDwellSeconds))}초에 승객 비중 가중치를 적용하며, 마지막 정류장과 경로유도점은 정차보정에서 제외합니다.</p>
      ${reviewChunks.some(chunk => !chunk.validation.roadEventCode) ? `
      <p class="simulation-review">확인 필요가 표시된 시간에는 검증을 통과하지 못한 카카오 경로의 주행시간이 포함됩니다. 경로보기에서 해당 구간을 원본과 비교하고 경로유도점을 조정하세요.</p>` : ""}
      ${reviewChunks.some(chunk => chunk.validation.roadEventCode) ? `
      <p class="simulation-review">보조 예측 구간은 출발·도착점 주변의 도로 통제를 제외해 계산했습니다. 실제 운행 가능 여부는 해당 도로의 통제 정보를 확인하세요.</p>` : ""}
    </div>
    ${excludedRoutes.length ? `
    <section class="card">
      <h2>계산에서 제외된 노선 ${excludedRoutes.length}개</h2>
      <ul>${excludedRoutes.map(({ routeName, reason }) => `<li><strong>${escapeHtml(routeName)}</strong> — ${escapeHtml(reason)}</li>`).join("")}</ul>
    </section>` : ""}
    <div class="results">${routeCards || "<div class=\"card\">결과가 없습니다.</div>"}</div>
  </div>
  <script>
    const hostWindow = window.opener || window.parent;
    const isInline = Boolean(window.frameElement);
    const backButton = document.getElementById("back-to-simulation-console");
    if (backButton) backButton.hidden = isInline;
    backButton?.addEventListener("click", () => {
      if (hostWindow?.__wonderLinxRouteTime?.showConsole(${JSON.stringify(report.id)})) {
        if (!isInline) window.close();
      } else {
        document.getElementById("simulation-console-unavailable").hidden = false;
      }
    });
    document.getElementById("download-simulation-csv-button")?.addEventListener("click", () => {
      if (hostWindow?.__wonderLinxRouteTime) {
        hostWindow.__wonderLinxRouteTime.download(${JSON.stringify(report.id)});
      }
    });
    document.querySelectorAll("[data-route-map]").forEach((button) => {
      button.addEventListener("click", () => {
        if (hostWindow?.__wonderLinxRouteTime) {
          hostWindow.__wonderLinxRouteTime.showMap(${JSON.stringify(report.id)}, button.dataset.routeMap, button.dataset.routeTime);
        }
      });
    });
    document.querySelectorAll("[data-route-detail-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const row = Array.from(document.querySelectorAll("[data-route-detail-row]")).find((candidate) => (
          candidate.dataset.routeDetailRow === button.dataset.routeDetailToggle
          && candidate.dataset.routeTime === button.dataset.routeTime
        ));
        if (!row) {
          return;
        }
        const isHidden = row.hasAttribute("hidden");
        if (isHidden) {
          row.removeAttribute("hidden");
          button.textContent = "정류장별 시간 닫기";
        } else {
          row.setAttribute("hidden", "");
          button.textContent = "정류장별 시간";
        }
      });
    });
    document.querySelectorAll("[data-route-log]").forEach((button) => {
      button.addEventListener("click", () => {
        if (hostWindow?.__wonderLinxRouteTime) {
          hostWindow.__wonderLinxRouteTime.showLog(${JSON.stringify(report.id)}, button.dataset.routeLog, button.dataset.routeTime);
        }
      });
    });
    document.getElementById("close-window-button")?.addEventListener("click", () => {
      if (window.frameElement && hostWindow?.__wonderLinxRouteTime?.closeInlineWindow) {
        hostWindow.__wonderLinxRouteTime.closeInlineWindow();
      } else {
        window.close();
      }
    });
  </script>
</body>
</html>`;
  }

  function closeRouteTimeInlineWindow() {
    if (routeTimeInlineModalBodyEl) {
      routeTimeInlineModalBodyEl.replaceChildren();
    }
    routeTimeInlineModalEl?.classList.add("is-hidden");
    routeTimeInlineModalEl?.setAttribute("aria-hidden", "true");
    if (routeTimeInlineModalBackEl) routeTimeInlineModalBackEl.hidden = true;
    routeTimeSettingsWindowRef = null;
    routeTimeConsoleWindowRef = null;
    routeTimeConsoleReportId = null;
    routeTimeInlineWindowMode = "";
    routeTimeInlineFrameEl = null;
    routeTimeInlineConsoleFrameEl = null;
  }

  function openRouteTimeInlineWindow(html, title, mode = "generic") {
    if (!routeTimeInlineModalEl || !routeTimeInlineModalBodyEl) {
      return null;
    }
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.setAttribute("aria-label", title);
    routeTimeInlineModalTitleEl && (routeTimeInlineModalTitleEl.textContent = title);
    if (routeTimeInlineConsoleFrameEl && mode !== "settings" && mode !== "console") {
      // Keep the execution console connected so its log and result button survive navigation.
      routeTimeInlineConsoleFrameEl.hidden = true;
      if (routeTimeInlineFrameEl !== routeTimeInlineConsoleFrameEl) routeTimeInlineFrameEl?.remove();
      routeTimeInlineModalBodyEl.append(frame);
    } else {
      routeTimeInlineModalBodyEl.replaceChildren(frame);
      routeTimeInlineConsoleFrameEl = mode === "console" ? frame : null;
    }
    routeTimeInlineFrameEl = frame;
    routeTimeInlineModalEl.classList.remove("is-hidden");
    routeTimeInlineModalEl.setAttribute("aria-hidden", "false");
    routeTimeInlineWindowMode = String(mode || "generic");
    if (routeTimeInlineModalBackEl) routeTimeInlineModalBackEl.hidden = mode !== "results";
    frame.srcdoc = String(html || "").replace(/\bwindow\.opener\b/g, "window.parent");
    return frame.contentWindow;
  }

  function openRouteTimePopupWindow(html, windowName, features) {
    const popup = window.open("", windowName, features);
    if (!popup) {
      return null;
    }
    try {
      popup.document.open();
      popup.document.write(String(html || ""));
      popup.document.close();
      popup.focus();
      // Embedded browsers can return a window handle without showing its contents.
      if (popup.closed || popup.innerWidth === 0 || popup.innerHeight === 0) {
        if (!popup.closed) {
          popup.close();
        }
        return null;
      }
      return popup;
    } catch (error) {
      try {
        popup.close();
      } catch (_closeError) {
        // Ignore cleanup failures from a blocked or closed popup.
      }
      setStatus(error.message || "새 창을 열지 못했습니다.", true);
      return null;
    }
  }

  function runRouteTimeSimulationInHost(groupKey, options) {
    const run = () => window.__wonderLinxRouteTime.run(groupKey, options);
    if (!routeTimeInlineWindowMode || !routeTimeInlineFrameEl) {
      run();
      return;
    }
    let attempts = 0;
    const waitForConsoleApi = () => {
      const consoleWindow = routeTimeConsoleWindowRef;
      if (consoleWindow && typeof consoleWindow.__setSimulationConsoleState === "function") {
        run();
        return;
      }
      attempts += 1;
      if (attempts >= 40) {
        run();
        return;
      }
      window.setTimeout(waitForConsoleApi, 50);
    };
    waitForConsoleApi();
  }

  function startRouteTimeSimulationFromSettings(groupKey, options) {
    const normalizedOptions = normalizeRouteTimeSimulationOptions({ ...options, pathMode: ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO });
    const { selectedRouteNames } = normalizedOptions;
    const estimatedSlotCount = Math.max(1, buildSimulationDepartureSlots(normalizedOptions).length);
    const pendingHtml = buildRouteTimeSimulationPendingWindowHtml({
      routeCount: selectedRouteNames.length,
      timeSlotCount: estimatedSlotCount,
      requestCount: selectedRouteNames.length * estimatedSlotCount,
      activeLabel: "실행 요청 접수",
      statusText: "시뮬레이션 세션을 초기화하는 중입니다.",
      progress: 6,
    });
    const consoleWindow = routeTimeInlineWindowMode
      ? null
      : openRouteTimePopupWindow(
        pendingHtml,
        "route-time-simulation-console",
        "width=1320,height=940,resizable=yes,scrollbars=yes"
      );
    if (!consoleWindow) {
      routeTimeConsoleWindowRef = openRouteTimeInlineWindow(pendingHtml, "운행시간 시뮬레이션 실행 콘솔", "console");
      if (!routeTimeConsoleWindowRef) {
        setStatus("팝업과 인앱 창을 모두 열 수 없습니다. 브라우저 창 설정을 확인해 주세요.", true);
        return;
      }
      setStatus("Codex 인앱 창에서 운행시간 시뮬레이션을 실행 중입니다.", false);
    } else {
      routeTimeConsoleWindowRef = consoleWindow;
    }
    routeTimeConsoleReportId = null;
    runRouteTimeSimulationInHost(groupKey, normalizedOptions);
  }

  function openRouteTimeSimulationSettingsWindow(groupKey) {
    const routeItems = getRouteSimulationCandidates(groupKey);
    const groupLabel = getRouteGroupLabel(groupKey);
    const settingsHtml = buildRouteTimeSimulationSettingsWindowHtml(
      groupKey,
      groupLabel,
      routeItems,
      normalizeRouteTimeSimulationOptions()
    );
    const settingsWindow = openRouteTimePopupWindow(
      settingsHtml,
      `route-time-simulation-settings-${groupKey}`,
      "width=980,height=860,resizable=yes,scrollbars=yes"
    );
    if (settingsWindow) {
      routeTimeSettingsWindowRef = settingsWindow;
      setStatus("새 창에서 운행시간 시뮬레이션 설정을 열었습니다.", false);
      return;
    }
    const inlineWindow = openRouteTimeInlineWindow(
      settingsHtml,
      `${groupLabel} 운행시간 시뮬레이션`,
      "settings"
    );
    if (!inlineWindow) {
      setStatus("팝업과 인앱 창을 모두 열 수 없습니다. 브라우저 창 설정을 확인해 주세요.", true);
      return;
    }
    routeTimeSettingsWindowRef = inlineWindow;
    setStatus("현재 화면에서 운행시간 시뮬레이션 설정을 열었습니다.", false);
  }

  function appendRouteTimeSimulationLog(message, isError = false, replace = false) {
    if (
      routeTimeSettingsWindowRef
      && !routeTimeSettingsWindowRef.closed
      && typeof routeTimeSettingsWindowRef.__setRouteTimeLog === "function"
    ) {
      routeTimeSettingsWindowRef.__setRouteTimeLog(String(message || ""), Boolean(isError), Boolean(replace));
    }
    if (
      routeTimeConsoleWindowRef
      && !routeTimeConsoleWindowRef.closed
      && typeof routeTimeConsoleWindowRef.__appendSimulationConsoleLog === "function"
    ) {
      routeTimeConsoleWindowRef.__appendSimulationConsoleLog(String(message || ""), Boolean(isError), Boolean(replace));
    }
  }

  function setRouteTimeSimulationConsoleState(state = {}) {
    if (
      routeTimeConsoleWindowRef
      && !routeTimeConsoleWindowRef.closed
      && typeof routeTimeConsoleWindowRef.__setSimulationConsoleState === "function"
    ) {
      routeTimeConsoleWindowRef.__setSimulationConsoleState(state && typeof state === "object" ? state : {});
    }
  }

  function buildRouteTimeSimulationPendingWindowHtml(meta = {}) {
    const initialState = {
      headline: "운행시간 시뮬레이션 실행 콘솔",
      statusText: String(meta.statusText || "시뮬레이션 세션을 준비하는 중입니다."),
      activeLabel: String(meta.activeLabel || "대기"),
      routeCount: Number.isFinite(Number(meta.routeCount)) ? Number(meta.routeCount) : 0,
      timeSlotCount: Number.isFinite(Number(meta.timeSlotCount)) ? Number(meta.timeSlotCount) : 0,
      requestCount: Number.isFinite(Number(meta.requestCount)) ? Number(meta.requestCount) : 0,
      progress: Number.isFinite(Number(meta.progress)) ? Math.max(0, Math.min(100, Number(meta.progress))) : 0,
      currentRoute: String(meta.currentRoute || "-"),
      currentSlot: String(meta.currentSlot || "-"),
      currentChunk: String(meta.currentChunk || "-"),
    };
    return `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>운행시간 시뮬레이션 실행 콘솔</title><style>:root{color-scheme:light;--line:#d8e1ec;--text:#172033;--muted:#64758d;--accent:#1f6feb;--soft:#eaf2ff;}*{box-sizing:border-box;}body{margin:0;min-height:100vh;background:linear-gradient(180deg,#fbfdff 0%,#eef3f9 100%);color:var(--text);font:14px/1.5 "Segoe UI","Malgun Gothic",sans-serif;}.wrap{max-width:1360px;margin:0 auto;padding:24px;display:grid;gap:16px;}.hero,.panel{border:1px solid var(--line);border-radius:18px;background:#fff;box-shadow:0 12px 28px rgba(16,24,40,.06);overflow:hidden;}.hero{padding:20px 22px;}.eyebrow{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:999px;background:var(--soft);color:var(--accent);font-size:12px;font-weight:700;}.pulse{width:8px;height:8px;border-radius:999px;background:var(--accent);}h1{margin:12px 0 6px;font-size:28px;line-height:1.15;}.subtitle{margin:0;color:var(--muted);}.hero-grid{margin-top:16px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}.stat{padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:#f8fbff;}.stat b{display:block;margin-bottom:6px;color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.08em;}.stat strong{font-size:28px;line-height:1;}.layout{display:grid;grid-template-columns:320px 1fr;gap:16px;}.panel-head{padding:16px 18px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;align-items:center;background:#fbfdff;}.panel-body{padding:18px;}.progress-shell{height:12px;border-radius:999px;background:#edf2f7;overflow:hidden;border:1px solid var(--line);}.progress-bar{height:100%;width:0%;background:linear-gradient(90deg,#60a5fa,#1f6feb);transition:width .35s ease;}.stage{margin-top:12px;font-size:16px;font-weight:700;}.status{margin-top:6px;color:var(--muted);min-height:42px;}.meta-list{margin-top:18px;display:grid;gap:10px;}.meta-row{display:flex;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:12px;background:#f8fbff;border:1px solid var(--line);}.meta-row span{color:var(--muted);}.console-lines{height:620px;overflow:auto;padding:16px 18px 18px;font:13px/1.65 Consolas,"Courier New",monospace;background:#f8fbff;}.console-line{padding:4px 0;color:#1e293b;white-space:pre-wrap;word-break:break-word;border-bottom:1px dashed rgba(216,225,236,.8);}.console-line.error{color:#b42318;}.console-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;}button{padding:10px 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--text);font:inherit;cursor:pointer;}.primary{border-color:#bcd3ff;background:#eaf2ff;color:var(--accent);font-weight:700;}.primary.ready{background:#1f6feb;color:#fff;border-color:#1f6feb;box-shadow:0 10px 22px rgba(31,111,235,.2);}@media (max-width:1024px){.layout{grid-template-columns:1fr;}.hero-grid{grid-template-columns:repeat(2,minmax(0,1fr));}.console-lines{height:420px;}}</style></head><body><div class="wrap"><section class="hero"><div class="eyebrow"><span class="pulse"></span><span>Simulation Console</span></div><h1 id="sim-console-headline">${escapeHtml(initialState.headline)}</h1><p class="subtitle" id="sim-console-status">${escapeHtml(initialState.statusText)}</p><div class="hero-grid"><div class="stat"><b>Selected Routes</b><strong id="sim-console-route-count">${escapeHtml(String(initialState.routeCount))}</strong></div><div class="stat"><b>Departure Slots</b><strong id="sim-console-slot-count">${escapeHtml(String(initialState.timeSlotCount))}</strong></div><div class="stat"><b>Estimated Calls</b><strong id="sim-console-request-count">${escapeHtml(String(initialState.requestCount))}</strong></div><div class="stat"><b>Status</b><strong id="sim-console-stage">${escapeHtml(initialState.activeLabel)}</strong></div></div></section><section class="layout"><div class="panel"><div class="panel-head"><strong>실행 상태</strong><span id="sim-console-progress-label">${escapeHtml(String(initialState.progress))}%</span></div><div class="panel-body"><div class="progress-shell"><div class="progress-bar" id="sim-console-progress"></div></div><div class="stage" id="sim-console-active">${escapeHtml(initialState.activeLabel)}</div><div class="status" id="sim-console-detail">${escapeHtml(initialState.statusText)}</div><div class="meta-list"><div class="meta-row"><span>현재 노선</span><strong id="sim-console-current-route">${escapeHtml(initialState.currentRoute)}</strong></div><div class="meta-row"><span>현재 시간대</span><strong id="sim-console-current-slot">${escapeHtml(initialState.currentSlot)}</strong></div><div class="meta-row"><span>현재 청크</span><strong id="sim-console-current-chunk">${escapeHtml(initialState.currentChunk)}</strong></div></div><div class="console-actions"><button type="button" id="sim-console-open-results" class="primary" disabled>결과 보기</button><button type="button" id="sim-console-close">닫기</button></div></div></div><div class="panel"><div class="panel-head"><strong>실행 로그</strong><span>실시간 업데이트</span></div><div class="console-lines" id="sim-console-lines"></div></div></section></div><script>const hostWindow=window.opener||window.parent;const linesEl=document.getElementById("sim-console-lines");const openResultsButton=document.getElementById("sim-console-open-results");const stateEls={headline:document.getElementById("sim-console-headline"),status:document.getElementById("sim-console-status"),routeCount:document.getElementById("sim-console-route-count"),slotCount:document.getElementById("sim-console-slot-count"),requestCount:document.getElementById("sim-console-request-count"),stage:document.getElementById("sim-console-stage"),active:document.getElementById("sim-console-active"),detail:document.getElementById("sim-console-detail"),currentRoute:document.getElementById("sim-console-current-route"),currentSlot:document.getElementById("sim-console-current-slot"),currentChunk:document.getElementById("sim-console-current-chunk"),progress:document.getElementById("sim-console-progress"),progressLabel:document.getElementById("sim-console-progress-label")};let latestReportId=null;function appendLine(message,isError=false,replace=false){if(!linesEl)return;if(replace)linesEl.innerHTML="";const line=document.createElement("div");line.className="console-line"+(isError?" error":"");line.textContent="["+new Date().toLocaleTimeString("ko-KR",{hour12:false})+"] "+String(message||"");linesEl.appendChild(line);linesEl.scrollTop=linesEl.scrollHeight;}function setState(nextState={}){if(nextState.headline!=null&&stateEls.headline)stateEls.headline.textContent=String(nextState.headline);if(nextState.statusText!=null&&stateEls.status)stateEls.status.textContent=String(nextState.statusText);if(nextState.routeCount!=null&&stateEls.routeCount)stateEls.routeCount.textContent=String(nextState.routeCount);if(nextState.timeSlotCount!=null&&stateEls.slotCount)stateEls.slotCount.textContent=String(nextState.timeSlotCount);if(nextState.requestCount!=null&&stateEls.requestCount)stateEls.requestCount.textContent=String(nextState.requestCount);if(nextState.activeLabel!=null&&stateEls.stage)stateEls.stage.textContent=String(nextState.activeLabel);if(nextState.activeLabel!=null&&stateEls.active)stateEls.active.textContent=String(nextState.activeLabel);if(nextState.statusText!=null&&stateEls.detail)stateEls.detail.textContent=String(nextState.statusText);if(nextState.currentRoute!=null&&stateEls.currentRoute)stateEls.currentRoute.textContent=String(nextState.currentRoute);if(nextState.currentSlot!=null&&stateEls.currentSlot)stateEls.currentSlot.textContent=String(nextState.currentSlot);if(nextState.currentChunk!=null&&stateEls.currentChunk)stateEls.currentChunk.textContent=String(nextState.currentChunk);if(nextState.progress!=null){const progress=Math.max(0,Math.min(100,Number(nextState.progress)||0));if(stateEls.progress)stateEls.progress.style.width=progress+"%";if(stateEls.progressLabel)stateEls.progressLabel.textContent=progress+"%";}}function setResultReady(reportId){latestReportId=reportId?String(reportId):null;if(openResultsButton){openResultsButton.disabled=!latestReportId;openResultsButton.classList.toggle("ready",Boolean(latestReportId));}}window.__appendSimulationConsoleLog=appendLine;window.__setSimulationConsoleState=setState;window.__setSimulationConsoleResultReady=setResultReady;setState(${JSON.stringify(initialState)});setResultReady(null);openResultsButton?.addEventListener("click",()=>{if(latestReportId&&hostWindow?.__wonderLinxRouteTime){hostWindow.__wonderLinxRouteTime.showResults(latestReportId);}});document.getElementById("sim-console-close")?.addEventListener("click",()=>{if(window.frameElement&&hostWindow?.__wonderLinxRouteTime?.closeInlineWindow){hostWindow.__wonderLinxRouteTime.closeInlineWindow();}else{window.close();}});appendLine("시뮬레이션 콘솔을 준비했습니다.",false,true);appendLine("실행 요청을 기다리고 있습니다.");</script></body></html>`;
  }

  function openRouteTimeSimulationResultsWindow(report) {
    const resultsHtml = buildRouteTimeSimulationResultsWindowHtml(report);
    const resultsWindow = routeTimeInlineWindowMode
      ? null
      : openRouteTimePopupWindow(
        resultsHtml,
        "route-time-simulation-results",
        "width=1560,height=980,resizable=yes,scrollbars=yes"
      );
    if (!resultsWindow) {
      const inlineWindow = openRouteTimeInlineWindow(resultsHtml, "운행시간 시뮬레이션 결과", "results");
      if (!inlineWindow) {
        setStatus("팝업과 인앱 창을 모두 열 수 없습니다. 브라우저 창 설정을 확인해 주세요.", true);
        return false;
      }
      setStatus("Codex 인앱 창에서 운행시간 시뮬레이션 결과를 열었습니다.", false);
      return true;
    }
    return true;
  }

  function showRouteTimeSimulationConsole(reportId) {
    const consoleWindow = routeTimeConsoleWindowRef;
    if (routeTimeConsoleReportId !== reportId || !consoleWindow || consoleWindow.closed) return false;

    if (routeTimeInlineConsoleFrameEl?.contentWindow === consoleWindow) {
      if (routeTimeInlineFrameEl !== routeTimeInlineConsoleFrameEl) routeTimeInlineFrameEl?.remove();
      routeTimeInlineFrameEl = routeTimeInlineConsoleFrameEl;
      routeTimeInlineFrameEl.hidden = false;
      routeTimeInlineWindowMode = "console";
      if (routeTimeInlineModalBackEl) routeTimeInlineModalBackEl.hidden = true;
      if (routeTimeInlineModalTitleEl) routeTimeInlineModalTitleEl.textContent = routeTimeInlineFrameEl.title;
    } else if (routeTimeInlineWindowMode === "results") {
      closeRouteTimeInlineWindow();
      routeTimeConsoleWindowRef = consoleWindow;
      routeTimeConsoleReportId = reportId;
    }
    consoleWindow.focus();
    return true;
  }

  function buildRouteTimeSimulationMapWindowHtml(reportId, routeName, simulation) {
    const appKey = String(config.appKey || "");
    const isDrawnPathMode = simulation?.researchProfile?.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN;
    const payload = getRouteTimeSimulationMapWindowPayload(reportId, routeName, simulation?.departureTime || "") || {
      reportId,
      routeName,
      departureTime: simulation?.departureTime || "",
      originalPath: [],
      analysisPath: [],
      sections: [],
    };
    const sectionColors = ["#e11d48","#2563eb","#16a34a","#f59e0b","#7c3aed","#0f766e"];

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(routeName)} 경로보기</title>
  <style>
    :root { color-scheme: light; --bg:#f4f7fb; --card:#ffffff; --line:#d8e1ec; --text:#172033; --muted:#64758d; --accent:#1d4ed8; --accent-soft:#dbeafe; }
    * { box-sizing:border-box; }
    html, body { height:100%; overflow:hidden; }
    body { margin:0; background:var(--bg); color:var(--text); font:14px/1.5 "Segoe UI","Malgun Gothic",sans-serif; }
    .layout { display:grid; grid-template-columns:380px 1fr; height:100vh; overflow:hidden; }
    .side { height:100vh; padding:18px; border-right:1px solid var(--line); background:#fff; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; }
    .map-toolbar { position:sticky; top:0; z-index:1; margin:-18px -18px 14px; padding:10px 18px; background:#fff; border-bottom:1px solid var(--line); }
    .map-toolbar button { border-radius:8px; font-weight:600; }
    .map-wrap { position:relative; height:100vh; overflow:hidden; }
    #route-time-map { width:100%; height:100vh; }
    h1 { margin:0 0 6px; font-size:24px; }
    p { margin:0 0 14px; color:var(--muted); }
    .legend { display:grid; gap:10px; margin-top:16px; }
    .legend-item { display:flex; align-items:center; gap:10px; }
    .line { width:40px; height:0; border-top:5px solid #999; border-radius:999px; }
    .line.dashed { border-top-style:dashed; }
    .line.soft { border-top-style:dotted; }
    .swatch { width:16px; height:16px; border-radius:999px; border:2px solid rgba(15,23,42,.18); flex:0 0 auto; }
    .toggle-list { display:grid; gap:8px; margin-top:18px; }
    .toggle-item { display:flex; align-items:center; gap:10px; }
    .section-list { display:grid; gap:12px; margin-top:18px; }
    .section-card { padding:14px; border:1px solid var(--line); border-radius:16px; background:#fbfdff; cursor:pointer; transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease,opacity .16s ease; }
    .section-card:hover { transform:translateY(-1px); border-color:#b9c8de; box-shadow:0 8px 18px rgba(15,23,42,.08); }
    .section-card.active { border-color:var(--accent); box-shadow:0 12px 24px rgba(29,78,216,.18); background:#f7faff; }
    .section-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px; }
    .section-title { display:flex; align-items:center; gap:8px; }
    .section-title strong { margin:0; }
    .section-review { margin:8px 0 0; color:#92400e; font-weight:600; }
    .badge { display:inline-flex; align-items:center; height:24px; padding:0 9px; border-radius:999px; background:var(--accent-soft); color:var(--accent); font-size:12px; font-weight:700; }
    .section-stop-list { display:grid; gap:8px; margin-top:10px; }
    .section-stop-item { padding:10px 12px; border:1px solid var(--line); border-radius:12px; background:#fff; }
    .section-stop-route { font-weight:700; font-size:13px; }
    .section-stop-meta { display:flex; gap:8px; flex-wrap:wrap; margin-top:4px; color:var(--muted); font-size:12px; }
    .guidance-summary { margin-top:6px; color:#6d28d9; font-size:12px; }
    .mini-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; }
    .mini { padding:10px; border:1px solid var(--line); border-radius:12px; background:#fff; cursor:pointer; transition:border-color .16s ease, box-shadow .16s ease, transform .16s ease; }
    .mini b { display:block; margin-bottom:4px; font-size:12px; color:var(--muted); }
    .mini:hover { transform:translateY(-1px); }
    .mini.original { border-color:rgba(37,99,235,.22); }
    .mini.analysis { border-color:rgba(17,24,39,.18); }
    .mini.active-original { border-color:#2563eb; box-shadow:0 10px 20px rgba(37,99,235,.16); background:#f5f9ff; }
    .mini.active-analysis { border-color:#111827; box-shadow:0 10px 20px rgba(17,24,39,.16); background:#f8fafc; }
    .order-editor { margin-top:10px; padding:10px; border:1px solid var(--line); border-radius:12px; background:#fff; }
    .order-editor-title { margin:0 0 6px; font-size:12px; color:var(--muted); font-weight:700; }
    .order-list { display:grid; gap:6px; }
    .order-row { display:grid; grid-template-columns:28px 1fr auto; align-items:center; gap:8px; min-height:28px; font-size:12px; }
    .order-row .order-index { color:var(--muted); font-weight:700; text-align:right; }
    .order-row .order-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .order-row .order-type { color:var(--muted); }
    .order-row.forced { padding:6px 8px; border-radius:10px; background:#f8fafc; border:1px solid #dbe4f0; }
    .order-row.forced input { width:54px; padding:4px 6px; border:1px solid var(--line); border-radius:8px; font:inherit; text-align:center; }
    .order-empty { color:var(--muted); font-size:12px; }
    .actions { display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; }
    button { padding:9px 13px; border:1px solid var(--line); border-radius:999px; background:#fff; color:var(--text); font:inherit; cursor:pointer; }
    .primary { border-color:#bcd3ff; background:#eaf2ff; color:var(--accent); font-weight:700; }
    .status { margin-top:12px; padding:10px 12px; border-radius:12px; background:#f8fbff; border:1px solid var(--line); color:var(--muted); font-size:13px; }
    .status.error { border-color:#fecaca; background:#fef2f2; color:#b91c1c; }
    .debug-panel { position:fixed; right:14px; bottom:14px; width:360px; max-height:240px; overflow:auto; padding:12px; border-radius:14px; background:rgba(15,23,42,.92); color:#e5eefb; font:12px/1.55 Consolas,"Courier New",monospace; box-shadow:0 16px 32px rgba(15,23,42,.28); z-index:9999; }
    .debug-panel strong { display:block; margin-bottom:6px; color:#93c5fd; font-size:12px; }
    .debug-line { white-space:pre-wrap; word-break:break-word; opacity:.95; }
    .dir-arrow { width:18px; height:18px; display:grid; place-items:center; border:1px solid #fff; border-radius:5px; background:#1e293b; color:#fff; font:700 13px/1 sans-serif; pointer-events:none; }
    .stop-pin { min-width:22px; height:22px; padding:0 6px; display:grid; place-items:center; border-radius:999px; background:#ffffff; border:2px solid #111827; color:#111827; font:700 11px/1 Segoe UI,Malgun Gothic,sans-serif; box-shadow:0 4px 10px rgba(15,23,42,.16); }
    .guidance-pin { min-width:24px; height:24px; padding:0 5px; display:grid; place-items:center; border-radius:999px; background:#fff; border:2px dashed #6d28d9; color:#6d28d9; font:700 10px/1 Segoe UI,Malgun Gothic,sans-serif; box-shadow:0 3px 8px rgba(15,23,42,.14); }
    @media (max-width: 980px) { .layout { grid-template-columns:1fr; grid-template-rows:auto 1fr; } .side { height:auto; max-height:35vh; border-right:0; border-bottom:1px solid var(--line); } .map-wrap { height:65vh; } #route-time-map { height:65vh; } }
  </style>
</head>
<body>
  <div class="layout">
    <aside class="side">
      <div class="map-toolbar">
        <button id="back-to-simulation-results" type="button"><span aria-hidden="true">←</span> 결과로 돌아가기</button>
      </div>
      <h1>${escapeHtml(routeName)}</h1>
      <p>출발시각 ${escapeHtml(simulation?.departureTime || "-")} 기준입니다. ${isDrawnPathMode ? "사용자가 그린 KML 선형을 그대로 표시하고, 같은 선형으로 거리를 계산했습니다." : "원본과 분석 경로는 같은 요청 지점 사이를 비교합니다. 정류장 간 운행시간에는 앞 요청 구간의 주행시간이 포함될 수 있습니다."}</p>
      ${(simulation?.pathWarnings || []).map(warning => `<p>${escapeHtml(warning)}</p>`).join("")}
      <div class="legend">
        <div class="legend-item"><span class="line dashed" style="border-top-color:#94a3b8;"></span><span>원본 전체 경로</span></div>
        <div class="legend-item"><span class="line" style="border-top-color:#111827;"></span><span>${isDrawnPathMode ? "계산 기준 경로(그린 경로 고정)" : "카카오 전체 경로"}</span></div>
        <div class="legend-item"><span class="line" style="border-top-color:#2563eb;"></span><span>원본구간</span></div>
        <div class="legend-item"><span class="line" style="border-top-color:#111827;border-top-width:7px;opacity:.55;"></span><span>${isDrawnPathMode ? "분석구간" : "카카오 구간"}</span></div>
        <div class="legend-item"><span class="dir-arrow" aria-hidden="true">↑</span><span>${isDrawnPathMode ? "계산 경로 진행 방향" : "카카오 경로 진행 방향"}</span></div>
      </div>
      <div class="toggle-list">
        <label class="toggle-item"><input id="toggle-original-path" type="checkbox" checked><span class="swatch" style="background:#94a3b8;"></span>원본 경로</label>
        <label class="toggle-item"><input id="toggle-analysis-path" type="checkbox" checked><span class="swatch" style="background:#111827;"></span>${isDrawnPathMode ? "분석 경로" : "카카오 경로"}</label>
        <label class="toggle-item"><input id="toggle-sections" type="checkbox" checked><span class="swatch" style="background:#2563eb;"></span>체크한 구간만 표시</label>
        <p>구간 선택을 켜면 아래에서 체크한 구간만 표시합니다. 끄면 전체 경로를 표시합니다.</p>
        <button id="show-selected-sections" type="button">체크한 구간 모두 보기</button>
        <span id="section-view-status" aria-live="polite"></span>
      </div>
      <div id="section-status" class="status">${isDrawnPathMode ? "경로 고정 모드에서는 KML 선형을 기준으로만 거리와 시간을 계산합니다." : "문제가 있는 분석구간에 <strong>강제 포인트 추가</strong>로 점을 찍고, 숫자를 조정한 뒤 <strong>경로 재설정</strong>을 누르세요."}</div>
      <div class="section-list">
        ${payload.sections.map((section, index) => `
          <div class="section-card" data-section-card="${index}">
            <div class="section-head">
              <div class="section-title">
                <input type="checkbox" data-section-toggle="${index}" checked>
                <span class="swatch" style="background:${escapeHtml(sectionColors[index % sectionColors.length])};"></span>
                <strong>구간 ${index + 1}</strong>
              </div>
              ${section.correctionCount > 0 ? `<span class="badge">보정 ${escapeHtml(String(section.correctionCount))}</span>` : ""}
            </div>
            <div>${escapeHtml(section.baseStops?.[0]?.name || section.stops[0]?.name || `${index + 1} 시작`)} → ${escapeHtml(section.baseStops?.at(-1)?.name || section.stops.at(-1)?.name || `${index + 1} 종료`)}</div>
            <div style="margin-top:6px;color:var(--muted);">정류장 ${escapeHtml(String(section.stops.length))}개</div>
            ${section.guidancePoints?.length ? `<div class="guidance-summary">경로유도점 포함: ${escapeHtml(section.guidancePoints.map((point) => point.name || "경로유도점").join(", "))}</div>` : ""}
            <div class="mini-grid">
              <div class="mini original" data-section-view="original" data-section-view-index="${index}">
                <b>원본구간</b>
                <div>${section.originalCoordinates?.length ? `${escapeHtml((Number(section.originalDistanceMeters || 0) / 1000).toFixed(2))}km` : "경로 미확인"}</div>
              </div>
              <div class="mini analysis" data-section-view="analysis" data-section-view-index="${index}">
                <b>분석구간</b>
                <div data-section-analysis-value="${index}">${escapeHtml(section.analysisSummary || `${formatSimulationDurationLabel(section.analysisDriveSeconds)} / ${(Number(section.analysisDistanceMeters || 0) / 1000).toFixed(2)}km`)}</div>
              </div>
            </div>
            <p data-section-validation="${index}"${section.needsReview ? ' class="section-review"' : ""}${section.validationMessage ? "" : " hidden"}>${escapeHtml(section.validationMessage || "")}</p>
            <div class="section-stop-list">
              ${(section.timelineSegments || []).map((segment) => `
                <div class="section-stop-item">
                  <div class="section-stop-route">${escapeHtml(segment.fromStopName || "-")} → ${escapeHtml(segment.toStopName || "-")} (${escapeHtml(formatSimulationDurationLabel(segment.totalSeconds || 0))})</div>
                  <div class="section-stop-meta">
                    <span>주행 ${escapeHtml(formatSimulationDurationLabel(segment.driveSeconds || 0))}</span>
                    <span>정차 ${escapeHtml(formatSimulationDurationLabel(segment.dwellSeconds || 0))}</span>
                    <span>누적 ${escapeHtml(formatSimulationDurationLabel(segment.elapsedSeconds || 0))}</span>
                    ${segment.hiddenStopCount > 0 ? `<span>숨김포인트 ${escapeHtml(String(segment.hiddenStopCount))}개 포함</span>` : ""}
                  </div>
                </div>
              `).join("") || `<div class="section-stop-item"><div class="section-stop-route">정류장별 시간이 없습니다.</div></div>`}
            </div>
            <div class="order-editor" data-order-editor="${index}"></div>
            <div class="actions">
              ${isDrawnPathMode ? "" : `<button type="button" data-force-point-section="${index}">강제 포인트 추가</button>
              <button class="primary" type="button" data-recalc-section="${index}">경로 재설정</button>
              <button type="button" data-clear-point-section="${index}">포인트 초기화</button>`}
              <button type="button" data-focus-section="${index}">이 구간만 보기</button>
            </div>
          </div>
        `).join("")}
      </div>
    </aside>
    <main class="map-wrap">
      <div id="route-time-map"></div>
    </main>
  </div>
  <div class="debug-panel" id="route-time-debug"><strong>경로보기 디버그</strong><div id="route-time-debug-lines"></div></div>
  <script>
    const debugLinesEl = document.getElementById("route-time-debug-lines");
    function debugLog(message) {
      if (!debugLinesEl) return;
      const line = document.createElement("div");
      line.className = "debug-line";
      line.textContent = '[' + new Date().toLocaleTimeString('ko-KR', { hour12: false }) + '] ' + String(message || '');
      debugLinesEl.appendChild(line);
      debugLinesEl.scrollTop = debugLinesEl.scrollHeight;
    }
    function escapePopupHtml(value) {
      return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }
    window.addEventListener("error", (event) => {
      debugLog('window.error: ' + (event.message || 'unknown error'));
    });
    window.addEventListener("unhandledrejection", (event) => {
      const reason = event.reason && event.reason.message ? event.reason.message : String(event.reason || 'unknown rejection');
      debugLog('unhandledrejection: ' + reason);
    });

    function loadKakaoMapSdk() {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const sdkAppKey = ${JSON.stringify(appKey)};
        if (!sdkAppKey) {
          reject(new Error('카카오 지도 JavaScript 키가 설정되지 않았습니다.'));
          return;
        }
        script.async = true;
        script.src = 'https://dapi.kakao.com/v2/maps/sdk.js?appkey=' + encodeURIComponent(sdkAppKey) + '&autoload=false';
        script.onload = () => {
          const maps = window.kakao?.maps;
          if (!maps || typeof maps.load !== 'function') {
            reject(new Error('카카오 지도 SDK 초기화 함수를 사용할 수 없습니다.'));
            return;
          }
          maps.load(() => resolve(window.kakao));
        };
        script.onerror = () => reject(new Error('카카오 지도 SDK를 불러오지 못했습니다.'));
        document.head.appendChild(script);
      });
    }

    debugLog('map window html loaded');
    let payload = ${JSON.stringify(payload)};
    debugLog('payload sections=' + String((payload.sections || []).length) + ', originalPath=' + String((payload.originalPath || []).length) + ', analysisPath=' + String((payload.analysisPath || []).length));
    const colors = ${JSON.stringify(sectionColors)};
    let map = null;
    let originalPolyline = null;
    let fullAnalysisPolylines = [];
    let originalSectionPolylines = [];
    let analysisSectionPolylines = [];
    let sectionLabels = [];
    let analysisDirectionOverlays = [];
    let stopMarkers = [];
    let guidanceMarkers = [];
    let forcedPointMarker = null;
    const sectionVisible = payload.sections.map(() => true);
    const pendingForcedPoints = {};
    let activeSectionIndex = -1;
    let activeSectionView = "both";
    let forcePointPickIndex = -1;

    document.getElementById("back-to-simulation-results")?.addEventListener("click", () => {
      const host = (window.opener || window.parent)?.__wonderLinxRouteTime;
      const isInline = Boolean(window.frameElement);
      if (!host?.showResults(payload.reportId)) {
        setStatus("돌아갈 시뮬레이션 결과를 찾지 못했습니다.", true);
        return;
      }
      if (!isInline) window.close();
    });

    function setStatus(message, isError) {
      const statusEl = document.getElementById("section-status");
      if (!statusEl) return;
      statusEl.textContent = message || "";
      statusEl.classList.toggle("error", Boolean(isError));
    }

    function createKakaoLatLng(lat, lng) {
      const normalizedLat = Number(lat);
      const normalizedLng = Number(lng);
      const LatLng = window.kakao?.maps?.LatLng;
      if (typeof LatLng !== "function") {
        throw new Error("카카오 지도 SDK의 LatLng 좌표 생성기를 사용할 수 없습니다.");
      }
      try {
        return new LatLng(normalizedLat, normalizedLng);
      } catch (constructorError) {
        try {
          const coordinate = LatLng(normalizedLat, normalizedLng);
          if (coordinate) {
            debugLog('LatLng constructor fallback applied');
            return coordinate;
          }
        } catch (factoryError) {
          debugLog('LatLng factory fallback failed: ' + String(factoryError.message || factoryError));
        }
        throw constructorError;
      }
    }

    function toLatLngPath(coordinates) {
      return (Array.isArray(coordinates) ? coordinates : []).map((coordinate) => {
        const position = createKakaoLatLng(coordinate.lat, coordinate.lng);
        return position;
      });
    }

    function clearMapObjects() {
      if (originalPolyline) originalPolyline.setMap(null);
      fullAnalysisPolylines.forEach(line => line.setMap(null));
      originalSectionPolylines.forEach((items) => (items || []).forEach((polyline) => polyline.setMap(null)));
      analysisSectionPolylines.forEach((items) => (items || []).forEach((polyline) => polyline.setMap(null)));
      sectionLabels.forEach((label) => label && label.setMap(null));
      analysisDirectionOverlays.forEach((items) => (items || []).forEach((overlay) => overlay.setMap(null)));
      stopMarkers.forEach((items) => (items || []).forEach((overlay) => overlay.setMap(null)));
      guidanceMarkers.forEach((items) => (items || []).forEach((overlay) => overlay.setMap(null)));
      originalPolyline = null;
      fullAnalysisPolylines = [];
      originalSectionPolylines = [];
      analysisSectionPolylines = [];
      sectionLabels = [];
      analysisDirectionOverlays = [];
      stopMarkers = [];
      guidanceMarkers = [];
      if (forcedPointMarker) {
        forcedPointMarker.setMap(null);
        forcedPointMarker = null;
      }
    }

    function buildDirectionArrowOverlays(coordinates) {
      const overlays = [];
      if (!Array.isArray(coordinates) || coordinates.length < 2) return overlays;

      const edges = [];
      let pathMeters = 0;
      for (let index = 1; index < coordinates.length; index += 1) {
        const from = coordinates[index - 1];
        const to = coordinates[index];
        const east = (to.lng - from.lng) * Math.cos((from.lat + to.lat) * Math.PI / 360);
        const north = to.lat - from.lat;
        const meters = Math.hypot(east, north) * 111195;
        if (!Number.isFinite(meters) || meters === 0) continue;
        edges.push({ from, to, east, north, meters, startMeters: pathMeters });
        pathMeters += meters;
      }
      if (!pathMeters) return overlays;

      const count = Math.min(8, Math.max(1, Math.round(pathMeters / 250)));
      const intervalMeters = pathMeters / count;
      let edgeIndex = 0;
      for (let index = 0; index < count; index += 1) {
        const targetMeters = (index + 0.5) * intervalMeters;
        while (edges[edgeIndex].startMeters + edges[edgeIndex].meters < targetMeters) edgeIndex += 1;
        const { from, to, east, north, meters, startMeters } = edges[edgeIndex];
        const fraction = (targetMeters - startMeters) / meters;
        const lat = from.lat + (to.lat - from.lat) * fraction;
        const lng = from.lng + (to.lng - from.lng) * fraction;
        const angle = Math.atan2(east, north) * 180 / Math.PI;
        overlays.push(new window.kakao.maps.CustomOverlay({
          position: createKakaoLatLng(lat, lng),
          yAnchor: 0.5,
          xAnchor: 0.5,
          zIndex: 2,
          // Opposite directions on the same centerline get markers on opposite sides.
          content: '<div class="dir-arrow" aria-hidden="true" style="transform:rotate(' + angle + 'deg) translateX(9px);">↑</div>',
        }));
      }
      return overlays;
    }

    function buildStopMarkerOverlay(stop, stopIndex, color) {
      if (!stop) {
        return null;
      }
      return new window.kakao.maps.CustomOverlay({
        position: createKakaoLatLng(stop.lat, stop.lng),
        yAnchor: 0.5,
        xAnchor: 0.5,
        content: '<div class="stop-pin" style="border-color:' + color + ';color:' + color + ';">' + String(stopIndex + 1) + '</div>',
      });
    }

    function buildOrderedStopMarkerOverlays(section, color) {
      const overlays = [];
      const stops = Array.isArray(section?.stops) ? section.stops : [];
      stops.forEach((stop, stopIndex) => {
        const markerPoint = {
          lat: Number.isFinite(Number(stop?.originalLat)) ? Number(stop.originalLat) : Number(stop?.lat),
          lng: Number.isFinite(Number(stop?.originalLng)) ? Number(stop.originalLng) : Number(stop?.lng),
        };
        const overlay = buildStopMarkerOverlay(markerPoint, stopIndex, color);
        if (overlay) {
          overlays.push(overlay);
        }
      });
      return overlays;
    }

    function buildGuidanceMarkerOverlays(section) {
      const overlays = [];
      const points = Array.isArray(section?.guidancePoints) ? section.guidancePoints : [];
      points.forEach((point, pointIndex) => {
        const lat = Number(point?.snappedLat ?? point?.originalLat ?? point?.lat);
        const lng = Number(point?.snappedLng ?? point?.originalLng ?? point?.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        overlays.push(new window.kakao.maps.CustomOverlay({
          position: createKakaoLatLng(lat, lng),
          yAnchor: 0.5,
          xAnchor: 0.5,
          content: '<div class="guidance-pin" title="' + escapePopupHtml(point?.name || '경로유도점') + '">유' + String(pointIndex + 1) + '</div>',
        }));
      });
      return overlays;
    }

    function getSectionBaseStops(section) {
      const source = Array.isArray(section?.baseStops) && section.baseStops.length
        ? section.baseStops
        : (Array.isArray(section?.stops) ? section.stops.filter((stop) => stop?.isSimulationCorrection !== true) : []);
      return source.slice(0, 4);
    }

    function getStoredForcedPoint(section) {
      const source = Array.isArray(section?.forcedStops) && section.forcedStops.length
        ? section.forcedStops
        : (Array.isArray(section?.stops) ? section.stops.filter((stop) => stop?.isSimulationCorrection === true) : []);
      const item = source[0];
      if (!item) {
        return null;
      }
      return {
        name: item.name || "강제포인트",
        lat: Number(item.originalLat ?? item.lat),
        lng: Number(item.originalLng ?? item.lng),
        order: item.requestedOrder ?? getSectionBaseStops(section).length,
      };
    }

    function normalizePendingForcedPoint(sectionIndex, point) {
      const section = payload.sections[sectionIndex];
      const baseCount = Math.max(1, getSectionBaseStops(section).length);
      if (!point) {
        return null;
      }
      const lat = Number(point.lat);
      const lng = Number(point.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return null;
      }
      const maxOrder = Math.max(2, baseCount);
      const order = Math.min(Math.max(Math.round(Number(point.order || maxOrder)), 2), maxOrder);
      return {
        name: point.name || "강제포인트",
        lat,
        lng,
        order,
      };
    }

    function syncPendingForcedPointsFromPayload() {
      Object.keys(pendingForcedPoints).forEach((key) => delete pendingForcedPoints[key]);
      payload.sections.forEach((section, index) => {
        const forcedPoint = normalizePendingForcedPoint(index, getStoredForcedPoint(section));
        if (forcedPoint) {
          pendingForcedPoints[index] = forcedPoint;
        }
      });
    }

    function getSectionForcedPoint(index) {
      return normalizePendingForcedPoint(index, pendingForcedPoints[index]);
    }

    function buildSectionOrderItems(index) {
      const section = payload.sections[index];
      const baseStops = getSectionBaseStops(section);
      const forcedPoint = getSectionForcedPoint(index);
      const items = baseStops.map((stop, stopIndex) => ({
        type: stop.isVirtual ? "guidance" : "stop",
        displayOrder: stopIndex + 1,
        name: stop?.name || ("정류장 " + String(stopIndex + 1)),
      }));
      if (!forcedPoint) {
        return items;
      }
      const totalCount = baseStops.length + 1;
      const requestedOrder = Math.min(Math.max(Math.round(Number(forcedPoint.order || baseStops.length)), 2), baseStops.length);
      const nextItems = [];
      let stopOffset = 0;
      for (let order = 1; order <= totalCount; order += 1) {
        if (order === requestedOrder) {
          nextItems.push({
            type: "forced",
            displayOrder: order,
            name: forcedPoint.name || "강제포인트",
            order: requestedOrder,
          });
        } else {
          const stop = baseStops[stopOffset];
          stopOffset += 1;
          nextItems.push({
            type: stop?.isVirtual ? "guidance" : "stop",
            displayOrder: order,
            name: stop?.name || ("정류장 " + String(order)),
          });
        }
      }
      return nextItems;
    }

    function renderSectionOrderEditors() {
      payload.sections.forEach((section, index) => {
        const editor = document.querySelector('[data-order-editor="' + index + '"]');
        if (!editor) return;
        const baseStops = getSectionBaseStops(section);
        const forcedPoint = getSectionForcedPoint(index);
        const items = buildSectionOrderItems(index);
        editor.innerHTML =
          '<div class="order-editor-title">경로 요청 순서</div>'
          + '<div class="order-list">'
          + items.map((item) => item.type === "forced"
            ? '<div class="order-row forced"><span class="order-index">' + item.displayOrder + '</span><span class="order-name">강제포인트</span><input type="number" min="2" max="' + baseStops.length + '" value="' + item.order + '" data-force-order-input="' + index + '"></div>'
            : '<div class="order-row"><span class="order-index">' + item.displayOrder + '</span><span class="order-name">' + escapePopupHtml(item.name) + '</span><span class="order-type">' + (item.type === "guidance" ? "경로유도점" : "정류장") + '</span></div>'
          ).join("")
          + (forcedPoint ? '' : '<div class="order-empty">강제포인트 없음</div>')
          + '</div>';
      });
      document.querySelectorAll("[data-force-order-input]").forEach((input) => {
        input.addEventListener("click", (event) => event.stopPropagation());
        input.addEventListener("input", (event) => {
          const index = Number(event.target.getAttribute("data-force-order-input"));
          if (!Number.isFinite(index) || !pendingForcedPoints[index]) {
            return;
          }
          pendingForcedPoints[index] = normalizePendingForcedPoint(index, {
            ...pendingForcedPoints[index],
            order: event.target.value,
          });
          renderSectionOrderEditors();
        });
      });
    }

    function renderMap() {
      clearMapObjects();
      debugLog('creating kakao map');
      const container = document.getElementById("route-time-map");
      if (!container) {
        debugLog('route-time-map container missing');
        return;
      }
      container.innerHTML = '';
      map = new window.kakao.maps.Map(container, {
        center: createKakaoLatLng(37.5665, 126.9780),
        level: 6,
      });
      debugLog('kakao map created');

      if (payload.originalPath.length >= 2) {
        debugLog('drawing original full path');
        originalPolyline = new window.kakao.maps.Polyline({
          map,
          path: toLatLngPath(payload.originalPath),
          strokeWeight: 4,
          strokeColor: "#94a3b8",
          strokeOpacity: 0.78,
          strokeStyle: "dash",
        });
      }

      for (const coordinates of payload.analysisCoordinateGroups || [payload.analysisPath]) {
        if (coordinates.length < 2) continue;
        fullAnalysisPolylines.push(new window.kakao.maps.Polyline({
          map,
          path: toLatLngPath(coordinates),
          strokeWeight: 7,
          strokeColor: "#111827",
          strokeOpacity: 0.92,
          strokeStyle: "solid",
        }));
      }

      payload.sections.forEach((section, index) => {
        debugLog('drawing section ' + String(index + 1) + ' / original=' + String((section.originalCoordinates || []).length) + ' / analysis=' + String((section.analysisCoordinates || []).length));
        originalSectionPolylines[index] = [];
        analysisSectionPolylines[index] = [];
        const originalGroups = Array.isArray(section.originalCoordinateGroups) && section.originalCoordinateGroups.length
          ? section.originalCoordinateGroups
          : (Array.isArray(section.originalCoordinates) && section.originalCoordinates.length >= 2 ? [section.originalCoordinates] : []);
        originalGroups.forEach((group) => {
          if (!Array.isArray(group) || group.length < 2) return;
          originalSectionPolylines[index].push(new window.kakao.maps.Polyline({
            map,
            path: toLatLngPath(group),
            strokeWeight: 6,
            strokeColor: colors[index % colors.length],
            strokeOpacity: 0.96,
            strokeStyle: "solid",
          }));
        });
        if (Array.isArray(section.analysisCoordinates) && section.analysisCoordinates.length >= 2) {
          analysisSectionPolylines[index].push(new window.kakao.maps.Polyline({
            map,
            path: toLatLngPath(section.analysisCoordinates),
            strokeWeight: 7,
            strokeColor: "#111827",
            strokeOpacity: 0.46,
            strokeStyle: "solid",
          }));
          analysisDirectionOverlays[index] = buildDirectionArrowOverlays(section.analysisCoordinates);
          analysisDirectionOverlays[index].forEach((overlay) => overlay.setMap(map));
        }
        stopMarkers[index] = buildOrderedStopMarkerOverlays(section, colors[index % colors.length]);
        stopMarkers[index].forEach((overlay) => overlay.setMap(map));
        guidanceMarkers[index] = buildGuidanceMarkerOverlays(section);
        guidanceMarkers[index].forEach((overlay) => overlay.setMap(map));
        const labelPoint = section.baseStops?.[0] || section.stops[0];
        if (labelPoint) {
          const position = createKakaoLatLng(labelPoint.lat, labelPoint.lng);
          const label = new window.kakao.maps.CustomOverlay({
            position,
            yAnchor: 1.8,
            content: '<div style="min-width:26px;height:26px;padding:0 8px;border-radius:999px;background:' + colors[index % colors.length] + ';color:#fff;font:700 12px/26px Segoe UI,Malgun Gothic,sans-serif;text-align:center;box-shadow:0 4px 10px rgba(15,23,42,.18);">구간 ' + String(index + 1) + '</div>',
          });
          label.setMap(map);
          sectionLabels[index] = label;
        }
      });

      applySectionState();
      debugLog('section state applied');
      fitVisiblePaths();
      window.kakao.maps.event.addListener(map, 'click', (mouseEvent) => {
        if (forcePointPickIndex < 0) {
          return;
        }
        const latlng = mouseEvent.latLng;
        const forcedPoint = {
          lat: latlng.getLat(),
          lng: latlng.getLng(),
        };
        if (forcedPointMarker) {
          forcedPointMarker.setMap(null);
        }
        forcedPointMarker = new window.kakao.maps.Marker({
          map,
          position: latlng,
          title: '강제 포인트',
        });
        const pathMeta = window.opener && window.opener.__wonderLinxRouteTime && typeof window.opener.__wonderLinxRouteTime.getForcedPointDebugMeta === "function"
          ? window.opener.__wonderLinxRouteTime.getForcedPointDebugMeta(payload.routeName, forcedPoint)
          : null;
        debugLog(
          'force point picked for section ' + String(forcePointPickIndex + 1)
          + ': raw=' + forcedPoint.lng + ',' + forcedPoint.lat
          + (pathMeta ? ' / nearestPath=' + pathMeta.pathLng + ',' + pathMeta.pathLat + ' / gap=' + pathMeta.snapDistanceMeters + 'm' : '')
        );
        pendingForcedPoints[forcePointPickIndex] = normalizePendingForcedPoint(forcePointPickIndex, {
          ...forcedPoint,
          name: '강제포인트',
          order: getSectionBaseStops(payload.sections[forcePointPickIndex]).length + 1,
        });
        renderSectionOrderEditors();
        setStatus('강제포인트를 저장했습니다. 숫자를 조정한 뒤 경로 재설정을 누르세요.', false);
        stopForcePointMode();
      });
    }

    function refreshPayload(nextPayload) {
      if (!nextPayload) {
        debugLog('refreshPayload: next payload missing');
        return;
      }
      payload = nextPayload;
      payload.sections.forEach((section, index) => {
        const summary = document.querySelector('[data-section-analysis-value="' + index + '"]');
        const validation = document.querySelector('[data-section-validation="' + index + '"]');
        if (summary && section.analysisSummary) summary.textContent = section.analysisSummary;
        if (validation) {
          validation.textContent = section.validationMessage || "";
          validation.classList.toggle("section-review", section.needsReview === true);
          validation.hidden = !section.validationMessage;
        }
      });
      while (sectionVisible.length < payload.sections.length) {
        sectionVisible.push(true);
      }
      sectionVisible.length = payload.sections.length;
      if (activeSectionIndex >= payload.sections.length) activeSectionIndex = -1;
      clearMapObjects();
      syncPendingForcedPointsFromPayload();
      renderSectionOrderEditors();
      renderMap();
    }

    function stopForcePointMode() {
      forcePointPickIndex = -1;
      if (forcedPointMarker) {
        forcedPointMarker.setMap(null);
        forcedPointMarker = null;
      }
    }

    function startForcePointMode(index) {
      forcePointPickIndex = index;
      setStatus('구간 ' + String(index + 1) + '의 강제 포인트를 지도에서 한 번 클릭하세요.', false);
      debugLog('force point mode started for section ' + String(index + 1));
    }

    function applySectionState() {
      const sectionsEnabled = document.getElementById("toggle-sections")?.checked !== false;
      const originalEnabled = document.getElementById("toggle-original-path")?.checked !== false;
      const analysisEnabled = document.getElementById("toggle-analysis-path")?.checked !== false;
      // Whole-route and section layers are mutually exclusive: hidden sections cannot leak through a full line.
      if (originalPolyline) originalPolyline.setMap(!sectionsEnabled && originalEnabled ? map : null);
      fullAnalysisPolylines.forEach(line => line.setMap(!sectionsEnabled && analysisEnabled ? map : null));
      payload.sections.forEach((section, index) => {
        const originalPolylines = originalSectionPolylines[index] || [];
        const analysisPolylines = analysisSectionPolylines[index] || [];
        const label = sectionLabels[index];
        const directionOverlays = analysisDirectionOverlays[index] || [];
        const markers = stopMarkers[index] || [];
        const guidanceOverlays = guidanceMarkers[index] || [];
        const card = document.querySelector('[data-section-card="' + index + '"]');
        const toggle = document.querySelector('[data-section-toggle="' + index + '"]');
        const originalViewEl = document.querySelector('[data-section-view="original"][data-section-view-index="' + index + '"]');
        const analysisViewEl = document.querySelector('[data-section-view="analysis"][data-section-view-index="' + index + '"]');
        const isVisible = sectionsEnabled && sectionVisible[index] !== false;
        const isActive = isVisible && activeSectionIndex === index;
        const isHiddenByFocus = activeSectionIndex >= 0 && activeSectionIndex !== index;
        const shouldShow = isVisible && !isHiddenByFocus;
        const showOriginal = originalEnabled && shouldShow && (activeSectionView === "both" || !isActive || activeSectionView === "original");
        const showAnalysis = analysisEnabled && shouldShow && (activeSectionView === "both" || !isActive || activeSectionView === "analysis");
        originalPolylines.forEach((polyline) => {
          polyline.setMap(showOriginal ? map : null);
          polyline.setOptions({
            strokeWeight: isActive && activeSectionView === "original" ? 9 : 6,
            strokeOpacity: showOriginal ? (isActive && activeSectionView === "original" ? 1 : 0.96) : 0,
            zIndex: isActive ? 30 : 16,
          });
        });
        analysisPolylines.forEach((polyline) => {
          polyline.setMap(showAnalysis ? map : null);
          polyline.setOptions({
            strokeWeight: isActive && activeSectionView === "analysis" ? 9 : 7,
            strokeOpacity: showAnalysis ? (isActive && activeSectionView === "analysis" ? 0.62 : 0.46) : 0,
            zIndex: isActive ? 34 : 18,
          });
        });
        const showDirection = analysisEnabled && (!sectionsEnabled || showAnalysis);
        directionOverlays.forEach((overlay) => overlay.setMap(showDirection ? map : null));
        markers.forEach((overlay) => overlay.setMap(showOriginal || showAnalysis ? map : null));
        guidanceOverlays.forEach((overlay) => overlay.setMap(showOriginal || showAnalysis ? map : null));
        if (label) {
          label.setMap(showOriginal || showAnalysis ? map : null);
        }
        if (card) {
          card.style.opacity = sectionsEnabled ? (isVisible ? (isHiddenByFocus ? "0.42" : "1") : "0.32") : "0.32";
          card.classList.toggle("active", isActive);
        }
        if (originalViewEl) {
          originalViewEl.classList.toggle("active-original", isActive && activeSectionView === "original");
        }
        if (analysisViewEl) {
          analysisViewEl.classList.toggle("active-analysis", isActive && activeSectionView === "analysis");
        }
        if (toggle) {
          toggle.checked = sectionVisible[index] !== false;
        }
      });
      const viewStatus = document.getElementById("section-view-status");
      if (viewStatus) viewStatus.textContent = !originalEnabled && !analysisEnabled ? "표시할 경로 종류를 체크하세요."
        : !sectionsEnabled ? "전체 경로 표시 중"
        : activeSectionIndex >= 0 ? '구간 ' + String(activeSectionIndex + 1) + '만 표시 중'
        : '체크한 ' + String(sectionVisible.filter(Boolean).length) + '개 구간 표시 중';
    }

    function fitVisiblePaths() {
      if (!map) return;
      // getBounds() contains the previous viewport; extending it can only zoom out.
      const visibleBounds = new window.kakao.maps.LatLngBounds();
      const include = (coordinates) => (coordinates || []).forEach(point => visibleBounds.extend(createKakaoLatLng(point.lat, point.lng)));
      if (originalPolyline?.getMap()) include(payload.originalPath);
      if (fullAnalysisPolylines.some(line => line.getMap())) include(payload.analysisPath);
      payload.sections.forEach((section, index) => {
        if ((originalSectionPolylines[index] || []).some(line => line.getMap())) include(section.originalCoordinates);
        if ((analysisSectionPolylines[index] || []).some(line => line.getMap())) include(section.analysisCoordinates);
        if ((stopMarkers[index] || []).some(marker => marker.getMap())) include(section.stops);
        if ((guidanceMarkers[index] || []).some(marker => marker.getMap())) include(section.guidancePoints);
      });
      if (!visibleBounds.isEmpty()) map.setBounds(visibleBounds, 40, 40, 40, 40);
    }

    function focusSection(index, view = "both") {
      if (!payload.sections[index]) return;
      document.getElementById("toggle-sections").checked = true;
      sectionVisible[index] = true;
      if (view !== "analysis") document.getElementById("toggle-original-path").checked = true;
      if (view !== "original") document.getElementById("toggle-analysis-path").checked = true;
      if (activeSectionIndex === index && activeSectionView === view) {
        activeSectionIndex = -1;
        activeSectionView = "both";
      } else {
        activeSectionIndex = index;
        activeSectionView = view;
      }
      applySectionState();
      fitVisiblePaths();
    }

    async function recalcSection(index) {
      if (!window.opener || !window.opener.__wonderLinxRouteTime) {
        setStatus("메인 창과 연결되지 않아 구간을 재설정할 수 없습니다.", true);
        return;
      }
      const forcedPoint = getSectionForcedPoint(index);
      if (!forcedPoint) {
        setStatus("먼저 강제 포인트를 추가하세요.", true);
        return;
      }
      setStatus('구간 ' + String(index + 1) + ' 분석경로를 재설정하는 중입니다...', false);
      try {
        await window.opener.__wonderLinxRouteTime.recalculateSegment(
          payload.reportId,
          payload.routeName,
          payload.departureTime,
          index + 1,
          forcedPoint,
          forcedPoint.order
        );
        const nextPayload = window.opener.__wonderLinxRouteTime.getMapWindowPayload(payload.reportId, payload.routeName, payload.departureTime);
        if (!nextPayload) {
          throw new Error('재계산 후 최신 구간 데이터를 받지 못했습니다.');
        }
        const updatedSection = nextPayload.sections[index];
        setStatus(updatedSection?.validationMessage || '최신 분석 경로를 반영했습니다.', updatedSection?.needsReview === true);
        debugLog('segment recalculation completed; applying partial refresh');
        stopForcePointMode();
        refreshPayload(nextPayload);
      } catch (error) {
        setStatus(error.message || '경로 재설정 중 오류가 발생했습니다.', true);
      }
    }

    async function clearSectionPoint(index) {
      if (!window.opener || !window.opener.__wonderLinxRouteTime) {
        setStatus("메인 창과 연결되지 않아 포인트를 초기화할 수 없습니다.", true);
        return;
      }
      setStatus('구간 ' + String(index + 1) + '의 강제 포인트를 초기화하는 중입니다...', false);
      try {
        await window.opener.__wonderLinxRouteTime.clearSegmentCorrection(
          payload.reportId,
          payload.routeName,
          payload.departureTime,
          index + 1
        );
        delete pendingForcedPoints[index];
        const nextPayload = window.opener.__wonderLinxRouteTime.getMapWindowPayload(payload.reportId, payload.routeName, payload.departureTime);
        if (!nextPayload) {
          throw new Error('초기화 후 최신 구간 데이터를 받지 못했습니다.');
        }
        const updatedSection = nextPayload.sections[index];
        setStatus(updatedSection?.validationMessage || '포인트 초기화 완료. 기본 분석 경로를 반영했습니다.', updatedSection?.needsReview === true);
        debugLog('segment correction cleared; applying partial refresh');
        stopForcePointMode();
        refreshPayload(nextPayload);
      } catch (error) {
        setStatus(error.message || '포인트 초기화 중 오류가 발생했습니다.', true);
      }
    }

    document.getElementById("toggle-original-path")?.addEventListener("change", (event) => {
      activeSectionView = "both";
      applySectionState();
    });
    document.getElementById("toggle-analysis-path")?.addEventListener("change", (event) => {
      activeSectionView = "both";
      applySectionState();
    });
    document.getElementById("toggle-sections")?.addEventListener("change", (event) => {
      activeSectionIndex = -1;
      activeSectionView = "both";
      applySectionState();
    });
    document.getElementById("show-selected-sections")?.addEventListener("click", () => {
      activeSectionIndex = -1;
      activeSectionView = "both";
      document.getElementById("toggle-sections").checked = true;
      applySectionState();
      fitVisiblePaths();
    });
    document.querySelectorAll("[data-section-card]").forEach((card) => {
      card.addEventListener("click", (event) => {
        if (event.target.closest("input,button,label,[data-section-view]")) return;
        const index = Number(card.getAttribute("data-section-card"));
        if (!Number.isFinite(index)) return;
        const sectionToggle = document.getElementById("toggle-sections");
        if (sectionToggle && !sectionToggle.checked) sectionToggle.checked = true;
        focusSection(index, "both");
      });
    });
    document.querySelectorAll("[data-section-toggle]").forEach((toggle) => {
      toggle.addEventListener("click", (event) => event.stopPropagation());
      toggle.addEventListener("change", (event) => {
        const index = Number(event.target.getAttribute("data-section-toggle"));
        if (!Number.isFinite(index)) return;
        sectionVisible[index] = event.target.checked;
        activeSectionIndex = -1;
        activeSectionView = "both";
        if (event.target.checked) document.getElementById("toggle-sections").checked = true;
        applySectionState();
      });
    });
    document.querySelectorAll("[data-focus-section]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        const index = Number(button.getAttribute("data-focus-section"));
        if (!Number.isFinite(index)) return;
        focusSection(index, "both");
      });
    });
    document.querySelectorAll("[data-section-view]").forEach((viewEl) => {
      viewEl.addEventListener("click", (event) => {
        event.stopPropagation();
        const index = Number(viewEl.getAttribute("data-section-view-index"));
        const view = viewEl.getAttribute("data-section-view");
        if (!Number.isFinite(index) || (view !== "original" && view !== "analysis")) return;
        const sectionToggle = document.getElementById("toggle-sections");
        if (sectionToggle && !sectionToggle.checked) sectionToggle.checked = true;
        focusSection(index, view);
      });
    });
    document.querySelectorAll("[data-recalc-section]").forEach((button) => {
      button.addEventListener("click", async (event) => {
        event.stopPropagation();
        const index = Number(button.getAttribute("data-recalc-section"));
        if (!Number.isFinite(index)) return;
        await recalcSection(index);
      });
    });
    document.querySelectorAll("[data-force-point-section]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        const index = Number(button.getAttribute("data-force-point-section"));
        if (!Number.isFinite(index)) return;
        startForcePointMode(index);
      });
    });
    document.querySelectorAll("[data-clear-point-section]").forEach((button) => {
      button.addEventListener("click", async (event) => {
        event.stopPropagation();
        const index = Number(button.getAttribute("data-clear-point-section"));
        if (!Number.isFinite(index)) return;
        await clearSectionPoint(index);
      });
    });

    syncPendingForcedPointsFromPayload();
    renderSectionOrderEditors();

    function renderMapWhenReady(attempt = 0) {
      const maps = window.kakao?.maps;
      const isReady = maps
        && typeof maps.Map === "function"
        && typeof maps.LatLng === "function"
        && typeof maps.LatLngBounds === "function";
      if (!isReady) {
        if (attempt >= 40) {
          const message = "카카오 지도 SDK 좌표 기능을 준비하지 못했습니다.";
          debugLog(message);
          setStatus(message, true);
          return;
        }
        if (attempt === 0 || attempt % 10 === 0) {
          debugLog('waiting for kakao maps coordinate API');
        }
        window.setTimeout(() => renderMapWhenReady(attempt + 1), 100);
        return;
      }
      try {
        renderMap();
      } catch (error) {
        if (attempt >= 40) {
          debugLog('map render failed: ' + String(error.message || error));
          setStatus(error.message || "카카오 지도 표시 중 오류가 발생했습니다.", true);
          return;
        }
        debugLog('map render retry: ' + String(error.message || error));
        window.setTimeout(() => renderMapWhenReady(attempt + 1), 100);
      }
    }

    loadKakaoMapSdk()
      .then(() => {
        debugLog('kakao maps SDK loaded / LatLng=' + String(typeof window.kakao?.maps?.LatLng));
        renderMapWhenReady();
      })
      .catch((error) => {
        debugLog('kakao maps SDK load failed: ' + String(error.message || error));
        setStatus(error.message || '카카오 지도 SDK를 불러오지 못했습니다.', true);
      });
  </script>
</body>
</html>`;
  }

  function writeRouteTimeSimulationMapWindow(targetWindow, reportId, routeName, departureTime) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      setStatus("표시할 운행시간 시뮬레이션 결과를 찾지 못했습니다. 다시 실행해 주세요.", true);
      return false;
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      setStatus("표시할 시간대 경로 결과를 찾지 못했습니다.", true);
      return false;
    }
    targetWindow.document.open();
    targetWindow.document.write(buildRouteTimeSimulationMapWindowHtml(reportId, routeName, simulation));
    targetWindow.document.close();
    return true;
  }

  function getRouteTimeSimulationMapWindowHtml(reportId, routeName, departureTime) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      return "";
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      return "";
    }
    return buildRouteTimeSimulationMapWindowHtml(reportId, routeName, simulation);
  }

  function getRouteTimeSimulationMapWindowPayload(reportId, routeName, departureTime) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      return null;
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      return null;
    }
    const originalPath = Array.isArray(simulation?.originalPathCoordinates) ? simulation.originalPathCoordinates : [];
    const chunks = Array.isArray(simulation?.chunks) ? simulation.chunks : [];
    const analysisPath = [];
    chunks.forEach((chunk) => {
      appendUniqueCoordinates(analysisPath, Array.isArray(chunk.coordinates) ? chunk.coordinates : []);
    });
    const sections = chunks.map((chunk, index) => {
      const rawBaseStops = getSimulationSectionBaseStops(chunk?.stops);
      const forcedStops = getSimulationSectionForcedStops(chunk?.stops);
      const chunkStops = Array.isArray(chunk?.stops) ? chunk.stops : [];
      const firstRouteStopIndex = Number(chunkStops[0]?.routeStopIndex);
      const lastRouteStopIndex = Number(chunkStops[chunkStops.length - 1]?.routeStopIndex);
      const guidancePoints = rawBaseStops.filter((stop) => {
        if (stop?.isVirtual !== true) return false;
        const routeStopIndex = Number(stop.routeStopIndex);
        if (Number.isFinite(firstRouteStopIndex) && Number.isFinite(lastRouteStopIndex) && Number.isFinite(routeStopIndex)) {
          // A guidance point on an overlap boundary belongs to the preceding section.
          return routeStopIndex > firstRouteStopIndex && routeStopIndex <= lastRouteStopIndex;
        }
        return rawBaseStops.indexOf(stop) > 0;
      });
      const chunkTimeProfile = (simulation.chunkTimeProfiles || []).find((item) => Number(item.sectionIndex || 0) === Number(chunk?.chunkIndex || index + 1)) || null;
      const isDrawnPath = chunk.pathMode === ROUTE_TIME_SIMULATION_PATH_MODE_DRAWN;
      const originalCoordinateGroups = isDrawnPath ? chunk.coordinateGroups : chunk.originalChunkCoordinateGroups;
      const originalCoordinates = getChunkOriginalCoordinates(chunk);
      const analysisDriveSeconds = chunk.driveSeconds;
      const analysisDistanceMeters = chunk.distanceMeters;
      const needsReview = chunk.validation?.status === "review";
      const analysisSummary = hasSimulationChunkEstimate(chunk)
        ? `${formatSimulationDurationLabel(analysisDriveSeconds)} / ${(analysisDistanceMeters / 1000).toFixed(2)}km`
        : "예측값 없음";
      return {
        sectionIndex: Number(chunk?.chunkIndex || index + 1),
        originalCoordinateGroups,
        originalCoordinates,
        analysisCoordinates: getChunkAnalysisCoordinates(chunk),
        stops: rawBaseStops.filter(isDisplayableSimulationStop),
        guidancePoints,
        baseStops: rawBaseStops,
        forcedStops,
        originalDistanceMeters: measureCoordinatePathDistance(originalCoordinates),
        analysisDistanceMeters,
        analysisDriveSeconds,
        analysisSummary,
        needsReview,
        validationMessage: formatSimulationChunkValidation(chunk),
        timelineSegments: Array.isArray(chunkTimeProfile?.segments) ? chunkTimeProfile.segments : [],
        correctionCount: forcedStops.length,
      };
    });
    return {
      reportId,
      routeName,
      departureTime: simulation?.departureTime || "",
      originalPath,
      analysisPath,
      analysisCoordinateGroups: sections.map(section => section.analysisCoordinates).filter(coordinates => coordinates.length >= 2),
      sections,
    };
  }

  function openRouteTimeSimulationMapWindow(reportId, routeName, departureTime) {
    if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
      setStatus("표시할 운행시간 시뮬레이션 결과를 찾지 못했습니다. 다시 실행해 주세요.", true);
      return;
    }
    const simulation = latestRouteTimeSimulationReport.rows.find((item) => item.routeName === routeName && item.departureTime === departureTime);
    if (!simulation) {
      setStatus("표시할 시간대 경로 결과를 찾지 못했습니다.", true);
      return;
    }
    if (routeTimeInlineWindowMode) {
      const inlineWindow = openRouteTimeInlineWindow(
        buildRouteTimeSimulationMapWindowHtml(reportId, routeName, simulation),
        `${routeName} 경로보기`,
        "map"
      );
      if (!inlineWindow) {
        setStatus("팝업과 인앱 창을 모두 열 수 없습니다. 브라우저 창 설정을 확인해 주세요.", true);
        return;
      }
      setStatus("Codex 인앱 창에서 운행시간 경로를 열었습니다.", false);
      return;
    }
    const mapWindow = window.open("", `route-time-map-${routeName}-${departureTime}`, "width=1520,height=980,resizable=yes,scrollbars=yes");
    if (!mapWindow) {
      setStatus("팝업이 차단되었습니다. 경로보기 창을 허용해 주세요.", true);
      return;
    }
    if (!writeRouteTimeSimulationMapWindow(mapWindow, reportId, routeName, departureTime)) {
      return;
    }
    mapWindow.focus();
  }

  async function requestRouteTimeSimulation(payload) {
    const response = await window.fetch("/api/simulate-route-times", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || "운행시간 시뮬레이션 요청에 실패했습니다.");
    }
    return result;
  }

  async function runRouteTimeSimulation(groupKey, options = {}) {
    const normalizedOptions = normalizeRouteTimeSimulationOptions({ ...options, pathMode: ROUTE_TIME_SIMULATION_PATH_MODE_KAKAO });
    const { selectedRouteNames } = normalizedOptions;
    if (!selectedRouteNames.length) {
      throw new Error("운행시간 시뮬레이션할 노선을 하나 이상 선택하세요.");
    }
    const departureSlots = buildSimulationDepartureSlots(normalizedOptions);
    if (!departureSlots.length) {
      throw new Error("시뮬레이션 시간대를 만들지 못했습니다. 시작 시각과 종료 시각을 확인하세요.");
    }
    appendRouteTimeSimulationLog("시뮬레이션을 시작합니다.", false, true);
    const routePayload = [];
    const excludedRoutes = [];
    for (const routeName of selectedRouteNames) {
      try {
        routePayload.push(buildRouteTimeSimulationSegments(routeName, normalizedOptions));
      } catch (error) {
        const reason = error.message || "노선 검증 중 오류가 발생했습니다.";
        excludedRoutes.push({ routeName, reason });
        appendRouteTimeSimulationLog(`${routeName} 제외: ${reason}`, true);
      }
    }
    if (!routePayload.length) {
      throw new Error("선택한 노선을 계산할 수 없습니다. 실행 로그에서 노선별 제외 사유를 확인하세요.");
    }
    const estimatedRequests = routePayload.reduce(
      (sum, route) => sum + route.segments.length * departureSlots.length,
      0
    );
    let fetchHeartbeat = null;
    let fetchHeartbeatIndex = 0;
    const heartbeatMessages = [
      "카카오 미래 길찾기 배치에 대한 응답을 대기 중입니다.",
      "청크 단위 운행시간을 수집하고 있습니다.",
      "시간대별 경로 결과를 검증하는 중입니다.",
      "주행시간 및 거리 메트릭을 집계 중입니다.",
    ];

    setRouteTimeSimulationConsoleState({
      headline: "운행시간 시뮬레이션 실행 콘솔",
      activeLabel: "Preflight",
      statusText: "입력 노선과 시간대를 검증하고 실행 계획을 구성하는 중입니다.",
      routeCount: routePayload.length,
      timeSlotCount: departureSlots.length,
      requestCount: estimatedRequests,
      currentRoute: "-",
      currentSlot: "-",
      currentChunk: "-",
      progress: 10,
    });
    appendRouteTimeSimulationLog(`계산 대상 ${routePayload.length}개 / 검증에서 제외 ${excludedRoutes.length}개 / 시간대 ${departureSlots.length}개 / 예상 카카오 호출 ${estimatedRequests}회`);
    appendRouteTimeSimulationLog(`세션 ID 준비 완료 / 그룹=${groupKey} / 날짜=${normalizedOptions.selectedDate} / 간격=${normalizedOptions.intervalMinutes}분 / 버스지체보정=${Number(normalizedOptions.busDelayPercent ?? DEFAULT_BUS_DELAY_PERCENT).toFixed(1)}% / 기준대기시간=${normalizedOptions.stopDwellSeconds}초`);
    appendRouteTimeSimulationLog(`적용식 · (카카오 미래 길찾기 주행시간 x (1 + 버스지체보정률)) + 정류장별 정차보정(기준 ${normalizedOptions.stopDwellSeconds}초 x 승객비중 가중치)`);
    routePayload.forEach((route, routeIndex) => {
      const routeResearch = buildRouteResearchProfile(route.routeName, route.totalDistanceMeters || 0, normalizedOptions);
      appendRouteTimeSimulationLog(
        `노선 ${routeIndex + 1}/${routePayload.length} 프리플라이트: ${route.routeName} / 정류장 ${route.stopCount}개 / 청크 ${route.segmentCount}개`
      );
      appendRouteTimeSimulationLog(
        `연구기준 적용: ${route.routeName} / 권역=${routeResearch.region} / 평균속도=${Number(routeResearch.regionAverageSpeedKmh || 0).toFixed(1)}km/h / 버스지체보정=${Number(routeResearch.busDelayPercent ?? DEFAULT_BUS_DELAY_PERCENT).toFixed(1)}% / 기준정차=${routeResearch.baseDwellSeconds}초 / 승객입력정류장=${routeResearch.ridershipStopCount}개`
      );
    });
    if (routePayload[0]) {
      appendRouteTimeSimulationLog(
        `첫 노선 스냅 보정: ${routePayload[0].snappedStopCount || 0}/${routePayload[0].stopCount}개 정류장`
      );
    }
    if (routePayload[0]?.segments?.[0]?.length >= 2) {
      const firstSegment = routePayload[0].segments[0];
      const firstOrigin = firstSegment[0];
      const firstDestination = firstSegment[firstSegment.length - 1];
      appendRouteTimeSimulationLog(
        `첫 구간 확인: ${routePayload[0].routeName} / origin=${firstOrigin.lng},${firstOrigin.lat} / destination=${firstDestination.lng},${firstDestination.lat}`
      );
      if (firstOrigin.originalLat != null && firstOrigin.originalLng != null && firstOrigin.snapDistanceMeters != null) {
        appendRouteTimeSimulationLog(
          `첫 출발점 보정: 원본=${firstOrigin.originalLng},${firstOrigin.originalLat} / 보정=${firstOrigin.lng},${firstOrigin.lat} / 거리=${firstOrigin.snapDistanceMeters}m`
        );
      }
    }
    setRouteTimeSimulationConsoleState({
      activeLabel: "Dispatch Ready",
      statusText: "카카오 미래 길찾기 요청을 준비했습니다.",
      currentRoute: routePayload[0]?.routeName || "-",
      currentSlot: departureSlots[0]?.label || "-",
      currentChunk: routePayload[0]?.segments?.length ? `1 / ${routePayload[0].segments.length}` : "-",
      progress: 18,
    });
    setStatus(`운행시간 시뮬레이션을 시작합니다. 노선 ${routePayload.length}개 / 시간대 ${departureSlots.length}개`, false);
    appendRouteTimeSimulationLog("카카오 미래 길찾기 배치 요청을 전송했습니다.");
    setRouteTimeSimulationConsoleState({
      activeLabel: "Dispatching Kakao Jobs",
      statusText: "청크별 미래 길찾기 응답을 기다리는 중입니다.",
      progress: 24,
    });
    try {
      fetchHeartbeat = window.setInterval(() => {
        const nextProgress = 32 + (fetchHeartbeatIndex % 6) * 8;
        setRouteTimeSimulationConsoleState({
          activeLabel: "Collecting Route Telemetry",
          statusText: heartbeatMessages[fetchHeartbeatIndex % heartbeatMessages.length],
          progress: Math.min(82, nextProgress),
        });
        appendRouteTimeSimulationLog(heartbeatMessages[fetchHeartbeatIndex % heartbeatMessages.length]);
        fetchHeartbeatIndex += 1;
      }, 1400);
      const responsePayload = await requestRouteTimeSimulation({
        groupKey,
        options: normalizedOptions,
        departureSlots,
        routes: routePayload,
      });
      if (fetchHeartbeat) {
        window.clearInterval(fetchHeartbeat);
        fetchHeartbeat = null;
      }
      appendRouteTimeSimulationLog("응답 payload 수신 완료. 결과 구조를 조립합니다.");
      setRouteTimeSimulationConsoleState({
        activeLabel: "Materializing Report",
        statusText: "수신된 청크 결과를 노선별 시간표 리포트로 조합하고 있습니다.",
        progress: 88,
      });
      const report = buildRouteTimeSimulationReport(responsePayload, normalizedOptions, excludedRoutes);
      latestRouteTimeSimulationReport = report;
      appendRouteTimeSimulationLog(`리포트 조합 완료 / 결과 ${report.rows.length}행 / 결과 창 렌더링 준비`);
      const reviewCount = report.rows.filter(row => row.needsReview).length;
      if (reviewCount) appendRouteTimeSimulationLog(`경로 확인 필요 ${reviewCount}행. 카카오 예측값과 확인이 필요한 구간은 결과 보기에서 확인하세요.`);
      const completionMessage = reviewCount
        ? `계산을 완료했습니다. 경로 확인이 필요한 ${reviewCount}행과 제외된 ${excludedRoutes.length}개 노선은 결과 보기에서 확인하세요.`
        : excludedRoutes.length
        ? `${routePayload.length}개 노선의 계산을 완료했습니다. 제외된 ${excludedRoutes.length}개 노선과 사유는 결과 보기에서 확인할 수 있습니다.`
        : "계산이 완료되었습니다. 아래 결과 보기 버튼으로 리포트를 열 수 있습니다.";
      setRouteTimeSimulationConsoleState({
        activeLabel: "Completed",
        statusText: completionMessage,
        progress: 100,
      });
      if (
        routeTimeConsoleWindowRef
        && !routeTimeConsoleWindowRef.closed
        && typeof routeTimeConsoleWindowRef.__setSimulationConsoleResultReady === "function"
      ) {
        routeTimeConsoleWindowRef.__setSimulationConsoleResultReady(report.id);
        routeTimeConsoleReportId = report.id;
      }
      appendRouteTimeSimulationLog(`시뮬레이션이 완료되었습니다. 결과 ${report.rows.length}행`);
      appendRouteTimeSimulationLog("결과 보기 버튼이 활성화되었습니다.");
      setStatus(completionMessage, false);
      return report;
    } catch (error) {
      if (fetchHeartbeat) {
        window.clearInterval(fetchHeartbeat);
        fetchHeartbeat = null;
      }
      setRouteTimeSimulationConsoleState({
        activeLabel: "Execution Failed",
        statusText: error.message || "운행시간 시뮬레이션 실행 중 오류가 발생했습니다.",
        progress: 100,
      });
      throw error;
    }
  }

  function estimateRouteDurationSeconds(distanceMeters) {
    const averageBusSpeedKmh = 18;
    const distanceKm = Number(distanceMeters || 0) / 1000;
    return distanceKm > 0 ? (distanceKm / averageBusSpeedKmh) * 3600 : 0;
  }

  function convertGeoPointToMeters(point, originLat) {
    const latRad = (Number(point.lat || 0) * Math.PI) / 180;
    const lngRad = (Number(point.lng || 0) * Math.PI) / 180;
    const originLatRad = (Number(originLat || 0) * Math.PI) / 180;
    const earthRadiusMeters = 6371000;
    return {
      x: earthRadiusMeters * lngRad * Math.cos(originLatRad),
      y: earthRadiusMeters * latRad,
    };
  }

  function crossProduct(o, a, b) {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  }

  function buildConvexHull(points) {
    const sorted = points
      .slice()
      .sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));

    if (sorted.length <= 1) {
      return sorted;
    }

    const lower = [];
    sorted.forEach((point) => {
      while (lower.length >= 2 && crossProduct(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
        lower.pop();
      }
      lower.push(point);
    });

    const upper = [];
    for (let index = sorted.length - 1; index >= 0; index -= 1) {
      const point = sorted[index];
      while (upper.length >= 2 && crossProduct(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
        upper.pop();
      }
      upper.push(point);
    }

    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  function calculatePolygonAreaSquareMeters(points) {
    if (points.length < 3) {
      return 0;
    }

    let area = 0;
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      area += current.x * next.y - next.x * current.y;
    }
    return Math.abs(area) / 2;
  }

  function calculateCoverageAreaSquareKm(routeNames) {
    const routeNameSet = new Set(routeNames);
    const rawPoints = [];

    getOperationalPoints().forEach((point) => {
      if (routeNameSet.has(point.routeName)) {
        rawPoints.push({ lat: point.lat, lng: point.lng });
      }
    });

    getAllPaths().forEach((pathItem) => {
      if (!routeNameSet.has(pathItem.routeName)) {
        return;
      }
      const coordinates = Array.isArray(pathItem.coordinates) ? pathItem.coordinates : [];
      if (!coordinates.length) {
        return;
      }
      const sampleStep = Math.max(1, Math.floor(coordinates.length / 50));
      for (let index = 0; index < coordinates.length; index += sampleStep) {
        const coordinate = coordinates[index];
        rawPoints.push({ lat: coordinate.lat, lng: coordinate.lng });
      }
      const lastCoordinate = coordinates[coordinates.length - 1];
      rawPoints.push({ lat: lastCoordinate.lat, lng: lastCoordinate.lng });
    });

    const uniquePoints = [];
    const seen = new Set();
    rawPoints.forEach((point) => {
      const key = `${Number(point.lat).toFixed(6)}:${Number(point.lng).toFixed(6)}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniquePoints.push(point);
      }
    });

    if (uniquePoints.length < 3) {
      return 0;
    }

    const originLat = uniquePoints.reduce((sum, point) => sum + Number(point.lat || 0), 0) / uniquePoints.length;
    const meterPoints = uniquePoints.map((point) => convertGeoPointToMeters(point, originLat));
    const hull = buildConvexHull(meterPoints);
    return calculatePolygonAreaSquareMeters(hull) / 1000000;
  }

  function buildRouteGroupComparisonMetrics(routeNames, busCount, minimumBusPerRoute = 1) {
    const routeNameSet = new Set(routeNames);
    const routeSummaries = routeNames.map((routeName) => {
      const routePaths = getAllPaths().filter((pathItem) => pathItem.routeName === routeName);
      const routePoints = getOperationalPointsInRoute(routeName);
      const totalDistanceMeters = routePaths.reduce(
        (sum, pathItem) =>
          sum + (Number(pathItem.totalDistanceMeters || pathItem.estimatedDistanceMeters) || calculatePathDistanceMeters(pathItem)),
        0
      );
      const totalDurationSeconds = routePaths.reduce((sum, pathItem) => {
        const measuredDuration = Number(pathItem.totalDurationSeconds || pathItem.estimatedDurationSeconds) || 0;
        const fallbackDuration = estimateRouteDurationSeconds(
          Number(pathItem.totalDistanceMeters || pathItem.estimatedDistanceMeters) || calculatePathDistanceMeters(pathItem)
        );
        return sum + (measuredDuration || fallbackDuration);
      }, 0);

      return {
        routeName,
        pointCount: routePoints.length,
        pathCount: routePaths.length,
        totalRidership: routePoints.reduce((sum, point) => sum + (normalizeRidershipValue(point.ridership) || 0), 0),
        totalDistanceMeters,
        totalDurationSeconds,
      };
    });

    const totalDistanceMeters = routeSummaries.reduce((sum, route) => sum + route.totalDistanceMeters, 0);
    const totalDurationSeconds = routeSummaries.reduce((sum, route) => sum + route.totalDurationSeconds, 0);
    const totalRidership = routeSummaries.reduce((sum, route) => sum + route.totalRidership, 0);
    const local = summarizeLocalAnalysis(routeNames);
    const coverageAreaSquareKm = calculateCoverageAreaSquareKm(routeNames);
    const effectiveBusCount = Math.max(busCount, routeNames.length * minimumBusPerRoute);
    const averageBusesPerRoute = routeNames.length ? effectiveBusCount / routeNames.length : 0;
    const averageRouteDurationSeconds = routeNames.length ? totalDurationSeconds / routeNames.length : 0;
    const averageHeadwayMinutes = averageBusesPerRoute > 0 ? averageRouteDurationSeconds / 60 / averageBusesPerRoute : 0;

    return {
      routeNames,
      routeCount: routeNames.length,
      pointCount: getOperationalPoints().filter((point) => routeNameSet.has(point.routeName)).length,
      pathCount: getAllPaths().filter((pathItem) => routeNameSet.has(pathItem.routeName)).length,
      totalDistanceMeters,
      totalDurationSeconds,
      averageDistanceMeters: routeNames.length ? totalDistanceMeters / routeNames.length : 0,
      averageDurationSeconds: averageRouteDurationSeconds,
      busCount: effectiveBusCount,
      averageBusesPerRoute,
      averageHeadwayMinutes,
      averageWaitMinutes: averageHeadwayMinutes / 2,
      coverageAreaSquareKm,
      totalRidership,
      duplicatePointCount: local.duplicatePointCount,
      overlappingSegmentCount: local.overlappingSegmentCount,
      routeSummaries,
    };
  }

  function buildRouteGroupComparisonReport(baseId, comparisonId) {
    const existingRouteNames = getRouteNamesByGroup(baseId);
    const improvedRouteNames = getRouteNamesByGroup(comparisonId);
    const existing = buildRouteGroupComparisonMetrics(existingRouteNames, existingRouteNames.length, 1);
    const improved = buildRouteGroupComparisonMetrics(improvedRouteNames, 12, 2);

    const distanceReductionMeters = Math.max(0, existing.totalDistanceMeters - improved.totalDistanceMeters);
    const durationReductionSeconds = Math.max(0, existing.averageDurationSeconds - improved.averageDurationSeconds);
    const waitReductionMinutes = Math.max(0, existing.averageWaitMinutes - improved.averageWaitMinutes);
    const coverageChangeSquareKm = improved.coverageAreaSquareKm - existing.coverageAreaSquareKm;

    return {
      generatedAt: new Date().toISOString(),
      type: "route-group-comparison-dashboard",
      baseGroupName: getRouteGroupLabel(baseId),
      comparisonGroupName: getRouteGroupLabel(comparisonId),
      existing,
      improved,
      assumptions: {
        existingBusPolicy: "개선 전 노선당 1대",
        improvedBusPolicy: "개선 후 노선당 최소 2대, 총 12대",
        fallbackSpeedKmh: 18,
      },
      improvements: {
        distanceReductionMeters,
        distanceReductionRate: existing.totalDistanceMeters > 0 ? distanceReductionMeters / existing.totalDistanceMeters : 0,
        durationReductionSeconds,
        durationReductionRate: existing.averageDurationSeconds > 0 ? durationReductionSeconds / existing.averageDurationSeconds : 0,
        waitReductionMinutes,
        waitReductionRate: existing.averageWaitMinutes > 0 ? waitReductionMinutes / existing.averageWaitMinutes : 0,
        coverageChangeSquareKm,
        coverageChangeRate: calculateChangeRate(existing.coverageAreaSquareKm, improved.coverageAreaSquareKm, "increase-good"),
        averageDistanceReductionRate: calculateChangeRate(existing.averageDistanceMeters, improved.averageDistanceMeters, "decrease-good"),
        busCountIncreaseRate: calculateChangeRate(existing.busCount, improved.busCount, "increase-good"),
        busesPerRouteIncreaseRate: calculateChangeRate(existing.averageBusesPerRoute, improved.averageBusesPerRoute, "increase-good"),
        headwayReductionRate: calculateChangeRate(existing.averageHeadwayMinutes, improved.averageHeadwayMinutes, "decrease-good"),
        duplicateReductionRate: calculateChangeRate(existing.duplicatePointCount, improved.duplicatePointCount, "decrease-good"),
        overlapReductionRate: calculateChangeRate(existing.overlappingSegmentCount, improved.overlappingSegmentCount, "decrease-good"),
      },
      message: `기존노선 ${existing.routeCount}개와 개선노선 ${improved.routeCount}개의 전후 비교표를 생성했습니다.`,
    };
  }

  function buildComparisonRow(label, beforeText, afterText, improvementText) {
    return `
      <tr>
        <th>${escapeHtml(label)}</th>
        <td>${escapeHtml(beforeText)}</td>
        <td>${escapeHtml(afterText)}</td>
        <td>${escapeHtml(improvementText)}</td>
      </tr>
    `;
  }

  function buildRouteComparisonWindowHtml(report) {
    const rows = [
      buildComparisonRow("총 노선 수", `${report.existing.routeCount}개`, `${report.improved.routeCount}개`, `${formatPercent(calculateChangeRate(report.existing.routeCount, report.improved.routeCount, "increase-good"))} 변화`),
      buildComparisonRow("총 정류장 수", `${report.existing.pointCount}개`, `${report.improved.pointCount}개`, `${formatPercent(calculateChangeRate(report.existing.pointCount, report.improved.pointCount, "increase-good"))} 변화`),
      buildComparisonRow("총 노선 운행거리", `${formatDistanceKm(report.existing.totalDistanceMeters)}km`, `${formatDistanceKm(report.improved.totalDistanceMeters)}km`, `${formatDistanceKm(report.improvements.distanceReductionMeters)}km 단축 (${formatPercent(report.improvements.distanceReductionRate)})`),
      buildComparisonRow("노선 구역 커버리지", `${formatAreaSquareKm(report.existing.coverageAreaSquareKm)}`, `${formatAreaSquareKm(report.improved.coverageAreaSquareKm)}`, `${report.improvements.coverageChangeSquareKm >= 0 ? "확대" : "축소"} ${formatPercent(Math.abs(report.improvements.coverageChangeRate))}`),
      buildComparisonRow("중복 정류장 후보", `${report.existing.duplicatePointCount}건`, `${report.improved.duplicatePointCount}건`, `${formatPercent(report.improvements.duplicateReductionRate)} 개선`),
      buildComparisonRow("중복 경로 구간", `${report.existing.overlappingSegmentCount}건`, `${report.improved.overlappingSegmentCount}건`, `${formatPercent(report.improvements.overlapReductionRate)} 개선`),
    ].join("");

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>전체노선 비교분석</title>
  <style>
    :root { color-scheme: light; --bg:#f4f7fb; --card:#ffffff; --line:#d7dfeb; --text:#172033; --muted:#5d6b85; --accent:#1d4ed8; --accent-soft:#e8f0ff; --good:#0f9f6e; }
    * { box-sizing:border-box; }
    body { margin:0; padding:24px; background:linear-gradient(180deg,#f8fbff 0%,#eef3f9 100%); color:var(--text); font:14px/1.5 "Segoe UI",sans-serif; }
    .wrap { max-width:1200px; margin:0 auto; }
    .hero { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; margin-bottom:18px; }
    .hero h1 { margin:0 0 6px; font-size:28px; }
    .hero p { margin:0; color:var(--muted); }
    .cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; margin-bottom:18px; }
    .card { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:18px; box-shadow:0 10px 30px rgba(19,34,68,.06); }
    .card h2 { margin:0 0 8px; font-size:13px; color:var(--muted); }
    .card strong { display:block; font-size:28px; margin-bottom:6px; }
    .card p { margin:0; color:var(--muted); }
    table { width:100%; border-collapse:collapse; background:var(--card); border:1px solid var(--line); border-radius:18px; overflow:hidden; box-shadow:0 10px 30px rgba(19,34,68,.06); }
    th, td { padding:14px 16px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; }
    thead th { background:#f8fbff; font-size:13px; }
    tbody th { width:18%; background:#fcfdff; }
    tbody tr:last-child th, tbody tr:last-child td { border-bottom:none; }
    .detail { margin-top:18px; background:var(--card); border:1px solid var(--line); border-radius:18px; padding:18px; box-shadow:0 10px 30px rgba(19,34,68,.06); }
    .detail h2 { margin:0 0 10px; font-size:18px; }
    .detail ul { margin:0; padding-left:18px; color:var(--muted); }
    .detail li + li { margin-top:8px; }
    .tag { display:inline-flex; align-items:center; padding:4px 8px; border-radius:999px; background:var(--accent-soft); color:var(--accent); font-size:12px; font-weight:700; }
    .good { color:var(--good); }
    @media (max-width: 900px) { .cards { grid-template-columns:1fr; } .hero { flex-direction:column; } table, thead, tbody, tr, th, td { display:block; } thead { display:none; } tbody th { width:auto; border-bottom:none; padding-bottom:0; } tbody td { padding-top:6px; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <div>
        <div class="tag">전체노선 비교분석</div>
        <h1>${escapeHtml(report.baseGroupName)} vs ${escapeHtml(report.comparisonGroupName)}</h1>
        <p>${escapeHtml(report.message)}</p>
      </div>
      <p>${escapeHtml(new Date(report.generatedAt).toLocaleString("ko-KR"))}</p>
    </div>
    <div class="cards">
      <div class="card">
        <h2>총 운행거리 개선</h2>
        <strong class="good">${escapeHtml(formatDistanceKm(report.improvements.distanceReductionMeters))}km</strong>
        <p>${escapeHtml(formatPercent(report.improvements.distanceReductionRate))} 단축</p>
      </div>
      <div class="card">
        <h2>평균 운행시간 개선</h2>
        <strong class="good">${escapeHtml(String(formatDurationMinutes(report.improvements.durationReductionSeconds)))}분</strong>
        <p>${escapeHtml(formatPercent(report.improvements.durationReductionRate))} 단축</p>
      </div>
      <div class="card">
        <h2>평균 대기시간 개선</h2>
        <strong class="good">${escapeHtml(report.improvements.waitReductionMinutes.toFixed(1))}분</strong>
        <p>${escapeHtml(formatPercent(report.improvements.waitReductionRate))} 감소</p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>비교 항목</th>
          <th>${escapeHtml(report.baseGroupName)}</th>
          <th>${escapeHtml(report.comparisonGroupName)}</th>
          <th>개선 내용</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="detail">
      <h2>상세 내용</h2>
      <ul>
        <li>개선 전은 노선당 1대 배차, 개선 후는 노선당 최소 2대이면서 총 12대를 균등 배분하는 조건으로 비교했습니다.</li>
        <li>운행시간은 경로에 저장된 총 운행시간을 우선 사용했고, 시간이 없는 경로는 평균 시속 ${escapeHtml(String(report.assumptions.fallbackSpeedKmh))}km 기준으로 보정했습니다.</li>
        <li>구역 커버리지는 정류장과 경로 좌표의 외곽 면적을 기준으로 계산해 전후 서비스 범위 변화를 비교했습니다.</li>
        <li>개선안은 평균 운행시간과 배차간격을 함께 줄여 승객 대기시간을 낮추는 방향으로 해석할 수 있습니다.</li>
        <li>중복 정류장과 중복 경로 구간 감소는 노선 체계 단순화와 운영 안정성 개선에 유리합니다.</li>
      </ul>
    </div>
  </div>
</body>
</html>`;
  }

  function openRouteComparisonWindow(report) {
    const comparisonWindow = window.open("", "route-group-comparison-dashboard", "width=1360,height=920,resizable=yes,scrollbars=yes");
    if (!comparisonWindow) {
      setStatus("팝업이 차단되었습니다. 전체노선 비교분석 창을 허용해 주세요.", true);
      return false;
    }
    comparisonWindow.document.open();
    comparisonWindow.document.write(buildRouteComparisonWindowHtml(report));
    comparisonWindow.document.close();
    comparisonWindow.focus();
    return true;
  }

  function chooseCanonicalStopName(points) {
    const counts = new Map();
    points.forEach((point) => {
      const name = String(point.name || "Unnamed Stop").trim() || "Unnamed Stop";
      counts.set(name, (counts.get(name) || 0) + 1);
    });

    return [...counts.entries()]
      .sort((a, b) => {
        if (b[1] !== a[1]) {
          return b[1] - a[1];
        }
        if (a[0].length !== b[0].length) {
          return a[0].length - b[0].length;
        }
        return a[0].localeCompare(b[0], "ko");
      })[0]?.[0] || "Unnamed Stop";
  }

  function buildOptimizedStops() {
    const allPoints = getAllPoints();
    const duplicateGroups = detectDuplicatePoints(30);
    const stopMap = new Map();
    const pointToStopId = new Map();

    duplicateGroups.forEach((group, index) => {
      const stopId = `optimized-group-${index + 1}`;
      stopMap.set(stopId, {
        id: stopId,
        name: chooseCanonicalStopName(group.points),
        lat: group.center.lat,
        lng: group.center.lng,
        sourceRoutes: [...new Set(group.points.map((point) => point.routeName))].sort((a, b) => a.localeCompare(b, "ko")),
        memberPoints: group.points.map((point) => ({
          id: point.id,
          routeName: point.routeName,
          name: point.name,
          lat: point.lat,
          lng: point.lng,
        })),
        duplicate: true,
      });
      group.points.forEach((point) => pointToStopId.set(point.id, stopId));
    });

    allPoints.forEach((point) => {
      if (pointToStopId.has(point.id)) {
        return;
      }
      const stopId = `optimized-solo-${point.id}`;
      stopMap.set(stopId, {
        id: stopId,
        name: point.name,
        lat: point.lat,
        lng: point.lng,
        sourceRoutes: [point.routeName],
        memberPoints: [{ id: point.id, routeName: point.routeName, name: point.name, lat: point.lat, lng: point.lng }],
        duplicate: false,
      });
      pointToStopId.set(point.id, stopId);
    });

    return {
      duplicateGroups,
      pointToStopId,
      stops: [...stopMap.values()],
    };
  }

  function hasKeyword(text, keywords) {
    const normalized = String(text || "").toLowerCase();
    return keywords.some((keyword) => normalized.includes(keyword));
  }

  function classifyStopRole(stop) {
    const name = String(stop.name || "");
    return {
      isResidential: hasKeyword(name, ["아파트", "apt", "주공", "힐스", "푸르지오", "자이", "e편한", "주택", "마을", "단지"]),
      isTransitHub: hasKeyword(name, ["역", "station", "환승", "지하철", "subway"]),
      isImportantFacility: hasKeyword(name, ["주민센터", "행정복지센터", "구청", "시청", "군청", "도청", "복지관", "보건소", "병원", "학교", "도서관", "공원", "터미널"]),
    };
  }

  function estimatePopulationFromAddressText(text) {
    const normalized = String(text || "").toLowerCase();
    let households = 0;

    if (hasKeyword(normalized, ["아파트", "주공", "푸르지오", "자이", "래미안", "힐스", "e편한", "단지"])) {
      households += 180;
    }
    if (hasKeyword(normalized, ["오피스텔", "주상복합"])) {
      households += 90;
    }
    if (hasKeyword(normalized, ["빌라", "연립", "다세대", "주택"])) {
      households += 45;
    }
    if (hasKeyword(normalized, ["마을", "주거", "타운"])) {
      households += 30;
    }
    if (hasKeyword(normalized, ["학교", "병원", "복지관", "주민센터", "구청", "시청"])) {
      households += 25;
    }

    if (!households && normalized.trim()) {
      households = 18;
    }

    return households;
  }

  function estimatePointPopulation(point, radiusMeters = 100) {
    const nearbyPoints = getOperationalPoints().filter(
      (candidate) => candidate.id !== point.id && distanceInMeters(point, candidate) <= radiusMeters
    );
    const addressScore = estimatePopulationFromAddressText(`${point.address} ${point.name}`);
    const nearbyHouseholds = nearbyPoints.reduce(
      (sum, candidate) => sum + estimatePopulationFromAddressText(`${candidate.address} ${candidate.name}`),
      0
    );
    const residentialNearbyCount = nearbyPoints.filter((candidate) =>
      hasKeyword(`${candidate.address} ${candidate.name}`, ["아파트", "주공", "푸르지오", "자이", "래미안", "힐스", "e편한", "주택", "빌라", "연립", "다세대", "단지", "마을"])
    ).length;

    const estimatedHouseholds = Math.max(10, Math.round(addressScore + nearbyHouseholds * 0.6 + nearbyPoints.length * 8));
    const estimatedPopulation = Math.round(estimatedHouseholds * 2.2);

    return {
      radiusMeters,
      nearbyStopCount: nearbyPoints.length,
      residentialNearbyCount,
      estimatedHouseholds,
      estimatedPopulation,
      basisText: `반경 ${radiusMeters}m 내 주변 정류장 ${nearbyPoints.length}개와 주소 키워드를 기준으로 추정`,
    };
  }

  function buildRouteSequencesFromStops(routes, pointToStopId) {
    return routes
      .map((routeName) => ({
        routeName,
        stopIds: getAllPoints()
          .filter((point) => point.routeName === routeName)
          .sort(comparePointsByOrder)
          .map((point) => pointToStopId.get(point.id))
          .filter(Boolean)
          .filter((stopId, index, list) => stopId !== list[index - 1]),
      }))
      .filter((sequence) => sequence.stopIds.length);
  }

  function enrichOptimizedStops(stops, routeSequences) {
    const routeOrderByStopId = new Map();
    routeSequences.forEach((sequence) => {
      sequence.stopIds.forEach((stopId, index) => {
        if (!routeOrderByStopId.has(stopId)) {
          routeOrderByStopId.set(stopId, []);
        }
        routeOrderByStopId.get(stopId).push({ routeName: sequence.routeName, order: index });
      });
    });

    return stops.map((stop) => {
      const role = classifyStopRole(stop);
      const sideCounts = stop.memberPoints.reduce(
        (acc, point) => {
          const side = inferPointTravelSide(point);
          if (side === "right") {
            acc.right += 1;
          } else if (side === "left") {
            acc.left += 1;
          } else {
            acc.unknown += 1;
          }
          return acc;
        },
        { right: 0, left: 0, unknown: 0 }
      );
      const preferredTravelSide =
        sideCounts.right > sideCounts.left ? "right" : sideCounts.left > sideCounts.right ? "left" : "unknown";
      return {
        ...stop,
        ...role,
        routeOrders: routeOrderByStopId.get(stop.id) || [],
        sideCounts,
        preferredTravelSide,
        importanceScore:
          Number(role.isTransitHub) * 10 +
          Number(role.isImportantFacility) * 7 +
          Number(role.isResidential) * 5 +
          stop.memberPoints.length * 2 +
          stop.sourceRoutes.length,
      };
    });
  }

  function estimateLoopDistanceMeters(stops) {
    if (!Array.isArray(stops) || stops.length < 2) {
      return 0;
    }
    let total = 0;
    for (let index = 0; index < stops.length - 1; index += 1) {
      total += distanceInMeters(stops[index], stops[index + 1]);
    }
    total += distanceInMeters(stops[stops.length - 1], stops[0]);
    return total;
  }

  function estimateLoopDurationSeconds(distanceMeters, stopCount) {
    const averageBusSpeedMetersPerSecond = 18000 / 3600;
    return Math.round(distanceMeters / averageBusSpeedMetersPerSecond + stopCount * 25);
  }

  function getRouteUniqueStops(route) {
    if (!route || !Array.isArray(route.stops)) {
      return [];
    }
    if (route.stops.length > 1 && route.stops[0].id === route.stops[route.stops.length - 1].id) {
      return route.stops.slice(0, -1);
    }
    return route.stops.slice();
  }

  function angleFromHub(hubStop, stop) {
    return Math.atan2(stop.lat - hubStop.lat, stop.lng - hubStop.lng);
  }

  function sortStopsForSimpleLoop(hubStop, stops, direction = "clockwise") {
    const sorted = stops
      .filter((stop) => stop.id !== hubStop.id)
      .slice()
      .sort((a, b) => {
        const angleDiff = angleFromHub(hubStop, a) - angleFromHub(hubStop, b);
        if (angleDiff !== 0) {
          return angleDiff;
        }
        return distanceInMeters(hubStop, a) - distanceInMeters(hubStop, b);
      });
    return direction === "counterclockwise" ? sorted.reverse() : sorted;
  }

  function normalizeLoopStopSequence(stops) {
    const deduped = [];
    stops.forEach((stop) => {
      const last = deduped[deduped.length - 1];
      if (!last || last.id !== stop.id) {
        deduped.push(stop);
      }
    });
    if (deduped.length > 1 && deduped[0].id !== deduped[deduped.length - 1].id) {
      deduped.push(deduped[0]);
    }
    return deduped;
  }

  function orderRouteStopsForLoop(hubStop, candidateStops, direction = "clockwise") {
    const uniqueById = new Map();
    candidateStops.forEach((stop) => {
      if (stop.id !== hubStop.id && !uniqueById.has(stop.id)) {
        uniqueById.set(stop.id, stop);
      }
    });
    return normalizeLoopStopSequence([hubStop, ...sortStopsForSimpleLoop(hubStop, [...uniqueById.values()], direction)]);
  }

  function choosePrimaryTransferHubs(stops, desiredHubCount = 3) {
    const candidates = stops
      .filter((stop) => stop.isTransitHub || stop.isImportantFacility)
      .sort((a, b) => {
        const transitDiff = Number(b.isTransitHub) - Number(a.isTransitHub);
        if (transitDiff !== 0) {
          return transitDiff;
        }
        const routeDiff = b.sourceRoutes.length - a.sourceRoutes.length;
        if (routeDiff !== 0) {
          return routeDiff;
        }
        return b.importanceScore - a.importanceScore;
      });

    const picked = [];
    const minHubDistanceMeters = 1200;
    candidates.forEach((candidate) => {
      if (picked.length >= desiredHubCount) {
        return;
      }
      const tooClose = picked.some((pickedHub) => distanceInMeters(candidate, pickedHub) < minHubDistanceMeters);
      if (!tooClose) {
        picked.push(candidate);
      }
    });

    if (picked.length >= 2) {
      return picked;
    }

    const fallback = stops
      .slice()
      .sort((a, b) => b.importanceScore - a.importanceScore)
      .filter((candidate) => !picked.some((pickedHub) => pickedHub.id === candidate.id));

    fallback.forEach((candidate) => {
      if (picked.length >= Math.max(2, Math.min(desiredHubCount, 4))) {
        return;
      }
      const tooClose = picked.some((pickedHub) => distanceInMeters(candidate, pickedHub) < 900);
      if (!tooClose) {
        picked.push(candidate);
      }
    });

    return picked.length ? picked : stops.slice().sort((a, b) => b.importanceScore - a.importanceScore).slice(0, 1);
  }

  function assignStopsToTransferHubs(stops, hubs) {
    const assignments = new Map(hubs.map((hub) => [hub.id, []]));
    stops.forEach((stop) => {
      let selectedHub = hubs[0];
      let bestScore = Number.POSITIVE_INFINITY;
      hubs.forEach((hub) => {
        const distance = distanceInMeters(stop, hub);
        const routePenalty = stop.sourceRoutes.some((routeName) => hub.sourceRoutes.includes(routeName)) ? -500 : 0;
        const score = distance + routePenalty;
        if (score < bestScore) {
          bestScore = score;
          selectedHub = hub;
        }
      });
      assignments.get(selectedHub.id).push(stop);
    });
    return assignments;
  }

  function canRouteMeetConstraints(stops, constraints = {}) {
    const {
      maxDistanceMeters = 9800,
      maxDurationSeconds = 3000,
      minUniqueStops = 3,
      maxUniqueStops = 9,
    } = constraints;
    const normalizedStops = normalizeLoopStopSequence(stops);
    const uniqueStops = normalizedStops.slice(0, -1);
    if (uniqueStops.length < minUniqueStops || uniqueStops.length > maxUniqueStops) {
      return false;
    }
    const distanceMeters = estimateLoopDistanceMeters(normalizedStops);
    const durationSeconds = estimateLoopDurationSeconds(distanceMeters, uniqueStops.length);
    return (
      distanceMeters <= maxDistanceMeters &&
      durationSeconds <= maxDurationSeconds &&
      hasValidStopSpacing(normalizedStops)
    );
  }

  function getConsecutiveStopDistances(stops) {
    if (!Array.isArray(stops) || stops.length < 2) {
      return [];
    }

    const distances = [];
    for (let index = 0; index < stops.length - 1; index += 1) {
      distances.push(distanceInMeters(stops[index], stops[index + 1]));
    }
    return distances;
  }

  function hasValidStopSpacing(stops, minMeters = 100, maxMeters = 300) {
    const distances = getConsecutiveStopDistances(stops);
    if (!distances.length) {
      return false;
    }
    return distances.every((distance) => distance >= minMeters && distance <= maxMeters);
  }

  function createOptimizedRouteRecord(routeNamePrefix, routeIndex, hubStop, stops, direction = "clockwise", serviceSide = "right") {
    const normalizedStops = normalizeLoopStopSequence(stops);
    return {
      id: `optimized-route-${routeIndex}`,
      routeName: `${routeNamePrefix}${routeIndex}`,
      hubStopId: hubStop.id,
      hubStopName: hubStop.name,
      transferStopIds: [hubStop.id],
      circulationDirection: direction,
      serviceSide,
      stops: normalizedStops,
      stopIds: normalizedStops.map((stop) => stop.id),
    };
  }

  function splitStopsByTravelSide(hubStop, assignedStops) {
    const buckets = {
      right: [],
      left: [],
      unknown: [],
    };
    assignedStops.forEach((stop) => {
      if (stop.id === hubStop.id) {
        return;
      }
      const side = stop.preferredTravelSide || "unknown";
      if (side === "left") {
        buckets.left.push(stop);
      } else if (side === "right") {
        buckets.right.push(stop);
      } else {
        buckets.unknown.push(stop);
      }
    });

    const targetBucket = buckets.right.length >= buckets.left.length ? "right" : "left";
    if (buckets.unknown.length) {
      buckets[targetBucket].push(...buckets.unknown);
    }

    return [
      { serviceSide: "right", direction: "clockwise", stops: buckets.right },
      { serviceSide: "left", direction: "counterclockwise", stops: buckets.left },
    ].filter((item) => item.stops.length);
  }

  function rebalanceSmallRouteGroups(groups, minGroupSize) {
    if (groups.length <= 1) {
      return groups;
    }

    for (let index = groups.length - 1; index >= 0; index -= 1) {
      if (groups[index].length >= minGroupSize) {
        continue;
      }

      if (index > 0) {
        groups[index - 1].push(...groups[index]);
      } else if (groups[index + 1]) {
        groups[index + 1] = [...groups[index], ...groups[index + 1]];
      }
      groups.splice(index, 1);
    }

    return groups;
  }

  function buildLoopRoutesForHub(hubStop, assignedStops, routeNamePrefix, startingIndex) {
    const routeConstraints = {
      maxDistanceMeters: 9800,
      maxDurationSeconds: 3000,
      minUniqueStops: 3,
      maxUniqueStops: 9,
    };
    const routes = [];
    let routeIndex = startingIndex;
    const sideGroups = splitStopsByTravelSide(hubStop, assignedStops);

    sideGroups.forEach(({ serviceSide, direction, stops }) => {
      const pool = sortStopsForSimpleLoop(hubStop, stops, direction);
      if (pool.length <= routeConstraints.minUniqueStops - 1) {
        routes.push(createOptimizedRouteRecord(routeNamePrefix, routeIndex, hubStop, [hubStop, ...pool], direction, serviceSide));
        routeIndex += 1;
        return;
      }

      const groups = [];
      let currentGroup = [];
      pool.forEach((candidate) => {
        if (currentGroup.length) {
          const previousStop = currentGroup[currentGroup.length - 1];
          const spacing = distanceInMeters(previousStop, candidate);
          if (spacing < 100) {
            return;
          }
          if (spacing > 300 && currentGroup.length >= routeConstraints.minUniqueStops - 1) {
            groups.push(currentGroup);
            currentGroup = [candidate];
            return;
          }
        }

        const proposedGroup = [...currentGroup, candidate];
        const proposedStops = orderRouteStopsForLoop(hubStop, proposedGroup, direction);
        if (canRouteMeetConstraints(proposedStops, routeConstraints)) {
          currentGroup = proposedGroup;
          return;
        }

        if (currentGroup.length) {
          groups.push(currentGroup);
          currentGroup = [candidate];
        } else {
          groups.push([candidate]);
        }
      });
      if (currentGroup.length) {
        groups.push(currentGroup);
      }

      rebalanceSmallRouteGroups(groups, routeConstraints.minUniqueStops - 1);

      groups.forEach((group) => {
        if (!group.length) {
          return;
        }
        routes.push(createOptimizedRouteRecord(routeNamePrefix, routeIndex, hubStop, [hubStop, ...group], direction, serviceSide));
        routeIndex += 1;
      });
    });

    return {
      routes,
      nextRouteIndex: routeIndex,
    };
  }

  function absorbUncoveredStopsIntoRoutes(routes, uncoveredStops, hubStop) {
    uncoveredStops.forEach((stop) => {
      let bestRoute = null;
      let bestScore = Number.POSITIVE_INFINITY;
      routes.forEach((route) => {
        if (
          stop.preferredTravelSide &&
          stop.preferredTravelSide !== "unknown" &&
          route.serviceSide &&
          route.serviceSide !== stop.preferredTravelSide
        ) {
          return;
        }
        const candidateUniqueStops = [...getRouteUniqueStops(route), stop];
        const candidateStops = orderRouteStopsForLoop(hubStop, candidateUniqueStops, route.circulationDirection);
        const distanceMeters = estimateLoopDistanceMeters(candidateStops);
        const durationSeconds = estimateLoopDurationSeconds(distanceMeters, candidateUniqueStops.length);
        if (distanceMeters > 9800 || durationSeconds > 3000 || candidateUniqueStops.length > 9) {
          return;
        }
        const score = distanceMeters + durationSeconds / 4;
        if (score < bestScore) {
          bestScore = score;
          bestRoute = route;
        }
      });

      if (bestRoute) {
        const nextStops = orderRouteStopsForLoop(
          hubStop,
          [...getRouteUniqueStops(bestRoute), stop],
          bestRoute.circulationDirection
        );
        bestRoute.stops = nextStops;
        bestRoute.stopIds = nextStops.map((item) => item.id);
      }
    });
  }

  function splitRouteIntoSimpleLoops(route, maxSegments = 2) {
    const uniqueStops = getRouteUniqueStops(route);
    if (uniqueStops.length <= 4) {
      return [route];
    }

    const [hubStop, ...others] = uniqueStops;
    const sorted = sortStopsForSimpleLoop(hubStop, others, route.circulationDirection);
    const chunkSize = Math.max(2, Math.ceil(sorted.length / Math.max(2, maxSegments)));
    const chunks = [];
    for (let index = 0; index < sorted.length; index += chunkSize) {
      chunks.push(sorted.slice(index, index + chunkSize));
    }
    rebalanceSmallRouteGroups(chunks, 2);

    return chunks
      .filter((chunk) => chunk.length)
      .map((chunk) => ({
        ...route,
        stops: orderRouteStopsForLoop(hubStop, [hubStop, ...chunk], route.circulationDirection),
        stopIds: orderRouteStopsForLoop(hubStop, [hubStop, ...chunk], route.circulationDirection).map((stop) => stop.id),
      }));
  }

  function mergeRoutePair(leftRoute, rightRoute) {
    const leftUniqueStops = getRouteUniqueStops(leftRoute);
    const rightUniqueStops = getRouteUniqueStops(rightRoute);
    const hubStop = leftUniqueStops[0] || rightUniqueStops[0];
    if (!hubStop) {
      return leftRoute;
    }

    const mergedStops = orderRouteStopsForLoop(hubStop, [...leftUniqueStops, ...rightUniqueStops]);
    return {
      ...leftRoute,
      hubStopId: hubStop.id,
      hubStopName: hubStop.name,
      transferStopIds: [...new Set([...(leftRoute.transferStopIds || []), ...(rightRoute.transferStopIds || []), hubStop.id])],
      stops: mergedStops,
      stopIds: mergedStops.map((stop) => stop.id),
    };
  }

  function balanceOptimizedRouteCount(routes, minRoutes = 5, maxRoutes = 15) {
    let workingRoutes = routes.slice();

    while (workingRoutes.length < minRoutes) {
      let splitIndex = -1;
      let splitSize = 0;
      workingRoutes.forEach((route, index) => {
        const uniqueCount = getRouteUniqueStops(route).length;
        if (uniqueCount > splitSize && uniqueCount >= 6) {
          splitIndex = index;
          splitSize = uniqueCount;
        }
      });

      if (splitIndex === -1) {
        break;
      }

      const routeToSplit = workingRoutes[splitIndex];
      const currentUniqueCount = getRouteUniqueStops(routeToSplit).length;
      const shortage = minRoutes - workingRoutes.length;
      const targetSegments = Math.min(
        Math.max(2, shortage + 1),
        Math.max(2, Math.floor(currentUniqueCount / 2))
      );
      const splitRoutes = splitRouteIntoSimpleLoops(routeToSplit, targetSegments);
      if (splitRoutes.length <= 1) {
        break;
      }
      workingRoutes.splice(splitIndex, 1, ...splitRoutes);
    }

    while (workingRoutes.length > maxRoutes) {
      let mergeIndex = -1;
      let mergeScore = Number.POSITIVE_INFINITY;
      for (let index = 0; index < workingRoutes.length - 1; index += 1) {
        const currentCount = getRouteUniqueStops(workingRoutes[index]).length;
        const nextCount = getRouteUniqueStops(workingRoutes[index + 1]).length;
        const score = currentCount + nextCount;
        if (score < mergeScore) {
          mergeScore = score;
          mergeIndex = index;
        }
      }

      if (mergeIndex === -1) {
        break;
      }

      const merged = mergeRoutePair(workingRoutes[mergeIndex], workingRoutes[mergeIndex + 1]);
      workingRoutes.splice(mergeIndex, 2, merged);
    }

    return workingRoutes;
  }

  function ensureSharedTransferStops(routes) {
    const stopUsage = new Map();
    routes.forEach((route) => {
      (route.transferStopIds || []).forEach((stopId) => {
        stopUsage.set(stopId, (stopUsage.get(stopId) || 0) + 1);
      });
    });

    return routes.map((route) => {
      const uniqueStops = getRouteUniqueStops(route);
      const transferStops = uniqueStops.filter((stop) => stop.isTransitHub || stop.isImportantFacility);
      let transferStopIds = transferStops
        .map((stop) => stop.id)
        .filter((stopId) => (stopUsage.get(stopId) || 0) > 1);

      if (!transferStopIds.length) {
        const fallbackStop = uniqueStops.find((stop) => stop.id === route.hubStopId) || uniqueStops[0];
        transferStopIds = fallbackStop ? [fallbackStop.id] : [];
      }

      return {
        ...route,
        transferStopIds,
      };
    });
  }

  function hasSharedTransferStop(route, routes) {
    return (route.transferStopIds || []).some((stopId) =>
      routes.some((otherRoute) => otherRoute.id !== route.id && (otherRoute.transferStopIds || []).includes(stopId))
    );
  }

  function buildReachabilityGraph(routes) {
    const graph = new Map(routes.map((route) => [route.id, new Set()]));
    for (let index = 0; index < routes.length; index += 1) {
      for (let otherIndex = index + 1; otherIndex < routes.length; otherIndex += 1) {
        const current = routes[index];
        const other = routes[otherIndex];
        const sharesTransfer = current.transferStopIds.some((stopId) => other.transferStopIds.includes(stopId));
        if (sharesTransfer) {
          graph.get(current.id).add(other.id);
          graph.get(other.id).add(current.id);
        }
      }
    }
    return graph;
  }

  function calculateMaxTransfers(routes) {
    if (routes.length <= 1) {
      return 0;
    }
    const graph = buildReachabilityGraph(routes);
    let maxTransfers = 0;
    routes.forEach((route) => {
      const queue = [{ routeId: route.id, depth: 0 }];
      const visited = new Set([route.id]);
      while (queue.length) {
        const current = queue.shift();
        maxTransfers = Math.max(maxTransfers, current.depth);
        (graph.get(current.routeId) || []).forEach((neighborId) => {
          if (!visited.has(neighborId)) {
            visited.add(neighborId);
            queue.push({ routeId: neighborId, depth: current.depth + 1 });
          }
        });
      }
    });
    return maxTransfers;
  }

  function buildOptimizationPlan() {
    const sourceRoutes = getRoutes();
    const allPoints = getAllPoints();
    if (allPoints.length < 2) {
      throw new Error("최적화를 하려면 정류장이 2개 이상 필요합니다.");
    }

    const optimized = buildOptimizedStops();
    const routeSequences = buildRouteSequencesFromStops(sourceRoutes, optimized.pointToStopId);
    const enrichedStops = enrichOptimizedStops(optimized.stops, routeSequences);
    const desiredHubCount = Math.max(2, Math.min(4, Math.round(enrichedStops.length / 18)));
    const transferHubs = choosePrimaryTransferHubs(enrichedStops, desiredHubCount);
    const hubAssignments = assignStopsToTransferHubs(enrichedStops, transferHubs);

    const routes = [];
    let routeIndex = 1;
    transferHubs.forEach((hubStop) => {
      const assignedStops = hubAssignments.get(hubStop.id) || [hubStop];
      const built = buildLoopRoutesForHub(hubStop, assignedStops, "신규", routeIndex);
      routes.push(...built.routes);
      routeIndex = built.nextRouteIndex;
    });

    const balancedRoutes = balanceOptimizedRouteCount(routes, 5, 15);

    const coveredStopIds = new Set(balancedRoutes.flatMap((route) => route.stopIds));
    absorbUncoveredStopsIntoRoutes(
      balancedRoutes,
      enrichedStops.filter((stop) => !coveredStopIds.has(stop.id)),
      transferHubs[0]
    );
    const transferReadyRoutes = ensureSharedTransferStops(balancedRoutes);

    const summarizedRoutes = transferReadyRoutes.map((route) => {
      const uniqueStops = getRouteUniqueStops(route);
      const estimatedDistanceMeters = Number(estimateLoopDistanceMeters(route.stops).toFixed(1));
      const estimatedDurationSeconds = estimateLoopDurationSeconds(estimatedDistanceMeters, uniqueStops.length);
      return {
        ...route,
        uniqueStops,
        estimatedDistanceMeters,
        estimatedDurationSeconds,
      };
    });

    return {
      generatedAt: new Date().toISOString(),
      sourceRoutes,
      sourceRouteCount: sourceRoutes.length,
      originalPointCount: allPoints.length,
      optimizedStopCount: enrichedStops.length,
      removedStopCount: Math.max(0, allPoints.length - enrichedStops.length),
      duplicateGroupCount: optimized.duplicateGroups.length,
      duplicateGroups: optimized.duplicateGroups,
      transferHubs: transferHubs.map((hub) => ({
        id: hub.id,
        name: hub.name,
        lat: hub.lat,
        lng: hub.lng,
        sourceRoutes: hub.sourceRoutes,
      })),
      routes: summarizedRoutes,
      maxTransfers: calculateMaxTransfers(summarizedRoutes),
      constraints: {
        maxDistanceMeters: 12000,
        maxDurationSeconds: 3600,
        maxTransfers: 2,
        minRoutes: 5,
        maxRoutes: 15,
        loopRequired: true,
      },
    };
  }

  function appendUniqueCoordinates(target, coordinates) {
    coordinates.forEach((coordinate) => {
      const normalized = {
        lat: Number(coordinate.lat),
        lng: Number(coordinate.lng),
        altitude: null,
      };
      if (!Number.isFinite(normalized.lat) || !Number.isFinite(normalized.lng)) {
        return;
      }
      const last = target[target.length - 1];
      if (!last || last.lat !== normalized.lat || last.lng !== normalized.lng) {
        target.push(normalized);
      }
    });
  }

  function measureCoordinatePathDistance(coordinates) {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return 0;
    }

    let distance = 0;
    for (let index = 1; index < coordinates.length; index += 1) {
      distance += segmentLengthMeters(coordinates[index - 1], coordinates[index]);
    }
    return Number(distance.toFixed(1));
  }

  function findNearestCoordinateIndex(coordinates, point) {
    let bestIndex = -1;
    let bestDistance = Number.POSITIVE_INFINITY;

    coordinates.forEach((coordinate, index) => {
      const distance = distanceInMeters(coordinate, point);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });

    return {
      index: bestIndex,
      distanceMeters: bestDistance,
    };
  }

  function findNearestCoordinateIndexInRange(coordinates, point, startIndex = 0, endIndex = null) {
    if (!Array.isArray(coordinates) || !coordinates.length) {
      return {
        index: -1,
        distanceMeters: Number.POSITIVE_INFINITY,
      };
    }
    const normalizedStartIndex = Math.max(0, Math.min(coordinates.length - 1, Math.round(Number(startIndex) || 0)));
    const normalizedEndIndex = endIndex == null
      ? coordinates.length - 1
      : Math.max(normalizedStartIndex, Math.min(coordinates.length - 1, Math.round(Number(endIndex) || 0)));
    let bestIndex = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = normalizedStartIndex; index <= normalizedEndIndex; index += 1) {
      const coordinate = coordinates[index];
      const distance = distanceInMeters(coordinate, point);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }
    return {
      index: bestIndex,
      distanceMeters: bestDistance,
    };
  }

  function sliceCoordinatesBetweenPoints(coordinates, startPoint, endPoint, toleranceMeters = 250) {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return [];
    }

    const start = findNearestCoordinateIndex(coordinates, startPoint);
    const end = findNearestCoordinateIndex(coordinates, endPoint);

    if (start.index < 0 || end.index < 0) {
      return [];
    }
    if (start.distanceMeters > toleranceMeters || end.distanceMeters > toleranceMeters) {
      return [];
    }
    if (end.index <= start.index) {
      return [];
    }

    return coordinates.slice(start.index, end.index + 1);
  }

  function sliceCoordinatesBetweenPointsForward(coordinates, startPoint, endPoint, startSearchIndex = 0, toleranceMeters = 250) {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return {
        coordinates: [],
        endIndex: -1,
      };
    }
    const start = findNearestCoordinateIndexInRange(coordinates, startPoint, startSearchIndex);
    if (start.index < 0 || start.distanceMeters > toleranceMeters) {
      return {
        coordinates: [],
        endIndex: -1,
      };
    }
    const end = findNearestCoordinateIndexInRange(coordinates, endPoint, start.index + 1);
    if (end.index < 0 || end.distanceMeters > toleranceMeters || end.index <= start.index) {
      return {
        coordinates: [],
        endIndex: -1,
      };
    }
    return {
      coordinates: coordinates.slice(start.index, end.index + 1),
      endIndex: end.index,
    };
  }

  async function requestDesignedRouteSegment(routeName, points, designOptions = {}) {
    if (points.length < 2) {
      throw new Error("Designed route segment requires at least two points.");
    }

    const result = await requestDesignedRoute(routeName, points, designOptions);
    const selected = chooseBestDesignedRoute(result.routes, designOptions);
    if (!selected) {
      throw new Error("Designed route did not return a usable route.");
    }
    const coordinates = extractDesignedRouteCoordinates(result, selected.index);
    const summary = extractDesignedRouteSummary(result, selected.index);
    if (coordinates.length < 2) {
      throw new Error("Designed route did not return enough coordinates.");
    }
    return {
      payload: result,
      routeIndex: selected.index,
      coordinates,
      usedFallback: false,
      totalDistanceMeters: summary.totalDistanceMeters,
      totalDurationSeconds: summary.totalDurationSeconds,
    };
  }

  async function requestDesignedRoutePairWithContext(routeName, allPoints, startIndex, designOptions = {}) {
    const startPoint = allPoints[startIndex];
    const endPoint = allPoints[startIndex + 1];
    const attempts = [];

    if (startIndex > 0 && startIndex + 1 < allPoints.length - 1) {
      attempts.push({
        label: "context-both",
        points: [allPoints[startIndex - 1], startPoint, endPoint, allPoints[startIndex + 2]],
        sectionIndex: 1,
      });
    }
    if (startIndex > 0) {
      attempts.push({
        label: "context-prev",
        points: [allPoints[startIndex - 1], startPoint, endPoint],
        sectionIndex: 1,
      });
    }
    if (startIndex + 1 < allPoints.length - 1) {
      attempts.push({
        label: "context-next",
        points: [startPoint, endPoint, allPoints[startIndex + 2]],
        sectionIndex: 0,
      });
    }

    for (const attempt of attempts) {
      try {
        const result = await requestDesignedRouteSegment(`${routeName}-${attempt.label}-${startIndex + 1}`, attempt.points, designOptions);
        const sectionCoordinates = extractDesignedRouteSectionCoordinates(
          result.payload,
          result.routeIndex,
          attempt.sectionIndex
        );
        if (sectionCoordinates.length >= 2) {
          const sectionSummary = extractDesignedRouteSectionSummary(
            result.payload,
            result.routeIndex,
            attempt.sectionIndex
          );
          return {
            coordinates: sectionCoordinates,
            usedFallback: false,
            totalDistanceMeters: sectionSummary.totalDistanceMeters || measureCoordinatePathDistance(sectionCoordinates),
            totalDurationSeconds: sectionSummary.totalDurationSeconds || result.totalDurationSeconds,
          };
        }
        const slicedCoordinates = sliceCoordinatesBetweenPoints(result.coordinates, startPoint, endPoint);
        if (slicedCoordinates.length >= 2) {
          const slicedDistance = measureCoordinatePathDistance(slicedCoordinates);
          const distanceRatio = result.totalDistanceMeters > 0 ? Math.min(1, slicedDistance / result.totalDistanceMeters) : 0;
          return {
            coordinates: slicedCoordinates,
            usedFallback: false,
            totalDistanceMeters: slicedDistance,
            totalDurationSeconds: Math.round((result.totalDurationSeconds || 0) * distanceRatio),
          };
        }
      } catch (error) {
        continue;
      }
    }

    throw new Error(`"${startPoint?.name || `${startIndex + 1}번 정류장`}" -> "${endPoint?.name || `${startIndex + 2}번 정류장`}" 구간의 도로 경로를 생성하지 못했습니다.`);
  }

  async function requestDesignedRouteRange(routeName, allPoints, startIndex, endIndex, designOptions = {}, depth = 0) {
    const rangePoints = allPoints.slice(startIndex, endIndex + 1);
    if (rangePoints.length < 2) {
      throw new Error("노선 생성에는 정류장 2개 이상이 필요합니다.");
    }

    const maxPointsPerRequest = 10;
    const canTryDirectRequest = rangePoints.length <= maxPointsPerRequest;

    if (canTryDirectRequest) {
      try {
        return await requestDesignedRouteSegment(`${routeName}-${startIndex + 1}-${endIndex + 1}`, rangePoints, designOptions);
      } catch (error) {
        if (rangePoints.length === 2) {
          return requestDesignedRoutePairWithContext(routeName, allPoints, startIndex, designOptions);
        }
      }
    }

    if (rangePoints.length === 2) {
      return requestDesignedRoutePairWithContext(routeName, allPoints, startIndex, designOptions);
    }

    const splitIndex = Math.floor((startIndex + endIndex) / 2);
    if (splitIndex <= startIndex || splitIndex >= endIndex) {
      return requestDesignedRoutePairWithContext(routeName, allPoints, startIndex, designOptions);
    }

    const leftSegment = await requestDesignedRouteRange(routeName, allPoints, startIndex, splitIndex, designOptions, depth + 1);
    const rightSegment = await requestDesignedRouteRange(routeName, allPoints, splitIndex, endIndex, designOptions, depth + 1);
    const coordinates = [];
    appendUniqueCoordinates(coordinates, leftSegment.coordinates);
    appendUniqueCoordinates(coordinates, rightSegment.coordinates);

    return {
      coordinates,
      usedFallback: false,
      totalDistanceMeters: Number(((leftSegment.totalDistanceMeters || 0) + (rightSegment.totalDistanceMeters || 0)).toFixed(1)),
      totalDurationSeconds: Math.round((leftSegment.totalDurationSeconds || 0) + (rightSegment.totalDurationSeconds || 0)),
    };
  }

  async function requestDesignedRouteInBatches(routeName, points, designOptions = {}) {
    if (points.length < 2) {
      throw new Error("노선 생성에는 정류장 2개 이상이 필요합니다.");
    }

    try {
      return await requestDesignedRouteRange(routeName, points, 0, points.length - 1, designOptions);
    } catch (error) {
      throw new Error(error.message || "도로 경로를 생성하지 못했습니다.");
    }
  }

  function finalizeRouteMetrics(route) {
    const uniqueStops = getRouteUniqueStops(route);
    const estimatedDistanceMeters = Number(estimateLoopDistanceMeters(route.stops).toFixed(1));
    const estimatedDurationSeconds = estimateLoopDurationSeconds(estimatedDistanceMeters, uniqueStops.length);
    return {
      ...route,
      uniqueStops,
      estimatedDistanceMeters,
      estimatedDurationSeconds,
    };
  }

  function coordinateKey(coordinate, precision = 4) {
    return `${Number(coordinate.lat).toFixed(precision)},${Number(coordinate.lng).toFixed(precision)}`;
  }

  function routeStopOverlapRatio(leftRoute, rightRoute) {
    const leftIds = new Set(getRouteUniqueStops(leftRoute).map((stop) => stop.id));
    const rightIds = new Set(getRouteUniqueStops(rightRoute).map((stop) => stop.id));
    if (!leftIds.size || !rightIds.size) {
      return 0;
    }
    let sharedCount = 0;
    leftIds.forEach((stopId) => {
      if (rightIds.has(stopId)) {
        sharedCount += 1;
      }
    });
    return sharedCount / Math.min(leftIds.size, rightIds.size);
  }

  function routePathOverlapRatio(leftRoute, rightRoute) {
    const leftCoordinates = Array.isArray(leftRoute.coordinates) ? leftRoute.coordinates : [];
    const rightCoordinates = Array.isArray(rightRoute.coordinates) ? rightRoute.coordinates : [];
    if (!leftCoordinates.length || !rightCoordinates.length) {
      return 0;
    }
    const leftKeys = new Set(leftCoordinates.map((coordinate) => coordinateKey(coordinate)));
    const rightKeys = new Set(rightCoordinates.map((coordinate) => coordinateKey(coordinate)));
    let sharedCount = 0;
    leftKeys.forEach((key) => {
      if (rightKeys.has(key)) {
        sharedCount += 1;
      }
    });
    return sharedCount / Math.min(leftKeys.size, rightKeys.size);
  }

  function routeOverlapRatio(leftRoute, rightRoute) {
    const stopOverlap = routeStopOverlapRatio(leftRoute, rightRoute);
    const pathOverlap = routePathOverlapRatio(leftRoute, rightRoute);
    return Math.max(stopOverlap, pathOverlap, (stopOverlap + pathOverlap) / 2);
  }

  function mergeHighlyOverlappingRoutes(routes, threshold = 0.3) {
    const workingRoutes = routes.slice();
    let mergedAny = true;

    while (mergedAny) {
      mergedAny = false;
      outer: for (let index = 0; index < workingRoutes.length; index += 1) {
        for (let otherIndex = index + 1; otherIndex < workingRoutes.length; otherIndex += 1) {
          const current = workingRoutes[index];
          const other = workingRoutes[otherIndex];
          if (current.serviceSide !== other.serviceSide) {
            continue;
          }
          const overlapRatio = routeOverlapRatio(current, other);
          if (overlapRatio < threshold) {
            continue;
          }

          const merged = finalizeRouteMetrics(mergeRoutePair(current, other));
          workingRoutes.splice(otherIndex, 1);
          workingRoutes.splice(index, 1, merged);
          mergedAny = true;
          break outer;
        }
      }
    }

    return workingRoutes;
  }

  function violatesFinalConstraints(route) {
    const distanceMeters = Number(route.totalDistanceMeters || route.estimatedDistanceMeters || 0);
    const durationSeconds = Number(route.totalDurationSeconds || route.estimatedDurationSeconds || 0);
    const uniqueStopCount = getRouteUniqueStops(route).length;
    return (
      uniqueStopCount < 3 ||
      distanceMeters > 12000 ||
      durationSeconds > 3600 ||
      !hasValidStopSpacing(route.stops) ||
      !(route.transferStopIds || []).length ||
      route.stops.length < 4 ||
      route.stops[0]?.id !== route.stops[route.stops.length - 1]?.id
    );
  }

  function evaluateRouteIssues(route, routes = []) {
    const distanceMeters = Number(route.totalDistanceMeters || route.estimatedDistanceMeters || 0);
    const durationSeconds = Number(route.totalDurationSeconds || route.estimatedDurationSeconds || 0);
    const uniqueStopCount = getRouteUniqueStops(route).length;
    const issues = [];

    if (uniqueStopCount < 3) {
      issues.push("정류장 수 부족");
    }
    if (distanceMeters > 12000) {
      issues.push("총거리 12km 초과");
    }
    if (durationSeconds > 3600) {
      issues.push("운행시간 60분 초과");
    }
    if (!hasValidStopSpacing(route.stops)) {
      issues.push("정류장 간격 100~300m 위반");
    }
    if (!(route.transferStopIds || []).length) {
      issues.push("환승 정류장 없음");
    }
    if (routes.length && !hasSharedTransferStop(route, routes)) {
      issues.push("공유 환승 정류장 없음");
    }
    if (route.stops.length < 4) {
      issues.push("순환 정류장 수 부족");
    }
    if (route.stops[0]?.id !== route.stops[route.stops.length - 1]?.id) {
      issues.push("시작/종료 정류장 불일치");
    }

    return issues;
  }

  function renameOptimizedRoutes(routes, prefix = "신규") {
    return routes.map((route, index) => ({
      ...route,
      id: `optimized-route-${index + 1}`,
      routeName: `${prefix}${index + 1}`,
    }));
  }

  async function materializeOptimizedRoutes(routes) {
    const finalized = [];

    for (const route of routes) {
      const designedRoute = await requestDesignedRouteInBatches(route.routeName, route.stops);
      let candidate = finalizeRouteMetrics({
        ...route,
        coordinates: designedRoute.coordinates,
        usedFallback: designedRoute.usedFallback,
        totalDistanceMeters: designedRoute.totalDistanceMeters,
        totalDurationSeconds: designedRoute.totalDurationSeconds,
      });

      if (violatesFinalConstraints(candidate)) {
        const splitRoutes = splitRouteIntoSimpleLoops(candidate, 2);
        if (splitRoutes.length > 1) {
          for (const splitRoute of splitRoutes) {
            const splitDesignedRoute = await requestDesignedRouteInBatches(splitRoute.routeName, splitRoute.stops);
            finalized.push(
              finalizeRouteMetrics({
                ...splitRoute,
                coordinates: splitDesignedRoute.coordinates,
                usedFallback: splitDesignedRoute.usedFallback,
                totalDistanceMeters: splitDesignedRoute.totalDistanceMeters,
                totalDurationSeconds: splitDesignedRoute.totalDurationSeconds,
              })
            );
          }
          continue;
        }
      }

      finalized.push(candidate);
    }

    const finalizedRoutes = mergeHighlyOverlappingRoutes(finalized.map((route) => finalizeRouteMetrics(route)), 0.3);
    const strictRoutes = ensureSharedTransferStops(
      renameOptimizedRoutes(finalizedRoutes.filter((route) => !violatesFinalConstraints(route)))
    ).filter((route, _index, allRoutes) => hasSharedTransferStop(route, allRoutes));

    if (strictRoutes.length) {
      return strictRoutes;
    }

    return ensureSharedTransferStops(
      renameOptimizedRoutes(
        finalizedRoutes
          .map((route) => ({
            ...route,
            optimizationIssues: evaluateRouteIssues(route),
          }))
          .sort((a, b) => a.optimizationIssues.length - b.optimizationIssues.length)
      )
    );
  }

  function buildOptimizationPreviewHtml(plan, appKey) {
    const payload = JSON.stringify({
      sourceRoutes: plan.sourceRoutes,
      originalPointCount: plan.originalPointCount,
      optimizedStopCount: plan.optimizedStopCount,
      removedStopCount: plan.removedStopCount,
      maxTransfers: plan.maxTransfers,
      transferHubs: plan.transferHubs,
      routes: plan.routes.map((route) => ({
        id: route.id,
        routeName: route.routeName,
        hubStopName: route.hubStopName,
        estimatedDistanceMeters: route.estimatedDistanceMeters,
        estimatedDurationSeconds: route.estimatedDurationSeconds,
        totalDistanceMeters: route.totalDistanceMeters,
        totalDurationSeconds: route.totalDurationSeconds,
        usedFallback: route.usedFallback,
        serviceSide: route.serviceSide || "right",
        circulationDirection: route.circulationDirection || "clockwise",
        stops: route.stops,
        uniqueStops: route.uniqueStops,
        optimizationIssues: route.optimizationIssues || [],
        coordinates: route.coordinates || [],
      })),
    }).replace(/</g, "\\u003c");

    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>최적화 노선 결과</title>
  <style>
    :root {
      --bg: #f6f1e8;
      --card: rgba(255,255,255,0.94);
      --line: #d8d1c5;
      --text: #1f1a14;
      --muted: #6f675d;
      --accent: #bf5b2c;
      --shadow: 0 18px 44px rgba(58, 42, 20, 0.12);
    }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: "Segoe UI", "Noto Sans KR", sans-serif; color: var(--text); background: radial-gradient(circle at top left, #fdf7eb, var(--bg) 58%); }
    .layout { display: grid; grid-template-columns: 420px 1fr; min-height: 100vh; }
    .sidebar { padding: 20px; border-right: 1px solid var(--line); background: var(--card); overflow: auto; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    .muted { color: var(--muted); font-size: 13px; line-height: 1.5; }
    .stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 16px; }
    .stat, .card { padding: 14px; border: 1px solid var(--line); border-radius: 14px; background: #fff; box-shadow: var(--shadow); }
    .stat strong { display: block; margin-top: 4px; font-size: 22px; }
    .card { margin-top: 14px; }
    .card h2 { margin: 0 0 10px; font-size: 15px; }
    .card ul { margin: 0; padding-left: 18px; }
    .card li + li { margin-top: 6px; }
    .toolbar { display: flex; gap: 10px; margin-top: 14px; }
    .button { appearance: none; border: 0; border-radius: 12px; padding: 11px 14px; cursor: pointer; font: inherit; font-weight: 700; }
    .button.primary { background: var(--accent); color: #fff; }
    .button.secondary { background: #efe2cf; color: #4d3722; }
    .tag { display: inline-flex; margin: 4px 6px 0 0; padding: 5px 8px; border-radius: 999px; background: #fff1dc; color: #c2410c; font-size: 12px; font-weight: 700; }
    .route-panel { border: 1px solid var(--line); border-radius: 14px; background: #fffcf7; padding: 12px; }
    .route-panel + .route-panel { margin-top: 12px; }
    .route-head { display: flex; gap: 10px; align-items: flex-start; }
    .route-head input { margin-top: 3px; }
    .route-title { flex: 1; min-width: 0; }
    .route-title strong { display: block; font-size: 16px; }
    .route-meta { color: var(--muted); font-size: 12px; margin-top: 3px; }
    .stop-list { margin: 10px 0 0; padding-left: 22px; }
    .stop-list li + li { margin-top: 4px; }
    .map-wrap { position: relative; min-height: 100vh; }
    #map { height: 100vh; width: 100%; }
    .legend { position: absolute; top: 18px; right: 18px; z-index: 3; width: min(320px, calc(100% - 36px)); padding: 14px; border-radius: 14px; border: 1px solid var(--line); background: rgba(255,255,255,0.94); box-shadow: var(--shadow); }
    .legend h2 { margin: 0 0 8px; font-size: 14px; }
    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); }
    .legend-item + .legend-item { margin-top: 6px; }
    .swatch { width: 12px; height: 12px; border-radius: 999px; display: inline-block; flex: none; }
    @media (max-width: 900px) { .layout { grid-template-columns: 1fr; } #map { height: 60vh; } }
  </style>
</head>
<body>
  <div class="layout">
    <aside class="sidebar">
      <h1>최적화 결과</h1>
      <p class="muted">지하철역 환승 허브를 중심으로 순환형 노선을 재구성한 결과입니다.</p>
      <div class="stats">
        <div class="stat"><span>원본 정류장</span><strong id="original-count"></strong></div>
        <div class="stat"><span>최적화 정류장</span><strong id="optimized-count"></strong></div>
        <div class="stat"><span>통합된 정류장</span><strong id="removed-count"></strong></div>
        <div class="stat"><span>최대 환승</span><strong id="transfer-count"></strong></div>
      </div>
      <div class="card">
        <h2>대상 노선</h2>
        <div id="route-tags"></div>
      </div>
      <div class="card">
        <h2>환승 허브</h2>
        <ul id="hub-list"></ul>
      </div>
      <div class="card">
        <h2>생성된 노선</h2>
        <div id="route-list"></div>
      </div>
      <div class="toolbar">
        <button id="toggle-all-routes" class="button secondary" type="button">전체 해제</button>
        <button id="save-optimized-kml" class="button primary" type="button">KML 저장</button>
      </div>
    </aside>
    <main class="map-wrap">
      <div id="map"></div>
      <div class="legend">
        <h2>지도 사용법</h2>
        <div class="legend-item"><span class="swatch" style="background:#bf5b2c;"></span><span>노선 체크박스를 끄면 지도에서 숨겨집니다.</span></div>
        <div class="legend-item"><span class="swatch" style="background:#1d4ed8;"></span><span>노선을 클릭하면 거리와 운행시간을 확인할 수 있습니다.</span></div>
        <div class="legend-item"><span class="swatch" style="background:#0f766e;"></span><span>정류장을 클릭하면 순번과 원본 노선을 확인할 수 있습니다.</span></div>
      </div>
    </main>
  </div>
  <script>
    const APP_KEY = ${JSON.stringify(String(appKey || ""))};
    const DATA = ${payload};
    const ROUTE_COLORS = ["#bf5b2c", "#0f766e", "#2563eb", "#9333ea", "#dc2626", "#d97706", "#0f6cbd", "#15803d"];
    const byId = (id) => document.getElementById(id);
    byId("original-count").textContent = String(DATA.originalPointCount);
    byId("optimized-count").textContent = String(DATA.optimizedStopCount);
    byId("removed-count").textContent = String(DATA.removedStopCount);
    byId("transfer-count").textContent = String(DATA.maxTransfers);
    byId("route-tags").innerHTML = DATA.sourceRoutes.map((route) => '<span class="tag">' + route + '</span>').join("");
    byId("hub-list").innerHTML = DATA.transferHubs.map((hub) => '<li><strong>' + hub.name + '</strong><br>' + hub.sourceRoutes.join(', ') + '</li>').join("");

    function escapeHtml(value) {
      return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
    }

    function escapeXml(value) {
      return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&apos;");
    }

    function formatDistance(meters) {
      return ((Number(meters || 0) / 1000).toFixed(1)) + "km";
    }

    function formatDuration(seconds) {
      return Math.max(1, Math.round(Number(seconds || 0) / 60)) + "분";
    }

    function toKmlColor(hexColor, alpha) {
      const normalized = String(hexColor || "").replace("#", "").toLowerCase();
      if (!/^[0-9a-f]{6}$/.test(normalized)) {
        return (alpha || "ff") + "bd6c0f";
      }
      return (alpha || "ff") + normalized.slice(4, 6) + normalized.slice(2, 4) + normalized.slice(0, 2);
    }

    DATA.routes = DATA.routes.map((route, index) => ({
      ...route,
      color: ROUTE_COLORS[index % ROUTE_COLORS.length],
      visible: true,
    }));

    function buildPreviewKml() {
      const styles = DATA.routes.map((route) => {
        const styleId = "route-" + route.id;
        return [
          '<Style id="' + escapeXml(styleId) + '">',
          '<IconStyle><color>' + toKmlColor(route.color, "ff") + '</color><scale>1.1</scale><Icon><href>http://maps.google.com/mapfiles/kml/paddle/wht-circle.png</href></Icon></IconStyle>',
          '<LineStyle><color>' + toKmlColor(route.color, "ff") + '</color><width>4</width></LineStyle>',
          '</Style>'
        ].join("");
      }).join("");

      const folders = DATA.routes.map((route) => {
        const styleId = "route-" + route.id;
        const stops = route.stops.map((stop, index) => {
          return [
            '<Placemark>',
            '<name>' + escapeXml((index + 1) + '. ' + stop.name) + '</name>',
            '<styleUrl>#' + escapeXml(styleId) + '</styleUrl>',
            '<description>' + escapeXml(route.routeName + ' / ' + stop.sourceRoutes.join(", ")) + '</description>',
            '<Point><coordinates>' + stop.lng + ',' + stop.lat + '</coordinates></Point>',
            '</Placemark>'
          ].join("");
        }).join("");

        const coordinates = (route.coordinates || [])
          .map((coordinate) => coordinate.lng + ',' + coordinate.lat)
          .join(' ');
        const path = coordinates ? [
          '<Placemark>',
          '<name>' + escapeXml(route.routeName + ' 경로') + '</name>',
          '<styleUrl>#' + escapeXml(styleId) + '</styleUrl>',
          '<description>' + escapeXml(formatDistance(route.totalDistanceMeters || route.estimatedDistanceMeters) + ' / ' + formatDuration(route.totalDurationSeconds || route.estimatedDurationSeconds)) + '</description>',
          '<LineString><tessellate>1</tessellate><coordinates>' + coordinates + '</coordinates></LineString>',
          '</Placemark>'
        ].join("") : "";

        return '<Folder><name>' + escapeXml(route.routeName) + '</name>' + stops + path + '</Folder>';
      }).join("");

      return '<?xml version="1.0" encoding="UTF-8"?>' +
        '<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>optimized-routes.kml</name>' +
        styles + folders + '</Document></kml>';
    }

    async function saveOptimizedKml() {
      const kmlContent = buildPreviewKml();
      const fileName = 'optimized-routes.kml';
      if (window.showSaveFilePicker) {
        const handle = await window.showSaveFilePicker({
          suggestedName: fileName,
          types: [{ description: 'KML file', accept: { 'application/vnd.google-earth.kml+xml': ['.kml'] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(kmlContent);
        await writable.close();
        return;
      }
      const blob = new Blob([kmlContent], { type: 'application/vnd.google-earth.kml+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }

    function renderRoutePanels() {
      byId("route-list").innerHTML = DATA.routes.map((route, index) => {
        return [
          '<section class="route-panel">',
          '<label class="route-head">',
          '<input type="checkbox" data-route-toggle="' + escapeHtml(route.id) + '" checked>',
          '<div class="route-title">',
          '<strong style="color:' + route.color + ';">' + escapeHtml(route.routeName) + '</strong>',
          '<div class="route-meta">거리 ' + formatDistance(route.totalDistanceMeters || route.estimatedDistanceMeters) + ' / 시간 ' + formatDuration(route.totalDurationSeconds || route.estimatedDurationSeconds) + '</div>',
          '<div class="route-meta">환승 허브: ' + escapeHtml(route.hubStopName) + '</div>',
          '<div class="route-meta">정류장 방향: ' + escapeHtml(route.serviceSide === "left" ? "좌측 정류장군 역순환" : "우측 정류장군 순환") + '</div>',
          (route.optimizationIssues || []).length ? '<div class="route-meta" style="color:#b45309;">제약 미충족: ' + escapeHtml(route.optimizationIssues.join(', ')) + '</div>' : '',
          '</div>',
          '</label>',
          '<ol class="stop-list">' +
            route.stops.map((stop, stopIndex) => '<li>' + escapeHtml((stopIndex + 1) + '. ' + stop.name) + '</li>').join("") +
          '</ol>',
          '</section>'
        ].join("");
      }).join("");
    }

    function loadSdk() {
      return new Promise((resolve, reject) => {
        if (!APP_KEY) {
          reject(new Error("config.js의 카카오 JavaScript 키가 필요합니다."));
          return;
        }
        const script = document.createElement("script");
        script.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + encodeURIComponent(APP_KEY) + "&autoload=false";
        script.onload = () => window.kakao.maps.load(resolve);
        script.onerror = () => reject(new Error("카카오맵 SDK를 불러오지 못했습니다."));
        document.head.appendChild(script);
      });
    }

    function renderMap() {
      const firstRoute = DATA.routes[0] || { stops: [] };
      const center = firstRoute.stops[0] || DATA.transferHubs[0] || { lat: 37.5665, lng: 126.9780 };
      const map = new window.kakao.maps.Map(document.getElementById("map"), {
        center: new window.kakao.maps.LatLng(center.lat, center.lng),
        level: 7,
      });
      const bounds = new window.kakao.maps.LatLngBounds();
      const infoWindow = new window.kakao.maps.InfoWindow();
      const layers = new Map();

      DATA.routes.forEach((route) => {
        const color = route.color;
        const path = (route.coordinates || []).map((coordinate) => {
          const latLng = new window.kakao.maps.LatLng(coordinate.lat, coordinate.lng);
          bounds.extend(latLng);
          return latLng;
        });
        const markers = [];
        let polyline = null;
        if (path.length) {
          polyline = new window.kakao.maps.Polyline({
            map,
            path,
            strokeWeight: 6,
            strokeColor: color,
            strokeOpacity: 0.9,
            strokeStyle: "solid",
          });
          window.kakao.maps.event.addListener(polyline, "click", (mouseEvent) => {
            const distanceText = formatDistance(route.totalDistanceMeters || route.estimatedDistanceMeters);
            const durationText = formatDuration(route.totalDurationSeconds || route.estimatedDurationSeconds);
            infoWindow.setContent('<div style="padding:8px 10px;font-size:12px;line-height:1.55;white-space:nowrap;"><strong>' + escapeHtml(route.routeName) + '</strong><br>거리 ' + distanceText + '<br>운행시간 ' + durationText + '</div>');
            infoWindow.setPosition(mouseEvent.latLng);
            infoWindow.open(map);
          });
        }
        (route.uniqueStops || route.stops).forEach((stop, stopIndex) => {
          const markerPosition = new window.kakao.maps.LatLng(stop.lat, stop.lng);
          bounds.extend(markerPosition);
          const marker = new window.kakao.maps.Marker({
            map,
            position: markerPosition,
            title: stop.name,
          });
          window.kakao.maps.event.addListener(marker, "click", () => {
            infoWindow.setContent('<div style="padding:8px 10px;font-size:12px;line-height:1.5;"><strong>' + escapeHtml(route.routeName) + '</strong><br>' + (stopIndex + 1) + '. ' + escapeHtml(stop.name) + '<br>' + escapeHtml(stop.sourceRoutes.join(', ')) + '</div>');
            infoWindow.open(map, marker);
          });
          markers.push(marker);
        });
        layers.set(route.id, { route, polyline, markers });
      });
      if (!bounds.isEmpty()) {
        map.setBounds(bounds);
      }

      function setRouteVisible(routeId, visible) {
        const layer = layers.get(routeId);
        if (!layer) {
          return;
        }
        layer.route.visible = visible;
        if (layer.polyline) {
          layer.polyline.setMap(visible ? map : null);
        }
        layer.markers.forEach((marker) => marker.setMap(visible ? map : null));
      }

      renderRoutePanels();
      document.querySelectorAll("[data-route-toggle]").forEach((input) => {
        input.addEventListener("change", (event) => {
          setRouteVisible(event.target.getAttribute("data-route-toggle"), event.target.checked);
        });
      });

      const toggleAllButton = byId("toggle-all-routes");
      let allVisible = true;
      toggleAllButton.addEventListener("click", () => {
        allVisible = !allVisible;
        DATA.routes.forEach((route) => setRouteVisible(route.id, allVisible));
        document.querySelectorAll("[data-route-toggle]").forEach((input) => {
          input.checked = allVisible;
        });
        toggleAllButton.textContent = allVisible ? "전체 해제" : "전체 선택";
      });

      byId("save-optimized-kml").addEventListener("click", async () => {
        try {
          await saveOptimizedKml();
        } catch (error) {
          window.alert(error && error.name === "AbortError" ? "KML 저장을 취소했습니다." : (error.message || "KML 저장 중 오류가 발생했습니다."));
        }
      });
    }

    loadSdk().then(renderMap).catch((error) => {
      document.body.innerHTML = '<div style="padding:24px;font-family:Segoe UI,Noto Sans KR,sans-serif;">' + error.message + '</div>';
    });
  </script>
</body>
</html>`;
  }

  function renderOptimizationPreviewWindow(previewWindow, plan) {
    if (!previewWindow || previewWindow.closed) {
      return;
    }

    previewWindow.document.open();
    previewWindow.document.write(buildOptimizationPreviewHtml(plan, config.appKey));
    previewWindow.document.close();
  }

  function renderOptimizationModal(plan) {
    const duplicateItems = plan.duplicateGroups
      .slice(0, 12)
      .map((group) => `<li>${escapeHtml(group.points.map((point) => `${point.routeName} / ${point.name}`).join(", "))} (${escapeHtml(String(group.distanceMeters))}m)</li>`)
      .join("");
    const routeItems = plan.routes
      .slice(0, 20)
      .map((route) => `<li><strong>${escapeHtml(route.routeName)}</strong> <span class="analysis-inline-meta">${escapeHtml(`${formatDistanceKm(route.estimatedDistanceMeters)}km / ${formatDurationMinutes(route.estimatedDurationSeconds)}분`)}</span>${route.optimizationIssues?.length ? ` <span class="analysis-inline-meta">${escapeHtml(`제약 미충족: ${route.optimizationIssues.join(", ")}`)}</span>` : ""}<br>${escapeHtml(route.stops.map((stop) => stop.name).join(" -> "))}</li>`)
      .join("");
    const hubItems = plan.transferHubs
      .map((hub) => `<li>${escapeHtml(hub.name)} <span class="analysis-inline-meta">${escapeHtml(hub.sourceRoutes.join(", "))}</span></li>`)
      .join("");

    analysisModalBodyEl.innerHTML = `
      <div class="analysis-grid">
        <div class="analysis-stat">
          <span>원본 정류장</span>
          <strong>${escapeHtml(String(plan.originalPointCount))}</strong>
        </div>
        <div class="analysis-stat">
          <span>최적화 정류장</span>
          <strong>${escapeHtml(String(plan.optimizedStopCount))}</strong>
        </div>
        <div class="analysis-stat">
          <span>통합된 정류장</span>
          <strong>${escapeHtml(String(plan.removedStopCount))}</strong>
        </div>
        <div class="analysis-stat">
          <span>최대 환승</span>
          <strong>${escapeHtml(String(plan.maxTransfers))}</strong>
        </div>
      </div>
      <div class="analysis-list-card">
        <h3>최적화 결과</h3>
        <p>${escapeHtml(`${plan.sourceRouteCount}개 기존 노선을 기반으로 ${plan.routes.length}개 순환 노선을 다시 구성했습니다. 각 노선은 12km/60분 제한 안에서 시작과 끝이 같은 구조를 유지합니다.`)}</p>
        <div class="modal-actions">
          <button id="open-optimization-preview-button" class="primary-button" type="button">새 창에서 보기</button>
        </div>
      </div>
      <div class="analysis-list-card">
        <h3>환승 허브</h3>
        <ul>${hubItems || "<li>환승 허브가 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 정류장 그룹</h3>
        <ul>${duplicateItems || "<li>중복 그룹이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>최적화 노선</h3>
        <ul>${routeItems || "<li>노선이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>설계 원칙</h3>
        <ul>
          <li>기존 정류장을 최대한 커버</li>
          <li>중복 정류장은 대표 정류장으로 통합</li>
          <li>지하철역을 환승 허브로 우선 사용</li>
          <li>공공시설, 복지시설, 주민센터, 구청, 시청 같은 중요 목적지 우선 포함</li>
          <li>각 노선은 순환형이며 12km/60분 제한 적용</li>
          <li>모든 노선은 최대 2회 환승 이내 연결을 목표로 설계</li>
        </ul>
      </div>
    `;

    const previewButton = document.getElementById("open-optimization-preview-button");
    if (previewButton) {
      previewButton.addEventListener("click", () => {
        const previewWindow = window.open("", "_blank", "width=1400,height=900");
        if (!previewWindow) {
          setStatus("새 창이 차단되었습니다. 팝업 차단을 해제하고 다시 시도하세요.", true);
          return;
        }
        renderOptimizationPreviewWindow(previewWindow, latestOptimizationPlan);
      });
    }

    analysisModalEl.classList.remove("is-hidden");
    analysisModalEl.setAttribute("aria-hidden", "false");
  }

  async function handleOptimizeRoutes() {
    if (!OPTIMIZATION_FEATURE_ENABLED) {
      setStatus("최적화 기능은 현재 보류 상태입니다.", true);
      return;
    }

    const pointCount = getAllPoints().length;
    if (pointCount < 2) {
      setStatus("최적화를 하려면 정류장이 2개 이상 필요합니다.", true);
      return;
    }

    const previewWindow = window.open("", "_blank", "width=1400,height=900");
    if (previewWindow) {
      previewWindow.document.write("<!DOCTYPE html><html lang='ko'><body style='font-family:Segoe UI,Noto Sans KR,sans-serif;padding:24px;'>최적화 경로를 계산하는 중입니다...</body></html>");
      previewWindow.document.close();
    }

    optimizeRoutesButtonEl.disabled = true;
    setStatus("중복 정류장을 통합하고 다중 순환 노선을 계산하는 중입니다.", false);

    try {
      const plan = buildOptimizationPlan();
      plan.routes = await materializeOptimizedRoutes(plan.routes);
      if (!plan.routes.length) {
        throw new Error("조건을 만족하는 최적화 노선을 생성하지 못했습니다. 정류장 분포를 다시 확인하세요.");
      }
      plan.maxTransfers = calculateMaxTransfers(plan.routes);
      latestOptimizationPlan = plan;

      renderOptimizationModal(plan);
      renderOptimizationPreviewWindow(previewWindow, plan);
      const issueRoutes = plan.routes.filter((route) => (route.optimizationIssues || []).length);
      if (issueRoutes.length) {
        setStatus(`최적화 결과를 생성했습니다. 다만 ${issueRoutes.length}개 노선은 일부 제약을 완전히 만족하지 못했습니다. 상세 내용은 결과 화면에서 확인하세요.`, true);
      } else if (plan.routes.length < 5 || plan.routes.length > 15) {
        setStatus(`최적화 결과 노선 수가 조건 범위(5~15개)를 만족하지 못했습니다. 현재 ${plan.routes.length}개입니다. 결과 화면은 표시했습니다.`, true);
      } else if (plan.routes.some((route) => !hasSharedTransferStop(route, plan.routes))) {
        setStatus("일부 노선이 공유 환승 정류장 조건을 완전히 만족하지 못했습니다. 결과 화면은 표시했습니다.", true);
      } else {
        setStatus(`${plan.routes.length}개 최적화 노선을 생성했습니다.`, false);
      }
    } catch (error) {
      if (previewWindow && !previewWindow.closed) {
        previewWindow.document.body.innerHTML = `<div style="font-family:Segoe UI,Noto Sans KR,sans-serif;padding:24px;">${escapeHtml(error.message || "최적화 중 오류가 발생했습니다.")}</div>`;
      }
      setStatus(error.message || "노선 최적화 중 오류가 발생했습니다.", true);
    } finally {
      optimizeRoutesButtonEl.disabled = false;
    }
  }

  function directChildrenByTag(parent, tagName) {
    return Array.from(parent.children).filter((child) => child.localName === tagName);
  }

  function directChildText(parent, tagName) {
    const node = directChildrenByTag(parent, tagName)[0];
    return node ? node.textContent.trim() : "";
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function escapeXml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");
  }

  function toKmlColor(hexColor, alpha = "ff") {
    const normalized = String(hexColor || "")
      .trim()
      .replace(/^#/, "")
      .toLowerCase();

    if (!/^[0-9a-f]{6}$/.test(normalized)) {
      return `${alpha}bd6c0f`;
    }

    const rr = normalized.slice(0, 2);
    const gg = normalized.slice(2, 4);
    const bb = normalized.slice(4, 6);
    return `${alpha}${bb}${gg}${rr}`;
  }

  function routeStyleId(routeName) {
    const normalized = normalizeRouteName(routeName)
      .replace(/[^\w.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase();
    return `route-${normalized || "default"}`;
  }

  function buildRouteMetadataEntries(routeName) {
    const setting = getRouteSetting(routeName);
    const entries = [];
    entries.push(`<Data name="routeGroup"><value>${escapeXml(setting.routeGroup)}</value></Data>`);
    if (Number.isFinite(Number(setting.routeOrder))) {
      entries.push(`<Data name="routeOrder"><value>${escapeXml(String(setting.routeOrder))}</value></Data>`);
    }
    entries.push(`<Data name="guidanceVisible"><value>${setting.guidanceVisible ? "true" : "false"}</value></Data>`);
    if (hasSimulationCorrections(setting.simulationCorrections)) {
      const serializedCorrections = JSON.stringify({
        ...setting.simulationCorrections,
        routeName: normalizeRouteName(routeName),
      });
      entries.push(`<Data name="simulationCorrections"><value>${escapeXml(serializedCorrections)}</value></Data>`);
    }
    return entries;
  }

  function buildRouteStyle(routeName) {
    const setting = getRouteSetting(routeName);
    const styleId = routeStyleId(routeName);
    const lineColor = toKmlColor(setting.color, "ff");
    const iconColor = toKmlColor(setting.color, "ff");

    return `
      <Style id="${escapeXml(styleId)}">
        <IconStyle>
          <color>${iconColor}</color>
          <scale>1.1</scale>
          <Icon>
            <href>http://maps.google.com/mapfiles/kml/paddle/wht-circle.png</href>
          </Icon>
        </IconStyle>
        <LabelStyle>
          <scale>0.9</scale>
        </LabelStyle>
        <LineStyle>
          <color>${lineColor}</color>
          <width>4</width>
        </LineStyle>
      </Style>
    `.trim();
  }

  function pointToKml(point, styleId) {
    const dataEntries = buildRouteMetadataEntries(point.routeName).concat([
      point.fileName ? `<Data name="fileName"><value>${escapeXml(point.fileName)}</value></Data>` : "",
      point.description ? `<Data name="description"><value>${escapeXml(point.description)}</value></Data>` : "",
      normalizeRidershipValue(point.ridership) != null
        ? `<Data name="ridership"><value>${escapeXml(String(normalizeRidershipValue(point.ridership)))}</value></Data>`
        : "",
      Number.isFinite(Number(point.createdOrder))
        ? `<Data name="createdOrder"><value>${escapeXml(String(point.createdOrder))}</value></Data>`
        : "",
    ])
      .concat(
        withRidershipExtendedData(point.extendedData, null)
          .filter((item) => item.name !== "createdOrder" && item.name !== "routeGroup")
          .map((item) => `<Data name="${escapeXml(item.name)}"><value>${escapeXml(item.value)}</value></Data>`)
      )
      .filter(Boolean)
      .join("");

    const altitudePart = point.altitude == null ? "" : `,${point.altitude}`;
    return `
      <Placemark>
        <name>${escapeXml(point.name)}</name>
        ${styleId ? `<styleUrl>#${escapeXml(styleId)}</styleUrl>` : ""}
        ${point.description ? `<description>${escapeXml(point.description)}</description>` : ""}
        ${dataEntries ? `<ExtendedData>${dataEntries}</ExtendedData>` : ""}
        <Point>
          <coordinates>${point.lng},${point.lat}${altitudePart}</coordinates>
        </Point>
      </Placemark>
    `.trim();
  }

  function pathToKml(pathItem, styleId) {
    const coordinates = pathItem.coordinates
      .map((coordinate) =>
        coordinate.altitude == null
          ? `${coordinate.lng},${coordinate.lat}`
          : `${coordinate.lng},${coordinate.lat},${coordinate.altitude}`
      )
      .join(" ");
    const dataEntries = buildRouteMetadataEntries(pathItem.routeName).join("");

    return `
      <Placemark>
        <name>${escapeXml(pathItem.name)}</name>
        ${styleId ? `<styleUrl>#${escapeXml(styleId)}</styleUrl>` : ""}
        ${pathItem.description ? `<description>${escapeXml(pathItem.description)}</description>` : ""}
        ${dataEntries ? `<ExtendedData>${dataEntries}</ExtendedData>` : ""}
        <LineString>
          <tessellate>1</tessellate>
          <coordinates>${coordinates}</coordinates>
        </LineString>
      </Placemark>
    `.trim();
  }

  function observationAreaToKml(area) {
    if (!Array.isArray(area?.points) || area.points.length < 3) {
      return "";
    }

    const coordinates = area.points
      .map((point) => `${point.lng},${point.lat},0`)
      .concat([`${area.points[0].lng},${area.points[0].lat},0`])
      .join(" ");
    const dataEntries = [
      '<Data name="observationArea"><value>true</value></Data>',
      `<Data name="color"><value>${escapeXml(normalizeHexColor(area.color, "#2f8cff"))}</value></Data>`,
      `<Data name="hidden"><value>${area.hidden === true ? "true" : "false"}</value></Data>`,
    ].join("");

    return `
      <Placemark>
        <name>${escapeXml(area.name || "관찰 구역")}</name>
        <ExtendedData>${dataEntries}</ExtendedData>
        <Polygon>
          <outerBoundaryIs>
            <LinearRing>
              <coordinates>${coordinates}</coordinates>
            </LinearRing>
          </outerBoundaryIs>
        </Polygon>
      </Placemark>
    `.trim();
  }

  function getExportObservationAreas() {
    const merged = new Map();
    const currentAreas = Array.isArray(observationAreas) ? observationAreas : [];
    const persistedAreas = loadJsonArray(OBSERVATION_AREAS_KEY).map(normalizeObservationArea);

    currentAreas
      .concat(persistedAreas)
      .map(normalizeObservationArea)
      .filter((area) => Array.isArray(area.points) && area.points.length >= 3)
      .forEach((area) => {
        merged.set(area.id, area);
      });

    return Array.from(merged.values());
  }

  function buildCurrentKml() {
    const routes = getRoutes();
    const points = getAllPoints();
    const paths = getAllPaths();
    const exportObservationAreas = getExportObservationAreas();
    const styles = routes.map(buildRouteStyle).filter(Boolean).join("\n");

    const folders = routes
      .map((routeName) => {
        const routePoints = points.filter((point) => point.routeName === routeName).sort(comparePointsByOrder);
        const routePaths = paths.filter((pathItem) => pathItem.routeName === routeName);
        const styleId = routeStyleId(routeName);
        const placemarks = routePoints
          .map((point) => pointToKml(point, styleId))
          .concat(routePaths.map((pathItem) => pathToKml(pathItem, styleId)))
          .join("\n");

        if (!placemarks) {
          return "";
        }

        return `
          <Folder>
            <name>${escapeXml(routeName)}</name>
            ${placemarks}
          </Folder>
        `.trim();
      })
      .filter(Boolean)
      .join("\n");
    const observationAreaPlacemarks = exportObservationAreas
      .map((area) => observationAreaToKml(area))
      .filter(Boolean)
      .join("\n");
    const observationAreaFolder = observationAreaPlacemarks
      ? `
          <Folder>
            <name>${escapeXml("관찰 구역")}</name>
            ${observationAreaPlacemarks}
          </Folder>
        `.trim()
      : "";

    return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${escapeXml(AUTO_SAVE_FILENAME)}</name>
    ${styles}
    <ExtendedData>
      <Data name="routeGroups"><value>${escapeXml(JSON.stringify(routeGroups))}</value></Data>
    </ExtendedData>
    ${folders}
    ${observationAreaFolder}
  </Document>
</kml>`;
  }

  async function saveKmlToServer() {
    return saveNamedKmlToServer(AUTO_SAVE_FILENAME, "default");
  }

  function formatAutoSaveTimestamp(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${year}${month}${day}-${hours}${minutes}${seconds}`;
  }

  function buildTimedAutoSaveFileName() {
    return `${formatAutoSaveTimestamp()}.kml`;
  }

  async function saveNamedKmlToServer(fileName, storage = "default") {
    const response = await window.fetch("/api/save-kml", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fileName,
        storage,
        content: buildCurrentKml(),
      }),
    });

    if (!response.ok) {
      throw new Error("자동 KML 저장에 실패했습니다.");
    }

    return response.json();
  }

  async function saveKmlWithPicker() {
    const kmlContent = buildCurrentKml();

    if (window.showSaveFilePicker) {
      const handle = await window.showSaveFilePicker({
        suggestedName: AUTO_SAVE_FILENAME,
        types: [
          {
            description: "KML file",
            accept: {
              "application/vnd.google-earth.kml+xml": [".kml"],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(kmlContent);
      await writable.close();
      return handle.name || AUTO_SAVE_FILENAME;
    }

    const blob = new Blob([kmlContent], {
      type: "application/vnd.google-earth.kml+xml;charset=utf-8",
    });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = AUTO_SAVE_FILENAME;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
    return AUTO_SAVE_FILENAME;
  }

  async function handleSaveKml() {
    try {
      const savedFileName = await saveKmlWithPicker();
      setStatus(`현재 내용을 ${savedFileName} 파일로 저장했습니다.`, false);
    } catch (error) {
      if (error?.name === "AbortError") {
        setStatus("KML 저장을 취소했습니다.", false);
        return;
      }
      setStatus(error.message, true);
    }
  }

  function clearPersistedWorkspace() {
    window.localStorage.removeItem(CUSTOM_POINTS_KEY);
    window.localStorage.removeItem(CUSTOM_PATHS_KEY);
    window.localStorage.removeItem(OVERRIDES_KEY);
    window.localStorage.removeItem(PATH_OVERRIDES_KEY);
    window.localStorage.removeItem(ROUTE_SETTINGS_KEY);
    window.localStorage.removeItem(ROUTE_LIST_TITLES_KEY);
    window.localStorage.removeItem(ROUTE_GROUPS_KEY);
    window.localStorage.removeItem(UPLOADED_POINTS_KEY);
    window.localStorage.removeItem(UPLOADED_PATHS_KEY);
    window.localStorage.removeItem(UPLOADED_FILE_SUMMARIES_KEY);
    window.localStorage.removeItem(OBSERVATION_AREAS_KEY);
    window.localStorage.removeItem(UI_STATE_KEY);
  }

  function resetWorkspaceState() {
    if (autoSaveTimer) {
      window.clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }

    stopPathModes();
    stopRelocateMode();
    setAddPointMode(false);
    stopObservationAreaDrawMode();
    clearDraftMarker();

    uploadedPoints = [];
    uploadedPaths = [];
    uploadedFileSummaries = [];
    customPoints = [];
    customPaths = [];
    pointOverrides = {};
    pathOverrides = {};
    routeSettings = {};
    routeGroups = defaultRouteGroups();
    observationAreas = [];
    workingPathCoordinates = [];
    workingObservationAreaPoints = [];
    selectedRouteName = null;
    selectedPointId = null;
    selectedPathId = null;
    selectedObservationAreaId = null;
    selectedPathVertexIndex = null;
    hasClearedSelection = false;
    shouldFitMapToData = true;
    latestAnalysisReport = null;
    latestOptimizationPlan = null;
    analysisActive = false;

    fileInput.value = "";
    fileCountEl.textContent = "0";
    closeAnalysisModal();
    renderFileList([]);
    setEmptyDetails();
    setEmptyPathDetails();
    clearForm();
    fillPathForm(null);
    updateAnalyzeButtonState();
    refreshUI();
  }

  async function handleSaveAndReset() {
    try {
      const savedFileName = await saveKmlWithPicker();
      pushUndoSnapshot();
      clearPersistedWorkspace();
      resetWorkspaceState();
      setStatus(`${savedFileName} 저장 후 작업 공간을 초기화했습니다.`, false);
    } catch (error) {
      if (error?.name === "AbortError") {
        setStatus("KML 저장 후 초기화를 취소했습니다.", false);
        return;
      }

      setStatus(error.message || "KML 저장 후 초기화 중 오류가 발생했습니다.", true);
    }
  }

  function clearAnalysisOverlays() {
    analysisMarkers.forEach((item) => item.setMap(null));
    analysisPolylines.forEach((item) => item.setMap(null));
    analysisCircles.forEach((item) => item.setMap(null));
    analysisInfoWindows.forEach((item) => item.close());
    analysisMarkers = [];
    analysisPolylines = [];
    analysisCircles = [];
    analysisInfoWindows = [];
  }

  function getAnalysisOverlapItems(report) {
    if (Array.isArray(report?.local?.overlappingSegments)) {
      return report.local.overlappingSegments;
    }
    return Array.isArray(report?.overlappingSegments) ? report.overlappingSegments : [];
  }

  function updateAnalysisOverlapToggle(report = latestAnalysisReport) {
    if (!analysisOverlapToggleEl) {
      return;
    }

    const hasOverlaps = getAnalysisOverlapItems(report).length > 0;
    analysisOverlapToggleEl.disabled = !hasOverlaps;
    analysisOverlapToggleEl.textContent = hasOverlaps
      ? (analysisOverlapVisible ? "중복 경로 숨김" : "중복 경로 표시")
      : "중복 경로 없음";
    analysisOverlapToggleEl.setAttribute("aria-pressed", String(hasOverlaps && analysisOverlapVisible));
  }

  function updateAnalysisCopyButton(report = latestAnalysisReport) {
    if (!analysisCopyButtonEl) {
      return;
    }
    analysisCopyButtonEl.disabled = !report?.local;
    analysisCopyButtonEl.textContent = "분석 텍스트 복사";
  }

  function getAnalysisScopeLabel(report) {
    const routeNames = Array.isArray(report?.local?.routeNames) ? report.local.routeNames : [];
    const groupKeys = new Set(routeNames.map((routeName) => getRouteSetting(routeName).routeGroup));
    if (groupKeys.size === 1) {
      return getRouteGroupLabel(groupKeys.values().next().value);
    }
    return "선택 노선";
  }

  function buildAnalysisCopyText(report) {
    const routeNames = Array.isArray(report?.local?.routeNames) ? report.local.routeNames : [];
    const routeList = routeNames.length
      ? routeNames.map((routeName, index) => `${index + 1}. ${routeName}`).join("\n")
      : "없음";
    const bodyText = analysisModalBodyEl?.innerText?.trim() || "분석 결과가 없습니다.";
    return [
      "WONDER Linx 노선 분석 결과",
      `분석 범위: ${getAnalysisScopeLabel(report)}`,
      `분석 노선 수: ${routeNames.length}개`,
      "분석 노선:",
      routeList,
      `생성 시각: ${report.generatedAt || report.local?.analyzedAt || "미상"}`,
      "",
      bodyText,
    ].join("\n");
  }

  async function writeTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (!copied) {
      throw new Error("클립보드에 복사하지 못했습니다.");
    }
  }

  async function handleCopyAnalysisText() {
    if (!latestAnalysisReport?.local) {
      setStatus("복사할 분석 결과가 없습니다.", true);
      return;
    }

    try {
      await writeTextToClipboard(buildAnalysisCopyText(latestAnalysisReport));
      analysisCopyButtonEl.textContent = "복사 완료";
      if (analysisCopyResetTimer) {
        window.clearTimeout(analysisCopyResetTimer);
      }
      analysisCopyResetTimer = window.setTimeout(() => {
        if (analysisCopyButtonEl) {
          analysisCopyButtonEl.textContent = "분석 텍스트 복사";
        }
      }, 1800);
      setStatus("분석 결과 전체 내용을 클립보드에 복사했습니다. 기존/개선 노선 결과를 각각 복사해 AI 프롬프트에 붙여 넣을 수 있습니다.", false);
    } catch (error) {
      setStatus(error.message || "분석 결과 복사에 실패했습니다.", true);
    }
  }

  function setAnalysisOverlapVisible(visible) {
    analysisOverlapVisible = Boolean(visible);
    analysisPolylines.forEach((polyline) => {
      polyline.setMap(analysisOverlapVisible && mapReady ? map : null);
    });
    updateAnalysisOverlapToggle();
  }

  function renderAnalysisOverlapOverlays(report) {
    if (!mapReady || !report) {
      return;
    }

    getAnalysisOverlapItems(report).forEach((item) => {
      const coordinateGroups = [
        ...(Array.isArray(item.coordinateGroups) && item.coordinateGroups.length
          ? item.coordinateGroups
          : [item.coordinates]),
        ...(Array.isArray(item.rightCoordinateGroups) ? item.rightCoordinateGroups : []),
      ];

      coordinateGroups.forEach((coordinates) => {
        if (!Array.isArray(coordinates) || coordinates.length < 2) {
          return;
        }

        const path = coordinates
          .filter((point) => Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lng)))
          .map((point) => new window.kakao.maps.LatLng(Number(point.lat), Number(point.lng)));
        if (path.length < 2) {
          return;
        }

        const polyline = new window.kakao.maps.Polyline({
          map: analysisOverlapVisible ? map : null,
          path,
          strokeWeight: 8,
          strokeColor: "#d94841",
          strokeOpacity: 0.88,
          strokeStyle: "solid",
          zIndex: 7,
        });
        analysisPolylines.push(polyline);
      });
    });
  }

  function clearRidershipFocusOverlays() {
    ridershipFocusMarkers.forEach((item) => item.setMap(null));
    ridershipFocusInfoWindows.forEach((item) => item.close());
    ridershipFocusMarkers = [];
    ridershipFocusInfoWindows = [];
  }

  function stopAnalysisView() {
    latestAnalysisReport = null;
    analysisActive = false;
    activeAnalysisGroup = null;
    analysisOverlapVisible = true;
    clearAnalysisOverlays();
    clearRidershipFocusOverlays();
    closeAnalysisModal();
    updateAnalysisOverlapToggle();
    updateAnalysisCopyButton();
    updateAnalyzeButtonState();
    refreshUI();
  }

  function renderAnalysisOverlays(report) {
    clearAnalysisOverlays();
    if (!mapReady || !report) {
      return;
    }

    report.duplicatePoints.forEach((item) => {
      const visual = getDuplicateGroupVisual(item.points.length);
      const marker = new window.kakao.maps.Marker({
        map,
        position: new window.kakao.maps.LatLng(item.center.lat, item.center.lng),
        title: `중복 정류장 ${item.distanceMeters}m`,
        image: createMarkerImage(visual.stroke, true),
      });
      analysisMarkers.push(marker);
    });

    renderAnalysisOverlapOverlays(report);
    updateAnalysisOverlapToggle(report);
    updateAnalysisCopyButton();

  }

  function renderAnalysisRangeOverlays(report) {
    clearAnalysisOverlays();
    if (!mapReady || !report) {
      return;
    }

    report.duplicatePoints.forEach((item) => {
      const visual = getDuplicateGroupVisual(item.points.length);
      const center = new window.kakao.maps.LatLng(item.center.lat, item.center.lng);
      const groupLines = item.points
        .map((point) => `${escapeHtml(point.routeName)} / ${escapeHtml(point.name)}`)
        .join("<br>");
      const circle = new window.kakao.maps.Circle({
        map,
        center,
        radius: 30,
        strokeWeight: 2,
        strokeColor: visual.stroke,
        strokeOpacity: 0.9,
        strokeStyle: "solid",
        fillColor: visual.fill,
        fillOpacity: 0.28,
      });
      const marker = new window.kakao.maps.Marker({
        map,
        position: center,
        title: `중복 정류장 범위 ${item.distanceMeters}m`,
        image: createMarkerImage(visual.stroke, true),
      });
      const infoWindow = new window.kakao.maps.InfoWindow({
        content: `
          <div style="display:inline-block;padding:8px 10px;font-size:12px;line-height:1.5;white-space:nowrap;">
            <strong>중복 정류장 후보</strong><br>
            ${escapeHtml(item.points[0].routeName)} / ${escapeHtml(item.points[0].name)}<br>
            ${escapeHtml(item.points[1].routeName)} / ${escapeHtml(item.points[1].name)}<br>
            거리: ${escapeHtml(String(item.distanceMeters))}m
          </div>
        `,
      });
      infoWindow.setContent(`
        <div style="display:inline-block;padding:8px 10px;font-size:12px;line-height:1.5;white-space:nowrap;">
          <strong>중복 정류장 그룹</strong><br>
          ${groupLines}<br>
          거리: ${escapeHtml(String(item.distanceMeters))}m<br>
          정류장 수: ${escapeHtml(String(item.points.length))}개
        </div>
      `);
      const openAnalysisInfo = () => {
        analysisInfoWindows.forEach((entry) => entry.close());
        infoWindow.open(map, marker);
      };
      window.kakao.maps.event.addListener(marker, "click", openAnalysisInfo);
      window.kakao.maps.event.addListener(circle, "click", openAnalysisInfo);
      analysisCircles.push(circle);
      analysisMarkers.push(marker);
      analysisInfoWindows.push(infoWindow);
    });

    renderAnalysisOverlapOverlays(report);
    updateAnalysisOverlapToggle(report);
    updateAnalysisCopyButton();

  }

  function buildLocalOptimizationActions(localReport) {
    const actions = [];
    const ridershipAnalysis = buildRidershipCandidateAnalysis(localReport.routeNames);

    if (localReport.duplicatePointCount > 0) {
      actions.push(`반경 30m 내 중복 정류장 ${localReport.duplicatePointCount}건을 우선 검토하세요.`);
    }
    if (localReport.overlappingSegmentCount > 0) {
      actions.push(`노선 간 겹치는 경로 구간 ${localReport.overlappingSegmentCount}건을 통합 가능 구간으로 검토하세요.`);
    }
    if (ridershipAnalysis.candidateCount > 0) {
      actions.push(`탑승객 수 기준 저이용 후보 ${ridershipAnalysis.candidateCount}건을 우선 검토하세요.`);
    }
    if (!actions.length) {
      actions.push("현재 기준에서는 중복 정류장이나 중복 경로 구간이 뚜렷하지 않습니다.");
    }

    return actions;
  }

  function buildLocalRiskNotes(localReport) {
    const risks = [];

    if (localReport.duplicatePointCount > 0) {
      risks.push("가까운 정류장은 실제로 같은 정류장일 수도 있고, 상하행 분리 정류장일 수도 있습니다.");
    }
    if (localReport.overlappingSegmentCount > 0) {
      risks.push("중복 경로 구간은 공용 회차나 필수 통행 구간일 수 있으므로 운영 목적을 함께 검토해야 합니다.");
    }
    if (!risks.length) {
      risks.push("현재 분석 기준에서는 추가 위험 신호가 두드러지지 않습니다.");
    }

    return risks;
  }

  function buildRidershipCandidateCardHtml(routeNames = getRoutes()) {
    const ridershipAnalysis = buildRidershipCandidateAnalysis(routeNames);
    const thresholdDescription = `탑승객 ${ridershipAnalysis.thresholds.maxRidership}명 이하 또는 예상 인구 대비 이용률 ${Math.round(
      ridershipAnalysis.thresholds.maxUtilizationRate * 100
    )}% 이하`;

    const candidateItems = ridershipAnalysis.candidates
      .map((item) => {
        const utilizationPercent = formatPercent(item.utilizationRate);
        return `
          <li>
            <strong>${escapeHtml(item.routeName)} / ${escapeHtml(item.name)}</strong><br>
            탑승객 ${escapeHtml(String(item.ridership))}명, 예상인구 ${escapeHtml(String(item.estimatedPopulation))}명,
            이용률 ${escapeHtml(utilizationPercent)} (${escapeHtml(String(item.boardingPerHundredResidents.toFixed(1)))}명 / 100명)
            <div class="analysis-inline-meta">${escapeHtml(item.basisText)}</div>
          </li>
        `;
      })
      .join("");

    const candidateBody = candidateItems
      || (ridershipAnalysis.ridershipPointCount === 0
        ? "<li>탑승객 수가 입력된 정류장이 없습니다.</li>"
        : "<li>조건에 맞는 저이용 후보가 없습니다.</li>");

    return `
      <div class="analysis-list-card">
        <h3>저이용 정류장 후보</h3>
        <p class="analysis-inline-meta">
          대상 ${escapeHtml(String(ridershipAnalysis.analyzedPointCount))}개 중 탑승객 입력 ${escapeHtml(
            String(ridershipAnalysis.ridershipPointCount)
          )}개,
          누락 ${escapeHtml(String(ridershipAnalysis.missingRidershipCount))}개,
          후보 ${escapeHtml(String(ridershipAnalysis.candidateCount))}개.
          기준: ${escapeHtml(thresholdDescription)}
        </p>
        <ul>${candidateBody}</ul>
      </div>
    `;
  }

  function duplicateGroupLabel(item) {
    return item.points.map((point) => `${point.routeName} / ${point.name}`).join(", ");
  }

  function buildDirectionArrowHtml(color, angle) {
    return `
      <div style="
        width: 18px;
        height: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translate(-50%, -50%) rotate(${angle}deg);
        pointer-events: none;
        color: ${color};
        font-size: 18px;
        font-weight: 700;
        line-height: 1;
        text-shadow: 0 0 2px rgba(255,255,255,0.95);
      ">&gt;
      </div>
    `;
  }

  function renderDirectionOverlaysForPath(coordinates, color, targetList) {
    if (!mapReady || !Array.isArray(coordinates) || coordinates.length < 2) {
      return;
    }

    const intervalMeters = 1300;
    const minSegmentMeters = 60;
    let distanceFromLastArrow = intervalMeters / 2;

    for (let index = 0; index < coordinates.length - 1; index += 1) {
      const start = coordinates[index];
      const end = coordinates[index + 1];
      const lengthMeters = segmentLengthMeters(start, end);

      if (lengthMeters < minSegmentMeters) {
        distanceFromLastArrow += lengthMeters;
        continue;
      }

      let cursor = Math.max(intervalMeters - distanceFromLastArrow, lengthMeters >= intervalMeters ? intervalMeters / 2 : lengthMeters / 2);
      while (cursor < lengthMeters) {
        const ratio = cursor / lengthMeters;
        const point = interpolateCoordinate(start, end, ratio);
        const overlay = new window.kakao.maps.CustomOverlay({
          position: new window.kakao.maps.LatLng(point.lat, point.lng),
          content: buildDirectionArrowHtml(color, bearingDegrees(start, end)),
          yAnchor: 0.5,
          xAnchor: 0.5,
          zIndex: 4,
        });
        overlay.setMap(map);
        targetList.push(overlay);
        cursor += intervalMeters;
      }

      distanceFromLastArrow = lengthMeters - (cursor - intervalMeters);
    }
  }

  function formatOverlapLengthLabel(item) {
    const lengthMeters = Number(item?.overlapLengthMeters ?? item?.averageLengthMeters ?? 0);
    const segmentCount = Number(item?.segmentCount || 0);
    const segmentLabel = segmentCount > 1 ? `, 연결 구간 ${segmentCount}개` : "";
    return `약 ${lengthMeters}m${segmentLabel}`;
  }

  function summarizeOverlapRoutes(overlaps) {
    const routeNames = new Set();
    const routePairs = new Set();
    (Array.isArray(overlaps) ? overlaps : []).forEach((item) => {
      const names = Array.isArray(item?.routeNames) ? item.routeNames.filter(Boolean) : [];
      names.forEach((name) => routeNames.add(name));
      if (names.length >= 2) {
        routePairs.add(names.slice().sort((left, right) => left.localeCompare(right, "ko")).join("\u0000"));
      }
    });
    return {
      overlappingRouteCount: routeNames.size,
      overlappingRoutePairCount: routePairs.size,
    };
  }

  function buildOverlapItemsHtml(overlaps) {
    const grouped = new Map();
    (Array.isArray(overlaps) ? overlaps : []).slice(0, 20).forEach((item) => {
      const routeNames = Array.isArray(item?.routeNames) ? item.routeNames : [];
      const key = routeNames.join("\u0000");
      if (!grouped.has(key)) {
        grouped.set(key, { routeNames, items: [] });
      }
      grouped.get(key).items.push(item);
    });

    return Array.from(grouped.values())
      .map(({ routeNames, items }) => {
        const pairLabel = `${escapeHtml(routeNames[0] || "노선")} ↔ ${escapeHtml(routeNames[1] || "노선")}`;
        const lengthLabels = items.map((item) => escapeHtml(formatOverlapLengthLabel(item))).join(", ");
        const detail = items.length > 1
          ? `<br><span class="analysis-inline-meta">중복 확인 구간 ${items.length}곳: ${lengthLabels}</span>`
          : ` (${lengthLabels})`;
        return `<li>${pairLabel}${detail}</li>`;
      })
      .join("");
  }

  function buildOverlapInsightsHtml(overlaps) {
    const grouped = new Map();
    (Array.isArray(overlaps) ? overlaps : []).slice(0, 10).forEach((item) => {
      const routeNames = Array.isArray(item?.routeNames) ? item.routeNames : [];
      const key = routeNames.join("\u0000");
      if (!grouped.has(key)) {
        grouped.set(key, { routeNames, items: [] });
      }
      grouped.get(key).items.push(item);
    });

    return Array.from(grouped.values())
      .map(({ routeNames, items }) => {
        const pairLabel = `${escapeHtml(routeNames[0] || "노선")} 와 ${escapeHtml(routeNames[1] || "노선")}`;
        if (items.length === 1) {
          return `<li>${pairLabel} 사이에 ${escapeHtml(formatOverlapLengthLabel(items[0]))} 중복 구간 후보가 있습니다.</li>`;
        }
        const lengths = items.map((item) => escapeHtml(formatOverlapLengthLabel(item))).join(", ");
        return `<li>${pairLabel} 사이에 ${items.length}곳의 중복 구간 후보가 있습니다. (${lengths})</li>`;
      })
      .join("");
  }

  function renderAnalysisModal(report) {
    const gpt = report.gpt || {};
    const duplicateItems = report.local.duplicatePoints
      .slice(0, 20)
      .map(
        (item) =>
          `<li>${escapeHtml(item.points[0].routeName)} / ${escapeHtml(item.points[0].name)} ↔ ${escapeHtml(
            item.points[1].routeName
          )} / ${escapeHtml(item.points[1].name)} (${escapeHtml(String(item.distanceMeters))}m)</li>`
      )
      .join("");
    const overlapItems = buildOverlapItemsHtml(report.local.overlappingSegments);
    const overlapRouteSummary = summarizeOverlapRoutes(report.local.overlappingSegments);
    const gptActions = (gpt.optimization_actions || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
    const gptRisks = (gpt.risks || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    const gptStopInsights = (gpt.duplicate_stop_insights || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
    const gptPathInsights = (gpt.overlapping_path_insights || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");

    analysisModalBodyEl.innerHTML = `
      <div class="analysis-grid">
        <div class="analysis-stat">
          <span>중복 정류장</span>
          <strong>${escapeHtml(String(report.local.duplicatePointCount))}건</strong>
        </div>
        <div class="analysis-stat">
          <span>중복 노선</span>
          <strong>${escapeHtml(String(overlapRouteSummary.overlappingRouteCount))}개</strong>
          <span class="analysis-inline-meta">노선쌍 ${escapeHtml(String(overlapRouteSummary.overlappingRoutePairCount))}건 · 경로 구간 ${escapeHtml(String(report.local.overlappingSegmentCount))}건</span>
        </div>
        <div class="analysis-stat">
          <span>저이용 후보</span>
          <strong>${escapeHtml(String(buildRidershipCandidateAnalysis(report.local.routeNames).candidateCount))}건</strong>
        </div>
      </div>
      <div class="analysis-list-card">
        <h3>GPT 요약</h3>
        <p>${escapeHtml(gpt.summary || report.message || "로컬 분석 결과만 생성했습니다.")}</p>
      </div>
      ${buildRidershipCandidateCardHtml(report.local.routeNames)}
      <div class="analysis-list-card">
        <h3>중복 정류장 목록</h3>
        <ul>${duplicateItems || "<li>중복 정류장이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 경로 구간 목록</h3>
        <p class="analysis-inline-meta">지도 위 붉은 선으로 실제 노선 경로에서 확인된 중복 구간을 표시합니다. 경로 좌표를 일정 간격으로 샘플링해 노선 중심선 간 20m 이내이고 진행 방향이 이어지는 구간만 중복으로 판정합니다.</p>
        <ul>${overlapItems || "<li>중복 경로 구간이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 정류장 해석</h3>
        <ul>${gptStopInsights || "<li>분석 결과가 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 경로 해석</h3>
        <ul>${gptPathInsights || "<li>분석 결과가 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>최적화 제안</h3>
        <ul>${gptActions || "<li>제안이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>주의사항</h3>
        <ul>${gptRisks || "<li>추가 주의사항이 없습니다.</li>"}</ul>
      </div>
    `;
    if (duplicateItems) {
      analysisModalBodyEl.innerHTML = analysisModalBodyEl.innerHTML.replace(duplicateItems, duplicateItemsGrouped);
    }
    if (duplicateInsights) {
      analysisModalBodyEl.innerHTML = analysisModalBodyEl.innerHTML.replace(duplicateInsights, duplicateInsightsGrouped);
    }

    analysisModalEl.classList.remove("is-hidden");
    analysisModalEl.setAttribute("aria-hidden", "false");
  }

  function closeAnalysisModal() {
    analysisModalEl.classList.add("is-hidden");
    analysisModalEl.setAttribute("aria-hidden", "true");
  }

  function buildHelpWindowHtml() {
    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WONDER Linx 도움말</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #eef4fb;
      --panel: #ffffff;
      --line: #d5deea;
      --text: #203247;
      --muted: #667a90;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background:
        radial-gradient(circle at top right, rgba(47, 140, 255, 0.18), transparent 24%),
        linear-gradient(180deg, #f5f9ff, var(--bg));
      color: var(--text);
      font-family: "Segoe UI", "Malgun Gothic", "Noto Sans KR", sans-serif;
    }
    .help-shell {
      max-width: 860px;
      margin: 0 auto;
      display: grid;
      gap: 16px;
    }
    .hero {
      padding: 22px 24px;
      border: 1px solid rgba(47, 140, 255, 0.18);
      border-radius: 20px;
      background: linear-gradient(135deg, rgba(47, 140, 255, 0.14), rgba(255, 255, 255, 0.98));
      box-shadow: 0 18px 36px rgba(40, 72, 112, 0.1);
    }
    .hero h1 {
      margin: 0;
      font-size: 28px;
    }
    .hero p {
      margin: 10px 0 0;
      color: var(--muted);
      line-height: 1.6;
    }
    .help-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .help-card {
      padding: 18px;
      border: 1px solid var(--line);
      border-radius: 18px;
      background: rgba(255, 255, 255, 0.96);
      box-shadow: 0 14px 28px rgba(40, 72, 112, 0.06);
    }
    .help-card h2 {
      margin: 0 0 12px;
      font-size: 16px;
    }
    .help-card ul {
      margin: 0;
      padding-left: 18px;
      display: grid;
      gap: 8px;
      color: var(--muted);
      line-height: 1.6;
    }
    .help-card strong {
      color: var(--text);
    }
    .help-note {
      padding: 16px 18px;
      border: 1px solid #cfe0f6;
      border-radius: 16px;
      background: #edf5ff;
      color: #36597d;
      line-height: 1.6;
    }
    @media (max-width: 720px) {
      body { padding: 16px; }
      .help-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="help-shell">
    <section class="hero">
      <h1>WONDER Linx 도움말</h1>
      <p>KML 불러오기, 노선 편집, 병합, 경로 설계, 저장과 재불러오기 흐름을 빠르게 확인할 수 있는 요약 안내입니다.</p>
    </section>
    <section class="help-grid">
      <article class="help-card">
        <h2>파일 메뉴</h2>
        <ul>
          <li><strong>여러 KML 파일 드래그/선택:</strong> 파일을 불러와 지도와 리스트에 표시합니다.</li>
          <li><strong>KML 저장:</strong> 현재 작업 중인 노선, 정류장, 경로를 KML로 저장합니다.</li>
          <li><strong>저장후 초기화:</strong> 저장을 마친 뒤 현재 작업 공간을 비웁니다.</li>
          <li><strong>정류장 CSV 다운로드/업로드:</strong> 현재 표시 중인 정류장 목록을 엑셀용 CSV로 내보내고 boarding_count 열을 채워 다시 올리면 서버에 탑승객 수가 저장됩니다.</li>
          <li><strong>전체노선 비교분석:</strong> 기준 묶음과 비교 묶음의 분석표를 새 창에서 엽니다.</li>
          <li><strong>불러온 파일 목록의 x:</strong> 해당 파일에서 온 데이터와 연결된 목록을 작업 화면에서 제거합니다.</li>
        </ul>
      </article>
      <article class="help-card">
        <h2>노선 메뉴</h2>
        <ul>
          <li><strong>모든 노선 표시/숨김:</strong> 전체 노선의 지도 표시 상태를 한 번에 바꿉니다.</li>
          <li><strong>기존노선과 노선리스트:</strong> 기본 노선들을 한 묶음 카드에서 보고 선택, 순서 변경, 색상 변경을 할 수 있습니다.</li>
          <li><strong>개선노선과 노선리스트:</strong> 병합으로 만든 개선 노선을 별도 묶음 카드에서 관리합니다.</li>
          <li><strong>노선 카드 총거리:</strong> 각 노선 카드에는 정류장 수, 경로 수와 함께 총 운행거리가 표시됩니다.</li>
          <li><strong>선택한 노선의 정류장:</strong> 현재 노선의 정류장 순서를 확인하고 이동할 수 있습니다.</li>
          <li><strong>정류장 탑승객 표시:</strong> 정류장 행과 상세 패널에 입력된 탑승객 수가 함께 표시됩니다.</li>
        </ul>
      </article>
      <article class="help-card">
        <h2>경로와 정류장 편집</h2>
        <ul>
          <li><strong>경로 추가:</strong> 지도를 클릭해 새 경로를 그리고 마지막 점을 다시 눌러 저장합니다.</li>
          <li><strong>경로 수정:</strong> 기존 경로의 점을 움직이거나 저장, 삭제할 수 있습니다.</li>
          <li><strong>빨간 끝점 연장:</strong> 빨간 끝점을 클릭하면 연속으로 경로를 이어갈 수 있고, 다시 클릭하면 저장 후 종료됩니다.</li>
          <li><strong>중간 점 수정 종료:</strong> 중간 점을 수정한 뒤 지도 빈 곳을 클릭하면 저장 후 수정 모드가 종료됩니다.</li>
          <li><strong>정류장 추가:</strong> 새 정류장을 선택한 노선에 넣습니다.</li>
          <li><strong>정류장 수정:</strong> 기존 정류장 정보를 바꾸거나 다른 노선으로 이동합니다.</li>
        </ul>
      </article>
      <article class="help-card">
        <h2>병합과 설계</h2>
        <ul>
          <li><strong>두 노선 병합:</strong> 공통 구간을 찾아 중복 정류장을 정리한 새 노선을 만듭니다. 기본 화면에서는 접혀 있고 열기 텍스트로 펼칠 수 있습니다.</li>
          <li><strong>단순병합:</strong> 공통 구간 판단 없이 두 노선 정류장을 순서대로 모두 합칩니다.</li>
          <li><strong>병합 결과 보기:</strong> 최근 병합한 노선을 즉시 다시 선택합니다.</li>
          <li><strong>경로 설계:</strong> 설계된 정류장을 기반으로 최적의 경로를 설계합니다.</li>
          <li><strong>접기 패널:</strong> 경로 설계와 관찰 구역 메뉴는 노선리스트 밖의 독립 패널이며, 기본 로드 시 접힌 상태로 시작합니다.</li>
        </ul>
      </article>
      <article class="help-card">
        <h2>지도 도구</h2>
        <ul>
          <li><strong>지역 검색:</strong> 장소명이나 주소로 지도를 이동하고 검색 마커를 표시합니다.</li>
          <li><strong>관찰 구역 그리기:</strong> 이름과 색상을 정한 뒤 지도에서 꼭짓점을 3개 이상 찍고 저장하면 반투명 구역이 만들어집니다.</li>
          <li><strong>관찰 구역 선택:</strong> 목록에서 구역을 클릭하면 해당 구역이 선택되고, 지도 위에서는 선택된 구역 이름만 표시됩니다.</li>
          <li><strong>선택 구역 저장:</strong> 이미 만든 구역의 이름과 색상도 다시 저장해서 바꿀 수 있습니다.</li>
          <li><strong>숨김/보기/삭제:</strong> 각 구역별로 지도 표시를 끄거나, 해당 위치로 이동하거나, 구역을 지울 수 있습니다.</li>
          <li><strong>구역 이동/수정:</strong> 이동 모드에서는 구역 자체를 드래그해 옮길 수 있고, 수정 모드에서는 꼭짓점을 드래그하거나 우클릭으로 포인트 추가/삭제가 가능합니다.</li>
          <li><strong>패널 열기/닫기:</strong> 관찰 구역 패널도 기본은 접혀 있으며, 텍스트형 열기/닫기로 펼칩니다.</li>
          <li><strong>정류장 분석:</strong> 노선 중복, 겹침 구간, 운영상 주의 지점을 분석합니다.</li>
          <li><strong>저이용 정류장 후보:</strong> 탑승객 수와 100m 예상 인구수를 함께 보고, 이용률이 낮은 정류장을 분석 모달에서 확인합니다.</li>
          <li><strong>Esc:</strong> 경로 편집, 정류장 추가, 일부 선택 상태를 빠르게 취소합니다.</li>
          <li><strong>지도 빈 공간 클릭:</strong> 현재 선택한 노선, 정류장, 경로 선택을 해제합니다.</li>
        </ul>
      </article>
      <article class="help-card">
        <h2>저장과 재불러오기</h2>
        <ul>
          <li><strong>KML 저장 후 재불러오기:</strong> 노선 순서와 기존/신규 리스트 구분이 함께 저장되도록 되어 있습니다.</li>
          <li><strong>병합 노선:</strong> 저장 후 다시 불러와도 병합된 노선 리스트 위치를 유지합니다.</li>
          <li><strong>관찰 구역:</strong> 현재 저장된 구역 이름, 색상, 숨김 상태도 KML에 함께 저장되고 다시 불러올 수 있습니다.</li>
          <li><strong>오래된 KML:</strong> 예전에 저장한 파일은 일부 최신 메타데이터가 없어 기본 방식으로 불러올 수 있습니다.</li>
        </ul>
      </article>
      <article class="help-card">
        <h2>작업 팁</h2>
        <ul>
          <li><strong>브라우저 새로고침 후 이상할 때:</strong> 캐시가 남을 수 있으니 한 번 더 새로고침해 최신 스크립트를 받으세요.</li>
          <li><strong>노선 순서 정리:</strong> 노선 리스트와 정류장 리스트는 드래그 또는 순서 입력으로 정리할 수 있습니다.</li>
          <li><strong>파일 삭제 전 확인:</strong> 연결된 사용자 편집 데이터도 같이 정리될 수 있으니 필요한 경우 먼저 저장하세요.</li>
        </ul>
      </article>
    </section>
    <section class="help-note">
      각 기능은 현재 화면 상태와 선택된 노선에 따라 비활성화될 수 있습니다. 버튼이 눌리지 않으면 먼저 노선 또는 정류장을 선택한 뒤 다시 시도하세요.
    </section>
  </div>
</body>
</html>`;
  }

  function openHelpWindow() {
    const helpWindow = window.open("", "wonder-linx-help", "popup=yes,width=860,height=920,resizable=yes,scrollbars=yes");
    if (!helpWindow) {
      setStatus("도움말 창이 차단되었습니다. 브라우저 팝업 차단을 해제한 뒤 다시 시도하세요.", true);
      return;
    }

    helpWindow.document.open();
    helpWindow.document.write(buildHelpWindowHtml());
    helpWindow.document.close();
    helpWindow.focus();
  }

  function renderLocalAnalysisModal(report) {
    const localActions = buildLocalOptimizationActions(report.local);
    const localRisks = buildLocalRiskNotes(report.local);
    const duplicateItems = report.local.duplicatePoints
      .slice(0, 20)
      .map(
        (item) =>
          `<li>${escapeHtml(item.points[0].routeName)} / ${escapeHtml(item.points[0].name)} ↔ ${escapeHtml(
            item.points[1].routeName
          )} / ${escapeHtml(item.points[1].name)} (${escapeHtml(String(item.distanceMeters))}m)</li>`
      )
      .join("");
    const overlapItems = buildOverlapItemsHtml(report.local.overlappingSegments);
    const duplicateInsights = report.local.duplicatePoints
      .slice(0, 10)
      .map(
        (item) =>
          `<li>${escapeHtml(item.points[0].name)} / ${escapeHtml(item.points[1].name)} 이 ${escapeHtml(
            String(item.distanceMeters)
          )}m 이내에서 중복됩니다.</li>`
      )
      .join("");
    const overlapInsights = buildOverlapInsightsHtml(report.local.overlappingSegments);
    const overlapRouteSummary = summarizeOverlapRoutes(report.local.overlappingSegments);
    const actionItems = localActions.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    const riskItems = localRisks.map((item) => `<li>${escapeHtml(item)}</li>`).join("");

    analysisModalBodyEl.innerHTML = `
      <div class="analysis-grid">
        <div class="analysis-stat">
          <span>중복 정류장</span>
          <strong>${escapeHtml(String(report.local.duplicatePointCount))}건</strong>
        </div>
        <div class="analysis-stat">
          <span>중복 노선</span>
          <strong>${escapeHtml(String(overlapRouteSummary.overlappingRouteCount))}개</strong>
          <span class="analysis-inline-meta">노선쌍 ${escapeHtml(String(overlapRouteSummary.overlappingRoutePairCount))}건 · 경로 구간 ${escapeHtml(String(report.local.overlappingSegmentCount))}건</span>
        </div>
        <div class="analysis-stat">
          <span>저이용 후보</span>
          <strong>${escapeHtml(String(buildRidershipCandidateAnalysis(report.local.routeNames).candidateCount))}건</strong>
        </div>
      </div>
      <div class="analysis-list-card">
        <h3>분석 요약</h3>
        <p>${escapeHtml(report.message || "로컬 분석 결과를 생성했습니다.")}</p>
      </div>
      ${buildRidershipCandidateCardHtml(report.local.routeNames)}
      <div class="analysis-list-card">
        <h3>중복 정류장 목록</h3>
        <ul>${duplicateItems || "<li>중복 정류장이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 경로 구간 목록</h3>
        <p class="analysis-inline-meta">지도 위 붉은 선으로 실제 노선 경로에서 확인된 중복 구간을 표시합니다. 경로 좌표를 일정 간격으로 샘플링해 노선 중심선 간 20m 이내이고 진행 방향이 이어지는 구간만 중복으로 판정합니다.</p>
        <ul>${overlapItems || "<li>중복 경로 구간이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 정류장 해석</h3>
        <ul>${duplicateInsights || "<li>분석 결과가 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>중복 경로 해석</h3>
        <ul>${overlapInsights || "<li>분석 결과가 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>최적화 제안</h3>
        <ul>${actionItems || "<li>제안이 없습니다.</li>"}</ul>
      </div>
      <div class="analysis-list-card">
        <h3>주의사항</h3>
        <ul>${riskItems || "<li>추가 주의사항이 없습니다.</li>"}</ul>
      </div>
    `;

    analysisModalEl.classList.remove("is-hidden");
    analysisModalEl.setAttribute("aria-hidden", "false");
  }

  async function saveAnalysisReport(report) {
    const response = await window.fetch("/api/save-analysis", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ report }),
    });

    if (!response.ok) {
      throw new Error("analysis-report.json ??μ뿉 ?ㅽ뙣?덉뒿?덈떎.");
    }

    return response.json();
  }

  async function requestDesignedRoute(routeName, points, options = {}) {
    const response = await window.fetch("/api/design-route", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        routeName,
        options,
        points: points.map((point) => ({
          id: point.id,
          name: point.name,
          lat: point.lat,
          lng: point.lng,
        })),
      }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "노선 설계 요청이 실패했습니다.");
    }

    return response.json();
  }

  function chooseBestDesignedRoute(routes, designOptions) {
    if (!Array.isArray(routes) || !routes.length) {
      return null;
    }

    const priority = designOptions.priority || "RECOMMEND";
    if (priority === "RECOMMEND") {
      return { route: routes[0], index: 0, score: 0 };
    }
    const scored = routes.map((route, index) => {
      const summary = route?.summary || {};
      const distance = Number(summary.distance) || Number.MAX_SAFE_INTEGER;
      const duration = Number(summary.duration) || Number.MAX_SAFE_INTEGER;
      const score = priority === "TIME" ? duration * 1000 + distance : distance * 1000 + duration;
      return { route, index, score };
    });

    scored.sort((a, b) => a.score - b.score);
    return scored[0] || null;
  }

  function convertVertexesToCoordinates(vertexes) {
    const coordinates = [];
    for (let index = 0; index < vertexes.length - 1; index += 2) {
      const lng = Number(vertexes[index]);
      const lat = Number(vertexes[index + 1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        coordinates.push({
          lat,
          lng,
          altitude: null,
        });
      }
    }
    return coordinates;
  }

  function extractDesignedRouteCoordinates(payload, routeIndex = 0) {
    const coordinates = [];
    const route = (payload.routes || [])[routeIndex];
    (route?.sections || []).forEach((section) => {
      (section.roads || []).forEach((road) => {
        coordinates.push(...convertVertexesToCoordinates(road.vertexes || []));
      });
    });

    const deduped = [];
    coordinates.forEach((coordinate) => {
      const last = deduped[deduped.length - 1];
      if (!last || last.lat !== coordinate.lat || last.lng !== coordinate.lng) {
        deduped.push(coordinate);
      }
    });
    return deduped;
  }

  function extractDesignedRouteSectionCoordinates(payload, routeIndex = 0, sectionIndex = 0) {
    const coordinates = [];
    const section = payload?.routes?.[routeIndex]?.sections?.[sectionIndex];
    (section?.roads || []).forEach((road) => {
      coordinates.push(...convertVertexesToCoordinates(road.vertexes || []));
    });

    const deduped = [];
    coordinates.forEach((coordinate) => {
      const last = deduped[deduped.length - 1];
      if (!last || last.lat !== coordinate.lat || last.lng !== coordinate.lng) {
        deduped.push(coordinate);
      }
    });
    return deduped;
  }

  function buildPointSequenceCoordinates(points) {
    return points
      .map((point) => ({
        lat: Number(point.lat),
        lng: Number(point.lng),
        altitude: null,
      }))
      .filter((coordinate) => Number.isFinite(coordinate.lat) && Number.isFinite(coordinate.lng));
  }

  function extractDesignedRouteSummary(payload, routeIndex = 0) {
    const summary = payload?.routes?.[routeIndex]?.summary || {};
    return {
      totalDistanceMeters: Number(summary.distance) || 0,
      totalDurationSeconds: Number(summary.duration) || 0,
    };
  }

  function extractDesignedRouteSectionSummary(payload, routeIndex = 0, sectionIndex = 0) {
    const section = payload?.routes?.[routeIndex]?.sections?.[sectionIndex] || {};
    return {
      totalDistanceMeters: Number(section.distance) || 0,
      totalDurationSeconds: Number(section.duration) || 0,
    };
  }

  function densifyPathCoordinates(coordinates, spacingMeters = 50) {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return Array.isArray(coordinates) ? coordinates.map((coordinate) => ({ ...coordinate })) : [];
    }

    const densified = [{ ...coordinates[0] }];
    for (let index = 0; index < coordinates.length - 1; index += 1) {
      const start = coordinates[index];
      const end = coordinates[index + 1];
      const segmentLength = segmentLengthMeters(start, end);

      if (segmentLength > spacingMeters) {
        const insertCount = Math.floor(segmentLength / spacingMeters);
        for (let step = 1; step <= insertCount; step += 1) {
          const ratio = (spacingMeters * step) / segmentLength;
          if (ratio >= 1) {
            break;
          }
          densified.push({
            ...interpolateCoordinate(start, end, ratio),
            altitude: null,
          });
        }
      }

      densified.push({ ...end });
    }

    return densified;
  }

  function convertDesignedPathToEditablePath(pathItem) {
    const editableCoordinates = densifyPathCoordinates(pathItem.coordinates, 50);
    if (editableCoordinates.length < 2) {
      throw new Error("\uC124\uACC4 \uB178\uC120\uC744 \uD3B8\uC9D1\uD560 \uC218 \uC788\uB294 \uACBD\uB85C\uB85C \uBCC0\uD658\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.");
    }

    pushUndoSnapshot();
    const editablePath = {
      id: `custom-path-${Date.now()}`,
      source: "custom-path",
      routeName: pathItem.routeName,
      fileName: "\uC9C1\uC811 \uCD94\uAC00",
      name: pathItem.name,
      description: pathItem.description,
      coordinates: editableCoordinates,
      rawCoordinates: editableCoordinates.map((coordinate) => `${coordinate.lng},${coordinate.lat}`).join(" "),
      designedRoute: false,
      deleted: false,
    };

    customPaths = customPaths.filter((item) => item.id !== pathItem.id);
    customPaths.unshift(editablePath);
    saveCustomPaths();

    selectedRouteName = editablePath.routeName;
    selectedPathId = editablePath.id;
    selectedPointId = null;
    drawPathMode = false;
    editPathMode = true;
    pathExtendMode = false;
    selectedPathVertexIndex = null;
    workingPathCoordinates = editablePath.coordinates.map((coordinate) => ({ ...coordinate }));
    fillPathForm(editablePath);
    updatePathEditorUi();
    syncPathPreview();
    refreshUI();
    setStatus(
      "\uC124\uACC4 \uB178\uC120\uC744 \uC9C1\uC811 \uADF8\uB9B0 \uACBD\uB85C\uB85C \uBCC0\uD658\uD588\uC2B5\uB2C8\uB2E4. 50m \uAC04\uACA9 \uD3B8\uC9D1\uC810\uC73C\uB85C \uC218\uC815\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.",
      false
    );
  }

  function buildVillageBusDesignAttempts(baseSetting) {
    const normalized = normalizeVillageBusDesignSettings(baseSetting);
    const selected = {
      priority: normalized.priority,
      avoid: normalized.avoid,
    };
    const recommended = {
      priority: "RECOMMEND",
    };
    const relaxedTime = {
      priority: "TIME",
    };
    const relaxedDistance = {
      priority: "DISTANCE",
    };

    return [
      {
        label: "선택 옵션",
        options: selected,
      },
      {
        label: "추천 경로 재시도",
        options: recommended,
      },
      {
        label: "시간 우선 재시도",
        options: relaxedTime,
      },
      {
        label: "거리 우선 재시도",
        options: relaxedDistance,
      },
    ].filter((attempt, index, attempts) => {
      const key = JSON.stringify(attempt.options);
      return attempts.findIndex((item) => JSON.stringify(item.options) === key) === index;
    });
  }

  function buildDesignedPathDescription(modeLabel, usedFallback, selectedOption) {
    if (usedFallback) {
      return `${modeLabel}: 카카오 응답이 불완전해 정류장 순서를 기준으로 직선 연결한 경로`;
    }
    const avoid = Array.isArray(selectedOption.avoid) && selectedOption.avoid.length
      ? ` / 회피: ${selectedOption.avoid.join(", ")}`
      : "";
    return `${modeLabel}: 카카오모빌리티 경로 결과 반영 / 우선순위 ${selectedOption.priority}${avoid}`;
  }

  async function designRouteWithOptions(routeName, routePoints, baseDesignOptions, modeLabel, triggerButtonEl) {
    triggerButtonEl.disabled = true;
    setStatus(`"${routeName}" ${modeLabel}을 시작합니다. 정류장 순서는 유지한 채 경로를 계산합니다.`, false);

    try {
      const attempts = buildVillageBusDesignAttempts(baseDesignOptions);
      let selectedOptions = normalizeVillageBusDesignSettings(baseDesignOptions);
      let designedRoute = null;

      for (const attempt of attempts) {
        const candidateDesignedRoute = await requestDesignedRouteInBatches(routeName, routePoints, attempt.options);
        if (candidateDesignedRoute.coordinates.length >= 2) {
          designedRoute = candidateDesignedRoute;
          selectedOptions = attempt.options;
          break;
        }
      }

      if (!designedRoute) {
        throw new Error("카카오 경로 응답에서 사용할 수 있는 경로를 찾지 못했습니다.");
      }

      let coordinates = designedRoute.coordinates;
      let usedFallback = designedRoute.usedFallback === true;
      const summary = {
        totalDistanceMeters: designedRoute.totalDistanceMeters,
        totalDurationSeconds: designedRoute.totalDurationSeconds,
      };

      if (coordinates.length < 2) {
        coordinates = buildPointSequenceCoordinates(routePoints);
        usedFallback = true;
      }

      if (coordinates.length < 2) {
        throw new Error("설계 결과에서 경로 좌표를 충분히 받지 못했습니다.");
      }

      pushUndoSnapshot();
      customPaths = customPaths.filter(
        (pathItem) => !(pathItem.routeName === routeName && pathItem.designedRoute === true)
      );

      const designedPath = {
        id: `designed-route-${routeName}-${Date.now()}`,
        source: "custom-path",
        routeName,
        fileName: "노선 설계",
        name: `${routeName} 설계 노선`,
        description: buildDesignedPathDescription(modeLabel, usedFallback, selectedOptions),
        coordinates,
        rawCoordinates: coordinates.map((item) => `${item.lng},${item.lat}`).join(" "),
        totalDistanceMeters: summary.totalDistanceMeters,
        totalDurationSeconds: summary.totalDurationSeconds,
        designedRoute: true,
        deleted: false,
      };

      customPaths.unshift(designedPath);
      saveCustomPaths();
      shouldFitMapToData = false;
      selectedPointId = null;
      selectedPathId = designedPath.id;
      refreshUI();

      const warnings = [];
      if (summary.totalDistanceMeters > 25000) {
        warnings.push(`총거리 ${formatDistanceKm(summary.totalDistanceMeters)}km`);
      }
      if (summary.totalDurationSeconds > 5400) {
        warnings.push(`총시간 ${formatDurationMinutes(summary.totalDurationSeconds)}분`);
      }

      const warningText = warnings.length ? ` 다만 ${warnings.join(", ")}로 길게 계산되었습니다.` : "";
      setStatus(`"${routeName}" ${modeLabel}을 완료했습니다.${warningText}`, warnings.length > 0);
    } catch (error) {
      setStatus(error.message || "노선 설계 중 오류가 발생했습니다.", true);
    } finally {
      triggerButtonEl.disabled = false;
    }
  }

  async function handleDesignRoute() {
    if (!selectedRouteName) {
      setStatus("\uB178\uC120\uC744 \uBA3C\uC800 \uC120\uD0DD\uD558\uC138\uC694.", true);
      return;
    }

    const routePoints = getPointsInSelectedRoute();
    if (routePoints.length < 2) {
      setStatus("\uB178\uC120 \uC124\uACC4\uB97C \uD558\uB824\uBA74 \uAC19\uC740 \uB178\uC120\uC5D0 \uD3EC\uC778\uD2B8\uAC00 2\uAC1C \uC774\uC0C1 \uC788\uC5B4\uC57C \uD569\uB2C8\uB2E4.", true);
      return;
    }

    await designRouteWithOptions(
      selectedRouteName,
      routePoints,
      {
        priority: "RECOMMEND",
        avoid: [],
        roadevent: 1,
        alternatives: false,
        roadDetails: true,
        carType: 1,
        carFuel: "GASOLINE",
        carHipass: false,
      },
      "기본 노선 설계",
      designRouteButtonEl
    );
  }

  async function handleVillageBusDesignRoute(triggerButtonEl = designVillageBusRouteButtonEl) {
    if (!selectedRouteName) {
      setStatus("노선을 먼저 선택하세요.", true);
      return;
    }

    const routePoints = getPointsInSelectedRoute();
    if (routePoints.length < 2) {
      setStatus("마을버스 설계를 하려면 같은 노선에 포인트가 2개 이상 있어야 합니다.", true);
      return;
    }

    const current = getRouteSetting(selectedRouteName).villageBusDesign;
    await designRouteWithOptions(selectedRouteName, routePoints, current, "마을버스 설계", triggerButtonEl);
  }

  function handleResetDesignedRoute() {
    if (!selectedRouteName) {
      setStatus("노선을 먼저 선택하세요.", true);
      return;
    }

    const designedPaths = customPaths.filter(
      (pathItem) => pathItem.routeName === selectedRouteName && pathItem.designedRoute === true
    );
    if (!designedPaths.length) {
      setStatus("초기화할 설계 노선이 없습니다.", true);
      return;
    }

    const confirmed = window.confirm(`"${selectedRouteName}" 설계 노선을 초기화하시겠습니까?`);
    if (!confirmed) {
      return;
    }

    pushUndoSnapshot();
    customPaths = customPaths.filter(
      (pathItem) => !(pathItem.routeName === selectedRouteName && pathItem.designedRoute === true)
    );
    if (selectedPathId && designedPaths.some((pathItem) => pathItem.id === selectedPathId)) {
      selectedPathId = null;
    }
    saveCustomPaths();
    refreshUI();
    setStatus(`"${selectedRouteName}" 설계 노선을 초기화했습니다.`, false);
  }

  async function requestRouteAnalysis(dataset, localReport) {
    const response = await window.fetch("/api/analyze-routes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dataset,
        localReport,
      }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.error || "노선 분석 요청에 실패했습니다.");
    }

    return response.json();
  }

  async function handleAnalyzeRoutes() {
    const pointCount = getOperationalPoints().length;
    const pathCount = getAllPaths().length;

    if (!pointCount && !pathCount) {
      setStatus("분석할 노선 데이터가 없습니다.", true);
      return;
    }

    analyzeRoutesButtonEl.disabled = true;
    setStatus("노선 분석을 시작합니다.", false);

    try {
      const dataset = buildAnalysisDataset();
      const localReport = summarizeLocalAnalysis();
      const analysisResponse = await requestRouteAnalysis(dataset, localReport);
      const report = {
        generatedAt: new Date().toISOString(),
        datasetSummary: {
          routeCount: dataset.routes.length,
          pointCount,
          pathCount,
        },
        local: localReport,
        gpt: analysisResponse.gpt,
        model: analysisResponse.model,
        message: analysisResponse.message,
      };

      latestAnalysisReport = report;
      analysisOverlapVisible = true;
      renderAnalysisRangeOverlays(localReport);
      renderAnalysisModal(report);
      await saveAnalysisReport(report);
      setStatus("노선 분석이 완료되었고 analysis-report.json으로 저장했습니다.", false);
    } catch (error) {
      setStatus(error.message || "노선 분석 중 오류가 발생했습니다.", true);
    } finally {
      analyzeRoutesButtonEl.disabled = false;
    }
  }

  async function handleAnalyzeRoutesLocal() {
    if (analysisActive) {
      stopAnalysisView();
      setStatus("분석을 종료하고 이전 화면으로 돌아갔습니다.", false);
      return;
    }

    const pointCount = getOperationalPoints().length;
    const pathCount = getAllPaths().length;

    if (!pointCount && !pathCount) {
      setStatus("분석할 노선 데이터가 없습니다.", true);
      return;
    }

    analyzeRoutesButtonEl.disabled = true;
    setStatus("노선 로컬 분석을 시작합니다.", false);

    try {
      const dataset = buildAnalysisDataset();
      const localReport = summarizeLocalAnalysis();
      const report = {
        generatedAt: new Date().toISOString(),
        datasetSummary: {
          routeCount: dataset.routes.length,
          pointCount,
          pathCount,
        },
        local: localReport,
        message: `노선 ${dataset.routes.length}개, 정류장 ${pointCount}개, 경로 ${pathCount}개를 기준으로 로컬 분석을 완료했습니다.`,
      };

      latestAnalysisReport = report;
      analysisActive = true;
      analysisOverlapVisible = true;
      renderAnalysisRangeOverlays(localReport);
      renderLocalAnalysisModal(report);
      await saveAnalysisReport(report);
      updateAnalyzeButtonState();
      setStatus("노선 로컬 분석이 완료되었고 analysis-report.json으로 저장했습니다.", false);
    } catch (error) {
      setStatus(error.message || "노선 로컬 분석 중 오류가 발생했습니다.", true);
    } finally {
      analyzeRoutesButtonEl.disabled = false;
    }
  }

  async function handleAnalyzeRouteGroup(groupKey, triggerButtonEl) {
    if (analysisActive && activeAnalysisGroup === groupKey) {
      stopAnalysisView();
      setStatus("분석 내용을 초기화했습니다.", false);
      return;
    }

    const routeNames = getRouteNamesByGroup(groupKey).filter((routeName) => (
      getRouteSetting(routeName).visible
    ));
    const pointCount = getOperationalPoints().filter((point) => routeNames.includes(point.routeName)).length;
    const pathCount = getAllPaths().filter((pathItem) => routeNames.includes(pathItem.routeName)).length;
    const groupLabel = getRouteGroupLabel(groupKey);

    if (!routeNames.length || (!pointCount && !pathCount)) {
      setStatus(`${groupLabel} 목록에 분석할 노선 데이터가 없습니다.`, true);
      return;
    }

    if (triggerButtonEl) {
      triggerButtonEl.disabled = true;
    }
    setStatus(`${groupLabel} 목록 분석을 시작합니다.`, false);

    try {
      if (analysisActive) {
        stopAnalysisView();
      }
      const dataset = buildAnalysisDataset(routeNames);
      const localReport = summarizeLocalAnalysis(routeNames);
      const report = {
        generatedAt: new Date().toISOString(),
        datasetSummary: {
          routeCount: dataset.routes.length,
          pointCount,
          pathCount,
        },
        local: localReport,
        message: `${groupLabel} ${dataset.routes.length}개, 정류장 ${pointCount}개, 경로 ${pathCount}개를 기준으로 로컬 분석을 완료했습니다.`,
      };

      latestAnalysisReport = report;
      analysisActive = true;
      activeAnalysisGroup = groupKey;
      analysisOverlapVisible = true;
      renderAnalysisRangeOverlays(localReport);
      renderLocalAnalysisModal(report);
      await saveAnalysisReport(report);
      updateAnalyzeButtonState();
      setStatus(`${groupLabel} 목록 분석이 완료되었고 analysis-report.json으로 저장했습니다.`, false);
    } catch (error) {
      setStatus(error.message || `${groupLabel} 목록 분석 중 오류가 발생했습니다.`, true);
    } finally {
      if (triggerButtonEl) {
        triggerButtonEl.disabled = false;
      }
      updateAnalyzeButtonState();
    }
  }

  function handleCompareRouteGroups() {
    const choices = routeGroups.filter((group) => getRouteNamesByGroup(group.id).length > 0);
    if (choices.length < 2) {
      setStatus("비교하려면 노선이 있는 묶음이 두 개 이상 필요합니다.", true);
      return;
    }
    if (routeGroups.length === 2 && choices.some((group) => group.id === "default") && choices.some((group) => group.id === "merged")) {
      runRouteGroupComparison("default", "merged");
      return;
    }
    openRouteGroupDialog({
      title: "비교할 노선 묶음 선택",
      message: "기준 묶음은 노선당 1대, 비교 묶음은 노선당 최소 2대와 총 12대를 기준으로 계산합니다.",
      choices,
      compare: true,
      submitLabel: "비교분석",
      onSubmit: ({ firstId, secondId }) => {
        if (firstId === secondId) {
          return "서로 다른 두 묶음을 선택하세요.";
        }
        runRouteGroupComparison(firstId, secondId);
      },
    });
  }

  async function runRouteGroupComparison(baseId, comparisonId) {
    compareRouteGroupsButtonEl.disabled = true;
    setStatus("전체노선 비교분석 표를 생성합니다.", false);

    try {
      const report = buildRouteGroupComparisonReport(baseId, comparisonId);
      latestAnalysisReport = report;
      const opened = openRouteComparisonWindow(report);
      if (!opened) {
        return;
      }
      await saveAnalysisReport(report);
      setStatus("전체노선 비교분석 창을 열고 analysis-report.json으로 저장했습니다.", false);
    } catch (error) {
      setStatus(error.message || "전체노선 비교분석 중 오류가 발생했습니다.", true);
    } finally {
      compareRouteGroupsButtonEl.disabled = false;
    }
  }

  function scheduleAutoSaveKml() {
    if (autoSaveTimer) {
      return;
    }

    autoSaveTimer = window.setInterval(async () => {
      try {
        if (!getAllPoints().length && !getAllPaths().length) {
          return;
        }

        await saveNamedKmlToServer(buildTimedAutoSaveFileName(), "temp");
      } catch (error) {
        setStatus(error.message, true);
      }
    }, AUTO_SAVE_INTERVAL_MS);
  }

  function getPreferredOrigin() {
    if (window.location.hostname === "127.0.0.1") {
      return `http://localhost:${window.location.port || "8080"}`;
    }

    return window.location.origin;
  }

  function redirectToPreferredOrigin() {
    const preferredOrigin = getPreferredOrigin();
    if (preferredOrigin !== window.location.origin) {
      window.location.replace(
        `${preferredOrigin}${window.location.pathname}${window.location.search}${window.location.hash}`
      );
      return true;
    }

    return false;
  }

  function loadKakaoMapSdk(appKey) {
    return new Promise((resolve, reject) => {
      if (!appKey || appKey.includes("PUT_YOUR_KAKAO_JAVASCRIPT_KEY_HERE")) {
        reject(new Error("카카오 JavaScript 키가 비어 있습니다."));
        return;
      }

      if (window.kakao && window.kakao.maps) {
        resolve(window.kakao);
        return;
      }

      const script = document.createElement("script");
      script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false&libraries=services`;
      script.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
      script.onerror = () =>
        reject(
          new Error(
            `카카오맵 SDK를 불러오지 못했습니다. 현재 접속 주소 ${window.location.origin} 이 카카오 Developers JavaScript 키 허용 도메인에 등록되어 있는지 확인하세요.`
          )
        );
      document.head.appendChild(script);
    });
  }

  function initMap() {
    map = new window.kakao.maps.Map(document.getElementById("map"), {
      center: new window.kakao.maps.LatLng(37.5665, 126.978),
      level: 8,
    });
    if (window.kakao.maps.services && typeof window.kakao.maps.services.Places === "function") {
      mapSearchPlaces = new window.kakao.maps.services.Places();
    }
    mapSearchInfoWindow = new window.kakao.maps.InfoWindow({ removable: false });
    mapReady = true;
    populationGridLayer?.attachMap(map, window.kakao.maps);
    window.createWonderLinxPublicFacilities?.(map, window.kakao.maps);
    window.kakao.maps.event.addListener(map, "click", handleMapClick);
    window.kakao.maps.event.addListener(map, "rightclick", handleMapRightClick);
    window.kakao.maps.event.addListener(map, "mousemove", handleRoadviewPointerMove);
    window.kakao.maps.event.addListener(map, "mousemove", handleObservationAreaDrag);
  }

  function clearMap() {
    markers.forEach((item) => item.marker.setMap(null));
    infoWindows.forEach((item) => item.close());
    polylines.forEach((item) => item.polyline.setMap(null));
    directionOverlays.forEach((item) => item.setMap(null));
    clearAnalysisOverlays();
    clearObservationAreaOverlays();
    markers = [];
    infoWindows = [];
    polylines = [];
    directionOverlays = [];
  }

  function clearPathEditorOverlay() {
    pathVertexMarkers.forEach((marker) => marker.setMap(null));
    pathVertexMarkers = [];
    pathPreviewDirectionOverlays.forEach((item) => item.setMap(null));
    pathPreviewDirectionOverlays = [];
    if (pathPreviewPolyline) {
      pathPreviewPolyline.setMap(null);
      pathPreviewPolyline = null;
    }
    hidePathContextMenu();
  }

  function hidePathContextMenu() {
    if (pathContextMenuOverlay) {
      pathContextMenuOverlay.setMap(null);
      pathContextMenuOverlay = null;
    }
  }

  function hidePointListContextMenu() {
    if (pointListContextMenuEl) {
      pointListContextMenuEl.remove();
      pointListContextMenuEl = null;
    }
  }

  function clearDraftMarker() {
    if (draftMarker) {
      draftMarker.setMap(null);
      draftMarker = null;
    }
  }

  function stopRelocateMode() {
    relocatePointId = null;
    if (map && mapMouseMoveHandler) {
      window.kakao.maps.event.removeListener(map, "mousemove", mapMouseMoveHandler);
      mapMouseMoveHandler = null;
    }
    clearDraftMarker();
    updatePointModeButtons();
  }

  function stopPathModes() {
    drawPathMode = false;
    editPathMode = false;
    pathExtendMode = false;
    selectedPathVertexIndex = null;
    workingPathCoordinates = [];
    clearPathEditorOverlay();
    startPathDrawButtonEl.classList.remove("is-active");
    startPathEditButtonEl.classList.remove("is-active");
    startPathEditButtonEl.textContent = "경로 수정";
    finishPathButtonEl.disabled = true;
    cancelPathButtonEl.disabled = true;
  }

  function ensureDraftMarker(lat, lng) {
    if (!mapReady) {
      return;
    }

    const position = new window.kakao.maps.LatLng(lat, lng);
    if (!draftMarker) {
      draftMarker = new window.kakao.maps.Marker({
        map,
        position,
        opacity: 0.45,
        zIndex: 20,
      });
    } else {
      draftMarker.setPosition(position);
      draftMarker.setMap(map);
    }
  }

  function getExtendedData(placemark) {
    return Array.from(placemark.getElementsByTagNameNS("*", "Data"))
      .map((node) => {
        const name = node.getAttribute("name") || "";
        const valueNode = node.getElementsByTagNameNS("*", "value")[0];
        const value = valueNode ? valueNode.textContent.trim() : "";
        return name || value ? { name: name || "value", value } : null;
      })
      .filter(Boolean);
  }

  function getExtendedDataValue(list, key) {
    const match = (Array.isArray(list) ? list : []).find((item) => String(item?.name || "").trim() === key);
    return match ? String(match.value || "").trim() : "";
  }

  function buildUploadedPoint(fileName, routeName, placemark, pointNode, index) {
    const coordinateNode = pointNode.getElementsByTagNameNS("*", "coordinates")[0];
    if (!coordinateNode) {
      return null;
    }

    const rawCoordinates = coordinateNode.textContent.trim();
    const [lng, lat, altitude] = rawCoordinates.split(",").map((value) => Number(value.trim()));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    const extendedData = getExtendedData(placemark);
    const createdOrderValue = Number(getExtendedDataValue(extendedData, "createdOrder"));
    const routeGroupValue = getExtendedDataValue(extendedData, "routeGroup");
    const routeOrderValue = Number(getExtendedDataValue(extendedData, "routeOrder"));
    const guidanceVisibleValue = getExtendedDataValue(extendedData, "guidanceVisible").toLowerCase();

    return {
      id: `${fileName}-point-${index}`,
      source: "uploaded",
      routeName: normalizeRouteName(routeName || fileName),
      fileName,
      name: directChildText(placemark, "name") || fileName || "이름 없음",
      description: directChildText(placemark, "description"),
      address: directChildText(placemark, "address"),
      phoneNumber: directChildText(placemark, "phoneNumber"),
      styleUrl: directChildText(placemark, "styleUrl"),
      rawCoordinates,
      lat,
      lng,
      altitude: Number.isFinite(altitude) ? altitude : null,
      createdOrder: Number.isFinite(createdOrderValue) ? createdOrderValue : null,
      routeGroup: routeGroupValue || null,
      routeOrder: Number.isFinite(routeOrderValue) ? routeOrderValue : null,
      guidanceVisible: guidanceVisibleValue === "true" || guidanceVisibleValue === "false"
        ? guidanceVisibleValue === "true"
        : null,
      isVirtual: getVirtualFlagFromExtendedData(extendedData),
      ridership: getRidershipFromExtendedData(extendedData),
      simulationCorrections: getSimulationCorrectionsFromExtendedData(extendedData, routeName || fileName),
      extendedData,
    };
  }

  function buildUploadedPath(fileName, routeName, placemark, lineStringNode, index) {
    const coordinateNode = lineStringNode.getElementsByTagNameNS("*", "coordinates")[0];
    if (!coordinateNode) {
      return null;
    }

    const rawCoordinates = coordinateNode.textContent.trim();
    const coordinates = rawCoordinates
      .split(/\s+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [lng, lat, altitude] = item.split(",").map((value) => Number(value.trim()));
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          return null;
        }

        return {
          lat,
          lng,
          altitude: Number.isFinite(altitude) ? altitude : null,
        };
      })
      .filter(Boolean);

    if (coordinates.length < 2) {
      return null;
    }

    const extendedData = getExtendedData(placemark);
    const routeGroupValue = getExtendedDataValue(extendedData, "routeGroup");
    const routeOrderValue = Number(getExtendedDataValue(extendedData, "routeOrder"));
    const guidanceVisibleValue = getExtendedDataValue(extendedData, "guidanceVisible").toLowerCase();

    return {
      id: `${fileName}-path-${index}`,
      source: "uploaded-path",
      routeName: normalizeRouteName(routeName || fileName),
      fileName,
      name: directChildText(placemark, "name") || normalizeRouteName(routeName || fileName),
      description: directChildText(placemark, "description"),
      styleUrl: directChildText(placemark, "styleUrl"),
      routeGroup: routeGroupValue || null,
      routeOrder: Number.isFinite(routeOrderValue) ? routeOrderValue : null,
      guidanceVisible: guidanceVisibleValue === "true" || guidanceVisibleValue === "false"
        ? guidanceVisibleValue === "true"
        : null,
      simulationCorrections: getSimulationCorrectionsFromExtendedData(extendedData, routeName || fileName),
      rawCoordinates,
      coordinates,
    };
  }

  function buildUploadedObservationArea(fileName, routeName, placemark, polygonNode, index) {
    const coordinatesNode = polygonNode.getElementsByTagNameNS("*", "coordinates")[0];
    if (!coordinatesNode) {
      return null;
    }

    const coordinates = coordinatesNode.textContent
      .trim()
      .split(/\s+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [lng, lat] = item.split(",").map((value) => Number(value.trim()));
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          return null;
        }
        return { lat, lng };
      })
      .filter(Boolean);

    if (coordinates.length < 4) {
      return null;
    }

    const normalizedPoints = coordinates.filter((point, pointIndex, array) => (
      pointIndex < array.length - 1
        || point.lat !== array[0].lat
        || point.lng !== array[0].lng
    ));
    if (normalizedPoints.length < 3) {
      return null;
    }

    const extendedData = getExtendedData(placemark);
    const isObservationArea =
      getExtendedDataValue(extendedData, "observationArea") === "true"
      || normalizeRouteName(routeName) === normalizeRouteName("관찰 구역");
    if (!isObservationArea) {
      return null;
    }

    return normalizeObservationArea({
      id: `${fileName}-observation-area-${index}`,
      fileName,
      name: directChildText(placemark, "name") || `관찰 구역 ${index + 1}`,
      color: getExtendedDataValue(extendedData, "color") || "#2f8cff",
      hidden: getExtendedDataValue(extendedData, "hidden") === "true",
      points: normalizedPoints,
    });
  }

  function restoreRouteSettingsFromImportedKml(points, paths) {
    const routeMetaByName = new Map();
    [...(Array.isArray(points) ? points : []), ...(Array.isArray(paths) ? paths : [])].forEach((item) => {
      const routeName = normalizeRouteName(item?.routeName);
      if (!routeName) {
        return;
      }

      const current = routeMetaByName.get(routeName) || {};
      const next = { ...current };
      if (!next.routeGroup && routeGroups.some((group) => group.id === item?.routeGroup)) {
        next.routeGroup = item.routeGroup;
      }
      if (Number.isFinite(Number(item?.routeOrder)) && !Number.isFinite(Number(next.routeOrder))) {
        next.routeOrder = Number(item.routeOrder);
      }
      if (typeof item?.guidanceVisible === "boolean" && typeof next.guidanceVisible !== "boolean") {
        next.guidanceVisible = item.guidanceVisible;
      }
      if (hasSimulationCorrections(item?.simulationCorrections) && !hasSimulationCorrections(next.simulationCorrections)) {
        next.simulationCorrections = normalizeSimulationCorrections(item.simulationCorrections, routeName);
      }
      routeMetaByName.set(routeName, next);
    });

    routeMetaByName.forEach((meta, routeName) => {
      routeSettings[routeName] = {
        ...getRouteSetting(routeName),
        ...(meta.routeGroup ? { routeGroup: meta.routeGroup } : {}),
        ...(Number.isFinite(Number(meta.routeOrder)) ? { routeOrder: Number(meta.routeOrder) } : {}),
        ...(typeof meta.guidanceVisible === "boolean" ? { guidanceVisible: meta.guidanceVisible } : {}),
        ...(hasSimulationCorrections(meta.simulationCorrections)
          ? { simulationCorrections: normalizeSimulationCorrections(meta.simulationCorrections, routeName) }
          : {}),
      };
    });
  }

  function parseKml(text, filename) {
    const xml = new DOMParser().parseFromString(text, "application/xml");
    if (xml.getElementsByTagName("parsererror")[0]) {
      throw new Error(`${filename}: KML ?뚯떛 ?ㅽ뙣`);
    }

    let pointIndex = 0;
    let pathIndex = 0;
    let observationAreaIndex = 0;
    const points = [];
    const paths = [];
    const areas = [];
    let importedGroups = [];

    function walk(node, currentRouteName, depth) {
      const nodeName = node.localName;
      const directName = directChildText(node, "name");
      let nextRouteName = currentRouteName;

      if (nodeName === "Document" && !importedGroups.length) {
        const extendedData = directChildrenByTag(node, "ExtendedData")[0];
        if (extendedData) {
          const serializedGroups = getExtendedDataValue(getExtendedData(extendedData), "routeGroups");
          try {
            importedGroups = normalizeRouteGroups(JSON.parse(serializedGroups || "[]"));
          } catch {
            // Other KML features can still be imported if bundle metadata is malformed.
          }
        }
      }
      if (nodeName === "Folder") {
        nextRouteName = directName || currentRouteName || filename;
      } else if (!currentRouteName && nodeName === "Document" && depth > 0 && directName) {
        nextRouteName = directName;
      }

      directChildrenByTag(node, "Placemark").forEach((placemark) => {
        const polygonNodes = Array.from(placemark.getElementsByTagNameNS("*", "Polygon"));
        polygonNodes.forEach((polygonNode) => {
          const area = buildUploadedObservationArea(
            filename,
            nextRouteName || filename,
            placemark,
            polygonNode,
            observationAreaIndex
          );
          observationAreaIndex += 1;
          if (area) {
            areas.push(area);
          }
        });

        const pointNodes = Array.from(placemark.getElementsByTagNameNS("*", "Point"));
        pointNodes.forEach((pointNode) => {
          const point = buildUploadedPoint(
            filename,
            nextRouteName || filename,
            placemark,
            pointNode,
            pointIndex
          );
          pointIndex += 1;
          if (point) {
            points.push(point);
          }
        });

        const lineStringNodes = Array.from(placemark.getElementsByTagNameNS("*", "LineString"));
        lineStringNodes.forEach((lineStringNode) => {
          const path = buildUploadedPath(
            filename,
            nextRouteName || filename,
            placemark,
            lineStringNode,
            pathIndex
          );
          pathIndex += 1;
          if (path) {
            paths.push(path);
          }
        });
      });

      [...directChildrenByTag(node, "Document"), ...directChildrenByTag(node, "Folder")].forEach((child) => {
        walk(child, nextRouteName, depth + 1);
      });
    }

    walk(xml.documentElement, "", 0);
    return { points, paths, areas, routeGroups: importedGroups };
  }

  function stripKmlExtension(fileName) {
    return String(fileName || "").replace(/\.kml$/i, "");
  }

  function getUniqueImportedFileName(fileName, reservedNames = new Set()) {
    const normalizedFileName = String(fileName || "import.kml").trim() || "import.kml";
    const usedNames = new Set(
      uploadedFileSummaries
        .map((item) => String(item?.name || "").trim())
        .filter(Boolean)
        .concat(Array.from(reservedNames))
    );
    if (!usedNames.has(normalizedFileName)) {
      reservedNames.add(normalizedFileName);
      return normalizedFileName;
    }

    const extensionMatch = normalizedFileName.match(/(\.[^.]+)$/);
    const extension = extensionMatch ? extensionMatch[1] : "";
    const baseName = extension ? normalizedFileName.slice(0, -extension.length) : normalizedFileName;
    let index = 2;
    let candidate = `${baseName} (${index})${extension}`;
    while (usedNames.has(candidate)) {
      index += 1;
      candidate = `${baseName} (${index})${extension}`;
    }
    reservedNames.add(candidate);
    return candidate;
  }

  function buildUniqueRouteName(baseRouteName, fileName, usedRouteNames) {
    const normalizedBaseName = normalizeRouteName(baseRouteName);
    if (!usedRouteNames.has(normalizedBaseName)) {
      usedRouteNames.add(normalizedBaseName);
      return normalizedBaseName;
    }

    const fileLabel = stripKmlExtension(fileName);
    let candidate = normalizeRouteName(`${normalizedBaseName} (${fileLabel})`);
    let index = 2;
    while (usedRouteNames.has(candidate)) {
      candidate = normalizeRouteName(`${normalizedBaseName} (${fileLabel} ${index})`);
      index += 1;
    }
    usedRouteNames.add(candidate);
    return candidate;
  }

  function uniquifyImportedRouteNames(points, paths) {
    const importedItems = [...(Array.isArray(points) ? points : []), ...(Array.isArray(paths) ? paths : [])];
    const routeNames = [...new Set(importedItems.map((item) => normalizeRouteName(item.routeName)).filter(Boolean))];
    const currentRouteNames = new Set(getRoutes());
    const routeFiles = routeNames.reduce((filesByRoute, routeName) => {
      const files = new Set(
        importedItems
          .filter((item) => normalizeRouteName(item.routeName) === routeName)
          .map((item) => String(item.fileName || "").trim())
          .filter(Boolean)
      );
      filesByRoute.set(routeName, files);
      return filesByRoute;
    }, new Map());
    const usedRouteNames = new Set(currentRouteNames);
    const renameMap = new Map();

    routeNames.forEach((routeName) => {
      const conflictsWithCurrent = currentRouteNames.has(routeName);
      const conflictsWithinImport = (routeFiles.get(routeName)?.size || 0) > 1;
      if (!conflictsWithCurrent && !conflictsWithinImport) {
        usedRouteNames.add(routeName);
        return;
      }

      const itemsByFile = importedItems
        .filter((item) => normalizeRouteName(item.routeName) === routeName)
        .reduce((groups, item) => {
          const fileName = String(item.fileName || "").trim();
          if (!groups.has(fileName)) {
            groups.set(fileName, []);
          }
          groups.get(fileName).push(item);
          return groups;
        }, new Map());

      itemsByFile.forEach((items, fileName) => {
        const nextRouteName = buildUniqueRouteName(routeName, fileName, usedRouteNames);
        if (nextRouteName !== routeName) {
          renameMap.set(`${fileName}\n${routeName}`, nextRouteName);
        }
        items.forEach((item) => {
          item.routeName = nextRouteName;
          if (hasSimulationCorrections(item.simulationCorrections)) {
            item.simulationCorrections = normalizeSimulationCorrections(item.simulationCorrections, nextRouteName);
          }
        });
      });
    });

    return renameMap;
  }

  function renderFileList(filesSummary) {
    fileListEl.innerHTML = "";
    const points = getAllPoints().filter((point) => point.source === "uploaded");
    filesSummary.forEach((item) => {
      const filePoints = points.filter((point) => point.fileName === item.name);
      const guidancePointCount = filePoints.filter(isVirtualRoutingPoint).length;
      const stopCount = filePoints.length - guidancePointCount;
      const li = document.createElement("li");
      const nameBlock = document.createElement("div");
      nameBlock.className = "file-list-item-main";
      nameBlock.innerHTML = `<strong>${escapeHtml(item.name)}</strong><small>${stopCount}개 정류장${guidancePointCount ? ` / 경로유도점 ${guidancePointCount}개` : ""} / ${item.pathCount}개 경로 / ${Number(item.areaCount) || 0}개 구역</small>`;

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "file-list-remove";
      deleteButton.setAttribute("aria-label", `${item.name} 삭제`);
      deleteButton.title = `${item.name} 삭제`;
      deleteButton.textContent = "x";
      deleteButton.addEventListener("click", () => {
        removeUploadedFile(item.name);
      });

      li.appendChild(nameBlock);
      li.appendChild(deleteButton);
      fileListEl.appendChild(li);
    });
  }

  function removeUploadedFile(fileName) {
    const targetFileName = String(fileName || "").trim();
    if (!targetFileName) {
      return;
    }

    const summary = uploadedFileSummaries.find((item) => item.name === targetFileName);
    if (!summary) {
      return;
    }

    const confirmed = window.confirm(`"${targetFileName}" 파일을 불러온 목록에서 삭제하시겠습니까?`);
    if (!confirmed) {
      return;
    }

    pushUndoSnapshot();

    const removedPointIds = new Set(
      uploadedPoints
        .filter((point) => point.fileName === targetFileName)
        .map((point) => point.id)
    );
    const removedPathIds = new Set(
      uploadedPaths
        .filter((pathItem) => pathItem.fileName === targetFileName)
        .map((pathItem) => pathItem.id)
    );
    const removedRouteNames = new Set(
      uploadedPoints
        .filter((point) => point.fileName === targetFileName)
        .map((point) => normalizeRouteName(point.routeName))
        .concat(
          uploadedPaths
            .filter((pathItem) => pathItem.fileName === targetFileName)
            .map((pathItem) => normalizeRouteName(pathItem.routeName))
        )
        .filter(Boolean)
    );
    const removedAreaIds = new Set(
      observationAreas
        .filter((area) => area.fileName === targetFileName)
        .map((area) => area.id)
    );

    uploadedPoints = uploadedPoints.filter((point) => point.fileName !== targetFileName);
    uploadedPaths = uploadedPaths.filter((pathItem) => pathItem.fileName !== targetFileName);
    uploadedFileSummaries = uploadedFileSummaries.filter((item) => item.name !== targetFileName);
    observationAreas = observationAreas.filter((area) => area.fileName !== targetFileName);

    Object.keys(pointOverrides).forEach((pointId) => {
      if (removedPointIds.has(pointId)) {
        delete pointOverrides[pointId];
      }
    });
    Object.keys(pathOverrides).forEach((pathId) => {
      if (removedPathIds.has(pathId)) {
        delete pathOverrides[pathId];
      }
    });

    if (selectedPointId && removedPointIds.has(selectedPointId)) {
      selectedPointId = null;
    }
    if (selectedPathId && removedPathIds.has(selectedPathId)) {
      selectedPathId = null;
    }
    if (selectedObservationAreaId && removedAreaIds.has(selectedObservationAreaId)) {
      selectedObservationAreaId = null;
    }

    removedRouteNames.forEach((routeName) => {
      const routeStillExistsInUploads = uploadedPoints.some((point) => normalizeRouteName(point.routeName) === routeName)
        || uploadedPaths.some((pathItem) => normalizeRouteName(pathItem.routeName) === routeName);

      if (!routeStillExistsInUploads) {
        const removedCustomPointIds = new Set(
          customPoints
            .filter((point) => normalizeRouteName(point.routeName) === routeName)
            .map((point) => point.id)
        );
        const removedCustomPathIds = new Set(
          customPaths
            .filter((pathItem) => normalizeRouteName(pathItem.routeName) === routeName)
            .map((pathItem) => pathItem.id)
        );

        customPoints = customPoints.filter((point) => normalizeRouteName(point.routeName) !== routeName);
        customPaths = customPaths.filter((pathItem) => normalizeRouteName(pathItem.routeName) !== routeName);

        Object.keys(pointOverrides).forEach((pointId) => {
          if (removedCustomPointIds.has(pointId)) {
            delete pointOverrides[pointId];
          }
        });
        Object.keys(pathOverrides).forEach((pathId) => {
          if (removedCustomPathIds.has(pathId)) {
            delete pathOverrides[pathId];
          }
        });

        if (selectedPointId && removedCustomPointIds.has(selectedPointId)) {
          selectedPointId = null;
        }
        if (selectedPathId && removedCustomPathIds.has(selectedPathId)) {
          selectedPathId = null;
        }
      }

      const routeStillExists = getAllPoints().some((point) => point.routeName === routeName)
        || getAllPaths().some((pathItem) => pathItem.routeName === routeName);
      if (!routeStillExists) {
        delete routeSettings[routeName];
        highlightedRouteNames = highlightedRouteNames.filter((item) => item !== routeName);
        if (selectedRouteName === routeName) {
          selectedRouteName = null;
        }
      }
    });

    saveCustomPoints();
    saveCustomPaths();
    saveUploadedWorkspace();
    saveOverrides();
    savePathOverrides();
    saveRouteSettings();
    saveObservationAreas();
    fileCountEl.textContent = String(uploadedFileSummaries.length);
    renderFileList(uploadedFileSummaries);
    shouldFitMapToData = false;
    refreshUI();
    setStatus(`"${targetFileName}" 파일을 불러온 목록에서 제거했습니다.`, false);
  }

  function assignRoutesToGroup(routeNames, routeGroup) {
    let routeOrder = getNextRouteOrderForGroup(routeGroup);
    routeNames.forEach((routeName) => {
      routeSettings[routeName] = {
        ...getRouteSetting(routeName),
        routeGroup,
        routeOrder: routeOrder++,
      };
    });
  }

  function moveRouteToGroup(routeName) {
    const sourceId = getRouteSetting(routeName).routeGroup;
    const targets = routeGroups.filter((group) => group.id !== sourceId);
    if (!targets.length) {
      return;
    }
    const move = (targetId) => {
      pushUndoSnapshot();
      assignRoutesToGroup([routeName], targetId);
      saveRouteSettings();
      if (analysisActive && (activeAnalysisGroup === sourceId || activeAnalysisGroup === targetId)) {
        stopAnalysisView();
      } else {
        refreshUI();
      }
      setStatus(`"${routeName}" 노선을 "${getRouteGroupLabel(targetId)}" 묶음으로 옮겼습니다.`, false);
    };
    if (targets.length === 1) {
      move(targets[0].id);
      return;
    }
    openRouteGroupDialog({
      title: `"${routeName}" 노선 이동`,
      choices: targets,
      submitLabel: "이동",
      onSubmit: ({ firstId }) => move(firstId),
    });
  }

  function reorderRoutes(routeNames, sourceRouteName, targetRouteName) {
    const sourceIndex = routeNames.indexOf(sourceRouteName);
    const targetIndex = routeNames.indexOf(targetRouteName);
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
      return;
    }

    pushUndoSnapshot();
    const reordered = [...routeNames];
    const [movedRouteName] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, movedRouteName);

    const baseOrder = Date.now();
    reordered.forEach((routeName, index) => {
      routeSettings[routeName] = {
        ...getRouteSetting(routeName),
        routeOrder: baseOrder + index,
      };
    });
    saveRouteSettings();
    draggedRouteName = null;
    refreshUI();
  }

  function selectRouteFromList(routeName) {
    stopPathModes();
    hasClearedSelection = false;
    selectedRouteName = routeName;
    addHighlightedRoute(routeName);
    selectedPointId = null;
    selectedPathId = null;
    ensureSelectedPoint();
    stopRelocateMode();
    refreshUI();
  }

  function getNextRouteOrderForGroup(groupKey) {
    const groupRouteOrders = getRouteNamesByGroup(groupKey)
      .map((routeName) => Number(getRouteSetting(routeName).routeOrder))
      .filter((order) => Number.isFinite(order));
    const maxOrder = groupRouteOrders.length ? Math.max(...groupRouteOrders) : Date.now();
    return maxOrder + 1;
  }

  function ensureRouteCreationDialog() {
    if (routeCreationDialogEl) {
      return routeCreationDialogEl;
    }

    const backdrop = document.createElement("div");
    backdrop.id = "route-creation-dialog";
    backdrop.className = "modal-backdrop route-creation-dialog is-hidden";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.innerHTML = `
      <div class="modal-card route-creation-card" role="dialog" aria-modal="true" aria-labelledby="route-creation-title">
        <div class="modal-head">
          <h2 id="route-creation-title" class="section-title">노선 추가</h2>
          <button class="secondary-button route-creation-close" type="button">닫기</button>
        </div>
        <form id="route-creation-form" class="route-creation-form">
          <label class="field">
            <span>노선 이름</span>
            <input id="route-creation-name" type="text" placeholder="새 노선 이름" autocomplete="off">
          </label>
          <label class="field route-creation-color-field">
            <span>노선 색상</span>
            <input id="route-creation-color" type="color" value="#0f6cbd">
          </label>
          <div class="form-actions">
            <button class="primary-button" type="submit">생성하기</button>
            <button class="secondary-button route-creation-cancel" type="button">취소</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(backdrop);
    routeCreationDialogEl = backdrop;

    const formEl = backdrop.querySelector("#route-creation-form");
    const nameEl = backdrop.querySelector("#route-creation-name");
    const closeButtons = backdrop.querySelectorAll(".route-creation-close, .route-creation-cancel");
    closeButtons.forEach((button) => {
      button.addEventListener("click", closeRouteCreationDialog);
    });
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeRouteCreationDialog();
      }
    });
    formEl?.addEventListener("submit", (event) => {
      event.preventDefault();
      submitRouteCreation();
    });
    nameEl?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRouteCreationDialog();
      }
    });

    return routeCreationDialogEl;
  }

  function openRouteCreationDialog(groupKey) {
    routeCreationGroup = groupKey;
    const dialogEl = ensureRouteCreationDialog();
    const titleEl = dialogEl.querySelector("#route-creation-title");
    const nameEl = dialogEl.querySelector("#route-creation-name");
    const colorEl = dialogEl.querySelector("#route-creation-color");
    if (titleEl) {
      titleEl.textContent = `${getRouteGroupLabel(routeCreationGroup)} · 노선 추가`;
    }
    if (nameEl) {
      nameEl.value = "";
    }
    if (colorEl) {
      colorEl.value = colorFromRouteName(`${getRouteGroupLabel(routeCreationGroup)} ${getRoutes().length + 1}`);
    }
    dialogEl.classList.remove("is-hidden");
    dialogEl.setAttribute("aria-hidden", "false");
    window.setTimeout(() => nameEl?.focus(), 0);
  }

  function closeRouteCreationDialog() {
    if (!routeCreationDialogEl) {
      return;
    }
    routeCreationDialogEl.classList.add("is-hidden");
    routeCreationDialogEl.setAttribute("aria-hidden", "true");
  }

  function createEmptyRoute(routeName, color, groupKey) {
    const rawRouteName = String(routeName || "").trim();
    if (!rawRouteName) {
      throw new Error("노선 이름을 입력하세요.");
    }
    const normalizedRouteName = normalizeRouteName(rawRouteName);
    if (getRoutes().includes(normalizedRouteName)) {
      throw new Error("같은 이름의 노선이 이미 있습니다.");
    }

    pushUndoSnapshot();
    routeSettings[normalizedRouteName] = {
      ...getRouteSetting(normalizedRouteName),
      color: normalizeHexColor(color, colorFromRouteName(normalizedRouteName)),
      visible: true,
      deleted: false,
      createdRoute: true,
      routeGroup: groupKey,
      routeOrder: getNextRouteOrderForGroup(groupKey),
    };
    saveRouteSettings();
    selectedRouteName = normalizedRouteName;
    selectedPointId = null;
    selectedPathId = null;
    shouldFitMapToData = false;
    refreshUI();
    return normalizedRouteName;
  }

  function submitRouteCreation() {
    const dialogEl = ensureRouteCreationDialog();
    const nameEl = dialogEl.querySelector("#route-creation-name");
    const colorEl = dialogEl.querySelector("#route-creation-color");
    try {
      const routeName = createEmptyRoute(nameEl?.value, colorEl?.value, routeCreationGroup);
      closeRouteCreationDialog();
      setStatus(`"${routeName}" 노선을 생성했습니다. 정류장 추가로 노선에 정류장을 배치하세요.`, false);
    } catch (error) {
      setStatus(error.message || "노선을 생성하지 못했습니다.", true);
      nameEl?.focus();
    }
  }

  function ensureRouteColorDialog() {
    if (routeColorDialogEl) {
      return routeColorDialogEl;
    }

    const backdrop = document.createElement("div");
    backdrop.id = "route-color-dialog";
    backdrop.className = "modal-backdrop route-color-dialog is-hidden";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.innerHTML = `
      <div class="modal-card route-color-card" role="dialog" aria-modal="true" aria-labelledby="route-color-title">
        <div class="modal-head">
          <h2 id="route-color-title" class="section-title">노선 색상</h2>
          <button class="secondary-button route-color-close" type="button">닫기</button>
        </div>
        <form id="route-color-form" class="route-color-form">
          <label class="field route-color-picker-field">
            <span>색상</span>
            <input id="route-color-picker" type="color" value="#0f6cbd">
          </label>
          <div class="form-actions">
            <button class="primary-button" type="submit">적용</button>
            <button class="secondary-button route-color-cancel" type="button">취소</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(backdrop);
    routeColorDialogEl = backdrop;

    const formEl = backdrop.querySelector("#route-color-form");
    const closeButtons = backdrop.querySelectorAll(".route-color-close, .route-color-cancel");
    closeButtons.forEach((button) => {
      button.addEventListener("click", closeRouteColorDialog);
    });
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeRouteColorDialog();
      }
    });
    formEl?.addEventListener("submit", (event) => {
      event.preventDefault();
      applyRouteColorDialog();
    });

    return routeColorDialogEl;
  }

  function openRouteColorDialog(routeName) {
    const normalizedRouteName = normalizeRouteName(routeName);
    if (!getRoutes().includes(normalizedRouteName)) {
      setStatus("색상을 변경할 노선을 찾지 못했습니다.", true);
      return;
    }
    routeColorTargetName = normalizedRouteName;
    const dialogEl = ensureRouteColorDialog();
    const titleEl = dialogEl.querySelector("#route-color-title");
    const colorEl = dialogEl.querySelector("#route-color-picker");
    if (titleEl) {
      titleEl.textContent = `${normalizedRouteName} 색상`;
    }
    if (colorEl) {
      colorEl.value = getRouteSetting(normalizedRouteName).color;
    }
    dialogEl.classList.remove("is-hidden");
    dialogEl.setAttribute("aria-hidden", "false");
    window.setTimeout(() => colorEl?.focus(), 0);
  }

  function closeRouteColorDialog() {
    if (!routeColorDialogEl) {
      return;
    }
    routeColorDialogEl.classList.add("is-hidden");
    routeColorDialogEl.setAttribute("aria-hidden", "true");
    routeColorTargetName = null;
  }

  function applyRouteColorDialog() {
    if (!routeColorTargetName) {
      closeRouteColorDialog();
      return;
    }
    const dialogEl = ensureRouteColorDialog();
    const colorEl = dialogEl.querySelector("#route-color-picker");
    const nextColor = normalizeHexColor(colorEl?.value, getRouteSetting(routeColorTargetName).color);
    pushUndoSnapshot();
    routeSettings[routeColorTargetName] = {
      ...getRouteSetting(routeColorTargetName),
      color: nextColor,
    };
    saveRouteSettings();
    const changedRouteName = routeColorTargetName;
    closeRouteColorDialog();
    refreshUI();
    setStatus(`"${changedRouteName}" 노선 색상을 적용했습니다.`, false);
  }


  function renderRouteEntries(containerEl, routes, emptyMessage) {
    containerEl.innerHTML = "";

    if (!routes.length) {
      containerEl.innerHTML = `<div class="details-card empty"><p class="details-empty">${emptyMessage}</p></div>`;
      return;
    }

    routes.forEach((routeName) => {
      const setting = getRouteSetting(routeName);
      const isMergedRoute = isMergedRouteName(routeName);
      const row = document.createElement("div");
      row.className = "route-row";
      if (isMergedRoute) {
        row.classList.add("is-merged-route");
      }

      const button = document.createElement("div");
      button.className = "route-button";
      if (isMergedRoute) {
        button.classList.add("is-merged-route");
      }
      button.style.borderLeft = `6px solid ${setting.color}`;
      if (routeName === selectedRouteName) {
        button.classList.add("is-selected");
      }

      const routePaths = getAllPaths().filter((path) => path.routeName === routeName);
      const routePoints = getAllPoints().filter((point) => point.routeName === routeName);
      const pointCount = routePoints.filter((point) => !isVirtualRoutingPoint(point)).length;
      const guidancePointCount = routePoints.filter((point) => isVirtualRoutingPoint(point)).length;
      const pathCount = routePaths.length;
      const totalRouteDistanceMeters = routePaths.reduce(
        (sum, pathItem) =>
          sum + (Number(pathItem.totalDistanceMeters || pathItem.estimatedDistanceMeters) || calculatePathDistanceMeters(pathItem)),
        0
      );
      const hasDesignedRoute = getAllPaths().some(
        (pathItem) => pathItem.routeName === routeName && pathItem.designedRoute === true
      );
      const titleRow = document.createElement("div");
      titleRow.className = "route-title-row";
      const handleRouteSelect = () => selectRouteFromList(routeName);
      const titleText = document.createElement("span");
      titleText.className = "route-title-text";
      if (editingRouteName === routeName) {
        const renameInput = document.createElement("input");
        renameInput.type = "text";
        renameInput.className = "route-title-input";
        renameInput.value = routeName;
        renameInput.addEventListener("click", (event) => {
          event.stopPropagation();
        });
        const commitRename = () => {
          try {
            const renamed = renameRoute(routeName, renameInput.value);
            editingRouteName = null;
            refreshUI();
            if (renamed !== routeName) {
              setStatus(`노선명을 "${renamed}" 로 변경했습니다.`, false);
            }
          } catch (error) {
            editingRouteName = null;
            refreshUI();
            setStatus(error.message, true);
          }
        };
        renameInput.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            renameInput.blur();
          } else if (event.key === "Escape") {
            event.preventDefault();
            editingRouteName = null;
            refreshUI();
          }
        });
        renameInput.addEventListener("blur", commitRename, { once: true });
        titleText.appendChild(renameInput);
        window.setTimeout(() => {
          renameInput.focus();
          renameInput.select();
        }, 0);
      } else {
        titleText.textContent = routeName;
        titleText.title = "더블클릭해서 노선명 수정";
        titleText.tabIndex = 0;
        titleText.setAttribute("role", "button");
        titleText.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleRouteSelect();
          }
        });
        titleText.addEventListener("dblclick", (event) => {
          event.stopPropagation();
          editingRouteName = routeName;
          renderRouteList();
        });
      }
      titleRow.appendChild(titleText);
      if (hasDesignedRoute) {
        const badge = document.createElement("span");
        badge.className = "route-badge";
        badge.textContent = "설계";
        titleRow.appendChild(badge);
      }
      const inlineMoveButton = document.createElement("button");
      inlineMoveButton.type = "button";
      inlineMoveButton.className = "route-inline-action";
      if (isMergedRoute) {
        inlineMoveButton.classList.add("is-merged-route");
      }
      inlineMoveButton.textContent = "이동";
      inlineMoveButton.title = "다른 묶음으로 이동";
      inlineMoveButton.disabled = routeGroups.length < 2;
      inlineMoveButton.addEventListener("click", (event) => {
        event.stopPropagation();
        moveRouteToGroup(routeName);
      });

      const visibleLabel = document.createElement("label");
      visibleLabel.className = "route-toggle";
      visibleLabel.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      visibleLabel.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      const visibleInput = document.createElement("input");
      visibleInput.type = "checkbox";
      visibleInput.checked = setting.visible;
      visibleInput.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      visibleInput.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      visibleInput.addEventListener("change", (event) => {
        event.stopPropagation();
        pushUndoSnapshot();
        routeSettings[routeName] = {
          ...getRouteSetting(routeName),
          visible: event.target.checked,
        };
        saveRouteSettings();
        if (!event.target.checked && selectedRouteName === routeName) {
          selectedPointId = null;
        }
        refreshUI();
      });
      const visibleText = document.createElement("span");
      visibleText.textContent = "표시";
      visibleLabel.appendChild(visibleInput);
      visibleLabel.appendChild(visibleText);

      const guidanceLabel = document.createElement("label");
      guidanceLabel.className = "route-toggle route-guidance-toggle";
      guidanceLabel.title = "경로유도점 표시 여부";
      guidanceLabel.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      guidanceLabel.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      const guidanceInput = document.createElement("input");
      guidanceInput.type = "checkbox";
      guidanceInput.checked = setting.guidanceVisible;
      guidanceInput.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      guidanceInput.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      guidanceInput.addEventListener("change", (event) => {
        event.stopPropagation();
        setRouteGuidanceVisible(routeName, event.target.checked);
      });
      const guidanceText = document.createElement("span");
      guidanceText.textContent = "경로유도";
      guidanceLabel.appendChild(guidanceInput);
      guidanceLabel.appendChild(guidanceText);

      const routeVisibilityControls = document.createElement("div");
      routeVisibilityControls.className = "route-visibility-controls";
      routeVisibilityControls.appendChild(visibleLabel);
      routeVisibilityControls.appendChild(guidanceLabel);

      const routeActions = document.createElement("div");
      routeActions.className = "route-actions";
      routeActions.appendChild(inlineMoveButton);

      const colorInput = document.createElement("button");
      colorInput.type = "button";
      colorInput.className = "route-color-input";
      if (isMergedRoute) {
        colorInput.classList.add("is-merged-route");
      }
      colorInput.title = `${routeName} 색상`;
      colorInput.setAttribute("aria-label", `${routeName} 색상 변경`);
      colorInput.style.setProperty("--route-color", setting.color);
      colorInput.addEventListener("mousedown", (event) => {
        event.stopPropagation();
      });
      colorInput.addEventListener("click", (event) => {
        event.stopPropagation();
        openRouteColorDialog(routeName);
      });
      routeActions.appendChild(colorInput);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "route-delete-button";
      if (isMergedRoute) {
        deleteButton.classList.add("is-merged-route");
      }
      deleteButton.title = `${routeName} 삭제`;
      deleteButton.setAttribute("aria-label", `${routeName} 삭제`);
      deleteButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v8h-2V9zm4 0h2v8h-2V9zM7 9h2v8H7V9zm1 12a2 2 0 0 1-2-2V8h12v11a2 2 0 0 1-2 2H8z" fill="currentColor"/></svg>';
      deleteButton.addEventListener("click", (event) => {
        event.stopPropagation();
        handleDeleteRoute(routeName);
      });
      routeActions.appendChild(deleteButton);

      const controls = document.createElement("div");
      controls.className = "route-controls";
      controls.append(routeVisibilityControls, routeActions);

      const meta = document.createElement("div");
      meta.className = "route-meta";
      const stopSummary = document.createElement("span");
      stopSummary.textContent = `정류장 ${pointCount}개${guidancePointCount ? ` · 경로유도점 ${guidancePointCount}개` : ""}`;
      const pathSummary = document.createElement("span");
      pathSummary.textContent = `경로 ${pathCount}개 · 총 ${formatDistanceKm(totalRouteDistanceMeters)}km`;
      meta.append(stopSummary, pathSummary);

      button.appendChild(titleRow);
      button.appendChild(meta);
      button.appendChild(controls);
      button.addEventListener("click", handleRouteSelect);
      const handleRouteRowDragOver = (event) => {
        event.preventDefault();
        if (draggedRouteName && draggedRouteName !== routeName) {
          row.classList.add("is-drop-target");
        }
      };
      const handleRouteRowDragLeave = () => {
        row.classList.remove("is-drop-target");
      };
      const handleRouteRowDrop = (event) => {
        event.preventDefault();
        row.classList.remove("is-drop-target");
        const sourceRouteName = draggedRouteName || event.dataTransfer?.getData("text/plain");
        if (!sourceRouteName || sourceRouteName === routeName) {
          return;
        }
        reorderRoutes(routes, sourceRouteName, routeName);
      };
      const clearRouteDragState = () => {
        draggedRouteName = null;
        containerEl.querySelectorAll(".route-row").forEach((item) => {
          item.classList.remove("is-dragging", "is-drop-target");
        });
      };
      row.addEventListener("dragover", handleRouteRowDragOver);
      row.addEventListener("dragleave", handleRouteRowDragLeave);
      row.addEventListener("drop", handleRouteRowDrop);

      const dragHandle = document.createElement("button");
      dragHandle.type = "button";
      dragHandle.className = "route-drag-handle";
      dragHandle.draggable = true;
      dragHandle.title = "드래그해서 노선 순서 변경";
      dragHandle.setAttribute("aria-label", `${routeName} 순서 변경`);
      dragHandle.textContent = "≡";
      dragHandle.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      dragHandle.addEventListener("dragstart", (event) => {
        draggedRouteName = routeName;
        row.classList.add("is-dragging");
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", routeName);
        }
      });
      dragHandle.addEventListener("dragend", clearRouteDragState);

      titleRow.appendChild(dragHandle);
      row.appendChild(button);
      containerEl.appendChild(row);
    });
  }

  function createRouteGroupSection(groupId) {
    const section = routeGroupTemplateEl.content.firstElementChild.cloneNode(true);
    section.dataset.group = groupId;
    const list = section.querySelector(".route-list");
    list.id = groupId === "default" ? "route-list" : groupId === "merged" ? "merged-route-list" : `${groupId}-route-list`;

    const toggle = section.querySelector(".route-bundle-toggle-button");
    toggle.addEventListener("click", () => {
      setRouteGroupVisible(getRouteNamesByGroup(groupId), toggle.dataset.nextVisible === "true", getRouteGroupLabel(groupId));
    });
    section.querySelector(".route-list-title-edit").addEventListener("click", () => {
      editRouteGroup(routeGroups.find((group) => group.id === groupId));
    });
    section.querySelector(".route-bundle-delete").addEventListener("click", () => {
      deleteRouteGroup(routeGroups.find((group) => group.id === groupId));
    });
    const analyzeButton = section.querySelector(".list-analyze-button");
    analyzeButton.addEventListener("click", () => handleAnalyzeRouteGroup(groupId, analyzeButton));
    section.querySelector(".list-ridership-button").addEventListener("click", () => openRidershipAnalysisSettingsWindow(groupId));
    section.querySelector(".list-time-simulation-button").addEventListener("click", () => openRouteTimeSimulationSettingsWindow(groupId));
    section.querySelector(".route-add-button").addEventListener("click", () => openRouteCreationDialog(groupId));
    section.querySelector(".list-search-input").addEventListener("input", renderRouteList);
    return section;
  }

  function renderRouteList() {
    const routes = getRoutes();
    const groupRoutes = new Map(routeGroups.map(({ id }) => [id, []]));
    routes.forEach((routeName) => groupRoutes.get(getRouteSetting(routeName).routeGroup).push(routeName));

    const oldSections = new Map(Array.from(routeGroupsEl.children, (section) => [section.dataset.group, section]));
    oldSections.forEach((section, groupId) => {
      if (!groupRoutes.has(groupId)) {
        section.remove();
      }
    });
    routeGroups.forEach(({ id, name }, index) => {
      const section = oldSections.get(id) || createRouteGroupSection(id);
      if (routeGroupsEl.children[index] !== section) {
        routeGroupsEl.insertBefore(section, routeGroupsEl.children[index] || null);
      }
      section.querySelector(".section-title").textContent = name;
      const rename = section.querySelector(".route-list-title-edit");
      rename.setAttribute("aria-label", `${name} 묶음 이름 변경`);
      const remove = section.querySelector(".route-bundle-delete");
      remove.setAttribute("aria-label", `${name} 묶음 삭제`);
      remove.disabled = routeGroups.length < 2;
      remove.title = remove.disabled ? "노선 묶음은 최소 하나가 필요합니다." : "묶음 삭제";
      const names = groupRoutes.get(id);
      const query = normalizeSearchText(section.querySelector(".list-search-input").value);
      const visibleNames = query ? names.filter((routeName) => normalizeSearchText(routeName).includes(query)) : names;
      const toggle = section.querySelector(".route-bundle-toggle-button");
      const allVisible = names.length > 0 && names.every((routeName) => getRouteSetting(routeName).visible);
      toggle.disabled = !names.length;
      toggle.textContent = allVisible ? "노선 숨김" : "노선 표시";
      toggle.dataset.nextVisible = String(!allVisible);
      renderRouteEntries(section.querySelector(".route-list"), visibleNames, query ? "검색 결과가 없습니다." : "노선이 없습니다.");
    });
    updateAnalyzeButtonState();
  }

  function setAllRoutesVisible(visible) {
    const routes = getRoutes();
    if (!routes.length) {
      setStatus("표시를 변경할 노선이 없습니다.", true);
      return;
    }

    pushUndoSnapshot();
    routes.forEach((routeName) => {
      routeSettings[routeName] = {
        ...getRouteSetting(routeName),
        visible,
      };
    });

    saveRouteSettings();
    refreshUI();
    setStatus(visible ? "모든 노선을 표시합니다." : "모든 노선을 숨겼습니다.", false);
  }

  function setRouteGroupVisible(routeNames, visible, groupLabel) {
    if (!routeNames.length) {
      setStatus(`${groupLabel} 노선 목록이 없습니다.`, true);
      return;
    }

    pushUndoSnapshot();
    routeNames.forEach((routeName) => {
      routeSettings[routeName] = {
        ...getRouteSetting(routeName),
        visible,
      };
    });

    saveRouteSettings();
    refreshUI();
    setStatus(
      visible ? `${groupLabel} 노선 리스트를 표시 상태로 바꿉니다.` : `${groupLabel} 노선 리스트를 숨김 상태로 바꿉니다.`,
      false
    );
  }

  function setRouteGuidanceVisible(routeName, visible) {
    const normalizedRouteName = normalizeRouteName(routeName);
    if (!getRoutes().includes(normalizedRouteName)) {
      return;
    }

    pushUndoSnapshot();
    routeSettings[normalizedRouteName] = {
      ...getRouteSetting(normalizedRouteName),
      guidanceVisible: Boolean(visible),
    };
    saveRouteSettings();

    // 경로유도 표시를 켠 노선을 곧바로 경로유도점 편집 대상으로 삼습니다.
    // 카드의 체크박스만 눌러도 상단의 "경로유도점 추가"가 활성화되어야 하며,
    // 기존 선택 노선과 다른 노선을 켠 경우에도 포인트가 엉뚱한 노선에 추가되지 않게 합니다.
    if (visible) {
      stopRelocateMode();
      hasClearedSelection = false;
      selectedRouteName = normalizedRouteName;
      addHighlightedRoute(normalizedRouteName);
      selectedPointId = null;
      selectedPathId = null;
    }

    if (!visible && addPointMode && addPointModeKind === POINT_CREATION_KIND_GUIDANCE
      && selectedRouteName === normalizedRouteName) {
      setAddPointMode(false);
    }

    if (!visible && selectedPointId) {
      const selectedPoint = getPointById(selectedPointId);
      if (selectedPoint && isVirtualRoutingPoint(selectedPoint) && selectedPoint.routeName === normalizedRouteName) {
        selectedPointId = null;
      }
    }

    refreshUI();
    setStatus(
      visible
        ? `"${normalizedRouteName}" 노선의 경로유도점을 표시합니다.`
        : `"${normalizedRouteName}" 노선의 경로유도점을 숨겼습니다.`,
      false
    );
  }

  function updateVillageBusRouteSetting(partialVillageBusDesign) {
    if (!selectedRouteName) {
      return;
    }

    pushUndoSnapshot();
    const current = getRouteSetting(selectedRouteName);
    routeSettings[selectedRouteName] = {
      ...current,
      villageBusDesign: normalizeVillageBusDesignSettings({
        ...current.villageBusDesign,
        ...partialVillageBusDesign,
      }),
    };
    saveRouteSettings();
    renderVillageBusDesignPanel();
  }

  function getVillageBusDesignSummaryText(setting) {
    return `우선순위 ${setting.priority}, 차종 대형, 도로 이벤트 기본 반영으로 설계합니다.`;
  }

  function buildMergedPointName(pointA, pointB) {
    const nameA = String(pointA?.name || "").trim();
    const nameB = String(pointB?.name || "").trim();
    if (!nameA) {
      return nameB || "병합 정류장";
    }
    if (!nameB || nameA === nameB) {
      return nameA;
    }
    return `${nameA} · ${nameB}`;
  }

  function buildMergedExtendedData(sourcePoints) {
    const rows = [{ name: "병합 유형", value: "두 노선 병합 정류장" }];
    sourcePoints.forEach((point, index) => {
      rows.push({
        name: `원본 ${index + 1}`,
        value: `${point.routeName} / ${point.name}`,
      });
    });
    return rows;
  }

  function normalizeStopNameForMerge(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[()\-.,]/g, "")
      .replace(/정류장|정거장|버스정류소|버스정류장/g, "");
  }

  function stopNameSimilarity(pointA, pointB) {
    const nameA = normalizeStopNameForMerge(pointA?.name);
    const nameB = normalizeStopNameForMerge(pointB?.name);

    if (!nameA || !nameB) {
      return 0;
    }
    if (nameA === nameB) {
      return 1;
    }
    if (nameA.includes(nameB) || nameB.includes(nameA)) {
      return 0.8;
    }

    const tokensA = new Set(nameA.split(/[0-9]/).filter(Boolean));
    const tokensB = new Set(nameB.split(/[0-9]/).filter(Boolean));
    let overlap = 0;
    tokensA.forEach((token) => {
      if (tokensB.has(token)) {
        overlap += 1;
      }
    });
    return overlap > 0 ? overlap / Math.max(tokensA.size, tokensB.size, 1) : 0;
  }

  function buildStopMatchCandidates(pointsA, pointsB, maxDistanceMeters = 65) {
    const candidates = [];

    pointsA.forEach((pointA, indexA) => {
      pointsB.forEach((pointB, indexB) => {
        const distanceMeters = distanceInMeters(pointA, pointB);
        if (distanceMeters > maxDistanceMeters) {
          return;
        }

        const similarity = directionSimilarity(pointsA, indexA, pointsB, indexB);
        if (similarity < -0.2) {
          return;
        }

        const nameSimilarity = stopNameSimilarity(pointA, pointB);
        if (similarity < 0.15 && distanceMeters > 35 && nameSimilarity < 0.7) {
          return;
        }

        const distanceScore = Math.max(0, 1 - distanceMeters / maxDistanceMeters);
        const directionScore = Math.max(0, (similarity + 0.2) / 1.2);
        const score = distanceScore * 1.2 + directionScore * 1.35 + nameSimilarity * 0.8;

        if (score < 1.1) {
          return;
        }

        candidates.push({
          aIndex: indexA,
          bIndex: indexB,
          distanceMeters,
          similarity,
          nameSimilarity,
          score,
        });
      });
    });

    return candidates.sort((a, b) => a.aIndex - b.aIndex || a.bIndex - b.bIndex || b.score - a.score);
  }

  function findBestMonotonicMatchSequence(candidates) {
    if (!candidates.length) {
      return [];
    }

    const dp = candidates.map((candidate) => candidate.score);
    const prev = new Array(candidates.length).fill(-1);

    for (let index = 0; index < candidates.length; index += 1) {
      for (let previousIndex = 0; previousIndex < index; previousIndex += 1) {
        const previous = candidates[previousIndex];
        const current = candidates[index];
        if (previous.aIndex >= current.aIndex || previous.bIndex >= current.bIndex) {
          continue;
        }

        const deltaA = current.aIndex - previous.aIndex;
        const deltaB = current.bIndex - previous.bIndex;
        if (deltaA > 4 || deltaB > 4) {
          continue;
        }

        const continuityBonus = deltaA <= 2 && deltaB <= 2 ? 0.35 : 0.1;
        const nextScore = dp[previousIndex] + current.score + continuityBonus;
        if (nextScore > dp[index]) {
          dp[index] = nextScore;
          prev[index] = previousIndex;
        }
      }
    }

    let bestIndex = 0;
    for (let index = 1; index < dp.length; index += 1) {
      if (dp[index] > dp[bestIndex]) {
        bestIndex = index;
      }
    }

    const sequence = [];
    for (let index = bestIndex; index >= 0; index = prev[index]) {
      sequence.push(candidates[index]);
      if (prev[index] === -1) {
        break;
      }
    }
    return sequence.reverse();
  }

  function extractSharedCorridorGroups(sequence) {
    const groups = [];
    let currentGroup = [];

    sequence.forEach((match, index) => {
      const previous = sequence[index - 1];
      const isContinuous =
        previous &&
        match.aIndex > previous.aIndex &&
        match.bIndex > previous.bIndex &&
        match.aIndex - previous.aIndex <= 2 &&
        match.bIndex - previous.bIndex <= 2;

      if (!previous || isContinuous) {
        currentGroup.push(match);
      } else {
        groups.push(currentGroup);
        currentGroup = [match];
      }
    });

    if (currentGroup.length) {
      groups.push(currentGroup);
    }

    return groups.filter((group) => group.length >= 2);
  }

  function scoreCorridorGroup(group) {
    if (!group.length) {
      return 0;
    }

    const totalScore = group.reduce((sum, match) => sum + match.score, 0);
    return totalScore + group.length * 2;
  }

  function chooseBestCorridorGroup(groups) {
    if (!groups.length) {
      return [];
    }

    return groups.reduce((bestGroup, group) => (
      scoreCorridorGroup(group) > scoreCorridorGroup(bestGroup) ? group : bestGroup
    ), groups[0]);
  }

  function estimateTailCoverage(points) {
    if (!points.length) {
      return 0;
    }

    let coverage = points.length * 120;
    for (let index = 1; index < points.length; index += 1) {
      coverage += Math.min(500, distanceInMeters(points[index - 1], points[index]));
    }
    return coverage;
  }

  function buildSingleSourceEntries(points) {
    return points.map((point) => ({
      point,
      sourcePoints: [point],
    }));
  }

  function buildMergedCorridorEntries(backbonePoints, otherPoints, matches, useRouteAAsBackbone) {
    const matchByBackboneIndex = new Map(
      matches.map((match) => [useRouteAAsBackbone ? match.aIndex : match.bIndex, match])
    );
    const corridorStartIndex = useRouteAAsBackbone ? matches[0].aIndex : matches[0].bIndex;
    const corridorEndIndex = useRouteAAsBackbone ? matches[matches.length - 1].aIndex : matches[matches.length - 1].bIndex;
    const entries = [];

    for (let index = corridorStartIndex; index <= corridorEndIndex; index += 1) {
      const match = matchByBackboneIndex.get(index);
      if (match) {
        entries.push({
          point: backbonePoints[index],
          sourcePoints: useRouteAAsBackbone
            ? [backbonePoints[index], otherPoints[match.bIndex]]
            : [backbonePoints[index], otherPoints[match.aIndex]],
        });
      } else {
        entries.push({
          point: backbonePoints[index],
          sourcePoints: [backbonePoints[index]],
        });
      }
    }

    return entries;
  }

  function dedupeSequentialEntries(entries) {
    const deduped = [];

    entries.forEach((entry) => {
      const previous = deduped[deduped.length - 1];
      if (!previous) {
        deduped.push({
          point: entry.point,
          sourcePoints: [...entry.sourcePoints],
        });
        return;
      }

      const previousIds = previous.sourcePoints.map((point) => point.id).sort().join("|");
      const currentIds = entry.sourcePoints.map((point) => point.id).sort().join("|");
      if (previousIds === currentIds) {
        return;
      }

      deduped.push({
        point: entry.point,
        sourcePoints: [...entry.sourcePoints],
      });
    });

    return deduped;
  }

  function buildMergedPointEntries(routeNameA, routeNameB, pointsA, pointsB, matches) {
    if (!matches.length) {
      return [];
    }

    const useRouteAAsBackbone = pointsA.length >= pointsB.length;
    const backbonePoints = useRouteAAsBackbone ? pointsA : pointsB;
    const otherPoints = useRouteAAsBackbone ? pointsB : pointsA;
    const corridorStartBackbone = useRouteAAsBackbone ? matches[0].aIndex : matches[0].bIndex;
    const corridorEndBackbone = useRouteAAsBackbone ? matches[matches.length - 1].aIndex : matches[matches.length - 1].bIndex;
    const corridorStartOther = useRouteAAsBackbone ? matches[0].bIndex : matches[0].aIndex;
    const corridorEndOther = useRouteAAsBackbone ? matches[matches.length - 1].bIndex : matches[matches.length - 1].aIndex;

    const backbonePrefix = backbonePoints.slice(0, corridorStartBackbone);
    const backboneSuffix = backbonePoints.slice(corridorEndBackbone + 1);
    const otherPrefix = otherPoints.slice(0, corridorStartOther);
    const otherSuffix = otherPoints.slice(corridorEndOther + 1);

    const startTail = estimateTailCoverage(otherPrefix) > estimateTailCoverage(backbonePrefix) ? otherPrefix : backbonePrefix;
    const endTail = estimateTailCoverage(otherSuffix) > estimateTailCoverage(backboneSuffix) ? otherSuffix : backboneSuffix;
    const corridorEntries = buildMergedCorridorEntries(backbonePoints, otherPoints, matches, useRouteAAsBackbone);

    return dedupeSequentialEntries([
      ...buildSingleSourceEntries(startTail),
      ...corridorEntries,
      ...buildSingleSourceEntries(endTail),
    ]);
  }

  function compressMergedPointEntries(entries) {
    if (entries.length < 2) {
      return entries;
    }

    const compressed = [];

    entries.forEach((entry) => {
      const last = compressed[compressed.length - 1];
      if (!last) {
        compressed.push({
          point: entry.point,
          sourcePoints: [...entry.sourcePoints],
        });
        return;
      }

      const lastCenter = averagePoint(last.sourcePoints);
      const currentCenter = averagePoint(entry.sourcePoints);
      const shouldMerge =
        distanceInMeters(lastCenter, currentCenter) <= 85 &&
        (last.sourcePoints.length > 1 || entry.sourcePoints.length > 1 || stopNameSimilarity(last.point, entry.point) >= 0.6);

      if (shouldMerge) {
        const mergedSourcePoints = [...last.sourcePoints, ...entry.sourcePoints].filter(
          (point, index, array) => array.findIndex((item) => item.id === point.id) === index
        );
        last.sourcePoints = mergedSourcePoints;
        last.point = mergedSourcePoints[0];
        return;
      }

      compressed.push({
        point: entry.point,
        sourcePoints: [...entry.sourcePoints],
      });
    });

    return compressed;
  }

  function convertMergedEntriesToPoints(routeName, entries) {
    let createdOrderSeed = Date.now();
    return entries.map((entry) => {
      const representative = averagePoint(entry.sourcePoints);
      const primaryPoint = entry.sourcePoints[0] || entry.point;
      const pointName = entry.sourcePoints.length > 1
        ? entry.sourcePoints.slice(0, 2).reduce((name, point, index) => (
          index === 0 ? point.name : buildMergedPointName({ name }, point)
        ), "")
        : primaryPoint.name;

      const mergedPoint = {
        id: `custom-${createdOrderSeed}`,
        source: "custom",
        createdOrder: createdOrderSeed,
        routeName,
        fileName: "노선 병합",
        name: pointName || "병합 정류장",
        description: entry.sourcePoints.length > 1 ? "공통 구간 정류장을 통합한 병합 정류장" : `원본 노선 ${primaryPoint.routeName} 정류장`,
        address: primaryPoint.address || "",
        phoneNumber: primaryPoint.phoneNumber || "",
        styleUrl: primaryPoint.styleUrl || "",
        rawCoordinates: `${representative.lng},${representative.lat}`,
        lat: representative.lat,
        lng: representative.lng,
        altitude: null,
        extendedData: buildMergedExtendedData(entry.sourcePoints),
      };
      createdOrderSeed += 1;
      return mergedPoint;
    });
  }

  function buildSharedCorridorMatches(pointsA, pointsB) {
    const candidates = buildStopMatchCandidates(pointsA, pointsB);
    const sequence = findBestMonotonicMatchSequence(candidates);
    const groups = extractSharedCorridorGroups(sequence);
    return chooseBestCorridorGroup(groups);
  }

  function mergeOrderedRoutePoints(routeNameA, routeNameB, pointsA, pointsB, matches) {
    const entries = buildMergedPointEntries(routeNameA, routeNameB, pointsA, pointsB, matches);
    const compressedEntries = compressMergedPointEntries(entries);
    return convertMergedEntriesToPoints(`${routeNameA} + ${routeNameB} 병합`, compressedEntries);
  }

  function mergeSimpleRoutePoints(routeNameA, routeNameB, pointsA, pointsB) {
    const entries = [
      ...buildSingleSourceEntries(pointsA),
      ...buildSingleSourceEntries(pointsB),
    ];
    return convertMergedEntriesToPoints(`${routeNameA} + ${routeNameB} 병합`, entries);
  }

  function renderRouteMergePanel() {
    if (!routeMergePanelEl) {
      return;
    }

    const routes = getRoutes();
    ensureMergeRoutes();
    const canMerge = routes.length >= 2;
    routeMergePanelEl.classList.toggle("is-disabled", !canMerge);
    mergeRouteASelectEl.disabled = !canMerge;
    mergeRouteBSelectEl.disabled = !canMerge;
    mergeRoutesButtonEl.disabled = !canMerge || !mergeRouteAName || !mergeRouteBName || mergeRouteAName === mergeRouteBName;
    viewMergedRouteButtonEl.disabled = !latestMergedRouteName || !getRoutes().includes(latestMergedRouteName);

    mergeRouteASelectEl.innerHTML = "";
    mergeRouteBSelectEl.innerHTML = "";

    routes.forEach((routeName) => {
      const optionA = document.createElement("option");
      optionA.value = routeName;
      optionA.textContent = routeName;
      mergeRouteASelectEl.appendChild(optionA);

      const optionB = document.createElement("option");
      optionB.value = routeName;
      optionB.textContent = routeName;
      mergeRouteBSelectEl.appendChild(optionB);
    });

    if (mergeRouteAName) {
      mergeRouteASelectEl.value = mergeRouteAName;
    }
    if (mergeRouteBName) {
      mergeRouteBSelectEl.value = mergeRouteBName;
    }

    if (!canMerge) {
      routeMergeSummaryEl.textContent = "병합하려면 노선이 두 개 이상 필요합니다.";
      return;
    }

    if (simpleMergeCheckboxEl?.checked) {
      routeMergeSummaryEl.textContent = "단순병합은 두 노선의 정류장을 공통구간 판단 없이 순서대로 모두 합칩니다.";
      return;
    }

    routeMergeSummaryEl.textContent = latestMergedRouteName
      ? `최근 병합 결과는 "${latestMergedRouteName}" 이며, 선택 후 아래 노선 생성 메뉴를 바로 사용할 수 있습니다.`
      : "공통 주행 구간을 먼저 찾고, 연속된 중복 정류장만 대표 정류장으로 병합합니다.";
  }

  function handleMergeRoutes() {
    const routeNameA = normalizeRouteName(mergeRouteASelectEl.value);
    const routeNameB = normalizeRouteName(mergeRouteBSelectEl.value);

    if (!routeNameA || !routeNameB || routeNameA === routeNameB) {
      setStatus("병합할 서로 다른 두 노선을 선택하세요.", true);
      return;
    }

    const pointsA = getPointsInRoute(routeNameA);
    const pointsB = getPointsInRoute(routeNameB);

    if (pointsA.length < 2 || pointsB.length < 2) {
      setStatus("두 노선 모두 정류장이 2개 이상이어야 병합할 수 있습니다.", true);
      return;
    }

    const useSimpleMerge = simpleMergeCheckboxEl?.checked === true;
    const matches = useSimpleMerge ? [] : buildSharedCorridorMatches(pointsA, pointsB);
    const mergedRouteName = `${routeNameA} + ${routeNameB} 병합`;
    const mergedPoints = useSimpleMerge
      ? mergeSimpleRoutePoints(routeNameA, routeNameB, pointsA, pointsB)
      : mergeOrderedRoutePoints(routeNameA, routeNameB, pointsA, pointsB, matches);

    if (!useSimpleMerge && matches.length < 2) {
      setStatus("공통 주행 구간이 충분히 확인되지 않아 병합을 진행하지 않았습니다.", true);
      return;
    }

    pushUndoSnapshot();
    customPoints = customPoints.filter((point) => point.routeName !== mergedRouteName).concat(mergedPoints);
    customPaths = customPaths.filter((pathItem) => pathItem.routeName !== mergedRouteName);
    routeSettings[mergedRouteName] = {
      ...getRouteSetting(mergedRouteName),
      deleted: false,
      visible: true,
      routeGroup: routeGroups.find((group) => group.id === "merged")?.id || getRouteSetting(routeNameA).routeGroup,
    };
    saveCustomPoints();
    saveCustomPaths();
    saveRouteSettings();

    selectedRouteName = mergedRouteName;
    latestMergedRouteName = mergedRouteName;
    selectedPointId = mergedPoints[0]?.id || null;
    selectedPathId = null;
    mergeRouteAName = routeNameA;
    mergeRouteBName = routeNameB;
    refreshUI();
    setStatus(
      useSimpleMerge
        ? `"${routeNameA}" 과 "${routeNameB}" 를 단순병합해 두 노선의 정류장 ${mergedPoints.length}개를 모두 합쳤습니다.`
        : `"${routeNameA}" 과 "${routeNameB}" 를 병합해 공통 구간 ${matches.length}개 정류장을 통합하고 전체 정류장을 ${mergedPoints.length}개로 단순화했습니다.`,
      false
    );
  }

  function handleViewMergedRoute() {
    if (!latestMergedRouteName || !getRoutes().includes(latestMergedRouteName)) {
      setStatus("먼저 병합 결과를 생성하세요.", true);
      return;
    }

    selectedRouteName = latestMergedRouteName;
    selectedPointId = getPointsInRoute(latestMergedRouteName)[0]?.id || null;
    selectedPathId = null;
    refreshUI();
    setStatus(`"${latestMergedRouteName}" 병합 결과를 불러왔습니다. 아래 노선 생성 메뉴를 사용할 수 있습니다.`, false);
  }

  function renderVillageBusDesignPanel() {
    if (!villageBusRouteCaptionEl) {
      return;
    }

    const controlElements = [
      designVillageBusRouteButtonEl,
      resetVillageBusRouteButtonEl,
      villagePrioritySelectEl,
    ];

    if (!selectedRouteName) {
      if (villageBusDesignPanelEl) {
        villageBusDesignPanelEl.classList.add("is-disabled");
      }
      controlElements.forEach((element) => {
        if (element) {
          element.disabled = true;
        }
      });
      villageBusRouteCaptionEl.textContent = "설계된 정류장을 기반으로 최적의 경로를 설계합니다.";
      villageBusDesignSummaryEl.textContent = "설계된 정류장을 기반으로 최적의 경로를 설계합니다.";
      return;
    }

    if (villageBusDesignPanelEl) {
      villageBusDesignPanelEl.classList.remove("is-disabled");
    }
    controlElements.forEach((element) => {
      if (element) {
        element.disabled = false;
      }
    });
    const setting = getRouteSetting(selectedRouteName).villageBusDesign;
    villageBusRouteCaptionEl.textContent = "설계된 정류장을 기반으로 최적의 경로를 설계합니다.";
    villagePrioritySelectEl.value = setting.priority;
    villageBusDesignSummaryEl.textContent = "설계된 정류장을 기반으로 최적의 경로를 설계합니다.";
  }

  function buildCopiedPointSnapshot(point) {
    if (!point) {
      return null;
    }
    return cloneJson({
      routeName: point.routeName,
      name: point.name,
      fileName: point.fileName || "직접 추가",
      lat: Number(point.lat),
      lng: Number(point.lng),
      altitude: point.altitude ?? null,
      phoneNumber: point.phoneNumber || "",
      address: point.address || "",
      description: point.description || "",
      isVirtual: point.isVirtual === true,
      ridership: normalizeRidershipValue(point.ridership),
      extendedData: normalizeExtendedData(point.extendedData),
    });
  }

  function copyPointToClipboard(point) {
    const snapshot = buildCopiedPointSnapshot(point);
    if (!snapshot) {
      setStatus("복사할 정류장을 찾지 못했습니다.", true);
      return;
    }
    copiedPointSnapshot = snapshot;
    setStatus(`정류장 "${snapshot.name}" 을 복사했습니다. 붙여넣을 노선의 정류장 리스트에서 오른쪽 클릭하세요.`, false);
  }

  function canPasteCopiedPoint() {
    return Boolean(copiedPointSnapshot && selectedRouteName && getRoutes().includes(selectedRouteName));
  }

  function pasteCopiedPointToSelectedRoute() {
    if (!copiedPointSnapshot) {
      setStatus("복사된 정류장이 없습니다.", true);
      return;
    }
    if (!selectedRouteName || !getRoutes().includes(selectedRouteName)) {
      setStatus("붙여넣을 노선을 먼저 선택하세요.", true);
      return;
    }
    const lat = Number(copiedPointSnapshot.lat);
    const lng = Number(copiedPointSnapshot.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setStatus("복사된 정류장의 좌표가 올바르지 않습니다.", true);
      return;
    }

    const createdOrder = Date.now();
    const altitude = copiedPointSnapshot.altitude ?? null;
    const nextPoint = normalizeCustomPoint({
      ...copiedPointSnapshot,
      id: `custom-${createdOrder}`,
      source: "custom",
      routeName: selectedRouteName,
      fileName: copiedPointSnapshot.fileName || "직접 추가",
      lat,
      lng,
      altitude,
      createdOrder,
      rawCoordinates: altitude == null ? `${lng},${lat}` : `${lng},${lat},${altitude}`,
      extendedData: withVirtualExtendedData(
        withRidershipExtendedData(copiedPointSnapshot.extendedData, copiedPointSnapshot.ridership),
        copiedPointSnapshot.isVirtual === true
      ),
    });

    pushUndoSnapshot();
    customPoints = customPoints.concat([nextPoint]);
    saveCustomPoints();
    selectedPointId = nextPoint.id;
    selectedPathId = null;
    shouldFitMapToData = false;
    refreshUI();
    setStatus(`정류장 "${nextPoint.name}" 을 "${selectedRouteName}" 노선에 붙여넣었습니다.`, false);
  }

  function buildPointContextActions(point) {
    const actions = [];
    if (point) {
      actions.push(
        {
          label: "편집",
          onClick: () => {
            startPointEditForPoint(point);
          },
        },
        {
          label: "정류장 복사",
          onClick: () => {
            copyPointToClipboard(point);
          },
        }
      );
    }
    if (canPasteCopiedPoint()) {
      actions.push({
        label: "정류장 붙여넣기",
        onClick: pasteCopiedPointToSelectedRoute,
      });
    }
    if (point) {
      actions.push({
        label: "삭제",
        danger: true,
        onClick: () => {
          selectedPointId = point.id;
          handleDeletePoint();
        },
      });
    }
    return actions;
  }

  function showRoutePointListContextMenu(event, point = null) {
    event.preventDefault();
    event.stopPropagation();
    if (point) {
      selectedPointId = point.id;
      refreshUI();
    }
    const actions = buildPointContextActions(point);
    if (!actions.length) {
      setStatus("복사된 정류장이 없습니다.", true);
      return;
    }
    showPointListContextMenu(event.clientX, event.clientY, actions);
  }

  function renderRoutePointList() {
    routePointListEl.innerHTML = "";
    ensurePointListSearchInput();
    const query = normalizeSearchText(pointListSearchQuery);
    const points = getVisiblePointsInRoute(selectedRouteName)
      .filter((point) => !query || normalizeSearchText(point.name).includes(query));

    if (!selectedRouteName) {
      routePointListEl.innerHTML = '<div class="details-card empty"><p class="details-empty">노선을 먼저 선택하세요.</p></div>';
      return;
    }

    if (!points.length) {
      routePointListEl.innerHTML = isRouteGuidanceVisible(selectedRouteName)
        ? '<div class="details-card empty"><p class="details-empty">선택한 노선에는 정류장이나 경로유도점이 없습니다.</p></div>'
        : '<div class="details-card empty"><p class="details-empty">선택한 노선에는 표시할 정류장이 없습니다. 경로유도점은 노선 카드에서 경로유도를 체크하면 표시됩니다.</p></div>';
      return;
    }

    points.forEach((point, index) => {
      const isGuidancePoint = isVirtualRoutingPoint(point);
      const row = document.createElement("div");
      row.className = "point-row";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "point-item";
      button.draggable = true;
      button.dataset.pointId = point.id;
      if (isGuidancePoint) {
        button.classList.add("is-guidance-point");
      } else {
        button.style.borderLeft = `6px solid ${getRouteSetting(point.routeName).color}`;
      }
      if (point.id === selectedPointId) {
        button.classList.add("is-selected");
      }
      const titleRow = document.createElement("strong");
      const titleText = document.createElement("span");
      titleText.className = "route-title-text";
      if (editingPointId === point.id) {
        const renameInput = document.createElement("input");
        renameInput.type = "text";
        renameInput.className = "route-title-input";
        renameInput.value = point.name;
        renameInput.addEventListener("click", (event) => {
          event.stopPropagation();
        });
        const commitRename = () => {
          try {
            const renamed = renamePoint(point.id, renameInput.value);
            editingPointId = null;
            refreshUI();
            if (renamed !== point.name) {
              setStatus(`정류장명을 "${renamed}" 로 변경했습니다.`, false);
            }
          } catch (error) {
            editingPointId = null;
            refreshUI();
            setStatus(error.message, true);
          }
        };
        renameInput.addEventListener("keydown", (event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            renameInput.blur();
          } else if (event.key === "Escape") {
            event.preventDefault();
            editingPointId = null;
            refreshUI();
          }
        });
        renameInput.addEventListener("blur", commitRename, { once: true });
        titleText.appendChild(renameInput);
        window.setTimeout(() => {
          renameInput.focus();
          renameInput.select();
        }, 0);
      } else {
        titleText.textContent = `${index + 1}. ${point.name}`;
        titleText.title = isGuidancePoint ? "클릭해서 경로유도점 이름 수정" : "클릭해서 정류장명 수정";
        titleText.addEventListener("click", (event) => {
          event.stopPropagation();
          editingPointId = point.id;
          renderRoutePointList();
        });
      }
      titleRow.appendChild(titleText);
      button.appendChild(titleRow);
      const pointMeta = document.createElement("span");
      pointMeta.className = "point-meta";
      pointMeta.textContent =
        isGuidancePoint
          ? "경로유도점"
          : (normalizeRidershipValue(point.ridership) == null
            ? "탑승객 미입력"
            : `탑승객 ${formatRidershipValue(point.ridership)}명`);
      button.appendChild(pointMeta);
      button.addEventListener("click", () => selectPointById(point.id));
      button.addEventListener("contextmenu", (event) => {
        showRoutePointListContextMenu(event, point);
      });
      button.addEventListener("dragstart", (event) => {
        draggedRoutePointId = point.id;
        button.classList.add("is-dragging");
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", point.id);
        }
      });
      button.addEventListener("dragover", (event) => {
        event.preventDefault();
        if (draggedRoutePointId && draggedRoutePointId !== point.id) {
          button.classList.add("is-drop-target");
        }
      });
      button.addEventListener("dragleave", () => {
        button.classList.remove("is-drop-target");
      });
      button.addEventListener("dragend", () => {
        draggedRoutePointId = null;
        routePointListEl.querySelectorAll(".point-item").forEach((item) => {
          item.classList.remove("is-dragging", "is-drop-target");
        });
      });
      button.addEventListener("drop", (event) => {
        event.preventDefault();
        button.classList.remove("is-drop-target");
        const sourcePointId = draggedRoutePointId || event.dataTransfer?.getData("text/plain");
        if (!sourcePointId || sourcePointId === point.id) {
          return;
        }
        reorderPointsInRoute(selectedRouteName, sourcePointId, point.id);
      });

      const controls = document.createElement("div");
      controls.className = "point-controls";

      const orderInput = document.createElement("input");
      orderInput.type = "number";
      orderInput.min = "1";
      orderInput.max = String(points.length);
      orderInput.value = String(index + 1);
      orderInput.className = "point-order-input";
      orderInput.title = "이동할 순서를 입력하세요";
      orderInput.addEventListener("click", (event) => {
        event.stopPropagation();
      });
      orderInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          orderInput.blur();
        } else if (event.key === "Escape") {
          event.preventDefault();
          orderInput.value = String(index + 1);
          orderInput.blur();
        }
      });
      orderInput.addEventListener("blur", () => {
        const normalizedValue = String(
          Math.min(points.length, Math.max(1, Math.floor(Number(orderInput.value) || index + 1)))
        );
        orderInput.value = normalizedValue;
        movePointToRouteOrder(selectedRouteName, point.id, normalizedValue);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "point-delete-button";
      deleteButton.textContent = "삭제";
      deleteButton.addEventListener("click", (event) => {
        event.stopPropagation();
        selectedPointId = point.id;
        handleDeletePoint();
      });

      controls.appendChild(orderInput);
      controls.appendChild(deleteButton);
      row.appendChild(button);
      row.appendChild(controls);
      routePointListEl.appendChild(row);
    });
  }

  function reorderPointsInRoute(routeName, sourcePointId, targetPointId) {
    const points = getPointsInRoute(routeName);
    const sourceIndex = points.findIndex((point) => point.id === sourcePointId);
    const targetIndex = points.findIndex((point) => point.id === targetPointId);

    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
      return;
    }

    pushUndoSnapshot();
    const reordered = [...points];
    const [movedPoint] = reordered.splice(sourceIndex, 1);
    const insertIndex = sourceIndex < targetIndex ? targetIndex - 1 : targetIndex;
    reordered.splice(insertIndex, 0, movedPoint);
    saveRoutePointOrder(reordered);
    selectedPointId = movedPoint.id;
    draggedRoutePointId = null;
    refreshUI();
    setStatus(`"${routeName}" 노선의 정류장 순서를 변경했습니다.`, false);
  }

  function saveRoutePointOrder(points) {
    const createdOrderBase = Date.now();
    points.forEach((point, index) => {
      const createdOrder = createdOrderBase + index;
      if (point.source === "custom") {
        const customIndex = customPoints.findIndex((item) => item.id === point.id);
        if (customIndex >= 0) {
          customPoints[customIndex] = {
            ...customPoints[customIndex],
            createdOrder,
          };
        }
      } else {
        pointOverrides[point.id] = {
          ...(pointOverrides[point.id] || {}),
          createdOrder,
        };
      }
    });

    saveCustomPoints();
    saveOverrides();
  }

  function movePointToRouteOrder(routeName, pointId, nextOrder) {
    const points = getPointsInRoute(routeName);
    const sourceIndex = points.findIndex((point) => point.id === pointId);
    const parsedOrder = Number(nextOrder);

    if (sourceIndex < 0 || !Number.isFinite(parsedOrder)) {
      return;
    }

    const targetIndex = Math.min(points.length - 1, Math.max(0, Math.floor(parsedOrder) - 1));
    if (sourceIndex === targetIndex) {
      return;
    }

    const targetPoint = points[targetIndex];
    if (!targetPoint) {
      return;
    }

    reorderPointsInRoute(routeName, pointId, targetPoint.id);
  }

  function scrollSelectedPointRowIntoView() {
    if (!selectedPointId || !routePointListEl) {
      return;
    }

    const selectedRow = routePointListEl.querySelector(`.point-item[data-point-id="${selectedPointId}"]`);
    if (!selectedRow) {
      return;
    }

    selectedRow.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }

  function restoreWorkspaceFromStorage() {
    if (!uploadedPoints.length && !uploadedPaths.length && !customPoints.length && !customPaths.length && !observationAreas.length) {
      return;
    }

    fileCountEl.textContent = String(uploadedFileSummaries.length);
    renderFileList(uploadedFileSummaries);
    selectedRouteName = typeof savedUiState.selectedRouteName === "string" ? savedUiState.selectedRouteName : null;
    selectedPointId = typeof savedUiState.selectedPointId === "string" ? savedUiState.selectedPointId : null;
    selectedPathId = typeof savedUiState.selectedPathId === "string" ? savedUiState.selectedPathId : null;
    hasClearedSelection = !selectedRouteName && !selectedPointId && !selectedPathId;
    shouldFitMapToData = false;
  }

  function renderMoveRouteOptions() {
    const routes = getRoutes();
    moveRouteSelectEl.innerHTML = "";

    if (!selectedPointId || routes.length < 2) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = routes.length < 2 ? "이동 가능한 노선 없음" : "정류장을 선택하세요";
      moveRouteSelectEl.appendChild(option);
      moveRouteSelectEl.disabled = true;
      movePointButtonEl.disabled = true;
      return;
    }

    const currentPoint = getPointById(selectedPointId);
    const targetRoutes = routes.filter((routeName) => routeName !== currentPoint?.routeName);

    if (!targetRoutes.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "이동 가능한 노선 없음";
      moveRouteSelectEl.appendChild(option);
      moveRouteSelectEl.disabled = true;
      movePointButtonEl.disabled = true;
      return;
    }

    targetRoutes.forEach((routeName) => {
      const option = document.createElement("option");
      option.value = routeName;
      option.textContent = routeName;
      moveRouteSelectEl.appendChild(option);
    });

    moveRouteSelectEl.disabled = false;
    movePointButtonEl.disabled = false;
  }

  function renderFormRouteOptions(selectedValue) {
    const routes = getRoutes();
    formRouteSelectEl.innerHTML = "";

    routes.forEach((routeName) => {
      const option = document.createElement("option");
      option.value = routeName;
      option.textContent = routeName;
      formRouteSelectEl.appendChild(option);
    });

    const newOption = document.createElement("option");
    newOption.value = NEW_ROUTE_VALUE;
    newOption.textContent = "새 노선 추가";
    formRouteSelectEl.appendChild(newOption);

    if (selectedValue && routes.includes(selectedValue)) {
      formRouteSelectEl.value = selectedValue;
      newRouteFieldEl.classList.remove("is-visible");
      newRouteNameEl.value = "";
      return;
    }

    if (selectedValue && !routes.includes(selectedValue)) {
      formRouteSelectEl.value = NEW_ROUTE_VALUE;
      newRouteFieldEl.classList.add("is-visible");
      newRouteNameEl.value = selectedValue;
      return;
    }

    if (selectedRouteName && routes.includes(selectedRouteName)) {
      formRouteSelectEl.value = selectedRouteName;
      newRouteFieldEl.classList.remove("is-visible");
      newRouteNameEl.value = "";
      return;
    }

    if (routes.length) {
      formRouteSelectEl.value = routes[0];
      newRouteFieldEl.classList.remove("is-visible");
      newRouteNameEl.value = "";
      return;
    }

    formRouteSelectEl.value = NEW_ROUTE_VALUE;
    newRouteFieldEl.classList.add("is-visible");
    newRouteNameEl.value = "";
  }

  function getSelectedFormRouteName() {
    if (formRouteSelectEl.value === NEW_ROUTE_VALUE) {
      return normalizeRouteName(newRouteNameEl.value);
    }

    return normalizeRouteName(formRouteSelectEl.value);
  }

  function renderPathRouteOptions(selectedValue) {
    const routes = getRoutes();
    pathRouteSelectEl.innerHTML = "";

    routes.forEach((routeName) => {
      const option = document.createElement("option");
      option.value = routeName;
      option.textContent = routeName;
      pathRouteSelectEl.appendChild(option);
    });

    const newOption = document.createElement("option");
    newOption.value = NEW_ROUTE_VALUE;
    newOption.textContent = "새 노선 추가";
    pathRouteSelectEl.appendChild(newOption);

    if (selectedValue && routes.includes(selectedValue)) {
      pathRouteSelectEl.value = selectedValue;
      pathNewRouteFieldEl.classList.remove("is-visible");
      pathNewRouteNameEl.value = "";
      return;
    }

    if (selectedValue && !routes.includes(selectedValue)) {
      pathRouteSelectEl.value = NEW_ROUTE_VALUE;
      pathNewRouteFieldEl.classList.add("is-visible");
      pathNewRouteNameEl.value = selectedValue;
      return;
    }

    if (selectedRouteName && routes.includes(selectedRouteName)) {
      pathRouteSelectEl.value = selectedRouteName;
      pathNewRouteFieldEl.classList.remove("is-visible");
      pathNewRouteNameEl.value = "";
      return;
    }

    if (routes.length) {
      pathRouteSelectEl.value = routes[0];
      pathNewRouteFieldEl.classList.remove("is-visible");
      pathNewRouteNameEl.value = "";
      return;
    }

    pathRouteSelectEl.value = NEW_ROUTE_VALUE;
    pathNewRouteFieldEl.classList.add("is-visible");
    pathNewRouteNameEl.value = "";
  }

  function getSelectedPathRouteName() {
    if (pathRouteSelectEl.value === NEW_ROUTE_VALUE) {
      return normalizeRouteName(pathNewRouteNameEl.value);
    }

    return normalizeRouteName(pathRouteSelectEl.value);
  }

  function createMidpointCoordinate(start, end) {
    return {
      lat: Number(((start.lat + end.lat) / 2).toFixed(7)),
      lng: Number(((start.lng + end.lng) / 2).toFixed(7)),
      altitude:
        start.altitude == null || end.altitude == null
          ? null
          : Number((((start.altitude || 0) + (end.altitude || 0)) / 2).toFixed(2)),
    };
  }

  function expandMovedVertexWithMidpoints(coordinates, movedIndex) {
    const nextCoordinates = coordinates.map((coordinate) => ({ ...coordinate }));
    const movedCoordinate = nextCoordinates[movedIndex];

    if (!movedCoordinate) {
      return nextCoordinates;
    }

    if (movedIndex > 0) {
      const previousCoordinate = nextCoordinates[movedIndex - 1];
      nextCoordinates.splice(movedIndex, 0, createMidpointCoordinate(previousCoordinate, movedCoordinate));
    }

    const currentIndex = movedIndex > 0 ? movedIndex + 1 : movedIndex;
    if (currentIndex < nextCoordinates.length - 1) {
      const nextCoordinate = nextCoordinates[currentIndex + 1];
      nextCoordinates.splice(
        currentIndex + 1,
        0,
        createMidpointCoordinate(nextCoordinates[currentIndex], nextCoordinate)
      );
    }

    return nextCoordinates;
  }

  function parseHexColor(color) {
    const value = String(color || "").trim();
    const match = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!match) {
      return null;
    }
    const hex = match[1].length === 3
      ? match[1].split("").map((char) => char + char).join("")
      : match[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }

  function isRouteColorRedLike(color) {
    const rgb = parseHexColor(color);
    if (!rgb) {
      return false;
    }
    return rgb.r >= 170 && rgb.g <= 110 && rgb.b <= 110;
  }

  function createMarkerImage(color, isSelected, labelText = "", isMuted = false, isVirtual = false) {
    const size = isSelected ? 30 : 26;
    const stroke = isSelected ? "#1f1a14" : isMuted ? "#d8e2ee" : "#ffffff";
    const strokeWidth = isSelected ? 3 : 2;
    const radius = isSelected ? 11 : 10;
    const center = size / 2;
    const displayLabel = String(labelText || "").slice(0, 3);
    const virtualBadgeFill = isRouteColorRedLike(color) ? "#2563eb" : "#dc2626";
    const virtualBadgeRadius = isSelected ? 4.4 : 4;
    const virtualBadgeCx = isSelected ? size - 6 : size - 5;
    const virtualBadgeCy = isSelected ? 6 : 5;
    const virtualBadge = isVirtual ? `
        <circle cx="${virtualBadgeCx}" cy="${virtualBadgeCy}" r="${virtualBadgeRadius}" fill="${virtualBadgeFill}" stroke="#ffffff" stroke-width="1.5" />
        <text
          x="${virtualBadgeCx}"
          y="${virtualBadgeCy + 0.2}"
          text-anchor="middle"
          dominant-baseline="middle"
          font-family="Segoe UI, Noto Sans KR, sans-serif"
          font-size="${isSelected ? 6.6 : 6.2}"
          font-weight="800"
          fill="#ffffff"
        >V</text>` : "";
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <circle cx="${center}" cy="${center}" r="${radius}" fill="${color}" fill-opacity="${isMuted ? "0.76" : "1"}" stroke="${stroke}" stroke-width="${strokeWidth}" />
        <text
          x="${center}"
          y="${center + 1}"
          text-anchor="middle"
          dominant-baseline="middle"
          font-family="Segoe UI, Noto Sans KR, sans-serif"
          font-size="${displayLabel.length >= 3 ? 9 : 11}"
          font-weight="700"
          fill="#ffffff"
        >${escapeHtml(displayLabel)}</text>
        ${virtualBadge}
      </svg>
    `.trim();

    return new window.kakao.maps.MarkerImage(
      `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
      new window.kakao.maps.Size(size, size),
      { offset: new window.kakao.maps.Point(center, center) }
    );
  }

  function createVertexMarkerImage(color, kind, isSelected) {
    const size = isSelected ? 20 : 16;
    const center = size / 2;
    const fill = kind === "start" ? "#16a34a" : kind === "end" ? "#dc2626" : color;
    const stroke = isSelected ? "#111827" : "#ffffff";
    const strokeWidth = isSelected ? 3 : 2;
    const shape =
      kind === "middle"
        ? `<rect x="${isSelected ? 3 : 2}" y="${isSelected ? 3 : 2}" width="${isSelected ? 14 : 12}" height="${isSelected ? 14 : 12}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`
        : `<circle cx="${center}" cy="${center}" r="${isSelected ? 7 : 6}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" />`;
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        ${shape}
      </svg>
    `.trim();

    return new window.kakao.maps.MarkerImage(
      `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
      new window.kakao.maps.Size(size, size),
      { offset: new window.kakao.maps.Point(center, center) }
    );
  }

  function showPathContextMenu(position, actions) {
    hidePathContextMenu();

    const wrapper = document.createElement("div");
    wrapper.className = "path-context-menu";
    const stopMenuEvent = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (window.kakao && window.kakao.maps && window.kakao.maps.event) {
        window.kakao.maps.event.preventMap();
      }
    };

    ["mousedown", "mouseup", "click", "dblclick", "contextmenu"].forEach((eventName) => {
      wrapper.addEventListener(eventName, stopMenuEvent);
    });

    actions.forEach((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `path-context-button${action.danger ? " danger" : ""}`;
      button.textContent = action.label;
      button.addEventListener("click", (event) => {
        stopMenuEvent(event);
        hidePathContextMenu();
        action.onClick();
      });
      wrapper.appendChild(button);
    });

    pathContextMenuOverlay = new window.kakao.maps.CustomOverlay({
      map,
      position,
      content: wrapper,
      xAnchor: 0.1,
      yAnchor: 1.2,
      zIndex: 100,
    });
  }

  function showPointListContextMenu(clientX, clientY, actions) {
    hidePointListContextMenu();

    const wrapper = document.createElement("div");
    wrapper.className = "point-list-context-menu";
    wrapper.style.left = `${clientX}px`;
    wrapper.style.top = `${clientY}px`;

    const stopMenuEvent = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };

    ["mousedown", "mouseup", "click", "dblclick", "contextmenu"].forEach((eventName) => {
      wrapper.addEventListener(eventName, stopMenuEvent);
    });

    actions.forEach((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `point-list-context-button${action.danger ? " danger" : ""}`;
      button.textContent = action.label;
      button.addEventListener("click", (event) => {
        stopMenuEvent(event);
        hidePointListContextMenu();
        action.onClick();
      });
      wrapper.appendChild(button);
    });

    document.body.appendChild(wrapper);
    pointListContextMenuEl = wrapper;

    const rect = wrapper.getBoundingClientRect();
    const nextLeft = Math.min(clientX, window.innerWidth - rect.width - 12);
    const nextTop = Math.min(clientY, window.innerHeight - rect.height - 12);
    wrapper.style.left = `${Math.max(12, nextLeft)}px`;
    wrapper.style.top = `${Math.max(12, nextTop)}px`;
  }

  function syncPathPreview() {
    clearPathEditorOverlay();
    if (!mapReady || workingPathCoordinates.length === 0) {
      return;
    }

    const routeName = selectedRouteName || getSelectedPathRouteName();
    const routeSetting = getRouteSetting(routeName);
    const linePath = workingPathCoordinates.map(
      (coordinate) => new window.kakao.maps.LatLng(coordinate.lat, coordinate.lng)
    );

    pathPreviewPolyline = new window.kakao.maps.Polyline({
      map,
      path: linePath,
      strokeWeight: 6,
      strokeColor: routeSetting.color,
      strokeOpacity: 0.95,
      strokeStyle: "solid",
      endArrow: true,
    });
    if (drawPathMode) {
      workingPathCoordinates.forEach((coordinate, index) => {
        const isFirst = index === 0;
        const isLast = index === workingPathCoordinates.length - 1;
        const marker = new window.kakao.maps.Marker({
          map,
          position: new window.kakao.maps.LatLng(coordinate.lat, coordinate.lng),
          draggable: false,
          image: createVertexMarkerImage(
            routeSetting.color,
            isFirst ? "start" : isLast ? "end" : "middle",
            false
          ),
          zIndex: 30,
        });

        window.kakao.maps.event.addListener(marker, "click", () => {
          if (isLast && workingPathCoordinates.length >= 2) {
            handlePathFormSubmit();
            return;
          }

          setStatus("마지막 점을 다시 클릭하면 경로를 저장하고 경로 추가 모드를 종료합니다.", false);
        });

        window.kakao.maps.event.addListener(marker, "rightclick", () => {
          showPathContextMenu(marker.getPosition(), [
            {
              label: "점 삭제",
              danger: true,
              onClick: () => {
                deleteWorkingPathVertex(index);
              },
            },
            {
              label: "경로 삭제",
              danger: true,
              onClick: () => {
                discardWorkingPath();
              },
            },
          ]);
        });

        pathVertexMarkers.push(marker);
      });
      return;
    }

    if (!editPathMode) {
      return;
    }

    workingPathCoordinates.forEach((coordinate, index) => {
      const isFirst = index === 0;
      const isLast = index === workingPathCoordinates.length - 1;
      const isSelectedVertex = index === selectedPathVertexIndex;
      const marker = new window.kakao.maps.Marker({
        map,
        position: new window.kakao.maps.LatLng(coordinate.lat, coordinate.lng),
        draggable: true,
        image: createVertexMarkerImage(
          routeSetting.color,
          isFirst ? "start" : isLast ? "end" : "middle",
          isSelectedVertex
        ),
        zIndex: 30,
      });

      const updateDraggedVertex = (mouseEvent) => {
        workingPathCoordinates[index] = {
          ...workingPathCoordinates[index],
          lat: Number(mouseEvent.latLng.getLat().toFixed(7)),
          lng: Number(mouseEvent.latLng.getLng().toFixed(7)),
        };
        syncPathPreview();
      };

      window.kakao.maps.event.addListener(marker, "drag", updateDraggedVertex);
      window.kakao.maps.event.addListener(marker, "dragend", updateDraggedVertex);

      window.kakao.maps.event.addListener(marker, "click", () => {
        if (isLast) {
          if (pathExtendMode) {
            pathExtendMode = false;
            syncPathPreview();
            updatePathEditorUi();
            setStatus("경로 연장을 마쳤습니다. 상단의 경로 저장을 눌러 수정 내용을 저장하세요.", false);
            return;
          }
          pathExtendMode = !pathExtendMode;
          selectedPathVertexIndex = null;
          syncPathPreview();
          updatePathEditorUi();
          setStatus(
            pathExtendMode
              ? "경로 연장 모드를 시작했습니다. 지도 클릭으로 점을 계속 추가하고, 빨간 끝점을 다시 클릭하면 연장 모드를 종료합니다."
              : "경로 연장 모드를 종료했습니다.",
            false
          );
          return;
        }

        selectedPathVertexIndex = index;
        pathExtendMode = false;
        syncPathPreview();
        updatePathEditorUi();
        setStatus("점을 선택했습니다. 지도에서 새 위치를 클릭하면 점이 이동합니다.", false);
      });

      window.kakao.maps.event.addListener(marker, "rightclick", () => {
        showPathContextMenu(marker.getPosition(), [
          {
            label: "점 삭제",
            danger: true,
            onClick: () => {
              deleteWorkingPathVertex(index);
            },
          },
          {
            label: "경로 삭제",
            danger: true,
            onClick: () => {
              handleDeletePath();
            },
          },
        ]);
      });

      pathVertexMarkers.push(marker);
    });
  }

  function deleteWorkingPathVertex(index) {
    if (!Number.isInteger(index) || index < 0 || index >= workingPathCoordinates.length) {
      return;
    }
    if (workingPathCoordinates.length <= 2) {
      setStatus("경로에는 최소 2개 좌표가 필요합니다.", true);
      return;
    }

    const indexesToDelete = new Set([index]);
    if (index === 0) {
      if (index + 1 < workingPathCoordinates.length) {
        indexesToDelete.add(index + 1);
      }
      if (index + 2 < workingPathCoordinates.length) {
        indexesToDelete.add(index + 2);
      }
    } else if (index === workingPathCoordinates.length - 1) {
      indexesToDelete.add(index - 1);
      if (index - 2 >= 0) {
        indexesToDelete.add(index - 2);
      }
    } else {
      indexesToDelete.add(index - 1);
      indexesToDelete.add(index + 1);
    }
    const nextCoordinates = workingPathCoordinates.filter((_, coordinateIndex) => !indexesToDelete.has(coordinateIndex));
    if (nextCoordinates.length < 2) {
      setStatus("선택한 점과 양옆 선분을 함께 삭제하면 경로 좌표가 2개 미만이 됩니다.", true);
      return;
    }

    pushUndoSnapshot();
    workingPathCoordinates = nextCoordinates;
    selectedPathVertexIndex = null;
    pathExtendMode = false;
    syncPathPreview();
    updatePathEditorUi();
    setStatus("선택한 점과 양옆에 연결된 경로 선분을 삭제했습니다.", false);
  }

  function discardWorkingPath() {
    const confirmed = window.confirm("현재 경로를 삭제하시겠습니까?");
    if (!confirmed) {
      return;
    }

    if (selectedPathId && getPathById(selectedPathId)) {
      handleDeletePath();
      return;
    }

    pushUndoSnapshot();
    stopPathModes();
    refreshUI();
    setStatus("작성 중인 경로를 삭제했습니다.", false);
  }

  function updatePathEditorUi() {
    const hasSelectedPath = Boolean(getPathById(selectedPathId));
    const selectedPath = getPathById(selectedPathId);
    const canSaveDesignedPath = Boolean(selectedPath && selectedPath.designedRoute === true);
    const drawing = drawPathMode;
    const editing = editPathMode;
    const pathEditingActive = drawing || editing;

    startPathDrawButtonEl.classList.toggle("is-active", drawing);
    startPathEditButtonEl.classList.toggle("is-active", editing);
    startPathEditButtonEl.textContent = editing ? "경로 저장" : "경로 수정";
    finishPathButtonEl.disabled = !(
      canSaveDesignedPath || ((drawing || editing) && workingPathCoordinates.length >= 2)
    );
    if (saveDesignedPathButtonEl) {
      saveDesignedPathButtonEl.disabled = !canSaveDesignedPath;
    }
    cancelPathButtonEl.disabled = !(drawing || editing);
    deletePathButtonEl.disabled = !hasSelectedPath;
    addPointButtonEl.disabled = pathEditingActive;
    if (addGuidancePointButtonEl) {
      addGuidancePointButtonEl.disabled = pathEditingActive
        || !selectedRouteName
        || !getRoutes().includes(selectedRouteName)
        || !isRouteGuidanceVisible(selectedRouteName);
    }
    resetPointButtonEl.disabled = pathEditingActive;
    movePointButtonEl.disabled = pathEditingActive || movePointButtonEl.disabled;
    deletePointButtonEl.disabled = pathEditingActive || !getPointById(selectedPointId);

    Array.from(pointFormEl.elements).forEach((element) => {
      if (element === deletePointButtonEl || element === resetPointButtonEl) {
        element.disabled = pathEditingActive || element.disabled;
        return;
      }

      if (element === movePointButtonEl) {
        return;
      }

      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement || element instanceof HTMLButtonElement) {
        if (element.id !== "delete-point-button" && element.id !== "reset-point-button" && element.id !== "move-point-button") {
          element.disabled = pathEditingActive;
        }
      }
    });

    if (drawing) {
      pathEditorHelpEl.textContent = "지도를 클릭해 경로 점을 추가합니다. 마지막 점을 다시 클릭하면 현재 경로가 저장되고 추가 모드가 종료됩니다.";
    } else if (editing) {
      pathEditorHelpEl.textContent = pathExtendMode
        ? "경로 연장 중입니다. 지도 클릭으로 점을 추가하고, 상단의 경로 저장을 누르면 저장 후 편집이 종료됩니다. Esc는 편집 취소입니다."
        : "점을 드래그하거나 선택한 뒤 지도에서 새 위치를 클릭해 이동합니다. 상단의 경로 저장을 누르면 저장 후 편집이 종료됩니다. Esc는 편집 취소입니다.";
    } else if (canSaveDesignedPath) {
      pathEditorHelpEl.textContent = "설계 노선이 선택되어 있습니다. 경로 저장을 누르면 현재 설계 라인을 그대로 일반 경로로 저장합니다.";
    } else {
      pathEditorHelpEl.textContent = "노선을 선택한 뒤 새 경로를 그리거나 기존 경로의 점을 드래그해 수정합니다.";
    }
  }

  function saveDesignedPathAsRegularPath() {
    const selectedPath = getPathById(selectedPathId);
    if (!selectedPath || selectedPath.designedRoute !== true) {
      throw new Error("저장할 설계 노선을 먼저 선택하세요.");
    }

    pushUndoSnapshot();

    const updatedPath = {
      ...selectedPath,
      routeName: getSelectedPathRouteName(),
      name: pathFormEls.name.value.trim() || selectedPath.name || "이름 없는 경로",
      description: pathFormEls.description.value.trim(),
      designedRoute: false,
    };

    if (selectedPath.source === "custom-path") {
      const index = customPaths.findIndex((pathItem) => pathItem.id === selectedPath.id);
      if (index >= 0) {
        customPaths[index] = updatedPath;
        saveCustomPaths();
      }
    } else {
      pathOverrides[selectedPath.id] = {
        ...(pathOverrides[selectedPath.id] || {}),
        routeName: updatedPath.routeName,
        name: updatedPath.name,
        description: updatedPath.description,
        coordinates: updatedPath.coordinates,
        rawCoordinates: updatedPath.rawCoordinates,
        designedRoute: false,
      };
      savePathOverrides();
    }

    selectedRouteName = updatedPath.routeName;
    selectedPathId = updatedPath.id;
    fillPathForm(updatedPath);
    refreshUI();
    setStatus(`설계 노선 "${updatedPath.name}" 을 현재 라인 그대로 일반 경로로 저장했습니다.`, false);
    return updatedPath;
  }

  function startPathDrawMode() {
    if (!selectedRouteName) {
      setStatus("경로를 그리기 전에 노선을 먼저 선택하세요.", true);
      return;
    }

    const selectedPath = getPathById(selectedPathId);
    if (selectedPath && selectedPath.designedRoute === true) {
      stopRelocateMode();
      convertDesignedPathToEditablePath(selectedPath);
      return;
    }

    stopObservationAreaDrawMode();
    stopRelocateMode();
    selectedPointId = null;
    selectedPathId = null;
    drawPathMode = true;
    editPathMode = false;
    pathExtendMode = false;
    workingPathCoordinates = [];
    fillPathForm(null);
    updatePathEditorUi();
    syncPathPreview();
    setStatus(`새 경로 그리기 모드입니다. 현재 노선은 ${selectedRouteName}입니다. 지도에서 점을 클릭하세요.`, false);
  }

  function handlePathEditButtonClick() {
    if (editPathMode) {
      return handlePathFormSubmit();
    }
    startPathEditMode();
  }

  function startPathEditMode() {
    const selectedPath = getPathById(selectedPathId)
      || (selectedRouteName
        ? getAllPaths().find((pathItem) => pathItem.routeName === selectedRouteName)
        : null);
    if (!selectedPath) {
      setStatus("편집할 경로를 먼저 선택하세요.", true);
      return;
    }

    stopObservationAreaDrawMode();
    stopRelocateMode();
    selectedPointId = null;
    drawPathMode = false;
    editPathMode = true;
    pathExtendMode = false;
    selectedPathVertexIndex = null;
    selectedPathId = selectedPath.id;
    selectedRouteName = selectedPath.routeName;
    workingPathCoordinates = selectedPath.coordinates.map((coordinate) => ({ ...coordinate }));
    fillPathForm(selectedPath);
    renderPoints();
    updatePathEditorUi();
    syncPathPreview();
    setStatus("경로 편집 모드입니다. 점을 이동하거나 삭제한 뒤 상단의 경로 저장을 누르세요. 취소는 Esc입니다.", false);
  }

  function clearCountedStopOverlay() {
    if (!countedStopOverlay) return;
    countedStopOverlay.infoWindow.close();
    countedStopOverlay.marker.setMap(null);
    countedStopOverlay = null;
  }

  function showCountedStopOnMap(station) {
    if (!mapReady || !Number.isFinite(station?.lat) || !Number.isFinite(station?.lng)) return false;
    clearCountedStopOverlay();

    const maps = window.kakao.maps;
    const position = new maps.LatLng(station.lat, station.lng);
    const name = station.name || `정류장 ID ${station.id}`;
    const marker = new maps.Marker({ map, position, title: name, clickable: true, zIndex: 60 });
    const label = document.createElement("div");
    label.className = "counted-stop-map-label";
    const title = document.createElement("strong");
    title.textContent = name;
    const detail = document.createElement("span");
    detail.textContent = ["집계 정류장", station.arsNo ? `ARS ${station.arsNo}` : "", `${Math.round(station.distanceMeters)}m`]
      .filter(Boolean).join(" · ");
    label.append(title, detail);
    const infoWindow = new maps.InfoWindow({
      content: label, removable: true, disableAutoPan: true, zIndex: 61,
    });
    countedStopOverlay = { marker, infoWindow };
    maps.event.addListener(marker, "click", () => infoWindow.open(map, marker));
    map.panTo(position);
    infoWindow.open(map, marker);
    return true;
  }

  function renderStopEvidence(container, point) {
    const radiusSelect = container.querySelector("select");
    const populationLabel = container.querySelector(".stop-evidence-population-label");
    const populationValue = container.querySelector(".stop-evidence-population");
    const traffic = container.querySelector(".stop-evidence-ridership");
    const boardingValue = container.querySelector(".stop-evidence-boarding");
    const alightingValue = container.querySelector(".stop-evidence-alighting");
    const status = container.querySelector(".stop-evidence-status");
    const stationList = container.querySelector(".stop-evidence-stations");
    const stationRows = stationList.querySelector("tbody");
    const dailyFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
    let version = 0;
    let stations = [];
    let selectedStationButton = null;

    stationRows.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-station-index]");
      if (!button || !showCountedStopOnMap(stations[Number(button.dataset.stationIndex)])) return;
      selectedStationButton?.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      selectedStationButton = button;
    });

    async function update() {
      const requestVersion = ++version;
      const radius = Number(radiusSelect.value);
      const population = populationGridLayer?.describeStop(point, { radiusMeters: radius, wholeCircle: true });
      populationLabel.textContent = population?.label || "고령인구 (추정)";
      populationValue.textContent = population?.value || "고령인구 격자 파일을 불러오세요.";
      traffic.hidden = true;
      stationList.hidden = true;
      status.textContent = "서울시 교통카드 자료를 조회하는 중입니다.";
      const query = new URLSearchParams({ lat: point.lat, lng: point.lng, radius });
      try {
        const response = await window.fetch(`/api/stop-ridership/nearby?${query}`);
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "승하차 자료를 조회하지 못했습니다.");
        if (!container.isConnected || requestVersion !== version) return;
        const month = `${result.month.slice(0, 4)}년 ${Number(result.month.slice(4))}월`;
        if (!result.matchedStops) {
          status.textContent = result.nearbyStops
            ? `${month} · 주변 정류장 ${result.nearbyStops}곳의 승하차 공개값이 없습니다.`
            : "반경 안에 서울시 정류장 자료에 등록된 정류장이 없습니다.";
          return;
        }
        boardingValue.textContent = `${dailyFormat.format(result.boardingPerDay)}건/일`;
        alightingValue.textContent = `${dailyFormat.format(result.alightingPerDay)}건/일`;
        traffic.hidden = false;
        status.textContent = `서울시 ${month} · 집계 정류장 ${result.matchedStops}/${result.nearbyStops}곳 · 월 합계 ÷ ${result.days}일`;
        stations = result.stations || [];
        stationRows.innerHTML = stations.map((station, index) => {
          const name = station.name || `정류장 ID ${station.id}`;
          const detail = [station.arsNo ? `ARS ${station.arsNo}` : "", `${Math.round(station.distanceMeters)}m`]
            .filter(Boolean).join(" · ");
          return `
            <tr>
              <th scope="row">
                <button type="button" class="stop-evidence-station-button" data-station-index="${index}"
                  aria-pressed="false" aria-describedby="counted-stop-detail-${index}" title="지도에서 보기"${Number.isFinite(station.lat) && Number.isFinite(station.lng) ? "" : " disabled"}>
                  ${escapeHtml(name)}
                </button>
                <small id="counted-stop-detail-${index}">${escapeHtml(detail)}</small>
              </th>
              <td>${dailyFormat.format(station.boardingPerDay)}</td>
              <td>${dailyFormat.format(station.alightingPerDay)}</td>
            </tr>
          `;
        }).join("");
        stationList.hidden = !stations.length;
      } catch (error) {
        if (!container.isConnected || requestVersion !== version) return;
        status.textContent = error instanceof SyntaxError ? "승하차 자료 서버에 연결할 수 없습니다." : error.message;
      }
    }

    radiusSelect.value = String(stopEvidenceRadius);
    radiusSelect.addEventListener("change", () => {
      clearCountedStopOverlay();
      selectedStationButton = null;
      stopEvidenceRadius = Number(radiusSelect.value);
      void update();
    });
    void update();
  }

  function renderPointDetails(point, expand = true) {
    if (!point) {
      setEmptyDetails();
      return;
    }

    clearCountedStopOverlay();
    const detailKey = (label) => label.trim().toLowerCase().replace(/[\s_-]+/g, "");
    const extraDetails = new Map();
    for (const { name, value } of normalizeExtendedData(point.extendedData)) {
      const label = name.trim();
      const key = detailKey(label);
      if (key && value.trim() && !extraDetails.has(key)) {
        extraDetails.set(key, { label, value: value.trim() });
      }
    }
    const detailValue = (...keys) => keys.map(key => extraDetails.get(key)?.value).find(Boolean) || "";
    const hiddenExtendedDataNames = new Set([
      "routegroup", "routeorder", "filename", "createdorder", "virtual", "guidancevisible",
      "guidanceorderlocked", "simulationcorrections", "stopsequence", "sourcepdfpage",
      "route", "routename", "노선", "노선명", "name", "이름", "정류장명",
      "lat", "latitude", "lng", "lon", "longitude", "위도", "경도",
      "description", "설명", "address", "주소", "phonenumber", "phone", "전화번호", "arsid", "ars번호",
      "경로유도점", "ridership", "boardingcount", "passengercount", "탑승객수",
      "100m예상가구수", "예상가구수", "100m예상인구수", "예상인구수", "추정근거",
    ]);
    if (expand) openPointDetailsSection();
    pointDetailsEl.classList.remove("empty");
    const rows = [
      { label: "위도", value: String(point.lat) },
      { label: "경도", value: String(point.lng) },
      { label: "설명", value: point.description || detailValue("description", "설명") },
      { label: "경로유도점", value: point.isVirtual ? "예" : "" },
      { label: "주소", value: point.address || detailValue("address", "주소") },
      { label: "전화번호", value: point.phoneNumber || detailValue("phonenumber", "phone", "전화번호") },
      { label: "ARS 번호", value: detailValue("arsid", "ars번호") },
      { label: "탑승객 수", value: normalizeRidershipValue(point.ridership) == null ? "" : `${formatRidershipValue(point.ridership)}명` },
    ].filter((row) => row.value);
    const isOperationalStop = !isVirtualRoutingPoint(point);
    for (const [key, detail] of extraDetails) {
      if (!hiddenExtendedDataNames.has(key)) rows.push(detail);
    }

    pointDetailsEl.innerHTML = `
      <div class="details-header">
        <strong>${escapeHtml(point.name)}</strong>
        <span>${escapeHtml(point.routeName || DEFAULT_ROUTE_NAME)}</span>
      </div>
      ${isOperationalStop ? `
        <section class="stop-evidence" aria-label="정류장 주변 통계">
          <div class="stop-evidence-radius">
            <strong>정류장 주변 통계</strong>
            <select aria-label="정류장 주변 통계 직선 반경">
              <option value="100">100m</option>
              <option value="300">300m</option>
              <option value="500">500m</option>
            </select>
          </div>
          <dl class="detail-list">
            <div class="detail-row">
              <dt class="stop-evidence-population-label"></dt>
              <dd class="stop-evidence-population"></dd>
            </div>
          </dl>
          <div class="stop-evidence-ridership" hidden>
            <p>주변 기존 정류장 승하차</p>
            <dl class="detail-list">
              <div class="detail-row"><dt>일평균 승차</dt><dd class="stop-evidence-boarding"></dd></div>
              <div class="detail-row"><dt>일평균 하차</dt><dd class="stop-evidence-alighting"></dd></div>
            </dl>
          </div>
          <p class="stop-evidence-status" role="status"></p>
          <details class="stop-evidence-stations" hidden>
            <summary>집계 정류장 목록</summary>
            <table aria-label="정류장별 일평균 승차·하차 건수">
              <thead>
                <tr>
                  <th scope="col">정류장</th>
                  <th scope="col">승차<br>(건/일)</th>
                  <th scope="col">하차<br>(건/일)</th>
                </tr>
              </thead>
              <tbody></tbody>
            </table>
          </details>
        </section>` : ""}
      <dl class="detail-list">
        ${rows
          .map(
            (row) => `
              <div class="detail-row">
                <dt>${escapeHtml(row.label)}</dt>
                <dd>${escapeHtml(row.value)}</dd>
              </div>
            `
          )
          .join("")}
      </dl>
    `;
    if (isOperationalStop) renderStopEvidence(pointDetailsEl.querySelector(".stop-evidence"), point);
  }

  function setEmptyPathDetails() {
    pathDetailsEl.classList.add("empty");
    pathDetailsEl.innerHTML = '<p class="details-empty">경로를 선택하세요.</p>';
  }

  function renderPathDetails(pathItem) {
    if (!pathItem) {
      setEmptyPathDetails();
      return;
    }

    pathDetailsEl.classList.remove("empty");
    pathDetailsEl.innerHTML = `
      <div class="details-header">
        <strong>${escapeHtml(pathItem.name)}</strong>
        <span>${escapeHtml(pathItem.routeName || DEFAULT_ROUTE_NAME)}</span>
      </div>
      <dl class="detail-list">
        <div class="detail-row">
          <dt>파일</dt>
          <dd>${escapeHtml(pathItem.fileName || "-")}</dd>
        </div>
        <div class="detail-row">
          <dt>좌표 수</dt>
          <dd>${escapeHtml(String(pathItem.coordinates.length))}</dd>
        </div>
        <div class="detail-row">
          <dt>설명</dt>
          <dd>${escapeHtml(pathItem.description || "-")}</dd>
        </div>
      </dl>
    `;
  }

  function toExtendedDataObject(list) {
    return list.reduce((acc, item) => {
      acc[item.name] = item.value;
      return acc;
    }, {});
  }

  function fillForm(point) {
    renderFormRouteOptions(point?.routeName || selectedRouteName || "");
    formEls.name.value = point?.name || "";
    formEls.fileName.value = point?.fileName || "직접 추가";
    formEls.lat.value = point?.lat ?? "";
    formEls.lng.value = point?.lng ?? "";
    const isGuidanceCreation = addPointMode && addPointModeKind === POINT_CREATION_KIND_GUIDANCE && !point;
    formEls.isVirtual.checked = isGuidanceCreation || point?.isVirtual === true;
    formEls.isVirtual.disabled = isGuidanceCreation;
    formEls.description.value = point?.description || "";
    deletePointButtonEl.disabled = !point;
  }

  function fillPathForm(pathItem) {
    renderPathRouteOptions(pathItem?.routeName || selectedRouteName || "");
    pathFormEls.name.value = pathItem?.name || "";
    pathFormEls.description.value = pathItem?.description || "";
    deletePathButtonEl.disabled = !pathItem;
  }

  function clearForm(lat, lng) {
    fillForm(null);
    if (Number.isFinite(lat)) {
      formEls.lat.value = lat;
    }
    if (Number.isFinite(lng)) {
      formEls.lng.value = lng;
    }
  }

  function normalizeExtra(value) {
    if (!value.trim()) {
      return [];
    }

    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("추가 정보는 JSON 객체 형식이어야 합니다.");
    }

    return Object.entries(parsed).map(([name, itemValue]) => ({
      name,
      value: itemValue == null ? "" : String(itemValue),
    }));
  }

  function createCustomPoint(lat, lng) {
    const createdOrder = Date.now();
    return {
      id: `custom-${createdOrder}`,
      source: "custom",
      createdOrder,
      routeName: normalizeRouteName(selectedRouteName),
      fileName: "직접 추가",
      name: "이름 없음",
      description: "",
      address: "",
      phoneNumber: "",
      styleUrl: "",
      rawCoordinates: `${lng},${lat}`,
      lat,
      lng,
      altitude: null,
      isVirtual: false,
      extendedData: [],
    };
  }

  function beginRelocateMode(point) {
    if (!mapReady || !point) {
      return;
    }

    addPointMode = false;
    relocatePointId = point.id;
    updatePointModeButtons();

    if (mapMouseMoveHandler) {
      window.kakao.maps.event.removeListener(map, "mousemove", mapMouseMoveHandler);
    }

    mapMouseMoveHandler = (mouseEvent) => {
      const lat = Number(mouseEvent.latLng.getLat().toFixed(7));
      const lng = Number(mouseEvent.latLng.getLng().toFixed(7));
      ensureDraftMarker(lat, lng);
    };

    window.kakao.maps.event.addListener(map, "mousemove", mapMouseMoveHandler);
    ensureDraftMarker(point.lat, point.lng);
    renderPoints();
    setStatus("정류장 수정 모드입니다. 지도나 다른 정류장을 클릭하거나, 선택한 정류장 마커를 끌어 위치를 옮기세요. 취소는 Esc입니다.", false);
  }
  function getNextGuidancePointName(routeName) {
    const guidanceCount = getPointsInRoute(routeName).filter((point) => isVirtualRoutingPoint(point)).length;
    return `경로유도점 ${guidanceCount + 1}`;
  }

  function startPointCreationMode(kind = POINT_CREATION_KIND_STOP) {
    const creationKind = kind === POINT_CREATION_KIND_GUIDANCE
      ? POINT_CREATION_KIND_GUIDANCE
      : POINT_CREATION_KIND_STOP;
    const isGuidance = creationKind === POINT_CREATION_KIND_GUIDANCE;

    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 포인트 추가 모드를 사용할 수 없습니다.", true);
      return;
    }
    if (!selectedRouteName || !getRoutes().includes(selectedRouteName)) {
      setStatus("포인트를 추가할 노선을 먼저 선택하세요.", true);
      return;
    }
    if (isGuidance && !isRouteGuidanceVisible(selectedRouteName)) {
      setStatus("노선 카드에서 경로유도 표시를 먼저 체크하세요.", true);
      return;
    }

    if (addPointMode && addPointModeKind === creationKind) {
      setAddPointMode(false);
      setStatus(isGuidance ? "경로유도점 추가 모드를 종료했습니다." : "정류장 추가 모드를 종료했습니다.", false);
      return;
    }

    if (isGuidance) {
      guidanceInsertionAfterPointId = selectedPointId;
    }
    stopRelocateMode();
    selectedPointId = null;
    selectedPathId = null;
    setAddPointMode(true, creationKind);
    openPointFormSection();
    clearForm();
    renderFormRouteOptions(selectedRouteName);
    if (isGuidance) {
      formEls.name.value = getNextGuidancePointName(selectedRouteName);
      formEls.isVirtual.checked = true;
      formEls.description.value = "정류장이 아닌 경로 유도용 포인트";
    }
    formEls.name.focus();
    setStatus(
      isGuidance
        ? `경로유도점 추가 모드입니다. ${selectedRouteName} 노선의 지도 위치를 클릭하세요.`
        : `정류장 추가 모드입니다. ${selectedRouteName} 노선의 지도 위치를 클릭하세요.`,
      false
    );
  }

  function setAddPointMode(enabled, kind = POINT_CREATION_KIND_STOP) {
    addPointMode = enabled;
    addPointModeKind = enabled && kind === POINT_CREATION_KIND_GUIDANCE
      ? POINT_CREATION_KIND_GUIDANCE
      : POINT_CREATION_KIND_STOP;
    if (addPointModeKind !== POINT_CREATION_KIND_GUIDANCE) {
      guidanceInsertionAfterPointId = null;
    }
    if (enabled) {
      stopObservationAreaDrawMode();
      if (!selectedRouteName) {
        selectedRouteName = TEMP_NEW_ROUTE_NAME;
      }
      selectedPointId = null;
      selectedPathId = null;
      stopRelocateMode();
      renderFormRouteOptions(selectedRouteName || "");
    }

    updatePointModeButtons();

    if (enabled) {
      setStatus(
        addPointModeKind === POINT_CREATION_KIND_GUIDANCE
          ? `경로유도점 추가 모드입니다. 현재 노선은 ${selectedRouteName || "선택되지 않음"}입니다. 지도에서 위치를 클릭하세요.`
          : (selectedRouteName
            ? `정류장 추가 모드입니다. 현재 노선은 ${selectedRouteName === TEMP_NEW_ROUTE_NAME ? "새 노선" : selectedRouteName}입니다. 지도에서 위치를 클릭하세요.`
            : "정류장 추가 모드입니다. 먼저 노선을 입력한 뒤 지도에서 위치를 클릭하세요."),
        false
      );
    } else if (!selectedPointId) {
      clearDraftMarker();
    }
  }
  function relocatePointToPosition(lat, lng) {
    if (!relocatePointId) {
      return false;
    }

    ensureDraftMarker(lat, lng);
    const confirmed = window.confirm("\uC218\uC815\uD558\uC2DC\uACA0\uC2B5\uB2C8\uAE4C?");
    if (confirmed) {
      pushUndoSnapshot();
      persistPointPosition(relocatePointId, lat, lng);
      selectedPointId = relocatePointId;
      stopRelocateMode();
      refreshUI();
      setStatus(`\uD3EC\uC778\uD2B8 \uC704\uCE58\uB97C \uC704\uB3C4 ${lat}, \uACBD\uB3C4 ${lng}\uB85C \uC218\uC815\uD588\uC2B5\uB2C8\uB2E4.`, false);
    } else {
      stopRelocateMode();
      refreshUI();
      setStatus("\uD3EC\uC778\uD2B8 \uC218\uC815 \uBAA8\uB4DC\uB97C \uC885\uB8CC\uD588\uC2B5\uB2C8\uB2E4.", false);
    }

    return true;
  }

  function handleStartPointEditMode() {
    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 정류장 수정 모드를 사용할 수 없습니다.", true);
      return;
    }

    const point = getPointById(selectedPointId);
    if (!point) {
      setStatus("수정할 정류장을 먼저 선택하세요.", true);
      return;
    }

    startPointEditForPoint(point);
  }

  function startPointEditForPoint(point) {
    if (!point) {
      return;
    }
    openPointFormSection();
    stopObservationAreaDrawMode();
    setAddPointMode(false);
    beginRelocateMode(point);
  }
  function persistPointPosition(pointId, lat, lng) {
    const point = getPointById(pointId);
    if (!point) {
      return;
    }

    if (point.source === "custom") {
      const index = customPoints.findIndex((item) => item.id === pointId);
      const altitude = customPoints[index].altitude;
      customPoints[index] = {
        ...customPoints[index],
        lat,
        lng,
        rawCoordinates: altitude == null ? `${lng},${lat}` : `${lng},${lat},${altitude}`,
      };
      saveCustomPoints();
      return;
    }

    const current = normalizeUploadedPoint(point);
    pointOverrides[pointId] = {
      routeName: current.routeName,
      name: current.name,
      fileName: current.fileName,
      lat,
      lng,
      altitude: current.altitude,
      phoneNumber: current.phoneNumber,
      address: current.address,
      description: current.description,
      rawCoordinates: current.altitude == null ? `${lng},${lat}` : `${lng},${lat},${current.altitude}`,
      extendedData: current.extendedData,
      createdOrder: current.createdOrder,
    };
    saveOverrides();
  }

  function preparePointCreationAtPosition(lat, lng, kind = addPointModeKind) {
    const creationKind = kind === POINT_CREATION_KIND_GUIDANCE
      ? POINT_CREATION_KIND_GUIDANCE
      : POINT_CREATION_KIND_STOP;
    if (!selectedRouteName || !getRoutes().includes(selectedRouteName)) {
      setStatus("포인트를 추가할 노선을 먼저 선택하세요.", true);
      return false;
    }
    if (creationKind === POINT_CREATION_KIND_GUIDANCE && !isRouteGuidanceVisible(selectedRouteName)) {
      setStatus("노선 카드에서 경로유도 표시를 먼저 체크하세요.", true);
      return false;
    }
    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 포인트 추가 모드를 사용할 수 없습니다.", true);
      return false;
    }

    stopRelocateMode();
    stopObservationAreaDrawMode();
    selectedPointId = null;
    selectedPathId = null;
    clearForm(lat, lng);
    renderFormRouteOptions(selectedRouteName);
    setAddPointMode(true, creationKind);
    openPointFormSection();
    ensureDraftMarker(lat, lng);
    if (creationKind === POINT_CREATION_KIND_GUIDANCE) {
      formEls.name.value = getNextGuidancePointName(selectedRouteName);
      formEls.isVirtual.checked = true;
      formEls.description.value = "정류장이 아닌 경로 유도용 포인트";
    }
    formEls.name.focus();
    if (creationKind === POINT_CREATION_KIND_GUIDANCE) {
      const placement = getGuidancePointPlacement(selectedRouteName, { lat, lng });
      setStatus(placement.index != null ? `저장하면 ${placement.message}에 추가합니다.` : placement.message, Boolean(placement.ambiguous));
    } else {
      setStatus(`정류장 위치를 선택했습니다. 현재 노선은 ${selectedRouteName} 입니다.`, false);
    }
    return true;
  }

  function handleMapRightClick(mouseEvent) {
    if (!mouseEvent?.latLng || roadviewPlacementActive || observationAreaDrawMode || observationAreaMoveMode || observationAreaEditMode || drawPathMode || editPathMode || relocatePointId || addPointMode) {
      return;
    }
    hidePointListContextMenu();
    hidePathContextMenu();

    if (!selectedRouteName || !getRoutes().includes(selectedRouteName)) {
      return;
    }

    const lat = Number(mouseEvent.latLng.getLat().toFixed(7));
    const lng = Number(mouseEvent.latLng.getLng().toFixed(7));
    showPathContextMenu(mouseEvent.latLng, [
      {
        label: "정류장 추가",
        onClick: () => {
          preparePointCreationAtPosition(lat, lng);
        },
      },
    ]);
  }

  function handleMapClick(mouseEvent) {
    const lat = Number(mouseEvent.latLng.getLat().toFixed(7));
    const lng = Number(mouseEvent.latLng.getLng().toFixed(7));
    hidePathContextMenu();
    hidePointListContextMenu();
    populationGridLayer?.closeCell();
    infoWindows.forEach((item) => item.close());
    analysisInfoWindows.forEach((item) => item.close());
    designedRouteInfoWindows.forEach((item) => item.close());
    designedRouteInfoWindows = [];

    if (roadviewPlacementActive) {
      openRoadviewAtPosition(mouseEvent.latLng);
      return;
    }

    if (observationAreaDrawMode) {
      workingObservationAreaPoints = workingObservationAreaPoints.concat([{ lat, lng }]);
      renderObservationAreas();
      renderObservationAreaPanel();
      setStatus(`관찰 구역 꼭짓점 ${workingObservationAreaPoints.length}개를 추가했습니다. 3개 이상이 되면 저장할 수 있습니다.`, false);
      return;
    }

    if (drawPathMode || editPathMode) {
      if (editPathMode && selectedPathVertexIndex != null) {
        const movedIndex = selectedPathVertexIndex;
        workingPathCoordinates[selectedPathVertexIndex] = {
          ...workingPathCoordinates[selectedPathVertexIndex],
          lat,
          lng,
        };
        workingPathCoordinates = expandMovedVertexWithMidpoints(workingPathCoordinates, movedIndex);
        selectedPathVertexIndex = null;
        syncPathPreview();
        updatePathEditorUi();
        setStatus("선택한 지점을 이동했습니다. 상단의 경로 저장을 눌러 수정 내용을 저장하세요.", false);
        return;
      }

      if (editPathMode && !pathExtendMode) {
        setStatus("경로 편집 중입니다. 먼저 이동할 꼭짓점을 선택한 뒤 지도에서 새 위치를 클릭하세요. 경로를 연장하려면 마지막 꼭짓점의 메뉴를 사용하세요.", true);
        return;
      }

      workingPathCoordinates = [
        ...workingPathCoordinates,
        {
          lat,
          lng,
          altitude: null,
        },
      ];
      syncPathPreview();
      updatePathEditorUi();
      setStatus(
        drawPathMode
          ? `경로 좌표 ${workingPathCoordinates.length}개를 추가했습니다. 마지막 점을 다시 클릭하면 저장됩니다.`
          : "경로 연장 지점을 추가했습니다. 연장 모드는 유지됩니다. 빨간 끝점을 다시 클릭하면 종료합니다.",
        false
      );
      return;
    }

    if (relocatePointId) {
      relocatePointToPosition(lat, lng);
      return;
    }

    if (!addPointMode) {
      if (populationGridLayer?.showCell(lat, lng)) return;
      if (selectedRouteName || selectedPointId || selectedPathId || selectedObservationAreaId || highlightedRouteNames.length) {
        hasClearedSelection = true;
        selectedRouteName = null;
        selectedPointId = null;
        selectedPathId = null;
        selectedObservationAreaId = null;
        clearHighlightedRoutes();
        setEmptyDetails();
        setEmptyPathDetails();
        refreshUI();
        setStatus("선택을 초기화했습니다.", false);
      }
      return;
    }

    preparePointCreationAtPosition(lat, lng);
  }

  function selectPoint(point, marker, infoWindow) {
    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 정류장을 선택할 수 없습니다.", true);
      return;
    }

    stopPathModes();
    stopRelocateMode();
    hasClearedSelection = false;
    selectedRouteName = point.routeName;
    addHighlightedRoute(point.routeName);
    selectedPointId = point.id;
    selectedPathId = null;
    renderPointDetails(point);
    fillForm(point);
    renderRouteList();
    renderRoutePointList();
    scrollSelectedPointRowIntoView();

    infoWindows.forEach((item) => item.close());
    if (marker && infoWindow && mapReady) {
      infoWindow.open(map, marker);
      map.panTo(marker.getPosition());
    }
    setStatus(`정류장 "${point.name}" 을 선택했습니다. 필요하면 정류장 수정 모드를 사용하세요.`, false);
  }

  function selectPointById(pointId) {
    const markerEntry = markers.find((item) => item.id === pointId);
    if (!markerEntry) {
      return;
    }

    const infoWindow = infoWindows[markers.indexOf(markerEntry)];
    selectPoint(markerEntry.point, markerEntry.marker, infoWindow);
  }

  function selectPath(pathItem) {
    stopPathModes();
    stopRelocateMode();
    hasClearedSelection = false;
    selectedRouteName = pathItem.routeName;
    addHighlightedRoute(pathItem.routeName);
    selectedPointId = null;
    selectedPathId = pathItem.id;
    fillPathForm(pathItem);
    refreshUI();
    setStatus(`${pathItem.routeName} 경로를 선택했습니다.`, false);
  }

  function showPathInfo(pathItem, position) {
    designedRouteInfoWindows.forEach((item) => item.close());
    designedRouteInfoWindows = [];

    const totalDistanceMeters = Number(pathItem.totalDistanceMeters || pathItem.estimatedDistanceMeters) || calculatePathDistanceMeters(pathItem);
    const routeTitle = pathItem.routeName || pathItem.name || "노선";

    const infoWindow = new window.kakao.maps.InfoWindow({
      position,
      removable: false,
      content: `
        <div style="padding:8px 10px;font-size:12px;line-height:1.5;white-space:nowrap;">
          <strong>${escapeHtml(routeTitle)}</strong><br>
          \uCD1D\uAC70\uB9AC: ${escapeHtml(formatDistanceKm(totalDistanceMeters))}Km<br>
          \uCD1D \uC6B4\uD589\uC2DC\uAC04: ${escapeHtml(formatPathDuration(pathItem))}
        </div>
      `,
    });

    infoWindow.open(map);
    designedRouteInfoWindows.push(infoWindow);
  }

  function renderPoints() {
    const points = getAllPoints();
    const paths = getAllPaths();
    const visiblePoints = points.filter(isMainMapPointVisible);
    const visiblePaths = paths.filter((pathItem) => isRouteVisible(pathItem.routeName));
    if (!mapReady) {
      return;
    }

    clearMap();
    if (!visiblePoints.length && !visiblePaths.length) {
      setEmptyDetails();
      clearDraftMarker();
      return;
    }

    const bounds = new window.kakao.maps.LatLngBounds();
    const routeOrderMap = new Map();

    getRoutes().forEach((routeName) => {
      let stopOrder = 0;
      getPointsInRoute(routeName).forEach((point) => {
        if (isVirtualRoutingPoint(point)) {
          return;
        }
        stopOrder += 1;
        routeOrderMap.set(point.id, stopOrder);
      });
    });

    const hasRouteSelection = highlightedRouteNames.length > 0;

    visiblePaths.forEach((pathItem) => {
      const routeSetting = getRouteSetting(pathItem.routeName);
      if (editPathMode && pathItem.id === selectedPathId) {
        return;
      }
      const polylinePath = pathItem.coordinates.map(
        (coordinate) => new window.kakao.maps.LatLng(coordinate.lat, coordinate.lng)
      );
      const isHighlighted = hasRouteSelection && highlightedRouteNames.includes(pathItem.routeName);
      const isMuted = !hasRouteSelection || !isHighlighted;
      const designedStrokeWeight = pathItem.designedRoute ? 10 : null;
      const designedOutline = pathItem.designedRoute
        ? new window.kakao.maps.Polyline({
            map,
            path: polylinePath,
            strokeWeight: 8,
            strokeColor: "#111111",
            strokeOpacity: isMuted ? 0.52 : 0.98,
            strokeStyle: "solid",
            clickable: false,
            endArrow: false,
          })
        : null;
      const polyline = new window.kakao.maps.Polyline({
        map,
        path: polylinePath,
        strokeWeight: pathItem.designedRoute ? (isMuted ? 3 : 4) : (pathItem.id === selectedPathId ? 7 : isHighlighted ? 5 : 2),
        strokeColor: pathItem.designedRoute ? "#d8c36a" : routeSetting.color,
        strokeOpacity: pathItem.designedRoute ? (isMuted ? 0.7 : 0.98) : pathItem.id === selectedPathId ? 1 : isHighlighted ? 0.96 : 0.66,
        strokeStyle: "solid",
        clickable: true,
        endArrow: true,
      });

      window.kakao.maps.event.addListener(polyline, "click", (mouseEvent) => {
        if (relocatePointId) {
          const lat = Number(mouseEvent.latLng.getLat().toFixed(7));
          const lng = Number(mouseEvent.latLng.getLng().toFixed(7));
          relocatePointToPosition(lat, lng);
          return;
        }
        if (window.kakao && window.kakao.maps && window.kakao.maps.event) {
          window.kakao.maps.event.preventMap();
        }
        if (addPointMode && addPointModeKind === POINT_CREATION_KIND_GUIDANCE) {
          const lat = Number(mouseEvent.latLng.getLat().toFixed(7));
          const lng = Number(mouseEvent.latLng.getLng().toFixed(7));
          preparePointCreationAtPosition(lat, lng);
          return;
        }
        selectPath(pathItem);
        showPathInfo(pathItem, mouseEvent.latLng);
      });

      if (designedOutline) {
        polylines.push({ id: `${pathItem.id}-outline`, polyline: designedOutline, pathItem });
      }
      polylines.push({ id: pathItem.id, polyline, pathItem });
      polylinePath.forEach((position) => bounds.extend(position));
    });

    visiblePoints.forEach((point) => {
      const routeSetting = getRouteSetting(point.routeName);
      const position = new window.kakao.maps.LatLng(point.lat, point.lng);
      const isRelocatingPoint = relocatePointId === point.id;
      const isHighlighted = hasRouteSelection && highlightedRouteNames.includes(point.routeName);
      const isMuted = !hasRouteSelection || !isHighlighted;
      const marker = new window.kakao.maps.Marker({
        map,
        position,
        title: point.name,
        draggable: isRelocatingPoint,
        opacity: isMuted ? 0.9 : 1,
        image: createMarkerImage(
          routeSetting.color,
          point.id === selectedPointId,
          String(routeOrderMap.get(point.id) || ""),
          isMuted && point.id !== selectedPointId,
          isVirtualRoutingPoint(point)
        ),
      });

      const infoWindow = new window.kakao.maps.InfoWindow({
        content: `<div style="padding:6px 10px;font-size:12px;">${escapeHtml(point.name)}</div>`,
      });

      window.kakao.maps.event.addListener(marker, "click", () => {
        if (window.kakao && window.kakao.maps && window.kakao.maps.event) {
          window.kakao.maps.event.preventMap();
        }
        if (relocatePointId) {
          if (point.id === relocatePointId) {
            setStatus("선택한 정류장 마커를 끌어 놓거나, 지도에서 이동할 위치를 클릭하세요.", false);
            return;
          }
          relocatePointToPosition(point.lat, point.lng);
          return;
        }
        selectPoint(point, marker, infoWindow);
      });

      window.kakao.maps.event.addListener(marker, "rightclick", () => {
        if (window.kakao && window.kakao.maps && window.kakao.maps.event) {
          window.kakao.maps.event.preventMap();
        }
        selectedPointId = point.id;
        selectedRouteName = point.routeName;
        selectedPathId = null;
        renderPointDetails(point);
        fillForm(point);
        renderRouteList();
        renderRoutePointList();
        refreshUI();
        showPathContextMenu(marker.getPosition(), [
          {
            label: "편집",
            onClick: () => {
              startPointEditForPoint(point);
            },
          },
          {
            label: "삭제",
            danger: true,
            onClick: () => {
              selectedPointId = point.id;
              handleDeletePoint();
            },
          },
        ]);
      });

      if (isRelocatingPoint) {
        window.kakao.maps.event.addListener(marker, "dragstart", () => {
          setStatus("정류장 마커를 끌어 원하는 위치에 놓으세요.", false);
        });

        window.kakao.maps.event.addListener(marker, "drag", () => {
          const draggedPosition = marker.getPosition();
          const lat = Number(draggedPosition.getLat().toFixed(7));
          const lng = Number(draggedPosition.getLng().toFixed(7));
          ensureDraftMarker(lat, lng);
        });

        window.kakao.maps.event.addListener(marker, "dragend", () => {
          const draggedPosition = marker.getPosition();
          const lat = Number(draggedPosition.getLat().toFixed(7));
          const lng = Number(draggedPosition.getLng().toFixed(7));
          relocatePointToPosition(lat, lng);
        });
      }

      markers.push({ id: point.id, marker, point });
      infoWindows.push(infoWindow);
      bounds.extend(position);
    });

    if (shouldFitMapToData && !bounds.isEmpty()) {
      map.setBounds(bounds);
      shouldFitMapToData = false;
    }

    if (selectedPointId) {
      const selectedMarker = markers.find((item) => item.id === selectedPointId);
      if (selectedMarker) {
        const infoWindow = infoWindows[markers.indexOf(selectedMarker)];
        infoWindow.open(map, selectedMarker.marker);
      }
    }
  }

  function refreshUI() {
    ensureRouteSettings();
    ensureSelectedRoute();
    ensureMergeRoutes();
    ensureSelectedPoint();
    ensureSelectedPath();
    updatePointModeButtons();
    updateCounts();
    renderFileList(uploadedFileSummaries);
    renderRouteList();
    renderRouteMergePanel();
    renderVillageBusDesignPanel();
    renderObservationAreaPanel();
    populationGridLayer?.refresh();
    renderRoutePointList();
    renderMoveRouteOptions();
    renderPoints();
    if (addPointMode) {
      renderPointDetails(null);
    } else {
      renderPointDetails(getPointById(selectedPointId));
      fillForm(getPointById(selectedPointId));
    }
    renderPathDetails(getPathById(selectedPathId));
    fillPathForm(getPathById(selectedPathId));
    updatePathEditorUi();
    renderObservationAreas();
    if (drawPathMode || editPathMode) {
      syncPathPreview();
    }
    if (latestAnalysisReport) {
      renderAnalysisRangeOverlays(latestAnalysisReport.local);
    }
    saveUiState();
  }

  function handleDeletePoint() {
    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 정류장을 삭제할 수 없습니다.", true);
      return;
    }

    const point = getPointById(selectedPointId);
    if (!point) {
      setStatus("삭제할 정류장을 먼저 선택하세요.", true);
      return;
    }

    const confirmed = window.confirm(`정류장 "${point.name}" 을 삭제하시겠습니까?`);
    if (!confirmed) {
      return;
    }

    pushUndoSnapshot();
    if (point.source === "custom") {
      customPoints = customPoints.filter((item) => item.id !== selectedPointId);
      saveCustomPoints();
    } else {
      pointOverrides[selectedPointId] = {
        ...(pointOverrides[selectedPointId] || {}),
        deleted: true,
      };
      saveOverrides();
    }

    stopRelocateMode();
    shouldFitMapToData = false;
    selectedPointId = null;
    refreshUI();
    setStatus(`정류장 "${point.name}" 을 삭제했습니다.`, false);
  }

  function handleDeleteRoute(routeName) {
    const normalizedRouteName = normalizeRouteName(routeName);
    const routePointCount = getAllPoints().filter((point) => point.routeName === normalizedRouteName).length;
    const routePathCount = getAllPaths().filter((path) => path.routeName === normalizedRouteName).length;
    const confirmed = window.confirm(
      `노선 "${normalizedRouteName}" 과 하위 정류장 ${routePointCount}개, 경로 ${routePathCount}개를 삭제하시겠습니까?`
    );

    if (!confirmed) {
      return;
    }

    pushUndoSnapshot();
    customPoints = customPoints.filter((point) => point.routeName !== normalizedRouteName);
    saveCustomPoints();

    uploadedPoints
      .filter((point) => point.routeName === normalizedRouteName)
      .forEach((point) => {
        pointOverrides[point.id] = {
          ...(pointOverrides[point.id] || {}),
          deleted: true,
        };
      });
    saveOverrides();

    getAllPaths()
      .filter((pathItem) => pathItem.routeName === normalizedRouteName)
      .forEach((pathItem) => {
        if (pathItem.source === "custom-path") {
          customPaths = customPaths.filter((customPath) => customPath.id !== pathItem.id);
        } else {
          pathOverrides[pathItem.id] = {
            ...(pathOverrides[pathItem.id] || {}),
            deleted: true,
          };
        }
      });
    saveCustomPaths();
    savePathOverrides();

    routeSettings[normalizedRouteName] = {
      ...getRouteSetting(normalizedRouteName),
      deleted: true,
      visible: false,
    };
    saveRouteSettings();

    if (selectedRouteName === normalizedRouteName) {
      selectedRouteName = null;
      selectedPointId = null;
      selectedPathId = null;
    }

    stopRelocateMode();
    refreshUI();
    setStatus(`노선 "${normalizedRouteName}" 을 삭제했습니다.`, false);
  }

  function movePointToRoute(pointId, targetRouteName) {
    const point = getPointById(pointId);
    if (!point || !targetRouteName) {
      return;
    }

    if (point.source === "custom") {
      const index = customPoints.findIndex((item) => item.id === pointId);
      customPoints[index] = {
        ...customPoints[index],
        routeName: normalizeRouteName(targetRouteName),
      };
      saveCustomPoints();
      return;
    }

    const current = normalizeUploadedPoint(point);
    pointOverrides[pointId] = {
      routeName: normalizeRouteName(targetRouteName),
      name: current.name,
      fileName: current.fileName,
      lat: current.lat,
      lng: current.lng,
      altitude: current.altitude,
      phoneNumber: current.phoneNumber,
      address: current.address,
      description: current.description,
      rawCoordinates: current.rawCoordinates,
      extendedData: current.extendedData,
      createdOrder: current.createdOrder,
    };
    saveOverrides();
  }

  function handleMovePoint() {
    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 정류장을 이동할 수 없습니다.", true);
      return;
    }

    const point = getPointById(selectedPointId);
    const targetRouteName = normalizeRouteName(moveRouteSelectEl.value);

    if (!point) {
      setStatus("이동할 정류장을 먼저 선택하세요.", true);
      return;
    }

    if (!moveRouteSelectEl.value) {
      setStatus("이동할 노선을 선택하세요.", true);
      return;
    }

    pushUndoSnapshot();
    movePointToRoute(point.id, targetRouteName);
    selectedRouteName = targetRouteName;
    selectedPointId = point.id;
    stopRelocateMode();
    refreshUI();
    setStatus(`정류장을 ${targetRouteName} 노선으로 이동했습니다.`, false);
  }

  function persistWorkingPath(options = {}) {
    const { closeModes = false, successMessage } = options;

    if (workingPathCoordinates.length < 2) {
      throw new Error("경로에는 최소 2개 좌표가 필요합니다.");
    }

    const routeName = getSelectedPathRouteName();
    const rawCoordinates = workingPathCoordinates
      .map((coordinate) =>
        coordinate.altitude == null
          ? `${coordinate.lng},${coordinate.lat}`
          : `${coordinate.lng},${coordinate.lat},${coordinate.altitude}`
      )
      .join(" ");

    const selectedPath = getPathById(selectedPathId);
    const updatedPath = {
      ...(selectedPath || {}),
      routeName,
      name: pathFormEls.name.value.trim() || selectedPath?.name || "이름 없는 경로",
      description: pathFormEls.description.value.trim(),
      coordinates: workingPathCoordinates.map((coordinate) => ({ ...coordinate })),
      rawCoordinates,
    };

    pushUndoSnapshot();
    if (drawPathMode || !selectedPath) {
      const customPath = {
        id: `custom-path-${Date.now()}`,
        source: "custom-path",
        routeName,
        fileName: "직접 추가",
        name: updatedPath.name,
        description: updatedPath.description,
        coordinates: updatedPath.coordinates,
        rawCoordinates,
      };
      customPaths = [customPath, ...customPaths];
      saveCustomPaths();
      selectedPathId = customPath.id;
    } else if (selectedPath.source === "custom-path") {
      const index = customPaths.findIndex((pathItem) => pathItem.id === selectedPath.id);
      if (index >= 0) {
        customPaths[index] = {
          ...customPaths[index],
          routeName: updatedPath.routeName,
          name: updatedPath.name,
          description: updatedPath.description,
          coordinates: updatedPath.coordinates,
          rawCoordinates,
        };
        saveCustomPaths();
      }
    } else {
      pathOverrides[selectedPath.id] = {
        routeName: updatedPath.routeName,
        name: updatedPath.name,
        description: updatedPath.description,
        coordinates: updatedPath.coordinates,
        rawCoordinates: updatedPath.rawCoordinates,
      };
      savePathOverrides();
    }

    selectedRouteName = updatedPath.routeName;

    if (closeModes) {
      drawPathMode = false;
      editPathMode = false;
      pathExtendMode = false;
      selectedPathVertexIndex = null;
      workingPathCoordinates = [];
      clearPathEditorOverlay();
    } else {
      selectedPathVertexIndex = null;
      workingPathCoordinates = updatedPath.coordinates.map((coordinate) => ({ ...coordinate }));
    }

    updatePathEditorUi();
    refreshUI();
    if (successMessage) {
      setStatus(successMessage(updatedPath), false);
    }

    return updatedPath;
  }

  function handlePathFormSubmit() {
    try {
      const selectedPath = getPathById(selectedPathId);
      if (!drawPathMode && !editPathMode && selectedPath?.designedRoute === true) {
        return saveDesignedPathAsRegularPath();
      }
      const updatedPath = persistWorkingPath({
        closeModes: true,
        successMessage: (pathItem) => `경로 "${pathItem.name}" 을 저장했습니다.`,
      });
      return updatedPath;
    } catch (error) {
      setStatus(error.message, true);
    }
  }

  function handleDeletePath() {
    const selectedPath = getPathById(selectedPathId);
    if (!selectedPath) {
      setStatus("삭제할 경로를 먼저 선택하세요.", true);
      return;
    }

    const confirmed = window.confirm(`경로 "${selectedPath.name}" 을 삭제하시겠습니까?`);
    if (!confirmed) {
      return;
    }

    pushUndoSnapshot();
    if (selectedPath.source === "custom-path") {
      customPaths = customPaths.filter((pathItem) => pathItem.id !== selectedPath.id);
      saveCustomPaths();
    } else {
      pathOverrides[selectedPath.id] = {
        ...(pathOverrides[selectedPath.id] || {}),
        deleted: true,
      };
      savePathOverrides();
    }
    selectedPathId = null;
    stopPathModes();
    updatePathEditorUi();
    refreshUI();
    setStatus(`경로 "${selectedPath.name}" 을 삭제했습니다.`, false);
  }

  function handleDeleteAllPaths() {
    const paths = getAllPaths();
    if (!paths.length) {
      setStatus("삭제할 경로가 없습니다.", true);
      return;
    }

    const confirmed = window.confirm(`모든 경로 ${paths.length}개를 삭제하시겠습니까?`);
    if (!confirmed) {
      return;
    }

    pushUndoSnapshot();
    customPaths = [];
    saveCustomPaths();

    const nextPathOverrides = { ...pathOverrides };
    uploadedPaths.map(normalizeUploadedPath).forEach((pathItem) => {
      nextPathOverrides[pathItem.id] = {
        ...(nextPathOverrides[pathItem.id] || {}),
        deleted: true,
      };
    });
    pathOverrides = nextPathOverrides;
    savePathOverrides();

    selectedPathId = null;
    stopPathModes();
    updatePathEditorUi();
    refreshUI();
    setStatus(`모든 경로 ${paths.length}개를 삭제했습니다.`, false);
  }

  function buildPointFromForm(basePoint, forceVirtual = false) {
    const lat = Number(formEls.lat.value);
    const lng = Number(formEls.lng.value);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new Error("위도와 경도를 입력하세요.");
    }

    const routeName = getSelectedFormRouteName();
    if (!routeName) {
      throw new Error("노선명을 입력하세요.");
    }

    const altitude = basePoint.altitude ?? null;
    const isVirtual = forceVirtual === true || formEls.isVirtual.checked === true;
    return {
      ...basePoint,
      routeName,
      name: formEls.name.value.trim() || "이름 없음",
      fileName: formEls.fileName.value.trim() || basePoint.fileName || "직접 추가",
      lat,
      lng,
      altitude,
      isVirtual,
      phoneNumber: basePoint.phoneNumber || "",
      address: basePoint.address || "",
      description: formEls.description.value.trim(),
      rawCoordinates: altitude == null ? `${lng},${lat}` : `${lng},${lat},${altitude}`,
      ridership: normalizeRidershipValue(basePoint.ridership),
      extendedData: withVirtualExtendedData(
        withRidershipExtendedData(basePoint.extendedData, basePoint.ridership),
        isVirtual
      ),
    };
  }

  function csvEscape(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function parseCsvRows(text) {
    const rows = [];
    let currentRow = [];
    let currentValue = "";
    let inQuotes = false;
    const source = String(text || "").replace(/^\uFEFF/, "");

    for (let index = 0; index < source.length; index += 1) {
      const char = source[index];
      const nextChar = source[index + 1];

      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          currentValue += '"';
          index += 1;
        } else {
          inQuotes = !inQuotes;
        }
        continue;
      }

      if (!inQuotes && char === ",") {
        currentRow.push(currentValue);
        currentValue = "";
        continue;
      }

      if (!inQuotes && (char === "\n" || char === "\r")) {
        if (char === "\r" && nextChar === "\n") {
          index += 1;
        }
        currentRow.push(currentValue);
        rows.push(currentRow);
        currentRow = [];
        currentValue = "";
        continue;
      }

      currentValue += char;
    }

    if (currentValue || currentRow.length) {
      currentRow.push(currentValue);
      rows.push(currentRow);
    }

    return rows.filter((row) => row.some((cell) => String(cell || "").trim()));
  }

  function scoreDecodedCsvText(text) {
    const value = String(text || "");
    const replacementPenalty = (value.match(/\uFFFD/g) || []).length * 10;
    const mojibakePenalty = (value.match(/占/g) || []).length * 6;
    const hangulScore = (value.match(/[가-힣]/g) || []).length;
    const headerBonus = value.toLowerCase().includes("stop_key") && value.toLowerCase().includes("boarding_count") ? 20 : 0;
    return hangulScore + headerBonus - replacementPenalty - mojibakePenalty;
  }

  async function readRidershipCsvText(file) {
    const buffer = await file.arrayBuffer();
    const utf8Text = new TextDecoder("utf-8").decode(buffer);

    let bestText = utf8Text;
    let bestScore = scoreDecodedCsvText(utf8Text);

    try {
      const eucKrText = new TextDecoder("euc-kr").decode(buffer);
      const eucKrScore = scoreDecodedCsvText(eucKrText);
      if (eucKrScore > bestScore) {
        bestText = eucKrText;
        bestScore = eucKrScore;
      }
    } catch (error) {
      console.warn("EUC-KR decode is not available in this browser.", error);
    }

    return bestText;
  }

  function buildRidershipCsv(points) {
    const rows = [
      ["stop_key", "route_name", "stop_name", "lat", "lng", "boarding_count"],
      ...points.map((point) => [
        getPointStopKey(point),
        point.routeName,
        point.name,
        Number(point.lat).toFixed(6),
        Number(point.lng).toFixed(6),
        normalizeRidershipValue(point.ridership) == null ? "" : String(normalizeRidershipValue(point.ridership)),
      ]),
    ];

    return `\uFEFF${rows.map((row) => row.map(csvEscape).join(",")).join("\r\n")}`;
  }

  function getVisiblePointsForRidershipExport() {
    return getAllPoints()
      .filter((point) => !isVirtualRoutingPoint(point) && isRouteVisible(point.routeName))
      .sort((left, right) => {
        const leftRouteOrder = Number(getRouteSetting(left.routeName).routeOrder);
        const rightRouteOrder = Number(getRouteSetting(right.routeName).routeOrder);
        if (left.routeName !== right.routeName && Number.isFinite(leftRouteOrder) && Number.isFinite(rightRouteOrder)) {
          return leftRouteOrder - rightRouteOrder;
        }
        if (left.routeName !== right.routeName) {
          return String(left.routeName).localeCompare(String(right.routeName), "ko");
        }
        return comparePointsByOrder(left, right);
      });
  }

  function downloadRidershipCsv() {
    const points = getVisiblePointsForRidershipExport();
    if (!points.length) {
      setStatus("CSV로 내보낼 표시 중인 정류장이 없습니다.", true);
      return;
    }

    const blob = new Blob([buildRidershipCsv(points)], {
      type: "text/csv;charset=utf-8",
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `stop-ridership-${formatAutoSaveTimestamp()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    setStatus(`표시 중인 정류장 ${points.length}개의 CSV를 다운로드했습니다. boarding_count 열을 채운 뒤 다시 업로드하세요.`, false);
  }

  function parseRidershipCsv(text) {
    const rows = parseCsvRows(text);
    if (rows.length < 2) {
      throw new Error("승객 CSV에 데이터 행이 없습니다.");
    }

    const headerMap = rows[0].reduce((acc, cell, index) => {
      acc[String(cell || "").trim().toLowerCase()] = index;
      return acc;
    }, {});

    if (!Object.prototype.hasOwnProperty.call(headerMap, "stop_key")) {
      throw new Error("승객 CSV에 stop_key 열이 없습니다.");
    }
    if (!Object.prototype.hasOwnProperty.call(headerMap, "boarding_count")) {
      throw new Error("승객 CSV에 boarding_count 열이 없습니다.");
    }

    return rows.slice(1).map((row) => ({
      stopKey: String(row[headerMap.stop_key] || "").trim(),
      routeName: String(row[headerMap.route_name] || "").trim(),
      stopName: String(row[headerMap.stop_name] || "").trim(),
      lat: row[headerMap.lat],
      lng: row[headerMap.lng],
      boardingCount: row[headerMap.boarding_count],
    })).filter((record) => record.stopKey);
  }

  function applyRidershipRecordsToWorkspace(records) {
    const recordMap = new Map(
      (Array.isArray(records) ? records : [])
        .map((record) => ({
          ...record,
          stopKey: String(record?.stopKey || "").trim(),
          boardingCount: normalizeRidershipValue(record?.boardingCount),
        }))
        .filter((record) => record.stopKey)
        .map((record) => [record.stopKey, record])
    );

    let customChanged = false;
    let overrideChanged = false;
    let appliedCount = 0;

    customPoints = customPoints.map((point) => {
      const record = recordMap.get(getPointStopKey(point));
      if (!record) {
        return point;
      }
      appliedCount += 1;
      customChanged = true;
      return normalizeCustomPoint({
        ...point,
        ridership: record.boardingCount,
        extendedData: withRidershipExtendedData(point.extendedData, record.boardingCount),
      });
    });

    getAllPoints()
      .filter((point) => point.source === "uploaded")
      .forEach((point) => {
        const record = recordMap.get(getPointStopKey(point));
        if (!record) {
          return;
        }
        appliedCount += 1;
        overrideChanged = true;
        const currentOverride = pointOverrides[point.id] || {};
        const baseExtendedData = Object.prototype.hasOwnProperty.call(currentOverride, "extendedData")
          ? currentOverride.extendedData
          : point.extendedData;
        pointOverrides[point.id] = {
          ...currentOverride,
          ridership: record.boardingCount,
          extendedData: withRidershipExtendedData(baseExtendedData, record.boardingCount),
        };
      });

    if (customChanged) {
      saveCustomPoints();
    }
    if (overrideChanged) {
      saveOverrides();
    }

    return { appliedCount };
  }

  async function loadRidershipStoreFromServer() {
    const response = await window.fetch("/api/stop-ridership");
    if (!response.ok) {
      throw new Error("정류장 탑승객 저장소를 불러오지 못했습니다.");
    }
    const payload = await response.json();
    return applyRidershipRecordsToWorkspace(payload.records || []);
  }

  async function importRidershipCsvFile(file) {
    if (!file) {
      return;
    }

    const records = parseRidershipCsv(await readRidershipCsvText(file));
    if (!records.length) {
      throw new Error("승객 CSV에 반영할 정류장 행이 없습니다.");
    }

    const response = await window.fetch("/api/stop-ridership-import", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ records }),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || "승객 CSV 업로드에 실패했습니다.");
    }

    const applied = applyRidershipRecordsToWorkspace(records);
    refreshUI();
    setStatus(
      `승객 CSV ${records.length}행을 처리했습니다. 서버 저장 ${payload.savedCount || 0}건, 초기화 ${payload.clearedCount || 0}건, 현재 화면 반영 ${applied.appliedCount}건입니다.`,
      false
    );
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    if (drawPathMode || editPathMode) {
      setStatus("경로 편집 중에는 정류장을 저장할 수 없습니다.", true);
      return;
    }

    try {
      const selectedPoint = getPointById(selectedPointId);
      let saveMessage = "정류장을 저장했습니다.";
      let addedGuidancePoint = false;

      if (addPointMode) {
        if (!selectedRouteName) {
          throw new Error("정류장을 만들기 전에 노선을 먼저 선택하세요.");
        }

        const lat = Number(formEls.lat.value);
        const lng = Number(formEls.lng.value);
        const point = buildPointFromForm(
          createCustomPoint(lat, lng),
          addPointModeKind === POINT_CREATION_KIND_GUIDANCE
        );
        if (point.isVirtual && (!formEls.lat.value.trim() || !formEls.lng.value.trim())) {
          throw new Error("지도에서 경로유도점을 찍거나 위도와 경도를 입력하세요.");
        }
        const placement = point.isVirtual ? getGuidancePointPlacement(point.routeName, point) : null;
        if (placement?.ambiguous) {
          throw new Error(placement.message);
        }
        pushUndoSnapshot();
        if (placement?.index != null) {
          point.extendedData.push({ name: "guidanceOrderLocked", value: "true" });
          placement.points.splice(placement.index, 0, point);
        }
        customPoints = [...customPoints, point];
        if (placement?.index != null) {
          saveRoutePointOrder(placement.points);
          saveMessage = `경로유도점을 ${placement.message}에 저장했습니다.`;
        } else {
          saveCustomPoints();
          if (placement) {
            saveMessage = `경로유도점을 목록 끝에 저장했습니다. ${placement.message}`;
          }
        }
        selectedPointId = point.id;
        selectedRouteName = point.routeName;
        addedGuidancePoint = point.isVirtual;
      } else if (selectedPoint && selectedPoint.source === "custom") {
        const index = customPoints.findIndex((point) => point.id === selectedPoint.id);
        const updatedPoint = buildPointFromForm(customPoints[index]);
        pushUndoSnapshot();
        customPoints[index] = updatedPoint;
        saveCustomPoints();
        selectedPointId = customPoints[index].id;
        selectedRouteName = customPoints[index].routeName;
      } else if (selectedPoint && selectedPoint.source === "uploaded") {
        const updatedPoint = buildPointFromForm(selectedPoint);
        pushUndoSnapshot();
        pointOverrides[selectedPoint.id] = {
          routeName: updatedPoint.routeName,
          name: updatedPoint.name,
          fileName: updatedPoint.fileName,
          lat: updatedPoint.lat,
          lng: updatedPoint.lng,
          altitude: updatedPoint.altitude,
          phoneNumber: updatedPoint.phoneNumber,
          address: updatedPoint.address,
          description: updatedPoint.description,
          rawCoordinates: updatedPoint.rawCoordinates,
          extendedData: updatedPoint.extendedData,
          createdOrder: updatedPoint.createdOrder,
        };
        saveOverrides();
        selectedRouteName = updatedPoint.routeName;
      } else {
        throw new Error("저장할 정류장을 먼저 선택하거나 정류장 추가 모드를 사용하세요.");
      }

      stopRelocateMode();
      setAddPointMode(false);
      refreshUI();
      if (addedGuidancePoint) {
        setCollapsibleSectionExpanded(pointFormSectionEl, pointFormToggleEl, false);
        pointFormToggleEl?.focus({ preventScroll: true });
      }
      setStatus(saveMessage, false);
    } catch (error) {
      setStatus(error.message, true);
    }
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList).filter((file) => file.name.toLowerCase().endsWith(".kml"));
    if (!files.length) {
      setStatus("KML 파일만 업로드할 수 있습니다.", true);
      return;
    }

    const fileSummaries = [];
    const points = [];
    const paths = [];
    const areas = [];
    const importedGroups = [];
    const reservedFileNames = new Set();

    for (const file of files) {
      const text = await file.text();
      const importFileName = getUniqueImportedFileName(file.name, reservedFileNames);
      const parsed = parseKml(text, importFileName);
      fileSummaries.push({
        name: importFileName,
        pointCount: parsed.points.filter((point) => !isVirtualRoutingPoint(point)).length,
        guidancePointCount: parsed.points.filter(isVirtualRoutingPoint).length,
        pathCount: parsed.paths.length,
        areaCount: parsed.areas.length,
      });
      points.push(...parsed.points);
      paths.push(...parsed.paths);
      areas.push(...parsed.areas);
      importedGroups.push(...parsed.routeGroups);
    }
    const routeRenameMap = uniquifyImportedRouteNames(points, paths);

    pushUndoSnapshot();
    if (importedGroups.length) {
      const preserveLocalGroups = getRoutes().length || JSON.stringify(routeGroups) !== JSON.stringify(defaultRouteGroups());
      routeGroups = normalizeRouteGroups(preserveLocalGroups ? [...routeGroups, ...importedGroups] : importedGroups);
      saveRouteGroups();
    }
    uploadedPoints = [...uploadedPoints, ...points];
    uploadedPaths = [...uploadedPaths, ...paths];
    uploadedFileSummaries = [...uploadedFileSummaries, ...fileSummaries];
    observationAreas = [...observationAreas, ...areas];
    restoreRouteSettingsFromImportedKml(points, paths);
    saveUploadedWorkspace();
    saveRouteSettings();
    saveObservationAreas();
    shouldFitMapToData = true;
    fileCountEl.textContent = String(uploadedFileSummaries.length);
    renderFileList(uploadedFileSummaries);
    stopPathModes();
    stopRelocateMode();
    if (!selectedRouteName) {
      selectedRouteName = points[0]?.routeName || paths[0]?.routeName || selectedRouteName;
    }
    selectedPointId = null;
    selectedPathId = null;
    refreshUI();
    const renameCount = routeRenameMap.size;
    setStatus(
      renameCount
        ? `기존 프로젝트에 정류장, 경로, 관찰 구역을 추가로 불러왔습니다. 중복 노선명 ${renameCount}건은 파일명 기준으로 구분했습니다.`
        : "기존 프로젝트에 정류장, 경로, 관찰 구역을 추가로 불러왔습니다.",
      false
    );
  }

  async function openLinkedDongdaemunRoute() {
    if (new URLSearchParams(window.location.search).get("route") !== "dongdaemun-public-shuttle") return;

    const fileName = "동대문구_공공시설_신규순환노선.kml";
    const existingPath = () => uploadedPaths.find((item) => item.fileName === fileName);
    try {
      if (!existingPath()) {
        const response = await fetch("./data/dongdaemun-public-shuttle.kml");
        if (!response.ok) throw new Error();
        await handleFiles([new File([await response.blob()], fileName, { type: "application/vnd.google-earth.kml+xml" })]);
      }
      const route = existingPath();
      if (!route) throw new Error();
      routeSettings[route.routeName] = { ...getRouteSetting(route.routeName), visible: true };
      saveRouteSettings();
      selectRouteFromList(route.routeName);
      const bounds = new window.kakao.maps.LatLngBounds();
      route.coordinates.forEach(({ lat, lng }) => bounds.extend(new window.kakao.maps.LatLng(lat, lng)));
      map.setBounds(bounds, 48, 48, 48, 48);
      setStatus("동대문구 공공시설 신규 순환노선을 열었습니다.", false);
    } catch {
      setStatus("공유된 동대문구 신규 순환노선을 불러오지 못했습니다.", true);
    }
  }

  function handleKeydown(event) {
    if (routeGroupDialogEl?.open) {
      return;
    }
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "z") {
      if (isEditableTarget(event.target)) {
        return;
      }
      event.preventDefault();
      handleUndo();
      return;
    }

    if (event.key !== "Escape") {
      return;
    }

    hidePointListContextMenu();

    if (!analysisModalEl.classList.contains("is-hidden")) {
      closeAnalysisModal();
      return;
    }

    if (drawPathMode || editPathMode) {
      stopPathModes();
      refreshUI();
      setStatus("경로 편집 모드를 취소했습니다.", false);
      return;
    }

    if (relocatePointId) {
      stopRelocateMode();
      refreshUI();
      setStatus("정류장 수정 모드를 취소했습니다.", false);
      return;
    }

    if (observationAreaDrawMode) {
      stopObservationAreaDrawMode();
      refreshUI();
      setStatus("관찰 구역 그리기 모드를 취소했습니다.", false);
      return;
    }

    if (observationAreaMoveMode) {
      observationAreaMoveMode = false;
      refreshUI();
      setStatus("관찰 구역 이동 모드를 취소했습니다.", false);
      return;
    }

    if (observationAreaEditMode) {
      observationAreaEditMode = false;
      refreshUI();
      setStatus("관찰 구역 수정 모드를 취소했습니다.", false);
      return;
    }

    if (addPointMode) {
      setAddPointMode(false);
      clearDraftMarker();
      setStatus("정류장 추가 모드를 취소했습니다.", false);
    }
  }

  function bindUploadEvents() {
    dropzone.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropzone.classList.add("dragover");
    });

    dropzone.addEventListener("dragleave", () => {
      dropzone.classList.remove("dragover");
    });

    dropzone.addEventListener("drop", async (event) => {
      event.preventDefault();
      dropzone.classList.remove("dragover");

      try {
        await handleFiles(event.dataTransfer.files);
      } catch (error) {
        setStatus(error.message, true);
      }
    });

    fileInput.addEventListener("change", async (event) => {
      try {
        await handleFiles(event.target.files);
      } catch (error) {
        setStatus(error.message, true);
      } finally {
        fileInput.value = "";
      }
    });

    importRidershipCsvButtonEl?.addEventListener("click", () => {
      ridershipFileInputEl?.click();
    });

    ridershipFileInputEl?.addEventListener("change", async (event) => {
      try {
        await importRidershipCsvFile(event.target.files?.[0]);
      } catch (error) {
        setStatus(error.message, true);
      } finally {
        event.target.value = "";
      }
    });
  }

  function bindFormEvents() {
    ensureSaveDesignedPathButton();
    bindCollapsibleToolPanels();
    syncStatLabels();
    syncSectionTitles();
    syncOptimizationFeatureVisibility();
    updateAnalyzeButtonState();
    pointDetailsToggleEl.addEventListener("click", () => {
      toggleCollapsibleSection(pointDetailsSectionEl, pointDetailsToggleEl);
    });
    pointFormToggleEl.addEventListener("click", () => {
      toggleCollapsibleSection(pointFormSectionEl, pointFormToggleEl);
    });
    resetPointButtonEl.addEventListener(
      "click",
      () => {
        if (!selectedRouteName) {
          selectedRouteName = TEMP_NEW_ROUTE_NAME;
        }
      },
      true
    );
    pointFormEl.addEventListener(
      "submit",
      () => {
        if (!selectedRouteName) {
          selectedRouteName = TEMP_NEW_ROUTE_NAME;
        }
      },
      true
    );
    addPointButtonEl.addEventListener("click", () => {
      if (drawPathMode || editPathMode) {
        setStatus("경로 편집 중에는 포인트 추가 모드를 사용할 수 없습니다.", true);
        return;
      }

      if (addPointMode && addPointModeKind === POINT_CREATION_KIND_STOP) {
        setAddPointMode(false);
        setStatus("정류장 추가 모드를 종료했습니다.", false);
        return;
      }

      startPointCreationMode(POINT_CREATION_KIND_STOP);
    });

    addGuidancePointButtonEl?.addEventListener("click", () => {
      startPointCreationMode(POINT_CREATION_KIND_GUIDANCE);
    });

    editPointButtonEl.addEventListener("click", () => {
      if (relocatePointId) {
        stopRelocateMode();
        refreshUI();
        setStatus("정류장 수정 모드를 종료했습니다.", false);
        return;
      }
      handleStartPointEditMode();
    });

    resetPointButtonEl.addEventListener("click", () => {
      if (drawPathMode || editPathMode) {
        setStatus("경로 편집 중에는 새 정류장을 만들 수 없습니다.", true);
        return;
      }

      if (!selectedRouteName) {
        setStatus("정류장을 만들기 전에 노선을 먼저 선택하세요.", true);
        return;
      }

      selectedPointId = null;
      stopRelocateMode();
      clearForm();
      renderFormRouteOptions(selectedRouteName);
      setAddPointMode(true, POINT_CREATION_KIND_STOP);
      openPointFormSection();
      setStatus(`새 정류장 정보를 입력하세요. 현재 노선은 ${selectedRouteName} 입니다.`, false);
    });

    formRouteSelectEl.addEventListener("change", () => {
      const isNewRoute = formRouteSelectEl.value === NEW_ROUTE_VALUE;
      newRouteFieldEl.classList.toggle("is-visible", isNewRoute);
      if (isNewRoute) {
        newRouteNameEl.focus();
      } else {
        newRouteNameEl.value = "";
      }
    });

    startPathDrawButtonEl.addEventListener("click", startPathDrawMode);
    startPathEditButtonEl.addEventListener("click", handlePathEditButtonClick);
    designRouteButtonEl.addEventListener("click", handleDesignRoute);
    villagePrioritySelectEl.addEventListener("change", () => {
      updateVillageBusRouteSetting({ priority: villagePrioritySelectEl.value });
    });
    mergeRouteASelectEl.addEventListener("change", () => {
      mergeRouteAName = mergeRouteASelectEl.value;
      if (mergeRouteAName === mergeRouteBName) {
        mergeRouteBName = getRoutes().find((routeName) => routeName !== mergeRouteAName) || mergeRouteBName;
      }
      renderRouteMergePanel();
    });
    mergeRouteBSelectEl.addEventListener("change", () => {
      mergeRouteBName = mergeRouteBSelectEl.value;
      if (mergeRouteAName === mergeRouteBName) {
        mergeRouteAName = getRoutes().find((routeName) => routeName !== mergeRouteBName) || mergeRouteAName;
      }
      renderRouteMergePanel();
    });
    simpleMergeCheckboxEl?.addEventListener("change", renderRouteMergePanel);
    mergeRoutesButtonEl.addEventListener("click", handleMergeRoutes);
    viewMergedRouteButtonEl.addEventListener("click", handleViewMergedRoute);
    designVillageBusRouteButtonEl.addEventListener("click", () => {
      handleVillageBusDesignRoute(designVillageBusRouteButtonEl);
    });
    resetVillageBusRouteButtonEl.addEventListener("click", handleResetDesignedRoute);
    resetDesignedRouteButtonEl.addEventListener("click", handleResetDesignedRoute);
    showAllRoutesButtonEl.addEventListener("click", () => setAllRoutesVisible(true));
    hideAllRoutesButtonEl.addEventListener("click", () => setAllRoutesVisible(false));
    document.getElementById("add-route-group-button").addEventListener("click", () => editRouteGroup());
    routeGroupDialogEl.querySelector(".route-group-dialog-cancel").addEventListener("click", () => routeGroupDialogEl.close());
    finishPathButtonEl.addEventListener("click", handlePathFormSubmit);
    if (saveDesignedPathButtonEl) {
      saveDesignedPathButtonEl.addEventListener("click", handlePathFormSubmit);
    }
    cancelPathButtonEl.addEventListener("click", () => {
      stopPathModes();
      refreshUI();
      setStatus("경로 편집 모드를 취소했습니다.", false);
    });
    saveKmlButtonEl.addEventListener("click", handleSaveKml);
    saveResetButtonEl.addEventListener("click", handleSaveAndReset);
    exportRidershipCsvButtonEl?.addEventListener("click", downloadRidershipCsv);
    analyzeRoutesButtonEl.addEventListener("click", handleAnalyzeRoutesLocal);
    compareRouteGroupsButtonEl.addEventListener("click", handleCompareRouteGroups);
    if (OPTIMIZATION_FEATURE_ENABLED && optimizeRoutesButtonEl) {
      optimizeRoutesButtonEl.addEventListener("click", handleOptimizeRoutes);
    }
    analysisModalCloseEl.addEventListener("click", closeAnalysisModal);
    analysisOverlapToggleEl?.addEventListener("click", () => {
      setAnalysisOverlapVisible(!analysisOverlapVisible);
    });
    analysisCopyButtonEl?.addEventListener("click", handleCopyAnalysisText);
    analysisModalEl.addEventListener("click", (event) => {
      if (event.target === analysisModalEl) {
        closeAnalysisModal();
      }
    });
    routeTimeInlineModalBackEl?.addEventListener("click", () => {
      routeTimeInlineFrameEl?.contentDocument?.getElementById("back-to-simulation-console")?.click();
    });
    routeTimeInlineModalCloseEl?.addEventListener("click", closeRouteTimeInlineWindow);
    routeTimeInlineModalEl?.addEventListener("click", (event) => {
      if (event.target === routeTimeInlineModalEl) {
        closeRouteTimeInlineWindow();
      }
    });
    deletePointButtonEl.addEventListener("click", handleDeletePoint);
    movePointButtonEl.addEventListener("click", handleMovePoint);
    pointFormEl.addEventListener("submit", handleFormSubmit);
    routePointListEl?.addEventListener("contextmenu", (event) => {
      if (event.target.closest(".point-item") || event.target.closest(".point-list-context-menu")) {
        return;
      }
      showRoutePointListContextMenu(event);
    });
    pathRouteSelectEl.addEventListener("change", () => {
      const isNewRoute = pathRouteSelectEl.value === NEW_ROUTE_VALUE;
      pathNewRouteFieldEl.classList.toggle("is-visible", isNewRoute);
      if (isNewRoute) {
        pathNewRouteNameEl.focus();
      } else {
        pathNewRouteNameEl.value = "";
      }
    });
    deletePathButtonEl.addEventListener("click", handleDeletePath);
    mapSearchToggleEl?.addEventListener("click", () => {
      setMapSearchCollapsed(!mapSearchPanelEl?.classList.contains("is-collapsed"));
    });
    roadviewToggleEl?.addEventListener("click", toggleRoadviewPlacement);
    roadviewCloseEl?.addEventListener("click", closeRoadviewPanel);
    roadviewResizeHandleEl?.addEventListener("pointerdown", beginRoadviewResize);
    mapSearchFormEl?.addEventListener("submit", handleMapSearchSubmit);
    mapSearchClearEl?.addEventListener("click", () => {
      if (mapSearchInputEl) {
        mapSearchInputEl.value = "";
      }
      clearMapSearchResult();
      setStatus("지역 검색 결과를 초기화했습니다.", false);
    });
    startObservationAreaButtonEl?.addEventListener("click", () => {
      if (observationAreaDrawMode) {
        return;
      }
      startObservationAreaDrawMode();
    });
    updateObservationAreaButtonEl?.addEventListener("click", updateSelectedObservationAreaSettings);
    moveObservationAreaButtonEl?.addEventListener("click", toggleObservationAreaMoveMode);
    editObservationAreaButtonEl?.addEventListener("click", toggleObservationAreaEditMode);
    saveObservationAreaButtonEl?.addEventListener("click", saveObservationAreaDraft);
    cancelObservationAreaButtonEl?.addEventListener("click", () => {
      stopObservationAreaDrawMode();
      refreshUI();
      setStatus("관찰 구역 그리기 모드를 취소했습니다.", false);
    });
    observationAreaColorEl?.addEventListener("input", () => {
      if (observationAreaDrawMode || selectedObservationAreaId) {
        renderObservationAreas();
      }
    });
    helpButtonEl?.addEventListener("click", openHelpWindow);
    document.addEventListener("click", hidePointListContextMenu);
    document.addEventListener("contextmenu", (event) => {
      if (!event.target.closest(".point-item") && !event.target.closest(".point-list-context-menu")) {
        hidePointListContextMenu();
      }
    });
    document.addEventListener("mouseup", finishObservationAreaDrag);
    window.addEventListener("keydown", handleKeydown);
  }

  window.__wonderLinxRidership = {
    run(groupKey, options) {
      try {
        runRidershipGroupAnalysis(groupKey, options);
      } catch (error) {
        setStatus(error.message || "탑승객 분석 실행 중 오류가 발생했습니다.", true);
      }
    },
    showMap(reportId, categoryKey) {
      if (!latestRidershipAnalysisReport || latestRidershipAnalysisReport.id !== reportId) {
        setStatus("표시할 탑승객 분석 결과를 찾지 못했습니다. 다시 분석을 실행해 주세요.", true);
        return;
      }
      showRidershipAnalysisCategoryOnMap(latestRidershipAnalysisReport, categoryKey);
    },
    clearMap() {
      clearRidershipAnalysisMapFocus();
    },
  };

  window.__wonderLinxRouteTime = {
    async run(groupKey, options) {
      try {
        await runRouteTimeSimulation(groupKey, options);
      } catch (error) {
        appendRouteTimeSimulationLog(error.message || "운행시간 시뮬레이션 실행 중 오류가 발생했습니다.", true);
        setRouteTimeSimulationConsoleState({
          activeLabel: "Execution Failed",
          statusText: error.message || "운행시간 시뮬레이션 실행 중 오류가 발생했습니다.",
          progress: 100,
        });
        setStatus(error.message || "운행시간 시뮬레이션 실행 중 오류가 발생했습니다.", true);
      }
    },
    startFromSettings(groupKey, options) {
      startRouteTimeSimulationFromSettings(groupKey, options);
    },
    closeInlineWindow() {
      closeRouteTimeInlineWindow();
    },
    buildPendingWindowHtml(meta) {
      return buildRouteTimeSimulationPendingWindowHtml(meta);
    },
    attachConsoleWindow(targetWindow) {
      routeTimeConsoleWindowRef = targetWindow || null;
      routeTimeConsoleReportId = null;
    },
    normalizeOptions(options) {
      return normalizeRouteTimeSimulationOptions(options);
    },
    getDepartureSlotCount(options) {
      return buildSimulationDepartureSlots(normalizeRouteTimeSimulationOptions(options)).length;
    },
    download(reportId) {
      if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
        setStatus("다운로드할 운행시간 시뮬레이션 결과를 찾지 못했습니다. 다시 실행해 주세요.", true);
        return;
      }
      downloadRouteTimeSimulationExcel(latestRouteTimeSimulationReport);
    },
    showMap(reportId, routeName, departureTime) {
      openRouteTimeSimulationMapWindow(reportId, routeName, departureTime);
    },
    showLog(reportId, routeName, departureTime) {
      openRouteTimeSimulationLogWindow(reportId, routeName, departureTime);
    },
    showResults(reportId) {
      if (!latestRouteTimeSimulationReport || latestRouteTimeSimulationReport.id !== reportId) {
        setStatus("표시할 운행시간 시뮬레이션 결과를 찾지 못했습니다. 다시 실행해 주세요.", true);
        return false;
      }
      return openRouteTimeSimulationResultsWindow(latestRouteTimeSimulationReport);
    },
    showConsole: showRouteTimeSimulationConsole,
    async recalculateSegment(reportId, routeName, departureTime, segmentIndex, forcedWaypoint = null, forcedWaypointOrder = null) {
      return recalculateRouteTimeSegment(reportId, routeName, departureTime, segmentIndex, forcedWaypoint, forcedWaypointOrder);
    },
    async clearSegmentCorrection(reportId, routeName, departureTime, segmentIndex) {
      return clearRouteTimeSegmentCorrection(reportId, routeName, departureTime, segmentIndex);
    },
    getMapWindowHtml(reportId, routeName, departureTime) {
      return getRouteTimeSimulationMapWindowHtml(reportId, routeName, departureTime);
    },
    getMapWindowPayload(reportId, routeName, departureTime) {
      return getRouteTimeSimulationMapWindowPayload(reportId, routeName, departureTime);
    },
    getForcedPointDebugMeta(routeName, point) {
      const snapped = snapPointToRoutePathCoordinate(routeName, point);
      return {
        pathLat: Number(snapped.lat),
        pathLng: Number(snapped.lng),
        snapDistanceMeters: snapped.snapDistanceMeters == null ? null : Number(snapped.snapDistanceMeters),
      };
    },
    refreshMapWindow(targetWindow, reportId, routeName, departureTime) {
      writeRouteTimeSimulationMapWindow(targetWindow, reportId, routeName, departureTime);
    },
  };

  async function bootstrap() {
    try {
      bindUploadEvents();
      bindFormEvents();
      if (window.createWonderLinxPopulationGrid) {
        populationGridLayer = window.createWonderLinxPopulationGrid({
          getContext: () => ({
            routes: getRoutes(),
            selectedRoute: selectedRouteName,
            areas: observationAreas,
            getStops: getOperationalPointsInRoute,
          }),
          onChange: () => {
            if (!addPointMode && selectedPointId) renderPointDetails(getPointById(selectedPointId), false);
          },
        });
        void populationGridLayer.restore();
      }
      setCollapsibleSectionExpanded(pointDetailsSectionEl, pointDetailsToggleEl, false);
      setCollapsibleSectionExpanded(pointFormSectionEl, pointFormToggleEl, false);
      setEmptyDetails();
      setEmptyPathDetails();
      clearForm();
      fillPathForm(null);
      restoreWorkspaceFromStorage();
      try {
        await loadRidershipStoreFromServer();
      } catch (error) {
        console.warn(error);
      }
      renderRouteList();
      renderRoutePointList();
      if (!uploadedFileSummaries.length) {
        fileCountEl.textContent = "0";
      }
      updateCounts();

      if (redirectToPreferredOrigin()) {
        return;
      }

      setStatus("카카오맵 SDK를 불러오는 중입니다.", false);
      await loadKakaoMapSdk(config.appKey);
      initMap();
      refreshUI();
      if (uploadedPoints.length || uploadedPaths.length || customPoints.length || customPaths.length || observationAreas.length) {
        setStatus("이전 작업 상태를 복원했습니다.", false);
      }
      setStatus("준비되었습니다. 노선을 선택하고 정류장과 경로를 관리하세요.", false);
      await openLinkedDongdaemunRoute();
    } catch (error) {
      setStatus(error.message, true);
    }
  }

  bootstrap();
})();
