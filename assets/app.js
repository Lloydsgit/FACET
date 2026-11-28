import { analyzeImage, loadEngine } from "./engine.js?v=17";
import { faceMapSvg } from "./visuals.js?v=17";
import { skinShelfHTML, hydrateSkinShelves } from "./products.js?v=17";
import { outfitIcon, bodyOutlineSvg } from "./lineart.js?v=17";
import {
  createAccount, login, getUser, updateAccount, saveReport, listReports,
  deleteReport, deleteAccount, exportAccount, defaultProfile,
} from "./store.js?v=17";
import {
  DISCLAIMER, FEATURES, SHAPES, PALETTES, OUTFITS, FIT, SKINCARE,
  SKIN_NOTES, HAIR_CARE, FOODS, HABITS, PLAN, IMPROVEMENTS,
  BODY_STYLE, FACE_NECKLINE, SKIN_FABRIC,
} from "./data.js?v=17";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const state = {
  photo: null,
  details: {
    age: 25,
    height: 175,
    gender: "unspecified",
    build: "average",
    skinType: "combination",
    hairType: "straight",
    facialHair: "none",
    glasses: "no",
    style: "minimal",
    goals: ["skin", "style"],
    time: 15,
  },
  result: null,
  report: null,
  busy: false,
  stream: null,
  countdown: null,
  analyzeToken: 0,
  engineReady: false,
  engineError: null,
  progressTimer: null,
  cameraToken: 0,
  user: null,
  userReports: [],
  reportRecord: null,
  reportOwner: null,
  reportOrigin: null,
  reportDelta: null,
  reportThumb: "",
  lastDetails: null,
  accountBusy: false,
};

const SESSION_KEY = "facet-session-v1";

const dom = {};

function cacheDom() {
  dom.nav = $("#nav");
  dom.landing = $("#landing");
  dom.results = $("#results");
  dom.resultsInner = $("#results-inner");
  dom.flow = $("#flow");
  dom.flowBody = $(".flow-body");
  dom.captureStep = $('[data-step="capture"]');
  dom.detailsStep = $('[data-step="details"]');
  dom.flowDots = $$("#flow-dots .dot");
  dom.flowCount = $("#flow-count");
  dom.stage = $("#stage");
  dom.cam = $("#cam");
  dom.preview = $("#preview");
  dom.camStart = $("#cam-start");
  dom.camShot = $("#cam-shot");
  dom.camRetake = $("#cam-retake");
  dom.fileInput = $("#file-input");
  dom.dropZone = $("#drop-zone");
  dom.continueCapture = $("#continue-capture");
  dom.captureHint = $("#capture-hint");
  dom.cameraStatus = $("#camera-status");
  dom.countdown = $("#countdown");
  dom.stageBadge = $("#stage-badge");
  dom.age = $("#age");
  dom.height = $("#height");
  dom.detailsForm = $("#details-form");
  dom.detailsStatus = $("#details-status");
  dom.analyzing = $("#analyzing");
  dom.analyzeCanvas = $("#analyze-canvas");
  dom.analyzeStatus = $("#analyze-status");
  dom.analyzeProgress = $("#analyze-progress");
  dom.analyzePct = $("#analyze-pct");
  dom.detailModal = $("#detail-modal");
  dom.detailBody = $("#detail-body");
  dom.toast = $("#toast");
  dom.scrollBar = $("#scroll-progress span");
  dom.navAccount = $("#nav-account");
  dom.navAvatar = $("#nav-avatar");
  dom.navAccountLabel = $("#nav-account-label");
  dom.accountOverlay = $("#account-overlay");
  dom.accountBody = $("#account-body");
  dom.shutter = $("#shutter");
  dom.printCard = $("#print-card");
}

function init() {
  cacheDom();
  const heroVideo = $("#hero-video");
  if (heroVideo) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heroVideo.removeAttribute("autoplay");
      heroVideo.pause();
    } else {
      const play = () => heroVideo.play().catch(() => {});
      play();
      document.addEventListener("pointerdown", play, { once: true });
    }
  }
  bindEvents();
  syncChips();
  initScroll();
  initReveals(document);
  initMagnetic();
  initParallax();
  updateAccountChrome();
  restoreSession();
  loadEngine()
    .then(() => { state.engineReady = true; })
    .catch((error) => {
      state.engineError = error;
      if (dom.cameraStatus) {
        dom.cameraStatus.textContent = "Landmark model unavailable; a photo-based estimate will be used.";
      }
    });
}

function bindEvents() {
  document.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    if (action) handleAction(action.dataset.action, action);
    const chip = event.target.closest(".chip");
    if (chip) toggleChip(chip);
    const tab = event.target.closest(".tab[data-phase]");
    if (tab) switchRoutine(tab);
    const feature = event.target.closest('[data-action="feature-detail"]');
    if (feature) openFeatureDetail(feature.dataset.feature);
  });

  dom.camStart.addEventListener("click", startCamera);
  dom.camShot.addEventListener("click", startCountdown);
  dom.camRetake.addEventListener("click", () => resetPhoto(true));
  dom.fileInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) handleFile(file);
    event.target.value = "";
  });

  ["dragenter", "dragover"].forEach((name) => {
    dom.dropZone.addEventListener(name, (event) => {
      event.preventDefault();
      dom.dropZone.classList.add("is-drag");
    });
  });
  ["dragleave", "drop"].forEach((name) => {
    dom.dropZone.addEventListener(name, (event) => {
      event.preventDefault();
      dom.dropZone.classList.remove("is-drag");
    });
  });
  dom.dropZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  dom.detailsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    runAnalysis();
  });

  dom.detailModal.addEventListener("click", (event) => {
    if (event.target === dom.detailModal) hideDetail();
  });
  dom.accountOverlay.addEventListener("click", (event) => {
    if (event.target === dom.accountOverlay) closeAccount();
  });
  dom.accountBody.addEventListener("submit", handleAccountSubmit);
  dom.flow.addEventListener("click", (event) => {
    if (event.target === dom.flow) closeFlow();
  });
  window.addEventListener("afterprint", clearPrintCard);
  window.addEventListener("focus", () => {
    if (document.body.classList.contains("print-card-mode")) setTimeout(clearPrintCard, 600);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!dom.detailModal.hidden) { hideDetail(); return; }
    if (!dom.accountOverlay.hidden) { closeAccount(); return; }
    if (!dom.flow.hidden && !state.busy) closeFlow();
  });

  document.addEventListener("paste", (event) => {
    if (dom.flow.hidden) return;
    const items = Array.from((event.clipboardData && event.clipboardData.items) || []);
    const item = items.find((entry) => entry.type.startsWith("image/"));
    if (item) {
      const file = item.getAsFile();
      if (file) handleFile(file);
    }
  });

  dom.resultsInner.addEventListener("change", (event) => {
    const box = event.target.closest("input[data-plan]");
    if (!box) return;
    savePlan(box.dataset.plan, box.checked);
  });

  $$(".brand").forEach((brand) => {
    brand.addEventListener("click", (event) => {
      if (!dom.results.hidden) {
        event.preventDefault();
        resetApp();
      }
    });
  });

  $$(".nav-links a, .footer-links a").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (dom.results.hidden) return;
      event.preventDefault();
      const href = link.getAttribute("href");
      resetApp();
      if (href && href.startsWith("#")) {
        setTimeout(() => {
          const target = $(href);
          if (target) target.scrollIntoView({ behavior: "smooth" });
        }, 120);
      }
    });
  });

  window.addEventListener("resize", () => {
    if (!dom.analyzing.hidden && state.photo) drawAnalyzePreview();
  }, { passive: true });
}

function handleAction(action, element) {
  switch (action) {
    case "start":
      if (!dom.results.hidden) resetApp(true);
      openFlow("capture");
      break;
    case "close-flow": closeFlow(); break;
    case "to-details": goDetails(); break;
    case "back-capture": setStep("capture"); break;
    case "close-detail": hideDetail(); break;
    case "new-scan": resetApp(true); openFlow("capture"); break;
    case "print": window.print(); break;
    case "print-card": printReportCard(currentSnapshot()); break;
    case "print-saved": printReportCard(savedSnapshot(element.dataset.reportId)); break;
    case "share": shareReport(); break;
    case "why-score": openWhyScore(); break;
    case "account": openAccount(); break;
    case "account-signup": openAccount("signup"); break;
    case "close-account": closeAccount(); break;
    case "account-scan": accountScan(); break;
    case "account-logout": logoutAccount(); break;
    case "account-delete": removeAccount(); break;
    case "account-export": exportMyData(); break;
    case "view-report": openSavedReport(element.dataset.reportId); break;
    case "delete-report": removeSavedReport(element.dataset.reportId); break;
    case "save-report": retrySaveReport(); break;
    case "shutter": startCountdown(); break;
    default: break;
  }
}

function toast(message) {
  if (!dom.toast) return;
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  requestAnimationFrame(() => dom.toast.classList.add("is-visible"));
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    dom.toast.classList.remove("is-visible");
    setTimeout(() => { dom.toast.hidden = true; }, 380);
  }, 3200);
}

/* ---------- Chips and details ---------- */

function toggleChip(chip) {
  const group = chip.closest(".chips");
  if (!group) return;
  const multi = group.dataset.multi === "true";
  const key = group.dataset.group;
  if (multi) {
    chip.classList.toggle("is-selected");
    state.details[key] = $$(".chip.is-selected", group).map((item) => item.dataset.value);
  } else {
    $$(".chip", group).forEach((item) => item.classList.remove("is-selected"));
    chip.classList.add("is-selected");
    state.details[key] = chip.dataset.value;
  }
}

function syncChips() {
  $$(".chips").forEach((group) => {
    const key = group.dataset.group;
    const value = state.details[key];
    $$(".chip", group).forEach((chip) => {
      const on = Array.isArray(value)
        ? value.includes(chip.dataset.value)
        : String(value) === chip.dataset.value;
      chip.classList.toggle("is-selected", on);
    });
  });
}

function readDetails() {
  state.details.age = Number(dom.age.value);
  state.details.height = Number(dom.height.value);
  state.details.time = Number(state.details.time) || 15;
}

function validateDetails() {
  const { age, height } = state.details;
  if (!Number.isFinite(age) || age < 13 || age > 100) {
    dom.detailsStatus.textContent = "Enter an age between 13 and 100.";
    dom.age.focus();
    return false;
  }
  if (!Number.isFinite(height) || height < 120 || height > 230) {
    dom.detailsStatus.textContent = "Enter a height between 120 and 230 cm.";
    dom.height.focus();
    return false;
  }
  if (!Array.isArray(state.details.goals) || !state.details.goals.length) {
    state.details.goals = ["skin", "style"];
    syncChips();
  }
  dom.detailsStatus.textContent = "";
  return true;
}

