function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

var translationScopes = [];

function translationValue(name, params) {
  if (params && Object.prototype.hasOwnProperty.call(params, name)) return params[name];
  for (var i = 0; i < translationScopes.length; i++) {
    if (Object.prototype.hasOwnProperty.call(translationScopes[i], name)) return translationScopes[i][name];
  }
  return undefined;
}

function interpolateTranslation(key, params, escapeValues) {
  var localeData = window.__locale || {}
  var text = localeData[key]
  if (text === undefined || text === null) return key
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, function (match, name) {
    var value = translationValue(name, params)
    if (value === undefined) return match
    if (escapeValues) return escapeHtml(value)
    return value
  })
}

function translate(key, params) {
  return interpolateTranslation(key, params, false)
}

function translateHtml(key, params) {
  return interpolateTranslation(key, params, true)
}

function updateMetaContent(selector, value) {
  if (!value) return
  var element = document.querySelector(selector)
  if (element) element.setAttribute('content', value)
}

function _updateMeta() {
  var locale = window.__locale || {}
  if (locale['meta.title']) document.title = locale['meta.title']
  updateMetaContent('meta[name="description"]', locale['meta.description'])
  updateMetaContent('meta[property="og:title"]', locale['meta.og.title'])
  updateMetaContent('meta[property="og:description"]', locale['meta.og.description'])
  updateMetaContent('meta[name="twitter:title"]', locale['meta.twitter.title'])
  updateMetaContent('meta[name="twitter:description"]', locale['meta.twitter.description'])
}

var PERSIST_KEY = "appPrivacyPolicyState";
var STEP_KEY = "appPrivacyPolicyStep";
var PERSIST_TTL_MS = 24 * 60 * 60 * 1000;
var STRING_FIELDS = ["iOrWe", "typeOfApp", "typeOfDev", "appName", "appContact", "businessAddress",
  "euRepresentative", "devName", "companyName", "pidInfoIn", "effectiveFromDate"];
var BOOLEAN_FIELDS = ["isLocationTracked", "isAIUsed", "hasDataDeletion"];
var LAST_STEP = 8;
var THIRD_PARTY_STEP = 7;
var NO_TRACKING_POLICY = 2;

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
  if (!envelope || typeof envelope.savedAt !== "number" || Date.now() - envelope.savedAt > PERSIST_TTL_MS) {
    clearPersisted(key);
    return null;
  }
  return envelope.payload;
}

function persistedState(state) {
  return {
    iOrWe: state.iOrWe,
    typeOfApp: state.typeOfApp,
    typeOfDev: state.typeOfDev,
    appName: state.appName,
    appContact: state.appContact,
    businessAddress: state.businessAddress,
    euRepresentative: state.euRepresentative,
    devName: state.devName,
    companyName: state.companyName,
    pidInfoIn: state.pidInfoIn,
    effectiveFromDate: state.effectiveFromDate,
    platforms: Object.assign({}, state.platforms),
    typeOfPolicyInt: state.typeOfPolicyInt,
    isLocationTracked: state.isLocationTracked,
    ageOfDigitalConsent: state.ageOfDigitalConsent,
    isAIUsed: state.isAIUsed,
    hasDataDeletion: state.hasDataDeletion,
    thirdPartyEnabled: state.thirdPartyServices
      .filter(function (item) { return item.enabled; })
      .map(function (item) { return item.name; }),
  };
}

function restoreState(state) {
  var saved = readPersisted(PERSIST_KEY);
  if (!saved || typeof saved !== "object") return;

  STRING_FIELDS.forEach(function (key) {
    if (typeof saved[key] === "string") state[key] = saved[key];
  });

  if ([1, 2, 3].includes(saved.typeOfPolicyInt)) state.typeOfPolicyInt = saved.typeOfPolicyInt;
  if (Number.isInteger(saved.ageOfDigitalConsent) && saved.ageOfDigitalConsent >= 13 && saved.ageOfDigitalConsent <= 18) {
    state.ageOfDigitalConsent = saved.ageOfDigitalConsent;
  }

  BOOLEAN_FIELDS.forEach(function (key) {
    if (typeof saved[key] === "boolean") state[key] = saved[key];
  });

  if (saved.platforms && typeof saved.platforms === "object") {
    Object.keys(state.platforms).forEach(function (key) {
      if (typeof saved.platforms[key] === "boolean") state.platforms[key] = saved.platforms[key];
    });
  }

  if (Array.isArray(saved.thirdPartyEnabled)) {
    var enabled = new Set(saved.thirdPartyEnabled);
    state.thirdPartyServices.forEach(function (item) {
      item.enabled = enabled.has(item.name);
    });
  }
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

  state.enabledThirdPartyServicesWithPrivacy = computed(function () {
    return state.thirdPartyServices.filter(function (item) { return item.enabled && item.link && item.link.privacy; });
  });
  state.enabledThirdPartyServicesWithTerms = computed(function () {
    return state.thirdPartyServices.filter(function (item) { return item.enabled && item.link && item.link.terms; });
  });
  state.thirdPartyServicesWithPrivacyOrTerms = computed(function () {
    return state.thirdPartyServices.filter(function (item) { return (item.link && item.link.privacy) || (item.link && item.link.terms); });
  });

  restoreState(state);
  watchForPersistence(state);

  return state;
}

