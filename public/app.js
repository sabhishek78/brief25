const STORAGE_KEY = 'brief25_prefs_v1';
const RATES = [0.85, 1.0, 1.15, 1.3, 1.5];

const UI_COPY = {
  en: {
    queue: 'Queue',
    onAir: 'ON AIR',
    keyPoints: 'Key Points',
    cc: 'CC',
    save: 'Save',
    saved: 'Saved',
    savedAdded: 'Saved to bookmarks',
    savedRemoved: 'Removed from bookmarks',
    allTab: 'All',
    savedTab: 'Saved',
    noSaved: 'No saved stories yet. Tap Save on any story to read or listen later.',
    restartedStory: 'Restarted story',
    share: 'Share',
    shareCopied: 'Story summary copied to share!',
    appShareCopied: 'Brief25 link copied to share!',
    caughtUpTitle: 'You’re all caught up!',
    caughtUpSub: 'stories finished',
    replay: 'Replay from #1',
    switchLangCta: 'Listen in हिन्दी',
    shareApp: 'Share Brief25',
    swipeHint: '← → keys • Space play • C transcript',
    tapPlay: 'Tap to start briefing',
    music: 'Music',
    auto: 'Auto',
    allStories: 'All Stories',
    sourceLabel: 'Reported by',
    audioSettings: 'Audio & Voice Settings',
    englishVoice: 'English Female Voice (en-IN / en)',
    hindiVoice: 'Hindi Female Voice (hi-IN)',
    transitionChime: 'Transition chime',
    transitionChimeDesc: 'Soft studio tone when advancing slides',
    wakeLock: 'Keep screen on',
    wakeLockDesc: 'Prevent display sleep while playing slideshow',
    liveFeed: 'Try live RSS headlines',
    liveFeedDesc: 'Fetches Google News India RSS (English) with curated fallback',
    refresh: 'Load Live',
    curated: 'Curated',
    protoNote: 'Prototype uses browser speech synthesis (free, zero keys). Production uses pre-generated Sarvam / Azure Neural MP3s served from CDN for natural Indian voices and lock-screen background audio.',
    allCat: 'All',
    played: 'played',
    stories: 'stories',
    voicePrefix: 'Voice',
    timerFallback: 'Visual timer mode (no female voice found for this language)',
    noHindiVoiceWarn: 'No female Hindi (hi-IN) voice detected on this device. Switching to Hindi will still update headlines and run a synced slide timer automatically. On Windows/Edge/Chrome, installing the Hindi voice pack (e.g., Swara) enables spoken Hindi narration.',
    liveFallbackNotice: 'Live RSS was unavailable offline—showing the curated bilingual Top 25 edition.',
    liveLoadedNotice: 'Loaded live headlines from Google News India RSS. Switch back anytime from Settings.',
    top10: 'Top 10',
    top25: 'Top 25',
    categories: {
      all: 'All',
      india: 'India',
      economy: 'Economy',
      tech: 'Tech',
      world: 'World',
      sports: 'Sports',
      science: 'Science',
      culture: 'Culture'
    }
  },
  hi: {
    queue: 'सूची',
    onAir: 'ऑन एयर',
    keyPoints: 'मुख्य बिंदु',
    cc: 'CC',
    save: 'सेव',
    saved: 'सेव्ड',
    savedAdded: 'बुकमार्क में सेव हुआ',
    savedRemoved: 'बुकमार्क से हटाया गया',
    allTab: 'सभी',
    savedTab: 'सेव्ड',
    noSaved: 'अभी कोई समाचार सेव नहीं है। बाद में पढ़ने के लिए सेव टैप करें।',
    restartedStory: 'समाचार फिर से शुरू हुआ',
    share: 'शेयर',
    shareCopied: 'समाचार साझा करने के लिए कॉपी हुआ!',
    appShareCopied: 'Brief25 लिंक साझा करने के लिए कॉपी हुआ!',
    caughtUpTitle: 'आज के सभी समाचार पूरे हुए!',
    caughtUpSub: 'समाचार पूरे हुए',
    replay: 'फिर से सुनें',
    switchLangCta: 'Listen in English',
    shareApp: 'Brief25 शेयर करें',
    swipeHint: '← → कुंजियां • Space चलाएं • C स्क्रिप्ट',
    tapPlay: 'बुलेटिन शुरू करने के लिए टैप करें',
    music: 'संगीत',
    auto: 'ऑटो',
    allStories: 'सभी समाचार',
    sourceLabel: 'समाचार स्रोत',
    audioSettings: 'ऑडियो और आवाज़ सेटिंग्स',
    englishVoice: 'अंग्रेज़ी महिला आवाज़ (en-IN / en)',
    hindiVoice: 'हिंदी महिला आवाज़ (hi-IN)',
    transitionChime: 'स्लाइड चाइम',
    transitionChimeDesc: 'समाचार बदलते समय हल्की स्टूडियो धुन',
    wakeLock: 'स्क्रीन चालू रखें',
    wakeLockDesc: 'स्लाइडशो के दौरान डिस्प्ले को बंद होने से रोकें',
    liveFeed: 'लाइव आरएसएस शीर्षक आज़माएं',
    liveFeedDesc: 'गूगल न्यूज़ इंडिया आरएसएस (अंग्रेज़ी) लोड करता है',
    refresh: 'लाइव लोड',
    curated: 'क्यूरेटेड',
    protoNote: 'यह प्रोटोटाइप ब्राउज़र की मुफ्त स्पीच सिंथेसिस का उपयोग करता है। प्रोडक्शन में सीडीएन से प्राकृतिक Sarvam / Azure Neural MP3 ऑडियो स्ट्रीम किया जाता है।',
    allCat: 'सभी',
    played: 'सुने गए',
    stories: 'समाचार',
    voicePrefix: 'आवाज़',
    timerFallback: 'विज़ुअल टाइमर मोड (इस भाषा की महिला आवाज़ नहीं मिली)',
    noHindiVoiceWarn: 'इस डिवाइस पर हिंदी (hi-IN) महिला वॉइस नहीं मिली। हिंदी चुनने पर स्लाइड्स और टेक्स्ट हिंदी में अपडेट होंगे और सिंक्ड टाइमर चलेगा। Windows/Edge में हिंदी वॉइस पैक (जैसे Swara) इंस्टॉल करने पर आवाज़ चालू हो जाएगी।',
    liveFallbackNotice: 'लाइव आरएसएस उपलब्ध नहीं था—क्यूरेटेड द्विभाषी टॉप 25 संस्करण दिखाया जा रहा है।',
    liveLoadedNotice: 'गूगल न्यूज़ इंडिया से लाइव शीर्षक लोड हुए। सेटिंग्स से कभी भी क्यूरेटेड संस्करण पर लौटें।',
    top10: 'टॉप 10',
    top25: 'टॉप 25',
    categories: {
      all: 'सभी',
      india: 'भारत',
      economy: 'अर्थव्यवस्था',
      tech: 'टेक',
      world: 'विश्व',
      sports: 'खेल',
      science: 'विज्ञान',
      culture: 'संस्कृति'
    }
  }
};

const defaultPrefs = {
  lang: 'en',
  editionLimit: 10,
  rate: 1.0,
  ambientEnabled: false,
  chimeEnabled: true,
  autoAdvance: true,
  wakeLockEnabled: false,
  showTranscript: false,
  volume: 1.0,
  muted: false,
  enVoiceURI: '',
  hiVoiceURI: '',
  playedIds: [],
  savedIds: []
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultPrefs };
    const parsed = JSON.parse(raw);
    const vol = Number(parsed.volume);
    return {
      ...defaultPrefs,
      ...parsed,
      volume: Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 1.0,
      muted: Boolean(parsed.muted),
      playedIds: Array.isArray(parsed.playedIds) ? parsed.playedIds : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : []
    };
  } catch {
    return { ...defaultPrefs };
  }
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...state.prefs,
      playedIds: [...state.playedSet],
      savedIds: [...state.savedSet]
    }));
  } catch {
    // Ignore storage quota errors
  }
}

const state = {
  edition: null,
  allStories: [],
  deck: [],
  activeCategory: 'all',
  queueTab: 'all',
  currentIndex: 0,
  isPlaying: false,
  isLiveMode: false,
  prefs: loadPrefs(),
  playedSet: new Set(),
  savedSet: new Set(),
  voices: [],
  speechSessionId: 0,
  activeSentenceIndex: -1,
  currentSentences: [],
  wordNodes: [],
  wordTimeline: null,
  activeWordIndex: -1,
  wordRafId: null,
  bgReel: [],
  bgIndex: 0,
  bgTimer: null,
  bgSessionId: 0,
  storyProgress: 0,
  audioEl: null,
  fallbackTimer: null,
  progressTimer: null,
  startWatchdog: null,
  wakeLockSentinel: null,
  audioCtx: null,
  ambientGain: null,
  ambientOscs: [],
  hasStartedOnce: false,
  statusTimeout: null,
  touchStartX: null,
  touchStartY: null
};
state.playedSet = new Set(state.prefs.playedIds);
state.savedSet = new Set(state.prefs.savedIds);

