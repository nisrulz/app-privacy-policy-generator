var MOBILE_GATE_QUERY = "(max-width: 1023.98px)";
var LOCALE_CODE_PATTERN = /^[a-z]{2}(?:-[A-Za-z]{2})?$/;

var translationScopes = [];

var META_FIELDS = [
  ['meta[name="description"]', "meta.description"],
  ['meta[property="og:title"]', "meta.og.title"],
  ['meta[property="og:description"]', "meta.og.description"],
  ['meta[name="twitter:title"]', "meta.twitter.title"],
  ['meta[name="twitter:description"]', "meta.twitter.description"],
];

function currentLocaleData() {
  return window.__locale || {};
}

function translationValue(name, params) {
  if (params && Object.prototype.hasOwnProperty.call(params, name)) return params[name];
  for (var i = 0; i < translationScopes.length; i++) {
    if (Object.prototype.hasOwnProperty.call(translationScopes[i], name)) return translationScopes[i][name];
  }
  return undefined;
}

function interpolateTranslation(key, params) {
  var localeData = currentLocaleData();
  var text = localeData[key];
  if (text === undefined || text === null) return key;
  return String(text).replace(/\{\{\s*(\w+)\s*\}\}/g, function (match, name) {
    var value = translationValue(name, params);
    if (value === undefined) return match;
    return String(value);
  });
}

function translate(key, params) {
  return interpolateTranslation(key, params);
}

function updateMetaContent(selector, value) {
  if (!value) return;
  var element = document.querySelector(selector);
  if (element) element.setAttribute("content", value);
}

function applyMetaContent(locale) {
  META_FIELDS.forEach(function (field) {
    updateMetaContent(field[0], locale[field[1]]);
  });
}

function _updateMeta() {
  var locale = currentLocaleData();
  if (locale["meta.title"]) document.title = locale["meta.title"];
  applyMetaContent(locale);
}

var PERSIST_KEY = "appPrivacyPolicyState";
var STEP_KEY = "appPrivacyPolicyStep";
var PERSIST_TTL_MS = 24 * 60 * 60 * 1000;
var STRING_FIELDS = ["iOrWe", "typeOfApp", "typeOfDev", "appName", "appContact", "businessAddress",
  "euRepresentative", "devName", "companyName", "pidInfoIn", "effectiveFromDate"];
var BOOLEAN_FIELDS = ["isLocationTracked", "isAIUsed", "hasDataDeletion"];
var SIMPLE_POLICY = 1;
var NO_TRACKING_POLICY = 2;
var GDPR_POLICY = 3;
var ALLOWED_POLICY_TYPES = [SIMPLE_POLICY, NO_TRACKING_POLICY, GDPR_POLICY];
var MIN_AGE_OF_CONSENT = 13;
var MAX_AGE_OF_CONSENT = 18;
var STEPS = {
  START: 1,
  BASICS: 2,
  POLICY_DETAILS: 3,
  APP_TYPE: 4,
  DATA: 5,
  PLATFORMS: 6,
  OWNER: 7,
  SERVICES: 8,
  EXPORT: 9,
};
var LAST_STEP = STEPS.EXPORT;
var NO_TRACKING_SKIPPED_STEPS = [STEPS.DATA, STEPS.SERVICES];
var REQUIRED_STEPS = [STEPS.BASICS, STEPS.POLICY_DETAILS, STEPS.PLATFORMS, STEPS.OWNER];

function isValidAge(value) {
  return (
    Number.isInteger(Number(value)) &&
    Number(value) >= MIN_AGE_OF_CONSENT &&
    Number(value) <= MAX_AGE_OF_CONSENT
  );
}

function clearPersisted(key) {
  try {
    sessionStorage.removeItem(key);
  } catch (_) {}
}

function savePersisted(key, payload) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), payload: payload }));
  } catch (_) {}
}

function readPersisted(key) {
  var raw;
  try {
    raw = sessionStorage.getItem(key);
  } catch (_) {
    return null;
  }
  if (!raw) return null;

  var envelope;
  try {
    envelope = JSON.parse(raw);
  } catch (_) {
    clearPersisted(key);
    return null;
  }
  if (!isPersistedEnvelopeValid(envelope)) {
    clearPersisted(key);
    return null;
  }
  return envelope.payload;
}

function isPersistedEnvelopeValid(envelope) {
  if (!envelope || typeof envelope.savedAt !== "number") return false;
  return Date.now() - envelope.savedAt <= PERSIST_TTL_MS;
}

