(function () {
  "use strict";

  const STORAGE_KEY = "commercial-weekly-dashboard-data-v1";
  const LEGACY_GROUP_STORAGE_KEY = "commercial-weekly-dashboard-group-v2";
  const GROUP_STORAGE_KEY = "commercial-weekly-dashboard-group-v3";
  const IMPORT_PARSER_VERSION = 3;
  const EDITS_STORAGE_KEY = "commercial-weekly-dashboard-edits-v1";
  const NEW_CONTENT_STORAGE_KEY = "commercial-weekly-dashboard-new-content-v1";
  const WATCH_STORAGE_KEY = "commercial-weekly-dashboard-watchlist-v1";
  const COMPLETION_STORAGE_KEY =
    "commercial-weekly-dashboard-completion-confirmations-v1";
  const TASK_STATE_STORAGE_KEY =
    "commercial-weekly-dashboard-coordination-task-state-v1";
  const PREVIOUS_GROUP_STORAGE_KEY =
    "commercial-weekly-dashboard-previous-group-v1";
  const SHARED_KV_BUCKET = "PnVDs5SG7VVH3MJvXAqGFA";
  const SHARED_KV_KEY = "shared-state";
  const SHARED_GITHUB_REPO = "debangww/debangww.github.io";
  const SHARED_GITHUB_BRANCH = "main";
  const SHARED_GITHUB_STATE_PATH = "shared-state.json";
  const SHARED_TOKEN_SESSION_KEY = "commercial-weekly-dashboard-shared-token";
  const UNLOCKED_DIVISIONS_SESSION_KEY =
    "commercial-weekly-dashboard-unlocked-divisions-v1";
  const DIVISION_ACCESS = {
    commercial: {
      label: "商用照明事业部",
      passwordHash:
        "ed946f65d2c785d90e827c5ffd879ce3b49c68d4c88013074176a7e73bc58bcf",
    },
    civil: {
      label: "民用照明事业部",
      passwordHash:
        "7768e375a15e957a64adf43f42e9c54666a035ab58596e198a4a497bb17d65e8",
    },
  };
  const EMBEDDED_GROUP = window.WEEKLY_GROUP_DATA;
  const STATUS_ORDER = [
    "项目计划中",
    "正常推进",
    "项目后延",
    "项目暂停",
    "正常完成",
    "状态未标注",
  ];
  const STAGE_ORDER = [
    "初始设计",
    "设计阶段",
    "设计定型",
    "大货阶段",
    "暂停",
    "终止",
    "完成",
  ];
  const PROJECT_STAGE_FLOW = [
    "初始设计",
    "设计阶段",
    "设计定型",
    "大货阶段",
  ];
  const DEVELOPER_ORDERS = {
    commercial: [
      "照明+产品开发一组",
      "照明+产品开发二组",
      "商用室内开发一组",
      "商用室内开发二组",
      "商用室内开发三组",
      "商用户外开发一组",
      "商用户外开发二组",
      "商用户外开发三组",
    ],
    civil: [
      "民用光源开发一组",
      "民用光源开发二组",
      "民用灯具开发一组",
      "民用灯具开发二组",
    ],
  };
  const COMMERCIAL_DEVELOPER_ALIASES = {
    "照明+智能控制组": "照明+产品开发二组",
    开发一组: "照明+产品开发一组",
    开发二组: "照明+产品开发二组",
    商用室内一组: "商用室内开发一组",
    商用室内二组: "商用室内开发二组",
    商用室内三组: "商用室内开发三组",
    商用户外一组: "商用户外开发一组",
    商用户外二组: "商用户外开发二组",
    商用户外三组: "商用户外开发三组",
  };
  const CIVIL_DEVELOPER_ALIASES = {
    民用光源一组: "民用光源开发一组",
    民用光源二组: "民用光源开发二组",
    民用灯具一组: "民用灯具开发一组",
    民用灯具二组: "民用灯具开发二组",
  };
  const DELAY_RESPONSIBILITY_COLUMNS = {
    commercial: {
      后延问题: "AO",
      责任部门: "AP",
      责任人: "AQ",
      "责任分类/现象": "AR",
    },
    civil: {
      后延问题: "AN",
      责任部门: "AO",
      责任人: "AP",
      "责任分类/现象": "AQ",
    },
  };
  const RISK_MANAGEMENT_COLUMNS = {
    commercial: {
      项目风险预兆: "BA",
      风险影响: "BB",
      责任部门: "BC",
    },
    civil: {
      项目风险预兆: "AX",
      风险影响: "AY",
      责任部门: "AZ",
    },
  };
  const STATUS_META = {
    项目计划中: {
      color: "var(--brand)",
      bg: "var(--brand-soft)",
      text: "#244bb8",
      dot: "var(--brand)",
    },
    正常推进: {
      color: "var(--teal)",
      bg: "var(--teal-soft)",
      text: "#08776b",
      dot: "var(--teal)",
    },
    项目后延: {
      color: "var(--red)",
      bg: "var(--red-soft)",
      text: "#b4232f",
      dot: "var(--red)",
    },
    项目暂停: {
      color: "#a61b29",
      bg: "#fde7e9",
      text: "#8f1724",
      dot: "#a61b29",
    },
    正常完成: {
      color: "var(--completed)",
      bg: "#edf3ff",
      text: "#2d65bb",
      dot: "var(--completed)",
    },
    状态未标注: {
      color: "var(--unknown)",
      bg: "#f1f3f6",
      text: "#596579",
      dot: "var(--unknown)",
    },
  };
  const DEVELOPER_COLORS = [
    "var(--brand)",
    "var(--teal)",
    "var(--violet)",
    "var(--amber)",
    "#4d78af",
    "#8c6d48",
    "#577f7c",
    "#7a6c9e",
  ];
  const OFFICE_ACCENTS = [
    ["#234fda", "#eef3ff"],
    ["#0e9f8d", "#e6f7f4"],
    ["#7657d6", "#f2eeff"],
    ["#d88a08", "#fff4dd"],
    ["#3a78d4", "#edf3ff"],
    ["#9a6d3e", "#f8efe6"],
    ["#40807a", "#eaf6f4"],
    ["#735f9d", "#f2eef9"],
  ];
  const FIELD_ALIASES = {
    id: ["NPI管理序号"],
    name: ["项目名称"],
    status: ["项目状态"],
    stage: ["项目阶段"],
    developer: ["开发处"],
    production: ["生产处"],
    category: ["项目品类"],
    customer: ["客户代码"],
    level: ["项目等级"],
    grade: ["项目等级(Ⅰ-Ⅴ)", "项目等级（Ⅰ-Ⅴ）"],
    recoverable: ["延期是否能挽回"],
    smallProjectCount: ["小项目数"],
    fixtureCount: ["裸灯号数"],
    specialist: ["NPI专员"],
    supervisor: ["项目主管"],
    salesperson: ["业务员"],
    salesOffice: ["业务处"],
    location: ["量产生产地"],
    launchDate: ["立项/企划时间"],
    completionMilestone: ["完成节点（立项）"],
    customerDue: ["客户要求\n完成时间", "客户要求完成时间"],
    committedDate: ["承诺完成时间"],
    actualProjectDate: ["实际完成项目时间"],
    forecastDate: ["预测计划\n本周", "预测计划本周"],
    lastForecastDate: ["预测计划\n(上周)", "预测计划(上周)"],
    trendDays: ["两周预测变化"],
    delayedSmallCount: ["延期小项目数"],
    delayedSmallIds: ["延期小项目号"],
    issue: ["后延问题"],
    responsibilityDepartment: ["责任部门"],
    responsibilityPerson: ["责任人"],
    responsibilityType: ["责任分类/现象"],
    varianceReason: ["差异原因"],
    remainingManagementDays: ["管控剩余时间"],
  };
  const SECTION_ORDER = [
    "项目基本信息",
    "项目完成时间管理",
    "项目进度管理",
    "延期责任管理",
    "项目状态",
  ];
  const RISK_FIELD_ORDER = ["项目风险预兆", "风险影响", "责任部门"];
  const EDITABLE_SECTIONS = new Set(["coordination"]);
  const MAINTAINED_DIVISION_KEYS = new Set(["commercial", "civil"]);

  let staleLegacyImportNoticePending = false;
  const initialGroupData = loadInitialGroupData();
  const initialDivisionKey =
    initialGroupData.meta.defaultDivision &&
    initialGroupData.divisions[initialGroupData.meta.defaultDivision]
      ? initialGroupData.meta.defaultDivision
      : "commercial";
  const unlockedDivisionKeys = loadUnlockedDivisionKeys();

  const state = {
    group: initialGroupData,
    activeDivisionKey: initialDivisionKey,
    data: initialGroupData.divisions[initialDivisionKey],
    page: "overview",
    filters: {
      status: "",
      developer: "",
      production: "",
    },
    archiveOffice: "",
    archiveSupervisor: "",
    selectedProjectKey: "",
    manualEdits: loadManualEdits(),
    newContentDiffs: loadNewContentDiffs(),
    watchedProjects: loadWatchedProjects(),
    completionConfirmations: loadCompletionConfirmations(),
    detailReturnPage: "archives",
    pendingCompletionProjectKey: "",
    pendingCompletionAction: "confirm",
    sharedStateUpdatedAt: "",
    sharedSyncConnected: Boolean(loadSharedToken()),
    explorerQuery: "",
    explorerLevel: "",
    explorerProjectKey: "",
    pendingFile: null,
    pendingAccessDivisionKey: "",
    taskStates: loadTaskStates(),
    hideCompletedTasks: false,
    editingTaskKey: "",
    addingTask: false,
    comparisonType: "all",
    previousGroup: loadPreviousGroup(),
  };

  const elements = {
    pageTitle: document.getElementById("page-title"),
    overviewView: document.getElementById("view-overview"),
    archivesView: document.getElementById("view-archives"),
    watchlistView: document.getElementById("view-watchlist"),
    comparisonView: document.getElementById("view-comparison"),
    watchlistContent: document.getElementById("watchlist-content"),
    watchSummary: document.getElementById("watch-summary"),
    watchNavCount: document.getElementById("watch-nav-count"),
    comparisonContent: document.getElementById("comparison-content"),
    comparisonSummary: document.getElementById("comparison-summary"),
    kpiGrid: document.getElementById("kpi-grid"),
    officeIndex: document.getElementById("office-index"),
    activeFilters: document.getElementById("active-filters"),
    statusContent: document.getElementById("status-content"),
    levelContent: document.getElementById("level-content"),
    developerContent: document.getElementById("developer-content"),
    phaseContent: document.getElementById("phase-content"),
    categoryContent: document.getElementById("category-content"),
    projectDetailSearch: document.getElementById("project-detail-search"),
    projectDetailLevelFilter: document.getElementById("project-detail-level-filter"),
    projectDetailList: document.getElementById("project-detail-list"),
    projectInfoPreview: document.getElementById("project-info-preview"),
    projectTableBody: document.getElementById("project-table-body"),
    projectListCaption: document.getElementById("project-list-caption"),
    archiveSelect: document.getElementById("archive-select"),
    archiveClear: document.getElementById("archive-clear"),
    officeOverviewBack: document.getElementById("office-overview-back"),
    archiveSelectorPanel: document.querySelector(".archive-selector-panel"),
    archiveLayout: document.getElementById("archive-layout"),
    officeFilterPanel: document.getElementById("office-filter-panel"),
    archiveDirectory: document.getElementById("archive-directory"),
    archiveDetail: document.getElementById("archive-detail"),
    archiveTotalCount: document.getElementById("archive-total-count"),
    coverageDevelopers: document.getElementById("coverage-developers"),
    coverageProduction: document.getElementById("coverage-production"),
    syncModal: document.getElementById("sync-modal"),
    completionModal: document.getElementById("completion-modal"),
    completionTitle: document.getElementById("completion-title"),
    completionDescription: document.getElementById("completion-description"),
    confirmCompletion: document.getElementById("confirm-completion"),
    undoAllCompletions: document.getElementById("undo-all-completions"),
    sharedSyncButton: document.getElementById("shared-sync-button"),
    sharedSyncLabel: document.getElementById("shared-sync-label"),
    sharedSyncModal: document.getElementById("shared-sync-modal"),
    sharedTokenInput: document.getElementById("shared-token-input"),
    sharedSyncMessage: document.getElementById("shared-sync-message"),
    sharedSyncStatusDot: document.getElementById("shared-sync-status-dot"),
    sharedSyncStatusTitle: document.getElementById("shared-sync-status-title"),
    sharedSyncStatusCopy: document.getElementById("shared-sync-status-copy"),
    connectSharedSync: document.getElementById("connect-shared-sync"),
    disconnectSharedSync: document.getElementById("disconnect-shared-sync"),
    divisionAccessModal: document.getElementById("division-access-modal"),
    divisionAccessForm: document.getElementById("division-access-form"),
    divisionAccessName: document.getElementById("division-access-name"),
    divisionAccessInput: document.getElementById("division-access-input"),
    divisionAccessSubmit: document.getElementById("division-access-submit"),
    divisionAccessMessage: document.getElementById("division-access-message"),
    celebrationCanvas: document.getElementById("celebration-canvas"),
    workbookFile: document.getElementById("workbook-file"),
    fileDropTitle: document.getElementById("file-drop-title"),
    fileDropDetail: document.getElementById("file-drop-detail"),
    importMessage: document.getElementById("import-message"),
    importData: document.getElementById("import-data"),
    resetData: document.getElementById("reset-data"),
    toast: document.getElementById("toast"),
  };

  let toastTimer = null;
  let coordinationSaveTimer = null;
  let celebrationAnimationFrame = null;
  let dataRefreshInProgress = false;
  let sharedRefreshInProgress = false;

  init();

  function init() {
    bindEvents();
    initializeDivisionAccess();
    updateCoreMeetingNav();
    updateMeta();
    renderAll();
    updateSharedSyncControl();
    window.setTimeout(() => refreshSharedState({ silent: true }), 1000);
    window.setInterval(updateMeta, 60 * 60 * 1000);
    window.setTimeout(checkForPublishedDataUpdate, 1500);
    window.setInterval(checkForPublishedDataUpdate, 60 * 1000);
    window.setInterval(() => refreshSharedState({ silent: true }), 20 * 1000);
    window.addEventListener("focus", checkForPublishedDataUpdate);
    window.addEventListener("focus", () =>
      refreshSharedState({ silent: true })
    );
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        checkForPublishedDataUpdate();
        refreshSharedState({ silent: true });
      }
    });
  }

  function loadUnlockedDivisionKeys() {
    try {
      const stored = window.sessionStorage.getItem(
        UNLOCKED_DIVISIONS_SESSION_KEY
      );
      const parsed = stored ? JSON.parse(stored) : [];
      const validKeys = Array.isArray(parsed)
        ? parsed.filter(
            (divisionKey) =>
              typeof divisionKey === "string" &&
              DIVISION_ACCESS[divisionKey]
          )
        : [];
      return new Set(validKeys.length ? [validKeys[validKeys.length - 1]] : []);
    } catch (error) {
      console.warn("Division access state could not be loaded.", error);
      return new Set();
    }
  }

  function saveUnlockedDivisionKeys() {
    try {
      window.sessionStorage.setItem(
        UNLOCKED_DIVISIONS_SESSION_KEY,
        JSON.stringify([...unlockedDivisionKeys])
      );
    } catch (error) {
      console.warn("Division access state could not be saved.", error);
    }
  }

  function isDivisionUnlocked(divisionKey) {
    return unlockedDivisionKeys.has(divisionKey);
  }

  function initializeDivisionAccess() {
    if (isDivisionUnlocked(state.activeDivisionKey)) {
      setDivisionAccessLocked(false);
      return;
    }
    showDivisionAccessGate(state.activeDivisionKey);
  }

  function setDivisionAccessLocked(locked) {
    document.body.classList.toggle("is-access-locked", locked);
    document.body.classList.toggle("modal-open", locked);
    const navigation = document.querySelector(".app-topnav");
    const application = document.querySelector(".app-shell");
    if (navigation) {
      navigation.inert = locked;
    }
    if (application) {
      application.inert = locked;
    }
  }

  function showDivisionAccessGate(divisionKey) {
    const access = DIVISION_ACCESS[divisionKey];
    if (!access) {
      return;
    }
    state.pendingAccessDivisionKey = divisionKey;
    elements.divisionAccessName.textContent = access.label;
    document.querySelectorAll("[data-access-division]").forEach((button) => {
      const selected = button.dataset.accessDivision === divisionKey;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    elements.divisionAccessInput.value = "";
    elements.divisionAccessSubmit.disabled = false;
    elements.divisionAccessSubmit.textContent = "进入";
    setDivisionAccessMessage("");
    elements.divisionAccessModal.hidden = false;
    setDivisionAccessLocked(true);
    window.setTimeout(() => elements.divisionAccessInput.focus(), 60);
  }

  function closeDivisionAccessGate() {
    elements.divisionAccessModal.hidden = true;
    state.pendingAccessDivisionKey = "";
    setDivisionAccessLocked(false);
    if (staleLegacyImportNoticePending) {
      staleLegacyImportNoticePending = false;
      window.setTimeout(
        () =>
          showToast(
            "数据读取规则已更新，请重新导入最新 WPS 表格以刷新当前数据。"
          ),
        250
      );
    }
  }

  function setDivisionAccessMessage(message, isError = false) {
    elements.divisionAccessMessage.textContent = message;
    elements.divisionAccessMessage.hidden = !message;
    elements.divisionAccessMessage.classList.toggle("is-error", isError);
  }

  async function hashDivisionPassword(password) {
    const encoded = new TextEncoder().encode(password);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return [...new Uint8Array(digest)]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
  }

  function launchCelebration(originElement) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const canvas = elements.celebrationCanvas;
    const context = canvas?.getContext("2d");
    if (!context) {
      return;
    }
    if (celebrationAnimationFrame) {
      window.cancelAnimationFrame(celebrationAnimationFrame);
    }

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewportWidth * pixelRatio);
    canvas.height = Math.round(viewportHeight * pixelRatio);
    canvas.style.width = `${viewportWidth}px`;
    canvas.style.height = `${viewportHeight}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, viewportWidth, viewportHeight);

    const originRect = originElement.getBoundingClientRect();
    const originX = originRect.left + originRect.width / 2;
    const originY = originRect.top + originRect.height / 2;
    const colors = ["#38BDF8", "#F59E0B", "#FB7185"];
    const particles = Array.from({ length: 68 }, (_, index) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.18;
      const speed = 4.5 + Math.random() * 6.5;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 4,
        aspect: 0.55 + Math.random() * 0.45,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.34,
        color: colors[index % colors.length],
        delay: Math.random() * 45,
      };
    });

    const duration = 800;
    let startTime = null;
    let previousTime = null;
    canvas.hidden = false;

    function drawFrame(timestamp) {
      if (startTime === null) {
        startTime = timestamp;
      }
      const elapsed = timestamp - startTime;
      const frameScale =
        previousTime === null
          ? 1
          : Math.min((timestamp - previousTime) / (1000 / 60), 2.2);
      previousTime = timestamp;
      context.clearRect(0, 0, viewportWidth, viewportHeight);

      const fade =
        Math.min(1, elapsed / 80) *
        Math.max(0, 1 - Math.max(0, elapsed - 260) / 540);
      particles.forEach((particle) => {
        if (elapsed < particle.delay) {
          return;
        }
        particle.vx *= 0.986 ** frameScale;
        particle.vy += 0.22 * frameScale;
        particle.x += particle.vx * frameScale;
        particle.y += particle.vy * frameScale;
        particle.rotation += particle.spin * frameScale;

        const particleHeight = particle.size * particle.aspect;
        context.save();
        context.globalAlpha = fade;
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.fillStyle = particle.color;
        context.fillRect(
          -particle.size / 2,
          -particleHeight / 2,
          particle.size,
          particleHeight
        );
        context.restore();
      });

      if (elapsed < duration) {
        celebrationAnimationFrame = window.requestAnimationFrame(drawFrame);
      } else {
        window.cancelAnimationFrame(celebrationAnimationFrame);
        celebrationAnimationFrame = null;
        context.clearRect(0, 0, viewportWidth, viewportHeight);
        canvas.hidden = true;
      }
    }

    celebrationAnimationFrame = window.requestAnimationFrame(drawFrame);
  }

  async function handleDivisionAccessSubmit(event) {
    event.preventDefault();
    const divisionKey =
      state.pendingAccessDivisionKey || state.activeDivisionKey;
    const access = DIVISION_ACCESS[divisionKey];
    const password = elements.divisionAccessInput.value.trim();
    if (!access) {
      return;
    }
    if (!/^\d{4}$/.test(password)) {
      setDivisionAccessMessage("请输入四位数字密码。", true);
      elements.divisionAccessInput.focus();
      return;
    }

    elements.divisionAccessSubmit.disabled = true;
    elements.divisionAccessSubmit.textContent = "验证中…";
    setDivisionAccessMessage("");
    try {
      const passwordHash = await hashDivisionPassword(password);
      if (passwordHash !== access.passwordHash) {
        setDivisionAccessMessage("密码错误，请重新输入。", true);
        elements.divisionAccessInput.select();
        return;
      }

      unlockedDivisionKeys.clear();
      unlockedDivisionKeys.add(divisionKey);
      saveUnlockedDivisionKeys();
      launchCelebration(elements.divisionAccessSubmit);
      await new Promise((resolve) => window.setTimeout(resolve, 420));
      closeDivisionAccessGate();
      if (divisionKey !== state.activeDivisionKey) {
        switchDivision(divisionKey);
      } else {
        showToast(`已进入${access.label}。`);
      }
    } catch (error) {
      console.error(error);
      setDivisionAccessMessage("验证失败，请刷新页面后重试。", true);
    } finally {
      elements.divisionAccessSubmit.disabled = false;
      elements.divisionAccessSubmit.textContent = "进入";
    }
  }

  function loadInitialGroupData() {
    try {
      if (window.localStorage.getItem(LEGACY_GROUP_STORAGE_KEY)) {
        staleLegacyImportNoticePending = true;
      }
      const stored = window.localStorage.getItem(GROUP_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const usesCurrentParser =
          parsed?.meta?.importParserVersion === IMPORT_PARSER_VERSION;
        if (!usesCurrentParser) {
          staleLegacyImportNoticePending = true;
        }
        const storedPeriod = groupPeriodNumber(parsed);
        const embeddedPeriod = groupPeriodNumber(EMBEDDED_GROUP);
        if (
          isValidGroup(parsed) &&
          usesCurrentParser &&
          (storedPeriod > embeddedPeriod ||
            (storedPeriod === embeddedPeriod &&
              groupRevision(parsed) >= groupRevision(EMBEDDED_GROUP)))
        ) {
          return normalizeGroupDeveloperNames(parsed);
        }
      }
    } catch (error) {
      console.warn("Stored dashboard group could not be loaded.", error);
    }
    return normalizeGroupDeveloperNames(cloneData(EMBEDDED_GROUP));
  }

  function groupPeriodNumber(group) {
    return Math.max(
      0,
      ...Object.values(group?.divisions || {}).map((dataset) => {
        const match = String(dataset?.meta?.period || "").match(/\d+/);
        return match ? Number(match[0]) : 0;
      })
    );
  }

  function groupRevision(group) {
    const timestamp = Date.parse(group?.meta?.generatedAt || "");
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  function parsePublishedGroupData(source) {
    const marker = "window.WEEKLY_GROUP_DATA = ";
    const start = source.indexOf(marker);
    const end = source.lastIndexOf(";");
    if (start < 0 || end <= start) {
      throw new Error("发布数据格式无法识别。");
    }
    return JSON.parse(source.slice(start + marker.length, end));
  }

  async function checkForPublishedDataUpdate() {
    if (
      dataRefreshInProgress ||
      !["http:", "https:"].includes(window.location.protocol) ||
      document.activeElement?.closest?.("[data-coordination-editor]")
    ) {
      return;
    }
    dataRefreshInProgress = true;
    try {
      const response = await fetch(`data.js?refresh=${Date.now()}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        return;
      }
      const publishedGroup = parsePublishedGroupData(await response.text());
      if (
        !isValidGroup(publishedGroup) ||
        groupRevision(publishedGroup) <= groupRevision(state.group)
      ) {
        return;
      }
      const selectedIdentity = currentProject()
        ? projectIdentity(currentProject())
        : "";
      state.group = publishedGroup;
      if (!state.group.divisions[state.activeDivisionKey]) {
        state.activeDivisionKey = state.group.meta.defaultDivision;
      }
      state.data = state.group.divisions[state.activeDivisionKey];
      state.selectedProjectKey = selectedIdentity
        ? state.data.projects.find(
            (project) => projectIdentity(project) === selectedIdentity
          )?.key || ""
        : "";
      updateMeta();
      renderAll();
      switchPage(state.page);
      showToast("检测到已发布的新数据，页面已自动刷新。");
    } catch (error) {
      console.warn("Published data refresh could not be completed.", error);
    } finally {
      dataRefreshInProgress = false;
    }
  }

  function cloneData(value) {
    if (typeof structuredClone === "function") {
      return structuredClone(value);
    }
    return JSON.parse(JSON.stringify(value));
  }

  function isValidDataset(dataset) {
    return Boolean(
      dataset &&
        dataset.meta &&
        Array.isArray(dataset.projects) &&
        dataset.projects.length > 0 &&
        dataset.projects.every((project) => project.name && project.raw)
    );
  }

  function isValidGroup(group) {
    return Boolean(
      group &&
        group.meta &&
        group.divisions &&
        Object.values(group.divisions).some((dataset) => isValidDataset(dataset))
    );
  }

  function updateMeta() {
    const { meta } = state.data;
    const groupName = state.group.meta.groupName || "通用照明事业群";
    const divisionName = meta.divisionName || state.activeDivisionKey;
    const formattedDate = formatDate(meta.asOf);
    const currentWeek = isoWeekInfo(new Date());
    const dataWeek = isoWeekInfo(new Date(`${meta.asOf}T12:00:00`));
    const currentWeekLabel = `WK${String(currentWeek.week).padStart(2, "0")}`;
    const currentWeekRange = formatWeekRange(currentWeek);
    const isStale = currentWeek.year !== dataWeek.year || currentWeek.week !== dataWeek.week;
    const maintenanceEnabled = isCurrentDivisionMaintained();

    document.title = "项目周报";
    setText("top-period", currentWeekLabel);
    setText("top-as-of", currentWeekRange);
    setText("top-data-version", `数据 ${meta.period}${isStale ? " · 待同步" : ""}`);
    setText("overview-current-week", currentWeekLabel);
    setText("overview-current-range", currentWeekRange);
    setText("overview-data-version", `数据 ${meta.period}${isStale ? " · 待同步" : ""}`);
    setText("sidebar-period", meta.period);
    setText("sidebar-source-name", meta.sourceName);
    setText("sidebar-updated", `截至 ${formattedDate}`);
    setText("filter-data-period", `本周 ${currentWeekLabel}`);
    setText(
      "filter-data-updated",
      `${currentWeekRange} · ${divisionName} · 数据 ${meta.period}`
    );
    setText("modal-division", divisionName);
    setText("modal-period", meta.period);
    setText(
      "modal-source-meta",
      `${meta.sourceName} · 数据时间 ${formatDateTime(meta.sourceUpdatedAt)}`
    );
    document.getElementById("wps-link").href = meta.wpsUrl;
    document.getElementById("wps-link").hidden = !maintenanceEnabled;
    document.getElementById("modal-wps-link").href = meta.wpsUrl;
    const syncButton = document.querySelector("[data-open-sync]");
    if (syncButton) {
      syncButton.hidden = !maintenanceEnabled;
      syncButton.disabled = !maintenanceEnabled;
    }
    const readOnlyStatus = document.getElementById("readonly-division-status");
    if (readOnlyStatus) {
      readOnlyStatus.hidden = maintenanceEnabled;
      readOnlyStatus.textContent = `${divisionName} · 仅查看`;
    }
    document.querySelectorAll(".division-tab").forEach((tab) => {
      const active = tab.dataset.division === state.activeDivisionKey;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    document.body.dataset.division = state.activeDivisionKey;
    const periodChip = document.querySelector(".period-chip");
    periodChip?.classList.toggle("is-stale", isStale);
    if (periodChip) {
      periodChip.title = `本周 ${currentWeekLabel}（${currentWeekRange}）；当前数据版本 ${meta.period}`;
    }
    document
      .getElementById("filter-data-updated")
      ?.classList.toggle("is-stale", isStale);
    document
      .getElementById("overview-data-version")
      ?.classList.toggle("is-stale", isStale);
  }

  function isCurrentDivisionMaintained() {
    return MAINTAINED_DIVISION_KEYS.has(state.activeDivisionKey);
  }

  function loadSharedToken() {
    try {
      return window.sessionStorage.getItem(SHARED_TOKEN_SESSION_KEY) || "";
    } catch (error) {
      console.warn("Shared token could not be loaded.", error);
      return "";
    }
  }

  function saveSharedToken(token) {
    if (token) {
      window.sessionStorage.setItem(SHARED_TOKEN_SESSION_KEY, token);
    } else {
      window.sessionStorage.removeItem(SHARED_TOKEN_SESSION_KEY);
    }
    state.sharedSyncConnected = Boolean(token);
    updateSharedSyncControl();
  }

  function updateSharedSyncControl() {
    const available = isCurrentDivisionMaintained();
    elements.sharedSyncButton.hidden = !available;
    elements.sharedSyncButton.classList.toggle(
      "is-connected",
      state.sharedSyncConnected
    );
    elements.sharedSyncLabel.textContent = state.sharedSyncConnected
      ? "共享已连接"
      : "共享同步";
    elements.sharedSyncStatusDot.classList.toggle(
      "is-connected",
      state.sharedSyncConnected
    );
    elements.sharedSyncStatusTitle.textContent = state.sharedSyncConnected
      ? "共享编辑已连接"
      : "尚未连接共享编辑";
    elements.sharedSyncStatusCopy.textContent = state.sharedSyncConnected
      ? "协调事项和完成状态会保存到 GitHub 共享数据，其他同事会自动收到更新。"
      : "查看网页无需登录；编辑同事输入管理员提供的共享秘钥即可修改。";
    elements.connectSharedSync.hidden = state.sharedSyncConnected;
    elements.disconnectSharedSync.hidden = !state.sharedSyncConnected;
    elements.sharedTokenInput.disabled = state.sharedSyncConnected;
  }

  function setSharedSyncMessage(message, isError = false) {
    elements.sharedSyncMessage.textContent = message;
    elements.sharedSyncMessage.hidden = !message;
    elements.sharedSyncMessage.classList.toggle("is-error", isError);
  }

  function openSharedSyncModal() {
    if (!isCurrentDivisionMaintained()) {
      return;
    }
    updateSharedSyncControl();
    setSharedSyncMessage("");
    elements.sharedTokenInput.value = "";
    elements.sharedSyncModal.hidden = false;
    document.body.classList.add("modal-open");
    if (!state.sharedSyncConnected) {
      elements.sharedTokenInput.focus();
    }
  }

  function closeSharedSyncModal() {
    elements.sharedSyncModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function usesGitHubSharedKey(token) {
    return /^(github_pat_|ghp_|gho_)/i.test(String(token || ""));
  }

  function githubHeaders(token, includeJson = false) {
    return {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "X-GitHub-Api-Version": "2022-11-28",
      ...(includeJson ? { "Content-Type": "application/json" } : {}),
    };
  }

  function decodeBase64Utf8(content) {
    const binary = window.atob(String(content || "").replace(/\s+/g, ""));
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0)
    );
    return new TextDecoder().decode(bytes);
  }

  function encodeBase64Utf8(content) {
    const bytes = new TextEncoder().encode(content);
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return window.btoa(binary);
  }

  function sharedServiceHeaders(token, includeJson = false) {
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(includeJson ? { "Content-Type": "application/json" } : {}),
    };
  }

  function emptySharedState() {
    return { version: 1, updatedAt: "", updates: {} };
  }

  async function fetchGitHubSharedFileWithToken(token) {
    const response = await fetch(
      `https://api.github.com/repos/${SHARED_GITHUB_REPO}/contents/${SHARED_GITHUB_STATE_PATH}?ref=${SHARED_GITHUB_BRANCH}`,
      { headers: githubHeaders(token), cache: "no-store" }
    );
    if (response.status === 404) {
      return { data: emptySharedState(), sha: "" };
    }
    if (!response.ok) {
      throw new Error(`读取共享数据失败（HTTP ${response.status}）。`);
    }
    const body = await response.json();
    const data = JSON.parse(decodeBase64Utf8(body.content));
    return {
      data: {
        ...emptySharedState(),
        ...data,
        updates:
          data.updates && typeof data.updates === "object" ? data.updates : {},
      },
      sha: body.sha || "",
    };
  }

  async function fetchGitHubPublicSharedState() {
    const timestamp = Date.now();
    const sources = [
      `${new URL("shared-state.json", window.location.href).href}?refresh=${timestamp}`,
      `https://raw.githubusercontent.com/${SHARED_GITHUB_REPO}/${SHARED_GITHUB_BRANCH}/${SHARED_GITHUB_STATE_PATH}?refresh=${timestamp}`,
      `https://api.github.com/repos/${SHARED_GITHUB_REPO}/contents/${SHARED_GITHUB_STATE_PATH}?ref=${SHARED_GITHUB_BRANCH}&refresh=${timestamp}`,
    ];
    let lastError = null;
    for (const url of sources) {
      try {
        const response = await fetch(url, {
          headers: githubHeaders(""),
          cache: "no-store",
        });
        if (response.status === 404) {
          return null;
        }
        if (!response.ok) {
          lastError = new Error(`读取共享数据失败（HTTP ${response.status}）。`);
          continue;
        }
        const parsed = url.includes("/contents/")
          ? JSON.parse(decodeBase64Utf8((await response.json()).content))
          : JSON.parse(await response.text());
        return {
          ...emptySharedState(),
          ...parsed,
          updates:
            parsed.updates && typeof parsed.updates === "object"
              ? parsed.updates
              : {},
        };
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error("读取共享数据失败。");
  }

  async function fetchSharedFileWithToken(token) {
    if (usesGitHubSharedKey(token)) {
      return fetchGitHubSharedFileWithToken(token);
    }
    const response = await fetch(
      `https://kvdb.io/${SHARED_KV_BUCKET}/${SHARED_KV_KEY}?refresh=${Date.now()}`,
      {
        headers: sharedServiceHeaders(token),
        cache: "no-store",
      }
    );
    if (response.status === 404) {
      return { data: emptySharedState(), sha: "" };
    }
    if (!response.ok) {
      throw new Error(`读取共享数据失败（HTTP ${response.status}）。`);
    }
    const data = JSON.parse(await response.text());
    return {
      data: {
        ...emptySharedState(),
        ...data,
        updates: data.updates && typeof data.updates === "object" ? data.updates : {},
      },
      sha: response.headers.get("ETag") || "",
    };
  }

  async function fetchPublicSharedState() {
    try {
      const response = await fetch(
        `https://kvdb.io/${SHARED_KV_BUCKET}/${SHARED_KV_KEY}?refresh=${Date.now()}`,
        { cache: "no-store" }
      );
      if (response.ok) {
        const parsed = JSON.parse(await response.text());
        return {
          ...emptySharedState(),
          ...parsed,
          updates:
            parsed.updates && typeof parsed.updates === "object"
              ? parsed.updates
              : {},
        };
      }
    } catch (error) {
      console.warn("Primary shared state could not be read.", error);
    }
    return fetchGitHubPublicSharedState();
  }

  function sharedTimestamp(value) {
    const timestamp = Date.parse(value || "");
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  function mergeSharedStateIntoLocal(sharedState) {
    let changed = false;
    Object.entries(sharedState.updates || {}).forEach(([identity, update]) => {
      if (update?.coordination?.period) {
        const current = state.manualEdits?.[identity]?.coordination;
        if (
          !current ||
          sharedTimestamp(update.coordination.updatedAt) >
            sharedTimestamp(current.updatedAt)
        ) {
          state.manualEdits[identity] = state.manualEdits[identity] || {};
          state.manualEdits[identity].coordination = cloneData(
            update.coordination
          );
          changed = true;
        }
      }
      if (update?.completion) {
        const sharedCompletion = update.completion;
        const current =
          state.completionConfirmations?.[identity] || null;
        if (
          sharedTimestamp(
            sharedCompletion.updatedAt || sharedCompletion.confirmedAt
          ) >= sharedTimestamp(current?.updatedAt || current?.confirmedAt)
        ) {
          if (sharedCompletion.confirmed) {
            state.completionConfirmations[identity] = {
              confirmedAt:
                sharedCompletion.confirmedAt ||
                sharedCompletion.updatedAt ||
                new Date().toISOString(),
              updatedAt: sharedCompletion.updatedAt || "",
              period: sharedCompletion.period,
            };
          } else {
            delete state.completionConfirmations[identity];
          }
          changed = true;
        }
      }
    });
    Object.entries(sharedState.watchedProjects || {}).forEach(
      ([identity, sharedWatch]) => {
        const current = state.watchedProjects?.[identity] || null;
        const sharedTime = sharedTimestamp(
          sharedWatch?.updatedAt || sharedWatch?.addedAt
        );
        const currentTime = sharedTimestamp(
          current?.updatedAt || current?.addedAt
        );
        if (sharedTime >= currentTime) {
          state.watchedProjects[identity] = {
            watched: sharedWatch?.watched !== false,
            addedAt: sharedWatch?.addedAt || "",
            updatedAt:
              sharedWatch?.updatedAt ||
              sharedWatch?.addedAt ||
              new Date().toISOString(),
          };
          changed = true;
        }
      }
    );
    if (changed) {
      window.localStorage.setItem(
        EDITS_STORAGE_KEY,
        JSON.stringify(state.manualEdits)
      );
      window.localStorage.setItem(
        COMPLETION_STORAGE_KEY,
        JSON.stringify(state.completionConfirmations)
      );
      window.localStorage.setItem(
        WATCH_STORAGE_KEY,
        JSON.stringify(state.watchedProjects)
      );
    }
    state.sharedStateUpdatedAt = sharedState.updatedAt || "";
    return changed;
  }

  async function refreshSharedState({ silent = true, force = false } = {}) {
    if (
      sharedRefreshInProgress ||
      !["http:", "https:"].includes(window.location.protocol) ||
      document.activeElement?.closest?.("[data-coordination-editor]")
    ) {
      return;
    }
    sharedRefreshInProgress = true;
    try {
      const token = loadSharedToken();
      let shared;
      if (token) {
        const sharedFile = await fetchSharedFileWithToken(token);
        shared = sharedFile.data;
        if (mergeLocalChangesIntoSharedState(shared)) {
          shared.version = 1;
          shared.updatedAt = new Date().toISOString();
          if (
            !(await writeSharedState(
              token,
              shared,
              sharedFile.sha,
              "同步本机关注项目"
            ))
          ) {
            throw new Error("共享数据发生并发更新，请稍后重试。");
          }
          state.sharedStateUpdatedAt = shared.updatedAt;
        }
      } else {
        shared = await fetchPublicSharedState();
      }
      if (
        !shared ||
        (!force &&
          shared.updatedAt &&
          shared.updatedAt <= state.sharedStateUpdatedAt)
      ) {
        return;
      }
      const changed = mergeSharedStateIntoLocal(shared);
      if (changed) {
        updateMeta();
        renderAll();
        if (!silent) {
          showToast("共享编辑数据已更新。");
        }
      }
    } catch (error) {
      console.warn("Shared state refresh failed.", error);
      if (!silent) {
        setSharedSyncMessage(error.message, true);
      }
    } finally {
      sharedRefreshInProgress = false;
    }
  }

  function mergeLocalChangesIntoSharedState(sharedState) {
    let changed = false;
    Object.entries(state.manualEdits || {}).forEach(([identity, edits]) => {
      const coordination = edits?.coordination;
      if (
        !manualEditMatchesPeriod(coordination, state.data.meta.period) ||
        !coordination?.text
      ) {
        return;
      }
      sharedState.updates[identity] = sharedState.updates[identity] || {};
      const remote = sharedState.updates[identity].coordination;
      if (
        !remote ||
        sharedTimestamp(coordination.updatedAt) >
          sharedTimestamp(remote.updatedAt)
      ) {
        sharedState.updates[identity].coordination = cloneData(coordination);
        changed = true;
      }
    });
    Object.entries(state.completionConfirmations || {}).forEach(
      ([identity, completion]) => {
        if (completion.period !== state.data.meta.period) {
          return;
        }
        sharedState.updates[identity] = sharedState.updates[identity] || {};
        const remote = sharedState.updates[identity].completion;
        if (
          !remote ||
          sharedTimestamp(completion.updatedAt || completion.confirmedAt) >
            sharedTimestamp(remote.updatedAt || remote.confirmedAt)
        ) {
          sharedState.updates[identity].completion = {
            confirmed: true,
            confirmedAt: completion.confirmedAt,
            updatedAt:
              completion.updatedAt || completion.confirmedAt,
            period: completion.period,
          };
          changed = true;
        }
      }
    );
    sharedState.watchedProjects = sharedState.watchedProjects || {};
    Object.entries(state.watchedProjects || {}).forEach(([identity, localWatch]) => {
      const remoteWatch = sharedState.watchedProjects[identity];
      const localTime = sharedTimestamp(
        localWatch?.updatedAt || localWatch?.addedAt
      );
      const remoteTime = sharedTimestamp(
        remoteWatch?.updatedAt || remoteWatch?.addedAt
      );
      if (!remoteWatch || localTime > remoteTime) {
        sharedState.watchedProjects[identity] = cloneData(localWatch);
        changed = true;
      }
    });
    return changed;
  }

  async function writeGitHubSharedState(token, data, sha, message) {
    const response = await fetch(
      `https://api.github.com/repos/${SHARED_GITHUB_REPO}/contents/${SHARED_GITHUB_STATE_PATH}`,
      {
        method: "PUT",
        headers: githubHeaders(token, true),
        body: JSON.stringify({
          message,
          content: encodeBase64Utf8(JSON.stringify(data, null, 2)),
          branch: SHARED_GITHUB_BRANCH,
          ...(sha ? { sha } : {}),
        }),
      }
    );
    if (response.status === 409) {
      return false;
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("共享秘钥无效、已过期或没有编辑权限。");
      }
      throw new Error(`保存共享数据失败（HTTP ${response.status}）。`);
    }
    return true;
  }

  async function writeSharedState(token, data, sha, message) {
    if (usesGitHubSharedKey(token)) {
      return writeGitHubSharedState(token, data, sha, message);
    }
    const response = await fetch(
      `https://kvdb.io/${SHARED_KV_BUCKET}/${SHARED_KV_KEY}`,
      {
        method: "POST",
        headers: {
          ...sharedServiceHeaders(token, true),
          ...(sha ? { "If-Match": sha } : {}),
        },
        body: JSON.stringify(data),
      }
    );
    if ([409, 412].includes(response.status)) {
      return false;
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("共享秘钥无效或已过期。");
      }
      throw new Error(`保存共享数据失败（HTTP ${response.status}）。`);
    }
    return true;
  }

  async function mutateSharedState(mutator, message) {
    const token = loadSharedToken();
    if (!token) {
      return null;
    }
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const { data, sha } = await fetchSharedFileWithToken(token);
      mutator(data);
      data.version = 1;
      data.updatedAt = new Date().toISOString();
      if (await writeSharedState(token, data, sha, message)) {
        state.sharedStateUpdatedAt = data.updatedAt;
        return data;
      }
    }
    throw new Error("共享数据发生并发更新，请稍后重试。");
  }

  async function pushSharedCoordination(project, coordination) {
    if (!loadSharedToken()) {
      return;
    }
    try {
      const identity = projectIdentity(project);
      await mutateSharedState((data) => {
        data.updates[identity] = data.updates[identity] || {};
        if (coordination) {
          data.updates[identity].coordination = cloneData(coordination);
        } else {
          delete data.updates[identity].coordination;
          if (!Object.keys(data.updates[identity]).length) {
            delete data.updates[identity];
          }
        }
      }, "更新共享协调事项");
    } catch (error) {
      console.error(error);
      showToast(`共享保存失败：${error.message}`);
    }
  }

  async function pushSharedWatchlist(identity, project) {
    if (!loadSharedToken()) {
      return;
    }
    try {
      await mutateSharedState((data) => {
        data.watchedProjects = data.watchedProjects || {};
        data.watchedProjects[identity] = cloneData(
          state.watchedProjects[identity]
        );
      }, `${isWatched(project) ? "更新关注" : "取消关注"}：${project.name || displayProjectId(project)}`);
    } catch (error) {
      console.error(error);
      showToast(`关注项目共享保存失败：${error.message}`);
    }
  }

  async function pushSharedCompletion(project, confirmed) {
    if (!loadSharedToken()) {
      return;
    }
    try {
      const identity = projectIdentity(project);
      const now = new Date().toISOString();
      await mutateSharedState((data) => {
        data.updates[identity] = data.updates[identity] || {};
        data.updates[identity].completion = {
          confirmed,
          confirmedAt: confirmed ? now : "",
          updatedAt: now,
          period: state.data.meta.period,
        };
      }, confirmed ? "共享确认项目完成" : "共享撤销项目完成");
    } catch (error) {
      console.error(error);
      showToast(`共享完成状态保存失败：${error.message}`);
    }
  }

  async function pushSharedCompletionResets(identities, period) {
    if (!loadSharedToken() || !identities.length) {
      return;
    }
    const now = new Date().toISOString();
    try {
      await mutateSharedState((data) => {
        identities.forEach((identity) => {
          data.updates[identity] = data.updates[identity] || {};
          data.updates[identity].completion = {
            confirmed: false,
            confirmedAt: "",
            updatedAt: now,
            period,
          };
        });
      }, "共享撤销全部完成确认");
    } catch (error) {
      console.error(error);
      showToast(`共享撤销失败：${error.message}`);
    }
  }

  async function connectSharedSync() {
    const token = elements.sharedTokenInput.value.trim();
    if (!token) {
      setSharedSyncMessage("请输入管理员提供的共享秘钥。", true);
      return;
    }
    elements.connectSharedSync.disabled = true;
    setSharedSyncMessage("正在验证共享秘钥…");
    try {
      const tokenFile = await fetchSharedFileWithToken(token);
      mergeSharedStateIntoLocal(tokenFile.data);
      const outgoing = cloneData(tokenFile.data);
      mergeLocalChangesIntoSharedState(outgoing);
      outgoing.updatedAt = new Date().toISOString();
      const writeSucceeded = await writeSharedState(
        token,
        outgoing,
        tokenFile.sha,
        "连接共享编辑"
      );
      if (!writeSucceeded) {
        throw new Error("共享数据正在被其他同事更新，请重试。");
      }
      saveSharedToken(token);
      state.sharedStateUpdatedAt =
        outgoing.updatedAt || tokenFile.data.updatedAt || "";
      updateMeta();
      renderAll();
      setSharedSyncMessage("共享编辑已连接，修改将自动同步。");
      showToast("共享编辑已连接。");
      window.setTimeout(closeSharedSyncModal, 500);
    } catch (error) {
      console.error(error);
      saveSharedToken("");
      setSharedSyncMessage(error.message, true);
    } finally {
      elements.connectSharedSync.disabled = false;
    }
  }

  function disconnectSharedSync() {
    saveSharedToken("");
    setSharedSyncMessage("已断开共享编辑，网页修改仍会保存在当前浏览器。");
    showToast("已断开共享编辑。");
  }

  function renderAll() {
    renderOverview();
    renderArchiveSelector();
    renderArchive();
    renderWatchlist();
    renderComparison();
    updateCompletionResetControl();
    updateSharedSyncControl();
  }

  function renderOverview() {
    const allProjects = state.data.projects;
    const developers = uniqueSorted(allProjects.map((project) => projectDeveloper(project)));
    const productionOffices = uniqueSorted(
      allProjects.map((project) => normalizeProduction(project.production))
    );

    setText("coverage-developers", `${developers.length} 个开发处`);
    setText("coverage-production", `${productionOffices.length} 个生产处`);
    setText("archive-total-count", String(allProjects.length));

    renderActiveFilters();
    renderKpis();
    renderStatusPanel();
    renderLevelPanel();
    renderDeveloperPanel();
    renderPhasePanel();
    renderCategoryPanel();
    renderProjectExplorer();

    elements.officeIndex.innerHTML = uniqueDeveloperNames()
      .map(
        (developer, index) => {
          const [accent, soft] = OFFICE_ACCENTS[index % OFFICE_ACCENTS.length];
          return `
          <button class="office-index-item ${
            state.archiveOffice === developer ? "is-selected" : ""
          }" type="button" data-open-office="${escapeAttr(
            developer
          )}" style="--office-accent:${accent};--office-soft:${soft}">
            <span class="office-index-icon">
              <svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg>
            </span>
            <span class="office-index-name">${escapeHTML(developer)}</span>
          </button>
        `;
        }
      )
      .join("");
  }

  function renderActiveFilters() {
    const chips = [];
    if (state.filters.status) {
      chips.push(filterChip("状态", state.filters.status, "status"));
    }
    if (state.filters.developer) {
      chips.push(filterChip("开发处", state.filters.developer, "developer"));
    }
    if (state.filters.production) {
      chips.push(filterChip("生产处", state.filters.production, "production"));
    }

    if (!chips.length) {
      elements.activeFilters.innerHTML = "";
      return;
    }

    elements.activeFilters.innerHTML =
      '<span class="filter-strip-label">当前联动筛选</span>' +
      chips.join("") +
      '<button class="filter-clear" type="button" data-clear-all-filters>清除全部</button>';
  }

  function renderSidebarFilters() {
    const statusProjects = filterProjects({ ignore: "status" });
    const statusCounts = countBy(
      statusProjects,
      (project) => project.status || "状态未标注"
    );
    const statuses = orderedStatuses(Object.keys(statusCounts));
    elements.summaryStatusFilter.innerHTML = statuses
      .map((status) => {
        const meta = statusMeta(status);
        return `
          <button
            class="sidebar-filter-option ${
              state.filters.status === status ? "is-selected" : ""
            }"
            type="button"
            data-filter-status="${escapeAttr(status)}"
            style="--filter-color:${meta.dot};--filter-soft:${meta.bg}"
          >
            <i></i>
            <span>${escapeHTML(status)}</span>
            <strong>${statusCounts[status]}</strong>
          </button>
        `;
      })
      .join("");

    const developerOptions = uniqueDeveloperNames();
    elements.summaryDeveloperFilter.innerHTML =
      '<option value="">全部开发处</option>' +
      developerOptions
        .map(
          (developer) =>
            `<option value="${escapeAttr(developer)}" ${
              state.filters.developer === developer ? "selected" : ""
            }>${escapeHTML(developer)}</option>`
        )
        .join("");

    const productions = uniqueSorted(
      state.data.projects.map((project) => normalizeProduction(project.production))
    );
    elements.summaryProductionFilter.innerHTML =
      '<option value="">全部生产处</option>' +
      productions
        .map(
          (production) =>
            `<option value="${escapeAttr(production)}" ${
              state.filters.production === production ? "selected" : ""
            }>${escapeHTML(production)}</option>`
        )
        .join("");
  }

  function filterChip(label, value, key) {
    return `
      <button class="filter-chip" type="button" data-clear-filter="${escapeAttr(key)}">
        ${escapeHTML(label)}：${escapeHTML(value)}
        <svg class="icon" aria-hidden="true"><use href="#icon-close"></use></svg>
      </button>
    `;
  }

  function renderKpis() {
    const projects = filterProjects({ ignore: "status" });
    const normal = projects.filter((project) => project.status === "正常推进").length;
    const delayed = projects.filter((project) => project.status === "项目后延");
    const paused = projects.filter((project) => project.status === "项目暂停").length;
    const developers = countBy(projects, (project) => projectDeveloper(project));
    const productionOffices = countBy(projects, (project) =>
      normalizeProduction(project.production)
    );
    const recoverable = delayed.filter((project) => {
      return rawValue(project, FIELD_ALIASES.recoverable) === "是";
    }).length;
    const pct = projects.length ? Math.round((normal / projects.length) * 100) : 0;

    const cards = [
      {
        key: "",
        index: "01",
        icon: "icon-project",
        label: "项目总量",
        value: projects.length,
        unit: "个",
        ratio: 100,
        meta: `<strong>${Object.keys(developers).length}</strong> 个开发处 · <strong>${Object.keys(
          productionOffices
        ).length}</strong> 个生产处`,
        accent: "var(--brand)",
        accentSoft: "var(--brand-soft)",
        accentBorder: "rgb(35 79 218 / 22%)",
      },
      {
        key: "正常推进",
        index: "02",
        icon: "icon-check",
        label: "正常推进",
        value: normal,
        unit: "个",
        ratio: pct,
        meta: `<strong>${pct}%</strong> 占当前范围`,
        accent: "var(--teal)",
        accentSoft: "var(--teal-soft)",
        accentBorder: "rgb(14 159 141 / 22%)",
      },
      {
        key: "项目后延",
        index: "03",
        icon: "icon-alert",
        label: "项目后延",
        value: delayed.length,
        unit: "个",
        ratio: projects.length
          ? Math.round((delayed.length / projects.length) * 100)
          : 0,
        meta: `<strong>${recoverable}</strong> 个可挽回`,
        accent: "var(--amber)",
        accentSoft: "var(--amber-soft)",
        accentBorder: "rgb(216 138 8 / 24%)",
      },
      {
        key: "项目暂停",
        index: "04",
        icon: "icon-pause",
        label: "项目暂停",
        value: paused,
        unit: "个",
        ratio: projects.length ? Math.round((paused / projects.length) * 100) : 0,
        meta: "本期周报记录",
        accent: "var(--slate)",
        accentSoft: "var(--slate-soft)",
        accentBorder: "rgb(100 116 139 / 20%)",
      },
    ];

    elements.kpiGrid.innerHTML = cards
      .map((card) => {
        const selected = card.key && state.filters.status === card.key;
        return `
          <button
            class="kpi-card ${selected ? "is-selected" : ""}"
            type="button"
            data-filter-status="${escapeAttr(card.key)}"
            style="--accent:${card.accent};--accent-soft:${card.accentSoft};--accent-border:${card.accentBorder}"
          >
            <span class="kpi-top">
              <span class="kpi-heading">
                <span class="kpi-icon">
                  <svg class="icon" aria-hidden="true"><use href="#${card.icon}"></use></svg>
                </span>
                <span class="kpi-label">${escapeHTML(card.label)}</span>
              </span>
              <span class="kpi-index">${card.index}</span>
            </span>
            <span class="kpi-value-row">
              <span class="kpi-value">${card.value}</span>
              <span class="kpi-unit">${escapeHTML(card.unit)}</span>
            </span>
            <span class="kpi-meta">${card.meta}</span>
            <span class="kpi-progress">
              <i style="--width:${card.ratio}%"></i>
            </span>
          </button>
        `;
      })
      .join("");
  }

  function renderStatusPanel() {
    const projects = filterProjects({ ignore: "status" });
    const counts = countBy(projects, (project) => project.status || "状态未标注");
    const statuses = orderedStatuses(Object.keys(counts));
    const total = projects.length;

    if (!total) {
      elements.statusContent.innerHTML = emptyPanel("当前筛选范围暂无项目");
      return;
    }

    let cursor = 0;
    const segments = [];
    statuses.forEach((status) => {
      const count = counts[status] || 0;
      const start = cursor;
      cursor += (count / total) * 100;
      segments.push(`${statusMeta(status).color} ${start.toFixed(3)}% ${cursor.toFixed(3)}%`);
    });

    const legend = statuses
      .map((status) => {
        const count = counts[status] || 0;
        const percent = Math.round((count / total) * 100);
        const selected = state.filters.status === status;
        const meta = statusMeta(status);
        return `
          <button
            class="status-row ${selected ? "is-selected" : ""}"
            type="button"
            data-filter-status="${escapeAttr(status)}"
            style="--status-color:${meta.color}"
          >
            <span class="status-swatch"></span>
            <span class="status-name">${escapeHTML(status)}</span>
            <span class="status-number">${count}</span>
            <span class="status-percent">${percent}%</span>
          </button>
        `;
      })
      .join("");

    elements.statusContent.innerHTML = `
      <div class="status-donut" style="--donut:conic-gradient(${segments.join(",")})">
        <div class="status-donut-center">
          <strong>${total}</strong>
          <span>当前范围项目</span>
        </div>
      </div>
      <div class="status-legend">${legend}</div>
    `;
  }

  function renderLevelPanel() {
    const projects = filterProjects();
    const levelCounts = {
      L1: { total: 0, delayed: 0 },
      L2: { total: 0, delayed: 0 },
      L3: { total: 0, delayed: 0 },
    };
    let unclassifiedLevels = 0;
    projects.forEach((project) => {
      const level = rawValue(project, FIELD_ALIASES.level).toUpperCase();
      if (Object.hasOwn(levelCounts, level)) {
        levelCounts[level].total += 1;
        if (project.status === "项目后延") {
          levelCounts[level].delayed += 1;
        }
      } else {
        unclassifiedLevels += 1;
      }
    });
    const levelTotal =
      levelCounts.L1.total + levelCounts.L2.total + levelCounts.L3.total;
    const levelColors = {
      L1: "var(--brand)",
      L2: "var(--teal)",
      L3: "var(--amber)",
    };
    let levelCursor = 0;
    const levelSegments = Object.entries(levelCounts).map(([level, counts]) => {
      const start = levelCursor;
      levelCursor += levelTotal ? (counts.total / levelTotal) * 100 : 0;
      return `${levelColors[level]} ${start.toFixed(3)}% ${levelCursor.toFixed(3)}%`;
    });
    const levelMaximum = Math.max(
      ...Object.values(levelCounts).map((counts) => counts.total),
      1
    );
    const levelMarkup = Object.entries(levelCounts)
      .map(
        ([level, counts]) => `
          <button
            class="level-compare-row ${
              state.explorerLevel === level ? "is-selected" : ""
            }"
            type="button"
            data-level-filter="${level}"
            aria-label="查看 ${level} 项目"
          >
            <span class="level-code" style="--level-color:${levelColors[level]}">${level}</span>
            <span class="level-row-meta">后延率 ${percentage(counts.delayed, counts.total)}</span>
            <span class="level-tracks">
              <span class="level-track">
                <i style="--width:${Math.max((counts.total / levelMaximum) * 100, 3)}%;--level-color:${
                levelColors[level]
              }"></i>
              </span>
              <span class="level-track">
                <i style="--width:${
                  counts.delayed
                    ? Math.max((counts.delayed / levelMaximum) * 100, 2)
                    : 0
                }%;--level-color:var(--amber)"></i>
              </span>
            </span>
            <strong>${counts.total}</strong>
            <em>${counts.delayed}</em>
          </button>
        `
      )
      .join("");

    elements.levelContent.innerHTML = `
      <div class="level-stack" style="--level-stack:linear-gradient(to right, ${levelSegments.join(
        ","
      )})"></div>
      ${renderComparisonLegend()}
      <div class="level-value-head">
        <span>总数</span>
        <span>后延</span>
      </div>
      <div class="level-comparison-list">${levelMarkup}</div>
      ${
        unclassifiedLevels
          ? `<small class="level-note">另有 ${unclassifiedLevels} 个项目未分级</small>`
          : ""
      }
    `;
  }

  function renderDeveloperPanel() {
    const projects = filterProjects({ ignore: "developer" });
    const entries = uniqueDeveloperNames()
      .map((developer) => {
        const developerProjects = projects.filter(
          (project) => projectDeveloper(project) === developer
        );
        return {
          label: developer,
          total: developerProjects.length,
          delayed: developerProjects.filter((project) => project.status === "项目后延").length,
        };
      })
      .filter((entry) => entry.total > 0);
    const maximum = Math.max(...entries.map((entry) => entry.total), 1);

    if (!entries.length) {
      elements.developerContent.innerHTML = emptyPanel("当前筛选范围暂无项目");
      return;
    }

    elements.developerContent.innerHTML =
      renderComparisonLegend() +
      `<div class="comparison-list">` +
      entries
        .map((entry) => {
        const selected = state.filters.developer === entry.label;
        return `
          <button
            class="comparison-row ${selected ? "is-selected" : ""}"
            type="button"
            data-filter-developer="${escapeAttr(entry.label)}"
          >
            <span class="comparison-label">
              <span>${escapeHTML(entry.label)}</span>
              <small>后延率 ${percentage(entry.delayed, entry.total)}</small>
            </span>
            <span class="comparison-values">
              <strong>${entry.total}</strong>
              <em>${entry.delayed}</em>
            </span>
            ${renderComparisonTracks(entry, maximum)}
          </button>
        `;
      })
        .join("") +
      `</div>`;
  }

  function renderProductionPanel() {
    const projects = filterProjects({ ignore: "production" });
    const counts = countBy(projects, (project) => normalizeProduction(project.production));
    const entries = Object.entries(counts).sort(sortCountDesc);
    const maximum = entries[0]?.[1] || 1;

    if (!entries.length) {
      elements.productionContent.innerHTML = emptyPanel("当前筛选范围暂无项目");
      return;
    }

    elements.productionContent.innerHTML = entries
      .map(([production, count]) => {
        const selected = state.filters.production === production;
        return `
          <button
            class="production-item ${selected ? "is-selected" : ""}"
            type="button"
            data-filter-production="${escapeAttr(production)}"
          >
            <span class="production-name" title="${escapeAttr(production)}">${escapeHTML(
              production
            )}</span>
            <span class="production-count">${count}</span>
            <span class="production-bar">
              <span style="--width:${Math.max((count / maximum) * 100, 3)}%"></span>
            </span>
          </button>
        `;
      })
      .join("");
  }

  function renderPhasePanel() {
    const projects = filterProjects();
    const entries = STAGE_ORDER
      .map((stage) => {
        const stageProjects = projects.filter(
          (project) => canonicalStage(project.stage) === stage
        );
        return {
          label: stage,
          total: stageProjects.length,
          delayed: stageProjects.filter((project) => project.status === "项目后延").length,
        };
      })
      .filter((entry) => entry.total > 0);
    const maximum = Math.max(...entries.map((entry) => entry.total), 1);

    if (!entries.length) {
      elements.phaseContent.innerHTML = emptyPanel("当前筛选范围暂无项目");
      return;
    }

    elements.phaseContent.innerHTML =
      renderComparisonLegend() +
      `<div class="comparison-list comparison-list-static">` +
      entries
        .map(
          (entry) => `
          <div class="comparison-row">
            <span class="comparison-label">
              <span>${escapeHTML(entry.label)}</span>
              <small>后延率 ${percentage(entry.delayed, entry.total)}</small>
            </span>
            <span class="comparison-values">
              <strong>${entry.total}</strong>
              <em>${entry.delayed}</em>
            </span>
            ${renderComparisonTracks(entry, maximum)}
          </div>
        `
      )
        .join("") +
      `</div>`;
  }

  function renderCategoryPanel() {
    const projects = filterProjects();
    const counts = countBy(projects, (project) => project.category || "未标注");
    const entries = Object.entries(counts).sort(sortCountDesc);
    if (!entries.length) {
      elements.categoryContent.innerHTML = emptyPanel("当前筛选范围暂无项目");
      return;
    }

    const leading = entries.slice(0, 7);
    const remainingTotal = entries
      .slice(7)
      .reduce((total, [, count]) => total + count, 0);
    const visibleEntries =
      remainingTotal > 0
        ? [...leading, ["其他品类", remainingTotal]]
        : leading;
    const maximum = visibleEntries[0]?.[1] || 1;
    const total = projects.length;

    elements.categoryContent.innerHTML = `
      <div class="category-lead">
        <div>
          <span>项目最集中品类</span>
          <strong>${escapeHTML(visibleEntries[0][0])}</strong>
        </div>
        <b>${percentage(visibleEntries[0][1], total)}</b>
      </div>
      <div class="category-list">
        ${visibleEntries
          .map(
            ([category, count], index) => `
              <div class="category-row">
                <span class="category-rank">${String(index + 1).padStart(2, "0")}</span>
                <span class="category-name">${escapeHTML(category)}</span>
                <span class="category-track">
                  <i style="--width:${Math.max((count / maximum) * 100, 3)}%"></i>
                </span>
                <strong>${count}</strong>
                <small>${percentage(count, total)}</small>
              </div>
            `
          )
          .join("")}
      </div>
    `;
  }

  function renderProjectExplorer() {
    elements.projectDetailSearch.value = state.explorerQuery;
    elements.projectDetailLevelFilter.value = state.explorerLevel;
    const query = normalizeLabel(state.explorerQuery);
    const levelFilter = state.explorerLevel.toUpperCase();
    const projects = filterProjects()
      .filter((project) => {
        const level = rawValue(project, FIELD_ALIASES.level).toUpperCase();
        if (levelFilter && level !== levelFilter) {
          return false;
        }
        if (!query) {
          return true;
        }
        return [
          project.name,
          project.id,
          project.customer,
          project.category,
          projectDeveloper(project),
          projectSupervisor(project),
        ].some((value) => normalizeLabel(value).includes(query));
      })
      .sort(compareProjectRisk);

    if (
      state.explorerProjectKey &&
      !projects.some((project) => project.key === state.explorerProjectKey)
    ) {
      state.explorerProjectKey = "";
    }
    if (!state.explorerProjectKey && state.explorerLevel && projects.length) {
      state.explorerProjectKey = projects[0].key;
    }

    elements.projectDetailList.innerHTML = projects.length
      ? projects
          .map((project) => {
            const level = rawValue(project, FIELD_ALIASES.level) || "—";
            const selected = project.key === state.explorerProjectKey;
            const completed = isCompletionConfirmed(project);
            const paused = project.status === "项目暂停";
            return `
              <button
                class="project-detail-row ${selected ? "is-selected" : ""} ${
                  paused ? "is-paused" : ""
                }"
                type="button"
                data-explorer-project="${escapeAttr(project.key)}"
              >
                <span class="project-detail-identity">
                  <small>${escapeHTML(displayProjectId(project))} · ${escapeHTML(
                    project.customer || "无客户代码"
                  )}</small>
                  <strong>${
                    completed
                      ? '<span class="project-completion-check"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg></span>'
                      : ""
                  }${escapeHTML(project.name)}</strong>
                  <span>${escapeHTML(projectDeveloper(project))} · ${escapeHTML(
                    projectSupervisor(project)
                  )}</span>
                </span>
                <span class="project-detail-tags">
                  <span>${escapeHTML(canonicalStage(project.stage))}</span>
                  <span>${escapeHTML(level)}</span>
                  ${statusPill(project.status)}
                </span>
                <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-chevron"></use></svg>
              </button>
            `;
          })
          .join("")
      : `<p class="project-explorer-empty">没有匹配的项目</p>`;

    const selectedProject = projects.find(
      (project) => project.key === state.explorerProjectKey
    );
    if (!selectedProject) {
      elements.projectInfoPreview.innerHTML = `
        <div class="project-preview-empty">
          <span class="project-preview-empty-icon">
            <svg class="icon" aria-hidden="true"><use href="#icon-project"></use></svg>
          </span>
          <strong>选择一个项目查看信息</strong>
          <p>列表共 ${projects.length} 个项目，可按名称、NPI、客户和等级筛选。</p>
        </div>
      `;
      return;
    }

    const forecast = formatDate(rawValue(selectedProject, FIELD_ALIASES.forecastDate)) || "待补充";
    const commitment =
      formatDate(rawValue(selectedProject, FIELD_ALIASES.committedDate)) || "待补充";
    const remainingDays =
      rawValue(selectedProject, FIELD_ALIASES.remainingManagementDays) || "—";
    const actualCompletion = evaluateActualCompletionDate(
      rawValue(selectedProject, FIELD_ALIASES.actualProjectDate)
    );
    const issue =
      rawValue(selectedProject, FIELD_ALIASES.issue).split(/\r?\n/)[0] || "本期无后延问题";
    elements.projectInfoPreview.innerHTML = `
      <div class="project-preview-title">
        <div>
          <span>${escapeHTML(displayProjectId(selectedProject))}</span>
          <h4>${
            isCompletionConfirmed(selectedProject)
              ? '<span class="project-completion-check"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg></span>'
              : ""
          }${escapeHTML(selectedProject.name)}</h4>
        </div>
        ${statusPill(selectedProject.status)}
      </div>
      <div class="project-preview-tags">
        <span>${escapeHTML(selectedProject.developer)}</span>
        <span>${escapeHTML(projectSupervisor(selectedProject))}</span>
        <span>${escapeHTML(canonicalStage(selectedProject.stage))}</span>
        <span>${escapeHTML(rawValue(selectedProject, FIELD_ALIASES.level) || "—")}</span>
      </div>
      <dl class="project-preview-facts">
        <div><dt>客户代码</dt><dd>${escapeHTML(selectedProject.customer || "—")}</dd></div>
        <div><dt>项目品类</dt><dd>${escapeHTML(selectedProject.category)}</dd></div>
        <div><dt>承诺完成</dt><dd>${escapeHTML(commitment)}</dd></div>
        <div><dt>本周预测</dt><dd>${escapeHTML(forecast)}</dd></div>
        <div><dt>实际完成</dt><dd class="${
          actualCompletion.status === "invalid" ? "data-value-warning" : ""
        }" title="${escapeAttr(actualCompletion.raw)}">${escapeHTML(
          actualCompletion.display
        )}</dd></div>
        <div><dt>剩余管理天数</dt><dd>${escapeHTML(remainingDays)}</dd></div>
        <div><dt>NPI 专员</dt><dd>${escapeHTML(
          rawValue(selectedProject, FIELD_ALIASES.specialist) || "—"
        )}</dd></div>
      </dl>
      <div class="project-preview-risk">
        <span>当前后延问题</span>
        <p>${escapeHTML(issue)}</p>
      </div>
      <button
        class="button button-primary project-preview-open"
        type="button"
        data-open-project="${escapeAttr(selectedProject.key)}"
        data-project-return="archives"
      >
        查看完整项目周报
        <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-arrow"></use></svg>
      </button>
    `;
  }

  function renderComparisonLegend() {
    return `
      <div class="comparison-legend">
        <span><i class="legend-dot legend-total"></i>项目总数</span>
        <span><i class="legend-dot legend-delayed"></i>项目后延</span>
      </div>
    `;
  }

  function renderComparisonTracks(entry, maximum) {
    return `
      <span class="comparison-tracks">
        <span class="comparison-track">
          <i class="comparison-fill comparison-fill-total" style="--width:${Math.max(
            (entry.total / maximum) * 100,
            2
          )}%"></i>
        </span>
        <span class="comparison-track">
          <i class="comparison-fill comparison-fill-delayed" style="--width:${
            entry.delayed ? Math.max((entry.delayed / maximum) * 100, 2) : 0
          }%"></i>
        </span>
      </span>
    `;
  }

  function percentage(value, total) {
    if (!total) {
      return "0%";
    }
    return `${Math.round((value / total) * 100)}%`;
  }

  function renderProjectTable() {
    const filtered = filterProjects();
    const source = filtered.length || hasActiveFilters() ? filtered : state.data.projects;
    const projects = [...source].sort(compareProjectRisk).slice(0, 9);

    elements.projectListCaption.textContent = hasActiveFilters()
      ? `${filtered.length} 个匹配项目 · 按风险排序展示前 ${Math.min(filtered.length, 9)} 项`
      : "按项目风险与预测变化排序 · 展示前 9 项";

    if (!projects.length) {
      elements.projectTableBody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-table">当前筛选条件下没有匹配项目</td>
        </tr>
      `;
      return;
    }

    elements.projectTableBody.innerHTML = projects
      .map(
        (project) => `
          <tr data-open-project="${escapeAttr(project.key)}" tabindex="0">
            <td>
              <span class="project-name-cell">
                <strong title="${escapeAttr(project.name)}">${escapeHTML(project.name)}</strong>
                <small>${escapeHTML(displayProjectId(project))}${
                  project.customer ? ` · ${escapeHTML(project.customer)}` : ""
                }</small>
              </span>
            </td>
            <td>${escapeHTML(projectDeveloper(project))}</td>
            <td>${escapeHTML(normalizeProduction(project.production))}</td>
            <td>${escapeHTML(canonicalStage(project.stage))}</td>
            <td>${statusPill(project.status)}</td>
            <td>${escapeHTML(formatDate(rawValue(project, FIELD_ALIASES.forecastDate)) || "待补充")}</td>
            <td>
              <span class="row-action">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-arrow"></use></svg>
              </span>
            </td>
          </tr>
        `
      )
      .join("");
  }

  function renderArchiveSelector() {
    const officeProjects = state.data.projects.filter(
      (project) => projectDeveloper(project) === state.archiveOffice
    );
    const supervisorCounts = countBy(
      officeProjects,
      (project) => projectSupervisor(project)
    );
    const supervisors = Object.entries(supervisorCounts).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN")
    );
    if (state.archiveSupervisor && !supervisorCounts[state.archiveSupervisor]) {
      state.archiveSupervisor = "";
    }
    elements.archiveSelect.innerHTML =
      `<option value="">全部项目主管（${officeProjects.length} 个项目）</option>` +
      supervisors
        .map(
          ([supervisor, count]) => `
            <option value="${escapeAttr(supervisor)}" ${
              supervisor === state.archiveSupervisor ? "selected" : ""
            }>
              ${escapeHTML(supervisor)}（${count} 个项目）
            </option>
          `
        )
        .join("");
    elements.archiveSelect.value = state.archiveSupervisor;
  }

  function renderArchiveDirectory() {
    const office = state.archiveOffice;
    const allOfficeProjects = state.data.projects
      .filter((project) => projectDeveloper(project) === office)
      .sort(compareProjectRisk);
    const supervisorCounts = countBy(allOfficeProjects, (project) =>
      projectSupervisor(project)
    );
    const supervisors = Object.entries(supervisorCounts).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN")
    );
    const projects = allOfficeProjects.filter(
      (project) =>
        !state.archiveSupervisor ||
        projectSupervisor(project) === state.archiveSupervisor
    );
    const statusCounts = countBy(projects, (project) => project.status || "状态未标注");
    const delayed = statusCounts["项目后延"] || 0;
    const normal = statusCounts["正常推进"] || 0;
    const paused = statusCounts["项目暂停"] || 0;
    const statusLine = orderedStatuses(Object.keys(statusCounts))
      .map(
        (status) => `
          <span class="mini-status" style="--dot-color:${statusMeta(status).dot}">
            ${escapeHTML(status)} ${statusCounts[status]}
          </span>
        `
      )
      .join("");
    const taskColumns = orderedStatuses(Object.keys(statusCounts))
      .map((status) => {
        const columnProjects = projects.filter(
          (project) => (project.status || "状态未标注") === status
        );
        const meta = statusMeta(status);
        return `
          <section class="task-column" style="--task-color:${meta.dot};--task-soft:${meta.bg}">
            <header class="task-column-head">
              <span><i></i>${escapeHTML(status)}</span>
              <strong>${columnProjects.length}</strong>
            </header>
            <div class="task-column-list">
              ${columnProjects.map((project) => renderProjectOverviewCard(project)).join("")}
            </div>
          </section>
        `;
      })
      .join("");

    elements.archiveDirectory.innerHTML = `
      <div class="detail-return-bar office-return-bar">
        <button class="detail-return-button" type="button" data-return-office-list>
          <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-arrow"></use></svg>
          返回开发处
        </button>
        <span>${escapeHTML(office)} · 项目任务看板</span>
      </div>
      <section class="office-project-overview">
        <header class="office-overview-head">
          <div class="office-overview-topline">
            <div class="office-overview-title">
              <span class="office-overview-icon">
                <svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg>
              </span>
              <div>
                <p class="section-kicker">OFFICE PROJECT OVERVIEW</p>
                <h3>${escapeHTML(office)}</h3>
                <p>项目主管：${escapeHTML(
                  state.archiveSupervisor || "全部"
                )} · 共 ${projects.length} 个项目，点击任一项目查看明细。</p>
              </div>
            </div>
            <div class="office-master-filter">
              <label for="office-supervisor-filter">项目主管筛选</label>
              <div class="select-wrap">
                <select id="office-supervisor-filter">
                  <option value="">全部项目主管（${allOfficeProjects.length} 个项目）</option>
                  ${supervisors
                    .map(
                      ([supervisor, count]) => `
                        <option value="${escapeAttr(supervisor)}" ${
                          supervisor === state.archiveSupervisor ? "selected" : ""
                        }>
                          ${escapeHTML(supervisor)}（${count} 个项目）
                        </option>
                      `
                    )
                    .join("")}
                </select>
                <svg class="icon select-chevron" aria-hidden="true"><use href="#icon-chevron"></use></svg>
              </div>
            </div>
          </div>
          <div class="office-overview-stats">
            <div><span>项目总数</span><strong>${projects.length}</strong></div>
            <div><span>正常推进</span><strong>${normal}</strong></div>
            <div><span>项目后延</span><strong>${delayed}</strong></div>
            <div><span>项目暂停</span><strong>${paused}</strong></div>
          </div>
          <div class="office-statuses">${statusLine}</div>
        </header>

        <div class="task-board">${taskColumns}</div>
      </section>
    `;
  }

  function renderProjectOverviewCard(project, options = {}) {
    const issue = rawValue(project, FIELD_ALIASES.issue).replace(/\s+/g, " ").trim();
    const redPreview = wpsRedPreview(project);
    const forecast = formatDate(rawValue(project, FIELD_ALIASES.forecastDate)) || "待补充";
    const smallProjects = rawValue(project, FIELD_ALIASES.smallProjectCount);
    const npiName = rawValue(project, FIELD_ALIASES.specialist) || "未标注";
    const watched = isWatched(project);
    const completionConfirmed = isCompletionConfirmed(project);
    const paused = project.status === "项目暂停";
    return `
      <button class="project-overview-card ${watched ? "is-watched" : ""} ${
        completionConfirmed ? "is-completion-confirmed" : ""
      } ${paused ? "is-paused" : ""}" type="button" data-open-project="${escapeAttr(
        project.key
      )}" data-project-return="${escapeAttr(options.returnPage || "archives")}" style="--project-status-accent:${
        statusMeta(project.status).color
      }">
        <span class="project-overview-top">
          <span class="project-overview-idline">
            <span class="project-overview-code">${escapeHTML(displayProjectId(project))}</span>
            <span class="project-npi-name">
              <svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg>
              NPI · ${escapeHTML(npiName)}
            </span>
            ${
              watched
                ? '<span class="watch-card-badge"><svg class="icon" aria-hidden="true"><use href="#icon-star"></use></svg>关注</span>'
                : ""
            }
          </span>
          <span class="project-overview-state">
            ${
              completionConfirmed
                ? '<span class="completion-badge"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>已完成确认</span>'
                : ""
            }
            ${statusPill(project.status)}
          </span>
        </span>
        <strong class="project-overview-name">${
          completionConfirmed
            ? '<span class="project-completion-check"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg></span>'
            : ""
        }${escapeHTML(project.name)}</strong>
        <span class="project-overview-tags">
          <span>${escapeHTML(canonicalStage(project.stage))}</span>
          <span>${escapeHTML(project.category || "未标注")}</span>
          ${project.customer ? `<span>${escapeHTML(project.customer)}</span>` : ""}
          ${smallProjects ? `<span>${escapeHTML(smallProjects)} 个小项目</span>` : ""}
        </span>
        <span class="project-overview-foot">
          <span>预测完成 <strong>${escapeHTML(forecast)}</strong></span>
          <span class="project-overview-arrow">
            <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-arrow"></use></svg>
          </span>
        </span>
        ${
          redPreview
            ? `<span class="project-overview-issue is-wps-red" title="WPS 标红 · ${escapeAttr(
                redPreview.label
              )}">${redPreview.html}</span>`
            : issue
              ? `<span class="project-overview-issue">${escapeHTML(
                  issue.length > 58 ? `${issue.slice(0, 58)}…` : issue
                )}</span>`
              : ""
        }
      </button>
    `;
  }

  function renderArchive() {
    const selected = state.data.projects.find(
      (project) => project.key === state.selectedProjectKey
    );
    const hasSelection = Boolean(selected);
    const hasOffice = Boolean(state.archiveOffice);
    const isExpandedMode = hasOffice;
    elements.archiveLayout.classList.toggle("is-detail", isExpandedMode);
    elements.officeFilterPanel.hidden = isExpandedMode;
    elements.archiveSelectorPanel.hidden = !hasOffice;
    elements.archiveDirectory.hidden = hasSelection;
    elements.archiveDetail.hidden = !hasSelection;
    elements.archiveClear.hidden = !hasOffice;
    elements.officeOverviewBack.hidden = !hasSelection;
    syncProjectDetailMode();

    renderOverview();
    if (!hasOffice) {
      elements.archiveSelectorPanel.hidden = true;
      elements.archiveDetail.hidden = true;
      elements.archiveDirectory.hidden = false;
      elements.archiveDirectory.innerHTML = renderOfficeLanding();
      return;
    }
    if (!hasSelection) {
      renderArchiveDirectory();
      return;
    }

    renderArchiveDetail(selected);
  }

  function renderOfficeLanding() {
    const projects = state.data.projects;
    const statusCounts = countBy(projects, (project) => project.status || "状态未标注");
    return `
      <section class="office-landing-card">
        <div class="office-landing-head">
          <span class="office-landing-icon">
            <svg class="icon" aria-hidden="true"><use href="#icon-grid"></use></svg>
          </span>
          <div>
            <p class="section-kicker">PROJECT PROGRESS BOARD</p>
            <h2>开发处项目进度看板</h2>
            <p>从左侧选择开发处，查看任务看板、指标汇总和项目明细。</p>
          </div>
        </div>
        <div class="office-landing-stats">
          <div><span>全部项目</span><strong>${projects.length}</strong></div>
          <div><span>正常推进</span><strong>${statusCounts["正常推进"] || 0}</strong></div>
          <div><span>项目后延</span><strong>${statusCounts["项目后延"] || 0}</strong></div>
          <div><span>项目暂停</span><strong>${statusCounts["项目暂停"] || 0}</strong></div>
        </div>
        <div class="office-landing-guide">
          <span><i>1</i> 选择开发处</span>
          <span><i>2</i> 筛选项目主管</span>
          <span><i>3</i> 点击项目查看明细</span>
        </div>
      </section>
    `;
  }

  function renderWatchlist() {
    const projects = state.data.projects
      .filter((project) => isWatched(project))
      .sort((a, b) => {
        const aTime = state.watchedProjects[projectIdentity(a)]?.addedAt || "";
        const bTime = state.watchedProjects[projectIdentity(b)]?.addedAt || "";
        return bTime.localeCompare(aTime);
      });
    const statusCounts = countBy(projects, (project) => project.status || "状态未标注");
    const offices = uniqueSorted(projects.map((project) => projectDeveloper(project)));

    elements.watchNavCount.textContent = String(projects.length);
    elements.watchNavCount.hidden = projects.length === 0;
    elements.watchSummary.innerHTML = `
      <div class="watch-stat-summary">
        <strong>${projects.length}</strong>
        <span>个关注项目</span>
      </div>
      <div class="watch-summary-grid">
        <div><span>涉及开发处</span><strong>${offices.length}</strong></div>
        <div><span>项目后延</span><strong>${statusCounts["项目后延"] || 0}</strong></div>
        <div><span>项目暂停</span><strong>${statusCounts["项目暂停"] || 0}</strong></div>
      </div>
    `;

    if (!projects.length) {
      elements.watchlistContent.innerHTML = `
        <section class="watchlist-empty">
          <span class="watchlist-empty-icon">
            <svg class="icon" aria-hidden="true"><use href="#icon-star"></use></svg>
          </span>
          <p class="section-kicker">WATCHLIST</p>
          <h2>暂无关注项目</h2>
          <p>打开有问题的项目明细，点击“高亮关注”，项目就会集中显示在这里。</p>
        </section>
      `;
      return;
    }

    elements.watchlistContent.innerHTML = `
      <section class="watchlist-hero">
        <div>
          <p class="section-kicker">WATCHLIST OVERVIEW</p>
          <h2>关注项目</h2>
          <p>集中查看已判断为有问题或需要持续跟进的项目。</p>
        </div>
        <strong>${projects.length}</strong>
      </section>
      <div class="watchlist-grid">
        ${projects
          .map((project) =>
            renderProjectOverviewCard(project, { returnPage: "watchlist" })
          )
          .join("")}
      </div>
    `;
  }

  function comparisonProjectMatcher(project) {
    const id = normalizeLabel(project?.id);
    if (id && !/^(SY|MY)$/i.test(id)) {
      return `id:${id}`;
    }
    return `name:${normalizeLabel(project?.name)}`;
  }

  function comparisonRecordSnapshot(project) {
    return {
      name: valueToText(project.name),
      stage: canonicalStage(project.stage),
      status: valueToText(project.status),
      developer: projectDeveloper(project),
      category: valueToText(project.category),
      customer: valueToText(project.customer),
    };
  }

  function buildWeeklyComparison() {
    const currentProjects = state.data.projects;
    const previousDivision = state.previousGroup?.divisions?.[state.activeDivisionKey];
    const previousProjects = Array.isArray(previousDivision?.projects)
      ? previousDivision.projects
      : [];
    const previousByKey = new Map(
      previousProjects.map((project) => [
        comparisonProjectMatcher(project),
        project,
      ])
    );
    const currentKeys = new Set(
      currentProjects.map((project) => comparisonProjectMatcher(project))
    );
    const items = [];
    const addItem = (type, project, title, detail = "", before = "", after = "") => {
      items.push({
        type,
        project,
        title,
        detail,
        before,
        after,
      });
    };

    currentProjects.forEach((project) => {
      const projectKey = comparisonProjectMatcher(project);
      const previous = previousByKey.get(projectKey);
      const currentForecast = firstDate(
        rawValue(project, FIELD_ALIASES.forecastDate)
      );
      const previousForecast = firstDate(
        previous
          ? rawValue(previous, FIELD_ALIASES.forecastDate)
          : rawValue(project, FIELD_ALIASES.lastForecastDate)
      );

      if (previousProjects.length && !previous) {
        addItem(
          "newProject",
          project,
          "本周新增项目",
          `${displayProjectId(project)} · ${project.name}`
        );
      }

      if (previous) {
        const before = comparisonRecordSnapshot(previous);
        const after = comparisonRecordSnapshot(project);
        const labels = {
          name: "项目名称",
          stage: "项目阶段",
          status: "项目状态",
          developer: "开发处",
          category: "产品类别",
          customer: "客户代码",
        };
        const changes = Object.keys(labels).filter(
          (field) => before[field] !== after[field]
        );
        if (changes.length) {
          addItem(
            "changed",
            project,
            "项目信息发生变化",
            changes
              .map(
                (field) =>
                  `${labels[field]}：${before[field] || "待补充"} → ${
                    after[field] || "待补充"
                  }`
              )
              .join("；")
          );
        }
      }

      if (currentForecast && previousForecast) {
        const dayDifference = Math.round(
          (currentForecast.getTime() - previousForecast.getTime()) / 86400000
        );
        if (dayDifference > 0) {
          addItem(
            "delayed",
            project,
            `本周预测后延 ${dayDifference} 天`,
            `${formatDate(previousForecast)} → ${formatDate(currentForecast)}`
          );
        } else if (dayDifference < 0) {
          addItem(
            "advanced",
            project,
            `本周预测提前 ${Math.abs(dayDifference)} 天`,
            `${formatDate(previousForecast)} → ${formatDate(currentForecast)}`
          );
        }
      }

      const completedNow = /^(正常完成|完成|已完成)$/.test(
        valueToText(project.status)
      );
      const completedBefore = previous
        ? /^(正常完成|完成|已完成)$/.test(valueToText(previous.status))
        : false;
      if (completedNow && !completedBefore) {
        addItem(
          "completed",
          project,
          "本周新增完成项目",
          `实际完成：${formatDate(
            rawValue(project, FIELD_ALIASES.actualProjectDate)
          )}`
        );
      }

      const newContent = state.newContentDiffs?.[projectIdentity(project)] || {};
      (newContent.risk || []).forEach((line) =>
        addItem("newRisk", project, "新增风险", line)
      );
      (newContent.coordination || []).forEach((line) =>
        addItem("newTask", project, "新增协调事项", line)
      );

      coordinationTaskGroups(project).forEach((group) => {
        const text = group.segments.map((segment) => segment.text).join("");
        const postpone = analyzeTaskPostponement(text);
        if (postpone.repeated) {
          addItem(
            "consecutiveDelay",
            project,
            `任务连续调整 ${postpone.count} 次`,
            text
          );
        }
      });
    });

    if (previousProjects.length) {
      previousProjects.forEach((previous) => {
        if (!currentKeys.has(comparisonProjectMatcher(previous))) {
          addItem(
            "removed",
            null,
            "项目已不在本周清单",
            `${displayProjectId(previous)} · ${previous.name}`
          );
        }
      });
    }
    return items;
  }

  function renderComparison() {
    if (!elements.comparisonContent || !elements.comparisonSummary) {
      return;
    }
    const items = buildWeeklyComparison();
    const categories = [
      ["all", "全部"],
      ["delayed", "后延项目"],
      ["advanced", "提前项目"],
      ["newProject", "新增项目"],
      ["changed", "变更项目"],
      ["completed", "完成项目"],
      ["newRisk", "新增风险"],
      ["newTask", "新增任务"],
      ["consecutiveDelay", "连续后延"],
      ["removed", "移出清单"],
    ];
    const counts = Object.fromEntries(
      categories.map(([type]) => [
        type,
        type === "all"
          ? items.length
          : items.filter((item) => item.type === type).length,
      ])
    );
    const visibleItems =
      state.comparisonType === "all"
        ? items
        : items.filter((item) => item.type === state.comparisonType);
    const typeLabels = Object.fromEntries(categories);
    const hasPrevious = Boolean(
      state.previousGroup?.divisions?.[state.activeDivisionKey]?.projects?.length
    );

    elements.comparisonSummary.innerHTML = `
      <div>
        <span>本次对比变化</span>
        <strong>${items.length}</strong>
      </div>
      <div>
        <span>预测后延 / 提前</span>
        <strong>${counts.delayed} / ${counts.advanced}</strong>
      </div>
      <div>
        <span>新增风险 / 任务</span>
        <strong>${counts.newRisk} / ${counts.newTask}</strong>
      </div>
      <div>
        <span>对比基准</span>
        <strong>${hasPrevious ? "上周快照" : "上周预测列"}</strong>
      </div>
    `;

    elements.comparisonContent.innerHTML = `
      ${
        hasPrevious
          ? ""
          : `<div class="comparison-baseline-note">
              当前已使用表格中的“预测计划（上周）”和新增识别结果进行对比；下次导入新一周数据后，系统将自动保存本周快照，形成完整周对比。
            </div>`
      }
      <div class="comparison-filter-row">
        ${categories
          .map(
            ([type, label]) => `
              <button
                class="comparison-filter ${state.comparisonType === type ? "is-active" : ""}"
                type="button"
                data-comparison-filter="${type}"
              >
                ${label}<span>${counts[type]}</span>
              </button>
            `
          )
          .join("")}
      </div>
      <div class="comparison-change-list">
        ${
          visibleItems.length
            ? visibleItems
                .map((item) => {
                  const project = item.project;
                  return `
                    <button
                      class="comparison-change-card is-${escapeAttr(item.type)}"
                      type="button"
                      ${project ? `data-open-project="${escapeAttr(project.key)}" data-project-return="comparison"` : "disabled"}
                    >
                      <span class="comparison-change-type">${escapeHTML(
                        typeLabels[item.type] || "变化"
                      )}</span>
                      <span class="comparison-change-main">
                        <strong>${escapeHTML(item.title)}</strong>
                        <small>${
                          project
                            ? `${escapeHTML(displayProjectId(project))} · ${escapeHTML(
                                project.name
                              )}`
                            : "历史项目"
                        }</small>
                        ${
                          item.detail
                            ? `<p>${escapeHTML(item.detail)}</p>`
                            : ""
                        }
                      </span>
                      ${
                        project
                          ? `<svg class="icon icon-sm" aria-hidden="true"><use href="#icon-arrow"></use></svg>`
                          : ""
                      }
                    </button>
                  `;
                })
                .join("")
            : `<div class="comparison-empty-state">
                <strong>当前分类暂无变化</strong>
                <span>切换其他分类查看本周周报变化。</span>
              </div>`
        }
      </div>
    `;
  }

  function renderProjectStageRail(project) {
    const rawStage = valueToText(rawValue(project, FIELD_ALIASES.stage));
    const normalizedStage = canonicalStage(rawStage);
    const recognizedStage = [
      "初始设计",
      "设计阶段",
      "设计评审",
      "设计定型",
      "大货",
      "大货阶段",
      "大货交付",
      "暂停",
      "终止",
      "完成",
    ].includes(rawStage);
    const special =
      !rawStage || !recognizedStage
        ? { label: "阶段未标注", tone: "unknown" }
        : normalizedStage === "暂停"
          ? { label: "项目暂停", tone: "paused" }
          : normalizedStage === "终止"
            ? { label: "项目终止", tone: "terminated" }
            : normalizedStage === "完成"
              ? { label: "项目完成", tone: "completed" }
              : null;

    if (special) {
      return `
        <div class="stage-rail-card is-special" data-tone="${special.tone}">
          <div class="stage-rail-head">
            <span>项目阶段</span>
            <strong>${escapeHTML(special.label)}</strong>
          </div>
          <p>该项目当前不适用“初始设计 → 大货阶段”进度轨道。</p>
        </div>
      `;
    }

    const currentIndex = PROJECT_STAGE_FLOW.indexOf(normalizedStage);
    return `
      <div class="stage-rail-card" aria-label="项目阶段：${escapeAttr(
        normalizedStage
      )}">
        <div class="stage-rail-head">
          <span>项目阶段</span>
          <strong>${escapeHTML(normalizedStage)}</strong>
        </div>
        <div class="stage-rail" role="list">
          ${PROJECT_STAGE_FLOW.map((label, index) => {
            const stateClass =
              index < currentIndex
                ? "is-complete"
                : index === currentIndex
                  ? "is-current"
                  : "is-future";
            return `
              <div class="stage-step ${stateClass}" role="listitem">
                <i aria-hidden="true"></i>
                <span>${escapeHTML(label)}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function sourceLinesForField(project, label, text, newLines = new Set()) {
    const lines = splitSourceSegments(sourceTextSegments(project, label, text));
    return lines.map((segments) => {
      const lineText = segments.map((segment) => segment.text).join("");
      return {
        segments,
        text: lineText,
        isNew: newLines.has(normalizeContentLine(lineText)),
      };
    });
  }

  function riskRowsForProject(project, newRiskLines) {
    const values = Object.fromEntries(riskManagementFields(project));
    const risks = sourceLinesForField(
      project,
      "项目风险预兆",
      values["项目风险预兆"] || "",
      newRiskLines
    );
    const impacts = sourceLinesForField(
      project,
      "风险影响",
      values["风险影响"] || "",
      newRiskLines
    );
    const departments = sourceLinesForField(
      project,
      "责任部门",
      values["责任部门"] || "",
      newRiskLines
    );
    const rowCount = Math.max(
      risks.length,
      impacts.length > 1 ? impacts.length : 0,
      departments.length > 1 ? departments.length : 0,
      1
    );
    const at = (items, index) => {
      if (!items.length) {
        return { segments: [], text: "", isNew: false };
      }
      if (items.length === 1) {
        return items[0];
      }
      return items[index] || { segments: [], text: "", isNew: false };
    };
    return Array.from({ length: rowCount }, (_, index) => ({
      risk: at(risks, index),
      impact: at(impacts, index),
      department: at(departments, index),
    }));
  }

  function renderRiskRows(rows) {
    if (!rows.some((row) => row.risk.text || row.impact.text || row.department.text)) {
      return `<div class="risk-row-empty">未填写风险管理内容</div>`;
    }
    return `
      <div class="risk-row-table" role="table" aria-label="风险管理">
        <div class="risk-row-head" role="row">
          <span>项目风险预兆</span>
          <span>风险影响</span>
          <span>责任部门</span>
        </div>
        ${rows
          .map((row) => {
            const isNew = row.risk.isNew || row.impact.isNew || row.department.isNew;
            const renderCell = (item, fallback = "—") =>
              item.text
                ? renderSourceSegments(item.segments)
                : `<span class="risk-empty-value">${fallback}</span>`;
            return `
              <div class="risk-row ${isNew ? "is-new" : ""}" role="row">
                <div class="risk-cell risk-origin">
                  ${renderCell(row.risk, "未填写")}
                  ${isNew ? '<em class="new-badge">新增</em>' : ""}
                </div>
                <div class="risk-cell">${renderCell(row.impact)}</div>
                <div class="risk-cell">${renderCell(row.department)}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function looksLikeNewTaskLine(value) {
    return /^(?:※\s*)?(?:[（(]?\d+[）)]?\s*[、.．)）:：]|[①②③④⑤⑥⑦⑧⑨⑩]|新增任务|待办任务)/.test(
      String(value || "").trim()
    );
  }

  function textHasMultipleTaskLines(value) {
    return String(value || "")
      .split(/\r?\n/)
      .filter((line) => looksLikeNewTaskLine(line)).length > 1;
  }

  function splitNewTaskInput(value) {
    const lines = String(value || "")
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const groups = [];
    let current = [];
    lines.forEach((line) => {
      if (looksLikeNewTaskLine(line)) {
        if (current.length) {
          groups.push(current);
        }
        current = [line];
      } else if (current.length) {
        current.push(line);
      } else {
        current = [line];
      }
    });
    if (current.length) {
      groups.push(current);
    }
    return groups.map((group) => group.join("\n"));
  }

  function coordinationTaskGroups(project) {
    const manualCoordination = getManualEditRecord(project, "coordination");
    const coordinationText =
      manualCoordination?.text || coordinationSourceText(project);
    const storedSegments = manualCoordination?.segments;
    const sourceSegments =
      Array.isArray(storedSegments) && storedSegments.length
        ? storedSegments
        : sourceTextSegments(project, "任务", coordinationText);
    const lines = splitSourceSegments(sourceSegments);
    const groups = [];
    let current = null;
    lines.forEach((lineSegments) => {
      const text = lineSegments.map((segment) => segment.text).join("");
      if (!text.trim()) {
        return;
      }
      const startsNew = !current || looksLikeNewTaskLine(text);
      if (startsNew) {
        current = {
          segments: lineSegments.map((segment) => ({ ...segment })),
          sourceLines: [text],
        };
        groups.push(current);
      } else {
        current.segments.push(
          { text: "\n", color: null, strike: false },
          ...lineSegments.map((segment) => ({ ...segment }))
        );
        current.sourceLines.push(text);
      }
    });
    return groups;
  }

  function detectTaskCompleted(text) {
    const value = String(text || "").replace(/\s+/g, " ");
    return (
      /(?<!未|待|计划|预计|目标|无法|不能)(?:已完成|已完结|完结|完成)(?=$|[\s,，。；;、—\-）)])/.test(
        value
      ) ||
      /(?:^|[\s,，。；;、/—\-（(【\[])(?:ok)(?=$|[\s,，。；;、/—\-）)】\]])/i.test(
        value
      )
    );
  }

  function analyzeTaskPostponement(text) {
    const value = String(text || "");
    const arrowCount = (value.match(/→|->|=>|⇒/g) || []).length;
    const hasPostponeWord =
      /(?:后延|延期至|推迟至|调整至|调整到|改至|延到|延至)/.test(value);
    const explicitCount = Number(
      value.match(/(?:后延|延期|调整)\s*(\d+)\s*次/)?.[1] || 0
    );
    const count = Math.max(
      arrowCount,
      hasPostponeWord ? 1 : 0,
      Number.isFinite(explicitCount) ? explicitCount : 0
    );
    return {
      postponed: count > 0,
      count,
      repeated: count >= 2,
    };
  }

  function taskMetadataLabel(text) {
    const value = String(text || "").trim();
    const candidates = ["——", "--", "—"];
    let position = -1;
    let separatorLength = 0;
    candidates.forEach((separator) => {
      const index = value.lastIndexOf(separator);
      if (index > position) {
        position = index;
        separatorLength = separator.length;
      }
    });
    if (position < 0) {
      return "";
    }
    const metadata = value.slice(position + separatorLength).trim();
    return metadata.length <= 80 ? metadata : `${metadata.slice(0, 80)}…`;
  }

  function taskRecordForProject(project) {
    const identity = `${projectIdentity(project)}::${state.data.meta.period}`;
    if (!state.taskStates[identity]) {
      state.taskStates[identity] = {};
    }
    return state.taskStates[identity];
  }

  function projectCoordinationTasks(project) {
    const records = taskRecordForProject(project);
    const newLines = new Set([
      ...newLinesFor(project, "coordination"),
      ...(getManualEditRecord(project, "coordination")?.newLines || []),
    ]);
    const parsedTasks = coordinationTaskGroups(project).map((group, index) => {
      const key = `task-${index}`;
      const sourceText = group.segments.map((segment) => segment.text).join("");
      const record = records[key] || {};
      const useRecordText =
        typeof record.text === "string" &&
        !textHasMultipleTaskLines(record.text);
      const displayText =
        useRecordText ? record.text : sourceText;
      const segments =
        useRecordText
          ? [{ text: record.text, color: null, strike: false }]
          : group.segments;
      const autoCompleted = detectTaskCompleted(displayText);
      const completed =
        typeof record.completed === "boolean"
          ? record.completed
          : autoCompleted;
      const postpone = analyzeTaskPostponement(displayText);
      return {
        key,
        segments,
        text: displayText,
        metadata: taskMetadataLabel(displayText),
        completed,
        autoCompleted,
        edited: useRecordText,
        isNew:
          Boolean(record.isNew) ||
          group.sourceLines.some((line) =>
            newLines.has(normalizeContentLine(line))
          ) ||
          newLines.has(normalizeContentLine(displayText)),
        ...postpone,
      };
    });
    const seenTaskTexts = new Set();
    return parsedTasks.filter((task) => {
      const signature = normalizeContentLine(task.text);
      if (!signature) {
        return false;
      }
      if (seenTaskTexts.has(signature)) {
        return false;
      }
      seenTaskTexts.add(signature);
      return true;
    });
  }

  function persistCoordinationTaskList(project, tasks) {
    const segments = [];
    const textLines = [];
    tasks.forEach((task, index) => {
      if (index > 0) {
        segments.push({ text: "\n", color: null, strike: false });
      }
      segments.push(...task.segments);
      textLines.push(task.text);
    });
    const record = {
      text: textLines.join("\n"),
      segments,
      newLines: [
        ...new Set([
          ...newLinesFor(project, "coordination"),
          ...tasks
            .filter((task) => task.isNew)
            .map((task) => normalizeContentLine(task.text)),
        ]),
      ],
      updatedAt: new Date().toISOString(),
      period: state.data.meta.period,
    };
    setManualEdit(project, "coordination", record);
    void pushSharedCoordination(project, record);
  }

  function persistCoordinationTasks(project) {
    persistCoordinationTaskList(project, projectCoordinationTasks(project));
  }

  function rerenderCurrentProjectDetail() {
    const project = currentProject();
    if (!project) {
      return;
    }
    const scrollTop =
      document.querySelector(".dossier-scroll-content")?.scrollTop || 0;
    renderArchiveDetail(project);
    const nextScroll = document.querySelector(".dossier-scroll-content");
    if (nextScroll) {
      nextScroll.scrollTop = scrollTop;
    }
  }

  function toggleCoordinationTask(project, taskKey) {
    const task = projectCoordinationTasks(project).find(
      (candidate) => candidate.key === taskKey
    );
    if (!task) {
      return;
    }
    const records = taskRecordForProject(project);
    records[taskKey] = {
      ...(records[taskKey] || {}),
      completed: !task.completed,
      updatedAt: new Date().toISOString(),
    };
    saveTaskStates();
    rerenderCurrentProjectDetail();
  }

  function beginCoordinationTaskEdit(taskKey) {
    window.clearTimeout(coordinationSaveTimer);
    state.editingTaskKey = taskKey;
    rerenderCurrentProjectDetail();
    window.setTimeout(() => {
      document.querySelector(`[data-task-editor="${taskKey}"]`)?.focus();
    }, 0);
  }

  function saveCoordinationTaskEdit(project, taskKey) {
    window.clearTimeout(coordinationSaveTimer);
    const editor = document.querySelector(
      `[data-task-editor="${taskKey}"]`
    );
    if (!editor) {
      return;
    }
    const text = editor.value.trim();
    if (!text) {
      showToast("任务内容不能为空。");
      editor.focus();
      return;
    }
    const records = taskRecordForProject(project);
    records[taskKey] = {
      ...(records[taskKey] || {}),
      text,
      updatedAt: new Date().toISOString(),
    };
    state.editingTaskKey = "";
    saveTaskStates();
    persistCoordinationTasks(project);
    rerenderCurrentProjectDetail();
    showToast("任务内容已保存。");
  }

  function cancelCoordinationTaskEdit() {
    window.clearTimeout(coordinationSaveTimer);
    state.editingTaskKey = "";
    rerenderCurrentProjectDetail();
  }

  function beginNewCoordinationTask() {
    window.clearTimeout(coordinationSaveTimer);
    state.editingTaskKey = "";
    state.addingTask = true;
    rerenderCurrentProjectDetail();
    window.setTimeout(
      () => document.querySelector("[data-new-task-editor]")?.focus(),
      0
    );
  }

  function cancelNewCoordinationTask() {
    state.addingTask = false;
    rerenderCurrentProjectDetail();
  }

  function saveNewCoordinationTask(project) {
    const editor = document.querySelector("[data-new-task-editor]");
    if (!editor) {
      return;
    }
    const text = editor.value.trim();
    if (!text) {
      showToast("请输入新增任务内容。");
      editor.focus();
      return;
    }
    const identity = `${projectIdentity(project)}::${state.data.meta.period}`;
    const now = new Date().toISOString();
    const currentTasks = projectCoordinationTasks(project);
    const insertedTexts = splitNewTaskInput(text);
    const insertedTasks = insertedTexts.map((taskText) => ({
      text: taskText,
      segments: [{ text: taskText, color: null, strike: false }],
      completed: false,
      edited: true,
      isNew: true,
      postponed: false,
      repeated: false,
      count: 0,
    }));
    const nextTasks = [
      ...insertedTasks,
      ...currentTasks.map((task) => ({ ...task })),
    ];
    const nextRecords = {};
    nextTasks.forEach((task, index) => {
      const record = {
        completed: task.completed,
        isNew: Boolean(task.isNew),
        updatedAt: now,
      };
      if (task.isNew || task.edited) {
        record.text = task.text;
      }
      if (task.isNew) {
        record.createdAt = now;
      }
      nextRecords[`task-${index}`] = record;
    });
    state.taskStates[identity] = nextRecords;
    saveTaskStates();
    state.addingTask = false;
    persistCoordinationTaskList(project, nextTasks);
    rerenderCurrentProjectDetail();
    showToast("任务已新增。");
    window.setTimeout(() => {
      document
        .querySelector(".coordination-panel")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  function autoSaveCoordinationTaskDraft(project, taskKey, text) {
    const value = String(text || "").trim();
    if (!value) {
      return;
    }
    const records = taskRecordForProject(project);
    records[taskKey] = {
      ...(records[taskKey] || {}),
      text: value,
      updatedAt: new Date().toISOString(),
    };
    saveTaskStates();
    persistCoordinationTasks(project);
    const status = document.querySelector("[data-task-edit-status]");
    if (status) {
      status.textContent = "已自动保存";
      status.dataset.state = "saved";
    }
  }

  function queueCoordinationTaskSave(editor) {
    const taskKey = editor.dataset.taskEditor;
    const project = currentProject();
    if (!taskKey || !project) {
      return;
    }
    const status = document.querySelector("[data-task-edit-status]");
    if (status) {
      status.textContent = "正在保存…";
      status.dataset.state = "saving";
    }
    window.clearTimeout(coordinationSaveTimer);
    coordinationSaveTimer = window.setTimeout(
      () => autoSaveCoordinationTaskDraft(project, taskKey, editor.value),
      650
    );
  }

  function renderArchiveDetail(project) {
    const developerPeers = state.data.projects.filter((candidate) => {
      return (
        projectDeveloper(candidate) === projectDeveloper(project) &&
        (!state.archiveSupervisor ||
          projectSupervisor(candidate) === state.archiveSupervisor)
      );
    });
    const peerIndex = developerPeers.findIndex((candidate) => candidate.key === project.key);
    const previous = developerPeers[(peerIndex - 1 + developerPeers.length) % developerPeers.length];
    const next = developerPeers[(peerIndex + 1) % developerPeers.length];
    const delayDays = project.delayDays;
    const newRiskLines = newLinesFor(project, "risk");
    const projectIsWatched = isWatched(project);
    const maintenanceEnabled = isCurrentDivisionMaintained();
    const completionConfirmed = isCompletionConfirmed(project);
    const actualCompletion = evaluateActualCompletionDate(
      rawValue(project, FIELD_ALIASES.actualProjectDate)
    );
    const remainingManagementDays = rawValue(
      project,
      FIELD_ALIASES.remainingManagementDays
    );
    const remainingManagementNumber = Number(remainingManagementDays);
    const hasRemainingManagementDays =
      remainingManagementDays !== "" && Number.isFinite(remainingManagementNumber);
    const forecastComparisonNote = !Number.isFinite(delayDays)
      ? "预测日期待补充"
      : delayDays > 0
        ? `后延 ${delayDays} 天`
        : delayDays < 0
          ? `提前 ${Math.abs(delayDays)} 天`
          : "与承诺同日";
    const forecastTone =
      Number.isFinite(delayDays) && delayDays > 0
        ? "is-delay"
        : Number.isFinite(delayDays) && delayDays < 0
          ? "is-advance"
          : "";
    const level = [
      rawValue(project, FIELD_ALIASES.level),
      rawValue(project, FIELD_ALIASES.grade),
    ]
      .filter(Boolean)
      .join(" / ");
    const npiSpecialist =
      rawValue(project, FIELD_ALIASES.specialist) || "待补充";
    const timeline = [
      {
        label: "立项",
        value: rawValue(project, FIELD_ALIASES.launchDate),
      },
      {
        label: "客户要求",
        value: rawValue(project, FIELD_ALIASES.customerDue),
      },
      {
        label: "承诺完成",
        value: rawValue(project, FIELD_ALIASES.committedDate),
        key: true,
        kind: "commit",
      },
      {
        label: "本周预测",
        value: rawValue(project, FIELD_ALIASES.forecastDate),
        delay: Number.isFinite(delayDays) && delayDays > 0,
        key: true,
        note: forecastComparisonNote,
        tone: forecastTone,
        kind: "forecast",
      },
      {
        label: "实际完成",
        value: actualCompletion.raw,
        display: actualCompletion.display,
        invalid: actualCompletion.status === "invalid",
      },
      {
        label: "剩余管理天数",
        value: hasRemainingManagementDays
          ? String(remainingManagementNumber)
          : remainingManagementDays,
        display: hasRemainingManagementDays
          ? `${remainingManagementNumber} 天`
          : "待补充",
        key: true,
        tone:
          hasRemainingManagementDays && remainingManagementNumber < 0
            ? "is-delay"
            : "",
        kind: "remaining",
      },
    ];

    elements.archiveDetail.innerHTML = `
      <div class="dossier-detail-shell">
      <div class="dossier-sticky-head">
        <div class="detail-return-bar">
          <button class="detail-return-button" type="button" data-return-office-overview>
            <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-arrow"></use></svg>
            ${
              state.detailReturnPage === "watchlist"
                ? "返回关注项目"
                : state.detailReturnPage === "comparison"
                  ? "返回周报对比"
                  : "返回项目总览"
            }
          </button>
          <button class="watch-toggle ${projectIsWatched ? "is-watched" : ""}" type="button" data-watch-project>
            <svg class="icon icon-sm" aria-hidden="true"><use href="#icon-star"></use></svg>
            ${projectIsWatched ? "已高亮关注" : "高亮关注"}
          </button>
          ${
            !maintenanceEnabled
              ? '<span class="readonly-division-status">仅查看</span>'
              : completionConfirmed
              ? '<button class="completion-toggle is-confirmed" type="button" data-confirm-completion data-completion-action="undo"><svg class="icon icon-sm" aria-hidden="true"><use href="#icon-close"></use></svg>撤销完成</button>'
              : '<button class="completion-toggle" type="button" data-confirm-completion><svg class="icon icon-sm" aria-hidden="true"><use href="#icon-check"></use></svg>确认完成</button>'
          }
          <span>${escapeHTML(projectDeveloper(project))} · ${escapeHTML(
            state.archiveSupervisor || "全部项目主管"
          )}</span>
          <div class="detail-nav-actions">
            <button class="dossier-action" type="button" data-open-project="${escapeAttr(
              previous.key
            )}" data-project-return="${escapeAttr(state.detailReturnPage)}">上一项目</button>
            <button class="dossier-action" type="button" data-open-project="${escapeAttr(
              next.key
            )}" data-project-return="${escapeAttr(state.detailReturnPage)}">下一项目</button>
          </div>
        </div>
        <div class="project-summary-card">
          <article class="dossier-hero ${
            project.status === "项目暂停" ? "is-paused" : ""
          }">
            <div class="dossier-hero-main">
              <div class="dossier-title-row">
                <h3>
                  ${
                    completionConfirmed
                      ? '<span class="project-completion-check"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg></span>'
                      : ""
                  }
                  <span>${escapeHTML(project.name)}</span>
                </h3>
                <span class="dossier-status-group">
                  ${
                    completionConfirmed
                      ? '<span class="completion-badge"><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>已完成确认</span>'
                      : ""
                  }
                  ${statusPill(project.status)}
                </span>
              </div>
              <div class="dossier-summary-meta">
                <span class="dossier-code">${escapeHTML(displayProjectId(project))}</span>
                <span><svg class="icon" aria-hidden="true"><use href="#icon-people"></use></svg>NPI ${escapeHTML(npiSpecialist)}</span>
                <span>项目等级 ${escapeHTML(level || "未标注")}</span>
                <span>${escapeHTML(projectDeveloper(project))}</span>
                <span>${escapeHTML(project.category || "未标注")} / ${escapeHTML(
                  normalizeProduction(project.production)
                )}</span>
              </div>
            </div>
            <div class="dossier-hero-side">${renderProjectStageRail(project)}</div>
          </article>
          <div class="project-timeline-strip">
            ${timeline
              .map(
                (item) => `
                  <div class="project-timeline-cell ${item.key ? "is-key" : ""} ${
                    item.delay ? "is-delay" : ""
                  } ${item.tone || ""} ${item.kind ? `is-${item.kind}` : ""}">
                    <div class="project-timeline-label">
                      <span>${escapeHTML(item.label)}</span>
                      ${
                        item.note
                          ? `<small class="timeline-inline-note">${escapeHTML(
                              item.note
                            )}</small>`
                          : ""
                      }
                    </div>
                    <strong class="${item.invalid ? "is-invalid" : ""}">${escapeHTML(
                      item.display ?? (formatDate(item.value) || "待补充")
                    )}</strong>
                  </div>
                `
              )
              .join("")}
          </div>
          ${
            actualCompletion.status === "invalid"
              ? `<div class="completion-date-warning project-summary-warning" role="alert">
                  <svg class="icon" aria-hidden="true"><use href="#icon-alert"></use></svg>
                  <span>WPS「实际完成项目时间」的数据无法识别，请检查原值：<strong>${escapeHTML(
                    actualCompletion.raw
                  )}</strong></span>
                </div>`
              : ""
          }
        </div>
      </div>

      <div class="dossier-scroll-content">
      <div class="dossier-stack">
        <section class="panel risk-panel">
          <div class="panel-heading">
            <div class="panel-title-wrap">
              <span class="panel-icon">
                <svg class="icon" aria-hidden="true"><use href="#icon-alert"></use></svg>
              </span>
              <div>
                <p class="panel-index">PROJECT RISK</p>
                <h3>风险管理</h3>
              </div>
            </div>
            <div class="panel-heading-actions">
              ${newRiskLines.size ? '<span class="new-section-badge">含新增</span>' : ""}
              ${statusPill(project.status)}
              ${renderWpsMaintenanceLink()}
            </div>
          </div>
          <div class="editable-content" data-edit-content="risk">
            ${renderRiskRows(riskRowsForProject(project, newRiskLines))}
          </div>
        </section>
        ${renderCoordinationPanel(project)}
      </div>

      <div class="dossier-sections">
        ${renderFieldGroups(project)}
      </div>
      </div>
      </div>
    `;
  }

  function renderFieldGroups(project) {
    const grouped = new Map();
    Object.entries(project.raw || {}).forEach(([label, value]) => {
      const safeValue = valueToText(value);
      if (!safeValue) {
        return;
      }
      const sourceSection = state.data.fieldSections?.[label] || "项目周报";
      const section =
        sourceSection === "项目完成节点管理"
          ? "项目基本信息"
          : sourceSection;
      if (
        label === "后延问题" ||
        section === "协调事项" ||
        section === "风险管理" ||
        section === "试制" ||
        section === "项目状态" ||
        section === "特殊周期项目" ||
        section === "延期责任管理" ||
        section === "设计定型评审会议管理"
      ) {
        return;
      }
      if (!grouped.has(section)) {
        grouped.set(section, []);
      }
      grouped
        .get(section)
        .push([label, label === "项目阶段" ? canonicalStage(safeValue) : safeValue]);
    });

    const sections = [...new Set([...grouped.keys(), "延期责任管理"])].sort((a, b) => {
      const aIndex = SECTION_ORDER.indexOf(a);
      const bIndex = SECTION_ORDER.indexOf(b);
      return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
    });

    return sections
      .map((section) => {
        if (section === "延期责任管理") {
          return renderDelayResponsibilityFieldGroup(project);
        }
        const fields = grouped.get(section);
        return `
          <details class="field-group" open>
            <summary>
              <span>${escapeHTML(section)}</span>
              <span class="summary-hint">${fields.length} 个字段</span>
            </summary>
            <div class="field-grid">
              ${fields
                .map(([label, value]) => {
                  const wide = value.length > 80 || value.includes("\n");
                  return `
                    <div class="field-item ${wide ? "is-wide" : ""}">
                      <span class="field-label">${escapeHTML(label)}</span>
                      <span class="field-value">${escapeHTML(value)}</span>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </details>
        `;
      })
      .join("");
  }

  function renderDelayResponsibilityFieldGroup(project) {
    const sourceFields = project.sourceFields || {};
    const sourceEntries = Object.entries(sourceFields);
    const delayColumns =
      DELAY_RESPONSIBILITY_COLUMNS[state.activeDivisionKey] || {};
    const findField = (label, requiredSection = "", preferredColumn = "") => {
      const preferred = sourceFields[preferredColumn];
      if (
        preferred &&
        normalizeLabel(preferred.label) === normalizeLabel(label) &&
        (!requiredSection || preferred.section === requiredSection)
      ) {
        return [preferredColumn, preferred];
      }
      return (
        sourceEntries.find(([, field]) => {
          return (
            normalizeLabel(field.label) === normalizeLabel(label) &&
            (!requiredSection || field.section === requiredSection)
          );
        }) || null
      );
    };
    const fieldSpecs = [
      ["后延问题", "", delayColumns["后延问题"]],
      ["责任部门", "延期责任管理", delayColumns["责任部门"]],
      ["责任人", "延期责任管理", delayColumns["责任人"]],
      [
        "责任分类/现象",
        "延期责任管理",
        delayColumns["责任分类/现象"],
      ],
    ];
    const fields = fieldSpecs.map(([label, requiredSection, preferredColumn]) => {
      const sourceEntry = findField(label, requiredSection, preferredColumn);
      return [
        sourceEntry?.[1]?.label || label,
        valueToText(sourceEntry?.[1]?.value),
        sourceEntry?.[0] || preferredColumn,
      ];
    });
    return `
      <details class="field-group delay-responsibility-group" open>
        <summary>
          <span>延期责任管理</span>
          <span class="summary-hint">锁定周报原始字段 · ${fields.length} 个字段</span>
        </summary>
        <div class="field-grid delay-source-grid">
          ${fields
            .map(
              ([label, value, column]) => `
                <div class="field-item" data-source-column="${escapeAttr(column)}">
                  <span class="field-label">${escapeHTML(label)}</span>
                  <span class="field-value ${value ? "" : "is-empty"}">${escapeHTML(
                    value || "未填写"
                  )}</span>
                </div>
              `
            )
            .join("")}
        </div>
      </details>
    `;
  }

  function renderCoordinationPanel(project) {
    const maintenanceEnabled = isCurrentDivisionMaintained();
    const tasks = projectCoordinationTasks(project);
    const completedCount = tasks.filter((task) => task.completed).length;
    const remainingCount = tasks.length - completedCount;
    const completionPercent = tasks.length
      ? Math.round((completedCount / tasks.length) * 100)
      : 0;
    const visibleTasks = state.hideCompletedTasks
      ? tasks.filter((task) => !task.completed)
      : tasks;
    const hasNewTasks = tasks.some((task) => task.isNew);
    const hasPostponedTasks = tasks.some((task) => task.postponed);

    return `
      <section class="panel coordination-panel taskized-panel">
        <div class="panel-heading">
          <div class="panel-title-wrap">
            <span class="panel-icon">
              <svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>
            </span>
            <div>
              <p class="panel-index">COORDINATION</p>
              <h3>协调事项</h3>
            </div>
          </div>
          <div class="panel-heading-actions">
            ${
              hasNewTasks
                ? '<span class="new-section-badge">含新增</span>'
                : ""
            }
            ${
              hasPostponedTasks
                ? '<span class="task-postpone-summary">含后延任务</span>'
                : ""
            }
            ${
              maintenanceEnabled
                ? `<button class="button button-primary task-add-button" type="button" data-task-add>
                    <span aria-hidden="true">＋</span>新增任务
                  </button>`
                : ""
            }
            ${renderWpsMaintenanceLink()}
            ${
              maintenanceEnabled
                ? `<span class="coordination-autosave-badge">
                    <i aria-hidden="true"></i>
                    本地自动保存
                  </span>`
                : '<span class="readonly-division-status">只读</span>'
            }
          </div>
        </div>
        <div class="task-progress-strip">
          <div class="task-progress-copy">
            <strong>${completedCount} / ${tasks.length} 已完成</strong>
            <span>未完成 ${remainingCount} 项 · 完成率 ${completionPercent}%</span>
          </div>
          <div class="task-progress-track" aria-label="任务完成率 ${completionPercent}%">
            <i style="--progress:${completionPercent}%"></i>
          </div>
          <button
            class="task-filter-button ${state.hideCompletedTasks ? "is-active" : ""}"
            type="button"
            data-task-toggle-hidden
            aria-pressed="${state.hideCompletedTasks}"
          >
            ${state.hideCompletedTasks ? "显示已完成" : "隐藏已完成"}
          </button>
        </div>
        <div class="coordination-task-list">
          ${
            maintenanceEnabled && state.addingTask
              ? `<article class="coordination-task task-new-draft is-new">
                  <span class="task-new-rail" aria-hidden="true">＋</span>
                  <div class="task-card-main">
                    <div class="task-edit-box">
                      <span class="task-new-draft-label">新增任务</span>
                      <textarea
                        data-new-task-editor
                        rows="2"
                        placeholder="输入任务内容，可同时填写责任人和时间"
                      ></textarea>
                      <div class="task-edit-actions">
                        <button class="button button-quiet" type="button" data-new-task-cancel>取消</button>
                        <button class="button button-primary" type="button" data-new-task-save>保存新增任务</button>
                      </div>
                    </div>
                  </div>
                </article>`
              : ""
          }
          ${
            tasks.length === 0
              ? '<div class="task-empty-state">协调事项暂未填写</div>'
              : visibleTasks.length === 0
                ? '<div class="task-empty-state">所有任务均已完成，已按筛选隐藏</div>'
                : visibleTasks
                    .map((task) => {
                      const isEditing =
                        state.editingTaskKey === task.key && maintenanceEnabled;
                      const content = isEditing
                        ? `
                          <div class="task-edit-box">
                            <span class="task-edit-status" data-task-edit-status data-state="saved">已自动保存</span>
                            <textarea data-task-editor="${escapeAttr(
                              task.key
                            )}" rows="3">${escapeHTML(task.text)}</textarea>
                            <div class="task-edit-actions">
                              <button class="button button-quiet" type="button" data-task-cancel>取消</button>
                              <button class="button button-primary" type="button" data-task-save="${escapeAttr(
                                task.key
                              )}">保存任务</button>
                            </div>
                          </div>
                        `
                        : `<div class="task-content-text">${
                            task.edited
                              ? escapeHTML(task.text)
                              : renderSourceSegments(task.segments)
                          }</div>`;
                      const postponeBadge = task.postponed
                        ? `<span class="task-front-postponed" title="识别到任务时间调整或后延">
                            <b aria-hidden="true">※</b>
                            ${task.count > 1 ? `后延 ${task.count} 次` : "后延"}
                          </span>`
                        : "";
                      return `
                        <article class="coordination-task ${
                          task.completed ? "is-completed" : ""
                        } ${task.isNew ? "is-new" : ""} ${
                          task.postponed ? "is-postponed" : ""
                        }" data-task-key="${escapeAttr(task.key)}">
                          <button
                            class="task-check-button"
                            type="button"
                            data-task-toggle="${escapeAttr(task.key)}"
                            aria-pressed="${task.completed}"
                            aria-label="${task.completed ? "撤销完成" : "标记完成"}"
                          >
                            ${
                              task.completed
                                ? '<svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg>'
                                : ""
                            }
                          </button>
                          <div class="task-card-main">
                            <div class="task-card-content ${
                              task.postponed ? "has-postpone" : ""
                            }">${postponeBadge}${content}</div>
                            <div class="task-card-meta">
                              ${
                                task.completed
                                  ? `<span class="task-state-badge is-completed">${
                                      task.autoCompleted && !task.edited
                                        ? "WPS已完成"
                                        : "已完成"
                                    }</span>`
                                  : ""
                              }
                              ${
                                task.isNew
                                  ? '<span class="task-state-badge is-new">新增</span>'
                                  : ""
                              }
                              ${
                                task.repeated
                                  ? '<span class="task-state-badge is-priority">重点跟进</span>'
                                  : ""
                              }
                            </div>
                          </div>
                          ${
                            maintenanceEnabled && !isEditing
                              ? `<div class="task-row-actions">
                                  <button type="button" data-task-edit="${escapeAttr(
                                    task.key
                                  )}">编辑</button>
                                  <button type="button" data-task-toggle="${escapeAttr(
                                    task.key
                                  )}">${task.completed ? "撤销" : "完成"}</button>
                                </div>`
                              : ""
                          }
                        </article>
                      `;
                    })
                    .join("")
          }
        </div>
        <div class="task-panel-note">
          <span><i class="task-note-dot is-new"></i>新增任务</span>
          <span><i class="task-note-dot is-postponed"></i>后延任务</span>
          <span>WPS 备注含“完成 / 已完成 / 完结 / 已完结 / OK”时自动识别为已完成。</span>
        </div>
      </section>
    `;
  }

  function renderWpsMaintenanceLink() {
    if (!isCurrentDivisionMaintained()) {
      return "";
    }
    const wpsUrl =
      state.data.meta.wpsUrl || "https://www.kdocs.cn/l/cgLUXCKOLbMM";
    return `
      <a
        class="source-lock-badge wps-maintenance-link"
        href="${escapeAttr(wpsUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        title="打开 ${escapeAttr(state.data.meta.divisionName || "当前事业部")} WPS 原表进行维护"
      >
        <svg class="icon" aria-hidden="true"><use href="#icon-link"></use></svg>
        WPS 数据
      </a>
    `;
  }

  function renderEditButton(project, section) {
    const edited = getManualEdit(project, section) !== undefined;
    return `
      <button
        class="panel-edit-button ${edited ? "is-edited" : ""}"
        type="button"
        data-edit-section="${escapeAttr(section)}"
        title="${edited ? "已在本站编辑" : "编辑"}"
      >
        <svg class="icon" aria-hidden="true"><use href="#icon-edit"></use></svg>
        编辑
      </button>
    `;
  }

  function loadManualEdits() {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(EDITS_STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.warn("Manual edits could not be loaded.", error);
      return {};
    }
  }

  function projectIdentity(project) {
    return [
      project.divisionKey || state.activeDivisionKey || "",
      project.id || "",
      project.name || "",
      project.customer || "",
      projectDeveloper(project),
      !project.name ||
        project.name === "未填写项目名称" ||
        /^(SY|MY)$/i.test(project.id || "")
        ? project.sourceRow || project.key || ""
        : "",
    ].join("::");
  }

  function legacyProjectIdentity(project) {
    return [
      project.id || "",
      project.name || "",
      project.customer || "",
      projectDeveloper(project),
      !project.name ||
        project.name === "未填写项目名称" ||
        /^(SY|MY)$/i.test(project.id || "")
        ? project.sourceRow || project.key || ""
        : "",
    ].join("::");
  }

  function getManualEdit(project, section) {
    return getManualEditRecord(project, section)?.text;
  }

  function getManualEditRecord(project, section) {
    const edits =
      state.manualEdits?.[projectIdentity(project)] ||
      state.manualEdits?.[legacyProjectIdentity(project)];
    const value = edits?.[section];
    if (typeof value === "string") {
      return { text: value, segments: null, newLines: [] };
    }
    if (value && typeof value === "object" && typeof value.text === "string") {
      if (value.period && value.period !== state.data.meta.period) {
        return undefined;
      }
      return value;
    }
    return undefined;
  }

  function setManualEdit(project, section, value) {
    const identity = projectIdentity(project);
    if (!state.manualEdits[identity]) {
      state.manualEdits[identity] = {};
    }
    state.manualEdits[identity][section] = value;
    window.localStorage.setItem(EDITS_STORAGE_KEY, JSON.stringify(state.manualEdits));
  }

  function removeManualEdit(project, section) {
    const identity = projectIdentity(project);
    if (state.manualEdits[identity]) {
      delete state.manualEdits[identity][section];
      if (!Object.keys(state.manualEdits[identity]).length) {
        delete state.manualEdits[identity];
      }
    }
    const legacyIdentity = legacyProjectIdentity(project);
    if (state.manualEdits[legacyIdentity]) {
      delete state.manualEdits[legacyIdentity][section];
      if (!Object.keys(state.manualEdits[legacyIdentity]).length) {
        delete state.manualEdits[legacyIdentity];
      }
    }
    window.localStorage.setItem(EDITS_STORAGE_KEY, JSON.stringify(state.manualEdits));
  }

  function riskTextForProject(project) {
    const manual = getManualEdit(project, "risk");
    return manual !== undefined
      ? manual
      : riskManagementFields(project)
          .filter(([, value]) => value.trim())
          .map(([label, value]) => `${label}：${value}`)
          .join("\n\n");
  }

  function riskManagementFields(project) {
    const columns =
      RISK_MANAGEMENT_COLUMNS[state.activeDivisionKey] || {};
    return RISK_FIELD_ORDER.map((label) => {
      const field = project.sourceFields?.[columns[label]];
      return [label, valueToText(field?.value)];
    });
  }

  function delayResponsibilitySourceValue(project, label) {
    const columns =
      DELAY_RESPONSIBILITY_COLUMNS[state.activeDivisionKey] || {};
    const column = columns[label];
    const field = project.sourceFields?.[column];
    return field &&
      normalizeLabel(field.label) === normalizeLabel(label) &&
      field.section === "延期责任管理"
      ? valueToText(field.value)
      : "";
  }

  function coordinationTextForProject(project) {
    const manual = getManualEdit(project, "coordination");
    if (manual !== undefined) {
      return manual;
    }
    return coordinationSourceText(project);
  }

  function coordinationSourceText(project) {
    return Object.entries(project.raw || {})
      .filter(([label, value]) => {
        return (
          state.data.fieldSections?.[label] === "协调事项" && valueToText(value).trim()
        );
      })
      .map(([label, value]) => {
        const text = valueToText(value);
        return label === "任务" ? text : `${label}：${text}`;
      })
      .join("\n\n");
  }

  function computedColorAsHex(element) {
    if (!element) {
      return null;
    }
    const value = window.getComputedStyle(element).color;
    const match = value.match(
      /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/
    );
    if (!match) {
      return null;
    }
    const hex = `#${[match[1], match[2], match[3]]
      .map((channel) => Number(channel).toString(16).padStart(2, "0"))
      .join("")}`;
    return isRedColor(hex) ? hex : null;
  }

  function serializeCoordinationEditor(editor) {
    const rawLines = [[]];
    const currentLine = () => rawLines[rawLines.length - 1];

    const appendText = (text, color, strike) => {
      String(text || "")
        .replaceAll("\u00a0", " ")
        .split(/\r?\n/)
        .forEach((part, index) => {
          if (index > 0) {
            rawLines.push([]);
          }
          if (part) {
            currentLine().push({ text: part, color, strike });
          }
        });
    };

    const visit = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parent = node.parentElement;
        if (parent?.closest(".new-badge")) {
          return;
        }
        const decoration = parent
          ? window.getComputedStyle(parent).textDecorationLine
          : "";
        const strike = Boolean(
          parent?.closest?.(".wps-strike-text") ||
            decoration.includes("line-through")
        );
        appendText(node.nodeValue, computedColorAsHex(parent), strike);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return;
      }
      if (node.matches(".new-badge")) {
        return;
      }
      if (node.tagName === "BR") {
        rawLines.push([]);
        return;
      }
      const isBlock =
        node !== editor && ["DIV", "P", "LI"].includes(node.tagName);
      if (isBlock && currentLine().some((segment) => segment.text.trim())) {
        rawLines.push([]);
      }
      [...node.childNodes].forEach(visit);
    };

    [...editor.childNodes].forEach(visit);
    while (rawLines.length > 1 && !rawLines[0].some((segment) => segment.text.trim())) {
      rawLines.shift();
    }
    while (
      rawLines.length > 1 &&
      !rawLines[rawLines.length - 1].some((segment) => segment.text.trim())
    ) {
      rawLines.pop();
    }

    const lines = rawLines.map((segments) =>
      segments.filter((segment) => segment.text)
    );
    const text = lines
      .map((segments) => segments.map((segment) => segment.text).join(""))
      .join("\n")
      .trim();
    const segments = [];
    lines.forEach((lineSegments, index) => {
      if (index > 0) {
        segments.push({ text: "\n", color: null, strike: false });
      }
      segments.push(...lineSegments);
    });
    return {
      text,
      segments,
      lines,
      lineKeys: lines
        .map((segments) =>
          normalizeContentLine(
            segments.map((segment) => segment.text).join("")
          )
        )
        .filter(Boolean),
    };
  }

  function setCoordinationStatus(editor, message, stateName = "") {
    const status = editor
      .closest(".coordination-item")
      ?.querySelector("[data-coordination-status]");
    if (status) {
      status.textContent = message;
    }
    const badge = document.querySelector(".coordination-autosave-badge");
    if (badge) {
      badge.dataset.state = stateName;
    }
  }

  function saveCoordinationEditor(editor) {
    window.clearTimeout(coordinationSaveTimer);
    coordinationSaveTimer = null;
    const project = currentProject();
    if (!project || !editor?.isConnected) {
      return;
    }
    const serialized = serializeCoordinationEditor(editor);
    const sourceText = coordinationSourceText(project).trim();
    const currentRecord = getManualEditRecord(project, "coordination");
    const currentText = (currentRecord?.text || sourceText).trim();
    if (serialized.text === currentText) {
      setCoordinationStatus(editor, "没有需要保存的修改");
      return;
    }

    try {
      let sharedRecord = null;
      if (serialized.text === sourceText) {
        removeManualEdit(project, "coordination");
      } else {
        const sourceLineKeys = new Set(
          sourceText
            .split(/\r?\n/)
            .map(normalizeContentLine)
            .filter(Boolean)
        );
        const newLineKeys = [
          ...new Set(
            serialized.lineKeys.filter(
              (line) => !sourceLineKeys.has(line)
            )
          ),
        ];
        sharedRecord = {
          text: serialized.text,
          segments: serialized.segments,
          newLines: newLineKeys,
          updatedAt: new Date().toISOString(),
          period: state.data.meta.period,
        };
        setManualEdit(project, "coordination", sharedRecord);
      }
      const now = new Date();
      setCoordinationStatus(
        editor,
        state.sharedSyncConnected
          ? "已保存到共享编辑"
          : `已保存到当前浏览器 ${String(now.getHours()).padStart(2, "0")}:${String(
          now.getMinutes()
        ).padStart(2, "0")}`,
        "saved"
      );
      void pushSharedCoordination(project, sharedRecord);
    } catch (error) {
      console.error(error);
      setCoordinationStatus(editor, "自动保存失败，请检查浏览器存储", "error");
    }
  }

  function queueCoordinationSave(editor) {
    setCoordinationStatus(editor, "正在保存到当前浏览器…", "saving");
    window.clearTimeout(coordinationSaveTimer);
    coordinationSaveTimer = window.setTimeout(
      () => saveCoordinationEditor(editor),
      550
    );
  }

  function loadNewContentDiffs() {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(NEW_CONTENT_STORAGE_KEY) || "{}"
      );
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.warn("New-content markers could not be loaded.", error);
      return {};
    }
  }

  function loadTaskStates() {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(TASK_STATE_STORAGE_KEY) || "{}"
      );
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch (error) {
      console.warn("Coordination task state could not be loaded.", error);
      return {};
    }
  }

  function saveTaskStates() {
    window.localStorage.setItem(
      TASK_STATE_STORAGE_KEY,
      JSON.stringify(state.taskStates || {})
    );
  }

  function loadPreviousGroup() {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(PREVIOUS_GROUP_STORAGE_KEY) || "null"
      );
      return isValidGroup(parsed) ? parsed : null;
    } catch (error) {
      console.warn("Previous weekly snapshot could not be loaded.", error);
      return null;
    }
  }

  function savePreviousGroup(group) {
    if (!isValidGroup(group)) {
      return;
    }
    state.previousGroup = cloneData(group);
    try {
      window.localStorage.setItem(
        PREVIOUS_GROUP_STORAGE_KEY,
        JSON.stringify(state.previousGroup)
      );
    } catch (error) {
      console.warn("Previous weekly snapshot could not be saved.", error);
    }
  }

  function loadWatchedProjects() {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(WATCH_STORAGE_KEY) || "{}"
      );
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.warn("Watched projects could not be loaded.", error);
      return {};
    }
  }

  function isWatched(project) {
    const watched =
      state.watchedProjects[projectIdentity(project)] ||
      state.watchedProjects[legacyProjectIdentity(project)];
    return Boolean(watched && watched.watched !== false);
  }

  function toggleWatchedProject(project) {
    const identity = projectIdentity(project);
    const legacyIdentity = legacyProjectIdentity(project);
    const watched = isWatched(project);
    const now = new Date().toISOString();
    if (watched) {
      delete state.watchedProjects[legacyIdentity];
      state.watchedProjects[identity] = {
        watched: false,
        addedAt: state.watchedProjects[identity]?.addedAt || "",
        updatedAt: now,
      };
    } else {
      state.watchedProjects[identity] = {
        watched: true,
        addedAt: now,
        updatedAt: now,
      };
      delete state.watchedProjects[legacyIdentity];
    }
    window.localStorage.setItem(
      WATCH_STORAGE_KEY,
      JSON.stringify(state.watchedProjects)
    );
    renderArchive();
    renderWatchlist();
    pushSharedWatchlist(identity, project);
    showToast(
      isWatched(project) ? "已将项目加入关注。" : "已取消关注该项目。"
    );
  }

  function loadCompletionConfirmations() {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(COMPLETION_STORAGE_KEY) || "{}"
      );
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch (error) {
      console.warn("Completion confirmations could not be loaded.", error);
      return {};
    }
  }

  function isCompletionConfirmed(project) {
    const entry =
      state.completionConfirmations[projectIdentity(project)] ||
      state.completionConfirmations[legacyProjectIdentity(project)];
    return Boolean(entry && entry.period === state.data.meta.period);
  }

  function updateCompletionResetControl() {
    const count = Object.values(state.completionConfirmations || {}).filter(
      (entry) => entry?.period === state.data.meta.period
    ).length;
    elements.undoAllCompletions.hidden = count === 0;
    elements.undoAllCompletions.title =
      count > 0
        ? `一次性撤销全部 ${count} 个项目的完成确认`
        : "当前没有需要撤销的完成确认";
  }

  function clearAllCompletionConfirmations() {
    const period = state.data.meta.period;
    const identities = Object.entries(state.completionConfirmations || {})
      .filter(([, entry]) => entry?.period === period)
      .map(([identity]) => identity);
    const count = identities.length;
    state.completionConfirmations = {};
    window.localStorage.setItem(COMPLETION_STORAGE_KEY, "{}");
    closeCompletionModal();
    renderAll();
    void pushSharedCompletionResets(identities, period);
    showToast(
      count > 0 ? `已一次性撤销 ${count} 个项目的完成确认。` : "当前没有需要撤销的完成确认。"
    );
  }

  function openCompletionModal(project, action = "confirm") {
    state.pendingCompletionProjectKey = project.key;
    state.pendingCompletionAction = action;
    const isUndo = action === "undo";
    elements.completionTitle.textContent = isUndo ? "撤销完成确认" : "确认项目完成";
    elements.completionDescription.textContent = isUndo
      ? "撤销后，项目名称前的绿色完成勾选会被移除。"
      : "确认后，项目名称前会显示绿色完成勾选，并同步标记为“已完成确认”。";
    elements.confirmCompletion.textContent = isUndo ? "撤销确认" : "确认完成";
    elements.completionModal.hidden = false;
    document.body.classList.add("modal-open");
    elements.confirmCompletion.focus();
  }

  function closeCompletionModal() {
    state.pendingCompletionProjectKey = "";
    state.pendingCompletionAction = "confirm";
    elements.completionModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function confirmCurrentProjectCompletion() {
    const project = state.data.projects.find(
      (candidate) => candidate.key === state.pendingCompletionProjectKey
    );
    if (!project) {
      closeCompletionModal();
      return;
    }
    applyProjectCompletion(
      project,
      state.pendingCompletionAction === "undo" ? "undo" : "confirm"
    );
  }

  function applyProjectCompletion(project, action) {
    const isUndo = action === "undo";
    if (isUndo) {
      delete state.completionConfirmations[projectIdentity(project)];
      delete state.completionConfirmations[legacyProjectIdentity(project)];
    } else {
      const now = new Date().toISOString();
      state.completionConfirmations[projectIdentity(project)] = {
        confirmedAt: now,
        updatedAt: now,
        period: state.data.meta.period,
      };
      delete state.completionConfirmations[legacyProjectIdentity(project)];
    }
    window.localStorage.setItem(
      COMPLETION_STORAGE_KEY,
      JSON.stringify(state.completionConfirmations)
    );
    closeCompletionModal();
    renderArchive();
    renderWatchlist();
    updateCompletionResetControl();
    void pushSharedCompletion(project, !isUndo);
    showToast(isUndo ? "已撤销完成确认。" : "项目已完成确认。");
  }

  function computeNewContentDiffs(previousData, nextData) {
    const previousProjects = new Map(
      previousData.projects.map((project) => [projectIdentity(project), project])
    );
    const diffs = {};
    nextData.projects.forEach((project) => {
      const key = projectIdentity(project);
      const previousProject = previousProjects.get(key);
      const previousRisk = new Set(sectionLines(previousProject, previousData, "风险管理"));
      const previousCoordination = new Set(
        sectionLines(previousProject, previousData, "协调事项")
      );
      const newRisk = sectionLines(project, nextData, "风险管理").filter(
        (line) => !previousRisk.has(line)
      );
      const newCoordination = sectionLines(project, nextData, "协调事项").filter(
        (line) => !previousCoordination.has(line)
      );
      if (newRisk.length || newCoordination.length) {
        diffs[key] = {
          risk: newRisk,
          coordination: newCoordination,
        };
      }
    });
    return diffs;
  }

  function mergeNewContentDiffs(existing, incoming) {
    const merged = structuredClone(existing || {});
    Object.entries(incoming).forEach(([projectKey, sections]) => {
      if (!merged[projectKey]) {
        merged[projectKey] = {};
      }
      ["risk", "coordination"].forEach((section) => {
        merged[projectKey][section] = [
          ...new Set([
            ...(merged[projectKey][section] || []),
            ...(sections[section] || []),
          ]),
        ];
      });
    });
    return merged;
  }

  function sectionLines(project, dataset, section) {
    if (!project) {
      return [];
    }
    return Object.entries(project.raw || {})
      .filter(([label, value]) => {
        return dataset.fieldSections?.[label] === section && valueToText(value).trim();
      })
      .flatMap(([, value]) =>
        valueToText(value)
          .split(/\r?\n/)
          .map(normalizeContentLine)
          .filter(Boolean)
      );
  }

  function normalizeContentLine(line) {
    return String(line || "").replace(/\s+/g, " ").trim();
  }

  function newLinesFor(project, section) {
    const lines = state.newContentDiffs?.[projectIdentity(project)]?.[section] || [];
    return new Set(lines);
  }

  function hasNewLines(project, section) {
    return newLinesFor(project, section).size > 0;
  }

  function renderHighlightedLines(text, newLines) {
    const lines = valueToText(text)
      .split(/\r?\n/)
      .filter((line) => line.trim());
    if (!lines.length) {
      return '<span class="content-line">未填写</span>';
    }
    return lines
      .map((line) => {
        const isNew = newLines.has(normalizeContentLine(line));
        return `<span class="content-line ${isNew ? "is-new" : ""}">${escapeHTML(
          line
        )}${isNew ? '<em class="new-badge">新增</em>' : ""}</span>`;
      })
      .join("");
  }

  function sourceTextSegments(project, label, text) {
    const storedSegments = project.redText?.[label];
    if (Array.isArray(storedSegments) && storedSegments.length) {
      return storedSegments;
    }
    return [{ text: valueToText(text), color: null, strike: false }];
  }

  function splitSourceSegments(segments) {
    const lines = [[]];
    segments.forEach((segment) => {
      const text = String(segment?.text ?? "");
      if (!text) {
        return;
      }
      const color = /^#[0-9a-f]{6}$/i.test(segment?.color || "")
        ? segment.color
        : null;
      const strike = Boolean(segment?.strike);
      text.split(/\r?\n/).forEach((part, index) => {
        if (index > 0) {
          lines.push([]);
        }
        if (part) {
          lines[lines.length - 1].push({ text: part, color, strike });
        }
      });
    });
    return lines.filter((line) => line.some((segment) => segment.text.trim()));
  }

  function renderSourceSegments(segments, maxLength = Infinity) {
    let remaining = maxLength;
    return segments
      .map((segment) => {
        if (remaining <= 0) {
          return "";
        }
        let text = segment.text;
        if (text.length > remaining) {
          text = text.slice(0, Math.max(remaining - 1, 0)) + "…";
        }
        remaining -= text.length;
        const classes = [];
        if (segment.color) {
          classes.push("wps-red-text");
        }
        if (segment.strike) {
          classes.push("wps-strike-text");
        }
        const escaped = escapeHTML(text);
        if (!classes.length) {
          return escaped;
        }
        const style = segment.color ? ` style="color:${segment.color}"` : "";
        return `<span class="${classes.join(" ")}"${style}>${escaped}</span>`;
      })
      .join("");
  }

  function renderSourceHighlightedLines(project, label, text, newLines = new Set()) {
    const lines = splitSourceSegments(sourceTextSegments(project, label, text));
    if (!lines.length) {
      return '<span class="content-line">未填写</span>';
    }
    return lines
      .map((segments) => {
        const lineText = segments.map((segment) => segment.text).join("");
        const isNew = newLines.has(normalizeContentLine(lineText));
        return `<span class="content-line ${isNew ? "is-new" : ""}">${renderSourceSegments(
          segments
        )}${isNew ? '<em class="new-badge">新增</em>' : ""}</span>`;
      })
      .join("");
  }

  function wpsRedPreview(project, maxLength = 58) {
    const preferredLabels = [
      "任务",
      "项目风险预兆",
      "风险影响",
      "风险责任部门",
      "延期责任部门",
      "延期责任人",
      "责任分类/现象",
      "后延问题",
    ];
    const labels = [
      ...preferredLabels,
      ...Object.keys(project.redText || {}).filter(
        (label) => !preferredLabels.includes(label)
      ),
    ];
    for (const label of labels) {
      if (!project.redText?.[label]) {
        continue;
      }
      const lines = splitSourceSegments(
        sourceTextSegments(project, label, rawValue(project, [label]))
      );
      const redLine = lines.find((line) =>
        line.some((segment) => isRedColor(segment.color))
      );
      if (redLine) {
        return {
          label,
          html: renderSourceSegments(redLine, maxLength),
        };
      }
    }
    return null;
  }

  function filterProjects(options = {}) {
    return state.data.projects.filter((project) => {
      if (
        options.ignore !== "status" &&
        state.filters.status &&
        project.status !== state.filters.status
      ) {
        return false;
      }
      if (
        options.ignore !== "developer" &&
        state.filters.developer &&
        projectDeveloper(project) !== state.filters.developer
      ) {
        return false;
      }
      if (
        options.ignore !== "production" &&
        state.filters.production &&
        normalizeProduction(project.production) !== state.filters.production
      ) {
        return false;
      }
      return true;
    });
  }

  function hasActiveFilters() {
    return Object.values(state.filters).some(Boolean);
  }

  function uniqueDeveloperNames() {
    const developerOrder = DEVELOPER_ORDERS[state.activeDivisionKey] || [];
    const present = [...new Set(state.data.projects.map((project) => projectDeveloper(project)))];
    const remaining = present
      .filter((developer) => !developerOrder.includes(developer))
      .sort((a, b) => a.localeCompare(b, "zh-CN"));
    return [...developerOrder, ...remaining];
  }

  function developerGroups() {
    const groups = new Map();
    state.data.projects.forEach((project) => {
      const developer = projectDeveloper(project);
      if (!groups.has(developer)) {
        groups.set(developer, []);
      }
      groups.get(developer).push(project);
    });
    return [...groups.entries()].sort(
      (a, b) => developerOrderIndex(a[0]) - developerOrderIndex(b[0])
    );
  }

  function developerOrderIndex(developer) {
    const developerOrder = DEVELOPER_ORDERS[state.activeDivisionKey] || [];
    const index = developerOrder.indexOf(developer);
    return index === -1 ? developerOrder.length : index;
  }

  function rawValue(project, aliases) {
    const wanted = aliases.map(normalizeLabel);
    const source = project.raw || {};
    for (const [key, value] of Object.entries(source)) {
      if (wanted.includes(normalizeLabel(key))) {
        const text = valueToText(value);
        if (text) {
          return text;
        }
      }
    }
    return "";
  }

  function projectSupervisor(project) {
    const supervisor = rawValue(project, FIELD_ALIASES.supervisor).trim();
    return !supervisor || supervisor === "/" ? "未标注" : supervisor;
  }

  function firstRawValue(project, aliasGroups) {
    for (const aliases of aliasGroups) {
      const value = rawValue(project, aliases);
      if (value) {
        return value;
      }
    }
    return "";
  }

  function statusMeta(status) {
    return (
      STATUS_META[status] || {
        color: "var(--slate)",
        bg: "var(--slate-soft)",
        text: "#536176",
        dot: "var(--slate)",
      }
    );
  }

  function statusPill(status) {
    const meta = statusMeta(status);
    return `<span class="status-pill" data-status="${escapeAttr(
      status
    )}" style="--status-bg:${meta.bg};--status-text:${meta.text};--status-dot:${
      meta.dot
    }">${escapeHTML(status)}</span>`;
  }

  function orderedStatuses(statuses) {
    return [...statuses].sort((a, b) => {
      const aIndex = STATUS_ORDER.indexOf(a);
      const bIndex = STATUS_ORDER.indexOf(b);
      return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
    });
  }

  function compareProjectRisk(a, b) {
    const statusRank = {
      项目后延: 0,
      项目暂停: 1,
      状态未标注: 2,
      正常推进: 3,
      项目计划中: 3,
      正常完成: 4,
    };
    const rankDifference = (statusRank[a.status] ?? 5) - (statusRank[b.status] ?? 5);
    if (rankDifference) {
      return rankDifference;
    }
    const recoverA = rawValue(a, FIELD_ALIASES.recoverable);
    const recoverB = rawValue(b, FIELD_ALIASES.recoverable);
    if (recoverA === "否" && recoverB !== "否") {
      return -1;
    }
    if (recoverB === "否" && recoverA !== "否") {
      return 1;
    }
    const aDelay = Number.isFinite(a.delayDays) ? a.delayDays : 0;
    const bDelay = Number.isFinite(b.delayDays) ? b.delayDays : 0;
    if (bDelay !== aDelay) {
      return bDelay - aDelay;
    }
    const aTrend = numberValue(rawValue(a, FIELD_ALIASES.trendDays));
    const bTrend = numberValue(rawValue(b, FIELD_ALIASES.trendDays));
    return bTrend - aTrend;
  }

  function delayText(days) {
    if (!Number.isFinite(days)) {
      return "预测日期待补充";
    }
    if (days > 0) {
      return `预测较承诺延后 ${days} 天`;
    }
    if (days < 0) {
      return `预测较承诺提前 ${Math.abs(days)} 天`;
    }
    return "预测与承诺同日";
  }

  function displayProjectId(project) {
    const id = String(project.id || "").trim();
    if (!id || id === "SY") {
      return `NPI ${String(project.sourceRow || "").padStart(2, "0")}`;
    }
    return id;
  }

  function normalizeProduction(value) {
    const text = valueToText(value);
    return text ? text.replace(/\s*[\r\n]+\s*/g, " / ") : "未标注";
  }

  function normalizeDeveloperName(value, divisionKey = state.activeDivisionKey) {
    const developer = valueToText(value) || "未标注";
    return divisionKey === "commercial"
      ? COMMERCIAL_DEVELOPER_ALIASES[developer] || developer
      : CIVIL_DEVELOPER_ALIASES[developer] || developer;
  }

  function projectDeveloper(project, divisionKey = state.activeDivisionKey) {
    return normalizeDeveloperName(
      project?.developer || project?.raw?.["开发处"],
      divisionKey
    );
  }

  function normalizeGroupDeveloperNames(group) {
    Object.entries(group.divisions || {}).forEach(([divisionKey, dataset]) => {
      (dataset.projects || []).forEach((project) => {
        const developer = normalizeDeveloperName(
          project.developer || project.raw?.["开发处"],
          divisionKey
        );
        project.developer = developer;
        if (project.raw) {
          project.raw["开发处"] = developer;
        }
      });
    });
    return group;
  }

  function canonicalStage(value) {
    const stage = valueToText(value);
    if (stage === "设计评审") {
      return "设计阶段";
    }
    if (["大货", "大货交付"].includes(stage)) {
      return "大货阶段";
    }
    if (["初始设计", "设计阶段", "设计定型", "大货阶段", "暂停", "终止", "完成"].includes(stage)) {
      return stage;
    }
    return "初始设计";
  }

  function normalizeLabel(value) {
    return String(value || "").replace(/\s+/g, "").replace(/[（）]/g, "");
  }

  function countBy(items, keyFunction) {
    return items.reduce((counts, item) => {
      const key = keyFunction(item) || "未标注";
      counts[key] = (counts[key] || 0) + 1;
      return counts;
    }, {});
  }

  function uniqueSorted(values) {
    return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  }

  function sortCountDesc(a, b) {
    return b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN");
  }

  function numberValue(value) {
    const number = Number(String(value).replace(/[^\d.-]/g, ""));
    return Number.isFinite(number) ? number : 0;
  }

  function signedNumber(value) {
    if (!Number.isFinite(value)) {
      return "—";
    }
    return value > 0 ? `+${value}` : String(value);
  }

  function formatDate(value) {
    const text = valueToText(value);
    if (!text) {
      return "";
    }
    const match = text.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (!match) {
      return text.split(/\r?\n/)[0];
    }
    return `${match[1]}.${match[2].padStart(2, "0")}.${match[3].padStart(2, "0")}`;
  }

  function evaluateActualCompletionDate(value) {
    const raw = valueToText(value);
    if (!raw) {
      return { status: "missing", raw: "", display: "待补充" };
    }

    const normalized = raw
      .replace(/年/g, "-")
      .replace(/月/g, "-")
      .replace(/日/g, "")
      .replace(/[./]/g, "-")
      .trim();
    const fullYearMatch = normalized.match(
      /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/
    );
    const shortYearMatch = normalized.match(
      /^(\d{2})-(\d{1,2})-(\d{1,2})(?:[T\s]+\d{1,2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?$/
    );
    const match = fullYearMatch || shortYearMatch;
    if (!match) {
      return { status: "invalid", raw, display: "数据异常" };
    }

    const year =
      match[1].length === 2 ? 2000 + Number(match[1]) : Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day, 12));
    const isValid =
      year >= 1900 &&
      year <= 2100 &&
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day;
    if (!isValid) {
      return { status: "invalid", raw, display: "数据异常" };
    }

    return {
      status: "valid",
      raw,
      display: `${year}.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`,
    };
  }

  function formatDateTime(value) {
    const text = valueToText(value);
    if (!text) {
      return "待补充";
    }
    const date = new Date(text);
    if (Number.isNaN(date.getTime())) {
      return text;
    }
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }

  function valueToText(value) {
    if (value === null || value === undefined) {
      return "";
    }
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, "0");
      const day = String(value.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
    return String(value).trim();
  }

  function emptyPanel(message) {
    return `<p class="empty-risk">${escapeHTML(message)}</p>`;
  }

  function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  }

  function escapeHTML(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function escapeAttr(value) {
    return escapeHTML(value).replaceAll("`", "&#096;");
  }

  function syncProjectDetailMode() {
    const isProjectDetail =
      state.page === "archives" &&
      Boolean(state.selectedProjectKey) &&
      state.data.projects.some(
        (project) => project.key === state.selectedProjectKey
      );
    document.body.classList.toggle("is-project-detail", isProjectDetail);
  }

  function switchDivision(divisionKey) {
    if (!state.group.divisions[divisionKey]) {
      return;
    }
    if (!isDivisionUnlocked(divisionKey)) {
      showDivisionAccessGate(divisionKey);
      return;
    }
    if (divisionKey === state.activeDivisionKey) {
      return;
    }
    state.activeDivisionKey = divisionKey;
    state.data = state.group.divisions[divisionKey];
    updateCoreMeetingNav();
    state.filters = { status: "", developer: "", production: "" };
    state.archiveOffice = "";
    state.archiveSupervisor = "";
    state.selectedProjectKey = "";
    state.explorerQuery = "";
    state.explorerLevel = "";
    state.explorerProjectKey = "";
    state.detailReturnPage = "archives";
    updateMeta();
    renderAll();
    switchPage("overview");
    showToast(`已切换至${state.data.meta.divisionName || divisionKey}。`);
  }

  function updateCoreMeetingNav() {
    const nav = document.getElementById("core-meeting-nav");
    if (nav) nav.hidden = state.activeDivisionKey !== "commercial";
  }

  function switchPage(page) {
    state.page = page;
    const views = {
      overview: elements.overviewView,
      archives: elements.archivesView,
      watchlist: elements.watchlistView,
      comparison: elements.comparisonView,
    };
    const titles = {
      overview: "项目周报",
      archives: "开发处",
      watchlist: "关注项目",
      comparison: "周报对比",
    };
    Object.entries(views).forEach(([key, view]) => {
      view.hidden = key !== page;
      view.classList.toggle("is-active", key === page);
    });
    elements.pageTitle.textContent = titles[page] || "项目周报";
    document.body.dataset.page = page;
    syncProjectDetailMode();
    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.page === page);
    });
    if (page === "archives") {
      renderArchiveSelector();
      renderArchive();
    }
    if (page === "watchlist") {
      renderWatchlist();
    }
    if (page === "comparison") {
      renderComparison();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function currentProject() {
    return state.data.projects.find((project) => project.key === state.selectedProjectKey);
  }

  function beginManualEdit(section) {
    if (!EDITABLE_SECTIONS.has(section)) {
      return;
    }
    const project = currentProject();
    const content = document.querySelector(`[data-edit-content="${section}"]`);
    if (!project || !content) {
      return;
    }
    const currentText =
      section === "risk" ? riskTextForProject(project) : coordinationTextForProject(project);
    content.innerHTML = `
      <div class="manual-edit">
        <textarea class="manual-edit-textarea" data-edit-textarea="${escapeAttr(
          section
        )}" rows="${section === "risk" ? 7 : 12}">${escapeHTML(currentText)}</textarea>
        <div class="manual-edit-actions">
          <span>修改将保存在当前浏览器</span>
          <button class="button button-quiet" type="button" data-cancel-edit>取消</button>
          <button class="button button-primary" type="button" data-save-edit="${escapeAttr(
            section
          )}">保存</button>
        </div>
      </div>
    `;
    content.querySelector("textarea")?.focus();
  }

  function saveManualEdit(section) {
    if (!EDITABLE_SECTIONS.has(section)) {
      return;
    }
    const project = currentProject();
    const textarea = document.querySelector(`[data-edit-textarea="${section}"]`);
    if (!project || !textarea) {
      return;
    }
    try {
      setManualEdit(project, section, textarea.value.trim());
      renderArchiveDetail(project);
      showToast(section === "risk" ? "风险与延期已保存。" : "协调事项已保存。");
    } catch (error) {
      console.error(error);
      showToast("保存失败，请检查浏览器是否允许本地存储。");
    }
  }

  function cancelManualEdit() {
    const project = currentProject();
    if (project) {
      renderArchiveDetail(project);
    }
  }

  function openProject(key, returnPage = "archives") {
    const project = state.data.projects.find((candidate) => candidate.key === key);
    if (!project) {
      return;
    }
    state.selectedProjectKey = key;
    state.detailReturnPage = returnPage;
    state.archiveOffice = projectDeveloper(project);
    state.archiveSupervisor = projectSupervisor(project);
    state.filters.developer = projectDeveloper(project);
    switchPage("archives");
    renderOverview();
    renderArchiveSelector();
    renderArchive();
    elements.archiveSelect.value = state.archiveSupervisor;
  }

  function openOffice(developer) {
    state.archiveOffice = developer;
    state.archiveSupervisor = "";
    state.selectedProjectKey = "";
    state.filters.developer = developer;
    switchPage("archives");
    renderOverview();
    renderArchiveSelector();
    renderArchive();
  }

  function toggleFilter(key, value) {
    state.filters[key] = state.filters[key] === value ? "" : value;
    if (key === "developer") {
      state.filters.production = "";
    }
    renderOverview();
  }

  function clearFilter(key) {
    state.filters[key] = "";
    renderOverview();
  }

  function clearAllFilters() {
    state.filters.status = "";
    state.filters.developer = "";
    state.filters.production = "";
    renderOverview();
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const accessDivisionButton = event.target.closest(
        "[data-access-division]"
      );
      if (accessDivisionButton) {
        showDivisionAccessGate(accessDivisionButton.dataset.accessDivision);
        return;
      }

      const divisionButton = event.target.closest(".division-tab[data-division]");
      if (divisionButton) {
        switchDivision(divisionButton.dataset.division);
        return;
      }

      const pageButton = event.target.closest(".nav-item[data-page]");
      if (pageButton) {
        switchPage(pageButton.dataset.page);
        return;
      }

      const officePageTrigger = event.target.closest("[data-open-office]");
      if (officePageTrigger) {
        openOffice(officePageTrigger.dataset.openOffice);
        return;
      }

      if (event.target.closest("[data-open-archives]")) {
        switchPage("archives");
        return;
      }

      if (event.target.closest("[data-return-office-list]")) {
        state.archiveOffice = "";
        state.archiveSupervisor = "";
        state.selectedProjectKey = "";
        state.detailReturnPage = "archives";
        renderArchiveSelector();
        renderArchive();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (event.target.closest("[data-return-office-overview]")) {
        if (state.detailReturnPage === "watchlist") {
          state.selectedProjectKey = "";
          switchPage("watchlist");
          return;
        }
        if (state.detailReturnPage === "comparison") {
          state.selectedProjectKey = "";
          switchPage("comparison");
          return;
        }
        state.selectedProjectKey = "";
        renderArchiveSelector();
        renderArchive();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (event.target.closest("[data-watch-project]")) {
        const project = currentProject();
        if (project) {
          toggleWatchedProject(project);
        }
        return;
      }

      if (event.target.closest("[data-confirm-completion]")) {
        const project = currentProject();
        if (project) {
          applyProjectCompletion(
            project,
            isCompletionConfirmed(project) ? "undo" : "confirm"
          );
        }
        return;
      }

      if (event.target.closest("[data-undo-all-completions]")) {
        clearAllCompletionConfirmations();
        return;
      }

      if (event.target.closest("[data-close-completion]")) {
        closeCompletionModal();
        return;
      }

      if (event.target.closest("[data-task-add]")) {
        beginNewCoordinationTask();
        return;
      }

      if (event.target.closest("[data-new-task-save]")) {
        const project = currentProject();
        if (project) {
          saveNewCoordinationTask(project);
        }
        return;
      }

      if (event.target.closest("[data-new-task-cancel]")) {
        cancelNewCoordinationTask();
        return;
      }

      const taskToggle = event.target.closest("[data-task-toggle]");
      if (taskToggle) {
        const project = currentProject();
        if (project) {
          toggleCoordinationTask(project, taskToggle.dataset.taskToggle);
        }
        return;
      }

      const taskEdit = event.target.closest("[data-task-edit]");
      if (taskEdit) {
        beginCoordinationTaskEdit(taskEdit.dataset.taskEdit);
        return;
      }

      const taskSave = event.target.closest("[data-task-save]");
      if (taskSave) {
        const project = currentProject();
        if (project) {
          saveCoordinationTaskEdit(project, taskSave.dataset.taskSave);
        }
        return;
      }

      if (event.target.closest("[data-task-cancel]")) {
        cancelCoordinationTaskEdit();
        return;
      }

      if (event.target.closest("[data-task-toggle-hidden]")) {
        state.hideCompletedTasks = !state.hideCompletedTasks;
        rerenderCurrentProjectDetail();
        return;
      }

      const comparisonFilter = event.target.closest("[data-comparison-filter]");
      if (comparisonFilter) {
        state.comparisonType = comparisonFilter.dataset.comparisonFilter || "all";
        renderComparison();
        return;
      }

      const levelFilterTrigger = event.target.closest("[data-level-filter]");
      if (levelFilterTrigger) {
        const level = levelFilterTrigger.dataset.levelFilter;
        state.explorerLevel = state.explorerLevel === level ? "" : level;
        state.explorerProjectKey = "";
        renderLevelPanel();
        renderProjectExplorer();
        document.querySelector(".project-explorer")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        return;
      }

      const explorerProject = event.target.closest("[data-explorer-project]");
      if (explorerProject) {
        state.explorerProjectKey = explorerProject.dataset.explorerProject;
        renderProjectExplorer();
        return;
      }

      const projectTrigger = event.target.closest("[data-open-project]");
      if (projectTrigger) {
        openProject(
          projectTrigger.dataset.openProject,
          projectTrigger.dataset.projectReturn || "archives"
        );
        return;
      }

      const editTrigger = event.target.closest("[data-edit-section]");
      if (editTrigger) {
        beginManualEdit(editTrigger.dataset.editSection);
        return;
      }

      const saveEditTrigger = event.target.closest("[data-save-edit]");
      if (saveEditTrigger) {
        saveManualEdit(saveEditTrigger.dataset.saveEdit);
        return;
      }

      const cancelEditTrigger = event.target.closest("[data-cancel-edit]");
      if (cancelEditTrigger) {
        cancelManualEdit();
        return;
      }

      const statusFilter = event.target.closest("[data-filter-status]");
      if (statusFilter) {
        const value = statusFilter.dataset.filterStatus;
        if (value) {
          toggleFilter("status", value);
        } else {
          state.filters.status = "";
          renderOverview();
        }
        return;
      }

      const developerFilter = event.target.closest("[data-filter-developer]");
      if (developerFilter) {
        toggleFilter("developer", developerFilter.dataset.filterDeveloper);
        return;
      }

      const productionFilter = event.target.closest("[data-filter-production]");
      if (productionFilter) {
        toggleFilter("production", productionFilter.dataset.filterProduction);
        return;
      }

      const clearFilterButton = event.target.closest("[data-clear-filter]");
      if (clearFilterButton) {
        clearFilter(clearFilterButton.dataset.clearFilter);
        return;
      }

      if (event.target.closest("[data-clear-all-filters]")) {
        clearAllFilters();
        return;
      }

      if (event.target.closest("[data-open-sync]")) {
        openSyncModal();
        return;
      }

      if (event.target.closest("[data-open-shared-sync]")) {
        openSharedSyncModal();
        return;
      }

      if (event.target.closest("[data-close-shared-sync]")) {
        closeSharedSyncModal();
        return;
      }

      if (event.target.closest("[data-export-workbook]")) {
        exportWeeklyWorkbook();
        return;
      }

      if (event.target.closest("[data-close-sync]")) {
        closeSyncModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      const newTaskEditor = event.target.closest("[data-new-task-editor]");
      if (newTaskEditor && (event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        const project = currentProject();
        if (project) {
          saveNewCoordinationTask(project);
        }
        return;
      }
      if (newTaskEditor && event.key === "Escape") {
        event.preventDefault();
        cancelNewCoordinationTask();
        return;
      }
      const coordinationEditor = event.target.closest(
        "[data-coordination-editor]"
      );
      if (coordinationEditor && event.key === "Enter") {
        event.preventDefault();
        document.execCommand("insertLineBreak");
        return;
      }
      if (
        (event.key === "Enter" || event.key === " ") &&
        event.target.matches("tr[data-open-project]")
      ) {
        event.preventDefault();
        openProject(event.target.dataset.openProject);
      }
      if (event.key === "Escape" && !elements.syncModal.hidden) {
        closeSyncModal();
      }
      if (event.key === "Escape" && !elements.completionModal.hidden) {
        closeCompletionModal();
      }
      if (event.key === "Escape" && !elements.sharedSyncModal.hidden) {
        closeSharedSyncModal();
      }
    });

    document.addEventListener("input", (event) => {
      const coordinationEditor = event.target.closest(
        "[data-coordination-editor]"
      );
      if (coordinationEditor) {
        queueCoordinationSave(coordinationEditor);
        return;
      }
      const taskEditor = event.target.closest("[data-task-editor]");
      if (taskEditor) {
        queueCoordinationTaskSave(taskEditor);
      }
    });

    document.addEventListener("focusout", (event) => {
      const coordinationEditor = event.target.closest(
        "[data-coordination-editor]"
      );
      if (coordinationEditor) {
        saveCoordinationEditor(coordinationEditor);
      }
    });

    document.addEventListener("change", (event) => {
      if (event.target.id !== "office-supervisor-filter") {
        return;
      }
      state.archiveSupervisor = event.target.value;
      state.selectedProjectKey = "";
      renderArchiveSelector();
      renderArchive();
    });

    elements.archiveSelect.addEventListener("change", (event) => {
      state.archiveSupervisor = event.target.value;
      state.selectedProjectKey = "";
      renderArchive();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    elements.projectDetailSearch.addEventListener("input", (event) => {
      state.explorerQuery = event.target.value;
      state.explorerProjectKey = "";
      renderProjectExplorer();
    });

    elements.projectDetailLevelFilter.addEventListener("change", (event) => {
      state.explorerLevel = event.target.value;
      state.explorerProjectKey = "";
      renderProjectExplorer();
    });

    elements.archiveClear.addEventListener("click", () => {
      state.selectedProjectKey = "";
      state.archiveSupervisor = "";
      state.archiveOffice = "";
      elements.archiveSelect.value = "";
      renderArchiveSelector();
      renderArchive();
    });

    elements.officeOverviewBack.addEventListener("click", () => {
      state.selectedProjectKey = "";
      renderArchiveSelector();
      renderArchive();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    elements.workbookFile.addEventListener("change", (event) => {
      const [file] = event.target.files;
      if (file) {
        setPendingFile(file);
      }
    });

    elements.importData.addEventListener("click", importPendingFile);
    elements.resetData.addEventListener("click", resetToEmbeddedData);
    elements.confirmCompletion.addEventListener(
      "click",
      confirmCurrentProjectCompletion
    );
    elements.divisionAccessForm.addEventListener(
      "submit",
      handleDivisionAccessSubmit
    );
    elements.divisionAccessInput.addEventListener("input", () =>
      setDivisionAccessMessage("")
    );
    elements.undoAllCompletions.addEventListener(
      "click",
      clearAllCompletionConfirmations
    );
    elements.connectSharedSync.addEventListener("click", connectSharedSync);
    elements.disconnectSharedSync.addEventListener(
      "click",
      disconnectSharedSync
    );

    const fileDrop = document.querySelector(".file-drop");
    ["dragenter", "dragover"].forEach((type) => {
      fileDrop.addEventListener(type, (event) => {
        event.preventDefault();
        fileDrop.classList.add("is-dragging");
      });
    });
    ["dragleave", "drop"].forEach((type) => {
      fileDrop.addEventListener(type, (event) => {
        event.preventDefault();
        fileDrop.classList.remove("is-dragging");
      });
    });
    fileDrop.addEventListener("drop", (event) => {
      const [file] = event.dataTransfer.files;
      if (file) {
        setPendingFile(file);
      }
    });
  }

  function openSyncModal() {
    elements.syncModal.hidden = false;
    document.body.classList.add("modal-open");
    clearFileSelection();
    elements.syncModal.querySelector(".icon-button").focus();
  }

  function closeSyncModal() {
    elements.syncModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function setPendingFile(file) {
    state.pendingFile = file;
    elements.fileDropTitle.textContent = file.name;
    elements.fileDropDetail.textContent = `${formatFileSize(file.size)} · 已准备导入`;
    elements.importData.disabled = false;
    elements.importMessage.textContent = "";
    elements.importMessage.classList.remove("is-success");
  }

  function clearFileSelection() {
    state.pendingFile = null;
    elements.workbookFile.value = "";
    elements.fileDropTitle.textContent = "选择或拖入 Excel 文件";
    elements.fileDropDetail.textContent = "支持 .xlsx / .xls，文件仅在本机浏览器中解析";
    elements.importData.disabled = true;
    elements.importMessage.textContent = "";
    elements.importMessage.classList.remove("is-success");
  }

  function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function manualEditMatchesPeriod(record, period) {
    if (!record || typeof record === "string") {
      return false;
    }
    if (record.period) {
      return record.period === period;
    }
    if (record.updatedAt) {
      const updatedAt = new Date(record.updatedAt);
      if (!Number.isNaN(updatedAt.getTime())) {
        const week = isoWeekInfo(updatedAt);
        return `WK${String(week.week).padStart(2, "0")}` === period;
      }
    }
    return false;
  }

  function projectHasModifiedTask(project, dataset) {
    const editRecord =
      state.manualEdits?.[projectIdentity(project)] ||
      state.manualEdits?.[legacyProjectIdentity(project)];
    return manualEditMatchesPeriod(
      editRecord?.coordination,
      dataset.meta.period
    );
  }

  function modifiedTaskTextForProject(project, dataset) {
    const editRecord =
      state.manualEdits?.[projectIdentity(project)] ||
      state.manualEdits?.[legacyProjectIdentity(project)];
    const record = editRecord?.coordination;
    if (!manualEditMatchesPeriod(record, dataset.meta.period)) {
      return "";
    }
    if (!record.text) {
      return "";
    }
    const sourceLines = new Set(
      coordinationSourceText(project)
        .split(/\r?\n/)
        .map(normalizeContentLine)
        .filter(Boolean)
    );
    const changedLines = String(record.text)
      .split(/\r?\n/)
      .filter((line) => {
        const normalized = normalizeContentLine(line);
        return normalized && !sourceLines.has(normalized);
      });
    return changedLines.length
      ? changedLines.join("\n")
      : record.text;
  }

  function exportWeeklyWorkbook() {
    if (!window.XLSX) {
      showToast("Excel 导出组件未加载，无法导出。");
      return;
    }
    const headers = ["项目号", "项目名称", "修改过的任务"];
    const divisionKeys = [...MAINTAINED_DIVISION_KEYS];
    let modifiedProjectCount = 0;
    const allExportRows = [];

    try {
      const workbook = window.XLSX.utils.book_new();
      divisionKeys.forEach((divisionKey) => {
        const dataset = state.group.divisions[divisionKey];
        if (!dataset) {
          return;
        }
        const modifiedProjects = dataset.projects
          .filter((project) => valueToText(project.name).trim())
          .map((project) => ({
            project,
            modified: projectHasModifiedTask(project, dataset),
          }))
          .filter(({ modified }) => modified);
        if (!modifiedProjects.length) {
          return;
        }
        modifiedProjectCount += modifiedProjects.length;
        const rows = modifiedProjects.map(({ project }) => {
            const actualCompletion = evaluateActualCompletionDate(
              rawValue(project, FIELD_ALIASES.actualProjectDate)
            );
            return {
              "事业部": dataset.meta.divisionName,
              "NPI管理序号": displayProjectId(project),
              "飞讯号": rawValue(project, ["飞讯号"]),
              "项目名称": project.name,
              "客户代码": project.customer || "",
              "项目品类": project.category || "",
              "开发处": projectDeveloper(project),
              "项目主管": projectSupervisor(project),
              "NPI专员": rawValue(project, FIELD_ALIASES.specialist),
              "项目等级": rawValue(project, FIELD_ALIASES.level),
              "项目等级(Ⅰ-Ⅴ)": rawValue(project, FIELD_ALIASES.grade),
              "项目阶段": canonicalStage(project.stage),
              "项目状态": project.status || "",
              "立项/企划时间": rawValue(project, FIELD_ALIASES.launchDate),
              "客户要求完成时间": rawValue(project, FIELD_ALIASES.customerDue),
              "承诺完成时间": rawValue(project, FIELD_ALIASES.committedDate),
              "本周预测": rawValue(project, FIELD_ALIASES.forecastDate),
              "实际完成项目时间": actualCompletion.raw,
              "剩余管理天数": rawValue(
                project,
                FIELD_ALIASES.remainingManagementDays
              ),
              "项目风险预兆":
                riskManagementFields(project).find(
                  ([label]) => label === "项目风险预兆"
                )?.[1] || "",
              "风险影响":
                riskManagementFields(project).find(
                  ([label]) => label === "风险影响"
                )?.[1] || "",
              "风险责任部门":
                riskManagementFields(project).find(
                  ([label]) => label === "责任部门"
                )?.[1] || "",
              "延期责任部门": delayResponsibilitySourceValue(
                project,
                "责任部门"
              ),
              "延期责任人": delayResponsibilitySourceValue(project, "责任人"),
              "责任分类/现象": delayResponsibilitySourceValue(
                project,
                "责任分类/现象"
              ),
              "后延问题": rawValue(project, FIELD_ALIASES.issue),
              "任务": modifiedTaskTextForProject(project, dataset),
              "完成确认": isCompletionConfirmed(project)
                ? "已完成确认"
                : "未确认",
              "数据来源": dataset.meta.sourceName || "",
            };
          });
        const exportRows = rows.map((row) => ({
          "项目号": row["NPI管理序号"],
          "项目名称": row["项目名称"],
          "修改过的任务": row["任务"],
        }));
        allExportRows.push(...exportRows);
      });

      if (!modifiedProjectCount) {
        showToast("当前没有在平台修改过的项目，无需导出。");
        return;
      }

      const worksheet = window.XLSX.utils.json_to_sheet(allExportRows, {
          header: headers,
      });
      worksheet["!cols"] = [{ wch: 16 }, { wch: 46 }, { wch: 90 }];
      worksheet["!autofilter"] = {
        ref: `A1:${window.XLSX.utils.encode_col(headers.length - 1)}${Math.max(
          1,
          allExportRows.length + 1
        )}`,
      };
      window.XLSX.utils.book_append_sheet(workbook, worksheet, "修改任务");

      const now = new Date();
      const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
        2,
        "0"
      )}${String(now.getDate()).padStart(2, "0")}_${String(
        now.getHours()
      ).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
      window.XLSX.writeFile(workbook, `项目周报_修改项_${stamp}.xlsx`);
      showToast(
        `已导出 ${modifiedProjectCount} 个平台修改项目，请上传至 WPS 完成云端更新。`
      );
    } catch (error) {
      console.error(error);
      showToast("Excel 导出失败，请稍后重试。");
    }
  }

  async function importPendingFile() {
    if (!state.pendingFile) {
      return;
    }

    elements.importData.disabled = true;
    elements.importData.textContent = "正在解析…";
    elements.importMessage.textContent = "";
    elements.importMessage.classList.remove("is-success");

    try {
      const imported = await parseWorkbookFile(state.pendingFile);
      const previousPeriod = state.data.meta.period;
      const completionIdentities = Object.entries(
        state.completionConfirmations || {}
      )
        .filter(([, entry]) => entry?.period === previousPeriod)
        .map(([identity]) => identity);
      const completionCount = completionIdentities.length;
      const shouldResetCompletions =
        imported.meta.period !== previousPeriod && completionCount > 0;
      if (shouldResetCompletions) {
        state.completionConfirmations = {};
        window.localStorage.setItem(COMPLETION_STORAGE_KEY, "{}");
        void pushSharedCompletionResets(completionIdentities, previousPeriod);
      }
      imported.meta.groupName = state.group.meta.groupName;
      imported.meta.divisionKey = state.activeDivisionKey;
      imported.meta.divisionName = state.data.meta.divisionName;
      imported.meta.wpsUrl = state.data.meta.wpsUrl;
      imported.projects.forEach((project) => {
        project.divisionKey = state.activeDivisionKey;
      });
      const newContentDiffs = computeNewContentDiffs(state.data, imported);
      state.newContentDiffs =
        imported.meta.period !== previousPeriod
          ? newContentDiffs
          : mergeNewContentDiffs(state.newContentDiffs, newContentDiffs);
      try {
        window.localStorage.setItem(
          NEW_CONTENT_STORAGE_KEY,
          JSON.stringify(state.newContentDiffs)
        );
      } catch (error) {
        console.warn("New-content markers could not be persisted.", error);
      }
      if (imported.meta.period !== previousPeriod) {
        savePreviousGroup(state.group);
      }
      state.group.divisions[state.activeDivisionKey] = imported;
      state.data = imported;
      state.filters = { status: "", developer: "", production: "" };
      state.archiveOffice = "";
      state.archiveSupervisor = "";
      state.selectedProjectKey = "";
      state.explorerQuery = "";
      state.explorerLevel = "";
      state.explorerProjectKey = "";
      try {
        window.localStorage.setItem(
          GROUP_STORAGE_KEY,
          JSON.stringify(state.group)
        );
        window.localStorage.removeItem(LEGACY_GROUP_STORAGE_KEY);
      } catch (error) {
        console.warn("Imported data could not be persisted.", error);
      }
      updateMeta();
      renderAll();
      const invalidCompletionCount = imported.projects.filter(
        (project) =>
          evaluateActualCompletionDate(
            rawValue(project, FIELD_ALIASES.actualProjectDate)
          ).status === "invalid"
      ).length;
      const qualityMessage = invalidCompletionCount
        ? ` 检出 ${invalidCompletionCount} 个“实际完成项目时间”异常，请在项目明细中核对。`
        : "";
      const completionResetMessage = shouldResetCompletions
        ? ` 周报周期已更新，${completionCount} 个完成确认已自动撤销。`
        : "";
      elements.importMessage.textContent = `已载入 ${imported.projects.length} 个项目，看板已同步更新。${qualityMessage}`;
      elements.importMessage.classList.add("is-success");
      showToast(
        `${imported.meta.divisionName}已更新至 ${imported.meta.period}，共 ${imported.projects.length} 个项目。${qualityMessage}${completionResetMessage}`
      );
      window.setTimeout(() => {
        closeSyncModal();
        switchPage("overview");
      }, 650);
    } catch (error) {
      console.error(error);
      elements.importMessage.textContent =
        error instanceof Error ? error.message : "表格解析失败，请确认文件格式与工作表结构。";
      elements.importData.disabled = false;
    } finally {
      elements.importData.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#icon-download"></use></svg>导入并更新看板';
    }
  }

  function resetToEmbeddedData() {
    const activeDivisionKey = state.activeDivisionKey;
    state.group = cloneData(EMBEDDED_GROUP);
    state.activeDivisionKey = state.group.divisions[activeDivisionKey]
      ? activeDivisionKey
      : state.group.meta.defaultDivision;
    state.data = state.group.divisions[state.activeDivisionKey];
    state.filters = { status: "", developer: "", production: "" };
    state.archiveOffice = "";
    state.archiveSupervisor = "";
    state.selectedProjectKey = "";
    state.explorerQuery = "";
    state.explorerLevel = "";
    state.explorerProjectKey = "";
    state.newContentDiffs = {};
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(GROUP_STORAGE_KEY);
    window.localStorage.removeItem(NEW_CONTENT_STORAGE_KEY);
    window.localStorage.removeItem(PREVIOUS_GROUP_STORAGE_KEY);
    state.previousGroup = null;
    updateMeta();
    renderAll();
    clearFileSelection();
    showToast(`已恢复内置 ${state.data.meta.divisionName} ${state.data.meta.period} 数据。`);
  }

  async function parseWorkbookFile(file) {
    if (!window.XLSX) {
      throw new Error("Excel 解析组件未加载，请确认 vendor/xlsx.full.min.js 文件存在。");
    }

    const buffer = await file.arrayBuffer();
    const workbook = window.XLSX.read(buffer, {
      type: "array",
      cellDates: true,
      dense: false,
    });

    const mainSheetName = chooseSheetName(workbook, ["在研项目清单", "项目清单"]);
    const mainRows = workbook.Sheets[mainSheetName]
      ? window.XLSX.utils.sheet_to_json(workbook.Sheets[mainSheetName], {
          header: 1,
          defval: "",
          raw: false,
          blankrows: false,
        })
      : [];
    const mainHeaderIndex = findHeaderRow(mainRows, ["项目名称", "NPI管理序号"]);
    if (mainHeaderIndex < 0) {
      throw new Error("未找到“在研项目清单”，或表头中缺少“项目名称”。");
    }

    const mainHeader = mainRows[mainHeaderIndex];
    const topRow = mainRows[0] || [];
    const headers = mainHeader.map((value) => valueToText(value));
    const fieldSections = {};
    const columnSections = {};
    let currentSection = "项目基本信息";
    headers.forEach((header, column) => {
      const sectionHeading = valueToText(topRow[column]);
      if (sectionHeading) {
        currentSection = sectionHeading;
      }
      if (header) {
        fieldSections[header] = currentSection;
        columnSections[column] = currentSection;
      }
    });

    const projects = [];
    for (let rowIndex = mainHeaderIndex + 1; rowIndex < mainRows.length; rowIndex += 1) {
      const row = mainRows[rowIndex];
      const record = {};
      const sourceFields = {};
      const redText = {};
      headers.forEach((header, column) => {
        const value = valueToText(row?.[column]);
        if (header && value) {
          record[header] = value;
          sourceFields[window.XLSX.utils.encode_col(column)] = {
            label: header,
            section: columnSections[column] || "项目基本信息",
            value,
          };
          const cell =
            workbook.Sheets[mainSheetName][
              window.XLSX.utils.encode_cell({ r: rowIndex, c: column })
            ];
          const redSegments = redTextSegmentsFromSheetCell(cell);
          if (redSegments) {
            redText[header] = redSegments;
          }
        }
      });
      const name = valueToText(record["项目名称"]);
      if (name === "合计" || name === "小计") {
        continue;
      }
      const displayName =
        name ||
        (/^(SY|MY)$/i.test(valueToText(record["NPI管理序号"]))
          ? "项目计划待更新"
          : "未填写项目名称");

      const merged = { ...record };
      const production = normalizeProduction(merged["生产处"]);
      const developer = normalizeDeveloperName(
        merged["开发处"],
        state.activeDivisionKey
      );
      merged["开发处"] = developer;
      const stage = canonicalStage(merged["项目阶段"]);
      const projectId = valueToText(merged["NPI管理序号"]);
      const status =
        valueToText(merged["项目状态"]) ||
        (/^(SY|MY)/i.test(projectId) ? "项目计划中" : "状态未标注");
      const commitmentDate = firstDate(merged["承诺完成时间"]);
      const forecastDate = firstDate(
        merged["预测计划\n本周"] || merged["预测计划本周"] || findRawByNormalized(merged, "预测计划本周")
      );
      const delayDays =
        commitmentDate && forecastDate
          ? Math.round((forecastDate.getTime() - commitmentDate.getTime()) / 86400000)
          : null;

      projects.push({
        key: `imported-project-${projects.length + 1}`,
        divisionKey: state.activeDivisionKey,
        sourceRow: rowIndex + 1,
        id: projectId,
        name: displayName,
        status,
        stage,
        developer,
        production,
        category: valueToText(merged["项目品类"]) || "未标注",
        customer: valueToText(merged["客户代码"]),
        delayDays,
        raw: merged,
        sourceFields,
        redText,
      });
    }

    if (!projects.length) {
      throw new Error("表格中未识别到有效项目记录。");
    }

    const periodMatch = file.name.match(/WK\s*0?(\d{1,2})/i);
    const period = periodMatch
      ? `WK${periodMatch[1].padStart(2, "0")}`
      : `WK${getIsoWeek(new Date())}`;
    const now = new Date();
    const periodWeekNumber = Number(period.replace(/\D/g, ""));
    const asOfDate =
      periodMatch && Number.isFinite(periodWeekNumber)
        ? isoWeekEndDate(now.getFullYear(), periodWeekNumber)
        : now;

    return {
      meta: {
        title: "商用正在运行",
        period,
        asOf: localDateString(asOfDate),
        sourceName: file.name,
        sourceUpdatedAt: now.toISOString(),
        wpsUrl:
          state.data?.meta?.wpsUrl || "https://www.kdocs.cn/l/cgLUXCKOLbMM",
        sheetName: mainSheetName,
        importParserVersion: IMPORT_PARSER_VERSION,
        generatedAt: now.toISOString(),
      },
      fieldSections,
      projects,
    };
  }

  function isRedColor(color) {
    const match = String(color || "").match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
    if (!match) {
      return false;
    }
    const red = parseInt(match[1], 16);
    const green = parseInt(match[2], 16);
    const blue = parseInt(match[3], 16);
    return red >= 140 && red >= green * 1.5 && red >= blue * 1.5;
  }

  function redTextSegmentsFromSheetCell(cell) {
    if (!cell?.r || typeof DOMParser === "undefined") {
      return null;
    }
    try {
      const documentNode = new DOMParser().parseFromString(
        `<root>${cell.r}</root>`,
        "application/xml"
      );
      const runs = [...documentNode.getElementsByTagName("r")];
      const segments = [];
      let hasStyle = false;
      runs.forEach((run) => {
        const text = [...run.getElementsByTagName("t")]
          .map((node) => node.textContent || "")
          .join("");
        if (!text) {
          return;
        }
        const rgb = run.getElementsByTagName("color")[0]?.getAttribute("rgb") || "";
        const color = /^[0-9a-f]{8}$/i.test(rgb) ? `#${rgb.slice(-6).toLowerCase()}` : "";
        const segmentIsRed = isRedColor(color);
        const strikeElement = run.getElementsByTagName("strike")[0];
        const strikeValue = strikeElement?.getAttribute("val");
        const strike = Boolean(
          strikeElement &&
            !["0", "false"].includes(String(strikeValue || "").toLowerCase())
        );
        hasStyle = hasStyle || segmentIsRed || strike;
        segments.push({
          text,
          color: segmentIsRed ? color : null,
          strike,
        });
      });
      return hasStyle ? segments : null;
    } catch (error) {
      console.warn("Rich text formatting could not be parsed.", error);
      return null;
    }
  }

  function chooseSheetName(workbook, candidates) {
    const exact = candidates.find((name) => workbook.SheetNames.includes(name));
    if (exact) {
      return exact;
    }
    return workbook.SheetNames.find((name) =>
      candidates.some((candidate) => name.includes(candidate))
    );
  }

  function findHeaderRow(rows, requiredHeaders) {
    const normalizedRequired = requiredHeaders.map(normalizeLabel);
    return rows.findIndex((row) => {
      const normalized = (row || []).map(normalizeLabel);
      return normalizedRequired.every((header) => normalized.includes(header));
    });
  }

  function findRawByNormalized(record, normalizedKey) {
    const wanted = normalizeLabel(normalizedKey);
    for (const [key, value] of Object.entries(record)) {
      if (normalizeLabel(key) === wanted) {
        return value;
      }
    }
    return "";
  }

  function firstDate(value) {
    const text = valueToText(value);
    const match = text.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (!match) {
      return null;
    }
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getIsoWeek(date) {
    const target = new Date(date.valueOf());
    const dayNumber = (date.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNumber + 3);
    const firstThursday = new Date(target.getFullYear(), 0, 4);
    const firstDayNumber = (firstThursday.getDay() + 6) % 7;
    firstThursday.setDate(firstThursday.getDate() - firstDayNumber + 3);
    return 1 + Math.round((target - firstThursday) / 604800000);
  }

  function isoWeekInfo(input) {
    const date = new Date(input);
    date.setHours(12, 0, 0, 0);
    const mondayOffset = (date.getDay() + 6) % 7;
    const monday = new Date(date);
    monday.setDate(date.getDate() - mondayOffset);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const thursday = new Date(monday);
    thursday.setDate(monday.getDate() + 3);
    return {
      week: getIsoWeek(date),
      year: thursday.getFullYear(),
      monday,
      sunday,
    };
  }

  function isoWeekEndDate(year, week) {
    const januaryFourth = new Date(year, 0, 4, 12);
    const mondayOffset = (januaryFourth.getDay() + 6) % 7;
    const firstMonday = new Date(januaryFourth);
    firstMonday.setDate(januaryFourth.getDate() - mondayOffset);
    const weekEnd = new Date(firstMonday);
    weekEnd.setDate(firstMonday.getDate() + (week - 1) * 7 + 6);
    return weekEnd;
  }

  function formatWeekRange(weekInfo) {
    const shortDate = (date) =>
      `${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(
        2,
        "0"
      )}`;
    return `${shortDate(weekInfo.monday)}–${shortDate(weekInfo.sunday)}`;
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    toastTimer = window.setTimeout(() => {
      elements.toast.hidden = true;
    }, 3200);
  }
})();
