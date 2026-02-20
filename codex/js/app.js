(function() {
  const STORAGE_KEY = 'arts_engine_codex_settings';
  const OUTPUT_KEY = 'arts_engine_codex_latest_output';

  const state = {
    els: {},
    prompts: [],
    latestOutput: null,
    videoPoller: null,
    videoPollCount: 0,
    maxPollCount: 75,
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    state.els = {
      promptInput: byId('promptInput'),
      csvFileInput: byId('csvFileInput'),
      promptSelect: byId('promptSelect'),
      backendUrlInput: byId('backendUrlInput'),
      textModelInput: byId('textModelInput'),
      imageModelInput: byId('imageModelInput'),
      videoModelInput: byId('videoModelInput'),
      aspectRatioSelect: byId('aspectRatioSelect'),
      temperatureInput: byId('temperatureInput'),
      maxTokensInput: byId('maxTokensInput'),
      systemPromptInput: byId('systemPromptInput'),
      resultText: byId('resultText'),
      resultMeta: byId('resultMeta'),
      locationList: byId('locationList'),
      galleryOutput: byId('galleryOutput'),
      publishStatus: byId('publishStatus'),
      modelsOutput: byId('modelsOutput'),
      githubOwnerInput: byId('githubOwnerInput'),
      githubRepoInput: byId('githubRepoInput'),
      githubBranchInput: byId('githubBranchInput'),
      githubPathInput: byId('githubPathInput')
    };
  }

  function setStatus(text, target) {
    const elem = target || state.els.resultMeta;
    if (elem) elem.textContent = text;
  }

  function createPanelMenus() {
    if (typeof addPanelMenu !== 'function') {
      return;
    }

    const panelConfigs = [
      { id: 'heroPanel', type: 'Content', label: 'Overview' },
      { id: 'promptPanel', type: 'Content', label: 'Prompt Composer' },
      { id: 'queuePanel', type: 'List', label: 'Prompt Queue' },
      { id: 'optionsPanel', type: 'List', label: 'Generation Settings' },
      { id: 'resultsPanel', type: 'Details', label: 'Output' },
      { id: 'galleryPanel', type: 'Content', label: 'Storyboard Gallery' },
      { id: 'mapPanel', type: 'Map', label: 'Map Context' },
      { id: 'publishPanel', type: 'List', label: 'GitHub Publish' }
    ];

    panelConfigs.forEach((panel) => {
      if (!byId(panel.id) || byId(panel.id + 'MenuControl')) {
        return;
      }
      const menu = addPanelMenu({
        panelType: panel.type,
        panelLabel: panel.label,
        targetPanelId: panel.id,
        containerSelector: '#' + panel.id,
        onAction: handlePanelAction,
      });
      menu.render();
    });
  }

  function handlePanelAction(action, panelId) {
    const panel = byId(panelId);
    if (!panel) return true;

    if (action === 'expand' || action === 'collapse') {
      panel.classList.toggle('panel-expanded');
      const isExpanded = panel.classList.contains('panel-expanded');
      panel.dataset.menuExpanded = isExpanded ? 'true' : 'false';
      if (isExpanded) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return true;
    }

    if (action === 'close') {
      panel.style.display = 'none';
      return true;
    }

    if (action === 'tour') {
      setStatus('Tour controls are provided by localsite for compatible panels.');
      return true;
    }

    return false;
  }

  function getSettingsSnapshot() {
    return {
      backendUrl: state.els.backendUrlInput.value.trim(),
      textModel: state.els.textModelInput.value.trim(),
      imageModel: state.els.imageModelInput.value.trim(),
      videoModel: state.els.videoModelInput.value.trim(),
      aspectRatio: state.els.aspectRatioSelect.value,
      temperature: state.els.temperatureInput.value,
      maxTokens: state.els.maxTokensInput.value,
      systemPrompt: state.els.systemPromptInput.value,
      githubOwner: state.els.githubOwnerInput.value.trim(),
      githubRepo: state.els.githubRepoInput.value.trim(),
      githubBranch: state.els.githubBranchInput.value.trim(),
      githubPath: state.els.githubPathInput.value.trim(),
    };
  }

  function applySettings(snapshot) {
    if (!snapshot) return;
    if (snapshot.backendUrl) state.els.backendUrlInput.value = snapshot.backendUrl;
    if (snapshot.textModel) state.els.textModelInput.value = snapshot.textModel;
    if (snapshot.imageModel) state.els.imageModelInput.value = snapshot.imageModel;
    if (snapshot.videoModel) state.els.videoModelInput.value = snapshot.videoModel;
    if (snapshot.aspectRatio) state.els.aspectRatioSelect.value = snapshot.aspectRatio;
    if (snapshot.temperature) state.els.temperatureInput.value = snapshot.temperature;
    if (snapshot.maxTokens) state.els.maxTokensInput.value = snapshot.maxTokens;
    if (snapshot.systemPrompt) state.els.systemPromptInput.value = snapshot.systemPrompt;
    if (snapshot.githubOwner) state.els.githubOwnerInput.value = snapshot.githubOwner;
    if (snapshot.githubRepo) state.els.githubRepoInput.value = snapshot.githubRepo;
    if (snapshot.githubBranch) state.els.githubBranchInput.value = snapshot.githubBranch;
    if (snapshot.githubPath) state.els.githubPathInput.value = snapshot.githubPath;
  }

  function saveSettings() {
    const snapshot = getSettingsSnapshot();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    setStatus('Saved settings to browser cache.');
  }

  function restoreSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        applySettings(JSON.parse(raw));
      }
    } catch (err) {
      setStatus('Could not restore cached settings: ' + err.message);
    }

    try {
      const outputRaw = localStorage.getItem(OUTPUT_KEY);
      if (outputRaw) {
        state.latestOutput = JSON.parse(outputRaw);
      }
    } catch (err) {
      state.latestOutput = null;
    }
  }

  function csvToRows(text) {
    const rows = [];
    let row = [];
    let value = '';
    let i = 0;
    let inQuotes = false;

    while (i < text.length) {
      const char = text[i];
      const next = text[i + 1];

      if (char === '"') {
        if (inQuotes && next === '"') {
          value += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        row.push(value.trim());
        value = '';
      } else if ((char === '\n' || char === '\r') && !inQuotes) {
        if (char === '\r' && next === '\n') i += 1;
        row.push(value.trim());
        value = '';
        if (row.some(Boolean)) rows.push(row);
        row = [];
      } else {
        value += char;
      }
      i += 1;
    }

    if (value.length > 0 || row.length > 0) {
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
    }

    return rows;
  }

  function extractPromptColumn(headers) {
    const candidates = ['prompt', 'prompts', 'text', 'request', 'scene'];
    for (let i = 0; i < headers.length; i += 1) {
      const normalized = (headers[i] || '').toLowerCase().trim();
      if (candidates.includes(normalized)) {
        return i;
      }
    }
    return 0;
  }

  function populatePromptSelect() {
    const select = state.els.promptSelect;
    select.innerHTML = '';
    state.prompts.forEach((item, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = item.length > 140 ? item.slice(0, 140) + '...' : item;
      select.appendChild(option);
    });

    setStatus('Loaded ' + state.prompts.length + ' prompts from CSV.');

    const hash = typeof getHash === 'function' ? getHash() : {};
    const hashIndex = Number.parseInt(hash.promptIndex, 10);
    if (Number.isInteger(hashIndex) && hashIndex >= 0 && hashIndex < state.prompts.length) {
      select.value = String(hashIndex);
    }
  }

  async function loadCsvFile() {
    const file = state.els.csvFileInput.files[0];
    if (!file) {
      setStatus('Choose a CSV file first.');
      return;
    }

    const text = await file.text();
    const rows = csvToRows(text);
    if (!rows.length) {
      setStatus('CSV is empty.');
      return;
    }

    const headers = rows[0];
    const promptIndex = extractPromptColumn(headers);
    const startRow = rows.length > 1 ? 1 : 0;

    state.prompts = rows
      .slice(startRow)
      .map((cols) => (cols[promptIndex] || '').trim())
      .filter(Boolean);

    populatePromptSelect();
  }

  function useSelectedPrompt() {
    const selected = Number.parseInt(state.els.promptSelect.value, 10);
    if (!Number.isInteger(selected) || !state.prompts[selected]) {
      setStatus('Select a prompt first.');
      return;
    }

    state.els.promptInput.value = state.prompts[selected];
    if (typeof goHash === 'function') {
      goHash({ promptIndex: String(selected) });
    }
  }

  function headers() {
    return {
      'Content-Type': 'application/json',
    };
  }

  function baseUrl() {
    return state.els.backendUrlInput.value.trim().replace(/\/+$/, '');
  }

  function parseJsonLoose(text) {
    try {
      return JSON.parse(text);
    } catch (_) {
      return null;
    }
  }

  function collectMediaUrls(value, urls) {
    if (!value) return;

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (/^https?:\/\//i.test(trimmed)) {
        urls.add(trimmed);
      }
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => collectMediaUrls(item, urls));
      return;
    }

    if (typeof value === 'object') {
      Object.keys(value).forEach((key) => collectMediaUrls(value[key], urls));
    }
  }

  function detectLocations(text, raw) {
    const locations = [];
    const payload = raw || {};

    if (Array.isArray(payload.locations)) {
      payload.locations.forEach((loc) => {
        if (typeof loc === 'string') {
          locations.push({ label: loc });
        } else if (loc && typeof loc === 'object') {
          locations.push({
            label: loc.label || loc.name || loc.place || 'Location',
            lat: loc.lat,
            lng: loc.lng,
          });
        }
      });
    }

    const coordRegex = /(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/g;
    const sourceText = text || '';
    let match;
    while ((match = coordRegex.exec(sourceText)) !== null) {
      locations.push({ label: 'Coordinate', lat: Number(match[1]), lng: Number(match[2]) });
    }

    return locations;
  }

  function renderLocations(locations) {
    const container = state.els.locationList;
    container.innerHTML = '';

    if (!locations.length) {
      return;
    }

    const heading = document.createElement('div');
    heading.className = 'ae-status';
    heading.textContent = 'Detected locations';
    container.appendChild(heading);

    locations.forEach((loc) => {
      const row = document.createElement('div');
      row.className = 'ae-location-item';

      if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
        const osm = 'https://www.openstreetmap.org/?mlat=' + encodeURIComponent(loc.lat) + '&mlon=' + encodeURIComponent(loc.lng) + '#map=8/' + encodeURIComponent(loc.lat) + '/' + encodeURIComponent(loc.lng);
        row.innerHTML = '<strong>' + escapeHtml(loc.label || 'Coordinate') + '</strong><br><a href="' + osm + '" target="_blank" rel="noopener">' + loc.lat + ', ' + loc.lng + '</a>';
      } else {
        row.textContent = loc.label || 'Location';
      }
      container.appendChild(row);
    });
  }

  function renderGalleryFromResponse(raw, captionPrefix) {
    const urls = new Set();
    collectMediaUrls(raw, urls);

    const gallery = state.els.galleryOutput;
    if (!gallery) return;

    if (urls.size === 0) {
      return;
    }

    const values = Array.from(urls);
    values.forEach((url, index) => {
      const item = document.createElement('article');
      item.className = 'ae-gallery-item';

      const lower = url.toLowerCase();
      const isVideo = /\.(mp4|mov|webm|m4v)(\?|$)/.test(lower);
      const mediaHtml = isVideo
        ? '<video controls preload="metadata" src="' + escapeHtml(url) + '"></video>'
        : '<img loading="lazy" src="' + escapeHtml(url) + '" alt="Generated media" />';

      item.innerHTML = mediaHtml + '<div class="ae-gallery-caption">' + escapeHtml(captionPrefix) + ' #' + (index + 1) + '</div>';
      gallery.prepend(item);
    });
  }

  function renderResult(payload, type) {
    const text = payload.text || payload.message || payload.output || JSON.stringify(payload, null, 2);
    state.els.resultText.textContent = typeof text === 'string' ? text : JSON.stringify(text, null, 2);

    const metaParts = [];
    if (payload.provider) metaParts.push('Provider: ' + payload.provider);
    if (payload.model) metaParts.push('Model: ' + payload.model);
    if (payload.status) metaParts.push('Status: ' + payload.status);
    if (payload.id) metaParts.push('Job: ' + payload.id);
    if (payload.usage && typeof payload.usage.total_tokens === 'number') {
      metaParts.push('Tokens: ' + payload.usage.total_tokens);
    }
    state.els.resultMeta.textContent = metaParts.join(' | ') || 'Done.';

    const locations = detectLocations(state.els.resultText.textContent, payload.raw || payload);
    renderLocations(locations);

    if (type === 'image' || type === 'video') {
      renderGalleryFromResponse(payload.raw || payload, type === 'image' ? 'Image result' : 'Video result');
    }

    state.latestOutput = {
      timestamp: new Date().toISOString(),
      type: type,
      settings: getSettingsSnapshot(),
      requestPrompt: state.els.promptInput.value,
      response: payload,
    };

    localStorage.setItem(OUTPUT_KEY, JSON.stringify(state.latestOutput));
  }

  async function postJson(path, body) {
    const response = await fetch(baseUrl() + path, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify(body),
    });

    const text = await response.text();
    const parsed = parseJsonLoose(text);

    if (!response.ok) {
      const message = parsed && parsed.error ? parsed.error : text || response.statusText;
      throw new Error(message);
    }

    return parsed || {};
  }

  async function getJson(path) {
    const response = await fetch(baseUrl() + path, { method: 'GET', headers: headers() });
    const text = await response.text();
    const parsed = parseJsonLoose(text);
    if (!response.ok) {
      const message = parsed && parsed.error ? parsed.error : text || response.statusText;
      throw new Error(message);
    }
    return parsed || {};
  }

  function currentPrompt() {
    return state.els.promptInput.value.trim();
  }

  async function generateText() {
    const prompt = currentPrompt();
    if (!prompt) {
      setStatus('Prompt is required.');
      return;
    }

    setStatus('Generating text...');
    const payload = await postJson('/api/generate/text', {
      prompt: prompt,
      model: state.els.textModelInput.value.trim(),
      temperature: Number(state.els.temperatureInput.value),
      max_tokens: Number(state.els.maxTokensInput.value),
      system_prompt: state.els.systemPromptInput.value.trim() || null,
    });

    renderResult(payload, 'text');
  }

  async function generateImage() {
    const prompt = currentPrompt();
    if (!prompt) {
      setStatus('Prompt is required.');
      return;
    }

    setStatus('Generating image...');
    const payload = await postJson('/api/generate/image', {
      prompt: prompt,
      model: state.els.imageModelInput.value.trim(),
      aspect_ratio: state.els.aspectRatioSelect.value,
    });

    renderResult(payload, 'image');
  }

  function stopVideoPolling() {
    if (state.videoPoller) {
      clearInterval(state.videoPoller);
      state.videoPoller = null;
    }
    state.videoPollCount = 0;
  }

  function startVideoPolling(videoId) {
    stopVideoPolling();
    state.videoPoller = setInterval(async function() {
      try {
        state.videoPollCount += 1;
        const payload = await getJson('/api/generate/video/' + encodeURIComponent(videoId));
        renderResult(payload, 'video');

        const status = String(payload.status || '').toLowerCase();
        if (status === 'completed' || status === 'failed' || status === 'error') {
          stopVideoPolling();
        }

        if (state.videoPollCount >= state.maxPollCount) {
          stopVideoPolling();
          setStatus('Stopped polling after max attempts; refresh status manually.');
        }
      } catch (err) {
        stopVideoPolling();
        setStatus('Video polling failed: ' + err.message);
      }
    }, 4000);
  }

  async function generateVideo() {
    const prompt = currentPrompt();
    if (!prompt) {
      setStatus('Prompt is required.');
      return;
    }

    setStatus('Submitting video generation...');
    const payload = await postJson('/api/generate/video', {
      prompt: prompt,
      model: state.els.videoModelInput.value.trim(),
      aspect_ratio: state.els.aspectRatioSelect.value,
      duration_seconds: 8,
    });

    renderResult(payload, 'video');

    const status = String(payload.status || '').toLowerCase();
    if (payload.id && status !== 'completed' && status !== 'failed' && status !== 'error') {
      startVideoPolling(payload.id);
    }
  }

  async function loadModels() {
    state.els.modelsOutput.textContent = 'Loading models...';
    const data = await getJson('/api/models');

    const names = (data.models || []).map((model) => model.id || model).filter(Boolean);
    state.els.modelsOutput.textContent = names.length
      ? 'Available models: ' + names.join(', ')
      : 'No models returned.';
  }

  function getGitHubToken() {
    const keys = [
      'github_token',
      'githubToken',
      'GITHUB_PERSONAL_ACCESS_TOKEN',
      'github_access_token'
    ];

    for (let i = 0; i < keys.length; i += 1) {
      const token = localStorage.getItem(keys[i]);
      if (token) return token;
    }

    return '';
  }

  async function getExistingFileSha(owner, repo, path, branch, token) {
    const response = await fetch('https://api.github.com/repos/' + owner + '/' + repo + '/contents/' + path + '?ref=' + encodeURIComponent(branch), {
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github+json'
      }
    });

    if (response.status === 404) return '';
    if (!response.ok) {
      const text = await response.text();
      throw new Error('GitHub lookup failed: ' + text);
    }

    const json = await response.json();
    return json.sha || '';
  }

  async function publishLatestOutput() {
    if (!state.latestOutput) {
      state.els.publishStatus.textContent = 'No generated output available yet.';
      return;
    }

    const owner = state.els.githubOwnerInput.value.trim();
    const repo = state.els.githubRepoInput.value.trim();
    const branch = state.els.githubBranchInput.value.trim() || 'main';
    const path = state.els.githubPathInput.value.trim();

    if (!owner || !repo || !path) {
      state.els.publishStatus.textContent = 'Owner, repo, and path are required.';
      return;
    }

    const token = getGitHubToken();
    if (!token) {
      state.els.publishStatus.textContent = 'No GitHub token found in localStorage. Add token in the widget first.';
      return;
    }

    state.els.publishStatus.textContent = 'Publishing to GitHub...';

    const sha = await getExistingFileSha(owner, repo, path, branch, token);
    const content = btoa(unescape(encodeURIComponent(JSON.stringify(state.latestOutput, null, 2))));

    const body = {
      message: 'Add Arts Engine output',
      content: content,
      branch: branch,
    };

    if (sha) {
      body.sha = sha;
    }

    const response = await fetch('https://api.github.com/repos/' + owner + '/' + repo + '/contents/' + path, {
      method: 'PUT',
      headers: {
        Authorization: 'token ' + token,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const text = await response.text();
    const parsed = parseJsonLoose(text);

    if (!response.ok) {
      throw new Error((parsed && parsed.message) ? parsed.message : text || 'GitHub publish failed.');
    }

    state.els.publishStatus.textContent = 'Published to https://github.com/' + owner + '/' + repo + '/blob/' + branch + '/' + path;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function bindEvents() {
    byId('loadCsvBtn').addEventListener('click', () => {
      loadCsvFile().catch((err) => setStatus('CSV load failed: ' + err.message));
    });

    byId('useSelectedPromptBtn').addEventListener('click', useSelectedPrompt);

    byId('runSelectedPromptBtn').addEventListener('click', () => {
      useSelectedPrompt();
      generateText().catch((err) => setStatus('Generation failed: ' + err.message));
    });

    byId('generateTextBtn').addEventListener('click', () => {
      generateText().catch((err) => setStatus('Text generation failed: ' + err.message));
    });

    byId('generateImageBtn').addEventListener('click', () => {
      generateImage().catch((err) => setStatus('Image generation failed: ' + err.message));
    });

    byId('generateVideoBtn').addEventListener('click', () => {
      generateVideo().catch((err) => setStatus('Video generation failed: ' + err.message));
    });

    byId('saveSettingsBtn').addEventListener('click', saveSettings);

    byId('loadModelsBtn').addEventListener('click', () => {
      loadModels().catch((err) => {
        state.els.modelsOutput.textContent = 'Model load failed: ' + err.message;
      });
    });

    byId('publishBtn').addEventListener('click', () => {
      publishLatestOutput().catch((err) => {
        state.els.publishStatus.textContent = 'Publish failed: ' + err.message;
      });
    });

    state.els.promptSelect.addEventListener('change', () => {
      const idx = Number.parseInt(state.els.promptSelect.value, 10);
      if (typeof goHash === 'function' && Number.isInteger(idx)) {
        goHash({ promptIndex: String(idx) });
      }
    });

    document.addEventListener('hashChangeEvent', function() {
      if (typeof getHash !== 'function') return;
      const hash = getHash();
      const idx = Number.parseInt(hash.promptIndex, 10);
      if (Number.isInteger(idx) && idx >= 0 && idx < state.prompts.length) {
        state.els.promptSelect.value = String(idx);
      }
    });
  }

  function initGitHubWidget() {
    if (typeof GitHubIssuesManager !== 'function') {
      return;
    }

    try {
      window.issuesManager = new GitHubIssuesManager('issues-root', {
        githubOwner: 'modelearth',
        showProject: false,
      });
    } catch (err) {
      state.els.publishStatus.textContent = 'GitHub widget initialization failed: ' + err.message;
    }
  }

  function init() {
    cacheElements();
    restoreSettings();
    bindEvents();
    createPanelMenus();
    initGitHubWidget();

    const snapshot = getSettingsSnapshot();
    setStatus('Ready. Backend: ' + snapshot.backendUrl);
  }

  waitForElm('#appLayout').then(init);
})();