function pendingThirdPartyServiceNames(state) {
  return state.thirdPartyServices
    .filter(function (item) { return item.enabled; })
    .map(function (item) { return item.name; });
}

function persistedState(state) {
  var snapshot = {
    platforms: Object.assign({}, state.platforms),
    typeOfPolicyInt: state.typeOfPolicyInt,
    ageOfDigitalConsent: state.ageOfDigitalConsent,
    thirdPartyEnabled: pendingThirdPartyServiceNames(state),
  };
  STRING_FIELDS.forEach(function (key) {
    snapshot[key] = state[key];
  });
  BOOLEAN_FIELDS.forEach(function (key) {
    snapshot[key] = state[key];
  });
  return snapshot;
}

function restoreStringFields(state, saved) {
  STRING_FIELDS.forEach(function (key) {
    if (typeof saved[key] === "string") state[key] = saved[key];
  });
}

function restoreScalarFields(state, saved) {
  if (ALLOWED_POLICY_TYPES.includes(saved.typeOfPolicyInt)) {
    state.typeOfPolicyInt = saved.typeOfPolicyInt;
  }
  if (typeof saved.ageOfDigitalConsent === "number" && isValidAge(saved.ageOfDigitalConsent)) {
    state.ageOfDigitalConsent = saved.ageOfDigitalConsent;
  }
  BOOLEAN_FIELDS.forEach(function (key) {
    if (typeof saved[key] === "boolean") state[key] = saved[key];
  });
}

function restorePlatforms(state, savedPlatforms) {
  if (!savedPlatforms || typeof savedPlatforms !== "object") return;
  Object.keys(state.platforms).forEach(function (key) {
    if (typeof savedPlatforms[key] === "boolean") state.platforms[key] = savedPlatforms[key];
  });
}

function restoreThirdPartyServices(state, savedNames) {
  if (!Array.isArray(savedNames)) return;
  var enabled = new Set(savedNames);
  state.thirdPartyServices.forEach(function (item) {
    item.enabled = enabled.has(item.name);
  });
}

function restoreState(state) {
  var saved = readPersisted(PERSIST_KEY);
  if (!saved || typeof saved !== "object") return;

  restoreStringFields(state, saved);
  restoreScalarFields(state, saved);
  restorePlatforms(state, saved.platforms);
  restoreThirdPartyServices(state, saved.thirdPartyEnabled);
}

function watchForPersistence(state) {
  var timer = null;
  Vue.watch(
    function () { return persistedState(state); },
    function (snapshot) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        savePersisted(PERSIST_KEY, snapshot);
      }, 250);
    },
    { deep: true }
  );
}

function localizedServiceName(item, locale) {
  return item["name_" + locale] || item.name;
}

function resetApp() {
  if (!window.confirm(translate("misc.startOverConfirm"))) return;
  clearPersisted(PERSIST_KEY);
  clearPersisted(STEP_KEY);
  savePersisted(STEP_KEY, STEPS.BASICS);
  window.location.reload();
}

