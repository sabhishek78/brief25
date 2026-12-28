const state = {
  stories: [],
  selectedId: 1,
  lang: 'en',
  isRecording: false,
  isRecordingSample: false,
  mediaRecorder: null,
  mediaStream: null,
  chunks: [],
  pendingBlob: null,
  pendingObjectUrl: null,
  timerInterval: null,
  recStartedAt: 0,
  audioCtx: null,
  analyser: null,
  vuRaf: null,
  clonePollTimer: null,
  cloneStatus: null
};

const el = {
  progressStats: document.getElementById('progressStats'),
  refreshRssBtn: document.getElementById('refreshRssBtn'),
  exportYtBtn: document.getElementById('exportYtBtn'),
  restoreCuratedBtn: document.getElementById('restoreCuratedBtn'),
  langEnBtn: document.getElementById('langEnBtn'),
  langHiBtn: document.getElementById('langHiBtn'),
  storyList: document.getElementById('storyList'),
  storyRankPill: document.getElementById('storyRankPill'),
  storyCatPill: document.getElementById('storyCatPill'),
  savedStatusPill: document.getElementById('savedStatusPill'),
  editScriptToggle: document.getElementById('editScriptToggle'),
  storyHeadline: document.getElementById('storyHeadline'),
  storySummary: document.getElementById('storySummary'),
  prompterView: document.getElementById('prompterView'),
  prompterText: document.getElementById('prompterText'),
  scriptEditor: document.getElementById('scriptEditor'),
  editHeadlineInput: document.getElementById('editHeadlineInput'),
  editSummaryInput: document.getElementById('editSummaryInput'),
  editScriptInput: document.getElementById('editScriptInput'),
  saveScriptBtn: document.getElementById('saveScriptBtn'),
  cancelScriptBtn: document.getElementById('cancelScriptBtn'),
  vuFill: document.getElementById('vuFill'),
  recTimer: document.getElementById('recTimer'),
  recordBtn: document.getElementById('recordBtn'),
  recordBtnLabel: document.getElementById('recordBtnLabel'),
  saveAudioBtn: document.getElementById('saveAudioBtn'),
  deleteAudioBtn: document.getElementById('deleteAudioBtn'),
  nextStoryBtn: document.getElementById('nextStoryBtn'),
  audioPreviewWrap: document.getElementById('audioPreviewWrap'),
  previewLabel: document.getElementById('previewLabel'),
  audioPreview: document.getElementById('audioPreview'),
  studioToast: document.getElementById('studioToast'),
  // Voice Clone panel
  engineStatusPill: document.getElementById('engineStatusPill'),
  copySetupBtn: document.getElementById('copySetupBtn'),
  recordSampleBtn: document.getElementById('recordSampleBtn'),
  recordSampleLabel: document.getElementById('recordSampleLabel'),
  uploadSampleInput: document.getElementById('uploadSampleInput'),
  deleteSampleBtn: document.getElementById('deleteSampleBtn'),
  samplePreviewWrap: document.getElementById('samplePreviewWrap'),
  samplePreview: document.getElementById('samplePreview'),
  sampleMeta: document.getElementById('sampleMeta'),
  genCurrentBtn: document.getElementById('genCurrentBtn'),
  genTop10EnBtn: document.getElementById('genTop10EnBtn'),
  genTop10HiBtn: document.getElementById('genTop10HiBtn'),
  genTop25Btn: document.getElementById('genTop25Btn'),
  cloneProgressWrap: document.getElementById('cloneProgressWrap'),
  cloneProgressFill: document.getElementById('cloneProgressFill'),
  cloneProgressText: document.getElementById('cloneProgressText'),
  cancelCloneBtn: document.getElementById('cancelCloneBtn'),
  cloneToast: document.getElementById('cloneToast')
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, isError = false) {
  el.studioToast.textContent = msg;
  el.studioToast.classList.toggle('is-error', isError);
  el.studioToast.hidden = false;
}

function showCloneToast(msg, isError = false) {
  el.cloneToast.textContent = msg;
  el.cloneToast.classList.toggle('is-error', isError);
  el.cloneToast.hidden = false;
}