function skipsThirdPartyStep(state) {
  return state.typeOfPolicyInt === NO_TRACKING_POLICY;
}

function restoredStep(state) {
  var saved = Number(readPersisted(STEP_KEY));
  if (!Number.isInteger(saved) || saved < 1 || saved > LAST_STEP) return 1;
  if (saved === THIRD_PARTY_STEP && skipsThirdPartyStep(state)) return LAST_STEP;
  return saved;
}

function useWizard(state) {
  var { reactive, computed } = Vue;

  var wizard = reactive({
    wizardStep: restoredStep(state),
    totalWizardSteps: 8,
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

  wizard.selectedPlatformsLabel = computed(function () {
    var locale = window.__locale || {};
    var labels = [];
    if (state.platforms.Android) labels.push(locale["platform.android"] || "Android");
    if (state.platforms.iOS) labels.push(locale["platform.ios"] || "iOS");
    if (state.platforms.KaiOS) labels.push(locale["platform.kaios"] || "KaiOS");
    if (state.platforms.Windows) labels.push(locale["platform.windows"] || "Windows");
    if (state.platforms.Web) labels.push(locale["platform.web"] || "Web");
    return labels.length ? labels.join(", ") : translate("platform.selectedNone");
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

  wizard.preview = function () {
    wizard.contentRenderType = 1;
  };

  wizard.nextStep = function () {
    if (!wizard.canAdvance) return;
    if (wizard.wizardStep === THIRD_PARTY_STEP - 1 && skipsThirdPartyStep(state)) {
      wizard.wizardStep = LAST_STEP;
      return;
    }
    wizard.wizardStep += 1;
  };

  wizard.prevStep = function () {
    if (wizard.wizardStep === LAST_STEP && skipsThirdPartyStep(state)) {
      wizard.wizardStep = THIRD_PARTY_STEP - 1;
      return;
    }
    wizard.wizardStep -= 1;
  };

  wizard.isAppOpenSource = function () {
    return state.typeOfApp === "Open Source";
  };

  wizard.generate = function () {
    if (!wizard.validateRequiredFields()) return false;
    _setDevOrCompanyName();
    _setPidInfo();
    _setAppTypeText();
    _setPlatformText();
    return true;
  };

  wizard.validateRequiredFields = function () {
    return [2, 3, 5, 6].every(function (step) {
      return wizard.isStepValid(step);
    });
  };

  wizard.isStepValid = function (step) {
    switch (step) {
      case 2:
        return wizard.isNonEmpty(state.appName) && wizard.isEmailValid(state.appContact);
      case 3:
        return (
          (state.typeOfPolicyInt !== 3 || wizard.isNonEmpty(state.businessAddress)) &&
          wizard.isDateValid(state.effectiveFromDate) &&
          wizard.isAgeValid(state.ageOfDigitalConsent)
        );
      case 5:
        return Object.values(state.platforms).some(Boolean);
      case 6:
        if (state.typeOfDev === "Individual") return wizard.isNonEmpty(state.devName);
        if (state.typeOfDev === "Company") return wizard.isNonEmpty(state.companyName);
        return false;
      default:
        return true;
    }
  };

  wizard.isNonEmpty = function (value) {
    return String(value || "").trim().length > 0;
  };

  wizard.isEmailValid = function (value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
  };

  wizard.isAgeValid = function (value) {
    return Number.isInteger(Number(value)) && Number(value) >= 13 && Number(value) <= 18;
  };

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

  function _setDevOrCompanyName() {
    state.devOrCompanyName =
      state.typeOfDev === "Individual" ? state.devName : state.companyName;
  }

  function _setPidInfo() {
    if (state.pidInfoIn === "") {
      state.pidInfo = ".";
    } else {
      var prefix = translate("misc.pidInfoPrefix");
      var suffix = translate("misc.pidInfoSuffix");
      state.pidInfo = prefix + state.pidInfoIn + suffix;
    }
  }

  function _setAppTypeText() {
    state.typeOfAppTxt = ["Open Source", "Ad Supported"].includes(state.typeOfApp)
      ? "an " + state.typeOfApp
      : "a " + state.typeOfApp;
  }

  function platformWord(key) {
    var locale = window.__locale || {};
    return locale[key] || key;
  }

  function _joinList(items, sepTwo, sepLast) {
    if (items.length === 1) return items[0];
    if (items.length === 2) return items[0] + " " + sepTwo + " " + items[1];
    return items.slice(0, -1).join(", ") + sepLast + items[items.length - 1];
  }

  var PLATFORM_WORDS = [
    { selected: "isMobileApp", desc: "mobileDevices", one: "mobileDevice", many: "mobileDevices", variant: "mobile" },
    { selected: "isWindowsApp", desc: "windowsDevices", one: "windowsDevice", many: "windowsDevices", variant: "windows" },
    { selected: "isWebApp", desc: "webBrowsers", one: "computer", many: "computers", variant: "web" }
  ];

  function _selectedPlatforms() {
    return PLATFORM_WORDS.filter(function (p) { return wizard[p.selected]; });
  }

  function _setPlatformText() {
    var word = platformWord;
    var selected = _selectedPlatforms();
    var active = selected.length ? selected : [PLATFORM_WORDS[0]];

    function wordsFor(field) {
      return active.map(function (p) { return word("platform." + p[field]); });
    }

    var and = word("platform.and");
    var commaAnd = word("platform.commaAnd");
    var or = word("platform.or");

    wizard.platformDesc = _joinList(wordsFor("desc"), and, commaAnd);
    wizard.deviceType = _joinList(wordsFor("one"), or, ", " + or + " ");
    wizard.deviceTypePlural = _joinList(wordsFor("many"), and, commaAnd);

    var only = selected.length === 1 ? selected[0].variant : "mixed";
    wizard.deviceIdDesc = word("platform.deviceId." + only);
    wizard.osDesc = word("platform.os." + only);
    wizard.browserDesc = word("platform.browser." + only);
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
  };

  function _toggleModal(modalFlag) {
    if (!state[modalFlag]) {
      if (!wizard.generate()) return;
      state.hasThirdPartyServicesSelected = wizard.checkForThirdPartyServicesEnabled();
      wizard.contentRenderType = 1;
    }
    _toggleInfoModal(modalFlag);
  }

  function _toggleInfoModal(modalFlag) {
    if (state[modalFlag]) _closeModal(modalFlag);
    else _openModal(modalFlag);
  }

  function _syncScrollLock() {
    var isOpen = Object.keys(MODAL_IDS).some(function (flag) {
      return state[flag];
    });
    document.body.classList.toggle("has-open-modal", isOpen);
  }

  function _openModal(modalFlag) {
    modalReturnFocus[modalFlag] = document.activeElement;
    Object.keys(MODAL_IDS).forEach(function (flag) {
      if (flag !== modalFlag && state[flag]) _closeModal(flag);
    });
    state[modalFlag] = true;
    _syncScrollLock();
    Vue.nextTick(function () {
      var modal = document.getElementById(MODAL_IDS[modalFlag]);
      if (!modal) return;
      modalKeydownHandlers[modalFlag] = function (event) {
        _handleModalKeydown(event, modalFlag, modal);
      };
      modal.addEventListener("keydown", modalKeydownHandlers[modalFlag]);
      var target = modal.querySelector("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
      if (target) target.focus();
    });
  }

  function _closeModal(modalFlag) {
    var modal = document.getElementById(MODAL_IDS[modalFlag]);
    if (modal && modalKeydownHandlers[modalFlag]) {
      modal.removeEventListener("keydown", modalKeydownHandlers[modalFlag]);
    }
    state[modalFlag] = false;
    _syncScrollLock();
    delete modalKeydownHandlers[modalFlag];
    var returnFocus = modalReturnFocus[modalFlag];
    delete modalReturnFocus[modalFlag];
    Vue.nextTick(function () {
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    });
  }

  function _handleModalKeydown(event, modalFlag, modal) {
    if (event.key === "Escape") {
      event.preventDefault();
      _closeModal(modalFlag);
      return;
    }
    if (event.key !== "Tab") return;
    var focusable = Array.from(modal.querySelectorAll(
      "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
    ));
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function toggleNoTrackingPrivacyPolicyModalVisibility() {
    _toggleModal("showNoTrackingPrivacyPolicyModal");
  }

  function togglePrivacyModalVisibility() {
    _toggleModal("showPrivacyModal");
  }

  function toggleGDPRPrivacyModalVisibility() {
    _toggleModal("showGDPRPrivacyModal");
  }

  function toggleTermsModalVisibility() {
    _toggleModal("showTermsModal");
  }

  function toggleDisclaimerModalVisibility() {
    _toggleInfoModal("showDisclaimerModal");
  }

  function toggleFaqModalVisibility() {
    _toggleInfoModal("showFaqModal");
  }

  function _loadMarkdownConverter() {
    if (window.TurndownService) return Promise.resolve();
    if (window.__markdownLoader) return window.__markdownLoader;
    window.__markdownLoader = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = document.documentElement.getAttribute("data-markdown-src") || "/js/vendor/turndown.js";
      script.onload = resolve;
      script.onerror = function () {
        window.__markdownLoader = null;
        script.remove();
        reject(new Error("Markdown converter failed to load"));
      };
      document.head.appendChild(script);
    });
    return window.__markdownLoader;
  }

  function _exportBody(id) {
    return getRawHTML(getContent(id), getTitle(id));
  }

  function getHtml(id, target) {
    wizard.exportFormat = "html";
    wizard.contentRenderType = 2;
    loadInTextView(target, _exportBody(id));
  }

  async function getMarkdown(id, target) {
    try {
      await _loadMarkdownConverter();
      var markdown = convertHtmlToMd(_exportBody(id));
      wizard.exportFormat = "markdown";
      wizard.contentRenderType = 2;
      loadInTextView(target, markdown);
    } catch (_) {
      _showExportStatus("modal.status.exportFailed");
    }
  }

  function _selectTextarea(textarea) {
    textarea.focus();
    textarea.select();
  }

  function _copyWithSelection(textarea) {
    _selectTextarea(textarea);
    try {
      return document.execCommand("copy");
    } catch (_) {
      return false;
    }
  }

  async function copyOutput(target) {
    var textarea = document.getElementById(target);
    if (!textarea) {
      _showExportStatus("modal.status.copyFailed");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(textarea.value);
        _showExportStatus("modal.status.copied");
        return;
      } catch (_) {}
    }
    if (_copyWithSelection(textarea)) {
      _showExportStatus("modal.status.copied");
      return;
    }
    _showExportStatus("modal.status.copyFailed");
  }

  function _showExportStatus(key) {
    clearTimeout(exportStatusTimer);
    state.exportStatus = translate(key);
    exportStatusTimer = setTimeout(function () {
      state.exportStatus = "";
    }, 2500);
  }

  function selectText(event) {
    _selectTextarea(event.target);
  }

  function deployFcSimple() {
    fc_deploy('privacy_simple_content');
  }

  return {
    toggleNoTrackingPrivacyPolicyModalVisibility: toggleNoTrackingPrivacyPolicyModalVisibility,
    togglePrivacyModalVisibility: togglePrivacyModalVisibility,
    toggleGDPRPrivacyModalVisibility: toggleGDPRPrivacyModalVisibility,
    toggleTermsModalVisibility: toggleTermsModalVisibility,
    toggleDisclaimerModalVisibility: toggleDisclaimerModalVisibility,
    toggleFaqModalVisibility: toggleFaqModalVisibility,
    getHtml: getHtml,
    getMarkdown: getMarkdown,
    copyOutput: copyOutput,
    selectText: selectText,
    deployFcSimple: deployFcSimple,
  };
}

var appState = useAppState();
var appWizard = useWizard(appState);
var appContent = useContent(appState, appWizard);
translationScopes = [appState, appWizard];

var app = Vue.createApp({
  delimiters: ['[[', ']]'],
  setup: function () {
    return Object.assign({}, Vue.toRefs(appState), Vue.toRefs(appWizard), appContent);
  },
  mounted: function () {
    this.$nextTick(function () {
      _updateMeta();
      themeToggle.updateGlyphs();
      themeToggle.updateLogos();
    });
  },
  watch: {
    wizardStep: function () {
      this.$nextTick(function () {
        themeToggle.updateGlyphs();
        themeToggle.updateLogos();
      });
    }
  },
});

app.config.globalProperties.translate = translate;
app.config.globalProperties.translateHtml = translateHtml;
app.config.globalProperties._updateMeta = _updateMeta;
app.config.globalProperties._updateThemeLogo = themeToggle.updateLogos;
app.config.globalProperties.toggleTheme = themeToggle.toggle;
app.config.globalProperties.resetForm = resetApp;

app.config.globalProperties.switchLocale = function (localeCode) {
  var currentLocale = document.documentElement.getAttribute('lang') || 'en';
  if (localeCode === currentLocale) return;
  var path = localeCode === 'en' ? '/' : '/' + localeCode + '/';
  window.location.assign(path);
};

app.mount("#app");