function useAppState() {
  var { reactive, computed } = Vue;

  var state = reactive({
    currentLocale: document.documentElement.getAttribute('lang') || 'en',
    availableLocales: window.availableLocalesJsonArray || [],
    iOrWe: "[I/We]",
    typeOfApp: "Free",
    typeOfAppTxt: "a Free",
    typeOfDev: "Individual",
    appName: "",
    appContact: "",
    businessAddress: "",
    euRepresentative: "",
    devName: "",
    companyName: "",
    devOrCompanyName: "[Developer/Company name]",
    pidInfoIn: "",
    pidInfo: "[add whatever else you collect here, e.g. users name, address, location, pictures]",
    effectiveFromDate: (function () {
      var now = new Date();
      var local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 10);
    })(),
    thirdPartyServices: window.thirdPartyServicesJsonArray || [],
    hasThirdPartyServicesSelected: true,
    showPrivacyModal: false,
    showGDPRPrivacyModal: false,
    showNoTrackingPrivacyPolicyModal: false,
    showTermsModal: false,
    showDisclaimerModal: false,
    showFaqModal: false,
    showSettingsModal: false,
    platforms: {
      Android: true,
      iOS: false,
      KaiOS: false,
      Windows: false,
      Web: false,
    },
    typeOfPolicyInt: 1,
    isLocationTracked: false,
    ageOfDigitalConsent: 16,
    isAIUsed: false,
    hasDataDeletion: false,
    thirdPartySearch: "",
    exportStatus: "",
  });

  function serviceName(item) {
    return localizedServiceName(item, state.currentLocale);
  }

  state.filteredThirdPartyServices = computed(function () {
    var query = state.thirdPartySearch.trim().toLowerCase();
    if (!query) return state.thirdPartyServicesWithPrivacyOrTerms;
    return state.thirdPartyServicesWithPrivacyOrTerms.filter(function (item) {
      return serviceName(item).toLowerCase().includes(query);
    });
  });

  function enabledServicesWithLink(linkType) {
    return state.thirdPartyServices.filter(function (item) {
      return item.enabled && item.link && item.link[linkType];
    });
  }

  function servicesWithAnyLink() {
    return state.thirdPartyServices.filter(function (item) {
      return item.link && (item.link.privacy || item.link.terms);
    });
  }

  state.enabledThirdPartyServicesWithPrivacy = computed(function () {
    return enabledServicesWithLink("privacy");
  });
  state.enabledThirdPartyServicesWithTerms = computed(function () {
    return enabledServicesWithLink("terms");
  });
  state.thirdPartyServicesWithPrivacyOrTerms = computed(servicesWithAnyLink);

  restoreState(state);
  watchForPersistence(state);

  return state;
}

function shouldSkipStep(step, state) {
  return (
    state.typeOfPolicyInt === NO_TRACKING_POLICY &&
    NO_TRACKING_SKIPPED_STEPS.indexOf(step) !== -1
  );
}

function nextVisibleStep(step, state) {
  for (var target = step; target <= LAST_STEP; target += 1) {
    if (!shouldSkipStep(target, state)) return target;
  }
  return LAST_STEP;
}

function previousVisibleStep(step, state) {
  for (var target = step; target >= STEPS.START; target -= 1) {
    if (!shouldSkipStep(target, state)) return target;
  }
  return STEPS.START;
}

function resolveVisibleStep(step, state) {
  return shouldSkipStep(step, state) ? nextVisibleStep(step, state) : step;
}

function restoredStep(state) {
  var saved = Number(readPersisted(STEP_KEY));
  if (!Number.isInteger(saved) || saved < STEPS.START || saved > LAST_STEP) return STEPS.START;
  return resolveVisibleStep(saved, state);
}