// Pure-JS converter: any browser-decodable audio Blob -> 22.05 kHz mono 16-bit PCM WAV (zero ffmpeg needed)
async function audioBlobToMonoWav(blob, targetRate = 22050) {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioContextClass();
  let decoded;
  try {
    decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
  } finally {
    ctx.close().catch(() => {});
  }

  const length = Math.max(1, Math.ceil(decoded.duration * targetRate));
  const offline = new OfflineAudioContext(1, length, targetRate);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();
  const samples = rendered.getChannelData(0);

  const wavBuffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(wavBuffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([wavBuffer], { type: 'audio/wav' });
}

function clearPendingTake() {
  if (state.pendingObjectUrl) {
    URL.revokeObjectURL(state.pendingObjectUrl);
    state.pendingObjectUrl = null;
  }
  state.pendingBlob = null;
  el.saveAudioBtn.disabled = true;
}

function getSelectedStory() {
  return state.stories.find((s) => s.id === state.selectedId) || state.stories[0] || null;
}

function renderStats() {
  const total = state.stories.length;
  const enCount = state.stories.filter((s) => Boolean(s.en?.audioUrl)).length;
  const hiCount = state.stories.filter((s) => Boolean(s.hi?.audioUrl)).length;
  el.progressStats.textContent = `${enCount}/${total} EN • ${hiCount}/${total} HI recorded`;
}

function renderStoryList() {
  el.storyList.innerHTML = state.stories.map((story) => {
    const copy = story[state.lang] || story.en;
    const selected = story.id === state.selectedId ? 'is-selected' : '';
    const badges = [
      story.en?.audioUrl ? '<span class="rec-chip">🎙 EN</span>' : '',
      story.hi?.audioUrl ? '<span class="rec-chip">🎙 HI</span>' : ''
    ].filter(Boolean).join('');

    return `
      <button class="story-item ${selected}" data-id="${story.id}" type="button">
        <span class="story-num">${pad2(story.id)}</span>
        <span class="story-item-body">
          <div class="story-item-title">${escapeHtml(copy.headline)}</div>
          ${badges ? `<div class="story-badges">${badges}</div>` : ''}
        </span>
      </button>
    `;
  }).join('');
}

function renderBooth() {
  const story = getSelectedStory();
  if (!story) return;

  const copy = story[state.lang] || story.en;
  el.langEnBtn.classList.toggle('is-active', state.lang === 'en');
  el.langHiBtn.classList.toggle('is-active', state.lang === 'hi');
  el.storyRankPill.textContent = `${pad2(story.id)} / ${pad2(state.stories.length)}`;
  el.storyCatPill.textContent = story.category?.[state.lang] || story.category?.en || '';
  el.storyHeadline.textContent = copy.headline;
  el.storySummary.textContent = copy.summary;
  el.prompterText.textContent = copy.script;

  const hasSaved = Boolean(copy.audioUrl);
  el.savedStatusPill.hidden = !hasSaved;
  el.deleteAudioBtn.hidden = !hasSaved;

  if (state.pendingObjectUrl) {
    el.previewLabel.textContent = 'New take (not saved yet)';
    el.audioPreview.src = state.pendingObjectUrl;
    el.audioPreviewWrap.hidden = false;
  } else if (hasSaved) {
    el.previewLabel.textContent = `Saved ${state.lang.toUpperCase()} audio (${copy.audioUrl})`;
    el.audioPreview.src = `${copy.audioUrl}?t=${Date.now()}`;
    el.audioPreviewWrap.hidden = false;
  } else {
    el.audioPreview.removeAttribute('src');
    el.audioPreviewWrap.hidden = true;
  }

  renderStats();
  renderStoryList();
}

function stopMicMonitoring() {
  cancelAnimationFrame(state.vuRaf);
  state.vuRaf = null;
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  el.vuFill.style.width = '0%';
  if (state.audioCtx) {
    state.audioCtx.close().catch(() => {});
    state.audioCtx = null;
    state.analyser = null;
  }
  if (state.mediaStream) {
    state.mediaStream.getTracks().forEach((t) => t.stop());
    state.mediaStream = null;
  }
}

function pickMimeType() {
  const options = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus'
  ];
  return options.find((type) => window.MediaRecorder?.isTypeSupported?.(type)) || '';
}