/* ---------- Flow ---------- */

function openFlow(step = "capture") {
  dom.flow.hidden = false;
  setStep(step);
  syncLock();
  if (step === "capture" && !state.photo) startCamera();
  setTimeout(() => {
    const focusTarget = step === "capture" ? dom.camStart : dom.age;
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }, 220);
}

function closeFlow() {
  stopCamera();
  clearCountdown();
  resetPhoto(false);
  dom.flow.hidden = true;
  setStep("capture");
  dom.detailsStatus.textContent = "";
  syncLock();
}

function setStep(step) {
  const capture = step === "capture";
  dom.captureStep.hidden = !capture;
  dom.detailsStep.hidden = capture;
  dom.captureStep.classList.toggle("is-active", capture);
  dom.detailsStep.classList.toggle("is-active", !capture);
  dom.flowDots.forEach((dot, index) => dot.classList.toggle("is-active", index === (capture ? 0 : 1)));
  dom.flowCount.textContent = capture ? "01 / 02" : "02 / 02";
  if (dom.flowBody) dom.flowBody.scrollTop = 0;
  if (!capture) stopCamera();
  syncShutter();
}

function goDetails() {
  if (!state.photo) {
    toast("Add a photo first.");
    return;
  }
  stopCamera();
  setStep("details");
  setTimeout(() => dom.age.focus({ preventScroll: true }), 180);
}

function syncLock() {
  const locked = !dom.flow.hidden || !dom.analyzing.hidden || !dom.detailModal.hidden || !dom.accountOverlay.hidden;
  document.body.classList.toggle("is-locked", locked);
}

/* ---------- Camera and upload ---------- */

async function startCamera() {
  if (state.stream) { syncShutter(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    dom.cameraStatus.textContent = "This browser does not expose a camera. Upload a photo instead.";
    return;
  }
  const secure = window.isSecureContext || ["localhost", "127.0.0.1"].includes(location.hostname);
  if (!secure) {
    dom.cameraStatus.textContent = "Camera access needs localhost or HTTPS. Upload a photo instead.";
    return;
  }
  dom.cameraStatus.textContent = "Waiting for camera permission. Allow it to take a photo, or upload instead.";
  const token = ++state.cameraToken;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    });
    if (token !== state.cameraToken || state.photo || dom.flow.hidden || !dom.captureStep.classList.contains("is-active")) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    state.stream = stream;
    dom.cam.srcObject = stream;
    await dom.cam.play().catch(() => {});
    dom.stage.classList.add("has-camera");
    dom.stage.classList.remove("has-photo");
    dom.camStart.hidden = true;
    dom.camShot.hidden = false;
    dom.camRetake.hidden = true;
    dom.stageBadge.textContent = "Live · mirrored";
    dom.cameraStatus.textContent = "Camera ready. Use the green button on the right, or the Take photo button below.";
    syncShutter();
  } catch (error) {
    if (token !== state.cameraToken || state.photo) return;
    const name = error && error.name;
    const messages = {
      NotAllowedError: "Camera permission was blocked. Allow it in the browser, or upload a photo.",
      NotFoundError: "No camera was found. Upload a photo instead.",
      NotReadableError: "The camera is busy in another app. Close it, or upload a photo.",
      OverconstrainedError: "The camera could not match the requested size. Upload a photo instead.",
    };
    dom.cameraStatus.textContent = messages[name] || "The camera could not start. Upload a photo instead.";
    syncShutter();
  }
}

function syncShutter() {
  if (!dom.shutter) return;
  const live = !dom.flow.hidden && !dom.captureStep.hidden && Boolean(state.stream) && !state.photo;
  dom.shutter.hidden = !live;
  dom.shutter.disabled = Boolean(state.countdown);
}

function stopCamera() {
  state.cameraToken += 1;
  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
  }
  if (dom.cam) dom.cam.srcObject = null;
  if (dom.stage) dom.stage.classList.remove("has-camera");
  if (dom.camStart) dom.camStart.hidden = false;
  if (dom.camShot) dom.camShot.hidden = true;
  if (dom.stageBadge && !state.photo) dom.stageBadge.textContent = "Camera off";
  syncShutter();
}

function startCountdown() {
  if (!state.stream) return;
  clearCountdown();
  let count = 3;
  dom.countdown.hidden = false;
  dom.countdown.querySelector("span").textContent = String(count);
  dom.camShot.disabled = true;
  syncShutter();
  state.countdown = setInterval(() => {
    count -= 1;
    if (count <= 0) {
      clearCountdown();
      capturePhoto();
    } else {
      const span = dom.countdown.querySelector("span");
      span.textContent = String(count);
      span.style.animation = "none";
      void span.offsetWidth;
      span.style.animation = "";
    }
  }, 900);
}

function clearCountdown() {
  if (state.countdown) {
    clearInterval(state.countdown);
    state.countdown = null;
  }
  if (dom.countdown) dom.countdown.hidden = true;
  if (dom.camShot) dom.camShot.disabled = false;
  syncShutter();
}

function capturePhoto() {
  const video = dom.cam;
  const width = video.videoWidth || 960;
  const height = video.videoHeight || 1280;
  if (!width || !height) {
    toast("The camera is not ready yet.");
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.save();
  context.translate(width, 0);
  context.scale(-1, 1);
  context.drawImage(video, 0, 0, width, height);
  context.restore();
  canvas.toBlob((blob) => {
    if (!blob) {
      toast("The photo could not be captured.");
      return;
    }
    const url = URL.createObjectURL(blob);
    loadImage(url)
      .then((image) => usePhoto(image, url, "camera"))
      .catch(() => {
        URL.revokeObjectURL(url);
        toast("The photo could not be read.");
      });
  }, "image/jpeg", 0.94);
}

function handleFile(file) {
  if (!file) return;
  if (!file.type || !file.type.startsWith("image/")) {
    toast("Choose an image file.");
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    toast("That image is over 20 MB. Choose a smaller one.");
    return;
  }
  const url = URL.createObjectURL(file);
  loadImage(url)
    .then((image) => usePhoto(image, url, file.name || "upload"))
    .catch(() => {
      URL.revokeObjectURL(url);
      toast("That image could not be read. Try a JPG or PNG.");
    });
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image load failed"));
    image.src = url;
  });
}

function usePhoto(image, url, source) {
  if (state.photo && state.photo.url && state.photo.url !== url) {
    URL.revokeObjectURL(state.photo.url);
  }
  state.photo = { img: image, url, source };
  stopCamera();
  dom.preview.src = url;
  dom.preview.hidden = false;
  dom.cam.hidden = true;
  dom.stage.classList.add("has-photo");
  dom.stage.classList.remove("has-camera");
  dom.camStart.hidden = true;
  dom.camShot.hidden = true;
  dom.camRetake.hidden = false;
  dom.stageBadge.textContent = "Photo ready";
  syncShutter();
  dom.continueCapture.disabled = false;
  dom.captureHint.textContent = "Looking good. Continue when ready.";
  dom.captureHint.classList.add("ready");
  dom.cameraStatus.textContent = "The photo stays in this tab. Nothing is uploaded.";
}

function resetPhoto(reopenCamera = false) {
  stopCamera();
  if (state.photo && state.photo.url) URL.revokeObjectURL(state.photo.url);
  state.photo = null;
  if (dom.preview) {
    dom.preview.hidden = true;
    dom.preview.removeAttribute("src");
  }
  if (dom.cam) dom.cam.hidden = false;
  if (dom.stage) dom.stage.classList.remove("has-photo", "has-camera");
  if (dom.camStart) dom.camStart.hidden = false;
  if (dom.camShot) dom.camShot.hidden = true;
  if (dom.camRetake) dom.camRetake.hidden = true;
  if (dom.continueCapture) dom.continueCapture.disabled = true;
  if (dom.captureHint) {
    dom.captureHint.textContent = "Add a photo to continue.";
    dom.captureHint.classList.remove("ready");
  }
  if (dom.stageBadge) dom.stageBadge.textContent = "Camera off";
  syncShutter();
  if (reopenCamera) startCamera();
}

/* ---------- Analysis ---------- */

function showAnalyzing() {
  dom.flow.hidden = true;
  dom.analyzing.hidden = false;
  syncLock();
  setProgress(0, "Loading the landmark model…");
  drawAnalyzePreview();
}

function hideAnalyzing() {
  if (state.progressTimer) { clearInterval(state.progressTimer); state.progressTimer = null; }
  dom.analyzing.hidden = true;
  setProgress(0, "Loading the landmark model…");
  syncLock();
}

function setProgress(value, text) {
  dom.analyzeProgress.style.width = value + "%";
  dom.analyzePct.textContent = Math.round(value) + "%";
  if (text) dom.analyzeStatus.textContent = text;
}

function startProgress() {
  const stages = [
    [0, "Loading the landmark model…"],
    [22, "Finding your face…"],
    [38, "Mapping 68 landmarks…"],
    [58, "Measuring proportions and skin…"],
    [76, "Matching style, skin and food…"],
    [90, "Writing your report…"],
  ];
  let value = 0;
  return setInterval(() => {
    value = Math.min(90, value + (value < 40 ? 5 : 2));
    setProgress(value);
    const stage = stages.filter((entry) => value >= entry[0]).pop();
    if (stage) dom.analyzeStatus.textContent = stage[1];
  }, 240);
}

function drawAnalyzePreview() {
  if (!state.photo) return;
  const canvas = dom.analyzeCanvas;
  const width = 720;
  const height = 900;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#0d0704";
  context.fillRect(0, 0, width, height);
  const image = state.photo.img;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  const dx = (width - drawWidth) / 2;
  const dy = (height - drawHeight) / 2;
  context.drawImage(image, dx, dy, drawWidth, drawHeight);
  state.analyzeTransform = { dx, dy, drawWidth, drawHeight };
}

function drawLandmarks(result) {
  if (!state.analyzeTransform || !result.landmarks || !result.landmarks.length) return;
  const canvas = dom.analyzeCanvas;
  const context = canvas.getContext("2d");
  const { dx, dy, drawWidth, drawHeight } = state.analyzeTransform;
  context.save();
  context.fillStyle = "rgba(244,238,226,0.9)";
  context.shadowColor = "rgba(192,138,114,0.9)";
  context.shadowBlur = 6;
  result.landmarks.forEach((point, index) => {
    const x = dx + point.x * drawWidth;
    const y = dy + point.y * drawHeight;
    context.beginPath();
    context.arc(x, y, index % 6 === 0 ? 2.8 : 1.8, 0, Math.PI * 2);
    context.fill();
  });
  context.restore();
}