function useWizard(state) {
  var { reactive, computed } = Vue;

  var wizard = reactive({
    wizardStep: restoredStep(state),
    contentRenderType: 1,
    exportFormat: "",
    deviceType: "",
    deviceTypePlural: "",
    platformDesc: "",
    deviceIdDesc: "",
    osDesc: "",
    browserDesc: "",
  });

  wizard.canAdvance = computed(function () {
    return wizard.isStepValid(wizard.wizardStep);
  });

  wizard.isMobileApp = computed(function () {
    return state.platforms.Android || state.platforms.iOS || state.platforms.KaiOS;
  });
  wizard.isWebApp = computed(function () {
    return state.platforms.Web;
  });
  wizard.isWindowsApp = computed(function () {
    return state.platforms.Windows;
  });
  wizard.isPhoneOs = computed(function () {
    return wizard.isMobileApp;
  });
  wizard.isSimplePolicy = computed(function () {
    return state.typeOfPolicyInt === SIMPLE_POLICY;
  });
  wizard.isNoTrackingPolicy = computed(function () {
    return state.typeOfPolicyInt === NO_TRACKING_POLICY;
  });
  wizard.isGdprPolicy = computed(function () {
    return state.typeOfPolicyInt === GDPR_POLICY;
  });
  wizard.showPidInfo = computed(function () {
    return !wizard.isNoTrackingPolicy;
  });
  wizard.policyTypeHelp = computed(function () {
    if (wizard.isNoTrackingPolicy) return translate("wizard.step2.noTrackingHelp");
    if (wizard.isGdprPolicy) return translate("wizard.step2.gdprHelp");
    return translate("wizard.step2.simpleHelp");
  });
  wizard.isBusinessAddressInvalid = computed(function () {
    return wizard.isGdprPolicy && !wizard.isNonEmpty(state.businessAddress);
  });
  wizard.isEffectiveDateInvalid = computed(function () {
    return !wizard.isDateValid(state.effectiveFromDate);
  });
  wizard.isAgeInvalid = computed(function () {
    return !wizard.isAgeValid(state.ageOfDigitalConsent);
  });
  wizard.isPlatformMissing = computed(function () {
    return !hasSelectedPlatform();
  });
  wizard.isCompanyOwner = computed(function () {
    return state.typeOfDev === "Company";
  });
  wizard.isIndividualOwner = computed(function () {
    return state.typeOfDev === "Individual";
  });
  wizard.visibleSteps = computed(function () {
    var steps = [];
    for (var step = STEPS.START; step <= LAST_STEP; step++) {
      if (shouldSkipStep(step, state)) continue;
      steps.push({ n: step, key: "wizard.step" + step + ".title" });
    }
    return steps;
  });
  wizard.progress = computed(function () {
    var steps = wizard.visibleSteps;
    var index = steps.findIndex(function (item) {
      return item.n === wizard.wizardStep;
    });
    if (index === -1) return 0;
    return Math.round(((index + 1) / steps.length) * 100);
  });

  wizard.preview = function () {
    wizard.contentRenderType = 1;
  };

  wizard.nextStep = function () {
    if (!wizard.canAdvance || wizard.wizardStep >= LAST_STEP) return;
    wizard.wizardStep = nextVisibleStep(wizard.wizardStep + 1, state);
  };

  wizard.prevStep = function () {
    if (wizard.wizardStep <= STEPS.START) return;
    wizard.wizardStep = previousVisibleStep(wizard.wizardStep - 1, state);
  };

  wizard.canGoToStep = function (step) {
    var raw = Number(step);
    if (!Number.isInteger(raw) || raw < STEPS.START || raw > LAST_STEP) return false;
    var target = resolveVisibleStep(raw, state);
    if (target <= wizard.wizardStep) return true;
    if (!wizard.canAdvance) return false;
    return REQUIRED_STEPS.every(function (required) {
      return required >= target || wizard.isStepValid(required);
    });
  };

  wizard.goToStep = function (step) {
    var raw = Number(step);
    if (!wizard.canGoToStep(raw)) return;
    wizard.wizardStep = resolveVisibleStep(raw, state);
  };

  wizard.isAppOpenSource = function () {
    return state.typeOfApp === "Open Source";
  };

  wizard.generate = function () {
    if (!wizard.validateRequiredFields()) return false;
    updateDevOrCompanyName();
    updatePidInfo();
    updateAppTypeText();
    updatePlatformText();
    return true;
  };

  wizard.validateRequiredFields = function () {
    return REQUIRED_STEPS.every(function (step) {
      return wizard.isStepValid(step);
    });
  };

  wizard.isStepValid = function (step) {
    switch (step) {
      case STEPS.BASICS:
        return wizard.isNonEmpty(state.appName) && wizard.isEmailValid(state.appContact);
      case STEPS.POLICY_DETAILS:
        return isPolicyDetailsStepValid();
      case STEPS.PLATFORMS:
        return hasSelectedPlatform();
      case STEPS.OWNER:
        return isDeveloperStepValid();
      default:
        return true;
    }
  };

  function isPolicyDetailsStepValid() {
    return (
      !wizard.isBusinessAddressInvalid &&
      !wizard.isEffectiveDateInvalid &&
      !wizard.isAgeInvalid
    );
  }

  function hasSelectedPlatform() {
    return Object.values(state.platforms).some(Boolean);
  }

  function isDeveloperStepValid() {
    if (wizard.isIndividualOwner) return wizard.isNonEmpty(state.devName);
    if (wizard.isCompanyOwner) return wizard.isNonEmpty(state.companyName);
    return false;
  }

  wizard.isNonEmpty = function (value) {
    return String(value || "").trim().length > 0;
  };

  wizard.isEmailValid = function (value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  };

  wizard.isAgeValid = isValidAge;

  wizard.isDateValid = function (value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) return false;
    var date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return (
      date.getUTCFullYear() === Number(match[1]) &&
      date.getUTCMonth() === Number(match[2]) - 1 &&
      date.getUTCDate() === Number(match[3])
    );
  };

  function updateDevOrCompanyName() {
    state.devOrCompanyName =
      state.typeOfDev === "Individual" ? state.devName : state.companyName;
  }

  function updatePidInfo() {
    if (state.pidInfoIn === "") {
      state.pidInfo = ".";
      return;
    }
    state.pidInfo =
      translate("misc.pidInfoPrefix") + state.pidInfoIn + translate("misc.pidInfoSuffix");
  }

  function updateAppTypeText() {
    state.typeOfAppTxt = ["Open Source", "Ad Supported"].includes(state.typeOfApp)
      ? "an " + state.typeOfApp
      : "a " + state.typeOfApp;
  }

  function localizedPlatformWord(key) {
    var locale = currentLocaleData();
    return locale[key] || key;
  }

  function joinLocalizedList(items, sepTwo, sepLast) {
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + " " + sepTwo + " " + items[1];
    return items.slice(0, -1).join(", ") + sepLast + items[items.length - 1];
  }

  var PLATFORM_WORDS = [
    { selected: "isMobileApp", desc: "mobileDevices", one: "mobileDevice", many: "mobileDevices", variant: "mobile" },
    { selected: "isWindowsApp", desc: "windowsDevices", one: "windowsDevice", many: "windowsDevices", variant: "windows" },
    { selected: "isWebApp", desc: "webBrowsers", one: "computer", many: "computers", variant: "web" }
  ];

  function selectedPlatforms() {
    return PLATFORM_WORDS.filter(function (platform) { return wizard[platform.selected]; });
  }

  function platformWordsFor(activePlatforms, field) {
    return activePlatforms.map(function (platform) {
      return localizedPlatformWord("platform." + platform[field]);
    });
  }

  function updatePlatformText() {
    var selected = selectedPlatforms();
    var active = selected.length ? selected : [PLATFORM_WORDS[0]];

    var and = localizedPlatformWord("platform.and");
    var commaAnd = localizedPlatformWord("platform.commaAnd");
    var or = localizedPlatformWord("platform.or");

    wizard.platformDesc = joinLocalizedList(platformWordsFor(active, "desc"), and, commaAnd);
    wizard.deviceType = joinLocalizedList(platformWordsFor(active, "one"), or, ", " + or + " ");
    wizard.deviceTypePlural = joinLocalizedList(platformWordsFor(active, "many"), and, commaAnd);

    var variant = selected.length === 1 ? selected[0].variant : "mixed";
    wizard.deviceIdDesc = localizedPlatformWord("platform.deviceId." + variant);
    wizard.osDesc = localizedPlatformWord("platform.os." + variant);
    wizard.browserDesc = localizedPlatformWord("platform.browser." + variant);
  }

  wizard.checkForThirdPartyServicesEnabled = function () {
    return state.thirdPartyServices.some(function (item) { return item.enabled === true; });
  };

  wizard.tpsName = function (item) {
    return localizedServiceName(item, state.currentLocale);
  };

  Vue.watch(function () { return wizard.wizardStep; }, function (step) {
    savePersisted(STEP_KEY, step);
  });

  return wizard;
}