async function beginCapture({ forSample = false } = {}) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    const msg = 'Your browser does not support microphone recording. Try Chrome or Edge.';
    if (forSample) showCloneToast(msg, true);
    else showToast(msg, true);
    return;
  }
  if (!forSample) clearPendingTake();

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.mediaStream = stream;
    state.chunks = [];

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      state.audioCtx = new AudioContextClass();
      const source = state.audioCtx.createMediaStreamSource(stream);
      const analyser = state.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      state.analyser = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tickVu = () => {
        if (!state.analyser) return;
        state.analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        el.vuFill.style.width = `${Math.min(100, Math.round(avg * 1.9))}%`;
        state.vuRaf = requestAnimationFrame(tickVu);
      };
      tickVu();
    }

    const mimeType = pickMimeType();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

    recorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) state.chunks.push(evt.data);
    };

    recorder.onstop = async () => {
      stopMicMonitoring();
      const finalType = recorder.mimeType || mimeType || 'audio/webm';
      const blob = new Blob(state.chunks, { type: finalType });
      const wasSample = state.isRecordingSample;
      state.isRecording = false;
      state.isRecordingSample = false;

      if (wasSample) {
        el.recordSampleBtn.classList.remove('is-recording');
        el.recordSampleLabel.textContent = 'Record Voice Sample';
        await uploadVoiceSampleBlob(blob);
      } else {
        state.pendingBlob = blob;
        state.pendingObjectUrl = URL.createObjectURL(blob);
        el.recordBtn.classList.remove('is-recording');
        el.recordBtnLabel.textContent = 'Re-record';
        el.saveAudioBtn.disabled = blob.size === 0;
        showToast(`Take recorded (${Math.round(blob.size / 1024)} KB). Preview and click "Save to Story".`);
        renderBooth();
      }
    };

    state.mediaRecorder = recorder;
    state.isRecording = true;
    state.isRecordingSample = forSample;
    state.recStartedAt = Date.now();
    el.recTimer.textContent = '0:00';

    if (forSample) {
      el.recordSampleBtn.classList.add('is-recording');
      el.recordSampleLabel.textContent = 'Stop Sample';
      showCloneToast('Recording voice sample… speak naturally for 15–45 seconds, then click Stop.');
    } else {
      el.recordBtn.classList.add('is-recording');
      el.recordBtnLabel.textContent = 'Stop Recording';
      el.studioToast.hidden = true;
    }

    state.timerInterval = setInterval(() => {
      el.recTimer.textContent = formatClock((Date.now() - state.recStartedAt) / 1000);
    }, 250);

    recorder.start(150);
  } catch (err) {
    stopMicMonitoring();
    const msg = `Microphone access denied or unavailable: ${err.message}`;
    if (forSample) showCloneToast(msg, true);
    else showToast(msg, true);
  }
}

function stopRecording() {
  if (state.mediaRecorder && state.mediaRecorder.state !== 'inactive') {
    state.mediaRecorder.stop();
  }
}