function reopenCapture(reason) {
  resetPhoto(false);
  dom.flow.hidden = false;
  setStep("capture");
  syncLock();
  if (reason === "noface") {
    showDetail(
      '<p class="eyebrow">Try again</p><h3 id="detail-title">I could not find a clear face.</h3>' +
      '<p>The photo may be too dark, too angled, or the face may be too small. Facet needs one clear face looking toward the camera.</p>' +
      '<ul><li>Face a window, not with it behind you.</li><li>Hold the camera at eye height.</li><li>Keep your head level and your expression neutral.</li><li>Remove sunglasses and move hair off the forehead.</li></ul>' +
      '<p class="fine">You can also upload a different photo.</p>'
    );
  }
}

async function runAnalysis() {
  if (state.busy) return;
  if (!state.photo) {
    toast("Add a photo first.");
    return;
  }
  readDetails();
  if (!validateDetails()) return;

  state.busy = true;
  const token = ++state.analyzeToken;
  showAnalyzing();
  const started = performance.now();
  const timer = startProgress();
  state.progressTimer = timer;

  try {
    const result = await analyzeImage(state.photo.img, state.details);
    const remaining = Math.max(0, 2600 - (performance.now() - started));
    if (remaining) await sleep(remaining);
    if (token !== state.analyzeToken) { clearInterval(timer); state.progressTimer = null; return; }
    clearInterval(timer);
    state.progressTimer = null;

    if (!result.ok) {
      setProgress(100, "No clear face found.");
      await sleep(320);
      hideAnalyzing();
      reopenCapture(result.reason);
      return;
    }

    state.result = result;
    state.report = buildReport(result, state.details);
    state.lastDetails = { ...state.details };
    state.reportThumb = photoThumbnail(state.photo.img);
    state.reportRecord = null;
    state.reportOwner = null;
    state.reportOrigin = state.user ? state.user.id : "guest";
    state.reportDelta = null;
    drawLandmarks(result);
    if (state.user) {
      setProgress(96, "Saving to your local account…");
      try {
        await persistCurrentReport();
      } catch (error) {
        toast("The report is ready, but it could not be saved.");
      }
    }
    setProgress(100, result.usedFallback ? "Photo-based estimate ready." : "Report ready.");
    await sleep(420);
    hideAnalyzing();
    renderResults();
  } catch (error) {
    clearInterval(timer);
    state.progressTimer = null;
    hideAnalyzing();
    dom.flow.hidden = false;
    syncLock();
    showDetail(
      '<p class="eyebrow">Something went wrong</p><h3 id="detail-title">I could not finish that read.</h3>' +
      '<p>' + escapeHtml(error && error.message ? error.message : String(error)) + '</p>' +
      '<p class="fine">Try a JPG or PNG under 20 MB, or reload the page.</p>'
    );
  } finally {
    state.busy = false;
  }
}

/* ---------- Local accounts, saved reads and progress ---------- */

function readSession() {
  try { return localStorage.getItem(SESSION_KEY) || ""; } catch (error) { return ""; }
}

function saveSession(userId) {
  try { localStorage.setItem(SESSION_KEY, userId); } catch (error) { /* session only */ }
}

function clearSession() {
  try { localStorage.removeItem(SESSION_KEY); } catch (error) { /* session only */ }
}

function updateAccountChrome() {
  if (!dom.navAccount) return;
  if (state.user) {
    const initial = (state.user.displayName || state.user.username || "F").trim().charAt(0).toUpperCase() || "F";
    dom.navAvatar.textContent = initial;
    dom.navAccountLabel.textContent = state.user.displayName;
    dom.navAccount.setAttribute("aria-label", "Open " + state.user.displayName + "'s local account");
  } else {
    dom.navAvatar.textContent = "?";
    dom.navAccountLabel.textContent = "Sign in";
    dom.navAccount.setAttribute("aria-label", "Open your local account");
  }
}

function applyProfile(profile) {
  const defaults = defaultProfile();
  state.details = { ...defaults, ...(profile || {}) };
  if (state.details.gender === "nonbinary") state.details.gender = "unspecified";
  if (!Array.isArray(state.details.goals) || !state.details.goals.length) state.details.goals = defaults.goals;
  if (dom.age) dom.age.value = state.details.age;
  if (dom.height) dom.height.value = state.details.height;
  syncChips();
}

async function setCurrentUser(user) {
  state.user = user;
  saveSession(user.id);
  try { state.userReports = await listReports(user.id); } catch (error) { state.userReports = []; }
  applyProfile(user.profile);
  updateAccountChrome();
  if (!dom.accountOverlay.hidden) renderAccount();
}

async function restoreSession() {
  const userId = readSession();
  if (!userId) { updateAccountChrome(); return; }
  try {
    const user = await getUser(userId);
    if (!user) throw new Error("Session account not found");
    await setCurrentUser(user);
  } catch (error) {
    clearSession();
    state.user = null;
    state.userReports = [];
    updateAccountChrome();
  }
}

async function refreshReports() {
  if (!state.user) return;
  try {
    state.userReports = await listReports(state.user.id);
  } catch (error) {
    state.userReports = [];
  }
}

function openAccount(focusMode) {
  renderAccount();
  dom.accountOverlay.hidden = false;
  syncLock();
  if (state.user) {
    refreshReports().then(() => { if (!dom.accountOverlay.hidden) renderAccount(); });
  }
  if (focusMode === "signup") {
    setTimeout(() => {
      const field = $("#account-signup-name");
      if (field) field.focus({ preventScroll: true });
    }, 90);
  }
}

function closeAccount() {
  dom.accountOverlay.hidden = true;
  syncLock();
}

function renderAccount() {
  if (!dom.accountBody) return;
  dom.accountBody.innerHTML = state.user ? renderAccountDashboard() : renderAccountAuth();
}

function renderAccountAuth() {
  return (
    '<p class="account-lead">A local account keeps your scans, profile and plan separate from anyone else using this browser. It is not a cloud login: no email, no reset link, no server copy.</p>' +
    '<div class="account-auth">' +
      '<div class="account-panel">' +
        "<h3>Sign in</h3>" +
        "<p>Return to your saved reads and progress.</p>" +
        '<form class="account-form" data-account-form="login">' +
          '<label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="24" placeholder="yourname"></label>' +
          '<label>Password<input name="password" type="password" autocomplete="current-password" required minlength="6" placeholder="Your password"></label>' +
          '<p class="account-message" data-account-message aria-live="polite"></p>' +
          '<button class="btn btn-ink btn-wide" type="submit">Sign in</button>' +
        "</form>" +
      "</div>" +
      '<div class="account-panel" id="account-signup-panel">' +
        "<h3>Create account</h3>" +
        "<p>One account per person. Your password is salted and hashed in this browser.</p>" +
        '<form class="account-form" data-account-form="signup">' +
          '<label>Name<input id="account-signup-name" name="displayName" autocomplete="name" required minlength="2" maxlength="40" placeholder="Alex"></label>' +
          '<label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="24" placeholder="alex"></label>' +
          '<label>Password<input name="password" type="password" autocomplete="new-password" required minlength="6" placeholder="At least 6 characters"></label>' +
          '<p class="account-message" data-account-message aria-live="polite"></p>' +
          '<button class="btn btn-quiet btn-wide" type="submit">Create local account</button>' +
        "</form>" +
      "</div>" +
    "</div>" +
    '<p class="account-note">Local means local: the database lives in this browser on this device. Clearing site data removes it. Anyone with access to this unlocked browser profile can open the account, so use a device password too.</p>'
  );
}

function featureAverages(reports) {
  return FEATURES.map((feature) => {
    const values = reports
      .map((record) => (record.features || []).find((item) => item.key === feature.key))
      .map((item) => item && Number.isFinite(item.score) ? item.score : null)
      .filter((value) => value != null);
    const value = values.length ? Math.round(values.reduce((sum, number) => sum + number, 0) / values.length) : null;
    return { label: feature.label, value };
  });
}

function renderProgressChart(reports) {
  const numeric = reports.filter((record) => Number.isFinite(record.overall));
  if (numeric.length < 2) {
    return '<div class="progress-empty">Save another read to start a trend. One read is a snapshot; two make a line.</div>';
  }
  const points = numeric.slice(0, 10).reverse();
  const width = 520;
  const height = 176;
  const padX = 30;
  const padTop = 16;
  const padBottom = 28;
  const min = 40;
  const max = 100;
  const x = (index) => padX + (index * (width - padX * 2)) / (points.length - 1);
  const y = (value) => padTop + ((max - value) / (max - min)) * (height - padTop - padBottom);
  const line = points.map((record, index) => (index ? "L" : "M") + x(index).toFixed(1) + " " + y(record.overall).toFixed(1)).join(" ");
  const area = line + " L" + x(points.length - 1).toFixed(1) + " " + (height - padBottom) + " L" + x(0).toFixed(1) + " " + (height - padBottom) + " Z";
  const dots = points.map((record, index) => (
    '<circle class="dot" cx="' + x(index).toFixed(1) + '" cy="' + y(record.overall).toFixed(1) + '" r="3.2"><title>' + record.overall + "/100</title></circle>"
  )).join("");
  const first = points[0];
  const last = points[points.length - 1];
  const date = (value) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    '<svg class="progress-chart" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Score trend across saved reads">' +
      "<defs><linearGradient id=\"chartFill\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ff5a1f\" stop-opacity=\".28\"/><stop offset=\"1\" stop-color=\"#ff5a1f\" stop-opacity=\"0\"/></linearGradient></defs>" +
      '<path class="grid" d="M' + padX + " " + y(75) + "H" + (width - padX) + 'M' + padX + " " + y(50) + "H" + (width - padX) + '"/>' +
      '<text x="4" y="' + y(100) + '">100</text><text x="7" y="' + y(75) + '">75</text><text x="7" y="' + y(50) + '">50</text>' +
      '<path class="area" d="' + area + '"/>' +
      '<path class="line" d="' + line + '"/>' +
      dots +
      '<text x="' + padX + '" y="' + (height - 7) + '">' + date(first.createdAt) + "</text>" +
      '<text x="' + (width - padX) + '" y="' + (height - 7) + '" text-anchor="end">' + date(last.createdAt) + "</text>" +
    "</svg>"
  );
}