var exportStatusTimer = null;
var markdownLoader = null;

function useContent(state, wizard) {
  var modalReturnFocus = {};
  var modalKeydownHandlers = {};
  var MODAL_IDS = {
    showPrivacyModal: "modal-privacy-simple",
    showNoTrackingPrivacyPolicyModal: "modal-privacy-no-tracking",
    showGDPRPrivacyModal: "modal-privacy-gdpr",
    showTermsModal: "modal-terms",
    showDisclaimerModal: "modal-disclaimer",
    showFaqModal: "modal-faq",
    showSettingsModal: "modal-settings",
  };

  function toggleDocumentModal(modalFlag) {
    if (!state[modalFlag]) {
      if (!wizard.generate()) return;
      state.hasThirdPartyServicesSelected = wizard.checkForThirdPartyServicesEnabled();
      wizard.contentRenderType = 1;
    }
    toggleInfoModal(modalFlag);
  }

  function toggleInfoModal(modalFlag) {
    if (state[modalFlag]) closeModal(modalFlag);
    else openModal(modalFlag);
  }

  function syncScrollLock() {
    var isOpen = Object.keys(MODAL_IDS).some(function (flag) {
      return state[flag];
    });
    document.body.classList.toggle("has-open-modal", isOpen);
  }

  function closeOtherModals(activeModalFlag) {
    Object.keys(MODAL_IDS).forEach(function (flag) {
      if (flag !== activeModalFlag && state[flag]) closeModal(flag);
    });
  }

  function openModal(modalFlag) {
    modalReturnFocus[modalFlag] = document.activeElement;
    closeOtherModals(modalFlag);
    state[modalFlag] = true;
    syncScrollLock();
    Vue.nextTick(function () {
      var modal = document.getElementById(MODAL_IDS[modalFlag]);
      if (!modal) return;
      modalKeydownHandlers[modalFlag] = function (event) {
        handleModalKeydown(event, modalFlag, modal);
      };
      modal.addEventListener("keydown", modalKeydownHandlers[modalFlag]);
      dialogA11y.focusFirst(modal);
    });
  }

  function closeModal(modalFlag) {
    var modal = document.getElementById(MODAL_IDS[modalFlag]);
    if (modal && modalKeydownHandlers[modalFlag]) {
      modal.removeEventListener("keydown", modalKeydownHandlers[modalFlag]);
    }
    state[modalFlag] = false;
    syncScrollLock();
    delete modalKeydownHandlers[modalFlag];
    var returnFocus = modalReturnFocus[modalFlag];
    delete modalReturnFocus[modalFlag];
    Vue.nextTick(function () {
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    });
  }

  function handleModalKeydown(event, modalFlag, modal) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal(modalFlag);
      return;
    }
    dialogA11y.trapTabKey(event, modal);
  }

  function toggleNoTrackingPrivacyPolicyModalVisibility() {
    toggleDocumentModal("showNoTrackingPrivacyPolicyModal");
  }

  function togglePrivacyModalVisibility() {
    toggleDocumentModal("showPrivacyModal");
  }

  function toggleGDPRPrivacyModalVisibility() {
    toggleDocumentModal("showGDPRPrivacyModal");
  }

  function toggleTermsModalVisibility() {
    toggleDocumentModal("showTermsModal");
  }

  function toggleDisclaimerModalVisibility() {
    toggleInfoModal("showDisclaimerModal");
  }

  function toggleFaqModalVisibility() {
    toggleInfoModal("showFaqModal");
  }

  function toggleSettingsModalVisibility() {
    toggleInfoModal("showSettingsModal");
  }

  function isSafeScriptPath(path) {
    return (
      typeof path === "string" &&
      path.charAt(0) === "/" &&
      path.charAt(1) !== "/" &&
      path.indexOf("\\") === -1
    );
  }

  function markdownScriptSource() {
    var configured = document.documentElement.getAttribute("data-markdown-src");
    return isSafeScriptPath(configured) ? configured : "/js/vendor/turndown.js";
  }

  function loadMarkdownConverter() {
    if (window.TurndownService) return Promise.resolve();
    if (markdownLoader) return markdownLoader;
    markdownLoader = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = markdownScriptSource();
      script.onload = resolve;
      script.onerror = function () {
        markdownLoader = null;
        script.remove();
        reject(new Error("Markdown converter failed to load"));
      };
      document.head.appendChild(script);
    });
    return markdownLoader;
  }

  function exportBody(id) {
    return getRawHTML(getContent(id), getTitle(id));
  }

  function getHtml(id, target) {
    wizard.exportFormat = "html";
    wizard.contentRenderType = 2;
    loadInTextView(target, exportBody(id));
  }

  async function getMarkdown(id, target) {
    try {
      await loadMarkdownConverter();
      var markdown = convertHtmlToMd(exportBody(id));
      wizard.exportFormat = "markdown";
      wizard.contentRenderType = 2;
      loadInTextView(target, markdown);
    } catch (_) {
      showExportStatus("modal.status.exportFailed");
    }
  }

  function selectTextarea(textarea) {
    textarea.focus();
    textarea.select();
  }

  function copyWithSelection(textarea) {
    selectTextarea(textarea);
    try {
      return document.execCommand("copy");
    } catch (_) {
      return false;
    }
  }

  async function copyOutput(target) {
    var textarea = document.getElementById(target);
    if (!textarea) {
      showExportStatus("modal.status.copyFailed");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(textarea.value);
        showExportStatus("modal.status.copied");
        return;
      } catch (_) {}
    }
    if (copyWithSelection(textarea)) {
      showExportStatus("modal.status.copied");
      return;
    }
    showExportStatus("modal.status.copyFailed");
  }

  function showExportStatus(key) {
    clearTimeout(exportStatusTimer);
    state.exportStatus = translate(key);
    exportStatusTimer = setTimeout(function () {
      state.exportStatus = "";
    }, 2500);
  }

  function selectText(event) {
    selectTextarea(event.target);
  }

  function deployFcSimple() {
    if (typeof window.fc_deploy === "function") window.fc_deploy("privacy_simple_content");
  }

  return {
    toggleNoTrackingPrivacyPolicyModalVisibility: toggleNoTrackingPrivacyPolicyModalVisibility,
    togglePrivacyModalVisibility: togglePrivacyModalVisibility,
    toggleGDPRPrivacyModalVisibility: toggleGDPRPrivacyModalVisibility,
    toggleTermsModalVisibility: toggleTermsModalVisibility,
    toggleDisclaimerModalVisibility: toggleDisclaimerModalVisibility,
    toggleFaqModalVisibility: toggleFaqModalVisibility,
    toggleSettingsModalVisibility: toggleSettingsModalVisibility,
    getHtml: getHtml,
    getMarkdown: getMarkdown,
    copyOutput: copyOutput,
    selectText: selectText,
    deployFcSimple: deployFcSimple,
  };
}

