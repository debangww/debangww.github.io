(() => {
  "use strict";

  const DATA = window.CORE_PROJECT_DATA;
  const app = document.querySelector("#app");
  const drawerRoot = document.querySelector("#drawer-root");
  const toastElement = document.querySelector("#toast");
  const STORAGE_KEY = "illumination-core-project-timeline-v11";
  const PENDING_STORAGE_KEY =
    "illumination-core-project-timeline-pending-v1";
  const RED_TRACKED_FIELDS = [
    "sequence",
    "proposedDate",
    "name",
    "department",
    "owner",
    "requiredDate",
    "status",
    "improvement",
    "remark",
  ];
  const DAY_MS = 24 * 60 * 60 * 1000;
  const normalizedProjects = DATA.projects.map((project) => ({
      ...project,
      name: String(project.name || "").trim(),
      group: String(project.group || "").trim(),
      manager: String(project.manager || "").trim(),
      npi: String(project.npi || "").trim(),
      dq: String(project.dq || "").trim(),
      category: String(project.category || "").trim(),
      nudd: String(project.nudd || "").trim(),
      tasks: Array.isArray(project.tasks) ? project.tasks : [],
    }));
  let projects = normalizedProjects.filter(
    (project) => !isCompletedProjectStatus(project.status),
  );
  let weeklyCompletionFingerprint = "";

  const state = {
    department: "all",
    search: "",
    editingTaskId: null,
    hideCompleted: false,
  };

  let memoryTaskStore = {};
  let toastTimer = null;
  let drawerCloseTimer = null;
  const SHARED_API = "./api/state";
  let sharedTaskStore = null;
  let sharedVersion = 0;
  let sharedSaveTimer = null;
  let sharedQueuedChanges = {};
  let pendingTaskStore = loadPendingTaskStore();
  let sharedSaveInFlight = false;
  let sharedMode = "offline";
  let githubSha = "";
  const scriptLoads = new Map();
  const SHARED_GITHUB_REPO = "debangww/debangww.github.io";
  const SHARED_GITHUB_BRANCH = "main";
  const SHARED_GITHUB_PATH = "core-meeting/shared-state.json";
  const SHARED_TOKEN_SESSION_KEY = "commercial-weekly-dashboard-shared-token";

  function isCompletedProjectStatus(status) {
    return ["完成", "正常完成", "已完成"].includes(
      String(status || "").trim(),
    );
  }

  function projectNumberKeys(value) {
    const raw = String(value || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
    const keys = new Set();
    if (!raw || raw === "待编号") return keys;
    keys.add(raw);
    keys.add(raw.replace(/_\d+$/, ""));
    raw.split("/").forEach((part) => {
      if (!part) return;
      keys.add(part);
      keys.add(part.replace(/_\d+$/, ""));
    });
    return keys;
  }

  function projectNameKey(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[\s_\-—·,，。()（）]+/g, "");
  }

  function projectCompletionKeys(project) {
    return {
      numbers: new Set([
        ...projectNumberKeys(project.projectNo),
        ...projectNumberKeys(project.id),
      ]),
      name: projectNameKey(project.name),
    };
  }

  function updateProjectCount() {
    const count = document.querySelector("#project-count");
    if (count) count.textContent = `${projects.length} 个核心项目`;
  }

  function parseWeeklyGroupData(source) {
    const marker = "window.WEEKLY_GROUP_DATA = ";
    const start = source.indexOf(marker);
    const end = source.lastIndexOf(";");
    if (start < 0 || end <= start) {
      throw new Error("周报数据格式无法识别");
    }
    return JSON.parse(source.slice(start + marker.length, end));
  }

  async function refreshWeeklyProjectStatuses() {
    if (!/^https?:$/.test(window.location.protocol)) return;
    try {
      const response = await fetch(`../data.js?refresh=${Date.now()}`, {
        cache: "no-store",
      });
      if (!response.ok) return;
      const group = parseWeeklyGroupData(await response.text());
      const completedNumbers = new Set();
      const completedNames = new Set();
      Object.values(group?.divisions || {}).forEach((division) => {
        (division?.projects || []).forEach((project) => {
          if (!isCompletedProjectStatus(project.status)) return;
          projectNumberKeys(project.id).forEach((key) =>
            completedNumbers.add(key),
          );
          projectNumberKeys(project.projectNo).forEach((key) =>
            completedNumbers.add(key),
          );
          const nameKey = projectNameKey(project.name);
          if (nameKey) completedNames.add(nameKey);
        });
      });
      const fingerprint = JSON.stringify([
        ...[...completedNumbers].sort(),
        ...[...completedNames].sort(),
      ]);
      if (fingerprint === weeklyCompletionFingerprint) return;
      weeklyCompletionFingerprint = fingerprint;
      projects = normalizedProjects.filter((project) => {
        if (isCompletedProjectStatus(project.status)) return false;
        const keys = projectCompletionKeys(project);
        if ([...keys.numbers].some((key) => completedNumbers.has(key))) {
          return false;
        }
        return !keys.name || !completedNames.has(keys.name);
      });
      updateProjectCount();
      const project = currentProject();
      if (project) {
        renderProjectPage(project, true);
      } else if (/^#\/project\//.test(window.location.hash)) {
        window.history.replaceState(null, "", "#/");
        renderProjectsPage();
      } else {
        renderProjectsPage();
      }
    } catch {
      // Keep the embedded project statuses when the weekly data is unavailable.
    }
  }

  function loadExternalScript(source) {
    if (!scriptLoads.has(source)) {
      scriptLoads.set(
        source,
        new Promise((resolveScript, rejectScript) => {
          const script = document.createElement("script");
          script.src = source;
          script.async = true;
          script.onload = resolveScript;
          script.onerror = () => rejectScript(new Error(`无法加载 ${source}`));
          document.head.append(script);
        }),
      );
    }
    return scriptLoads.get(source);
  }

  async function ensureExcelJs() {
    if (!window.ExcelJS) {
      await loadExternalScript("./vendor/exceljs.min.js?v=4.4.0");
    }
    if (!window.ExcelJS) throw new Error("ExcelJS 加载失败");
  }

  async function ensureXlsx() {
    if (!window.XLSX) {
      await loadExternalScript("./vendor/xlsx.full.min.js?v=0.20.3");
    }
    if (!window.XLSX) throw new Error("Excel 解析组件加载失败");
  }

  function setPersistenceStatus(message, mode = "online") {
    const element = document.querySelector(".local-status-text");
    const status = document.querySelector(".local-status");
    if (element) element.textContent = message;
    if (status) {
      status.dataset.mode = mode;
    }
  }

  function sharedToken() {
    try {
      return window.sessionStorage.getItem(SHARED_TOKEN_SESSION_KEY) || "";
    } catch {
      return "";
    }
  }

  function loadPendingTaskStore() {
    try {
      const raw = localStorage.getItem(PENDING_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function persistPendingTaskStore() {
    try {
      if (Object.keys(pendingTaskStore).length) {
        localStorage.setItem(
          PENDING_STORAGE_KEY,
          JSON.stringify(pendingTaskStore),
        );
      } else {
        localStorage.removeItem(PENDING_STORAGE_KEY);
      }
    } catch {
      // Keep the in-memory copy when browser storage is unavailable.
    }
  }

  function recordPendingProject(projectId, tasks) {
    if (!projectId || !Array.isArray(tasks)) return;
    pendingTaskStore[projectId] = JSON.parse(JSON.stringify(tasks));
    persistPendingTaskStore();
  }

  function clearUploadedPendingProjects(uploadedChanges) {
    let changed = false;
    Object.entries(uploadedChanges || {}).forEach(([projectId, uploadedTasks]) => {
      const pendingTasks = pendingTaskStore[projectId];
      if (
        pendingTasks &&
        JSON.stringify(pendingTasks) === JSON.stringify(uploadedTasks)
      ) {
        delete pendingTaskStore[projectId];
        changed = true;
      }
    });
    if (changed) persistPendingTaskStore();
  }

  function mergePendingProjectsIntoStore(store) {
    const merged = { ...(store || {}) };
    Object.entries(loadPendingTaskStore()).forEach(([projectId, tasks]) => {
      if (Array.isArray(tasks)) merged[projectId] = tasks;
    });
    return merged;
  }

  function encodeBase64Utf8(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  function decodeBase64Utf8(value) {
    const binary = atob(String(value || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function githubHeaders(token = "", json = false) {
    const headers = { Accept: "application/vnd.github+json" };
    if (json) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  async function readGithubSharedState() {
    const token = sharedToken();
    if (token) {
      const response = await fetch(
        `https://api.github.com/repos/${SHARED_GITHUB_REPO}/contents/${SHARED_GITHUB_PATH}?ref=${SHARED_GITHUB_BRANCH}&t=${Date.now()}`,
        { headers: githubHeaders(token), cache: "no-store" },
      );
      if (!response.ok) throw new Error(`GitHub ${response.status}`);
      const payload = await response.json();
      githubSha = payload.sha || "";
      return JSON.parse(decodeBase64Utf8(payload.content));
    }
    const response = await fetch(
      `https://raw.githubusercontent.com/${SHARED_GITHUB_REPO}/${SHARED_GITHUB_BRANCH}/${SHARED_GITHUB_PATH}?t=${Date.now()}`,
      { cache: "no-store" },
    );
    if (!response.ok) throw new Error(`GitHub ${response.status}`);
    return response.json();
  }

  function updateShareButton() {
    const button = document.querySelector("#connect-shared");
    if (!button) return;
    const githubMode = window.location.hostname.endsWith("github.io");
    button.hidden = !githubMode;
    button.textContent = sharedToken() ? "共享已连接" : "共享编辑";
  }

  async function initializeSharedStore() {
    updateShareButton();
    if (!/^https?:$/.test(window.location.protocol)) {
      setPersistenceStatus("自动保存在本机", "local");
      return;
    }
    if (window.location.hostname.endsWith("github.io")) {
      try {
        const payload = await readGithubSharedState();
        const remoteStore = payload.store || {};
        pendingTaskStore = loadPendingTaskStore();
        sharedTaskStore = mergePendingProjectsIntoStore(remoteStore);
        sharedVersion = Number(payload.version || 0);
        sharedMode = sharedToken() ? "github" : "github-read";
        updateShareButton();
        if (sharedMode === "github" && Object.keys(pendingTaskStore).length) {
          queuePendingSharedChanges();
          await flushSharedSave();
        } else if (Object.keys(pendingTaskStore).length) {
          setPersistenceStatus("本机修改待连接同步", "local");
        } else {
          setPersistenceStatus(
            sharedMode === "github" ? "在线协同保存" : "公开浏览",
            sharedMode === "github" ? "online" : "local",
          );
        }
        return;
      } catch {
        sharedTaskStore = mergePendingProjectsIntoStore({});
        sharedMode = "offline";
        setPersistenceStatus("离线模式", "offline");
        return;
      }
    }
    try {
      const response = await fetch(SHARED_API, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      sharedTaskStore = payload.store || {};
      sharedVersion = Number(payload.version || 0);
      sharedMode = "local";
      setPersistenceStatus("在线协同保存", "online");
    } catch {
      sharedTaskStore = null;
      setPersistenceStatus("离线模式", "offline");
    }
  }

  async function saveGithubSharedStore(changes) {
    const token = sharedToken();
    if (!token) throw new Error("需要共享编辑权限");
    const changedProjects = { ...(changes || {}) };
    if (!Object.keys(changedProjects).length) return;
    const contentsUrl = `https://api.github.com/repos/${SHARED_GITHUB_REPO}/contents/${SHARED_GITHUB_PATH}?ref=${SHARED_GITHUB_BRANCH}&t=${Date.now()}`;
    const currentResponse = await fetch(contentsUrl, {
      headers: githubHeaders(token),
      cache: "no-store",
    });
    if (!currentResponse.ok) throw new Error(`GitHub ${currentResponse.status}`);
    const currentPayload = await currentResponse.json();
    const current = JSON.parse(decodeBase64Utf8(currentPayload.content));
    const next = {
      ...current,
      version: Number(current.version || 0) + 1,
      updatedAt: new Date().toISOString(),
      store: { ...(current.store || {}), ...changedProjects },
    };
    const updateResponse = await fetch(
      `https://api.github.com/repos/${SHARED_GITHUB_REPO}/contents/${SHARED_GITHUB_PATH}`,
      {
        method: "PUT",
        headers: githubHeaders(token, true),
        body: JSON.stringify({
          message: "Update core meeting shared task data",
          content: encodeBase64Utf8(JSON.stringify(next, null, 2)),
          sha: currentPayload.sha,
          branch: SHARED_GITHUB_BRANCH,
        }),
      },
    );
    if (!updateResponse.ok) throw new Error(`GitHub ${updateResponse.status}`);
    const updated = await updateResponse.json();
    githubSha = updated.content?.sha || currentPayload.sha;
    sharedVersion = next.version;
    clearUploadedPendingProjects(changedProjects);
    pendingTaskStore = loadPendingTaskStore();
    sharedTaskStore = {
      ...(next.store || {}),
      ...pendingTaskStore,
    };
  }

  function scheduleSharedSave(store, projectId = "") {
    if (!sharedTaskStore) return;
    const changes =
      projectId && Array.isArray(store[projectId])
        ? { [projectId]: store[projectId] }
        : { ...store };
    sharedQueuedChanges = { ...sharedQueuedChanges, ...changes };
    clearTimeout(sharedSaveTimer);
    setPersistenceStatus("正在保存…", "saving");
    sharedSaveTimer = setTimeout(flushSharedSave, 160);
  }

  function queuePendingSharedChanges() {
    pendingTaskStore = loadPendingTaskStore();
    if (!Object.keys(pendingTaskStore).length) return;
    sharedQueuedChanges = {
      ...sharedQueuedChanges,
      ...pendingTaskStore,
    };
    clearTimeout(sharedSaveTimer);
    setPersistenceStatus("正在同步本机修改…", "saving");
    sharedSaveTimer = setTimeout(flushSharedSave, 0);
  }

  async function flushSharedSave() {
    if (sharedSaveInFlight) return;
    const changes = { ...sharedQueuedChanges };
    if (!Object.keys(changes).length) return;
    sharedQueuedChanges = {};
    sharedSaveInFlight = true;
    try {
      if (sharedMode === "github") {
        await saveGithubSharedStore(changes);
      } else {
        const response = await fetch(SHARED_API, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ store: sharedTaskStore }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = await response.json();
        sharedVersion = Number(payload.version || sharedVersion);
      }
      setPersistenceStatus("已同步", "online");
    } catch {
      Object.entries(changes).forEach(([projectId, tasks]) => {
        if (!sharedQueuedChanges[projectId]) {
          sharedQueuedChanges[projectId] = tasks;
        }
      });
      setPersistenceStatus("保存失败 · 等待自动重试", "offline");
    } finally {
      sharedSaveInFlight = false;
      if (Object.keys(sharedQueuedChanges).length) {
        clearTimeout(sharedSaveTimer);
        sharedSaveTimer = setTimeout(flushSharedSave, 4000);
      }
    }
  }

  const icons = {
    arrow: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    back: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    search: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/>
        <path d="m16 16 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
    plus: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
    calendar: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5.5" width="16" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M8 3.5v4M16 3.5v4M4 10h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`,
    user: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M5.5 20c.5-4 2.7-6 6.5-6s6 2 6.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`,
    folder: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3.5 7.5h6l2-2h9v13h-17z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>`,
    target: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/>
      </svg>`,
    locate: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <circle cx="12" cy="12" r="2.2" fill="currentColor"/>
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`,
    close: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
      </svg>`,
    trash: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 7h14M9 7V4.5h6V7M7 7l1 13h8l1-13M10 10.5v6M14 10.5v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    warning: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3.5 21 20H3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M12 9v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <circle cx="12" cy="17" r="1" fill="currentColor"/>
      </svg>`,
    upload: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    download: `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4v12M7.5 11.5 12 16l4.5-4.5M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
  };

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };
      return entities[character];
    });
  }

  function pad(value, length = 2) {
    return String(value).padStart(length, "0");
  }

  function parseISODate(value) {
    const [year, month, day] = String(value).split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  }

  function dateOnly(value) {
    const date = new Date(value);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  }

  function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  function dateToWeek(dateValue) {
    const date = dateOnly(dateValue);
    const thursday = addDays(date, 4 - (date.getDay() || 7));
    const isoYear = thursday.getFullYear();
    const yearStart = new Date(isoYear, 0, 1, 12);
    const week = Math.ceil(((thursday - yearStart) / DAY_MS + 1) / 7);
    return `${isoYear}-W${pad(week)}`;
  }

  function weekKeyToParts(weekKey) {
    const match = /^(\d{4})-W(\d{1,2})$/.exec(String(weekKey));
    if (!match) return null;
    return { year: Number(match[1]), week: Number(match[2]) };
  }

  function weekStartFromKey(weekKey) {
    const parts = weekKeyToParts(weekKey);
    if (!parts) return null;
    const januaryFourth = new Date(parts.year, 0, 4, 12);
    const monday = addDays(
      januaryFourth,
      -(januaryFourth.getDay() || 7) + 1,
    );
    return addDays(monday, (parts.week - 1) * 7);
  }

  function addWeeks(weekKey, amount) {
    return dateToWeek(addDays(weekStartFromKey(weekKey), amount * 7));
  }

  function compareWeeks(left, right) {
    const leftParts = weekKeyToParts(left);
    const rightParts = weekKeyToParts(right);
    if (!leftParts || !rightParts) return 0;
    return leftParts.year * 100 + leftParts.week - (
      rightParts.year * 100 + rightParts.week
    );
  }

  function weeksInclusive(startWeek, endWeek) {
    const start = weekStartFromKey(startWeek);
    const end = weekStartFromKey(endWeek);
    if (!start || !end) return 1;
    return Math.max(1, Math.round((end - start) / (DAY_MS * 7)) + 1);
  }

  function weeksBetween(startWeek, endWeek) {
    const weeks = [];
    const endDate = weekStartFromKey(endWeek);
    let cursor = weekStartFromKey(startWeek);
    if (!cursor || !endDate) return weeks;
    while (cursor <= endDate && weeks.length < 260) {
      weeks.push(dateToWeek(cursor));
      cursor = addDays(cursor, 7);
    }
    return weeks;
  }

  function formatDate(value) {
    const date = typeof value === "string" ? parseISODate(value) : dateOnly(value);
    return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}`;
  }

  function formatWeek(weekKey, includeYear = true) {
    const parts = weekKeyToParts(weekKey);
    if (!parts) return "日期待定";
    return includeYear
      ? `${parts.year} WK ${pad(parts.week)}`
      : `WK ${pad(parts.week)}`;
  }

  function projectDueDays(project) {
    const dueDate = parseISODate(project.dueDate);
    const today = dateOnly(new Date());
    return Math.round((dueDate - today) / DAY_MS);
  }

  function formatRemainingControlTime(project) {
    const days = projectDueDays(project);
    if (days > 0) return `${days} 天`;
    if (days === 0) return "今天到期";
    return `已超期 ${Math.abs(days)} 天`;
  }

  function formatWeekRange(weekKey) {
    const start = weekStartFromKey(weekKey);
    const end = addDays(start, 6);
    return `${start.getMonth() + 1}/${start.getDate()}–${end.getMonth() + 1}/${end.getDate()}`;
  }

  function formatTaskWeekRange(startWeek, endWeek) {
    const start = weekKeyToParts(startWeek);
    const end = weekKeyToParts(endWeek);
    if (!start || !end) return `${formatWeek(startWeek, false)}–${formatWeek(endWeek, false)}`;
    if (start.year === end.year) {
      return `${start.year} WK ${pad(start.week)}–WK ${pad(end.week)}`;
    }
    return `${start.year} WK ${pad(start.week)}–${end.year} WK ${pad(end.week)}`;
  }

  function projectStartWeek(project) {
    return dateToWeek(parseISODate(project.startDate));
  }

  function projectDueWeek(project) {
    return dateToWeek(parseISODate(project.dueDate));
  }

  function initials(name) {
    const text = String(name || "待").trim();
    if (!text) return "待";
    if (/[\u3400-\u9fff]/.test(text)) return text.slice(-2);
    return text
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  function readTaskStore() {
    if (sharedTaskStore) return sharedTaskStore;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return memoryTaskStore;
    }
  }

  function writeTaskStore(store, options = {}) {
    memoryTaskStore = store;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Local storage is only a fallback when shared storage is unavailable.
    }
    if (sharedTaskStore) {
      sharedTaskStore = store;
      if (sharedMode === "github-read") {
        if (options.persistShared) {
          setPersistenceStatus("本机已保存 · 等待连接同步", "local");
        }
      } else if (options.persistShared !== false) {
        scheduleSharedSave(store, options.projectId || "");
      }
    } else if (
      options.persistShared &&
      ["offline", "github-read"].includes(sharedMode)
    ) {
      setPersistenceStatus("本机已保存 · 等待云端同步", "local");
    }
    return true;
  }

  function normalizeTaskStatus(value) {
    const text = String(value || "").trim().toLowerCase();
    if (["close", "closed", "完成", "已关闭"].includes(text)) return "Closed";
    if (["open", "进行中", "未完成"].includes(text)) return "Open";
    return text ? "Custom" : "Custom";
  }

  function statusLabel(value) {
    if (value === "Closed") return "已完成";
    if (value === "Open") return "进行中";
    return "自定义";
  }

  function statusColor(value) {
    if (value === "Closed") return "#39b994";
    if (value === "Open") return "#e8a23b";
    return "#5b8dee";
  }

  function normalizeTask(task, index, project) {
    const start = weekKeyToParts(task.startWeek)
      ? task.startWeek
      : projectStartWeek(project);
    const end = weekKeyToParts(task.endWeek) && compareWeeks(task.endWeek, start) >= 0
      ? task.endWeek
      : start;
    const status = normalizeTaskStatus(task.status);
    return {
      ...task,
      id: task.id || `task-${Date.now()}-${index}`,
      name: String(task.name || "未命名任务").trim() || "未命名任务",
      owner: String(task.owner || "待指定").trim() || "待指定",
      startWeek: start,
      endWeek: end,
      status,
      color: statusColor(status),
      detail: String(task.detail || "").trim(),
      nudd: String(task.nudd || project.nudd || "").trim(),
      sourceSheet: String(task.sourceSheet || "").trim(),
      sourceRow: task.sourceRow || "",
      sourceProject: String(task.sourceProject || "").trim(),
      endBasis: String(task.endBasis || "").trim(),
      redFields: Array.isArray(task.redFields) ? task.redFields : [],
      richText:
        task.richText && typeof task.richText === "object"
          ? task.richText
          : {},
      requiredDate: String(
        task.requiredDate ||
          (task.endBasis === "要求完成时间" ? task.endDate : "") ||
          "",
      ),
    };
  }

  function getTasks(project) {
    const store = readTaskStore();
    if (!Array.isArray(store[project.id])) {
      store[project.id] = project.tasks.map((task, index) =>
        normalizeTask(task, index, project),
      );
      writeTaskStore(store, { persistShared: false });
    }
    return store[project.id].map((task, index) =>
      normalizeTask(task, index, project)
    );
  }

  function saveTasks(project, tasks) {
    const store = readTaskStore();
    store[project.id] = tasks;
    if (["github", "github-read", "offline"].includes(sharedMode)) {
      recordPendingProject(project.id, tasks);
    }
    return writeTaskStore(store, {
      projectId: project.id,
      persistShared: true,
    });
  }

  function departmentLabel(department) {
    return department === "outdoor" ? "户外" : "室内";
  }

  function summarizeText(value, limit = 72) {
    const text = String(value || "").replace(/\s+/g, " ").trim();
    if (!text) return "";
    return text.length > limit ? `${text.slice(0, limit)}…` : text;
  }

  function taskStatusCounts(tasks) {
    return {
      open: tasks.filter((task) => task.status === "Open").length,
      closed: tasks.filter((task) => task.status === "Closed").length,
      custom: tasks.filter((task) => task.status === "Custom").length,
    };
  }

  function statusLegendMarkup(tasks) {
    const counts = taskStatusCounts(tasks);
    return `
      <span class="status-legend-item open"><i></i>进行中 ${counts.open}</span>
      <span class="status-legend-item closed"><i></i>已完成 ${counts.closed}</span>
      ${counts.custom ? `<span class="status-legend-item custom"><i></i>自定义 ${counts.custom}</span>` : ""}`;
  }

  function sourceFieldMarkup(label, value) {
    return `
      <div class="source-field">
        <dt>${escapeHTML(label)}</dt>
        <dd>${escapeHTML(value || "—")}</dd>
      </div>`;
  }

  function redTextClass(task, field) {
    if (Array.isArray(task.richText?.[field]) && task.richText[field].length) {
      return "";
    }
    return task.redFields?.includes(field) ? " is-red" : "";
  }

  function richTextMarkup(task, field, fallback) {
    const parts = task.richText?.[field];
    if (!Array.isArray(parts) || !parts.length) return escapeHTML(fallback);
    return parts
      .map(
        (part) =>
          `<span class="${part.red ? "is-red" : ""}">${escapeHTML(part.text)}</span>`,
      )
      .join("");
  }

  function markChangedTaskFields(
    updatedTask,
    previousTask,
    fields = RED_TRACKED_FIELDS,
  ) {
    const redFields = new Set(previousTask?.redFields || []);
    const richText = { ...(updatedTask.richText || {}) };
    fields.forEach((field) => {
      const previousValue = String(previousTask?.[field] ?? "").trim();
      const updatedValue = String(updatedTask?.[field] ?? "").trim();
      if (!previousTask || previousValue !== updatedValue) {
        redFields.add(field);
        delete richText[field];
      }
    });
    return {
      ...updatedTask,
      redFields: [...redFields],
      richText,
    };
  }

  function filteredProjects() {
    const search = state.search.trim().toLocaleLowerCase("zh-CN");
    return projects.filter((project) => {
      if (state.department !== "all" && project.department !== state.department) {
        return false;
      }
      if (!search) return true;
      const haystack = [
        project.name,
        project.projectNo,
        project.code,
        project.group,
        project.customer,
        project.manager,
        project.npi,
        project.sales,
        project.status,
        project.category,
      ]
        .join(" ")
        .toLocaleLowerCase("zh-CN");
      return haystack.includes(search);
    });
  }

  function projectStatusMarkup(status) {
    const label = String(status || "").trim() || "状态未标注";
    return `<span class="project-status-tag" data-status="${escapeHTML(
      label,
    )}">${escapeHTML(label)}</span>`;
  }

  function projectRow(project) {
    return `
      <a class="project-row" href="#/project/${escapeHTML(project.id)}" aria-label="打开项目 ${escapeHTML(project.name)}">
        <div class="project-key">
          <span class="project-labels">
            <span class="dept-label ${escapeHTML(project.department)}">${departmentLabel(project.department)}</span>
            ${
              project.department === "indoor" && project.category
                ? `<span class="category-tag ${project.category === "智能" ? "smart" : "regular"}">${escapeHTML(project.category)}</span>`
                : ""
            }
          </span>
          <strong>${escapeHTML(project.projectNo)}</strong>
        </div>
        <div class="project-main">
          <div class="project-title-line">
            <h2 class="project-title">${escapeHTML(project.name)}</h2>
            <span class="level-tag">${escapeHTML(project.level || "未分级")}</span>
            ${projectStatusMarkup(project.status)}
            ${project.dueEstimated ? '<span class="estimated-tag">日期预估</span>' : ""}
          </div>
          <div class="project-meta">
            <span>${escapeHTML(project.group || "开发处待定")}</span>
            <span>客户 ${escapeHTML(project.customer || "待定")}</span>
            <span>${escapeHTML(project.stage || "阶段待定")}</span>
            <span>${project.tasks.length} 项会议任务</span>
            ${project.nudd ? "<span>NUDD 已记录</span>" : ""}
          </div>
        </div>
        <div class="project-person project-person-column">
          <span class="person-name">
            <span class="person-avatar">${escapeHTML(initials(project.manager))}</span>
            ${escapeHTML(project.manager || "待指定")}
          </span>
          <span class="person-role">项目主管</span>
        </div>
        <span class="row-arrow" aria-hidden="true">${icons.arrow}</span>
      </a>`;
  }

  function projectRowsMarkup() {
    const rows = filteredProjects();
    if (!rows.length) {
      return `
        <div class="empty-state">
          <div>
            <strong>没有找到匹配的项目</strong>
            <span>换一个项目名称、客户代码或负责人试试。</span>
          </div>
        </div>`;
    }
    return rows.map(projectRow).join("");
  }

  function allProjectTasks() {
    return projects.flatMap((project) =>
      getTasks(project).map((task) => ({ task, project })),
    );
  }

  function pendingTasksMarkup() {
    const pending = allProjectTasks()
      .filter(({ task }) => task.status !== "Closed")
      .sort((left, right) =>
        compareWeeks(left.task.endWeek, right.task.endWeek),
      );
    if (!pending.length) {
      return `
        <div class="empty-state">
          <div><strong>暂无待办事项</strong><span>当前所有会议任务均已完成。</span></div>
        </div>`;
    }
    return `
      <div class="todo-table-scroll">
        <table class="todo-table">
          <thead>
            <tr>
              <th>项目</th>
              <th>课题/提出人</th>
              <th>责任人</th>
              <th>责任部门</th>
              <th>提出时间</th>
              <th>结束时间</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            ${pending
              .map(
                ({ task, project }) => `
                  <tr class="todo-row ${task.redFields?.length ? "has-red" : ""}" data-project-id="${escapeHTML(project.id)}" data-task-id="${escapeHTML(task.id)}" tabindex="0">
                    <td>
                      <strong>${escapeHTML(project.name)}</strong>
                      <span>${escapeHTML(project.group || project.departmentName)}</span>
                    </td>
                    <td class="${redTextClass(task, "name").trim()}">${richTextMarkup(task, "name", task.name)}</td>
                    <td class="${redTextClass(task, "owner").trim()}">${richTextMarkup(task, "owner", task.owner || "待指定")}</td>
                    <td>${escapeHTML(task.department || "—")}</td>
                    <td>${escapeHTML(formatDate(task.proposedDate || task.startDate))}</td>
                    <td>${escapeHTML(formatDate(task.requiredDate || task.endDate || weekStartFromKey(task.endWeek)))}</td>
                    <td><span class="task-status-pill ${escapeHTML(task.status.toLowerCase())}">${escapeHTML(statusLabel(task.status))}</span></td>
                  </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>`;
  }

  function dataUpdateMarkup() {
    const allTasks = allProjectTasks();
    return `
      <div class="data-update-card">
        <div class="data-update-head">
          <div>
            <span class="eyebrow">DATA UPDATE</span>
            <h2>数据更新</h2>
            <p>导入 Excel 会按项目名称更新对应项目的会议任务；导出的文件可直接再次导入。</p>
          </div>
          <div class="data-update-count">
            <strong>${allTasks.length}</strong>
            <span>条会议任务</span>
          </div>
        </div>
        <div class="data-update-actions">
          <input id="global-excel-import-input" type="file" accept=".xlsx,.xls" hidden />
          <button class="data-action-card" id="global-import-excel" type="button">
            <span class="data-action-icon">${icons.upload}</span>
            <span><strong>导入 Excel</strong><small>支持 xlsx 和 xls，按“项目名称”匹配任务</small></span>
          </button>
          <button class="data-action-card" id="global-export-excel" type="button">
            <span class="data-action-icon">${icons.download}</span>
            <span><strong>导出全部任务</strong><small>导出当前 30 个项目的全部会议任务</small></span>
          </button>
        </div>
        <div class="data-update-note">
          <span class="red-sample">红色字体示例</span>
          <p>导入 xlsx 时会读取单元格字体颜色；原表使用红色字体的内容，会在网页任务表中保持红色显示，并在导出时保留。</p>
        </div>
      </div>`;
  }

  function renderProjectsPage() {
    document.title = "核心项目会议 | 通用照明事业群";
    const counts = {
      all: projects.length,
      outdoor: projects.filter((project) => project.department === "outdoor").length,
      indoor: projects.filter((project) => project.department === "indoor").length,
      todos: allProjectTasks().filter(({ task }) => task.status !== "Closed").length,
    };
    const isProjectView = ["all", "outdoor", "indoor"].includes(state.department);

    app.innerHTML = `
      <section class="projects-shell">
        <div class="page-intro">
          <div>
            <span class="eyebrow">PRODUCT DELIVERY</span>
            <h1>核心项目</h1>
            <p>选择一个项目进入会议任务表。项目来自两份核心项目清单，任务内容按原始会议记录持续调整。</p>
          </div>
          <aside class="source-note">
            <strong>项目、状态与会议任务已同步</strong>
            商用户外 ${counts.outdoor} 个，商用室内 ${counts.indoor} 个，共 ${allProjectTasks().length} 条会议任务。
          </aside>
        </div>

        <div class="project-toolbar">
          <div class="department-tabs" role="tablist" aria-label="核心项目导航">
            ${[
              ["all", "全部项目", counts.all],
              ["outdoor", "商用户外", counts.outdoor],
              ["indoor", "商用室内", counts.indoor],
              ["todos", "待办事项", counts.todos],
              ["data", "数据更新", ""],
            ]
              .map(
                ([value, label, count]) => `
                  <button
                    class="department-tab ${state.department === value ? "is-active" : ""}"
                    type="button"
                    role="tab"
                    aria-selected="${state.department === value}"
                    data-department="${value}"
                  >
                    ${label}
                    ${count !== "" ? `<span class="tab-count">${count}</span>` : ""}
                  </button>`,
              )
              .join("")}
          </div>
          ${
            isProjectView
              ? `<label class="search-box">
                  ${icons.search}
                  <input
                    id="project-search"
                    type="search"
                    value="${escapeHTML(state.search)}"
                    placeholder="搜索项目、客户或负责人"
                    autocomplete="off"
                  />
                  <span class="search-shortcut" aria-hidden="true">/</span>
                </label>`
              : ""
          }
        </div>

        ${
          state.department === "todos"
            ? `<div class="project-list-card todo-card">
                <div class="section-card-head">
                  <div><h2>待办事项</h2><p>汇总所有项目中尚未完成的会议任务，点击任务可进入项目直接编辑。</p></div>
                  <div class="section-head-actions">
                    <span class="section-count">${counts.todos} 项</span>
                    <button class="button button-primary" id="export-pending" type="button">
                      ${icons.download}一键导出待办
                    </button>
                  </div>
                </div>
                ${pendingTasksMarkup()}
              </div>`
            : state.department === "data"
              ? dataUpdateMarkup()
              : `<div class="project-list-card">
                  <div class="project-list-head" aria-hidden="true">
                    <span>项目</span>
                    <span>名称与状态</span>
                    <span>项目主管</span>
                    <span></span>
                  </div>
                  <div id="project-rows">${projectRowsMarkup()}</div>
                </div>`
        }
      </section>`;
  }

  function refreshProjectRows() {
    const container = document.querySelector("#project-rows");
    if (container) container.innerHTML = projectRowsMarkup();
  }

  function renderNotFound() {
    document.title = "项目未找到 | 核心项目会议";
    app.innerHTML = `
      <section class="projects-shell">
        <div class="project-list-card">
          <div class="empty-state">
            <div>
              <strong>没有找到这个项目</strong>
              <span>项目可能已被移动，返回项目列表重新选择。</span>
              <a class="button" href="#/" style="margin-top:18px">${icons.back}返回全部项目</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  function buildTimelineRange(tasks, project) {
    const startKeys = tasks.map((task) => task.startWeek);
    const endKeys = tasks.map((task) => task.endWeek);
    const projectStart = projectStartWeek(project);
    const projectDue = projectDueWeek(project);
    const minimum = startKeys.length
      ? startKeys.reduce((left, right) =>
          compareWeeks(left, right) <= 0 ? left : right,
        )
      : projectStart;
    const maximum = endKeys.length
      ? endKeys.reduce((left, right) =>
          compareWeeks(left, right) >= 0 ? left : right,
        )
      : projectDue;
    const min = compareWeeks(minimum, projectStart) < 0 ? minimum : projectStart;
    const max = compareWeeks(maximum, projectDue) > 0 ? maximum : projectDue;
    return {
      start: addWeeks(min, -2),
      end: addWeeks(max, 3),
    };
  }

  function groupYears(weeks) {
    return weeks.reduce((groups, weekKey) => {
      const year = weekKeyToParts(weekKey).year;
      const current = groups[groups.length - 1];
      if (current && current.year === year) {
        current.count += 1;
      } else {
        groups.push({ year, count: 1, startIndex: groups.length ? null : 0 });
      }
      return groups;
    }, []);
  }

  function taskMetaMarkup(task) {
    const duration = weeksInclusive(task.startWeek, task.endWeek);
    const color = task.color || statusColor(task.status);
    return `
      <button
        class="task-meta"
        type="button"
        data-edit-task="${escapeHTML(task.id)}"
        aria-label="编辑任务 ${escapeHTML(task.name)}"
        title="${escapeHTML(task.name)}"
      >
        <span class="task-name-line">
          <span class="task-color-dot" style="--task-color:${escapeHTML(color)}"></span>
          <span class="task-name-text">${escapeHTML(task.name)}</span>
          <span class="task-status-pill ${escapeHTML(task.status.toLowerCase())}">${escapeHTML(statusLabel(task.status))}</span>
          <span class="task-week-count">${duration} WK</span>
        </span>
        <span class="task-detail-line">
          <span class="task-sequence">${task.sequence ? `#${escapeHTML(task.sequence)}` : "#—"}</span>
          <span class="owner">${escapeHTML(task.owner)}</span>
          ${task.department ? `<span>${escapeHTML(task.department)}</span>` : ""}
          <span>提出 ${escapeHTML(formatDate(task.proposedDate || task.startDate))}</span>
          <span>${escapeHTML(formatTaskWeekRange(task.startWeek, task.endWeek))}</span>
        </span>
      </button>`;
  }

  function taskTrackMarkup(task, weeks, currentWeek) {
    const startIndex = weeks.indexOf(task.startWeek);
    const endIndex = weeks.indexOf(task.endWeek);
    const safeStart = startIndex < 0 ? 0 : startIndex;
    const safeEnd = endIndex < 0 ? safeStart : endIndex;
    const span = Math.max(1, safeEnd - safeStart + 1);
    const color = task.color || statusColor(task.status);
    const currentIndex = weeks.indexOf(currentWeek);
    const currentStripe =
      currentIndex >= 0
        ? `<span class="current-week-stripe" style="--current-index:${currentIndex}"></span>`
        : "";

    return `
      <div class="task-track ${currentIndex >= 0 ? "is-current-week" : ""}">
        ${currentStripe}
        <button
          class="task-bar ${span < 2 ? "is-short" : ""}"
          type="button"
          data-edit-task="${escapeHTML(task.id)}"
          style="--start-index:${safeStart};--span:${span};--task-color:${escapeHTML(color)}"
          aria-label="编辑任务 ${escapeHTML(task.name)}，${escapeHTML(formatWeek(task.startWeek))} 至 ${escapeHTML(formatWeek(task.endWeek))}"
          title="${escapeHTML(task.name)}｜${escapeHTML(statusLabel(task.status))}｜${escapeHTML(formatTaskWeekRange(task.startWeek, task.endWeek))}"
        >
          <span class="task-bar-label">${escapeHTML(task.name)}</span>
        </button>
      </div>`;
  }

  function timelineMarkup(project, tasks) {
    const range = buildTimelineRange(tasks, project);
    const weeks = weeksBetween(range.start, range.end);
    const currentWeek = dateToWeek(new Date());
    const currentIndex = weeks.indexOf(currentWeek);
    const yearGroups = groupYears(weeks);
    let yearCursor = 0;
    const yearMarkup = yearGroups
      .map((group) => {
        const startColumn = yearCursor + 2;
        yearCursor += group.count;
        return `<div class="year-cell" style="grid-column:${startColumn} / span ${group.count}">${group.year} <span>&nbsp;·&nbsp;${group.count} 周</span></div>`;
      })
      .join("");
    const weekMarkup = weeks
      .map((weekKey, index) => {
        const parts = weekKeyToParts(weekKey);
        const yearStart = index === 0 || weekKeyToParts(weeks[index - 1]).year !== parts.year;
        return `
          <div class="week-cell ${weekKey === currentWeek ? "is-current" : ""} ${yearStart ? "year-start" : ""}" title="${escapeHTML(formatWeek(weekKey))}">
            <span class="week-number">WK ${pad(parts.week)}</span>
            <span class="week-date">${escapeHTML(formatWeekRange(weekKey))}</span>
          </div>`;
      })
      .join("");
    const taskRows = tasks
      .map(
        (task) =>
          `${taskMetaMarkup(task)}${taskTrackMarkup(task, weeks, currentWeek)}`,
      )
      .join("");
    const emptyTaskRow = tasks.length
      ? ""
      : `
        <div class="task-meta" style="cursor:default">
          <span class="task-name-line"><span class="task-name-text">暂无任务</span></span>
          <span class="task-detail-line"><span>点击“新增任务”开始安排</span></span>
        </div>
        <div class="task-track"></div>`;

    return {
      currentIndex,
      markup: `
        <div
          class="timeline-grid"
          style="--week-count:${weeks.length}"
        >
          <div class="timeline-corner">任务内容 / 负责人 / 状态</div>
          ${yearMarkup}
          ${weekMarkup}
          ${taskRows || emptyTaskRow}
        </div>`,
    };
  }

  function taskTableMarkup(project, tasks, hiddenCompletedCount = 0) {
    if (!tasks.length) {
      return `
        <table class="task-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>提出时间</th>
              <th>课题/提出人</th>
              <th>责任部门</th>
              <th>责任人</th>
              <th>要求完成时间</th>
              <th>状态</th>
              <th>改善内容</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colspan="9">
                <div class="task-table-empty">
                  <strong>${hiddenCompletedCount ? "已完成任务已隐藏" : "暂无会议任务"}</strong>
                  <span>${hiddenCompletedCount ? `当前隐藏 ${hiddenCompletedCount} 项已完成任务，取消勾选即可查看。` : "原表未找到该项目的任务，可点击“新增任务”补充。"}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>`;
    }

    const rows = tasks
      .map(
        (task) => `
          <tr
            class="task-table-row"
            data-edit-task="${escapeHTML(task.id)}"
            tabindex="0"
            aria-label="编辑任务 ${escapeHTML(task.name)}"
          >
            <td class="task-table-seq${redTextClass(task, "sequence")}">${richTextMarkup(task, "sequence", task.sequence || "—")}</td>
            <td class="task-table-date${redTextClass(task, "proposedDate")}">${escapeHTML(formatDate(task.proposedDate || task.startDate))}</td>
            <td class="task-table-topic">
              <strong class="${redTextClass(task, "name").trim()}" title="${escapeHTML(task.name)}">${richTextMarkup(task, "name", task.name)}</strong>
            </td>
            <td class="${redTextClass(task, "department").trim()}">${richTextMarkup(task, "department", task.department || "—")}</td>
            <td class="${redTextClass(task, "owner").trim()}">${richTextMarkup(task, "owner", task.owner || "待指定")}</td>
            <td class="task-table-date${redTextClass(task, "requiredDate")}">${escapeHTML(task.requiredDate ? formatDate(task.requiredDate) : "—")}</td>
            <td><span class="task-status-pill ${escapeHTML(task.status.toLowerCase())}${redTextClass(task, "status")}">${escapeHTML(statusLabel(task.status))}</span></td>
            <td class="task-table-detail">
              <span class="${redTextClass(task, "improvement").trim()}" title="${escapeHTML(task.improvement || task.detail || "")}">${richTextMarkup(task, "improvement", task.improvement || task.detail || "—")}</span>
            </td>
            <td class="task-table-note">
              <span class="${redTextClass(task, "remark").trim()}" title="${escapeHTML(task.remark || "")}">${richTextMarkup(task, "remark", task.remark || "—")}</span>
            </td>
          </tr>`,
      )
      .join("");

    return `
      <table class="task-table">
        <thead>
          <tr>
            <th>序号</th>
            <th>提出时间</th>
            <th>课题/提出人</th>
            <th>责任部门</th>
            <th>责任人</th>
            <th>要求完成时间</th>
            <th>状态</th>
            <th>改善内容</th>
            <th>备注</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  function inlineTaskEditorMarkup(task, isNew) {
    return `
      <tr
        class="task-table-row task-inline-editor"
        data-inline-task-id="${escapeHTML(task.id || "")}"
        data-inline-new="${isNew ? "true" : "false"}"
      >
        <td class="task-table-seq">
          <input class="inline-input inline-seq${redTextClass(task, "sequence")}" data-field="sequence" value="${escapeHTML(task.sequence || "")}" aria-label="序号" />
        </td>
        <td>
          <input class="inline-input${redTextClass(task, "proposedDate")}" data-field="proposedDate" type="date" value="${escapeHTML(task.proposedDate || "")}" aria-label="提出时间" />
        </td>
        <td class="task-table-topic">
          <textarea class="inline-input inline-task-name${redTextClass(task, "name")}" data-field="name" rows="3" aria-label="课题或提出人">${escapeHTML(task.name || "")}</textarea>
        </td>
        <td>
          <input class="inline-input${redTextClass(task, "department")}" data-field="department" value="${escapeHTML(task.department || "")}" aria-label="责任部门" />
        </td>
        <td>
          <input class="inline-input${redTextClass(task, "owner")}" data-field="owner" value="${escapeHTML(task.owner || "")}" aria-label="责任人" />
        </td>
        <td>
          <input class="inline-input${redTextClass(task, "requiredDate")}" data-field="requiredDate" type="date" value="${escapeHTML(task.requiredDate || "")}" aria-label="要求完成时间" />
        </td>
        <td>
          <select class="inline-input${redTextClass(task, "status")}" data-field="status" aria-label="任务状态">
            <option value="Open" ${task.status === "Open" ? "selected" : ""}>进行中</option>
            <option value="Closed" ${task.status === "Closed" ? "selected" : ""}>已完成</option>
            <option value="Custom" ${task.status === "Custom" ? "selected" : ""}>自定义</option>
          </select>
        </td>
        <td class="task-table-detail">
          <textarea class="inline-input${redTextClass(task, "improvement")}" data-field="improvement" rows="3" aria-label="改善内容">${escapeHTML(task.improvement || task.detail || "")}</textarea>
        </td>
        <td class="task-table-note">
          <textarea class="inline-input${redTextClass(task, "remark")}" data-field="remark" rows="2" aria-label="备注">${escapeHTML(task.remark || "")}</textarea>
          <div class="inline-row-actions">
            ${isNew ? "" : '<button class="inline-action danger" type="button" data-inline-action="delete">删除</button>'}
            <button class="inline-action" type="button" data-inline-action="cancel">取消</button>
            <button class="inline-action primary" type="button" data-inline-action="save">保存</button>
          </div>
        </td>
      </tr>`;
  }

  function beginInlineTaskEdit(project, taskId = null) {
    const tasks = getTasks(project);
    const existing = taskId ? tasks.find((task) => task.id === taskId) : null;
    if (taskId && !existing) return;
    const startWeek = projectStartWeek(project);
    const draft = existing || {
      id: "",
      name: "",
      owner: project.npi || project.manager || "",
      department: "",
      sequence: "",
      proposedDate: new Date().toISOString().slice(0, 10),
      requiredDate: "",
      startWeek,
      endWeek: addWeeks(startWeek, 1),
      status: "Open",
      improvement: "",
      remark: "",
    };

    if (taskId) {
      const row = document.querySelector(
        `.task-table-row[data-edit-task="${CSS.escape(taskId)}"]`,
      );
      if (!row) return;
      row.outerHTML = inlineTaskEditorMarkup(draft, false);
    } else {
      const tbody = document.querySelector(".task-table tbody");
      if (!tbody) return;
      tbody.querySelector(".task-table-empty")?.closest("tr")?.remove();
      const holder = document.createElement("tbody");
      holder.innerHTML = inlineTaskEditorMarkup(draft, true);
      tbody.prepend(holder.firstElementChild);
    }

    const editor = document.querySelector(".task-inline-editor");
    editor
      ?.querySelector('[data-field="name"]')
      ?.focus({ preventScroll: true });
  }

  function inlineEditorValue(editor, field) {
    return editor.querySelector(`[data-field="${field}"]`)?.value.trim() || "";
  }

  function saveInlineTask(project, editor) {
    const name = inlineEditorValue(editor, "name");
    const owner = inlineEditorValue(editor, "owner");
    const requiredDate = inlineEditorValue(editor, "requiredDate");
    const invalidName = !name;
    const invalidOwner = !owner;
    if (invalidName) {
      editor.querySelector('[data-field="name"]')?.focus();
      showToast("请填写课题或提出人");
      return;
    }
    if (invalidOwner) {
      editor.querySelector('[data-field="owner"]')?.focus();
      showToast("请填写责任人");
      return;
    }
    const taskId = editor.dataset.inlineTaskId;
    const status = inlineEditorValue(editor, "status") || "Open";
    const proposedDateValue =
      inlineEditorValue(editor, "proposedDate") ||
      localISODate(new Date());
    const proposedDate = parseImportedDate(proposedDateValue) || new Date();
    const startWeek = dateToWeek(proposedDate);
    const improvement = inlineEditorValue(editor, "improvement");
    const remark = inlineEditorValue(editor, "remark");
    const tasks = getTasks(project);
    const existing = taskId ? tasks.find((task) => task.id === taskId) : null;
    const normalizedRequiredDate = parseImportedDate(requiredDate);
    const endWeek = normalizedRequiredDate
      ? dateToWeek(normalizedRequiredDate)
      : status === "Open"
        ? dateToWeek(new Date())
        : existing?.endWeek || startWeek;

    if (taskId) {
      const index = tasks.findIndex((task) => task.id === taskId);
      if (index < 0) return;
      tasks[index] = markChangedTaskFields(
        {
          ...tasks[index],
          name,
          owner,
          department: inlineEditorValue(editor, "department"),
          sequence: inlineEditorValue(editor, "sequence"),
          proposedDate: localISODate(proposedDate),
          requiredDate: normalizedRequiredDate
            ? localISODate(normalizedRequiredDate)
            : "",
          startWeek,
          endWeek,
          status,
          color: statusColor(status),
          improvement,
          remark,
          detail: [improvement, remark].filter(Boolean).join("\n"),
        },
        tasks[index],
      );
    } else {
      tasks.push({
        id: `task-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        name,
        owner,
        department: inlineEditorValue(editor, "department"),
        sequence: inlineEditorValue(editor, "sequence"),
        proposedDate: localISODate(proposedDate),
        requiredDate: normalizedRequiredDate ? localISODate(normalizedRequiredDate) : "",
        startWeek,
        endWeek,
        status,
        color: statusColor(status),
        improvement,
        remark,
        detail: [improvement, remark].filter(Boolean).join("\n"),
        nudd: project.nudd,
        sourceSheet: "网页新增",
        endBasis: "手动编辑",
        redFields: [...RED_TRACKED_FIELDS],
        richText: {},
      });
    }
    saveTasks(project, tasks);
    renderProjectPage(project, true);
    showToast(
      withLocalSaveNotice(taskId ? "任务已更新" : "任务已新增"),
    );
  }

  const IMPORT_FIELD_HEADERS = {
    sequence: ["序号"],
    proposedDate: ["提出时间"],
    proposedWeek: ["提出周次"],
    name: ["课题/提出人", "课题", "任务"],
    department: ["责任部门"],
    owner: ["责任人"],
    requiredDate: ["要求完成时间", "要求完成日期", "要求日期", "截止时间", "结束时间"],
    startWeek: ["开始WK", "开始周"],
    endWeek: ["结束WK", "结束周"],
    status: ["状态"],
    improvement: ["改善内容", "达成标准"],
    remark: ["备注", "5/15会议纪要"],
    projectName: ["项目名称"],
    nudd: ["NUDD"],
  };

  function normalizeImportText(value) {
    return String(value || "").replace(/\s+/g, "").toLowerCase();
  }

  function normalizeCellText(value) {
    if (value === null || value === undefined) return "";
    if (value instanceof Date) return value;
    if (typeof value === "object") {
      if (Array.isArray(value.richText)) {
        return value.richText.map((part) => part.text || "").join("");
      }
      if (value.text !== undefined) return String(value.text);
      if (value.result !== undefined) return String(value.result);
      if (value.hyperlink) return String(value.text || value.hyperlink);
    }
    return String(value);
  }

  function localISODate(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function excelSerialDate(value) {
    if (!Number.isFinite(value) || value < 1) return null;
    const utc = new Date(Date.UTC(1899, 11, 30) + Math.round(value) * DAY_MS);
    return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), 12);
  }

  function parseImportedDate(value, fallbackYear = new Date().getFullYear()) {
    if (value instanceof Date) return dateOnly(value);
    if (typeof value === "number" && value > 1000) return excelSerialDate(value);
    const text = String(value || "").trim();
    if (!text) return null;
    const full = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(text);
    if (full) {
      return new Date(Number(full[1]), Number(full[2]) - 1, Number(full[3]), 12);
    }
    const short = /^(\d{1,2})[/-](\d{1,2})/.exec(text);
    if (short) {
      return new Date(fallbackYear, Number(short[1]) - 1, Number(short[2]), 12);
    }
    const chinese = /^(\d{1,2})月(\d{1,2})日?/.exec(text);
    if (chinese) {
      return new Date(fallbackYear, Number(chinese[1]) - 1, Number(chinese[2]), 12);
    }
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : dateOnly(parsed);
  }

  function latestDateInText(value, fallbackYear = new Date().getFullYear()) {
    const text = String(value || "");
    const dates = [];
    const fullPattern = /(20\d{2})[/-](\d{1,2})[/-](\d{1,2})/g;
    const shortPattern = /(?<!\d)(\d{1,2})\/(\d{1,2})(?!\d)/g;
    let match;
    while ((match = fullPattern.exec(text))) {
      const parsed = parseImportedDate(match[0], fallbackYear);
      if (parsed) dates.push(parsed);
    }
    while ((match = shortPattern.exec(text))) {
      const parsed = parseImportedDate(match[0], fallbackYear);
      if (parsed) dates.push(parsed);
    }
    return dates.sort((left, right) => right - left)[0] || null;
  }

  function weekFromImportValue(value, fallbackDate) {
    const text = String(value || "").trim();
    if (!text) return "";
    const direct = /^(\d{4})-W(\d{1,2})$/i.exec(text);
    if (direct) return `${direct[1]}-W${pad(Number(direct[2]))}`;
    const weekMatch = /(?:WK|第)?\s*(\d{1,2})\s*周?/i.exec(text);
    if (weekMatch && /WK|周/i.test(text)) {
      const year = fallbackDate?.getFullYear() || new Date().getFullYear();
      return `${year}-W${pad(Math.max(1, Math.min(53, Number(weekMatch[1]))))}`;
    }
    const parsedDate = parseImportedDate(value);
    return parsedDate ? dateToWeek(parsedDate) : "";
  }

  function isRedColor(color) {
    if (!color) return false;
    const raw = color.argb || color.rgb;
    if (!raw) return false;
    const hex = String(raw).replace(/^#/, "").slice(-6);
    if (!/^[0-9a-f]{6}$/i.test(hex)) return false;
    const red = parseInt(hex.slice(0, 2), 16);
    const green = parseInt(hex.slice(2, 4), 16);
    const blue = parseInt(hex.slice(4, 6), 16);
    return red > 145 && red > green * 1.45 && red > blue * 1.45;
  }

  function isRedExcelJsCell(cell) {
    if (isRedColor(cell.font?.color)) return true;
    return Boolean(
      cell.value?.richText?.some((part) => isRedColor(part.font?.color)),
    );
  }

  function importedProjectNames(project) {
    return [
      project.name,
      ...project.tasks.map((task) => task.sourceProject),
    ]
      .map(normalizeImportText)
      .filter(Boolean);
  }

  function matchesImportedProject(sourceName, project) {
    const normalized = normalizeImportText(sourceName);
    if (!normalized) return false;
    return importedProjectNames(project).some(
      (name) =>
        name === normalized ||
        (name.length > 3 && normalized.includes(name)) ||
        (normalized.length > 3 && name.includes(normalized)),
    );
  }

  function findImportColumn(headerMap, field) {
    return IMPORT_FIELD_HEADERS[field]
      .map((header) => headerMap.get(normalizeImportText(header)))
      .find((index) => index !== undefined);
  }

  function parseImportedRows(sheet, project) {
    const headerIndex = sheet.rows.findIndex((row) => {
      const headers = row.cells.map((cell) => normalizeImportText(cell.value));
      const hasName = IMPORT_FIELD_HEADERS.name.some((header) =>
        headers.includes(normalizeImportText(header)),
      );
      const hasOwner = headers.includes("责任人");
      return hasName && hasOwner;
    });
    if (headerIndex < 0) return [];

    const headerRow = sheet.rows[headerIndex];
    const headerMap = new Map();
    headerRow.cells.forEach((cell, index) => {
      const header = normalizeImportText(cell.value);
      if (header && !headerMap.has(header)) headerMap.set(header, index);
    });
    const columns = Object.fromEntries(
      Object.keys(IMPORT_FIELD_HEADERS).map((field) => [
        field,
        findImportColumn(headerMap, field),
      ]),
    );
    if (columns.name === undefined || columns.owner === undefined) return [];

    const tasks = [];
    let currentSourceProject = "";
    let projectInScope = columns.projectName === undefined;
    for (const row of sheet.rows.slice(headerIndex + 1)) {
      const valueAt = (field) => {
        const index = columns[field];
        return index === undefined ? "" : normalizeCellText(row.cells[index]?.value);
      };
      const redAt = (field) => {
        const index = columns[field];
        return index !== undefined && Boolean(row.cells[index]?.red);
      };
      const richAt = (field) => {
        const index = columns[field];
        return index === undefined ? [] : row.cells[index]?.richText || [];
      };
      const projectName = String(valueAt("projectName") || "").trim();
      if (projectName) {
        currentSourceProject = projectName;
        projectInScope = matchesImportedProject(projectName, project);
      }
      if (!projectInScope) continue;

      const name = String(valueAt("name") || "").trim();
      if (!name) continue;
      const owner = String(valueAt("owner") || "").trim() || "待指定";
      const status = normalizeTaskStatus(valueAt("status"));
      const proposedDate =
        parseImportedDate(valueAt("proposedDate")) ||
        weekStartFromKey(weekFromImportValue(valueAt("proposedWeek"), null)) ||
        parseISODate(project.startDate);
      const startWeek =
        weekFromImportValue(valueAt("startWeek"), proposedDate) ||
        weekFromImportValue(valueAt("proposedWeek"), proposedDate) ||
        dateToWeek(proposedDate);
      const requiredDate = parseImportedDate(valueAt("requiredDate"));
      const improvement = String(valueAt("improvement") || "").trim();
      const remark = String(valueAt("remark") || "").trim();
      const latestUpdate = latestDateInText(`${improvement}\n${remark}`);
      let endWeek = requiredDate
        ? dateToWeek(requiredDate)
        : weekFromImportValue(valueAt("endWeek"), proposedDate);
      let endBasis = "导入表格";
      if (!endWeek) {
        if (status === "Closed" && latestUpdate) {
          endWeek = dateToWeek(latestUpdate);
          endBasis = "最新进展日期";
        } else if (status === "Open") {
          endWeek = dateToWeek(new Date());
          endBasis = "按当前进展持续";
        } else {
          endWeek = startWeek;
          endBasis = "源表未提供结束周";
        }
      }
      if (compareWeeks(endWeek, startWeek) < 0) endWeek = startWeek;

      const redFields = Object.keys(IMPORT_FIELD_HEADERS).filter(
        (field) =>
          !["projectName", "nudd"].includes(field) && redAt(field),
      );
      const richText = Object.fromEntries(
        Object.keys(IMPORT_FIELD_HEADERS)
          .filter(
            (field) =>
              !["projectName", "nudd"].includes(field) &&
              richAt(field).some((part) => part.red),
          )
          .map((field) => [field, richAt(field)]),
      );
      const acceptance = String(valueAt("improvement") || "").trim();
      tasks.push({
        id: `import-${Date.now()}-${tasks.length}-${Math.random().toString(16).slice(2)}`,
        name,
        owner,
        department: String(valueAt("department") || "").trim(),
        sequence: String(valueAt("sequence") || "").trim(),
        proposedDate: localISODate(proposedDate),
        requiredDate: requiredDate ? localISODate(requiredDate) : "",
        startWeek,
        endWeek,
        status,
        color: statusColor(status),
        improvement,
        remark,
        acceptance: "",
        detail: [improvement, remark].filter(Boolean).join("\n"),
        nudd: String(valueAt("nudd") || project.nudd || "").trim(),
        sourceSheet: sheet.name,
        sourceRow: row.rowNumber,
        sourceProject: currentSourceProject || project.name,
        endBasis,
        redFields,
        richText,
      });
    }
    return tasks;
  }

  async function readImportSheets(file, project) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
    const sheets = [];
    if (isZip) {
      await ensureExcelJs();
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      for (const worksheet of workbook.worksheets) {
        const rows = [];
        worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
          const cells = [];
          for (let column = 1; column <= worksheet.columnCount; column += 1) {
            const cell = row.getCell(column);
            const richText = Array.isArray(cell.value?.richText)
              ? cell.value.richText.map((part) => ({
                  text: String(part.text || ""),
                  red: isRedColor(part.font?.color),
                }))
              : [];
            cells.push({
              value: normalizeCellText(cell.value),
              red: isRedExcelJsCell(cell),
              richText,
            });
          }
          rows.push({ rowNumber, cells });
        });
        sheets.push({ name: worksheet.name, rows });
      }
    } else {
      await ensureXlsx();
      const workbook = XLSX.read(bytes, {
        type: "array",
        cellStyles: true,
        cellDates: true,
      });
      for (const sheetName of workbook.SheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        const matrix = XLSX.utils.sheet_to_json(worksheet, {
          header: 1,
          raw: true,
          defval: "",
          blankrows: false,
        });
        const rows = matrix.map((values, index) => ({
          rowNumber: index + 1,
          cells: values.map((value, columnIndex) => {
            const address = XLSX.utils.encode_cell({ r: index, c: columnIndex });
            const cell = worksheet[address];
            return {
              value: normalizeCellText(value),
              red: isRedColor(cell?.s?.font?.color),
              richText: [],
            };
          }),
        }));
        sheets.push({ name: sheetName, rows });
      }
    }
    return sheets;
  }

  async function importProjectExcel(project, file) {
    if (!file) return;
    showToast("正在读取 Excel…");
    try {
      const sheets = await readImportSheets(file, project);
      const seen = new Set();
      const tasks = sheets.flatMap((sheet) =>
        parseImportedRows(sheet, project).filter((task) => {
          const key = [
            normalizeImportText(task.name),
            normalizeImportText(task.owner),
            task.startWeek,
            task.endWeek,
          ].join("|");
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }),
      );
      if (!tasks.length) {
        throw new Error("未找到可导入的任务行，请确认表格包含“课题/提出人”和“责任人”列");
      }
      const confirmed = window.confirm(
        `将导入 ${tasks.length} 条任务并替换当前项目任务，是否继续？`,
      );
      if (!confirmed) return;
      saveTasks(project, tasks);
      renderProjectPage(project, true);
      showToast(`已导入 ${tasks.length} 条任务`);
    } catch (error) {
      showToast(`导入失败：${error.message || "文件格式不支持"}`);
    }
  }

  function safeFilename(value) {
    return String(value || "核心项目").replace(/[\\/:*?"<>|]/g, "_");
  }

  function applyTaskTextColor(task, field, cell) {
    const parts = task.richText?.[field];
    if (Array.isArray(parts) && parts.length) {
      cell.value = {
        richText: parts.map((part) => ({
          text: part.text,
          font: {
            color: { argb: part.red ? "FFFF0000" : "FF000000" },
          },
        })),
      };
      return;
    }
    if (task.redFields?.includes(field)) {
      cell.font = { ...(cell.font || {}), color: { argb: "FFFF0000" } };
    }
  }

  async function exportProjectExcel(project) {
    try {
      await ensureExcelJs();
    } catch {
      showToast("导出组件加载失败");
      return;
    }
    const tasks = getTasks(project);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "通用照明事业群";
    workbook.created = new Date();
    const sheet = workbook.addWorksheet("会议任务", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.columns = [
      { header: "序号", key: "sequence", width: 8 },
      { header: "提出时间", key: "proposedDate", width: 13 },
      { header: "课题/提出人", key: "name", width: 48 },
      { header: "责任部门", key: "department", width: 14 },
      { header: "责任人", key: "owner", width: 14 },
      { header: "要求完成时间", key: "requiredDate", width: 15 },
      { header: "状态", key: "status", width: 11 },
      { header: "改善内容", key: "improvement", width: 60 },
      { header: "备注", key: "remark", width: 28 },
    ];
    const headerRow = sheet.getRow(1);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF258B71" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });
    sheet.autoFilter = "A1:I1";
    const fieldColumn = {
      sequence: 1,
      proposedDate: 2,
      name: 3,
      department: 4,
      owner: 5,
      requiredDate: 6,
      status: 7,
      improvement: 8,
      remark: 9,
    };
    tasks.forEach((task) => {
      const row = sheet.addRow({
        sequence: task.sequence || "",
        proposedDate: task.proposedDate
          ? parseISODate(task.proposedDate)
          : weekStartFromKey(task.startWeek),
        name: task.name,
        department: task.department || "",
        owner: task.owner || "",
        requiredDate: task.requiredDate ? parseISODate(task.requiredDate) : null,
        status: statusLabel(task.status),
        improvement: task.improvement || task.detail || "",
        remark: task.remark || "",
      });
      row.height = Math.min(72, Math.max(24, Math.ceil((task.name || "").length / 30) * 18));
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        cell.alignment = { vertical: "middle", wrapText: true };
        const field = Object.keys(fieldColumn).find(
          (name) => fieldColumn[name] === column,
        );
        if (field) applyTaskTextColor(task, field, cell);
        if (field === "status") {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: {
              argb: task.status === "Closed" ? "FFE8F8F2" : "FFFFF4E1",
            },
          };
        }
      });
    });
    sheet.getColumn(2).numFmt = "yyyy/m/d";
    sheet.getColumn(6).numFmt = "yyyy/m/d";

    const info = workbook.addWorksheet("项目信息");
    info.columns = [
      { header: "字段", key: "label", width: 18 },
      { header: "内容", key: "value", width: 80 },
    ];
    [
      ["项目名称", project.name],
      ["项目编号", project.projectNo],
      ["开发处", project.departmentName],
      ["项目组", project.group],
      ["项目主管", project.manager],
      ["NPI", project.npi],
      ["客户", project.customer],
      ["阶段", project.stage],
      ["NUDD", project.nudd],
    ].forEach(([label, value]) => info.addRow({ label, value }));
    info.getRow(1).font = { bold: true };
    info.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF258B71" },
    };
    info.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    info.eachRow((row) => {
      row.eachCell((cell) => {
        cell.alignment = { vertical: "middle", wrapText: true };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${safeFilename(project.projectNo)}_${safeFilename(project.name)}_会议任务.xlsx`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Excel 已导出");
  }

  function sheetHasProjectColumn(sheet) {
    return sheet.rows.some((row) =>
      row.cells.some(
        (cell) => normalizeImportText(cell.value) === normalizeImportText("项目名称"),
      ),
    );
  }

  async function importAllProjectExcel(file) {
    if (!file) return;
    showToast("正在读取 Excel…");
    try {
      const sheets = await readImportSheets(file, projects[0]);
      if (!sheets.some(sheetHasProjectColumn)) {
        throw new Error("全局导入需要包含“项目名称”列");
      }
      const updates = [];
      let total = 0;
      for (const project of projects) {
        const seen = new Set();
        const tasks = sheets.flatMap((sheet) =>
          parseImportedRows(sheet, project).filter((task) => {
            const key = [
              normalizeImportText(task.name),
              normalizeImportText(task.owner),
              task.startWeek,
              task.endWeek,
            ].join("|");
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          }),
        );
        if (tasks.length) {
          updates.push({ project, tasks });
          total += tasks.length;
        }
      }
      if (!updates.length) {
        throw new Error("没有匹配到当前核心项目的数据");
      }
      const confirmed = window.confirm(
        `将更新 ${updates.length} 个项目、共 ${total} 条任务，是否继续？`,
      );
      if (!confirmed) return;
      updates.forEach(({ project, tasks }) => saveTasks(project, tasks));
      renderProjectsPage();
      showToast(`已更新 ${updates.length} 个项目，共 ${total} 条任务`);
    } catch (error) {
      showToast(`导入失败：${error.message || "文件格式不支持"}`);
    }
  }

  async function exportAllProjectExcel() {
    try {
      await ensureExcelJs();
    } catch {
      showToast("导出组件加载失败");
      return;
    }
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "通用照明事业群";
    workbook.created = new Date();
    const sheet = workbook.addWorksheet("全部会议任务", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    sheet.columns = [
      { header: "项目名称", key: "projectName", width: 30 },
      { header: "项目编号", key: "projectNo", width: 16 },
      { header: "开发处", key: "departmentName", width: 26 },
      { header: "序号", key: "sequence", width: 8 },
      { header: "提出时间", key: "proposedDate", width: 13 },
      { header: "课题/提出人", key: "name", width: 48 },
      { header: "责任部门", key: "department", width: 14 },
      { header: "责任人", key: "owner", width: 14 },
      { header: "要求完成时间", key: "requiredDate", width: 15 },
      { header: "状态", key: "status", width: 11 },
      { header: "改善内容", key: "improvement", width: 60 },
      { header: "备注", key: "remark", width: 28 },
    ];
    const headerRow = sheet.getRow(1);
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF258B71" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });
    sheet.autoFilter = "A1:L1";
    const fieldColumn = {
      sequence: 4,
      proposedDate: 5,
      name: 6,
      department: 7,
      owner: 8,
      requiredDate: 9,
      status: 10,
      improvement: 11,
      remark: 12,
    };
    allProjectTasks().forEach(({ task, project }) => {
      const row = sheet.addRow({
        projectName: project.name,
        projectNo: project.projectNo,
        departmentName: project.departmentName,
        sequence: task.sequence || "",
        proposedDate: task.proposedDate
          ? parseISODate(task.proposedDate)
          : weekStartFromKey(task.startWeek),
        name: task.name,
        department: task.department || "",
        owner: task.owner || "",
        requiredDate: task.requiredDate ? parseISODate(task.requiredDate) : null,
        status: statusLabel(task.status),
        improvement: task.improvement || task.detail || "",
        remark: task.remark || "",
      });
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        cell.alignment = { vertical: "middle", wrapText: true };
        const field = Object.keys(fieldColumn).find(
          (name) => fieldColumn[name] === column,
        );
        if (field) applyTaskTextColor(task, field, cell);
      });
    });
    sheet.getColumn(5).numFmt = "yyyy/m/d";
    sheet.getColumn(9).numFmt = "yyyy/m/d";

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "通用照明事业群_核心项目_会议任务.xlsx";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("全部项目 Excel 已导出");
  }

  async function exportPendingTasksExcel() {
    try {
      await ensureExcelJs();
    } catch {
      showToast("导出组件加载失败");
      return;
    }
    const pending = allProjectTasks()
      .filter(({ task }) => task.status !== "Closed")
      .sort((left, right) => {
        const leftDate = parseImportedDate(left.task.requiredDate || left.task.endDate);
        const rightDate = parseImportedDate(right.task.requiredDate || right.task.endDate);
        return (leftDate?.getTime() || 0) - (rightDate?.getTime() || 0);
      });
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "通用照明事业群";
    workbook.created = new Date();
    const sheet = workbook.addWorksheet("待办事项", {
      views: [{ state: "frozen", ySplit: 3 }],
    });
    sheet.columns = [
      { key: "projectName", width: 30 },
      { key: "projectNo", width: 16 },
      { key: "name", width: 48 },
      { key: "department", width: 14 },
      { key: "owner", width: 14 },
      { key: "proposedDate", width: 13 },
      { key: "endDate", width: 13 },
      { key: "status", width: 11 },
      { key: "improvement", width: 60 },
      { key: "remark", width: 28 },
    ];

    sheet.mergeCells("A1:J1");
    const title = sheet.getCell("A1");
    title.value = "核心项目待办事项会议纪要";
    title.font = {
      name: "Microsoft YaHei",
      size: 16,
      bold: true,
      color: { argb: "FF173F35" },
    };
    title.alignment = { vertical: "middle", horizontal: "center" };
    sheet.getRow(1).height = 34;
    sheet.mergeCells("A2:J2");
    const subtitle = sheet.getCell("A2");
    subtitle.value = `导出日期：${formatDate(new Date())}    待办数量：${pending.length} 项`;
    subtitle.font = { name: "Microsoft YaHei", size: 10, color: { argb: "FF65736F" } };
    subtitle.alignment = { vertical: "middle", horizontal: "left" };
    sheet.getRow(2).height = 24;

    const headers = [
      "项目名称",
      "项目编号",
      "课题/提出人",
      "责任部门",
      "责任人",
      "提出时间",
      "结束时间",
      "状态",
      "改善内容",
      "备注",
    ];
    sheet.getRow(3).values = headers;
    sheet.getRow(3).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF258B71" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    });
    sheet.getRow(3).height = 24;

    const fieldColumn = {
      name: 3,
      department: 4,
      owner: 5,
      proposedDate: 6,
      requiredDate: 7,
      status: 8,
      improvement: 9,
      remark: 10,
    };
    pending.forEach(({ task, project }) => {
      const endDate = parseImportedDate(
        task.requiredDate || task.endDate || weekStartFromKey(task.endWeek),
      );
      const row = sheet.addRow([
        project.name,
        project.projectNo,
        task.name,
        task.department || "",
        task.owner || "",
        parseImportedDate(task.proposedDate || task.startDate),
        endDate,
        statusLabel(task.status),
        task.improvement || task.detail || "",
        task.remark || "",
      ]);
      row.height = Math.min(66, Math.max(24, Math.ceil((task.name || "").length / 30) * 18));
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        cell.alignment = { vertical: "middle", wrapText: true };
        const field = Object.keys(fieldColumn).find(
          (name) => fieldColumn[name] === column,
        );
        if (field) applyTaskTextColor(task, field, cell);
      });
    });
    sheet.getColumn(6).numFmt = "yyyy/m/d";
    sheet.getColumn(7).numFmt = "yyyy/m/d";
    sheet.autoFilter = "A3:J3";

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `核心项目待办事项_${formatDate(new Date()).replaceAll("/", "-")}.xlsx`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已导出 ${pending.length} 项待办`);
  }

  function renderProjectPage(project, preserveScroll = false) {
    const allTasks = getTasks(project);
    const hiddenCompletedCount = state.hideCompleted
      ? allTasks.filter((task) => task.status === "Closed").length
      : 0;
    const tasks = state.hideCompleted
      ? allTasks.filter((task) => task.status !== "Closed")
      : allTasks;
    const taskTable = taskTableMarkup(project, tasks, hiddenCompletedCount);
    const startWeek = projectStartWeek(project);
    const dueWeek = projectDueWeek(project);
    const taskOwner = project.manager || project.npi || "待指定";
    const counts = taskStatusCounts(allTasks);
    const nuddPreview = summarizeText(project.nudd, 68);
    const previousScroll = preserveScroll
      ? document.querySelector(".task-table-scroll")?.scrollLeft || 0
      : 0;

    document.title = `${project.name} | 核心项目会议`;
    app.innerHTML = `
      <section class="timeline-page">
        <nav class="breadcrumb" aria-label="面包屑">
          <a href="#/">${icons.back}全部项目</a>
          <span>/</span>
          <span>${escapeHTML(departmentLabel(project.department))}</span>
        </nav>

        <header class="project-hero">
          <div class="project-hero-main">
            <div class="hero-title-row">
              <h1>${escapeHTML(project.name)}</h1>
              <div class="hero-kicker">
                <span class="dept-label ${escapeHTML(project.department)}">${escapeHTML(project.departmentName)}</span>
                ${
                  project.department === "indoor" && project.category
                    ? `<span class="category-tag ${project.category === "智能" ? "smart" : "regular"}">${escapeHTML(project.category)}</span>`
                    : ""
                }
                <span class="hero-kicker-text">${escapeHTML(project.projectNo)}</span>
                <span class="level-tag">${escapeHTML(project.level || "未分级")}</span>
                ${projectStatusMarkup(project.status)}
                ${project.dueEstimated ? '<span class="estimated-tag">日期待确认</span>' : ""}
              </div>
            </div>
            <div class="hero-subline">
              <div class="hero-meta">
                <span><span class="meta-icon">${icons.folder}</span>${escapeHTML(project.group || "开发处待定")}</span>
                <span><span class="meta-icon">${icons.user}</span>${escapeHTML(taskOwner)}，项目主管</span>
                <span><span class="meta-icon">${icons.target}</span>${escapeHTML(project.customer || "客户待定")} · ${escapeHTML(project.stage || "阶段待定")}</span>
                <span><span class="meta-icon">${icons.user}</span>NPI ${escapeHTML(project.npi || "待指定")}</span>
              </div>
            </div>
          </div>
          <div class="hero-actions">
            <button class="button button-primary" id="add-task" type="button">
              ${icons.plus}新增任务
            </button>
          </div>
          <button class="nudd-strip" id="show-nudd" type="button" aria-label="查看项目 NUDD 详情">
            <span class="nudd-label">NUDD</span>
            <span class="nudd-preview">${escapeHTML(nuddPreview || "原表暂未记录 NUDD，可继续补充任务记录。")}</span>
            <span class="nudd-action">查看</span>
          </button>
        </header>

        <div class="project-summary-strip" aria-label="项目计划摘要">
          <div class="summary-item">
            <span class="summary-label">立项 WK</span>
            <span class="summary-value">${escapeHTML(formatWeek(startWeek))}<small>${escapeHTML(formatDate(project.startDate))}</small></span>
          </div>
          <div class="summary-item">
            <span class="summary-label">承诺 WK</span>
            <span class="summary-value">${escapeHTML(formatWeek(dueWeek))}<small>${escapeHTML(formatDate(project.dueDate))}</small></span>
          </div>
          <div class="summary-item">
            <span class="summary-label">剩余管控时间</span>
            <span class="summary-value ${projectDueDays(project) < 0 ? "is-overdue" : ""}">
              ${formatRemainingControlTime(project)}
              <small>截至 ${escapeHTML(formatDate(project.dueDate))}</small>
            </span>
          </div>
          <div class="summary-item">
            <span class="summary-label">任务数量</span>
            <span class="summary-value" id="task-count">${allTasks.length} 项<small>${counts.open} 进行中 / ${counts.closed} 完成${hiddenCompletedCount ? ` · 已隐藏 ${hiddenCompletedCount}` : ""}</small></span>
          </div>
        </div>

        <section class="timeline-card task-table-card" aria-labelledby="timeline-heading">
          <div class="timeline-toolbar">
            <div>
              <h2 id="timeline-heading">会议任务</h2>
              <div class="status-legend">${statusLegendMarkup(allTasks)}</div>
            </div>
            <div class="timeline-toolbar-actions">
              <input id="excel-import-input" type="file" accept=".xlsx,.xls" hidden />
              <button class="button" id="import-excel" type="button">
                ${icons.upload}<span>导入 Excel</span>
              </button>
              <button class="button" id="export-excel" type="button">
                ${icons.download}<span>导出 Excel</span>
              </button>
              <label class="completed-filter">
                <input id="toggle-completed" type="checkbox" ${state.hideCompleted ? "checked" : ""} />
                <span>隐藏已完成</span>
              </label>
              <button class="button" id="timeline-add-task" type="button">
                ${icons.plus}<span>新增任务</span>
              </button>
            </div>
          </div>
          <div class="task-table-scroll" tabindex="0" aria-label="${escapeHTML(project.name)} 会议任务表">
            ${taskTable}
          </div>
          <footer class="timeline-footnote">
            <span>任务内容按原会议任务表展示。要求完成时间直接取表格日期，未填写时显示为“—”。</span>
            <span class="timeline-legend">点击任务行可直接在表格内修改内容。</span>
          </footer>
        </section>

        ${
          project.dueEstimated
            ? `<div class="estimated-note">${icons.warning}<span>${escapeHTML(project.scheduleNote || "原表未提供完整承诺日期，当前初始计划使用了预估日期。")} 可编辑任务后按实际节点调整。</span></div>`
            : ""
        }
        ${
          project.scheduleNote && !project.dueEstimated
            ? `<div class="estimated-note">${icons.warning}<span>${escapeHTML(project.scheduleNote)}</span></div>`
            : ""
        }
      </section>`;

    const scroller = document.querySelector(".task-table-scroll");
    if (scroller && previousScroll) scroller.scrollLeft = previousScroll;
  }

  function renderProjectById(projectId) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) {
      renderNotFound();
      return;
    }
    renderProjectPage(project);
  }

  function currentProject() {
    const match = /^#\/project\/([^/?#]+)/.exec(window.location.hash);
    if (!match) return null;
    return projects.find((project) => project.id === decodeURIComponent(match[1]));
  }

  function route() {
    closeDrawer(true);
    const project = currentProject();
    if (project) {
      renderProjectPage(project);
      const query = new URLSearchParams(window.location.hash.split("?")[1] || "");
      const taskId = query.get("task");
      if (taskId) {
        requestAnimationFrame(() => beginInlineTaskEdit(project, taskId));
      }
    } else if (/^#\/project\//.test(window.location.hash)) {
      renderNotFound();
    } else {
      renderProjectsPage();
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  async function refreshSharedStore() {
    if (
      !sharedTaskStore &&
      /^https?:$/.test(window.location.protocol) &&
      !sharedSaveInFlight &&
      !document.querySelector(".task-inline-editor") &&
      !document.querySelector(".drawer-backdrop")
    ) {
      await initializeSharedStore();
      const project = currentProject();
      if (project) renderProjectPage(project, true);
      else renderProjectsPage();
      return;
    }
    if (
      !sharedTaskStore ||
      sharedSaveInFlight ||
      Object.keys(sharedQueuedChanges).length ||
      document.querySelector(".task-inline-editor") ||
      document.querySelector(".drawer-backdrop")
    ) {
      return;
    }
    try {
      let payload;
      if (sharedMode === "github" || sharedMode === "github-read") {
        payload = await readGithubSharedState();
      } else {
        const response = await fetch(SHARED_API, { cache: "no-store" });
        if (!response.ok) return;
        payload = await response.json();
      }
      const nextVersion = Number(payload.version || 0);
      const isGithubMode =
        sharedMode === "github" || sharedMode === "github-read";
      pendingTaskStore = loadPendingTaskStore();
      const hasPendingChanges = Object.keys(pendingTaskStore).length > 0;
      if (nextVersion <= sharedVersion && !hasPendingChanges) return;
      sharedTaskStore = isGithubMode
        ? mergePendingProjectsIntoStore(payload.store || {})
        : payload.store || {};
      sharedVersion = nextVersion;
      if (sharedMode === "github" && hasPendingChanges) {
        queuePendingSharedChanges();
        await flushSharedSave();
      } else {
        setPersistenceStatus(
          hasPendingChanges ? "本机修改待连接同步" : "已同步最新数据",
          hasPendingChanges ? "local" : "online",
        );
      }
      const project = currentProject();
      if (project) {
        renderProjectPage(project, true);
      } else {
        renderProjectsPage();
      }
    } catch {
      setPersistenceStatus("连接中断", "offline");
    }
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    toastElement.textContent = message;
    toastElement.classList.add("is-visible");
    toastTimer = setTimeout(() => {
      toastElement.classList.remove("is-visible");
    }, 2400);
  }

  function withLocalSaveNotice(message) {
    return ["github-read", "offline"].includes(sharedMode)
      ? `${message}，已保存到本机，连接共享后自动同步`
      : message;
  }

  function defaultEditorTask(project) {
    const todayWeek = dateToWeek(new Date());
    const projectStart = projectStartWeek(project);
    const projectDue = projectDueWeek(project);
    const start =
      compareWeeks(todayWeek, projectStart) >= 0 &&
      compareWeeks(todayWeek, projectDue) <= 0
        ? todayWeek
        : projectStart;
    return {
      id: null,
      name: "",
      owner: project.npi || project.manager || "",
      startWeek: start,
      endWeek: addWeeks(start, 1),
      status: "Open",
      color: statusColor("Open"),
      detail: "",
      nudd: project.nudd,
    };
  }

  function openNuddPanel(project) {
    clearTimeout(drawerCloseTimer);
    const sources = [
      ...new Set(project.tasks.map((task) => task.sourceSheet).filter(Boolean)),
    ];
    document.body.style.overflow = "hidden";
    drawerRoot.innerHTML = `
      <div class="drawer-backdrop" id="nudd-backdrop">
        <aside class="task-drawer" role="dialog" aria-modal="true" aria-labelledby="nudd-title">
          <header class="drawer-header">
            <div>
              <div class="drawer-eyebrow">PROJECT NUDD</div>
              <h2 id="nudd-title">项目 NUDD 说明</h2>
            </div>
            <button class="icon-button" id="close-nudd-drawer" type="button" aria-label="关闭">
              ${icons.close}
            </button>
          </header>
          <div class="drawer-body">
            <div class="nudd-project-name">${escapeHTML(project.name)}</div>
            <div class="nudd-document">${escapeHTML(project.nudd || "原表暂未记录该项目的 NUDD。可从会议任务表中补充后重新生成页面。")}</div>
            <div class="nudd-source">
              <span>来源</span>
              <strong>${escapeHTML(sources.join("、") || "项目清单")}</strong>
            </div>
          </div>
          <footer class="drawer-footer source-footer">
            <span>NUDD 表示 New、Unique、Different、Difficult，用以记录项目的新变化与难点。</span>
            <button class="button button-primary" id="nudd-done" type="button">关闭</button>
          </footer>
        </aside>
      </div>`;

    requestAnimationFrame(() => {
      drawerRoot.querySelector("#nudd-backdrop")?.classList.add("is-open");
    });
    drawerRoot.querySelector("#close-nudd-drawer").addEventListener("click", closeDrawer);
    drawerRoot.querySelector("#nudd-done").addEventListener("click", closeDrawer);
    drawerRoot.querySelector("#nudd-backdrop").addEventListener("click", (event) => {
      if (event.target.id === "nudd-backdrop") closeDrawer();
    });
  }

  function openTaskEditor(project, taskId = null) {
    clearTimeout(drawerCloseTimer);
    const tasks = getTasks(project);
    const task = taskId
      ? tasks.find((item) => item.id === taskId)
      : defaultEditorTask(project);
    if (!task) return;
    state.editingTaskId = task.id;
    const isEditing = Boolean(task.id);
    document.body.style.overflow = "hidden";
    drawerRoot.innerHTML = `
      <div class="drawer-backdrop" id="task-backdrop">
        <aside class="task-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
          <header class="drawer-header">
            <div>
              <div class="drawer-eyebrow">${isEditing ? "EDIT TASK" : "NEW TASK"}</div>
              <h2 id="drawer-title">${isEditing ? "编辑任务" : "新增任务"}</h2>
            </div>
            <button class="icon-button" id="close-task-drawer" type="button" aria-label="关闭">
              ${icons.close}
            </button>
          </header>
          <form id="task-form">
            <div class="drawer-body">
              <div class="form-field">
                <label for="task-name">任务名称</label>
                <input id="task-name" name="name" type="text" maxlength="80" required placeholder="例如：方案设计与评审" />
              </div>
              <div class="form-field">
                <label for="task-owner">负责人</label>
                <input id="task-owner" name="owner" type="text" maxlength="40" required placeholder="填写负责人" />
              </div>
              <div class="form-field">
                <label for="task-status">任务状态</label>
                <select id="task-status" name="status">
                  <option value="Open">进行中</option>
                  <option value="Closed">已完成</option>
                  <option value="Custom">自定义</option>
                </select>
              </div>
              <div class="form-field">
                <label for="task-start">
                  开始 WK
                  <span class="field-hint">按实际年份</span>
                </label>
                <input id="task-start" name="startWeek" type="week" required />
              </div>
              <div class="form-field">
                <label for="task-end">
                  结束 WK
                  <span class="field-hint">含结束当周</span>
                </label>
                <input id="task-end" name="endWeek" type="week" required />
                <p class="field-error" id="week-error">结束 WK 不能早于开始 WK。</p>
              </div>
              <div class="week-preview">
                <span class="week-preview-bar" aria-hidden="true"></span>
                <div>
                  <strong id="preview-title">计划跨度 2 WK</strong>
                  <span id="preview-range">2026 WK 49 至 2026 WK 50</span>
                </div>
              </div>
              ${
                isEditing && (task.detail || task.sourceSheet)
                  ? `
                    <section class="source-record">
                      <div class="source-record-head">
                        <span>原始任务记录</span>
                        <small>${escapeHTML(task.sourceSheet || "本页任务")}${task.sourceRow ? ` 第 ${escapeHTML(task.sourceRow)} 行` : ""}</small>
                      </div>
                      <dl class="source-fields">
                        ${sourceFieldMarkup("提出时间", task.proposedDate ? formatDate(task.proposedDate) : "")}
                        ${sourceFieldMarkup("序号", task.sequence)}
                        ${sourceFieldMarkup("责任部门", task.department)}
                        ${sourceFieldMarkup("责任人", task.owner)}
                        ${sourceFieldMarkup("状态", statusLabel(task.status))}
                      </dl>
                      <div class="source-copy">
                        <span>改善内容</span>
                        <p>${escapeHTML(task.improvement || task.detail || "原表未提供进展描述。")}</p>
                      </div>
                      ${
                        task.acceptance
                          ? `<div class="source-copy"><span>达成标准</span><p>${escapeHTML(task.acceptance)}</p></div>`
                          : ""
                      }
                      ${
                        task.remark
                          ? `<div class="source-copy"><span>备注</span><p>${escapeHTML(task.remark)}</p></div>`
                          : ""
                      }
                      ${
                        task.endBasis
                          ? `<div class="source-basis">结束周依据：${escapeHTML(task.endBasis)}</div>`
                          : ""
                      }
                    </section>`
                  : ""
              }
            </div>
            <footer class="drawer-footer">
              <button class="button button-danger button-ghost drawer-delete" id="delete-task" type="button" ${isEditing ? "" : "hidden"}>
                ${icons.trash}删除任务
              </button>
              <button class="button" id="cancel-task" type="button">取消</button>
              <button class="button button-primary" type="submit">保存任务</button>
            </footer>
          </form>
        </aside>
      </div>`;

    const nameInput = drawerRoot.querySelector("#task-name");
    const ownerInput = drawerRoot.querySelector("#task-owner");
    const taskStatusInput = drawerRoot.querySelector("#task-status");
    const startInput = drawerRoot.querySelector("#task-start");
    const endInput = drawerRoot.querySelector("#task-end");
    nameInput.value = task.name;
    ownerInput.value = task.owner;
    taskStatusInput.value = task.status || "Open";
    startInput.value = task.startWeek;
    endInput.value = task.endWeek;
    updateWeekPreview();
    requestAnimationFrame(() => {
      drawerRoot.querySelector("#task-backdrop")?.classList.add("is-open");
      nameInput.focus();
    });

    drawerRoot.querySelector("#close-task-drawer").addEventListener("click", closeDrawer);
    drawerRoot.querySelector("#cancel-task").addEventListener("click", closeDrawer);
    drawerRoot.querySelector("#task-backdrop").addEventListener("click", (event) => {
      if (event.target.id === "task-backdrop") closeDrawer();
    });
    startInput.addEventListener("change", updateWeekPreview);
    endInput.addEventListener("change", updateWeekPreview);
    drawerRoot.querySelector("#task-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const startWeek = startInput.value;
      const endWeek = endInput.value;
      const error = drawerRoot.querySelector("#week-error");
      if (!weekKeyToParts(startWeek) || !weekKeyToParts(endWeek) || compareWeeks(endWeek, startWeek) < 0) {
        error.classList.add("is-visible");
        endInput.focus();
        return;
      }
      error.classList.remove("is-visible");
      const latestTasks = getTasks(project);
      if (isEditing) {
        const index = latestTasks.findIndex((item) => item.id === task.id);
        if (index >= 0) {
          latestTasks[index] = markChangedTaskFields(
            {
              ...latestTasks[index],
              name: nameInput.value.trim(),
              owner: ownerInput.value.trim(),
              startWeek,
              endWeek,
              status: taskStatusInput.value,
              color: statusColor(taskStatusInput.value),
            },
            latestTasks[index],
            ["name", "owner", "status"],
          );
        }
        saveTasks(project, latestTasks);
        showToast(withLocalSaveNotice("任务已更新"));
      } else {
        const newTask = {
          id: `task-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          name: nameInput.value.trim(),
          owner: ownerInput.value.trim(),
          startWeek,
          endWeek,
          status: taskStatusInput.value,
          color: statusColor(taskStatusInput.value),
          detail: "",
          nudd: project.nudd,
          redFields: [...RED_TRACKED_FIELDS],
          richText: {},
        };
        latestTasks.push(newTask);
        saveTasks(project, latestTasks);
        showToast(withLocalSaveNotice("任务已新增"));
      }
      closeDrawer(true);
      renderProjectPage(project, true);
    });

    if (isEditing) {
      drawerRoot.querySelector("#delete-task").addEventListener("click", () => {
        const latestTasks = getTasks(project);
        const confirmed = window.confirm(`确认删除“${task.name}”吗？`);
        if (!confirmed) return;
        saveTasks(
          project,
          latestTasks.filter((item) => item.id !== task.id),
        );
        closeDrawer(true);
        renderProjectPage(project, true);
        showToast("任务已删除");
      });
    }
  }

  function updateWeekPreview() {
    const startInput = drawerRoot.querySelector("#task-start");
    const endInput = drawerRoot.querySelector("#task-end");
    const previewTitle = drawerRoot.querySelector("#preview-title");
    const previewRange = drawerRoot.querySelector("#preview-range");
    const error = drawerRoot.querySelector("#week-error");
    if (!startInput?.value || !endInput?.value) return;
    const invalid = compareWeeks(endInput.value, startInput.value) < 0;
    error?.classList.toggle("is-visible", invalid);
    const duration = invalid ? 0 : weeksInclusive(startInput.value, endInput.value);
    if (previewTitle) previewTitle.textContent = invalid ? "请检查起止周" : `计划跨度 ${duration} WK`;
    if (previewRange) {
      previewRange.textContent = invalid
        ? "结束 WK 不能早于开始 WK"
        : `${formatWeek(startInput.value)} 至 ${formatWeek(endInput.value)}`;
    }
  }

  function closeDrawer(immediate = false) {
    const backdrop = drawerRoot.querySelector(".drawer-backdrop");
    if (!backdrop) {
      document.body.style.overflow = "";
      return;
    }
    backdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    clearTimeout(drawerCloseTimer);
    if (immediate) {
      drawerRoot.innerHTML = "";
      return;
    }
    drawerCloseTimer = setTimeout(() => {
      drawerRoot.innerHTML = "";
    }, 240);
  }

  function jumpToCurrentWeek() {
    const project = currentProject();
    if (!project) return;
    const tasks = getTasks(project);
    const range = buildTimelineRange(tasks, project);
    const weeks = weeksBetween(range.start, range.end);
    const index = weeks.indexOf(dateToWeek(new Date()));
    const scroller = document.querySelector(".timeline-scroll");
    if (!scroller) return;
    if (index < 0) {
      showToast("本周不在此项目的时间范围内");
      return;
    }
    const weekWidth = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--week-width"),
    ) || 58;
    const taskWidth = Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--task-width"),
    ) || 350;
    scroller.scrollTo({
      left: Math.max(0, taskWidth + index * weekWidth - scroller.clientWidth / 2),
      behavior: "smooth",
    });
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest("#connect-shared")) {
      const token = window.prompt("请输入管理员提供的 GitHub 共享编辑秘钥：");
      if (!token) return;
      try {
        window.sessionStorage.setItem(SHARED_TOKEN_SESSION_KEY, token.trim());
      } catch {
        showToast("无法保存共享秘钥");
        return;
      }
      initializeSharedStore().then(() => {
        updateShareButton();
        const project = currentProject();
        if (project) renderProjectPage(project, true);
        else renderProjectsPage();
        showToast(sharedMode === "github" ? "共享编辑已连接" : "共享秘钥验证失败");
      });
      return;
    }

    const departmentButton = event.target.closest("[data-department]");
    if (departmentButton) {
      state.department = departmentButton.dataset.department;
      renderProjectsPage();
      return;
    }

    const editButton = event.target.closest("[data-edit-task]");
    if (editButton) {
      const project = currentProject();
      if (project) beginInlineTaskEdit(project, editButton.dataset.editTask);
      return;
    }

    const inlineAction = event.target.closest("[data-inline-action]");
    if (inlineAction) {
      const project = currentProject();
      const editor = inlineAction.closest(".task-inline-editor");
      if (!project || !editor) return;
      if (inlineAction.dataset.inlineAction === "save") {
        saveInlineTask(project, editor);
      } else if (inlineAction.dataset.inlineAction === "cancel") {
        renderProjectPage(project, true);
      } else if (inlineAction.dataset.inlineAction === "delete") {
        const taskId = editor.dataset.inlineTaskId;
        const task = getTasks(project).find((item) => item.id === taskId);
        if (!task || !window.confirm(`确认删除“${task.name}”吗？`)) return;
        saveTasks(
          project,
          getTasks(project).filter((item) => item.id !== taskId),
        );
        renderProjectPage(project, true);
        showToast("任务已删除");
      }
      return;
    }

    if (event.target.closest("#show-nudd")) {
      const project = currentProject();
      if (project) openNuddPanel(project);
      return;
    }

    if (event.target.closest("#import-excel")) {
      document.querySelector("#excel-import-input")?.click();
      return;
    }

    if (event.target.closest("#export-excel")) {
      const project = currentProject();
      if (project) exportProjectExcel(project);
      return;
    }

    if (event.target.closest("#global-import-excel")) {
      document.querySelector("#global-excel-import-input")?.click();
      return;
    }

    if (event.target.closest("#global-export-excel")) {
      exportAllProjectExcel();
      return;
    }

    if (event.target.closest("#export-pending")) {
      exportPendingTasksExcel();
      return;
    }

    const todoRow = event.target.closest("[data-todo-project]");
    if (todoRow) {
      window.location.hash = `/project/${todoRow.dataset.projectId}?task=${encodeURIComponent(todoRow.dataset.taskId)}`;
      return;
    }

    if (event.target.closest("#add-task") || event.target.closest("#timeline-add-task")) {
      const project = currentProject();
      if (project) beginInlineTaskEdit(project);
      return;
    }

    if (event.target.closest("#jump-current")) {
      jumpToCurrentWeek();
    }
  });

  app.addEventListener("input", (event) => {
    if (event.target.id !== "project-search") return;
    state.search = event.target.value;
    refreshProjectRows();
  });

  app.addEventListener("change", (event) => {
    const project = currentProject();
    if (event.target.id === "excel-import-input" && project) {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) importProjectExcel(project, file);
      return;
    }
    if (event.target.id === "global-excel-import-input") {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) importAllProjectExcel(file);
      return;
    }
    if (event.target.id === "toggle-completed") {
      state.hideCompleted = event.target.checked;
      if (project) renderProjectPage(project, true);
    }
  });

  document.addEventListener("keydown", (event) => {
    const todoRow = document.activeElement?.closest?.(".todo-row");
    if (todoRow && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      window.location.hash = `/project/${todoRow.dataset.projectId}?task=${encodeURIComponent(todoRow.dataset.taskId)}`;
      return;
    }
    const taskRow = document.activeElement?.matches?.(
      ".task-table-row[data-edit-task]",
    )
      ? document.activeElement
      : null;
    if (taskRow && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      const project = currentProject();
      if (project) beginInlineTaskEdit(project, taskRow.dataset.editTask);
      return;
    }
    if (event.key === "Escape" && drawerRoot.querySelector(".drawer-backdrop")) {
      closeDrawer();
      return;
    }
    if (
      event.key === "/" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      currentProject() === null
    ) {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
      event.preventDefault();
      document.querySelector("#project-search")?.focus();
    }
  });

  window.addEventListener("hashchange", route);
  window.addEventListener("focus", refreshWeeklyProjectStatuses);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      refreshWeeklyProjectStatuses();
    }
  });
  updateProjectCount();
  async function boot() {
    setPersistenceStatus("正在连接共享数据…", "saving");
    route();
    refreshWeeklyProjectStatuses();
    try {
      await initializeSharedStore();
      const project = currentProject();
      if (project) renderProjectPage(project, true);
      else renderProjectsPage();
      if (/^https?:$/.test(window.location.protocol)) {
        window.setInterval(refreshSharedStore, 15000);
        window.setInterval(refreshWeeklyProjectStatuses, 5 * 60 * 1000);
      }
    } catch {
      setPersistenceStatus("本机浏览模式", "local");
    }
  }
  boot();
})();