function renderAccountDashboard() {
  const reports = state.userReports || [];
  const numeric = reports.filter((record) => Number.isFinite(record.overall));
  const average = numeric.length ? Math.round(numeric.reduce((sum, record) => sum + record.overall, 0) / numeric.length) : null;
  const best = numeric.length ? Math.max(...numeric.map((record) => record.overall)) : null;
  const change = numeric.length > 1 ? numeric[0].overall - numeric[numeric.length - 1].overall : null;
  const initials = (state.user.displayName || state.user.username || "F").trim().charAt(0).toUpperCase() || "F";
  const joined = new Date(state.user.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" });
  const averages = featureAverages(reports);
  const profile = state.user.profile || defaultProfile();
  const history = reports.slice(0, 10).map((record) => {
    const thumb = record.thumb
      ? '<img class="history-thumb" src="' + record.thumb + '" alt="">'
      : '<span class="history-thumb" aria-hidden="true"></span>';
    const score = Number.isFinite(record.overall) ? record.overall : "—";
    const label = record.usedFallback ? "Photo-based estimate" : (record.label || "Saved read");
    const date = new Date(record.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    return (
      '<div class="history-item">' +
        '<button class="history-open" type="button" data-action="view-report" data-report-id="' + record.id + '">' +
          thumb +
          '<span class="history-main"><b>' + score + (Number.isFinite(record.overall) ? "/100" : "") + " · " + label + "</b><span>" + date + " · " + (record.shape || "Face read") + "</span></span>" +
        "</button>" +
        '<button class="icon-btn" type="button" data-action="delete-report" data-report-id="' + record.id + '" aria-label="Delete this saved read">×</button>' +
      "</div>"
    );
  }).join("");

  return (
    '<div class="account-signed-head">' +
      '<div class="account-identity">' +
        '<span class="account-avatar-large">' + initials + "</span>" +
        "<div><h3>" + escapeHtml(state.user.displayName) + "</h3><p>@" + escapeHtml(state.user.username) + " · joined " + joined + "</p></div>" +
      "</div>" +
      '<button class="btn btn-ink" type="button" data-action="account-scan">New scan <span aria-hidden="true">→</span></button>' +
    "</div>" +
    '<div class="account-stats">' +
      '<div class="stat-card"><span>Saved reads</span><b>' + reports.length + '</b><small>on this device</small></div>' +
      '<div class="stat-card"><span>Average</span><b>' + (average == null ? "—" : average) + '</b><small>score /100</small></div>' +
      '<div class="stat-card"><span>Best</span><b>' + (best == null ? "—" : best) + '</b><small>score /100</small></div>' +
      '<div class="stat-card"><span>Change</span><b>' + (change == null ? "—" : (change > 0 ? "+" : "") + change) + '</b><small>first to latest</small></div>' +
    "</div>" +
    '<div class="account-section-title"><h4>Your progress</h4><span>Last ' + Math.min(numeric.length, 10) + " scored reads</span></div>" +
    '<div class="progress-card">' + renderProgressChart(reports) + "</div>" +
    '<div class="account-section-title"><h4>Feature averages</h4><span>Across saved reads</span></div>' +
    '<div class="feature-averages">' + averages.map((item) => (
      '<div class="feature-average"><span>' + item.label + "</span><i style=\"--v:" + (item.value == null ? 0 : item.value) + '%"></i><b>' + (item.value == null ? "—" : item.value) + "</b></div>"
    )).join("") + "</div>" +
    '<div class="account-section-title"><h4>Saved reads</h4><span>' + reports.length + " total</span></div>" +
    '<div class="history-list">' + (history || '<p class="progress-empty">No saved reads yet. Run a scan while signed in and it will appear here.</p>') + "</div>" +
    '<div class="account-section-title"><h4>Profile defaults</h4><span>Used for new scans</span></div>' +
    '<form class="profile-form" data-account-form="profile">' +
      '<label>Name<input name="displayName" value="' + escapeHtml(state.user.displayName) + '" required minlength="2" maxlength="40"></label>' +
      '<label>Age<input name="age" type="number" min="13" max="100" value="' + Number(profile.age || 25) + '"></label>' +
      '<label>Height (cm)<input name="height" type="number" min="120" max="230" value="' + Number(profile.height || 175) + '"></label>' +
      '<p class="account-message" data-account-message aria-live="polite"></p>' +
      '<button class="btn btn-quiet" type="submit">Save profile</button>' +
    "</form>" +
    '<div class="account-actions">' +
      '<button class="btn btn-quiet" type="button" data-action="account-export">Export my data</button>' +
      '<button class="btn btn-quiet" type="button" data-action="account-logout">Log out</button>' +
      '<button class="btn btn-quiet btn-danger" type="button" data-action="account-delete">Delete account</button>' +
    "</div>" +
    '<p class="account-note">Your account, saved reads and password hash live in this browser\'s IndexedDB. Nothing is sent to a server. Clearing site data removes all of it.</p>'
  );
}

function setAccountMessage(form, message, ok = false) {
  const target = $("[data-account-message]", form);
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("ok", ok);
}

function setAccountBusy(form, busy) {
  state.accountBusy = busy;
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = busy;
}

async function handleAccountSubmit(event) {
  const form = event.target.closest("[data-account-form]");
  if (!form) return;
  event.preventDefault();
  if (state.accountBusy) return;
  const mode = form.dataset.accountForm;
  if (mode === "profile") {
    const name = form.elements.displayName.value.trim();
    const age = Number(form.elements.age.value);
    const height = Number(form.elements.height.value);
    if (name.length < 2) { setAccountMessage(form, "Use a name with at least 2 characters."); return; }
    if (!Number.isFinite(age) || age < 13 || age > 100) { setAccountMessage(form, "Age must be between 13 and 100."); return; }
    if (!Number.isFinite(height) || height < 120 || height > 230) { setAccountMessage(form, "Height must be between 120 and 230 cm."); return; }
    setAccountBusy(form, true);
    try {
      const updated = await updateAccount(state.user.id, { displayName: name, profile: { ...state.details, age, height } });
      state.user = updated;
      state.details.age = age;
      state.details.height = height;
      if (dom.age) dom.age.value = age;
      if (dom.height) dom.height.value = height;
      updateAccountChrome();
      renderAccount();
      toast("Profile saved.");
    } catch (error) {
      setAccountMessage(form, error.message || "Could not save the profile.");
    } finally {
      setAccountBusy(form, false);
    }
    return;
  }

  setAccountBusy(form, true);
  try {
    if (mode === "login") {
      const user = await login(form.elements.username.value, form.elements.password.value);
      await setCurrentUser(user);
      if (state.result && state.report) {
        try { await persistCurrentReport(); } catch (error) { /* report stays visible */ }
        renderResults();
      }
      renderAccount();
      toast("Signed in. Your saved reads are ready.");
    } else if (mode === "signup") {
      const user = await createAccount({
        displayName: form.elements.displayName.value,
        username: form.elements.username.value,
        password: form.elements.password.value,
      });
      const updated = await updateAccount(user.id, { profile: { ...state.details } });
      await setCurrentUser(updated);
      if (state.result && state.report) {
        try { await persistCurrentReport(); } catch (error) { /* report stays visible */ }
        renderResults();
      }
      renderAccount();
      toast("Local account created. This read is saved.");
    }
  } catch (error) {
    setAccountMessage(form, error.message || "That did not work. Try again.");
  } finally {
    setAccountBusy(form, false);
  }
}

function photoThumbnail(image) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 300;
    const context = canvas.getContext("2d");
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } catch (error) {
    return "";
  }
}

async function persistCurrentReport() {
  if (!state.user || !state.report || !state.result) return null;
  if (state.reportRecord && state.reportOwner === state.user.id) return state.reportRecord;
  if (state.reportRecord && state.reportOwner !== state.user.id) return null;
  if (state.reportOrigin && state.reportOrigin !== "guest" && state.reportOrigin !== state.user.id) return null;
  const details = state.lastDetails || state.details;
  const previous = state.userReports.find((record) => Number.isFinite(record.overall));
  const record = await saveReport(state.user.id, {
    overall: state.result.overall,
    label: state.report.label,
    confidence: state.result.confidence,
    shape: state.report.shape.name,
    palette: state.report.palette.name,
    paletteKey: state.report.paletteKey || null,
    paletteColors: state.report.palette.colors.map((color) => color.hex),
    skin: state.report.skin.label,
    style: state.report.styleKey,
    summary: state.report.summary,
    features: state.report.features.map((feature) => ({
      key: feature.key,
      label: feature.label,
      score: feature.score,
    })),
    improvements: state.report.improvements.slice(0, 4).map((item) => ({
      title: item.title,
      why: item.why,
      impact: item.impact,
      effort: item.effort,
    })),
    details: { ...details },
    minor: state.report.minor,
    usedFallback: state.report.usedFallback,
    thumb: state.reportThumb,
  });
  state.reportRecord = record;
  state.reportOwner = state.user.id;
  state.reportDelta = previous && Number.isFinite(record.overall) ? record.overall - previous.overall : null;
  state.userReports.unshift(record);
  try {
    const updated = await updateAccount(state.user.id, { profile: { ...details } });
    state.user = updated;
    updateAccountChrome();
  } catch (error) {
    /* A saved read is still useful if the profile patch fails. */
  }
  return record;
}

async function retrySaveReport() {
  if (!state.user) { openAccount("signup"); return; }
  if (state.reportRecord && state.reportOwner !== state.user.id) {
    toast("This read belongs to a different local account.");
    return;
  }
  if (state.reportOrigin && state.reportOrigin !== "guest" && state.reportOrigin !== state.user.id) {
    toast("Run a fresh scan to save a read to this account.");
    return;
  }
  try {
    await persistCurrentReport();
    renderResults();
    renderAccount();
    toast("Saved to your local account.");
  } catch (error) {
    toast(error.message || "Could not save this read.");
  }
}

function savedSnapshot(reportId) {
  const record = state.userReports.find((item) => item.id === reportId);
  if (!record) return null;
  return {
    name: state.user ? state.user.displayName : "Private scan",
    createdAt: record.createdAt,
    overall: record.overall,
    label: record.usedFallback ? "Photo-based estimate" : record.label,
    confidence: record.confidence,
    shape: record.shape,
    palette: record.palette,
    paletteColors: record.paletteColors || [],
    skin: record.skin,
    style: record.style,
    summary: record.summary,
    features: record.features || [],
    priorities: (record.improvements || []).map((item) => item.title || item),
    thumb: record.thumb,
    minor: record.minor,
    usedFallback: record.usedFallback,
  };
}