function registerWizardComponents(app) {
  app.component("wizard-progress-row", {
    props: {
      value: { type: Number, required: true },
    },
    template: [
      '<div class="wizard-progress-row">',
      '  <button type="button" class="link-button has-text-danger" @click="resetForm()">[[ translate(\'misc.startOver\') ]]</button>',
      '  <progress class="progress is-small" :class="value === 100 ? \'is-primary\' : \'is-link\'" :value="value" max="100"></progress>',
      '</div>',
    ].join("\n"),
  });

  app.component("wizard-dock", {
    props: {
      value: { type: Number, required: true },
    },
    template: [
      '<footer class="wizard-dock">',
      '  <wizard-progress-row :value="value"></wizard-progress-row>',
      '  <div class="wizard-dock-actions"><slot></slot></div>',
      '</footer>',
    ].join("\n"),
  });

  app.component("wizard-choice-card", {
    props: {
      modelValue: { type: [String, Number], default: "" },
      value: { type: [String, Number], required: true },
    },
    emits: ["update:modelValue"],
    template: [
      '<label class="radio">',
      '  <input type="radio" :value="value" :checked="modelValue === value" @change="$emit(\'update:modelValue\', value)">',
      '  <slot></slot>',
      '</label>',
    ].join("\n"),
  });

  app.component("wizard-check-card", {
    props: {
      modelValue: { type: Boolean, default: false },
      inputId: { type: String, required: true },
    },
    emits: ["update:modelValue"],
    inheritAttrs: false,
    template: [
      '<div class="wizard-check-card">',
      '  <input :id="inputId" type="checkbox" :checked="modelValue" v-bind="$attrs" @change="$emit(\'update:modelValue\', $event.target.checked)">',
      '  <label :for="inputId"><slot></slot></label>',
      '</div>',
    ].join("\n"),
  });

  app.component("locale-select", {
    props: {
      options: { type: Array, required: true },
      current: { type: String, required: true },
    },
    emits: ["select"],
    data: function () {
      return { open: false };
    },
    computed: {
      currentOption: function () {
        var self = this;
        return (
          this.options.find(function (option) { return option.code === self.current; }) ||
          { flag: "", code: "en" }
        );
      },
    },
    methods: {
      toggle: function () {
        this.open = !this.open;
      },
      choose: function (code) {
        this.open = false;
        if (code !== this.current) this.$emit("select", code);
      },
      onDocumentClick: function (event) {
        if (!this.$el.contains(event.target)) this.open = false;
      },
    },
    mounted: function () {
      document.addEventListener("click", this.onDocumentClick);
    },
    unmounted: function () {
      document.removeEventListener("click", this.onDocumentClick);
    },
    template: [
      '<div class="locale-select" @keydown.escape="open = false">',
      '  <button type="button" class="locale-trigger" :aria-expanded="open" aria-haspopup="listbox"',
      '    :aria-label="translate(\'misc.locale\')" @click="toggle">',
      '    <span class="locale-flag">[[ currentOption.flag ]]</span>',
      '    <span class="locale-code">[[ currentOption.code.toUpperCase() ]]</span>',
      '    <span class="locale-caret" aria-hidden="true"></span>',
      '  </button>',
      '  <ul v-if="open" class="locale-menu" role="listbox">',
      '    <li v-for="loc in options" :key="loc.code">',
      '      <button type="button" role="option" class="locale-option"',
      '        :aria-selected="loc.code === current" :class="{ \'is-current\': loc.code === current }"',
      '        @click="choose(loc.code)">',
      '        <span class="locale-flag">[[ loc.flag ]]</span>',
      '        <span class="locale-code">[[ loc.code.toUpperCase() ]]</span>',
      '        <span v-if="loc.code === current" class="locale-check" aria-hidden="true"></span>',
      '      </button>',
      '    </li>',
      '  </ul>',
      '</div>',
    ].join("\n"),
  });

  app.component("wizard-side-nav", {
    props: {
      current: { type: Number, required: true },
      steps: { type: Array, required: true },
    },
    emits: ["navigate"],
    template: [
      '<aside class="wizard-side">',
      '  <div class="wizard-side-mascot">',
      '    <img src="/images/app_graphics/girl_img.png" :data-theme-logo="true" alt="">',
      '  </div>',
      '  <nav class="wizard-side-nav">',
      '    <button v-for="s in steps" :key="s.n" :data-step="s.n" type="button" class="wizard-side-item"',
      '      :class="s.n < current ? \'is-done\' : (s.n === current ? \'is-active\' : \'is-upcoming\')"',
      '      :disabled="!canGoToStep(s.n)"',
      '      @click="$emit(\'navigate\', s.n)">',
      '      <span class="wizard-side-label">[[ translate(s.key) ]]</span>',
      '      <span v-if="s.n < current" class="wizard-side-num"></span>',
      '    </button>',
      '  </nav>',
      '</aside>',
    ].join("\n"),
  });
}