// Element refs
const el = {
  editionLabel: document.getElementById('editionLabel'),
  langEnBtn: document.getElementById('langEnBtn'),
  langHiBtn: document.getElementById('langHiBtn'),
  limit10Btn: document.getElementById('limit10Btn'),
  limit25Btn: document.getElementById('limit25Btn'),
  queueBtn: document.getElementById('queueBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  categoryStrip: document.getElementById('categoryStrip'),
  statusNotice: document.getElementById('statusNotice'),
  progressBar: document.getElementById('progressBar'),
  slideCard: document.getElementById('slideCard'),
  slideBackdrop: document.getElementById('slideBackdrop'),
  prevZone: document.getElementById('prevZone'),
  nextZone: document.getElementById('nextZone'),
  storyCounter: document.getElementById('storyCounter'),
  categoryBadge: document.getElementById('categoryBadge'),
  publishedAgo: document.getElementById('publishedAgo'),
  speakingIndicator: document.getElementById('speakingIndicator'),
  durationBadge: document.getElementById('durationBadge'),
  storyHeadline: document.getElementById('storyHeadline'),
  storySummary: document.getElementById('storySummary'),
  transcriptBox: document.getElementById('transcriptBox'),
  keyPointsBtn: document.getElementById('keyPointsBtn'),
  ccToggleBtn: document.getElementById('ccToggleBtn'),
  saveBtn: document.getElementById('saveBtn'),
  saveIcon: document.getElementById('saveIcon'),
  saveLabel: document.getElementById('saveLabel'),
  shareBtn: document.getElementById('shareBtn'),
  sourceLink: document.getElementById('sourceLink'),
  sourceName: document.getElementById('sourceName'),
  tapPlayOverlay: document.getElementById('tapPlayOverlay'),
  tapPlayLabel: document.getElementById('tapPlayLabel'),
  completionOverlay: document.getElementById('completionOverlay'),
  closeCompBtn: document.getElementById('closeCompBtn'),
  compSub: document.getElementById('compSub'),
  compReplayBtn: document.getElementById('compReplayBtn'),
  compSwitchLangBtn: document.getElementById('compSwitchLangBtn'),
  compShareBtn: document.getElementById('compShareBtn'),
  dockMeterFill: document.getElementById('dockMeterFill'),
  dockIndexText: document.getElementById('dockIndexText'),
  dockElapsedText: document.getElementById('dockElapsedText'),
  dockTotalText: document.getElementById('dockTotalText'),
  activeVoiceBadge: document.getElementById('activeVoiceBadge'),
  prevBtn: document.getElementById('prevBtn'),
  playPauseBtn: document.getElementById('playPauseBtn'),
  playIcon: document.getElementById('playIcon'),
  pauseIcon: document.getElementById('pauseIcon'),
  nextBtn: document.getElementById('nextBtn'),
  rateBtn: document.getElementById('rateBtn'),
  muteBtn: document.getElementById('muteBtn'),
  volOnIcon: document.getElementById('volOnIcon'),
  volMuteIcon: document.getElementById('volMuteIcon'),
  volumeSlider: document.getElementById('volumeSlider'),
  settingsVolumeSlider: document.getElementById('settingsVolumeSlider'),
  settingsVolumeVal: document.getElementById('settingsVolumeVal'),
  ambientBtn: document.getElementById('ambientBtn'),
  autoAdvanceBtn: document.getElementById('autoAdvanceBtn'),
  overlayBackdrop: document.getElementById('overlayBackdrop'),
  queueDrawer: document.getElementById('queueDrawer'),
  queueMeta: document.getElementById('queueMeta'),
  queueAllTab: document.getElementById('queueAllTab'),
  queueSavedTab: document.getElementById('queueSavedTab'),
  queueList: document.getElementById('queueList'),
  closeQueueBtn: document.getElementById('closeQueueBtn'),
  keyPointsModal: document.getElementById('keyPointsModal'),
  kpCategory: document.getElementById('kpCategory'),
  kpTitle: document.getElementById('kpTitle'),
  kpList: document.getElementById('kpList'),
  kpSourceLink: document.getElementById('kpSourceLink'),
  closeKpBtn: document.getElementById('closeKpBtn'),
  settingsModal: document.getElementById('settingsModal'),
  closeSettingsBtn: document.getElementById('closeSettingsBtn'),
  enVoiceSelect: document.getElementById('enVoiceSelect'),
  hiVoiceSelect: document.getElementById('hiVoiceSelect'),
  voiceWarning: document.getElementById('voiceWarning'),
  chimeToggle: document.getElementById('chimeToggle'),
  wakeLockToggle: document.getElementById('wakeLockToggle'),
  loadLiveBtn: document.getElementById('loadLiveBtn')
};

function t(key) {
  return UI_COPY[state.prefs.lang]?.[key] ?? UI_COPY.en[key] ?? key;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
}

function setHidden(node, hidden) {
  if (!node) return;
  const shouldHide = Boolean(hidden);
  node.toggleAttribute('hidden', shouldHide);
  node.classList.toggle('svg-hidden', shouldHide);
}

function getEffectiveVolume() {
  if (state.prefs.muted) return 0;
  const v = Number(state.prefs.volume);
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
}

function sanitizeForSpeech(text, lang = state.prefs.lang) {
  const cleaned = String(text || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[\[(]\s*(?:watch|video|photos?|pics?|live|audio|full list|explained)\s*[\])]/gi, '')
    .replace(/\s*[|¦│]+\s*/g, ', ')
    .replace(/[•▪▸►↗*_~^#]+/g, ' ')
    .replace(/&/g, lang === 'hi' ? ' और ' : ' and ')
    .replace(/([,;:.])\s*[,;:.]+/g, '$1 ')
    .replace(/\s+([,.!?।;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;-]+|[\s,;-]+$/g, '');
  return cleaned;
}

function applyVolume() {
  const eff = getEffectiveVolume();
  const isMuted = eff === 0;
  const sliderVal = String(state.prefs.muted ? 0 : eff);

  if (state.audioEl) {
    state.audioEl.volume = eff;
    state.audioEl.muted = isMuted;
  }
  if (el.volumeSlider) el.volumeSlider.value = sliderVal;
  if (el.settingsVolumeSlider) el.settingsVolumeSlider.value = sliderVal;
  if (el.settingsVolumeVal) el.settingsVolumeVal.textContent = `${Math.round(eff * 100)}%`;
  if (el.muteBtn) {
    el.muteBtn.classList.toggle('is-muted', isMuted);
    el.muteBtn.setAttribute('aria-pressed', String(isMuted));
    el.muteBtn.setAttribute('aria-label', isMuted ? 'Unmute audio' : 'Mute audio');
  }
  setHidden(el.volOnIcon, isMuted);
  setHidden(el.volMuteIcon, !isMuted);
  updateAmbientDucking();
}

function splitSentences(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return [];
  // Split cleanly on Latin sentence endings AND Devanagari danda (।), preserving decimals like 3.2
  const matches = cleaned.match(/(?:[^.!?।]|\.(?=\d))+[.!?।]*/g);
  return matches ? matches.map((s) => s.trim()).filter(Boolean) : [cleaned];
}

function resolveAssetUrl(url) {
  if (!url) return '';
  if (url.startsWith('/images/') || url.startsWith('/audio/')) {
    return `.${url}`;
  }
  return url;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showNotice(message, durationMs = 6500) {
  clearTimeout(state.statusTimeout);
  el.statusNotice.textContent = message;
  el.statusNotice.hidden = false;
  if (durationMs > 0) {
    state.statusTimeout = setTimeout(() => {
      el.statusNotice.hidden = true;
    }, durationMs);
  }
}

function hideNotice() {
  clearTimeout(state.statusTimeout);
  el.statusNotice.hidden = true;
}

// =========================================================
// Editorial SVG Visual Generator (Zero external image deps)
// =========================================================
function buildEditorialSvg(story) {
  const [p1 = '#1E293B', p2 = '#0F172A', accent = '#F59E0B'] = story.visual?.palette || [];
  const motif = story.visual?.motif || 'tricolor-wave';
  const seed = (story.id || 1) * 37;
  const gradId = `bg-${story.id}`;
  const glowId = `glow-${story.id}`;

  let art = '';
  if (motif === 'tricolor-wave') {
    art = `
      <path d="M-80 ${380 + (seed % 40)} C 240 240, 560 520, 960 320 C 1220 190, 1400 280, 1680 180 L1680 950 L-80 950 Z" fill="${accent}" fill-opacity="0.16"/>
      <path d="M-80 460 C 300 320, 620 580, 1080 390 C 1320 290, 1480 360, 1680 280" fill="none" stroke="${accent}" stroke-width="2.5" stroke-opacity="0.42"/>
      <path d="M-80 510 C 340 390, 680 620, 1140 450 C 1380 360, 1520 420, 1680 350" fill="none" stroke="#14B8A6" stroke-width="2" stroke-opacity="0.32"/>
      <circle cx="${1160 - (seed % 180)}" cy="220" r="140" fill="none" stroke="${accent}" stroke-width="1.5" stroke-opacity="0.22" stroke-dasharray="10 14"/>
      <circle cx="${1160 - (seed % 180)}" cy="220" r="88" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.14"/>
    `;
  } else if (motif === 'market-bars') {
    const bars = Array.from({ length: 14 }, (_, i) => {
      const h = 90 + ((i * 53 + seed) % 240);
      const x = 120 + i * 102;
      return `<rect x="${x}" y="${690 - h}" width="54" height="${h}" rx="8" fill="${accent}" fill-opacity="${0.08 + (i % 4) * 0.045}"/>`;
    }).join('');
    art = `
      ${bars}
      <polyline points="140,480 340,410 540,455 760,310 980,350 1220,210 1460,180" fill="none" stroke="${accent}" stroke-width="4" stroke-opacity="0.52" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="1220" cy="210" r="10" fill="${accent}" fill-opacity="0.85"/>
    `;
  } else if (motif === 'neural-grid') {
    const dots = [];
    for (let x = 120; x < 1520; x += 140) {
      for (let y = 100; y < 740; y += 130) {
        dots.push(`<circle cx="${x}" cy="${y}" r="3.5" fill="${accent}" fill-opacity="0.34"/>`);
      }
    }
    art = `
      <g stroke="${accent}" stroke-opacity="0.14" stroke-width="1.2">
        <line x1="260" y1="230" x2="680" y2="360"/><line x1="680" y1="360" x2="1100" y2="230"/>
        <line x1="1100" y1="230" x2="1380" y2="490"/><line x1="680" y1="360" x2="960" y2="620"/>
        <line x1="400" y1="490" x2="680" y2="360"/><line x1="960" y1="100" x2="1100" y2="230"/>
      </g>
      ${dots.join('')}
      <rect x="${920 + (seed % 140)}" y="140" width="260" height="260" rx="34" transform="rotate(18 1050 270)" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.28"/>
    `;
  } else if (motif === 'globe-arcs') {
    art = `
      <circle cx="1140" cy="340" r="290" fill="none" stroke="${accent}" stroke-width="1.8" stroke-opacity="0.24"/>
      <ellipse cx="1140" cy="340" rx="290" ry="110" fill="none" stroke="${accent}" stroke-width="1.3" stroke-opacity="0.22"/>
      <ellipse cx="1140" cy="340" rx="140" ry="290" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.14"/>
      <path d="M 880 390 Q 1080 120 1320 260" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.5" stroke-dasharray="8 8"/>
      <circle cx="880" cy="390" r="7" fill="${accent}"/>
      <circle cx="1320" cy="260" r="7" fill="#14B8A6"/>
    `;
  } else if (motif === 'stadium-rings') {
    art = `
      <circle cx="1120" cy="360" r="110" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.32"/>
      <circle cx="1120" cy="360" r="195" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.22"/>
      <circle cx="1120" cy="360" r="290" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-opacity="0.13"/>
      <line x1="120" y1="680" x2="1480" y2="120" stroke="${accent}" stroke-width="2" stroke-opacity="0.18"/>
      <line x1="120" y1="540" x2="1480" y2="20" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.08"/>
    `;
  } else if (motif === 'orbital-stars') {
    const stars = Array.from({ length: 24 }, (_, i) => {
      const cx = (i * 197 + seed * 11) % 1560;
      const cy = (i * 113 + seed * 7) % 680;
      const r = 1.5 + (i % 3);
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" fill-opacity="${0.22 + (i % 4) * 0.12}"/>`;
    }).join('');
    art = `
      ${stars}
      <ellipse cx="1120" cy="320" rx="340" ry="120" transform="rotate(-16 1120 320)" fill="none" stroke="${accent}" stroke-width="2.2" stroke-opacity="0.36"/>
      <ellipse cx="1120" cy="320" rx="220" ry="76" transform="rotate(24 1120 320)" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-opacity="0.18"/>
      <circle cx="1120" cy="320" r="36" fill="${accent}" fill-opacity="0.38"/>
    `;
  } else {
    art = `
      <g transform="rotate(-18 800 450)">
        <rect x="650" y="-120" width="90" height="1100" fill="${accent}" fill-opacity="0.14"/>
        <rect x="820" y="-120" width="42" height="1100" fill="#FFFFFF" fill-opacity="0.08"/>
        <rect x="940" y="-120" width="140" height="1100" fill="${accent}" fill-opacity="0.09"/>
        <rect x="1160" y="-120" width="24" height="1100" fill="#14B8A6" fill-opacity="0.22"/>
      </g>
      <circle cx="1180" cy="240" r="120" fill="none" stroke="${accent}" stroke-width="2" stroke-opacity="0.24"/>
    `;
  }

  return `
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${p1}"/>
          <stop offset="100%" stop-color="${p2}"/>
        </linearGradient>
        <radialGradient id="${glowId}" cx="76%" cy="28%" r="48%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#${gradId})"/>
      <rect width="1600" height="900" fill="url(#${glowId})"/>
      ${art}
    </svg>
  `;
}

function buildMediaArtworkUrl(story) {
  const [, p2 = '#0F172A', accent = '#F59E0B'] = story.visual?.palette || [];
  const label = pad2(story.id || 1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${p2}"/>
    <circle cx="256" cy="256" r="180" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="8"/>
    <text x="256" y="232" text-anchor="middle" fill="#F8FAFC" font-family="Arial,sans-serif" font-size="42" font-weight="700" letter-spacing="6">BRIEF 25</text>
    <text x="256" y="325" text-anchor="middle" fill="${accent}" font-family="Arial,sans-serif" font-size="112" font-weight="700">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// =========================================================
// Web Audio API Soundscape (Ambient Newsroom Bed + Chime)
// =========================================================
function ensureAudioCtx() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!state.audioCtx) {
    state.audioCtx = new AudioContextClass();
  }
  if (state.audioCtx.state === 'suspended') {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioCtx;
}

function startAmbientBed() {
  const ctx = ensureAudioCtx();
  if (!ctx || state.ambientOscs.length > 0) return;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 380;

  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  filter.connect(gain);
  gain.connect(ctx.destination);

  // Warm suspended studio pad chord (D2, A2, E3)
  const freqs = [73.42, 110.0, 164.81];
  const oscs = freqs.map((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 2 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    const partialGain = ctx.createGain();
    partialGain.gain.value = idx === 2 ? 0.25 : 0.35;
    osc.connect(partialGain);
    partialGain.connect(filter);
    osc.start();
    return osc;
  });

  state.ambientGain = gain;
  state.ambientOscs = oscs;
  updateAmbientDucking();
}

function stopAmbientBed() {
  if (!state.audioCtx || !state.ambientGain) return;
  const now = state.audioCtx.currentTime;
  state.ambientGain.gain.cancelScheduledValues(now);
  state.ambientGain.gain.setTargetAtTime(0.0001, now, 0.25);

  const oscsToStop = state.ambientOscs;
  state.ambientOscs = [];
  state.ambientGain = null;
  setTimeout(() => {
    oscsToStop.forEach((osc) => {
      try { osc.stop(); osc.disconnect(); } catch {}
    });
  }, 900);
}

function updateAmbientDucking() {
  if (!state.audioCtx || !state.ambientGain) return;
  const now = state.audioCtx.currentTime;
  const vol = getEffectiveVolume();
  const target = state.prefs.ambientEnabled && vol > 0
    ? (state.isPlaying ? 0.018 * vol : 0.042 * vol)
    : 0.0001;
  state.ambientGain.gain.cancelScheduledValues(now);
  state.ambientGain.gain.setTargetAtTime(target, now, 0.35);
}

function playTransitionChime() {
  if (!state.prefs.chimeEnabled) return;
  const vol = getEffectiveVolume();
  if (vol <= 0) return;
  const ctx = ensureAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [587.33, 880.0]; // Soft D5 -> A5 newsroom interval
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.045 * vol), now + idx * 0.085 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.085);
    osc.stop(now + idx * 0.085 + 0.38);
  });
}

// =========================================================
// Voice Discovery & Ranking (Female-Only Policy)
// =========================================================
const MALE_VOICE_RE = /\b(?:male|madhur|hemant|neel|arjun|rehaan|prabhat|ravi|rishi|david|mark|george|richard|sean|james|daniel|alex|fred|aaron|arthur|gordon|oliver|martin|ryan|guy|christopher|eric|roger|steffan|andrew|brian|tony|davis|jason|liam|mitchell|william|albert|bruce|ralph|reed|rocko|eddy|grandpa|jacques)\b|hi-in-x-hi[de]|en-in-x-en[de]/i;

const FEMALE_VOICE_RE = /\b(?:female|swara|kalpana|lekha|ananya|kavya|priya|meera|aditi|kajal|shruti|anushka|neerja|heera|veena|isha|sangeeta|aria|jenny|zira|hazel|susan|samantha|victoria|karen|moira|tessa|serena|kate|martha|fiona|allison|ava|sonia|libby|clara|natasha|michelle|emma)\b|hi-in-x-hi[ac]|en-in-x-en[ac]|en-in-x-ahp|google हिन्दी|google hindi|google us english|google uk english female/i;

function voiceIdentity(voice) {
  return `${voice.name || ''} ${voice.voiceURI || ''}`.toLowerCase();
}

function isMaleVoice(voice) {
  return MALE_VOICE_RE.test(voiceIdentity(voice));
}

function isKnownFemaleVoice(voice) {
  const id = voiceIdentity(voice);
  return !MALE_VOICE_RE.test(id) && FEMALE_VOICE_RE.test(id);
}

function scoreVoice(voice, lang) {
  if (isMaleVoice(voice)) return -1;
  const name = voiceIdentity(voice);
  const tag = (voice.lang || '').toLowerCase();
  let score = 0;

  if (lang === 'hi') {
    if (tag === 'hi-in') score += 100;
    else if (tag.startsWith('hi')) score += 80;
    else return -1;

    if (name.includes('swara')) score += 48;
    if (name.includes('kalpana') || name.includes('lekha')) score += 40;
    if (name.includes('google')) score += 35;
    if (name.includes('natural') || name.includes('online')) score += 18;
    if (isKnownFemaleVoice(voice)) score += 30;
    return score;
  }

  // English preference: Indian female voices first, then global female voices
  if (tag === 'en-in') score += 100;
  else if (tag.startsWith('en-gb') || tag.startsWith('en-us')) score += 65;
  else if (tag.startsWith('en')) score += 50;
  else return -1;

  if (name.includes('neerja')) score += 48;
  if (name.includes('heera') || name.includes('veena')) score += 40;
  if (name.includes('aria') || name.includes('jenny') || name.includes('zira') || name.includes('samantha')) score += 30;
  if (name.includes('google')) score += 25;
  if (name.includes('natural') || name.includes('online')) score += 18;
  if (isKnownFemaleVoice(voice)) score += 30;
  return score;
}

function getRankedVoices(lang) {
  const scored = state.voices
    .map((voice) => ({ voice, score: scoreVoice(voice, lang), female: isKnownFemaleVoice(voice) }))
    .filter((item) => item.score > 0);

  const confirmedFemale = scored.filter((item) => item.female);
  const pool = confirmedFemale.length > 0 ? confirmedFemale : scored;
  return pool.sort((a, b) => b.score - a.score).map((item) => item.voice);
}

function getSelectedVoice(lang) {
  const ranked = getRankedVoices(lang);
  const savedURI = lang === 'hi' ? state.prefs.hiVoiceURI : state.prefs.enVoiceURI;
  if (savedURI) {
    const allowed = ranked.find((v) => v.voiceURI === savedURI);
    if (allowed) return allowed;
  }
  return ranked[0] || null;
}

function populateVoiceSelects() {
  const enVoices = getRankedVoices('en');
  const hiVoices = getRankedVoices('hi');

  el.enVoiceSelect.innerHTML = enVoices.length
    ? enVoices.map((v) => `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('')
    : '<option value="">No female voice detected (timer fallback)</option>';

  el.hiVoiceSelect.innerHTML = hiVoices.length
    ? hiVoices.map((v) => `<option value="${escapeHtml(v.voiceURI)}">${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('')
    : '<option value="">No female voice detected (timer fallback)</option>';

  const activeEn = getSelectedVoice('en');
  const activeHi = getSelectedVoice('hi');
  if (activeEn) el.enVoiceSelect.value = activeEn.voiceURI;
  if (activeHi) el.hiVoiceSelect.value = activeHi.voiceURI;

  if (hiVoices.length === 0) {
    el.voiceWarning.textContent = t('noHindiVoiceWarn');
    el.voiceWarning.hidden = false;
  } else {
    el.voiceWarning.hidden = true;
  }

  updateVoiceReadout();
}

function updateVoiceReadout() {
  const lang = state.prefs.lang;
  const story = state.deck[state.currentIndex];
  if (el.activeVoiceBadge) {
    if (story?.[lang]?.audioUrl) {
      el.activeVoiceBadge.textContent = `${t('voicePrefix')}: Studio Recorded Voiceover`;
      return;
    }
    const voice = getSelectedVoice(lang);
    el.activeVoiceBadge.textContent = voice
      ? `${t('voicePrefix')}: ${voice.name}`
      : t('timerFallback');
  }
}

function loadSystemVoices() {
  if (!('speechSynthesis' in window)) {
    state.voices = [];
    populateVoiceSelects();
    return;
  }
  state.voices = window.speechSynthesis.getVoices() || [];
  populateVoiceSelects();
}

// =========================================================
// Deck & Rendering
// =========================================================
function computeDeck() {
  const limited = state.allStories.slice(0, state.prefs.editionLimit);
  state.deck = state.activeCategory === 'all'
    ? limited
    : limited.filter((s) => s.categoryKey === state.activeCategory);

  if (state.deck.length === 0) {
    state.activeCategory = 'all';
    state.deck = limited;
  }
  if (state.currentIndex >= state.deck.length) {
    state.currentIndex = 0;
  }
}

function renderCategories() {
  const limited = state.allStories.slice(0, state.prefs.editionLimit);
  const availableKeys = ['all', ...new Set(limited.map((s) => s.categoryKey))];
  const labels = UI_COPY[state.prefs.lang].categories;

  el.categoryStrip.innerHTML = availableKeys.map((key) => {
    const active = state.activeCategory === key ? 'is-active' : '';
    const count = key === 'all' ? limited.length : limited.filter((s) => s.categoryKey === key).length;
    return `<button class="cat-pill ${active}" data-cat="${key}" type="button">${escapeHtml(labels[key] || key)} <span style="opacity:.6">(${count})</span></button>`;
  }).join('');
}

function renderProgressBar() {
  el.progressBar.innerHTML = state.deck.map((story, idx) => {
    const isDone = idx < state.currentIndex || state.playedSet.has(story.id);
    const width = idx === state.currentIndex ? Math.round(state.storyProgress * 100) : (isDone ? 100 : 0);
    return `
      <button class="prog-seg ${idx < state.currentIndex ? 'is-done' : ''}" data-idx="${idx}" type="button" aria-label="Story ${idx + 1}">
        <span class="prog-seg-fill" style="width:${width}%"></span>
      </button>
    `;
  }).join('');
}

function updateActiveProgressFill() {
  const seg = el.progressBar.children[state.currentIndex];
  if (!seg) return;
  const fill = seg.querySelector('.prog-seg-fill');
  if (fill) {
    fill.style.width = `${Math.min(100, Math.max(0, Math.round(state.storyProgress * 100)))}%`;
  }
}

function normalizeWordToken(str = '') {
  return String(str)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function renderWordTokens(container, text, startIndex = 0) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const frag = document.createDocumentFragment();
  const nodes = [];
  words.forEach((word, i) => {
    if (i > 0) frag.appendChild(document.createTextNode(' '));
    const span = document.createElement('span');
    span.className = 'word-token';
    span.dataset.widx = String(startIndex + i);
    span.textContent = word;
    frag.appendChild(span);
    nodes.push(span);
  });
  container.textContent = '';
  container.appendChild(frag);
  return nodes;
}

function buildWordTimeline(wordNodes, wordTimings) {
  if (!Array.isArray(wordTimings) || wordTimings.length === 0 || wordNodes.length === 0) {
    return null;
  }

  const timeline = new Array(wordNodes.length).fill(null);
  let cursor = 0;

  for (const entry of wordTimings) {
    const [startMs, endMs, rawWord] = entry || [];
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) continue;
    const normT = normalizeWordToken(rawWord);
    if (!normT) continue;

    let matchedIdx = -1;
    const maxLook = Math.min(wordNodes.length, cursor + 4);
    for (let i = cursor; i < maxLook; i += 1) {
      const normD = normalizeWordToken(wordNodes[i].textContent);
      if (!normD) continue;
      if (normD === normT || normD.includes(normT) || normT.includes(normD)) {
        matchedIdx = i;
        break;
      }
    }

    if (matchedIdx >= 0) {
      if (!timeline[matchedIdx]) {
        timeline[matchedIdx] = { startMs, endMs };
      } else {
        timeline[matchedIdx].endMs = Math.max(timeline[matchedIdx].endMs, endMs);
      }
      cursor = matchedIdx;
    } else if (cursor < wordNodes.length && timeline[cursor]) {
      timeline[cursor].endMs = Math.max(timeline[cursor].endMs, endMs);
    }
  }

  // Ensure every token has a valid monotonic timestamp range via smooth interpolation
  const validIndices = [];
  for (let i = 0; i < timeline.length; i += 1) {
    if (timeline[i]) validIndices.push(i);
  }
  if (validIndices.length < Math.max(2, Math.floor(wordNodes.length * 0.25))) {
    return null;
  }

  const firstValid = validIndices[0];
  for (let i = 0; i < firstValid; i += 1) {
    timeline[i] = { startMs: 0, endMs: timeline[firstValid].startMs };
  }
  for (let v = 0; v < validIndices.length - 1; v += 1) {
    const a = validIndices[v];
    const b = validIndices[v + 1];
    const gap = b - a;
    if (gap > 1) {
      const span = Math.max(0, timeline[b].startMs - timeline[a].endMs);
      for (let i = a + 1; i < b; i += 1) {
        const frac0 = (i - a - 1) / (gap - 1);
        const frac1 = (i - a) / (gap - 1);
        timeline[i] = {
          startMs: timeline[a].endMs + span * frac0,
          endMs: timeline[a].endMs + span * frac1
        };
      }
    }
  }
  const lastValid = validIndices[validIndices.length - 1];
  for (let i = lastValid + 1; i < timeline.length; i += 1) {
    timeline[i] = {
      startMs: timeline[lastValid].endMs,
      endMs: timeline[lastValid].endMs + 250
    };
  }
  return timeline;
}

function findProportionalWordIndex(ratio) {
  const nodes = state.wordNodes;
  if (!nodes.length) return -1;
  const clamped = Math.max(0, Math.min(0.9999, ratio));
  const weights = nodes.map((n) => Math.max(1, (n.textContent || '').length + 1));
  const total = weights.reduce((a, b) => a + b, 0);
  const target = clamped * total;
  let acc = 0;
  for (let i = 0; i < nodes.length; i += 1) {
    acc += weights[i];
    if (target < acc) return i;
  }
  return nodes.length - 1;
}

function setActiveWord(idx) {
  const nodes = state.wordNodes;
  const shouldDim = state.isPlaying && idx >= 0 && nodes.length > 0;
  el.slideCard.classList.toggle('is-playing-words', shouldDim);

  if (idx === state.activeWordIndex && shouldDim) return;
  state.activeWordIndex = idx;

  for (let i = 0; i < nodes.length; i += 1) {
    nodes[i].classList.toggle('is-spoken', idx >= 0 && i < idx);
    nodes[i].classList.toggle('is-active-word', idx >= 0 && i === idx);
  }
}

function stopWordSyncLoop() {
  if (state.wordRafId !== null) {
    cancelAnimationFrame(state.wordRafId);
    state.wordRafId = null;
  }
}

function startWordSyncLoop(sessionId) {
  stopWordSyncLoop();
  const tick = () => {
    if (sessionId !== state.speechSessionId || !state.isPlaying || !state.audioEl) {
      state.wordRafId = null;
      return;
    }
    const audio = state.audioEl;
    const timeline = state.wordTimeline;
    if (timeline && timeline.length > 0) {
      const ms = audio.currentTime * 1000;
      let idx = 0;
      for (let i = 0; i < timeline.length; i += 1) {
        if (ms >= timeline[i].startMs) idx = i;
        else break;
      }
      setActiveWord(idx);
    } else if (audio.duration > 0) {
      setActiveWord(findProportionalWordIndex(audio.currentTime / audio.duration));
    }
    state.wordRafId = requestAnimationFrame(tick);
  };
  state.wordRafId = requestAnimationFrame(tick);
}

function syncCaptionVisibility() {
  const showFull = Boolean(state.prefs.showTranscript);
  el.transcriptBox.hidden = !showFull;
  el.ccToggleBtn.classList.toggle('is-on', showFull);
  el.ccToggleBtn.setAttribute('aria-pressed', String(showFull));
}

function renderTranscript() {
  el.transcriptBox.innerHTML = state.currentSentences
    .map((sent, idx) => `<span class="transcript-sent ${idx === state.activeSentenceIndex ? 'is-active' : ''}" data-sent="${idx}">${escapeHtml(sent)}</span>`)
    .join(' ');
  syncCaptionVisibility();
}

function highlightSentence(idx) {
  state.activeSentenceIndex = idx;
  const spans = el.transcriptBox.querySelectorAll('.transcript-sent');
  spans.forEach((span, i) => span.classList.toggle('is-active', i === idx));
  syncCaptionVisibility();
}

function hideCompletionOverlay() {
  el.completionOverlay.hidden = true;
}

function showCompletionOverlay() {
  const finished = state.deck.length;
  el.compSub.textContent = `${finished} / ${finished} ${t('caughtUpSub')}`;
  el.compSwitchLangBtn.textContent = t('switchLangCta');
  el.completionOverlay.hidden = false;
}

async function shareText(title, text, url, fallbackMsg) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    showNotice(fallbackMsg, 3200);
  } catch {
    showNotice(fallbackMsg, 3200);
  }
}

function shareCurrentStory() {
  const story = state.deck[state.currentIndex];
  if (!story) return;
  const copy = story[state.prefs.lang] || story.en;
  shareText(
    copy.headline,
    `${copy.headline}\n${copy.summary} — Brief25`,
    story.source?.url || window.location.href,
    t('shareCopied')
  );
}

function shareBrief25App() {
  shareText(
    'Brief25',
    state.prefs.lang === 'hi'
      ? 'Brief25 पर आज की टॉप 25 खबरें हिंदी और अंग्रेज़ी में सुनें।'
      : 'Listen to today’s Top 25 stories hands-free in English & Hindi on Brief25.',
    window.location.href,
    t('appShareCopied')
  );
}

function updateSaveButton() {
  const story = state.deck[state.currentIndex];
  const isSaved = story ? state.savedSet.has(story.id) : false;
  el.saveBtn.classList.toggle('is-on', isSaved);
  el.saveBtn.setAttribute('aria-pressed', String(isSaved));
  el.saveLabel.textContent = isSaved ? t('saved') : t('save');
  el.saveIcon.setAttribute('fill', isSaved ? 'currentColor' : 'none');
}

function toggleSaveCurrentStory() {
  const story = state.deck[state.currentIndex];
  if (!story) return;
  if (state.savedSet.has(story.id)) {
    state.savedSet.delete(story.id);
    showNotice(t('savedRemoved'), 2200);
  } else {
    state.savedSet.add(story.id);
    showNotice(t('savedAdded'), 2200);
  }
  savePrefs();
  updateSaveButton();
  renderQueueDrawer();
}

function renderQueueDrawer() {
  const lang = state.prefs.lang;
  const playedCount = state.deck.filter((s) => state.playedSet.has(s.id)).length;
  el.queueMeta.textContent = `${state.deck.length} ${t('stories')} • ${playedCount} ${t('played')}`;

  if (el.queueAllTab && el.queueSavedTab) {
    el.queueAllTab.textContent = t('allTab');
    el.queueSavedTab.textContent = `${t('savedTab')} (${state.savedSet.size})`;
    el.queueAllTab.classList.toggle('is-active', state.queueTab === 'all');
    el.queueSavedTab.classList.toggle('is-active', state.queueTab === 'saved');
  }

  const listStories = state.queueTab === 'saved'
    ? state.allStories.filter((s) => state.savedSet.has(s.id))
    : state.deck;

  if (listStories.length === 0) {
    el.queueList.innerHTML = `<div class="queue-empty">${escapeHtml(t('noSaved'))}</div>`;
    return;
  }

  const activeStoryId = state.deck[state.currentIndex]?.id;
  el.queueList.innerHTML = listStories.map((story, idx) => {
    const copy = story[lang] || story.en;
    const isCurrent = story.id === activeStoryId;
    const isPlayed = state.playedSet.has(story.id);
    const hasAudio = Boolean(copy.audioUrl);
    return `
      <button class="queue-item ${isCurrent ? 'is-current' : ''}" data-story-id="${story.id}" data-idx="${idx}" type="button">
        <span class="queue-num">${pad2(story.id)}</span>
        <img class="queue-thumb" src="${escapeHtml(resolveAssetUrl(story.image || ''))}" data-fallback="${escapeHtml(resolveAssetUrl(story.fallbackImage || ''))}" referrerpolicy="no-referrer" alt="" loading="lazy" />
        <div>
          <div class="queue-headline">${escapeHtml(copy.headline)}</div>
          <div class="queue-meta">
            <span>${escapeHtml(story.category[lang] || story.category.en)}</span>
            <span>•</span>
            <span>~${story.durationSec}s${hasAudio ? ' • 🎙' : ''}</span>
          </div>
        </div>
        <span class="queue-check">${isPlayed ? '✓' : ''}</span>
      </button>
    `;
  }).join('');

  el.queueList.querySelectorAll('.queue-thumb').forEach((thumb) => {
    thumb.addEventListener('error', () => {
      const fb = thumb.dataset.fallback;
      if (fb && !thumb.dataset.usedFallback) {
        thumb.dataset.usedFallback = '1';
        thumb.src = fb;
      } else {
        thumb.style.visibility = 'hidden';
      }
    });
  });
}

function applyUiLanguage() {
  const lang = state.prefs.lang;
  document.documentElement.lang = lang;

  el.langEnBtn.classList.toggle('is-active', lang === 'en');
  el.langHiBtn.classList.toggle('is-active', lang === 'hi');
  el.limit10Btn.classList.toggle('is-active', state.prefs.editionLimit === 10);
  el.limit25Btn.classList.toggle('is-active', state.prefs.editionLimit === 25);
  el.limit10Btn.textContent = t('top10');
  el.limit25Btn.textContent = t('top25');
  el.tapPlayLabel.textContent = t('tapPlay');

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    if (key) node.textContent = t(key);
  });

  if (state.edition?.editionLabel) {
    el.editionLabel.textContent = state.edition.editionLabel[lang] || state.edition.editionLabel.en;
  }
  el.loadLiveBtn.textContent = state.isLiveMode ? t('curated') : t('refresh');
  updateVoiceReadout();
}