function currentSnapshot() {
  if (!state.report || !state.result) return null;
  return {
    name: state.user ? state.user.displayName : "Private scan",
    createdAt: Date.now(),
    overall: state.result.overall,
    label: state.report.usedFallback ? "Photo-based estimate" : state.report.label,
    confidence: state.result.confidence,
    shape: state.report.shape.name,
    palette: state.report.palette.name,
    paletteColors: state.report.palette.colors.map((color) => color.hex),
    skin: state.report.skin.label,
    style: state.report.styleKey,
    summary: state.report.summary,
    features: state.report.features.map((feature) => ({
      key: feature.key,
      label: feature.label,
      score: feature.score,
    })),
    priorities: state.report.improvements.slice(0, 4).map((item) => item.title),
    thumb: state.reportThumb,
    minor: state.report.minor,
    usedFallback: state.report.usedFallback,
  };
}

function openSavedReport(reportId) {
  const record = state.userReports.find((item) => item.id === reportId);
  if (!record) return;
  const score = Number.isFinite(record.overall) ? record.overall : "—";
  const features = (record.features || []).map((feature) => (
    '<div><span>' + feature.label + "</span><b>" + (!Number.isFinite(feature.score) ? "—" : feature.score + "/100") + "</b></div>"
  )).join("");
  const priorities = (record.improvements || []).slice(0, 4).map((item) => "<span>" + item.title + "</span>").join("");
  const thumb = record.thumb ? '<img src="' + record.thumb + '" alt="Saved scan thumbnail">' : "";
  showDetail(
    '<p class="eyebrow">Saved read · ' + new Date(record.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) + "</p>" +
    '<div class="saved-read">' +
      thumb +
      "<div>" +
        '<h3 id="detail-title">' + (record.usedFallback ? "Photo-based estimate" : record.label) + "</h3>" +
        '<div class="result-score">' + score + '<span class="outof">/ 100</span></div>' +
        '<p class="result-summary">' + record.summary + "</p>" +
        '<div class="hero-chips"><span class="chip-static">Frame <b>' + record.shape + '</b></span><span class="chip-static">Palette <b>' + record.palette + '</b></span><span class="chip-static">Skin <b>' + record.skin + '</b></span></div>' +
      "</div>" +
    "</div>" +
    '<div class="feature-list">' + features + "</div>" +
    '<p class="eyebrow" style="margin-top:18px">First moves</p><div class="mini-priorities">' + priorities + "</div>" +
    '<div class="account-actions">' +
      '<button class="btn btn-ink" data-action="print-saved" data-report-id="' + record.id + '">Print report card</button>' +
      '<button class="btn btn-quiet btn-danger" data-action="delete-report" data-report-id="' + record.id + '">Delete this read</button>' +
      '<button class="btn btn-quiet" data-action="close-detail">Close</button>' +
    "</div>" +
    '<p class="account-note">This is a saved snapshot. The original photo is not kept; only the thumbnail above and the report data are stored.</p>'
  );
}

function renderPrintCard(snapshot) {
  if (!snapshot) return "";
  const hideScore = !Number.isFinite(snapshot.overall);
  const score = hideScore ? "—" : snapshot.overall;
  const features = (snapshot.features || []).map((feature) => {
    const value = Number.isFinite(feature.score) ? feature.score : null;
    return (
      '<div class="pc-feature"><span>' + feature.label + "</span><i style=\"--v:" + (value == null ? 0 : value) + '%"></i><b>' + (value == null ? "—" : value) + "</b></div>"
    );
  }).join("");
  const priorities = (snapshot.priorities || []).map((title) => "<li><b>" + title + "</b></li>").join("");
  const swatches = (snapshot.paletteColors || []).map((hex) => '<i style="background:' + hex + '"></i>').join("");
  const date = new Date(snapshot.createdAt || Date.now()).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const chips = [
    ["Frame", snapshot.shape],
    ["Palette", snapshot.palette],
    ["Skin", snapshot.skin],
    ["Confidence", confidenceLabel(snapshot.confidence || 0)],
  ].map(([label, value]) => '<span class="pc-chip">' + label + " " + value + "</span>").join("");
  return (
    '<div class="print-card-page">' +
      '<header class="pc-head">' +
        '<div class="pc-brand"><span class="pc-mark">F</span> facet.</div>' +
        '<div class="pc-head-meta"><b>' + escapeHtml(snapshot.name || "Private scan") + "</b>" + date + "<br>Personal face report</div>" +
      "</header>" +
      '<section class="pc-hero">' +
        (snapshot.thumb ? '<img class="pc-thumb" src="' + snapshot.thumb + '" alt="">' : "") +
        "<div><h1 class=\"pc-title\">" + (snapshot.usedFallback ? "A photo-based estimate." : "Your face, in detail.") + "</h1>" +
          '<div class="pc-chips">' + chips + "</div></div>" +
        '<div class="pc-score-wrap"><div class="pc-score">' + score + (hideScore ? "" : "<small>/100</small>") + '</div><div class="pc-label">' + (snapshot.label || "Harmony index") + "</div></div>" +
      "</section>" +
      '<p class="pc-summary">' + snapshot.summary + "</p>" +
    (snapshot.minor ? '<p class="pc-minor">Under 18: this is a styling guide, not a verdict. Skip procedure-focused advice.</p>' : "") +
      '<div class="pc-grid">' +
        '<section class="pc-box"><h3>Feature read</h3>' + features + "</section>" +
        '<section class="pc-box"><h3>Where to start</h3><ul class="pc-list">' + (priorities || "<li>Use the routine and fit notes.</li>") + "</ul></section>" +
      "</div>" +
      '<div class="pc-bottom">' +
        '<section class="pc-box"><h3>Style direction</h3><p>Frame: ' + snapshot.shape + '. Palette: ' + snapshot.palette + ".</p><div class=\"pc-swatches\">" + swatches + "</div></section>" +
        '<section class="pc-box"><h3>Skin</h3><p>' + snapshot.skin + " skin. Cleanse gently, moisturise, use SPF every morning, and add one active at a time.</p></section>" +
        '<section class="pc-box pc-wide"><h3>The next 30 days</h3><div class="pc-plan">' +
          PLAN.map((week) => '<div><b>' + week.week + " · " + week.title + "</b><span>" + week.items.slice(0, 2).join(" · ") + "</span></div>").join("") +
        "</div></section>" +
      "</div>" +
      '<footer class="pc-foot"><span>Made on-device with Facet. This is a styling guide, not a medical device or a verdict on your worth.</span><span>facet.</span></footer>' +
    "</div>"
  );
}

function printReportCard(snapshot) {
  if (!snapshot || !dom.printCard) return;
  dom.printCard.innerHTML = renderPrintCard(snapshot);
  dom.printCard.hidden = false;
  document.body.classList.add("print-card-mode");
  setTimeout(() => {
    window.print();
    // Some browsers do not fire afterprint; do not leave the app hidden.
    setTimeout(clearPrintCard, 60000);
  }, 90);
}

function clearPrintCard() {
  document.body.classList.remove("print-card-mode");
  if (!dom.printCard) return;
  dom.printCard.hidden = true;
  dom.printCard.innerHTML = "";
}

async function removeSavedReport(reportId) {
  if (!state.user) return;
  if (!window.confirm("Delete this saved read? This cannot be undone.")) return;
  try {
    await deleteReport(reportId, state.user.id);
    state.userReports = state.userReports.filter((record) => record.id !== reportId);
    if (state.reportRecord && state.reportRecord.id === reportId) {
      state.reportRecord = null;
      state.reportOwner = null;
      state.reportOrigin = null;
      state.reportDelta = null;
    }
    hideDetail();
    renderAccount();
    if (!dom.results.hidden) renderResults();
    toast("Saved read deleted.");
  } catch (error) {
    toast(error.message || "Could not delete that read.");
  }
}

function logoutAccount() {
  clearSession();
  state.user = null;
  state.userReports = [];
  updateAccountChrome();
  applyProfile(defaultProfile());
  renderAccount();
  if (!dom.results.hidden) renderResults();
  toast("Logged out. Your local data is still here.");
}

async function removeAccount() {
  if (!state.user) return;
  if (!window.confirm("Delete this account and every saved read? This cannot be undone.")) return;
  try {
    await deleteAccount(state.user.id);
    clearSession();
    state.user = null;
    state.userReports = [];
    state.reportRecord = null;
    state.reportOwner = null;
    state.reportOrigin = null;
    state.reportDelta = null;
    closeAccount();
    resetApp(true);
    updateAccountChrome();
    toast("Account and saved reads deleted.");
  } catch (error) {
    toast(error.message || "Could not delete the account.");
  }
}

async function exportMyData() {
  if (!state.user) return;
  try {
    const data = await exportAccount(state.user.id);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "facet-" + state.user.username + "-data.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Account export downloaded.");
  } catch (error) {
    toast(error.message || "Could not export the account.");
  }
}

function accountScan() {
  closeAccount();
  resetApp(true);
  openFlow("capture");
}


/* ---------- Report model ---------- */

function scoreLabel(value) {
  if (value >= 90) return "Striking harmony";
  if (value >= 82) return "Strong harmony";
  if (value >= 74) return "Balanced";
  if (value >= 66) return "Distinctive";
  return "Characterful";
}

function confidenceLabel(value) {
  if (value >= 70) return "High confidence";
  if (value >= 45) return "Medium confidence";
  return "Low confidence";
}

function skinSubscores(skin) {
  if (!skin || skin.score == null) return [];
  return [
    { label: "Evenness", value: Math.round(clamp(100 - Math.max(0, (skin.uniformity || 0) - 0.13) * 260, 0, 100)) },
    { label: "Redness", value: Math.round(clamp(100 - Math.max(0, (skin.redness || 0) - 0.18) * 240, 0, 100)) },
    { label: "Texture", value: Math.round(clamp(100 - Math.max(0, (skin.texture || 0) - 0.045) * 700, 0, 100)) },
    { label: "Shine", value: Math.round(clamp(100 - Math.max(0, (skin.shine || 0) - 0.16) * 160, 0, 100)) },
  ];
}

function facialHairNote(details) {
  const notes = {
    stubble: "Keep the stubble line along the jaw and the neck clean. A fade at the sideburn sharpens the outline.",
    beard: "Keep the cheek line and neckline deliberate. A barber can set both in one visit, then you maintain the edges.",
    moustache: "Trim the top line and keep it off the lip. A little wax is enough; too much reads heavy.",
  };
  return notes[details.facialHair] || null;
}