var appState = useAppState();
var appWizard = useWizard(appState);
var appContent = useContent(appState, appWizard);
translationScopes = [appState, appWizard];

var ACCENT_OPTIONS = [
  { id: "blue", key: "misc.accentBlue" },
  { id: "violet", key: "misc.accentViolet" },
  { id: "teal", key: "misc.accentTeal" }
];
var currentAccent = Vue.ref(document.documentElement.getAttribute("data-accent") || "blue");

function setAccent(id) {
  themeToggle.setAccent(id);
  currentAccent.value = id;
}

var app = Vue.createApp({
  delimiters: ['[[', ']]'],
  setup: function () {
    return Object.assign({}, Vue.toRefs(appState), Vue.toRefs(appWizard), appContent, {
      accentOptions: ACCENT_OPTIONS,
      currentAccent: currentAccent,
      setAccent: setAccent
    });
  },
  mounted: function () {
    this.$nextTick(function () {
      _updateMeta();
      themeToggle.updateLogos();
    });
  },
  watch: {
    wizardStep: function () {
      this.$nextTick(function () {
        themeToggle.updateLogos();
      });
    }
  },
});

app.config.compilerOptions.delimiters = ['[[', ']]'];
registerWizardComponents(app);

app.config.globalProperties.translate = translate;
app.config.globalProperties._updateMeta = _updateMeta;
app.config.globalProperties._updateThemeLogo = themeToggle.updateLogos;
app.config.globalProperties.toggleTheme = themeToggle.toggle;
app.config.globalProperties.resetForm = resetApp;
app.config.globalProperties.canGoToStep = appWizard.canGoToStep;

function isAvailableLocale(localeCode) {
  if (!LOCALE_CODE_PATTERN.test(localeCode || "")) return false;
  return (window.availableLocalesJsonArray || []).some(function (option) {
    return option.code === localeCode;
  });
}

function localePath(localeCode) {
  if (!isAvailableLocale(localeCode)) return "";
  return localeCode === "en" ? "/" : "/" + localeCode + "/";
}

function switchLocale(localeCode) {
  var currentLocale = document.documentElement.getAttribute("lang") || "en";
  if (localeCode === currentLocale) return;
  var path = localePath(localeCode);
  if (!path) return;
  window.location.assign(path);
}

app.config.globalProperties.switchLocale = switchLocale;

var gateQuery = window.matchMedia(MOBILE_GATE_QUERY);
var appMounted = false;

themeToggle.updateLogos();

function mountAppOnce() {
  if (appMounted) return;
  app.mount("#app");
  document.getElementById("app").removeAttribute("v-cloak");
  appMounted = true;
}

if (!gateQuery.matches) mountAppOnce();

function onGateChange(event) {
  if (!event.matches) mountAppOnce();
}

if (gateQuery.addEventListener) gateQuery.addEventListener("change", onGateChange);
else gateQuery.addListener(onGateChange);