function renderDock() {
  const totalSec = state.deck.reduce((sum, s) => sum + (s.durationSec || 30), 0);
  const elapsedSec = state.deck
    .slice(0, state.currentIndex)
    .reduce((sum, s) => sum + (s.durationSec || 30), 0) + Math.round((state.deck[state.currentIndex]?.durationSec || 30) * state.storyProgress);

  el.dockIndexText.textContent = `${pad2(state.currentIndex + 1)} / ${pad2(state.deck.length)}`;
  el.dockElapsedText.textContent = formatClock(elapsedSec);
  el.dockTotalText.textContent = `~${Math.max(1, Math.round(totalSec / 60))}m`;
  if (el.dockMeterFill) {
    const overallPct = totalSec > 0 ? Math.min(100, Math.round((elapsedSec / totalSec) * 100)) : 0;
    el.dockMeterFill.style.width = `${overallPct}%`;
  }
  syncCaptionVisibility();

  setHidden(el.playIcon, state.isPlaying);
  setHidden(el.pauseIcon, !state.isPlaying);
  el.playPauseBtn.setAttribute('aria-label', state.isPlaying ? 'Pause briefing' : 'Play briefing');
  el.speakingIndicator.hidden = !state.isPlaying;
  el.tapPlayOverlay.classList.toggle('is-hidden', state.isPlaying || state.hasStartedOnce);
  applyVolume();

  el.rateBtn.textContent = `${Number.isInteger(state.prefs.rate) ? state.prefs.rate.toFixed(1) : state.prefs.rate}x`;
  el.ambientBtn.classList.toggle('is-on', state.prefs.ambientEnabled);
  el.ambientBtn.setAttribute('aria-pressed', String(state.prefs.ambientEnabled));
  el.autoAdvanceBtn.classList.toggle('is-on', state.prefs.autoAdvance);
  el.autoAdvanceBtn.setAttribute('aria-pressed', String(state.prefs.autoAdvance));
}

