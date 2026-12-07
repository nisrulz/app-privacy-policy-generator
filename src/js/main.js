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
  if (params && params[name] !== undefined) return params[name];
  for (var i = 0; i < translationScopes.length; i++) {
    if (translationScopes[i][name] !== undefined) return translationScopes[i][name];
  }
  return undefined;
}

function interpolateTranslation(key, params, escapeValues) {
  var localeData = window.__locale || {}
  var text = localeData[key]
  if (text === undefined || text === null) return key
  return text.replace(/\{\{(\s*)(\w+)(\s*)\}\}/g, function (match, before, name, after) {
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

function _updateMeta() {
  var locale = window.__locale || {}
  if (locale['meta.title']) document.title = locale['meta.title']
  var metaDesc = document.querySelector('meta[name="description"]')
  if (metaDesc && locale['meta.description']) metaDesc.setAttribute('content', locale['meta.description'])
  var ogTitle = document.querySelector('meta[property="og:title"]')
  if (ogTitle && locale['meta.og.title']) ogTitle.setAttribute('content', locale['meta.og.title'])
  var ogDesc = document.querySelector('meta[property="og:description"]')
  if (ogDesc && locale['meta.og.description']) ogDesc.setAttribute('content', locale['meta.og.description'])
  var twitterTitle = document.querySelector('meta[name="twitter:title"]')
  if (twitterTitle && locale['meta.twitter.title']) twitterTitle.setAttribute('content', locale['meta.twitter.title'])
  var twitterDesc = document.querySelector('meta[name="twitter:description"]')
  if (twitterDesc && locale['meta.twitter.description']) twitterDesc.setAttribute('content', locale['meta.twitter.description'])
}

var PERSIST_KEY = "appPrivacyPolicyState";
var STEP_KEY = "appPrivacyPolicyStep";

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
  var saved;
  try {
    saved = JSON.parse(sessionStorage.getItem(PERSIST_KEY) || "null");
  } catch (_) {
    return;
  }
  if (!saved || typeof saved !== "object") return;

  ["iOrWe", "typeOfApp", "typeOfDev", "appName", "appContact", "businessAddress",
    "euRepresentative", "devName", "companyName", "pidInfoIn", "effectiveFromDate"].forEach(function (key) {
    if (typeof saved[key] === "string") state[key] = saved[key];
  });

  if ([1, 2, 3].includes(saved.typeOfPolicyInt)) state.typeOfPolicyInt = saved.typeOfPolicyInt;
  if (Number.isInteger(saved.ageOfDigitalConsent) && saved.ageOfDigitalConsent >= 13 && saved.ageOfDigitalConsent <= 18) {
    state.ageOfDigitalConsent = saved.ageOfDigitalConsent;
  }

  ["isLocationTracked", "isAIUsed", "hasDataDeletion"].forEach(function (key) {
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
        try {
          sessionStorage.setItem(PERSIST_KEY, JSON.stringify(snapshot));
        } catch (_) {}
      }, 250);
    },
    { deep: true }
  );
}

function resetApp() {
  if (!window.confirm(translate("misc.startOverConfirm"))) return;
  try {
    sessionStorage.removeItem(PERSIST_KEY);
    sessionStorage.removeItem(STEP_KEY);
  } catch (_) {}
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
    var key = "name_" + state.currentLocale;
    return item[key] || item.name;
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

function restoredStep(state) {
  var saved;
  try {
    saved = Number(sessionStorage.getItem(STEP_KEY));
  } catch (_) {
    return 1;
  }
  if (!Number.isInteger(saved) || saved < 1 || saved > 8) return 1;
  if (saved === 7 && state.typeOfPolicyInt === 2) return 8;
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
    if (wizard.wizardStep === 6 && state.typeOfPolicyInt === 2) {
      wizard.wizardStep = 8;
      return;
    }
    wizard.wizardStep += 1;
  };

  wizard.prevStep = function () {
    if (wizard.wizardStep === 8 && state.typeOfPolicyInt === 2) {
      wizard.wizardStep = 6;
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
    var localeKey = 'name_' + state.currentLocale;
    return item[localeKey] || item.name;
  };

  Vue.watch(function () { return wizard.wizardStep; }, function (step) {
    try {
      sessionStorage.setItem(STEP_KEY, String(step));
    } catch (_) {}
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
    if (state[modalFlag]) {
      _closeModal(modalFlag);
      return;
    }
    if (!wizard.generate()) return;
    state.hasThirdPartyServicesSelected = wizard.checkForThirdPartyServicesEnabled();
    wizard.contentRenderType = 1;
    _openModal(modalFlag);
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
      script.onerror = reject;
      document.head.appendChild(script);
    });
    return window.__markdownLoader;
  }

  function getHtml(id, target) {
    var content = getContent(id);
    var title = getTitle(id);
    var rawHTML = getRawHTML(content, title);
    wizard.exportFormat = "html";
    wizard.contentRenderType = 2;
    loadInTextView(target, rawHTML);
  }

  async function getMarkdown(id, target) {
    try {
      await _loadMarkdownConverter();
      var content = getContent(id);
      var title = getTitle(id);
      var rawHTML = getRawHTML(content, title);
      var markdown = convertHtmlToMd(rawHTML);
      wizard.exportFormat = "markdown";
      wizard.contentRenderType = 2;
      loadInTextView(target, markdown);
    } catch (_) {
      _showExportStatus("modal.status.exportFailed");
    }
  }

  function _copyWithSelection(textarea) {
    textarea.focus();
    textarea.select();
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
    var textarea = event.target;
    textarea.focus();
    textarea.select();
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