function pickImprovements(result, details) {
  const entries = [];
  const goals = Array.isArray(details.goals) ? details.goals : [];
  const goalKeys = {
    skin: ["skin"], hair: ["hair"], fit: ["style"], posture: ["fitness"],
    sleep: ["confidence", "fitness"], sunscreen: ["skin"], brows: ["skin", "confidence"],
    jaw: ["fitness"], symmetry: ["confidence"], mouth: ["confidence"],
  };
  const push = (key, weight) => {
    if (!IMPROVEMENTS[key]) return;
    const boost = (goalKeys[key] || []).some((goal) => goals.includes(goal)) ? 14 : 0;
    entries.push({ key, weight: weight + boost, ...IMPROVEMENTS[key] });
  };
  const lowTime = Number(details.time) <= 5;
  const skinScore = result.scores.skin ?? 70;
  push("skin", 44 + (100 - skinScore) * 0.9);
  if (skinScore >= 86) {
    const skinEntry = entries.find((entry) => entry.key === "skin");
    if (skinEntry) {
      skinEntry.title = "Protect the skin you have";
      skinEntry.why = "Your skin reads clear. The job now is maintenance: sunscreen, sleep, and not over-treating it.";
      skinEntry.how = [
        "Morning: gentle cleanse, moisturiser, SPF.",
        "Night: cleanse, moisturiser. Keep actives minimal.",
        "Reapply SPF when you are outside.",
        "Change one thing at a time; more products is not better.",
      ];
    }
  }
  push("sleep", 46 + (100 - (result.scores.eyes ?? 70)) * 0.4);
  push("fit", 44);
  if (skinScore < 86) push("sunscreen", 42);
  if (result.shape !== "unknown" && details.hairType !== "bald") {
    push("hair", 38 + (100 - (result.scores.proportions ?? 70)) * 0.5);
  }
  if ((result.scores.eyes ?? 100) < 82) push("brows", 30);
  if ((result.scores.jaw ?? 100) < 80) push("jaw", 26);
  if ((result.scores.symmetry ?? 100) < 72) push("symmetry", 22);
  if ((result.scores.mouth ?? 100) < 78) push("mouth", 18);
  push("posture", 24);

  const seen = new Set();
  const sorted = entries.sort((a, b) => {
    const biasA = lowTime && a.effort === "Low" ? 8 : 0;
    const biasB = lowTime && b.effort === "Low" ? 8 : 0;
    return b.weight + biasB - (a.weight + biasA);
  });
  return sorted.filter((entry) => {
    if (seen.has(entry.key)) return false;
    seen.add(entry.key);
    return true;
  }).slice(0, 6);
}

function buildSummary(result, shape, palette, strengths, improvements, minor) {
  if (result.usedFallback) {
    return "The detailed landmark model could not run, so this is a rough photo-based estimate. Use the styling and routine sections, and retry on a device with WebGL for proportions.";
  }
  const top = strengths[0];
  const parts = [];
  if (top) parts.push(top.label + " is your strongest axis at " + top.score + "/100.");
  if (improvements && improvements[0]) {
    parts.push("The first move: " + improvements[0].title.toLowerCase() + ".");
  }
  const article = /^[aeiou]/i.test(shape.name) ? "An" : "A";
  parts.push(article + " " + shape.name.toLowerCase() + " frame and a " + palette.name.toLowerCase() + " palette give the styling a clear direction.");
  return parts.join(" ");
}

function buildReport(result, details) {
  const shapeKey = result.shape && SHAPES[result.shape] ? result.shape : "unknown";
  const shape = SHAPES[shapeKey];
  const paletteKey = PALETTES[result.undertone] ? result.undertone : "neutral";
  const palette = PALETTES[paletteKey];
  const skinKey = SKINCARE[details.skinType] ? details.skinType : "combination";
  const skin = SKINCARE[skinKey];
  const styleKey = OUTFITS[details.style] ? details.style : "minimal";
  const bodyKey = BODY_STYLE[details.build] ? details.build : "average";
  const body = BODY_STYLE[bodyKey];
  const neckline = FACE_NECKLINE[shapeKey] || FACE_NECKLINE.unknown;
  const fabric = SKIN_FABRIC[details.skinType] || SKIN_FABRIC.normal;
  const outfits = OUTFITS[styleKey].map((outfit) => {
    const pieces = [...outfit.pieces];
    if (!pieces.includes(neckline.piece)) pieces.push(neckline.piece);
    return {
      ...outfit,
      pieces,
      match: [palette.name, body.label, neckline.line, fabric.fabric],
      bodyNote: body.note,
      necklineNote: neckline.note,
      fabricNote: fabric.note,
    };
  });
  const fit = [];
  const height = Number(details.height) || 175;
  const heightTips = height < 168 ? FIT.short : height > 183 ? FIT.tall : FIT.average;
  const buildTips = FIT[details.build] || [];
  [...heightTips, ...buildTips].forEach((tip) => {
    if (!fit.includes(tip)) fit.push(tip);
  });

  const features = FEATURES.map((feature) => ({
    ...feature,
    score: result.scores[feature.key] ?? null,
  }));
  const scored = features.filter((feature) => feature.score != null);
  const strengths = [...scored].sort((a, b) => b.score - a.score).slice(0, 3);
  const focus = [...scored].sort((a, b) => a.score - b.score)[0] || null;
  const minor = Number(details.age) < 18;
  const improvements = pickImprovements(result, details);

  return {
    shape,
    shapeKey,
    palette,
    paletteKey,
    skin,
    skinKey,
    body,
    bodyKey,
    neckline,
    fabric,
    outfits,
    fit,
    features,
    strengths,
    focus,
    improvements,
    minor,
    usedFallback: Boolean(result.usedFallback),
    label: scoreLabel(result.overall),
    summary: buildSummary(result, shape, palette, strengths, improvements, minor),
    styleKey,
    hairCare: HAIR_CARE[details.hairType] || HAIR_CARE.any,
    facialHair: facialHairNote(details),
    wearsGlasses: details.glasses === "yes",
    gender: details.gender || "unspecified",
    skinSubs: skinSubscores(result.skin),
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ---------- Results rendering ---------- */

function renderResults() {
  const result = state.result;
  const report = state.report;
  dom.resultsInner.innerHTML = renderResultsHTML(result, report);
  hydrateSkinShelves(dom.resultsInner);
  dom.landing.hidden = true;
  dom.results.hidden = false;
  window.scrollTo(0, 0);
  syncLock();
  initReveals(dom.resultsInner);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      $$(".feature-bar i", dom.resultsInner).forEach((bar) => {
        bar.style.width = (bar.dataset.value || 0) + "%";
      });
      animateScore();
    });
  });
}

function renderResultsHTML(result, report) {
  return (
    renderHero(result, report) +
    renderFeatures(result, report) +
    renderImprovements(report) +
    renderStrengths(report) +
    renderStyle(report) +
    renderSkin(report) +
    renderNourish() +
    renderPlan() +
    renderDisclaimer()
  );
}

function renderHero(result, report) {
  const minor = report.minor;
  const score = '<span class="num" data-target="' + result.overall + '">0</span>';
  const confidence = confidenceLabel(result.confidence);
  const warnings = (result.warnings || []).slice(0, 3);
  const warningHtml = warnings.length
    ? '<div class="warning-box"><b>Photo notes</b>' + warnings.join(" ") + "</div>"
    : "";
  const minorNote = minor
    ? '<p class="minor-note">You are under 18. The scale is a photo-reading and styling guide, not a verdict. Use the routine, fit and colour advice; skip any procedure-focused suggestion.</p>'
    : "";
  const chips = [
    ["Frame", report.shape.name],
    ["Undertone", report.palette.name],
    ["Skin", report.skin.label],
    ["Style", report.styleKey],
  ].map(([label, value]) => '<span class="chip-static">' + label + " <b>" + value + "</b></span>").join("");
  const delta = state.reportDelta;
  const deltaHtml = Number.isFinite(delta)
    ? '<span class="delta-note">' + (delta === 0 ? "Same as your last saved read" : (delta > 0 ? "+" : "") + delta + " vs your last saved read") + "</span>"
    : "";
  let saveStrip;
  if (state.user && state.reportRecord && state.reportOwner === state.user.id) {
    saveStrip = '<div class="save-strip"><p><span class="saved-note"><i></i>Saved to @' + escapeHtml(state.user.username) + "</span> " + deltaHtml + '</p><button class="btn btn-quiet" data-action="account">Open account</button></div>';
  } else if (state.user) {
    saveStrip = '<div class="save-strip"><p>Signed in as ' + escapeHtml(state.user.displayName) + ', but this read is not saved yet.</p><button class="btn btn-quiet" data-action="save-report">Save this read</button></div>';
  } else {
    saveStrip = '<div class="save-strip"><p>Keep this read, track the score over time and print a report card.</p><button class="btn btn-quiet" data-action="account-signup">Create local account</button></div>';
  }

  return (
    '<section class="results-hero">' +
      '<figure class="portrait-card reveal">' +
        '<img src="' + state.photo.url + '" alt="The photo you analysed">' +
        '<figcaption class="portrait-meta"><span>Scan · ' + new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) + '</span><span>On-device</span></figcaption>' +
      "</figure>" +
      '<div class="score-hero reveal" style="--d:80ms">' +
        '<p class="eyebrow">Your read</p>' +
        '<div class="result-score">' + score + '<span class="outof">/ 100</span></div>' +
        '<p class="result-label">' + (report.usedFallback ? "Photo-based estimate" : report.label) + "</p>" +
        '<div class="scale-meter" aria-label="Harmony scale ' + result.overall + ' out of 100">' +
          '<div class="scale-labels"><span>1</span><span>Harmony scale</span><span>100</span></div>' +
          '<div class="scale-track"><i style="left:' + clamp(result.overall, 0, 100) + '%"></i></div>' +
        '</div>' +
        '<p class="result-summary">' + report.summary + "</p>" +
        '<div class="hero-chips">' + chips +
          '<span class="confidence' + (result.confidence < 70 ? " low" : "") + '"><i></i>' + confidence + "</span>" +
        "</div>" +
        minorNote +
        warningHtml +
        saveStrip +
        '<div class="result-actions">' +
          '<button class="btn btn-ink" data-action="new-scan">New scan</button>' +
          '<button class="btn btn-quiet" data-action="print-card">Report card</button>' +
          '<button class="btn btn-quiet" data-action="print">Full report</button>' +
          '<button class="btn btn-quiet" data-action="share">Share summary</button>' +
          '<button class="btn btn-quiet" data-action="why-score">Why this score</button>' +
        "</div>" +
      "</div>" +
    "</section>"
  );
}