async function uploadVoiceSampleBlob(rawBlob) {
  try {
    showCloneToast('Converting sample to 22.05 kHz mono WAV…');
    const wavBlob = await audioBlobToMonoWav(rawBlob, 22050);
    const res = await fetch('/api/studio/voice-sample', {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav' },
      body: wavBlob
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    showCloneToast(`Voice sample saved (${Math.round(data.bytes / 1024)} KB WAV). Ready for cloning!`);
    await refreshCloneStatus();
  } catch (err) {
    showCloneToast(`Could not process/save voice sample: ${err.message}`, true);
  }
}

async function refreshCloneStatus() {
  try {
    const res = await fetch('/api/studio/voice-clone/status', { cache: 'no-store' });
    const status = await res.json();
    state.cloneStatus = status;

    if (status.engineReady) {
      el.engineStatusPill.textContent = `XTTS-v2 Ready (${(status.device || 'cpu').toUpperCase()})`;
      el.engineStatusPill.classList.remove('is-warn');
      el.engineStatusPill.classList.add('is-ready');
      el.copySetupBtn.hidden = true;
    } else {
      el.engineStatusPill.textContent = 'Setup Required: .\\voice-cloner\\setup.ps1';
      el.engineStatusPill.classList.remove('is-ready');
      el.engineStatusPill.classList.add('is-warn');
      el.copySetupBtn.hidden = false;
    }

    if (status.hasSample) {
      el.samplePreviewWrap.hidden = false;
      el.deleteSampleBtn.hidden = false;
      el.samplePreview.src = `/api/studio/voice-sample?t=${encodeURIComponent(status.sampleUpdatedAt || Date.now())}`;
      el.sampleMeta.textContent = `Saved speaker sample • ${Math.round((status.sampleBytes || 0) / 1024)} KB WAV`;
    } else {
      el.samplePreviewWrap.hidden = true;
      el.deleteSampleBtn.hidden = true;
      el.samplePreview.removeAttribute('src');
    }

    const job = status.job || {};
    const busy = Boolean(job.running);
    el.genCurrentBtn.disabled = busy;
    el.genTop10EnBtn.disabled = busy;
    el.genTop10HiBtn.disabled = busy;
    el.genTop25Btn.disabled = busy;

    if (busy) {
      el.cloneProgressWrap.hidden = false;
      const pct = job.total > 0 ? Math.round((job.completed / job.total) * 100) : 0;
      el.cloneProgressFill.style.width = `${pct}%`;
      el.cloneProgressText.textContent =
        job.phase === 'loading' || String(job.phase).startsWith('loading')
          ? `Loading XTTS-v2 model… (${job.completed}/${job.total})`
          : `Generating Story ${pad2(job.currentStoryId || 1)} (${String(job.currentLang || '').toUpperCase()}) • ${job.completed}/${job.total}`;
      if (!state.clonePollTimer) {
        state.clonePollTimer = setInterval(async () => {
          await refreshCloneStatus();
          await loadStories({ keepSelection: true });
        }, 1800);
      }
    } else {
      if (state.clonePollTimer) {
        clearInterval(state.clonePollTimer);
        state.clonePollTimer = null;
        await loadStories({ keepSelection: true });
        if (job.phase === 'done') {
          showCloneToast(`Finished generating ${job.completed}/${job.total} stories in your voice!`);
        } else if (job.phase === 'failed') {
          showCloneToast(`Generation failed: ${(job.errors && job.errors[0]) || 'check server logs'}`, true);
        } else if (job.phase === 'canceled') {
          showCloneToast('Generation canceled.');
        }
      }
      el.cloneProgressWrap.hidden = true;
    }
  } catch (err) {
    el.engineStatusPill.textContent = 'Status unavailable';
    el.engineStatusPill.classList.add('is-warn');
    console.warn(err);
  }
}

async function startCloneGeneration(storyIds, lang) {
  try {
    const res = await fetch('/api/studio/voice-clone/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyIds, lang })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    showCloneToast(`Started local generation for ${data.total} audio clip(s)…`);
    await refreshCloneStatus();
  } catch (err) {
    showCloneToast(err.message, true);
  }
}

async function saveRecordingToStory() {
  const story = getSelectedStory();
  if (!story || !state.pendingBlob) return;

  el.saveAudioBtn.disabled = true;
  el.saveAudioBtn.textContent = 'Saving…';

  try {
    const res = await fetch(`/api/studio/audio?storyId=${story.id}&lang=${state.lang}`, {
      method: 'POST',
      headers: { 'Content-Type': state.pendingBlob.type || 'audio/webm' },
      body: state.pendingBlob
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);

    story[state.lang].audioUrl = data.audioUrl;
    clearPendingTake();
    el.recordBtnLabel.textContent = 'Re-record';
    showToast(`Saved ${state.lang.toUpperCase()} voiceover to Story ${pad2(story.id)} (${Math.round(data.bytes / 1024)} KB).`);
    renderBooth();
  } catch (err) {
    showToast(`Failed to save audio: ${err.message}`, true);
    el.saveAudioBtn.disabled = false;
  } finally {
    el.saveAudioBtn.textContent = 'Save to Story';
  }
}

async function deleteRecording() {
  const story = getSelectedStory();
  if (!story) return;
  try {
    const res = await fetch(`/api/studio/audio?storyId=${story.id}&lang=${state.lang}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    delete story[state.lang].audioUrl;
    clearPendingTake();
    el.recordBtnLabel.textContent = 'Start Recording';
    showToast(`Deleted ${state.lang.toUpperCase()} recording for Story ${pad2(story.id)}.`);
    renderBooth();
  } catch (err) {
    showToast(`Delete failed: ${err.message}`, true);
  }
}

function openScriptEditor() {
  const story = getSelectedStory();
  if (!story) return;
  const copy = story[state.lang] || story.en;
  el.editHeadlineInput.value = copy.headline;
  el.editSummaryInput.value = copy.summary;
  el.editScriptInput.value = copy.script;
  el.prompterView.hidden = true;
  el.scriptEditor.hidden = false;
}

function closeScriptEditor() {
  el.scriptEditor.hidden = true;
  el.prompterView.hidden = false;
}

async function saveScript() {
  const story = getSelectedStory();
  if (!story) return;
  try {
    const payload = {
      storyId: story.id,
      lang: state.lang,
      headline: el.editHeadlineInput.value.trim(),
      summary: el.editSummaryInput.value.trim(),
      script: el.editScriptInput.value.trim()
    };
    const res = await fetch('/api/studio/script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    story[state.lang] = { ...story[state.lang], ...payload };
    closeScriptEditor();
    renderBooth();
    showToast('Script saved.');
  } catch (err) {
    showToast(`Could not save script: ${err.message}`, true);
  }
}

function selectStory(storyId) {
  if (state.isRecording) stopRecording();
  clearPendingTake();
  closeScriptEditor();
  state.selectedId = storyId;
  const story = getSelectedStory();
  el.recordBtnLabel.textContent = story?.[state.lang]?.audioUrl ? 'Re-record' : 'Start Recording';
  el.recTimer.textContent = '0:00';
  el.studioToast.hidden = true;
  renderBooth();
}

async function loadStories({ keepSelection = false } = {}) {
  const res = await fetch('/api/stories', { cache: 'no-store' });
  const data = await res.json();
  state.stories = Array.isArray(data.stories) ? data.stories : [];
  if (!keepSelection && state.stories.length > 0) {
    state.selectedId = state.stories[0].id;
  }
  renderBooth();
}

// Event bindings
el.langEnBtn.addEventListener('click', () => {
  if (state.lang === 'en') return;
  state.lang = 'en';
  selectStory(state.selectedId);
});

el.langHiBtn.addEventListener('click', () => {
  if (state.lang === 'hi') return;
  state.lang = 'hi';
  selectStory(state.selectedId);
});

el.storyList.addEventListener('click', (e) => {
  const item = e.target.closest('.story-item');
  if (!item) return;
  selectStory(Number(item.dataset.id));
});

el.recordBtn.addEventListener('click', () => {
  if (state.isRecording) stopRecording();
  else beginCapture({ forSample: false });
});

el.recordSampleBtn.addEventListener('click', () => {
  if (state.isRecording) stopRecording();
  else beginCapture({ forSample: true });
});

el.uploadSampleInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  await uploadVoiceSampleBlob(file);
});

el.deleteSampleBtn.addEventListener('click', async () => {
  try {
    await fetch('/api/studio/voice-sample', { method: 'DELETE' });
    showCloneToast('Voice sample deleted.');
    await refreshCloneStatus();
  } catch (err) {
    showCloneToast(`Delete failed: ${err.message}`, true);
  }
});

el.copySetupBtn.addEventListener('click', async () => {
  const cmd = state.cloneStatus?.setupCommand || '.\\voice-cloner\\setup.ps1';
  try {
    await navigator.clipboard.writeText(cmd);
    showCloneToast(`Copied: ${cmd}`);
  } catch {
    showCloneToast(`Run in PowerShell: ${cmd}`);
  }
});

el.genCurrentBtn.addEventListener('click', () => startCloneGeneration([state.selectedId], state.lang));
el.genTop10EnBtn.addEventListener('click', () => startCloneGeneration(state.stories.slice(0, 10).map((s) => s.id), 'en'));
el.genTop10HiBtn.addEventListener('click', () => startCloneGeneration(state.stories.slice(0, 10).map((s) => s.id), 'hi'));
el.genTop25Btn.addEventListener('click', () => startCloneGeneration(state.stories.slice(0, 25).map((s) => s.id), state.lang));

el.cancelCloneBtn.addEventListener('click', async () => {
  await fetch('/api/studio/voice-clone/cancel', { method: 'POST' });
  await refreshCloneStatus();
});

el.saveAudioBtn.addEventListener('click', saveRecordingToStory);
el.deleteAudioBtn.addEventListener('click', deleteRecording);
el.editScriptToggle.addEventListener('click', () => {
  if (el.scriptEditor.hidden) openScriptEditor();
  else closeScriptEditor();
});
el.cancelScriptBtn.addEventListener('click', closeScriptEditor);
el.saveScriptBtn.addEventListener('click', saveScript);

el.nextStoryBtn.addEventListener('click', () => {
  const idx = state.stories.findIndex((s) => s.id === state.selectedId);
  if (idx >= 0 && idx < state.stories.length - 1) {
    selectStory(state.stories[idx + 1].id);
  }
});

function buildYouTubePackText() {
  const today = new Date().toISOString().slice(0, 10);
  const top10 = state.stories.slice(0, 10);
  const lang = state.lang;
  let sec = 10;
  const chapters = ['00:00 Intro'];
  const sources = [];
  for (const s of top10) {
    const copy = s[lang] || s.en;
    chapters.push(`${pad2(Math.floor(sec / 60))}:${pad2(sec % 60)} ${copy.headline}`);
    sources.push(`- ${s.source?.name || 'Source'}: ${s.source?.url || ''}`);
    sec += s.durationSec || 30;
  }

  const shorts = top10.slice(0, 3).map((s, idx) => {
    const copy = s[lang] || s.en;
    return [
      `--- SHORT / REEL #${idx + 1} (${s.category?.[lang] || s.category?.en}) ---`,
      `HOOK: ${copy.headline}`,
      `SCRIPT: ${copy.script}`,
      `CTA: ${lang === 'hi' ? 'पूरी टॉप 10/25 खबरें सुनने के लिए Brief25 ऐप खोलें (लिंक पिन कमेंट में)।' : 'Listen to all Top 10 & Top 25 stories hands-free on Brief25 (link in pinned comment).'}`,
      ''
    ].join('\n');
  }).join('\n');

  return [
    `==============================================`,
    `BRIEF25 — YOUTUBE & FACEBOOK REELS PACK (${today})`,
    `Language: ${lang.toUpperCase()}`,
    `==============================================`,
    '',
    `SUGGESTED LONG-FORM TITLE:`,
    lang === 'hi'
      ? `आज की टॉप 10 बड़ी खबरें | 5 मिनट में पूरा बुलेटिन (${today}) | Brief25`
      : `Top 10 News Stories Today in 5 Minutes (${today}) | Brief25 Daily Brief`,
    '',
    `YOUTUBE DESCRIPTION:`,
    lang === 'hi'
      ? `बिना शोर-शराबे के आज की टॉप 10 सबसे बड़ी खबरें हिंदी और अंग्रेज़ी में सुनें।\n👉 Brief25 ऐप / वेब प्लेयर: https://brief25.pages.dev`
      : `Calm, no-shouting daily news briefing — Top 10 stories in ~5 minutes.\n👉 Listen hands-free in English & Hindi: https://brief25.pages.dev`,
    '',
    `CHAPTERS:`,
    ...chapters,
    '',
    `SOURCES:`,
    ...sources,
    '',
    `PINNED COMMENT:`,
    lang === 'hi'
      ? `आज की सभी 25 खबरें हिंदी/अंग्रेज़ी में सुनें: https://brief25.pages.dev`
      : `Listen to all 25 stories in English & Hindi hands-free: https://brief25.pages.dev`,
    '',
    `==============================================`,
    `READY-TO-RECORD SHORTS / REELS SCRIPTS`,
    `==============================================`,
    '',
    shorts
  ].join('\n');
}

el.refreshRssBtn?.addEventListener('click', async () => {
  el.refreshRssBtn.disabled = true;
  el.refreshRssBtn.textContent = 'Fetching…';
  try {
    const res = await fetch('/api/studio/refresh-rss', { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    await loadStories({ keepSelection: false });
    showToast(`Drafted ${data.count} fresh stories for ${data.date}! Ready to record.`);
  } catch (err) {
    showToast(err.message, true);
  } finally {
    el.refreshRssBtn.disabled = false;
    el.refreshRssBtn.textContent = 'Fetch Today’s News';
  }
});

el.restoreCuratedBtn?.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/studio/restore-curated', { method: 'POST' });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    await loadStories({ keepSelection: false });
    showToast(`Restored curated sample edition (${data.count} stories).`);
  } catch (err) {
    showToast(err.message, true);
  }
});

el.exportYtBtn?.addEventListener('click', () => {
  if (state.stories.length === 0) return;
  const text = buildYouTubePackText();
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `brief25-youtube-pack-${state.lang}-${today}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Downloaded YouTube & Reels pack (${a.download}).`);
});

Promise.all([loadStories(), refreshCloneStatus()]).catch((err) => {
  showToast(`Failed to load Studio: ${err.message}`, true);
});