const CATEGORY_BG_REELS = {
  india: ['/images/story-14.jpg', '/images/story-19.jpg', '/images/story-22.jpg'],
  economy: ['/images/story-15.jpg', '/images/story-20.jpg', '/images/story-14.jpg'],
  tech: ['/images/story-08.jpg', '/images/story-13.jpg', '/images/story-06.jpg'],
  world: ['/images/story-18.jpg', '/images/story-21.jpg', '/images/story-15.jpg'],
  sports: ['/images/story-05.jpg', '/images/story-19.jpg', '/images/story-22.jpg'],
  science: ['/images/story-06.jpg', '/images/story-13.jpg', '/images/story-08.jpg'],
  culture: ['/images/story-07.jpg', '/images/story-21.jpg', '/images/story-22.jpg']
};
const KB_CLASSES = ['kb-zoom-in', 'kb-pan-right', 'kb-zoom-out', 'kb-pan-left'];

function upgradeImageUrl(raw = '') {
  let u = String(raw || '').trim();
  if (/livemint\.com\/lm-img\//i.test(u)) {
    u = u.replace(/\/\d{2,4}x\d{2,4}\//i, '/1600x900/');
  }
  if (/ichef\.bbci\.co\.uk\//i.test(u)) {
    u = u
      .replace(/\/ace\/standard\/\d+\//i, '/ace/standard/1024/')
      .replace(/\/news\/\d+\//i, '/news/1024/');
  }
  return u;
}

function getStoryImageReel(story) {
  // Only include images that actually belong to this story (never crossfade unrelated stock photos!)
  const candidates = [
    story?.image,
    ...(Array.isArray(story?.images) ? story.images : [])
  ];
  const seen = new Set();
  const reel = [];
  for (const raw of candidates) {
    const url = upgradeImageUrl(resolveAssetUrl(raw || ''));
    if (!url || seen.has(url)) continue;
    seen.add(url);
    reel.push(url);
  }
  // Only use fallbackImage if this story has ZERO images of its own
  if (reel.length === 0) {
    const fb = resolveAssetUrl(story?.fallbackImage || (CATEGORY_BG_REELS[story?.categoryKey] || CATEGORY_BG_REELS.india)[0]);
    if (fb) reel.push(fb);
  }
  return reel;
}

function stopBackdropSlideshow() {
  state.bgSessionId += 1;
  if (state.bgTimer) {
    clearInterval(state.bgTimer);
    state.bgTimer = null;
  }
}

function preloadReelImage(url) {
  if (!url) return;
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.src = url;
}

function showBackdropSlide(sessionId, index, { immediate = false, single = false, fallbackUrl = '' } = {}) {
  if (sessionId !== state.bgSessionId || !state.bgReel.length) return;
  const safeIdx = ((index % state.bgReel.length) + state.bgReel.length) % state.bgReel.length;
  state.bgIndex = safeIdx;
  const url = state.bgReel[safeIdx];
  const motionClass = single ? 'kb-continuous' : KB_CLASSES[safeIdx % KB_CLASSES.length];

  const layer = document.createElement('img');
  layer.className = `slide-photo slide-photo-layer ${motionClass}`;
  layer.alt = '';
  layer.decoding = 'async';
  layer.referrerPolicy = 'no-referrer';

  let settled = false;
  const activate = () => {
    if (settled || sessionId !== state.bgSessionId) return;
    // Reject blurry low-res thumbnails automatically when higher-res slides or fallback exist
    if (layer.naturalWidth > 0 && layer.naturalWidth < 760) {
      if (state.bgReel.length > 1) {
        layer.remove();
        state.bgReel = state.bgReel.filter((u) => u !== url);
        showBackdropSlide(sessionId, safeIdx % state.bgReel.length, { immediate, single: state.bgReel.length === 1, fallbackUrl });
        return;
      }
      if (fallbackUrl && url !== fallbackUrl) {
        layer.remove();
        state.bgReel = [fallbackUrl];
        showBackdropSlide(sessionId, 0, { immediate: true, single: true, fallbackUrl: '' });
        return;
      }
    }
    settled = true;
    const oldLayers = [...el.slideBackdrop.querySelectorAll('.slide-photo-layer')];
    if (immediate) {
      layer.classList.add('is-active');
      oldLayers.forEach((old) => { if (old !== layer) old.remove(); });
    } else {
      requestAnimationFrame(() => layer.classList.add('is-active'));
      setTimeout(() => {
        if (sessionId !== state.bgSessionId) return;
        oldLayers.forEach((old) => { if (old !== layer) old.remove(); });
      }, 1250);
    }
    // Preload the next image in this story's background reel
    if (state.bgReel.length > 1) {
      preloadReelImage(state.bgReel[(safeIdx + 1) % state.bgReel.length]);
    }
  };

  layer.onload = activate;
  layer.onerror = () => {
    if (sessionId !== state.bgSessionId) return;
    layer.remove();
    state.bgReel = state.bgReel.filter((u) => u !== url);
    if (state.bgReel.length > 0) {
      showBackdropSlide(sessionId, safeIdx % state.bgReel.length, { immediate, single: state.bgReel.length === 1, fallbackUrl });
    } else if (fallbackUrl && url !== fallbackUrl) {
      state.bgReel = [fallbackUrl];
      showBackdropSlide(sessionId, 0, { immediate: true, single: true, fallbackUrl: '' });
    }
  };

  layer.src = url;
  el.slideBackdrop.appendChild(layer);
  if (layer.complete && layer.naturalWidth > 0) {
    activate();
  }
}

function startBackdropSlideshow(story) {
  stopBackdropSlideshow();
  const sessionId = state.bgSessionId;
  state.bgReel = getStoryImageReel(story);
  state.bgIndex = 0;
  const fallbackUrl = resolveAssetUrl(story?.fallbackImage || (CATEGORY_BG_REELS[story?.categoryKey] || CATEGORY_BG_REELS.india)[0]);

  el.slideBackdrop.innerHTML = buildEditorialSvg(story);
  if (!state.bgReel.length) return;

  const isSingle = state.bgReel.length === 1;
  showBackdropSlide(sessionId, 0, { immediate: true, single: isSingle, fallbackUrl });
  if (!isSingle) {
    state.bgTimer = setInterval(() => {
      if (document.hidden || sessionId !== state.bgSessionId) return;
      if (state.bgReel.length <= 1) {
        clearInterval(state.bgTimer);
        state.bgTimer = null;
        return;
      }
      showBackdropSlide(sessionId, state.bgIndex + 1, { immediate: false, single: false, fallbackUrl });
    }, 4200);
  }
}

function preloadNextImage() {
  const nextStory = state.deck[state.currentIndex + 1];
  if (nextStory?.image) {
    preloadReelImage(resolveAssetUrl(nextStory.image));
  }
}

function renderSlide({ animate = true } = {}) {
  const story = state.deck[state.currentIndex];
  if (!story) return;

  const lang = state.prefs.lang;
  const copy = story[lang] || story.en;

  state.currentSentences = splitSentences(copy.script);
  state.activeSentenceIndex = -1;

  // Crossfading Ken Burns multi-image background slideshow over editorial SVG base
  startBackdropSlideshow(story);
  preloadNextImage();

  el.storyCounter.textContent = `${pad2(state.currentIndex + 1)} / ${pad2(state.deck.length)}`;
  el.categoryBadge.textContent = story.category[lang] || story.category.en;
  el.publishedAgo.textContent = story.publishedAgo[lang] || story.publishedAgo.en;
  el.durationBadge.textContent = `~${story.durationSec}s`;
  el.storyHeadline.textContent = '';
  const headNodes = renderWordTokens(el.storyHeadline, copy.headline || '', 0);
  const normHead = normalizeWordToken(copy.headline || '');
  const normSum = normalizeWordToken(copy.summary || '');
  const showSummary = Boolean(copy.summary && normSum && normSum !== normHead);
  let sumNodes = [];
  if (showSummary) {
    el.storySummary.hidden = false;
    sumNodes = renderWordTokens(el.storySummary, copy.summary, headNodes.length);
  } else {
    el.storySummary.textContent = '';
    el.storySummary.hidden = true;
  }
  state.wordNodes = [...headNodes, ...sumNodes];
  state.wordTimeline = buildWordTimeline(state.wordNodes, copy.wordTimings);
  setActiveWord(-1);
  el.sourceName.textContent = story.source?.name || 'Source';
  el.sourceLink.href = story.source?.url || '#';

  renderTranscript();
  renderProgressBar();
  renderDock();
  updateSaveButton();
  updateVoiceReadout();
  renderQueueDrawer();
  updateMediaSession();

  if (animate) {
    const body = el.slideCard.querySelector('.slide-body');
    if (body) {
      body.style.animation = 'none';
      void body.offsetWidth;
      body.style.animation = '';
    }
  }
}

// =========================================================
// Media Session & Wake Lock
// =========================================================
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const story = state.deck[state.currentIndex];
  if (!story) return;

  const lang = state.prefs.lang;
  const copy = story[lang] || story.en;
  try {
    const artworkSrc = story.image
      ? new URL(resolveAssetUrl(story.image), window.location.href).href
      : buildMediaArtworkUrl(story);
    const artworkType = story.image?.endsWith('.jpg') || story.image?.endsWith('.jpeg')
      ? 'image/jpeg'
      : story.image?.endsWith('.webp')
        ? 'image/webp'
        : story.image
          ? 'image/png'
          : 'image/svg+xml';
    navigator.mediaSession.metadata = new MediaMetadata({
      title: copy.headline,
      artist: `${story.category[lang] || story.category.en} • ${story.source?.name || 'Brief25'}`,
      album: state.edition?.editionLabel?.[lang] || 'Brief25',
      artwork: [
        { src: artworkSrc, sizes: '512x512', type: artworkType }
      ]
    });
    navigator.mediaSession.playbackState = state.isPlaying ? 'playing' : 'paused';
  } catch {
    // Ignore unsupported MediaMetadata environments
  }
}

function setupMediaSessionHandlers() {
  if (!('mediaSession' in navigator)) return;
  const bind = (action, handler) => {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
  };
  bind('play', () => startPlayback());
  bind('pause', () => pausePlayback());
  bind('previoustrack', () => goToStory(state.currentIndex - 1));
  bind('nexttrack', () => goToStory(state.currentIndex + 1));
}

async function syncWakeLock() {
  if (!('wakeLock' in navigator)) return;
  if (state.prefs.wakeLockEnabled && state.isPlaying) {
    if (state.wakeLockSentinel) return;
    try {
      state.wakeLockSentinel = await navigator.wakeLock.request('screen');
      state.wakeLockSentinel.addEventListener('release', () => {
        state.wakeLockSentinel = null;
      });
    } catch {
      state.wakeLockSentinel = null;
    }
  } else if (state.wakeLockSentinel) {
    try { await state.wakeLockSentinel.release(); } catch {}
    state.wakeLockSentinel = null;
  }
}

// =========================================================
// Speech & Fallback Timer Engine (sessionId-guarded)
// =========================================================
function stopSpeechAndTimers() {
  state.speechSessionId += 1;
  stopWordSyncLoop();
  clearInterval(state.fallbackTimer);
  clearInterval(state.progressTimer);
  clearTimeout(state.startWatchdog);
  state.fallbackTimer = null;
  state.progressTimer = null;
  state.startWatchdog = null;
  setActiveWord(-1);

  if (state.audioEl) {
    try {
      state.audioEl.pause();
      state.audioEl.removeAttribute('src');
      state.audioEl.load();
    } catch {}
    state.audioEl = null;
  }

  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

function playRecordedAudio(sessionId, story, audioUrl) {
  const sentences = state.currentSentences;
  const resolvedUrl = resolveAssetUrl(audioUrl);
  const audio = new Audio(`${resolvedUrl}?v=${Date.now()}`);
  audio.playbackRate = state.prefs.rate;
  audio.volume = getEffectiveVolume();
  audio.muted = Boolean(state.prefs.muted);
  audio.preload = 'auto';
  state.audioEl = audio;

  audio.addEventListener('timeupdate', () => {
    if (sessionId !== state.speechSessionId || !state.isPlaying) return;
    if (audio.duration > 0) {
      const ratio = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
      state.storyProgress = ratio;
      const sentIdx = Math.min(Math.max(0, sentences.length - 1), Math.floor(ratio * sentences.length));
      if (sentIdx !== state.activeSentenceIndex) highlightSentence(sentIdx);
      updateActiveProgressFill();
      renderDock();
    }
  });

  audio.addEventListener('playing', () => {
    if (sessionId !== state.speechSessionId || !state.isPlaying) return;
    startWordSyncLoop(sessionId);
  });

  audio.addEventListener('ended', () => {
    if (sessionId !== state.speechSessionId) return;
    stopWordSyncLoop();
    setActiveWord(-1);
    state.audioEl = null;
    handleStoryComplete(sessionId);
  });

  audio.addEventListener('error', () => {
    if (sessionId !== state.speechSessionId || !state.isPlaying) return;
    state.audioEl = null;
    // Fallback cleanly to female TTS / timer if recorded file fails
    speakViaSpeechSynthesis(sessionId, story);
  });

  // Preload next story's recorded audio if available
  const nextStory = state.deck[state.currentIndex + 1];
  const nextAudioUrl = nextStory?.[state.prefs.lang]?.audioUrl;
  if (nextAudioUrl) {
    const pre = new Audio(resolveAssetUrl(nextAudioUrl));
    pre.preload = 'auto';
  }

  audio.play().catch(() => {
    if (sessionId !== state.speechSessionId || !state.isPlaying) return;
    state.audioEl = null;
    speakViaSpeechSynthesis(sessionId, story);
  });
}

function runFallbackTimer(sessionId, story) {
  if (sessionId !== state.speechSessionId || !state.isPlaying) return;

  const lang = state.prefs.lang;
  const sentences = state.currentSentences.length ? state.currentSentences : [story[lang]?.summary || ''];
  const totalMs = Math.max(8000, ((story.durationSec || 28) * 1000) / state.prefs.rate);
  const startedAt = Date.now();

  updateVoiceReadout();
  showNotice(t('timerFallback'), 5500);

  clearInterval(state.fallbackTimer);
  state.fallbackTimer = setInterval(() => {
    if (sessionId !== state.speechSessionId || !state.isPlaying) {
      clearInterval(state.fallbackTimer);
      return;
    }
    const elapsed = Date.now() - startedAt;
    const ratio = Math.min(1, elapsed / totalMs);
    state.storyProgress = ratio;
    const sentIdx = Math.min(sentences.length - 1, Math.floor(ratio * sentences.length));
    if (sentIdx !== state.activeSentenceIndex) highlightSentence(sentIdx);
    setActiveWord(findProportionalWordIndex(ratio));
    updateActiveProgressFill();
    renderDock();

    if (ratio >= 1) {
      clearInterval(state.fallbackTimer);
      handleStoryComplete(sessionId);
    }
  }, 180);
}

function handleStoryComplete(sessionId) {
  if (sessionId !== state.speechSessionId) return;
  const story = state.deck[state.currentIndex];
  if (story) {
    state.playedSet.add(story.id);
    savePrefs();
  }
  state.storyProgress = 1;
  updateActiveProgressFill();
  renderQueueDrawer();

  if (state.prefs.autoAdvance && state.currentIndex < state.deck.length - 1) {
    goToStory(state.currentIndex + 1, { autoPlay: true, chime: true, startDelayMs: 350 });
  } else {
    state.isPlaying = false;
    highlightSentence(-1);
    renderDock();
    updateAmbientDucking();
    updateMediaSession();
    syncWakeLock();
    if (state.currentIndex >= state.deck.length - 1 && state.deck.length > 0) {
      showCompletionOverlay();
    }
  }
}

function speakCurrentStory() {
  stopSpeechAndTimers();
  const sessionId = state.speechSessionId;
  const story = state.deck[state.currentIndex];
  if (!story || !state.isPlaying) return;

  const lang = state.prefs.lang;
  state.storyProgress = 0;
  highlightSentence(0);
  updateActiveProgressFill();
  renderDock();

  // Path A: Prefer real studio-recorded voiceover when available
  const audioUrl = story[lang]?.audioUrl;
  if (audioUrl) {
    playRecordedAudio(sessionId, story, audioUrl);
    return;
  }

  // Path B: Female-only browser speech synthesis with timer fallback
  speakViaSpeechSynthesis(sessionId, story);
}

function speakViaSpeechSynthesis(sessionId, story) {
  const lang = state.prefs.lang;
  const sentences = state.currentSentences;
  const canUseSpeech = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  const voice = getSelectedVoice(lang);

  // Enforce female-only voice: if voices are loaded and no female voice exists (or Hindi lacks one), use synced timer fallback
  if (!canUseSpeech || (state.voices.length > 0 && !voice) || (lang === 'hi' && !voice)) {
    runFallbackTimer(sessionId, story);
    return;
  }

  let index = 0;
  let anyBoundaryStarted = false;

  // Watchdog: if the browser speech engine stays silent, pivot cleanly to fallback timer
  state.startWatchdog = setTimeout(() => {
    if (sessionId === state.speechSessionId && state.isPlaying && !anyBoundaryStarted) {
      try { window.speechSynthesis.cancel(); } catch {}
      runFallbackTimer(sessionId, story);
    }
  }, 2400);

  const speakSentence = () => {
    if (sessionId !== state.speechSessionId || !state.isPlaying) return;
    if (index >= sentences.length) {
      handleStoryComplete(sessionId);
      return;
    }

    const sentence = sentences[index];
    highlightSentence(index);
    state.storyProgress = index / Math.max(1, sentences.length);
    updateActiveProgressFill();
    renderDock();

    const utter = new SpeechSynthesisUtterance(sanitizeForSpeech(sentence, lang) || sentence);
    utter.lang = voice?.lang || (lang === 'hi' ? 'hi-IN' : 'en-IN');
    if (voice) utter.voice = voice;
    utter.rate = state.prefs.rate;
    utter.volume = getEffectiveVolume();
    utter.pitch = 1.0;

    utter.onstart = () => {
      if (sessionId !== state.speechSessionId) return;
      anyBoundaryStarted = true;
      clearTimeout(state.startWatchdog);
      setActiveWord(findProportionalWordIndex(index / Math.max(1, sentences.length)));
    };

    utter.onboundary = (evt) => {
      if (sessionId !== state.speechSessionId || !state.isPlaying) return;
      if (evt.name === 'word') {
        const sentFrac = Math.min(1, (evt.charIndex || 0) / Math.max(1, sentence.length));
        const overall = (index + sentFrac) / Math.max(1, sentences.length);
        setActiveWord(findProportionalWordIndex(overall));
      }
    };

    utter.onend = () => {
      if (sessionId !== state.speechSessionId || !state.isPlaying) return;
      anyBoundaryStarted = true;
      clearTimeout(state.startWatchdog);
      index += 1;
      state.storyProgress = index / Math.max(1, sentences.length);
      updateActiveProgressFill();
      setTimeout(speakSentence, 140);
    };

    utter.onerror = (evt) => {
      if (sessionId !== state.speechSessionId || !state.isPlaying) return;
      if (evt.error === 'interrupted' || evt.error === 'canceled') return;
      clearTimeout(state.startWatchdog);
      runFallbackTimer(sessionId, story);
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      runFallbackTimer(sessionId, story);
    }
  };

  speakSentence();
}

function startPlayback() {
  hideCompletionOverlay();
  state.hasStartedOnce = true;
  state.isPlaying = true;
  if (state.prefs.ambientEnabled) startAmbientBed();
  updateAmbientDucking();
  renderDock();
  updateMediaSession();
  syncWakeLock();
  speakCurrentStory();
}

function pausePlayback() {
  state.isPlaying = false;
  stopSpeechAndTimers();
  updateAmbientDucking();
  renderDock();
  updateMediaSession();
  syncWakeLock();
}

function togglePlayback() {
  if (state.isPlaying) pausePlayback();
  else startPlayback();
}

function handlePrevStory() {
  // Spotify-style smart Previous: restart current story if > 12% through
  if (state.storyProgress > 0.12) {
    state.storyProgress = 0;
    highlightSentence(0);
    updateActiveProgressFill();
    renderDock();
    showNotice(t('restartedStory'), 1800);
    if (state.isPlaying) {
      speakCurrentStory();
    }
    return;
  }
  goToStory(state.currentIndex - 1);
}

function goToStoryById(storyId, { autoPlay = true } = {}) {
  let idx = state.deck.findIndex((s) => s.id === storyId);
  if (idx < 0) {
    // Expand deck so bookmarked story outside Top 10 / active category opens immediately
    state.activeCategory = 'all';
    const fullIdx = state.allStories.findIndex((s) => s.id === storyId);
    if (fullIdx >= state.prefs.editionLimit) {
      state.prefs.editionLimit = 25;
      savePrefs();
    }
    computeDeck();
    applyUiLanguage();
    renderCategories();
    idx = state.deck.findIndex((s) => s.id === storyId);
  }
  if (idx >= 0) {
    goToStory(idx, { autoPlay, chime: true });
  }
}

function goToStory(targetIndex, { autoPlay = state.isPlaying, chime = true, startDelayMs = 0 } = {}) {
  if (state.deck.length === 0) return;
  hideCompletionOverlay();
  const clamped = Math.max(0, Math.min(state.deck.length - 1, targetIndex));
  const changed = clamped !== state.currentIndex;
  state.currentIndex = clamped;
  state.storyProgress = 0;

  if (chime && changed && (autoPlay || state.hasStartedOnce)) {
    playTransitionChime();
  }

  renderSlide({ animate: true });
  if (autoPlay) {
    state.hasStartedOnce = true;
    state.isPlaying = true;
    if (state.prefs.ambientEnabled) startAmbientBed();
    updateAmbientDucking();
    syncWakeLock();
    if (startDelayMs > 0) {
      stopSpeechAndTimers();
      const delayedSid = state.speechSessionId;
      state.startWatchdog = setTimeout(() => {
        if (delayedSid === state.speechSessionId && state.isPlaying) {
          speakCurrentStory();
        }
      }, startDelayMs);
    } else {
      speakCurrentStory();
    }
  } else {
    stopSpeechAndTimers();
    renderDock();
  }
}

function switchLanguage(newLang) {
  if (state.prefs.lang === newLang) return;
  state.prefs.lang = newLang;
  savePrefs();
  applyUiLanguage();
  renderCategories();
  renderSlide({ animate: false });

  if (state.isPlaying) {
    speakCurrentStory();
  }
  updateKeyPointsContent();
}

function setEditionLimit(limit) {
  if (state.prefs.editionLimit === limit) return;
  const currentStoryId = state.deck[state.currentIndex]?.id;
  state.prefs.editionLimit = limit;
  savePrefs();
  applyUiLanguage();
  computeDeck();
  const nextIdx = state.deck.findIndex((s) => s.id === currentStoryId);
  state.currentIndex = nextIdx >= 0 ? nextIdx : 0;
  state.storyProgress = 0;
  renderCategories();
  renderSlide({ animate: true });
  if (state.isPlaying) speakCurrentStory();
}

// =========================================================
// Modals & Drawer
// =========================================================
function closeAllOverlays() {
  el.overlayBackdrop.hidden = true;
  el.queueDrawer.classList.remove('is-open');
  el.queueDrawer.setAttribute('aria-hidden', 'true');
  el.keyPointsModal.classList.remove('is-open');
  el.keyPointsModal.setAttribute('aria-hidden', 'true');
  el.settingsModal.classList.remove('is-open');
  el.settingsModal.setAttribute('aria-hidden', 'true');
}

function openQueueDrawer() {
  closeAllOverlays();
  renderQueueDrawer();
  el.overlayBackdrop.hidden = false;
  el.queueDrawer.classList.add('is-open');
  el.queueDrawer.setAttribute('aria-hidden', 'false');
}

function updateKeyPointsContent() {
  const story = state.deck[state.currentIndex];
  if (!story) return;
  const lang = state.prefs.lang;
  const copy = story[lang] || story.en;
  el.kpCategory.textContent = story.category[lang] || story.category.en;
  el.kpTitle.textContent = copy.headline;
  el.kpList.innerHTML = (copy.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('');
  el.kpSourceLink.textContent = `${story.source?.name || 'Source'} ↗`;
  el.kpSourceLink.href = story.source?.url || '#';
}

function openKeyPointsModal() {
  closeAllOverlays();
  updateKeyPointsContent();
  el.overlayBackdrop.hidden = false;
  el.keyPointsModal.classList.add('is-open');
  el.keyPointsModal.setAttribute('aria-hidden', 'false');
}

function openSettingsModal() {
  closeAllOverlays();
  populateVoiceSelects();
  el.chimeToggle.checked = state.prefs.chimeEnabled;
  el.wakeLockToggle.checked = state.prefs.wakeLockEnabled;
  el.overlayBackdrop.hidden = false;
  el.settingsModal.classList.add('is-open');
  el.settingsModal.setAttribute('aria-hidden', 'false');
}

// =========================================================
// Data Loading
// =========================================================
async function loadEdition({ live = false } = {}) {
  try {
    let data = null;
    const isLocalServer = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (live) {
      const res = await fetch('/api/stories?live=1', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      data = await res.json();
      state.isStaticHost = false;
    } else if (isLocalServer) {
      try {
        const res = await fetch('/api/stories', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) throw new Error('Static host');
        data = await res.json();
        state.isStaticHost = false;
      } catch {
        const staticRes = await fetch('./edition.json', { cache: 'no-store' });
        if (!staticRes.ok) throw new Error(`HTTP ${staticRes.status}`);
        data = await staticRes.json();
        state.isStaticHost = true;
      }
    } else {
      const staticRes = await fetch('./edition.json', { cache: 'no-store' });
      if (!staticRes.ok) throw new Error(`HTTP ${staticRes.status}`);
      data = await staticRes.json();
      state.isStaticHost = true;
    }

    // Hide local-only Creator Studio & live RSS controls on public static hosting
    const studioLink = document.querySelector('.studio-link-btn');
    if (studioLink) studioLink.hidden = Boolean(state.isStaticHost);
    const liveRow = el.loadLiveBtn?.closest('.toggle-row');
    if (liveRow) liveRow.hidden = Boolean(state.isStaticHost);

    state.edition = data;
    state.allStories = Array.isArray(data.stories) ? data.stories : [];
    state.isLiveMode = Boolean(data.liveMode);
    state.currentIndex = 0;
    state.storyProgress = 0;
    computeDeck();
    applyUiLanguage();
    renderCategories();
    renderSlide({ animate: true });

    if (live && data.liveFallback) {
      showNotice(t('liveFallbackNotice'), 7000);
    } else if (live && data.liveMode) {
      showNotice(t('liveLoadedNotice'), 7000);
    } else {
      hideNotice();
    }

    if (state.isPlaying) speakCurrentStory();
  } catch (err) {
    el.storyHeadline.textContent = 'Unable to load briefing data';
    el.storySummary.textContent = err.message;
  }
}

// =========================================================
// Event Listeners
// =========================================================
function bindEvents() {
  el.langEnBtn.addEventListener('click', () => switchLanguage('en'));
  el.langHiBtn.addEventListener('click', () => switchLanguage('hi'));
  el.limit10Btn.addEventListener('click', () => setEditionLimit(10));
  el.limit25Btn.addEventListener('click', () => setEditionLimit(25));

  el.playPauseBtn.addEventListener('click', togglePlayback);
  el.tapPlayOverlay.addEventListener('click', startPlayback);
  el.prevBtn.addEventListener('click', handlePrevStory);
  el.nextBtn.addEventListener('click', () => goToStory(state.currentIndex + 1));
  el.prevZone.addEventListener('click', handlePrevStory);
  el.nextZone.addEventListener('click', () => goToStory(state.currentIndex + 1));

  el.rateBtn.addEventListener('click', () => {
    const idx = RATES.indexOf(state.prefs.rate);
    state.prefs.rate = RATES[(idx + 1) % RATES.length];
    savePrefs();
    renderDock();
    if (state.isPlaying) speakCurrentStory();
  });

  const handleVolumeInput = (e) => {
    const val = Math.max(0, Math.min(1, Number(e.target.value)));
    state.prefs.volume = Number.isFinite(val) ? val : 1.0;
    state.prefs.muted = state.prefs.volume === 0;
    savePrefs();
    applyVolume();
  };
  if (el.volumeSlider) el.volumeSlider.addEventListener('input', handleVolumeInput);
  if (el.settingsVolumeSlider) el.settingsVolumeSlider.addEventListener('input', handleVolumeInput);
  if (el.muteBtn) {
    el.muteBtn.addEventListener('click', () => {
      if (state.prefs.muted || state.prefs.volume === 0) {
        state.prefs.muted = false;
        if (state.prefs.volume === 0) state.prefs.volume = 0.8;
      } else {
        state.prefs.muted = true;
      }
      savePrefs();
      applyVolume();
    });
  }

  el.ambientBtn.addEventListener('click', () => {
    state.prefs.ambientEnabled = !state.prefs.ambientEnabled;
    savePrefs();
    if (state.prefs.ambientEnabled) startAmbientBed();
    else stopAmbientBed();
    updateAmbientDucking();
    renderDock();
  });

  el.autoAdvanceBtn.addEventListener('click', () => {
    state.prefs.autoAdvance = !state.prefs.autoAdvance;
    savePrefs();
    renderDock();
  });

  el.categoryStrip.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-pill');
    if (!btn) return;
    state.activeCategory = btn.dataset.cat;
    state.currentIndex = 0;
    state.storyProgress = 0;
    computeDeck();
    renderCategories();
    renderSlide({ animate: true });
    if (state.isPlaying) speakCurrentStory();
  });

  el.progressBar.addEventListener('click', (e) => {
    const seg = e.target.closest('.prog-seg');
    if (!seg) return;
    goToStory(Number(seg.dataset.idx));
  });

  el.queueBtn.addEventListener('click', openQueueDrawer);
  el.closeQueueBtn.addEventListener('click', closeAllOverlays);
  el.queueAllTab.addEventListener('click', () => {
    state.queueTab = 'all';
    renderQueueDrawer();
  });
  el.queueSavedTab.addEventListener('click', () => {
    state.queueTab = 'saved';
    renderQueueDrawer();
  });
  el.queueList.addEventListener('click', (e) => {
    const item = e.target.closest('.queue-item');
    if (!item) return;
    const storyId = Number(item.dataset.storyId);
    closeAllOverlays();
    goToStoryById(storyId, { autoPlay: true });
  });

  el.saveBtn.addEventListener('click', toggleSaveCurrentStory);

  el.keyPointsBtn.addEventListener('click', openKeyPointsModal);
  el.closeKpBtn.addEventListener('click', closeAllOverlays);

  el.ccToggleBtn.addEventListener('click', () => {
    state.prefs.showTranscript = !state.prefs.showTranscript;
    savePrefs();
    syncCaptionVisibility();
  });

  el.shareBtn.addEventListener('click', shareCurrentStory);
  el.closeCompBtn.addEventListener('click', hideCompletionOverlay);
  el.compReplayBtn.addEventListener('click', () => {
    hideCompletionOverlay();
    goToStory(0, { autoPlay: true, chime: true });
  });
  el.compSwitchLangBtn.addEventListener('click', () => {
    hideCompletionOverlay();
    switchLanguage(state.prefs.lang === 'en' ? 'hi' : 'en');
    goToStory(0, { autoPlay: true, chime: true });
  });
  el.compShareBtn.addEventListener('click', shareBrief25App);

  el.settingsBtn.addEventListener('click', openSettingsModal);
  el.closeSettingsBtn.addEventListener('click', closeAllOverlays);
  el.overlayBackdrop.addEventListener('click', closeAllOverlays);

  el.enVoiceSelect.addEventListener('change', (e) => {
    state.prefs.enVoiceURI = e.target.value;
    savePrefs();
    updateVoiceReadout();
    if (state.isPlaying && state.prefs.lang === 'en') speakCurrentStory();
  });

  el.hiVoiceSelect.addEventListener('change', (e) => {
    state.prefs.hiVoiceURI = e.target.value;
    savePrefs();
    updateVoiceReadout();
    if (state.isPlaying && state.prefs.lang === 'hi') speakCurrentStory();
  });

  el.chimeToggle.addEventListener('change', (e) => {
    state.prefs.chimeEnabled = e.target.checked;
    savePrefs();
  });

  el.wakeLockToggle.addEventListener('change', (e) => {
    state.prefs.wakeLockEnabled = e.target.checked;
    savePrefs();
    syncWakeLock();
  });

  el.loadLiveBtn.addEventListener('click', () => {
    closeAllOverlays();
    loadEdition({ live: !state.isLiveMode });
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    if (e.key === 'Escape') {
      closeAllOverlays();
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      togglePlayback();
    } else if (e.key === 'ArrowRight') {
      goToStory(state.currentIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      goToStory(state.currentIndex - 1);
    } else if (e.key.toLowerCase() === 'l') {
      switchLanguage(state.prefs.lang === 'en' ? 'hi' : 'en');
    } else if (e.key.toLowerCase() === 'm') {
      el.ambientBtn.click();
    } else if (e.key.toLowerCase() === 'q') {
      if (el.queueDrawer.classList.contains('is-open')) closeAllOverlays();
      else openQueueDrawer();
    } else if (e.key.toLowerCase() === 'k') {
      if (el.keyPointsModal.classList.contains('is-open')) closeAllOverlays();
      else openKeyPointsModal();
    } else if (e.key.toLowerCase() === 'c') {
      el.ccToggleBtn.click();
    } else if (e.key.toLowerCase() === 'b') {
      toggleSaveCurrentStory();
    }
  });

  // Touch swipe navigation on slideshow card
  el.slideCard.addEventListener('touchstart', (e) => {
    state.touchStartX = e.changedTouches[0].clientX;
    state.touchStartY = e.changedTouches[0].clientY;
  }, { passive: true });

  el.slideCard.addEventListener('touchend', (e) => {
    if (state.touchStartX === null) return;
    const dx = e.changedTouches[0].clientX - state.touchStartX;
    const dy = e.changedTouches[0].clientY - state.touchStartY;
    state.touchStartX = null;
    state.touchStartY = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goToStory(state.currentIndex + 1);
      else goToStory(state.currentIndex - 1);
    }
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncWakeLock();
  });
}

// =========================================================
// Bootstrap
// =========================================================
function init() {
  bindEvents();
  setupMediaSessionHandlers();
  loadSystemVoices();
  if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = loadSystemVoices;
  }
  applyUiLanguage();
  applyVolume();
  loadEdition({ live: false });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