function renderFeatures(result, report) {
  const cards = report.features.map((feature, index) => {
    const score = feature.score;
    const band = score == null
      ? null
      : score >= 80 ? feature.bands.high : score >= 68 ? feature.bands.mid : feature.bands.low;
    const display = score == null ? "—" : score;
    const width = score == null ? 0 : score;
    const high = score != null && score >= 80 ? " high" : "";
    return (
      '<article class="feature-card reveal" style="--d:' + index * 45 + 'ms">' +
        '<div class="feature-top">' +
          '<div><h4 class="feature-name">' + feature.label + '</h4><p class="feature-sub">' + feature.caption + "</p></div>" +
          '<div class="feature-score">' + display + '<small>' + (score == null ? "" : "/100") + "</small></div>" +
        "</div>" +
        '<div class="feature-bar"><i class="' + high.trim() + '" data-value="' + width + '"></i></div>' +
        '<p class="feature-band-title">' + (band ? band.title : "Needs a clearer photo") + "</p>" +
        '<p class="feature-body">' + (band ? band.body : "This axis could not be read from the photo. Try a straight-on shot in even light.") + "</p>" +
        '<button class="feature-link" data-action="feature-detail" data-feature="' + feature.key + '">What to do →</button>' +
      "</article>"
    );
  }).join("");

  const subs = (
    '<div class="submetrics">' +
      report.skinSubs.map((item) => (
        '<div class="submetric"><span>' + item.label + "</span><b>" + item.value + "</b></div>"
      )).join("") +
    "</div>"
  );

  const quality = result.quality || {};
  const notes = (result.warnings || []).length
    ? result.warnings.join(" ")
    : "Good light and pose. The read is reliable.";
  const percent = (value, max) => Math.round(clamp((value || 0) / max, 0, 1) * 100);
  const qualityHtml =
    '<div class="quality-card reveal">' +
      "<div><h4>Photo confidence: " + confidenceLabel(result.confidence) + "</h4><p>" + notes + "</p></div>" +
      '<div class="quality-stats">' +
        "<div><span>Light</span><b>" + percent(quality.brightness, 255) + "</b></div>" +
        "<div><span>Contrast</span><b>" + percent(quality.contrast, 80) + "</b></div>" +
        "<div><span>Focus</span><b>" + percent(quality.sharpness, 300) + "</b></div>" +
        "<div><span>Face size</span><b>" + Math.round((quality.faceRatio || 0) * 100) + "</b></div>" +
      "</div>" +
    "</div>";

  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">01 / Features</p><h3 class="r-title">The read, <em>feature by feature.</em></h3></div>' +
        '<p class="fine">Photo-based proportions, not a measure of worth. Click any feature for the full explanation.</p>' +
      "</div>" +
      '<div class="feature-visual reveal">' +
        faceMapSvg(result, report) +
        '<div class="feature-visual-copy"><p class="eyebrow">Landmark map</p><h4>' + (result.landmarkModel === "full" ? "68-point read" : "Feature read") + '</h4>' +
          '<p>Your landmarks are mapped locally. The symmetry line, eye line, cheek points and jaw are the measurements behind the numbers.</p>' +
          '<p class="fine">Model: ' + (result.landmarkModel === "full" ? "full 68-point landmarks" : "compact landmark model") + ' · Reliability ' + Math.round((result.scoreModel && result.scoreModel.reliability || 0) * 100) + '%</p></div>' +
      '</div>' +
      '<div class="feature-grid">' + cards + "</div>" +
      subs + qualityHtml +
    "</section>"
  );
}

function renderImprovements(report) {
  const cards = report.improvements.map((item, index) => (
    '<article class="improve-card reveal" style="--d:' + index * 45 + 'ms">' +
      '<span class="improve-index">0' + (index + 1) + "</span>" +
      "<div>" +
        "<h4>" + item.title + "</h4>" +
        '<div class="tags"><span class="tag impact">' + item.impact + ' impact</span><span class="tag">' + item.effort + ' effort</span><span class="tag">' + item.time + "</span></div>" +
        '<p class="improve-why">' + item.why + "</p>" +
        "<details><summary>How to do it</summary><ul>" +
          item.how.map((step) => "<li>" + step + "</li>").join("") +
        "</ul></details>" +
      "</div>" +
    "</article>"
  )).join("");

  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">02 / Priorities</p><h3 class="r-title">What to change <em>first.</em></h3></div>' +
        '<p class="fine">Ordered by impact and effort for the time you said you have.</p>' +
      "</div>" +
      '<div class="improve-grid">' + cards + "</div>" +
    "</section>"
  );
}

function renderStrengths(report) {
  const cards = report.strengths.map((feature, index) => {
    const band = feature.score >= 80 ? feature.bands.high : feature.score >= 68 ? feature.bands.mid : feature.bands.low;
    return (
      '<div class="strength-card reveal" style="--d:' + index * 60 + 'ms">' +
        '<span class="score-note">' + feature.label + " · " + feature.score + "/100</span>" +
        "<h4>" + band.title + "</h4>" +
        "<p>" + band.body + "</p>" +
      "</div>"
    );
  }).join("");

  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">03 / Strengths</p><h3 class="r-title">What already <em>works.</em></h3></div>' +
        '<p class="fine">Keep these. Do not trade a strength for a trend.</p>' +
      "</div>" +
      '<div class="strength-grid">' + cards + "</div>" +
    "</section>"
  );
}

function renderStyle(report) {
  const shape = report.shape;
  const palette = report.palette;
  const hair = shape.hair.map((item) => "<li><b>" + item.name + "</b><span>" + item.why + "</span></li>").join("");
  const glasses = shape.glasses.map((item) => "<li><b>" + item.name + "</b><span>" + item.why + "</span></li>").join("");
  const colors = palette.colors.map((color) => (
    '<span style="background:' + color.hex + '" data-name="' + color.name + '" title="' + color.name + '"></span>'
  )).join("");
  const fit = report.fit.slice(0, 4).map((tip) => "<li>" + tip + "</li>").join("");
  const outfits = report.outfits.map((outfit, index) => {
    const swatches = outfit.palette.map((colorIndex) => {
      const color = palette.colors[colorIndex] || palette.colors[0];
      return '<i style="background:' + color.hex + '" title="' + color.name + '"></i>';
    }).join("");
    return (
      '<article class="outfit-card">' +
        '<div class="outfit-card-head">' +
          '<span class="outfit-look">Look 0' + (index + 1) + "</span>" +
          '<span class="outfit-icon" aria-hidden="true">' + outfitIcon(report.styleKey, index) + "</span>" +
          '<span class="outfit-occasion">' + outfit.occasion + "</span>" +
        "</div>" +
        "<h4>" + outfit.name + "</h4>" +
        '<div class="outfit-match">' + (outfit.match || []).map((item) => "<span>" + item + "</span>").join("") + "</div>" +
        "<ul>" + outfit.pieces.map((piece) => "<li>" + piece + "</li>").join("") + "</ul>" +
        '<p class="outfit-why">' + outfit.necklineNote + " " + outfit.bodyNote + "</p>" +
        '<div class="outfit-swatches">' + swatches + "</div>" +
      "</article>"
    );
  }).join("");

  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">04 / Style</p><h3 class="r-title">Frame, palette, <em>fit.</em></h3></div>' +
        '<p class="fine">Built from your face shape, undertone, height and build.</p>' +
      "</div>" +
      '<div class="style-grid">' +
        '<div class="style-card reveal">' +
          '<p class="eyebrow">Frame</p><h4>' + shape.name + "</h4><p>" + shape.blurb + "</p>" +
          '<div class="style-list">' + hair + "</div>" +
          (report.facialHair ? '<p class="fine" style="margin-top:12px">' + report.facialHair + "</p>" : "") +
        "</div>" +
        '<div class="style-card reveal" style="--d:80ms">' +
          '<p class="eyebrow">Palette</p><h4>' + palette.name + "</h4><p>" + palette.note + "</p>" +
          '<div class="palette-row">' + colors + "</div>" +
          '<p class="palette-caption">' + palette.metals + " " + palette.contrast + "</p>" +
          '<p class="eyebrow" style="margin-top:18px">Fit notes</p>' +
          '<ul class="fit-list">' + fit + "</ul>" +
        "</div>" +
      "</div>" +
      '<div class="style-card body-card reveal" style="margin-top:16px">' +
        '<div class="body-card-head"><div><p class="eyebrow">Body & fit</p><h4>' + report.body.label + "</h4><p>" + report.body.note + "</p></div>" +
        '<div class="body-visual">' + bodyOutlineSvg(report.gender, report.bodyKey) + "</div></div>" +
        '<div class="body-match"><span>Neckline · ' + report.neckline.line + "</span><span>Fabric · " + report.fabric.fabric + "</span></div>" +
        '<p class="fine">' + report.neckline.note + " " + report.fabric.note + "</p>" +
        '<p class="fine">Avoid: ' + report.body.avoid + "</p>" +
      "</div>" +
      '<div class="style-card reveal" style="margin-top:16px">' +
        '<p class="eyebrow">Glasses & hair care</p>' +
        '<div class="style-list">' + glasses + "</div>" +
        '<p class="fine" style="margin-top:10px">' + (report.wearsGlasses
          ? "You wear glasses. Take these shapes to the optician when you next replace frames."
          : "If you try glasses, start with these shapes.") + "</p>" +
        '<p class="fine" style="margin-top:6px">' + report.hairCare + "</p>" +
      "</div>" +
      '<div class="outfit-rail reveal">' + outfits + "</div>" +
    "</section>"
  );
}

function renderRoutineHTML(skin, phase, skinKey = "combination") {
  const steps = skin[phase] || [];
  return (
    '<div class="skin-visual">' + skinShelfHTML(skinKey, skin, phase) + "</div>" +
    '<div class="routine-grid">' +
      steps.map((step, index) => (
        '<div class="routine-step"><span class="num">0' + (index + 1) + "</span><div><b>" + step.step + "</b><p>" + step.detail + "</p></div></div>"
      )).join("") +
    "</div>" +
    '<div class="focus-row"><span>Focus</span>' +
      skin.focus.map((item) => '<span class="focus-chip">' + item + "</span>").join("") +
    "</div>" +
    '<p class="fine" style="margin-top:10px">Avoid: ' + skin.avoid + "</p>"
  );
}

function renderSkin(report) {
  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">05 / Skin</p><h3 class="r-title">A routine you will <em>actually do.</em></h3></div>' +
        '<p class="fine">Simple, repeatable, and matched to your skin type.</p>' +
      "</div>" +
      '<div class="routine-wrap reveal">' +
        '<div class="routine-head">' +
          "<div><p class=\"eyebrow\">" + report.skin.label + " skin</p><h4 style=\"font-family:var(--font-display);font-size:30px;font-weight:400;line-height:1.1;margin-top:5px\">Your daily protocol</h4></div>" +
          '<div class="tabs"><button class="tab is-active" data-phase="am">Morning</button><button class="tab" data-phase="pm">Night</button></div>' +
        "</div>" +
        '<div id="routine-panel">' + renderRoutineHTML(report.skin, "am", report.skinKey) + "</div>" +
      "</div>" +
      '<ul class="skin-notes">' + SKIN_NOTES.map((note) => "<li>" + note + "</li>").join("") + "</ul>" +
    "</section>"
  );
}

function renderNourish() {
  const foods = FOODS.map((food) => (
    '<article class="food-card reveal"><span class="food-tag">' + food.tag + "</span><h4>" + food.name + "</h4><p>" + food.why + "</p></article>"
  )).join("");
  const habits = HABITS.map((habit) => (
    '<div class="habit"><i></i><div><b>' + habit.title + "</b><p>" + habit.body + "</p></div></div>"
  )).join("");
  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">06 / Nourish</p><h3 class="r-title">Food, sleep, <em>presence.</em></h3></div>' +
        '<p class="fine">No single food changes a face. The pattern does.</p>' +
      "</div>" +
      '<div class="food-grid">' + foods + "</div>" +
      '<div class="habits-grid">' + habits + "</div>" +
      '<p class="fine" style="margin-top:18px">If you have a medical condition or an eating disorder, talk to a professional before changing how you eat.</p>' +
    "</section>"
  );
}

function planStorageKey() {
  return "facet-plan-v2:" + (state.user ? state.user.id : "guest");
}

function readPlan() {
  try {
    const key = planStorageKey();
    let raw = localStorage.getItem(key);
    if (raw == null && !state.user) raw = localStorage.getItem("facet-plan-v1");
    return JSON.parse(raw || "{}") || {};
  } catch (error) {
    return {};
  }
}

function savePlan(key, checked) {
  try {
    const saved = readPlan();
    saved[key] = checked;
    localStorage.setItem(planStorageKey(), JSON.stringify(saved));
  } catch (error) {
    /* Private mode can block storage; the checklist still works for this session. */
  }
}

function renderPlan() {
  const saved = readPlan();
  const columns = PLAN.map((week, weekIndex) => {
    const items = week.items.map((item, itemIndex) => {
      const key = "w" + weekIndex + "-" + itemIndex;
      return '<label class="check"><input type="checkbox" data-plan="' + key + '"' + (saved[key] ? " checked" : "") + "><span>" + item + "</span></label>";
    }).join("");
    return '<div class="plan-col"><span>' + week.week + "</span><h4>" + week.title + "</h4>" + items + "</div>";
  }).join("");
  return (
    '<section class="r-section">' +
      '<div class="r-section-head">' +
        '<div><p class="eyebrow">07 / The next 30 days</p><h3 class="r-title">A plan, not a <em>personality.</em></h3></div>' +
        '<p class="fine">Tick what you did. The boxes are saved on this device.</p>' +
      "</div>" +
      '<div class="plan-grid">' + columns + "</div>" +
    "</section>"
  );
}

function renderDisclaimer() {
  return (
    '<div class="disclaimer">' +
      "<div><b>An honest frame</b><p>" + DISCLAIMER + "</p></div>" +
      "<div><b>Your data</b><p>The original photo stays in this tab and is not uploaded. A signed-in account can save the report and a small thumbnail locally; remove them from Account. " +
      '<button class="link-btn" data-action="new-scan">Delete the photo and start over</button>.</p></div>' +
    "</div>"
  );
}

function animateScore() {
  const element = $(".result-score .num", dom.resultsInner);
  if (!element) return;
  const target = Number(element.dataset.target) || 0;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = String(target);
    return;
  }
  const start = performance.now();
  const duration = 1200;
  const tick = (now) => {
    const progress = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = String(Math.round(target * eased));
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Detail modals ---------- */

function showDetail(html) {
  dom.detailBody.innerHTML = html;
  dom.detailModal.hidden = false;
  syncLock();
  setTimeout(() => {
    const close = $(".modal-close", dom.detailModal);
    if (close) close.focus({ preventScroll: true });
  }, 60);
}

function hideDetail() {
  dom.detailModal.hidden = true;
  dom.detailBody.innerHTML = "";
  syncLock();
}

function openFeatureDetail(key) {
  const feature = FEATURES.find((item) => item.key === key);
  if (!feature) return;
  const rawScore = state.result ? state.result.scores[key] : null;
  const score = rawScore;
  const band = rawScore == null
    ? null
    : rawScore >= 80 ? feature.bands.high : rawScore >= 68 ? feature.bands.mid : feature.bands.low;
  const extra = key === "skin"
    ? "<ul>" + SKIN_NOTES.map((note) => "<li>" + note + "</li>").join("") + "</ul>"
    : "";
  showDetail(
    '<p class="eyebrow">Feature detail</p>' +
    '<h3 id="detail-title">' + feature.label + "</h3>" +
    '<p class="fine">' + feature.caption + (score == null ? "" : " · " + score + "/100") + "</p>" +
    "<p>" + (band ? "<b>" + band.title + ".</b> " + band.body : "This feature could not be read from the photo.") + "</p>" +
    '<p><b>What to do</b><br>' + feature.action + "</p>" +
    extra
  );
}

function openWhyScore() {
  const weights = FEATURES.map((feature) => (
    "<li>" + feature.label + " · " + Math.round(feature.weight * 100) + "%</li>"
  )).join("");
  showDetail(
    '<p class="eyebrow">Method</p>' +
    '<h3 id="detail-title">Why this score</h3>' +
    "<p>Facet places 68 facial landmarks on your photo, levels the head roll, and measures the relationships between them. Skin clarity comes from tone, texture and shine sampled from the cheeks and forehead.</p>" +
    "<p>The overall number is a quality-weighted blend of eight axes:</p>" +
    "<ul>" + weights + "</ul>" +
    "<p>It is a proportion and styling guide, not an objective attractiveness test. Camera angle, lens, light and expression change the result. The confidence line tells you how much the photo supports the read.</p>" +
    '<p class="fine">No image leaves this tab. The landmark model is loaded from this site\'s own files.</p>'
  );
}

/* ---------- Share and reset ---------- */

function shareText() {
  const result = state.result;
  const report = state.report;
  const head = report.usedFallback
    ? "Facet photo-based estimate — " + result.overall + "/100 · " + report.label
    : "Facet read — " + result.overall + "/100 · " + report.label;
  const top = report.strengths.map((item) => item.label).join(", ");
  const focus = report.improvements.slice(0, 3).map((item) => item.title).join(", ");
  const minorNote = report.minor ? "\nUnder 18: this is a styling guide, not a verdict. Skip procedure-focused advice." : "";
  return head + "\n" + report.summary + "\nStrengths: " + top + "\nFirst moves: " + focus + minorNote + "\nMade on-device with Facet.";
}

async function shareReport() {
  if (!state.report) return;
  const text = shareText();
  try {
    if (navigator.share) {
      await navigator.share({ title: "My Facet read", text });
      return;
    }
    await copyText(text);
    toast("Summary copied to the clipboard.");
  } catch (error) {
    copyFallback(text);
    toast("Summary copied.");
  }
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  copyFallback(text);
}

function copyFallback(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  try { document.execCommand("copy"); } catch (error) { /* ignore */ }
  document.body.removeChild(area);
}

function resetApp(quiet = false) {
  state.analyzeToken += 1;
  if (state.progressTimer) { clearInterval(state.progressTimer); state.progressTimer = null; }
  resetPhoto(false);
  state.result = null;
  state.report = null;
  state.reportRecord = null;
  state.reportOwner = null;
  state.reportOrigin = null;
  state.reportDelta = null;
  state.reportThumb = "";
  state.lastDetails = null;
  state.busy = false;
  dom.resultsInner.innerHTML = "";
  dom.results.hidden = true;
  dom.landing.hidden = false;
  dom.flow.hidden = true;
  dom.analyzing.hidden = true;
  dom.detailModal.hidden = true;
  dom.detailBody.innerHTML = "";
  setStep("capture");
  setProgress(0, "Loading the landmark model…");
  syncLock();
  window.scrollTo(0, 0);
  initReveals(dom.landing);
  if (!quiet) toast("Photo and report cleared.");
}

/* ---------- Motion and scroll ---------- */

function initReveals(root) {
  const elements = $$(".reveal", root).filter((element) => !element.classList.contains("is-visible"));
  if (!elements.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    elements.forEach((element) => element.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  elements.forEach((element) => observer.observe(element));
}

function initScroll() {
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? window.scrollY / max : 0;
    if (dom.scrollBar) dom.scrollBar.style.transform = "scaleX(" + clamp(progress, 0, 1) + ")";
    if (dom.nav) dom.nav.classList.toggle("is-scrolled", window.scrollY > 16);
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

function initMagnetic() {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  $$(".magnetic").forEach((element) => {
    element.addEventListener("pointermove", (event) => {
      const rect = element.getBoundingClientRect();
      const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
      const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
      element.style.transform = "translate(" + clamp(dx * 9, -5, 5) + "px," + clamp(dy * 7, -4, 4) + "px)";
    });
    element.addEventListener("pointerleave", () => {
      element.style.transform = "";
    });
  });
}

function initParallax() {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const hero = $(".hero");
  const art = $("[data-parallax]");
  if (!hero || !art) return;
  hero.addEventListener("pointermove", (event) => {
    const rect = hero.getBoundingClientRect();
    const dx = (event.clientX - rect.left) / rect.width - 0.5;
    const dy = (event.clientY - rect.top) / rect.height - 0.5;
    art.style.transform = "translate3d(" + dx * 10 + "px," + dy * 12 + "px,0) rotateX(" + (-dy * 3) + "deg) rotateY(" + (dx * 4) + "deg)";
  });
  hero.addEventListener("pointerleave", () => {
    art.style.transform = "";
  });
}

function switchRoutine(tab) {
  if (!state.report) return;
  const panel = $("#routine-panel", dom.resultsInner);
  if (!panel) return;
  $$(".tab", tab.parentElement).forEach((item) => item.classList.remove("is-active"));
  tab.classList.add("is-active");
  panel.innerHTML = renderRoutineHTML(state.report.skin, tab.dataset.phase, state.report.skinKey);
  hydrateSkinShelves(panel);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  if (location.search.includes("nosw")) {
    navigator.serviceWorker.getRegistrations()
      .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
      .then(() => (window.caches ? caches.keys() : Promise.resolve([])))
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("facet-")).map((key) => caches.delete(key))))
      .catch(() => {});
  } else {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
}
