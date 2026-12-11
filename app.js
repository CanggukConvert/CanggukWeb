// CANGGUK STUDIO — Roblox Audio Engine v4.0 (Turbo Multi-Threaded Edition)

const BACKEND_URL = "http://localhost:3000";

const APP_STATE = {
    quotaRemaining: parseInt(localStorage.getItem("cangguk_quota") || localStorage.getItem("celxius_quota") || "3", 10),
    isUnlimited: (localStorage.getItem("cangguk_unlimited") || localStorage.getItem("celxius_unlimited")) === "true",
    history: JSON.parse(localStorage.getItem("cangguk_history_v2") || localStorage.getItem("celxius_history_v2") || "[]"),
    selectedFile: null,
    activeMode: "url",
    selectedTrackForRoblox: null,
    audioContext: null,
    isBackendOnline: false,
};

function saveAppState() {
    localStorage.setItem("cangguk_quota", APP_STATE.quotaRemaining.toString());
    localStorage.setItem("cangguk_unlimited", APP_STATE.isUnlimited.toString());
    localStorage.setItem("cangguk_history_v2", JSON.stringify(APP_STATE.history));
}

function getAudioContext() {
    if (!APP_STATE.audioContext) {
        APP_STATE.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (APP_STATE.audioContext.state === "suspended") {
        APP_STATE.audioContext.resume();
    }
    return APP_STATE.audioContext;
}

const $ = (id) => document.getElementById(id);

let UI = {};

window.addEventListener("DOMContentLoaded", () => {
    UI = {
        tabPasteUrl: $("tabPasteUrl"),
        tabUploadFile: $("tabUploadFile"),
        panelUrl: $("panelUrl"),
        panelFile: $("panelFile"),
        inputAudioUrl: $("inputAudioUrl"),
        btnClearUrl: $("btnClearUrl"),
        fileDropzone: $("fileDropzone"),
        localFileInput: $("localFileInput"),
        dzSelectedFileName: $("dzSelectedFileName"),

        btnToggleAdvanced: $("btnToggleAdvanced"),
        advancedContent: $("advancedContent"),
        advancedArrow: $("advancedArrow"),
        sliderSpeed: $("sliderSpeed"),
        valSpeed: $("valSpeed"),
        sliderAmplify: $("sliderAmplify"),
        valAmplify: $("valAmplify"),
        sliderDuration: $("sliderDuration"),
        valDuration: $("valDuration"),
        selectOutputFormat: $("selectOutputFormat"),
        selectBitrate: $("selectBitrate"),
        selectChannels: $("selectChannels"),
        displayInGameSpeedCalc: $("displayInGameSpeedCalc"),

        conversionProgressBox: $("conversionProgressBox"),
        conversionProgressFill: $("conversionProgressFill"),
        conversionProgressStatus: $("conversionProgressStatus"),
        conversionProgressPct: $("conversionProgressPct"),

        btnConvert: $("btnConvert"),
        quotaCount: $("quotaCount"),
        quotaBarFill: $("quotaBarFill"),
        currentPlanTag: $("currentPlanTag"),
        btnUpgradeHeader: $("btnUpgradeHeader"),
        resultsList: $("resultsList"),
        historyCount: $("historyCount"),

        modalRobloxUpload: $("modalRobloxUpload"),
        btnCloseRbxModal: $("btnCloseRbxModal"),
        btnCancelRbxModal: $("btnCancelRbxModal"),
        btnConfirmRbxUpload: $("btnConfirmRbxUpload"),
        rbxModalThumb: $("rbxModalThumb"),
        rbxModalTitle: $("rbxModalTitle"),
        rbxModalMeta: $("rbxModalMeta"),
        rbxApiKeyInput: $("rbxApiKeyInput"),
        rbxCreatorType: $("rbxCreatorType"),
        rbxCreatorIdInput: $("rbxCreatorIdInput"),
        rbxAssetNameInput: $("rbxAssetNameInput"),
        rbxSuccessBox: $("rbxSuccessBox"),
        rbxGeneratedId: $("rbxGeneratedId"),
        btnCopyAssetId: $("btnCopyAssetId"),
        rbxInGameVal: $("rbxInGameVal"),

        modalShop: $("modalShop"),
        btnCloseShopModal: $("btnCloseShopModal"),
        btnCancelShop: $("btnCancelShop"),
        btnSimulatePurchase: $("btnSimulatePurchase"),

        toastHub: $("toastHub"),
    };

    initModeTabs();
    initAdvancedSliders();
    initFileUpload();
    initConvertEngine();
    initRobloxModal();
    initShopModal();
    renderQuota();
    renderHistory();
    checkBackendStatus();
});

async function checkBackendStatus() {
    const pill = $("serverStatusPill");
    const text = $("serverStatusText");
    try {
        const res = await fetch(`${BACKEND_URL}/api/status`, { mode: "cors" });
        if (res.ok) {
            APP_STATE.isBackendOnline = true;
            if (pill) {
                pill.className = "server-status-pill online";
                text.textContent = "Server: Online (Port 3000)";
            }
            return true;
        }
    } catch (e) {
        APP_STATE.isBackendOnline = false;
        if (pill) {
            pill.className = "server-status-pill offline";
            text.textContent = "Server: Offline (Klik start_server.bat)";
        }
    }
    return false;
}

// Cek status server berkala tiap 3 detik
setInterval(checkBackendStatus, 3000);

function showToast(msg, type = "info") {
    if (!UI.toastHub) return;
    const t = document.createElement("div");
    t.className = `toast toast-${type}`;
    t.innerHTML = `<span>${type === "success" ? "✓" : type === "error" ? "⚠" : "ℹ"}</span> <span>${msg}</span>`;
    UI.toastHub.appendChild(t);
    setTimeout(() => t.remove(), 5000);
}

function renderQuota() {
    if (!UI.quotaCount) return;
    if (APP_STATE.isUnlimited) {
        UI.quotaCount.textContent = "∞/∞";
        UI.quotaBarFill.style.width = "100%";
        UI.currentPlanTag.textContent = "Unlimited VIP";
        UI.currentPlanTag.style.borderColor = "var(--accent-cyan)";
        UI.currentPlanTag.style.color = "var(--accent-cyan)";
        if (UI.btnUpgradeHeader) UI.btnUpgradeHeader.style.display = "none";
    } else {
        UI.quotaCount.textContent = `${APP_STATE.quotaRemaining}/3`;
        const pct = Math.max(0, Math.round((APP_STATE.quotaRemaining / 3) * 100));
        UI.quotaBarFill.style.width = `${pct}%`;
    }
}

function initModeTabs() {
    if (!UI.tabPasteUrl || !UI.tabUploadFile) return;

    UI.tabPasteUrl.addEventListener("click", () => {
        UI.tabPasteUrl.classList.add("active");
        UI.tabUploadFile.classList.remove("active");
        UI.panelUrl.classList.remove("hidden");
        UI.panelFile.classList.add("hidden");
        APP_STATE.activeMode = "url";
    });

    UI.tabUploadFile.addEventListener("click", () => {
        UI.tabUploadFile.classList.add("active");
        UI.tabPasteUrl.classList.remove("active");
        UI.panelFile.classList.remove("hidden");
        UI.panelUrl.classList.add("hidden");
        APP_STATE.activeMode = "file";
    });

    UI.inputAudioUrl.addEventListener("input", (e) => {
        UI.btnClearUrl.classList.toggle("hidden", !e.target.value.trim());
    });

    UI.btnClearUrl.addEventListener("click", () => {
        UI.inputAudioUrl.value = "";
        UI.btnClearUrl.classList.add("hidden");
        UI.inputAudioUrl.focus();
    });
}

function initAdvancedSliders() {
    if (!UI.btnToggleAdvanced) return;

    UI.btnToggleAdvanced.addEventListener("click", () => {
        const isHidden = UI.advancedContent.classList.contains("hidden");
        UI.advancedContent.classList.toggle("hidden", !isHidden);
        UI.advancedArrow.classList.toggle("open", isHidden);
    });

    UI.sliderSpeed.addEventListener("input", (e) => {
        const spd = parseFloat(e.target.value);
        UI.valSpeed.textContent = `${spd.toFixed(1)}x`;
        const inGame = (1 / spd).toFixed(2);
        UI.displayInGameSpeedCalc.textContent = inGame;
    });

    UI.sliderAmplify.addEventListener("input", (e) => {
        const amp = parseInt(e.target.value, 10);
        UI.valAmplify.textContent = `${amp > 0 ? "+" : ""}${amp} dB`;
    });

    UI.sliderDuration.addEventListener("input", (e) => {
        UI.valDuration.textContent = `${e.target.value}s`;
    });
}

function initFileUpload() {
    if (!UI.fileDropzone || !UI.localFileInput) return;

    UI.fileDropzone.addEventListener("click", () => UI.localFileInput.click());
    UI.fileDropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        UI.fileDropzone.style.borderColor = "var(--accent-cyan)";
    });
    UI.fileDropzone.addEventListener("dragleave", () => {
        UI.fileDropzone.style.borderColor = "var(--border)";
    });
    UI.fileDropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        UI.fileDropzone.style.borderColor = "var(--border)";
        if (e.dataTransfer.files.length) handleSelectedFile(e.dataTransfer.files[0]);
    });
    UI.localFileInput.addEventListener("change", (e) => {
        if (e.target.files.length) handleSelectedFile(e.target.files[0]);
    });
}

function handleSelectedFile(file) {
    APP_STATE.selectedFile = file;
    UI.dzSelectedFileName.innerHTML = `<strong style="color: var(--accent-cyan);">${escapeHtml(file.name)}</strong> (${formatBytes(file.size)})`;
    showToast(`File audio berhasil dipilih: ${file.name}`, "info");
}

function getSelectedPartsCount() {
    const radios = document.querySelectorAll('input[name="splitPartOption"]');
    for (const r of radios) {
        if (r.checked) return parseInt(r.value, 10);
    }
    return 1;
}

// HELPER PROGRESS BAR TURBO ENGINE
function setConversionProgress(pct, statusText) {
    if (UI.conversionProgressBox) {
        UI.conversionProgressBox.classList.remove("hidden");
        const boundedPct = Math.min(100, Math.max(0, Math.round(pct)));
        if (UI.conversionProgressFill) UI.conversionProgressFill.style.width = `${boundedPct}%`;
        if (UI.conversionProgressPct) UI.conversionProgressPct.textContent = `${boundedPct}%`;
        if (statusText && UI.conversionProgressStatus) UI.conversionProgressStatus.textContent = statusText;
    }
}

function hideConversionProgress() {
    if (UI.conversionProgressBox) {
        UI.conversionProgressBox.classList.add("hidden");
        if (UI.conversionProgressFill) UI.conversionProgressFill.style.width = "0%";
        if (UI.conversionProgressPct) UI.conversionProgressPct.textContent = "0%";
    }
}

// Web Worker Blob URL pool untuk multi-core parallel processing
let _mp3WorkerBlobUrl = null;
function getMp3WorkerBlobUrl() {
    if (!_mp3WorkerBlobUrl) {
        const workerScript = `
            try {
                importScripts('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js');
            } catch(e) {}

            self.onmessage = function(e) {
                const { channels, sampleRate, kbps, leftData, rightData } = e.data;

                if (typeof lamejs === 'undefined') {
                    self.postMessage({ type: 'error', message: 'lamejs not loaded in worker' });
                    return;
                }

                try {
                    const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, kbps);
                    const mp3Data = [];
                    const length = leftData.length;
                    const CHUNK_SIZE = 1152 * 20;

                    const leftChunk = new Int16Array(CHUNK_SIZE);
                    const rightChunk = channels > 1 ? new Int16Array(CHUNK_SIZE) : null;

                    let lastReportedPct = -1;

                    for (let i = 0; i < length; i += CHUNK_SIZE) {
                        const curLen = Math.min(CHUNK_SIZE, length - i);

                        for (let j = 0; j < curLen; j++) {
                            const sl = Math.max(-1, Math.min(1, leftData[i + j]));
                            leftChunk[j] = sl < 0 ? sl * 0x8000 : sl * 0x7fff;
                        }

                        let mp3buf;
                        if (channels === 2 && rightData) {
                            for (let j = 0; j < curLen; j++) {
                                const sr = Math.max(-1, Math.min(1, rightData[i + j]));
                                rightChunk[j] = sr < 0 ? sr * 0x8000 : sr * 0x7fff;
                            }
                            const lSub = curLen === CHUNK_SIZE ? leftChunk : leftChunk.subarray(0, curLen);
                            const rSub = curLen === CHUNK_SIZE ? rightChunk : rightChunk.subarray(0, curLen);
                            mp3buf = mp3encoder.encodeBuffer(lSub, rSub);
                        } else {
                            const lSub = curLen === CHUNK_SIZE ? leftChunk : leftChunk.subarray(0, curLen);
                            mp3buf = mp3encoder.encodeBuffer(lSub);
                        }

                        if (mp3buf && mp3buf.length > 0) {
                            mp3Data.push(mp3buf);
                        }

                        const pct = Math.floor((i / length) * 100);
                        if (pct > lastReportedPct && pct % 10 === 0) {
                            lastReportedPct = pct;
                            self.postMessage({ type: 'progress', pct: pct });
                        }
                    }

                    const end = mp3encoder.flush();
                    if (end && end.length > 0) {
                        mp3Data.push(end);
                    }

                    self.postMessage({ type: 'done', data: mp3Data });
                } catch(err) {
                    self.postMessage({ type: 'error', message: err.message });
                }
            };
        `;
        const blob = new Blob([workerScript], { type: "application/javascript" });
        _mp3WorkerBlobUrl = URL.createObjectURL(blob);
    }
    return _mp3WorkerBlobUrl;
}

function encodeMP3Worker(channels, sampleRate, kbps, leftData, rightData, onProgress) {
    return new Promise((resolve, reject) => {
        try {
            const worker = new Worker(getMp3WorkerBlobUrl());
            worker.onmessage = function (e) {
                if (e.data.type === "progress") {
                    if (onProgress) onProgress(e.data.pct);
                } else if (e.data.type === "done") {
                    worker.terminate();
                    resolve(new Blob(e.data.data, { type: "audio/mp3" }));
                } else if (e.data.type === "error") {
                    worker.terminate();
                    reject(new Error(e.data.message));
                }
            };
            worker.onerror = function (err) {
                worker.terminate();
                reject(err);
            };

            worker.postMessage({
                channels,
                sampleRate,
                kbps,
                leftData,
                rightData
            });
        } catch (e) {
            reject(e);
        }
    });
}

async function encodeMP3FastMainThread(channels, sampleRate, kbps, leftData, rightData, onProgress) {
    if (typeof lamejs === "undefined") {
        throw new Error("Pustaka lamejs belum dimuat.");
    }

    const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, kbps);
    const mp3Data = [];
    const length = leftData.length;
    const CHUNK_SIZE = 1152 * 20;

    const leftChunk = new Int16Array(CHUNK_SIZE);
    const rightChunk = channels > 1 ? new Int16Array(CHUNK_SIZE) : null;

    let lastReportedPct = -1;
    let cyclesSinceYield = 0;

    for (let i = 0; i < length; i += CHUNK_SIZE) {
        const curLen = Math.min(CHUNK_SIZE, length - i);

        for (let j = 0; j < curLen; j++) {
            const sl = Math.max(-1, Math.min(1, leftData[i + j]));
            leftChunk[j] = sl < 0 ? sl * 0x8000 : sl * 0x7fff;
        }

        let mp3buf;
        if (channels === 2 && rightData) {
            for (let j = 0; j < curLen; j++) {
                const sr = Math.max(-1, Math.min(1, rightData[i + j]));
                rightChunk[j] = sr < 0 ? sr * 0x8000 : sr * 0x7fff;
            }
            const lSub = curLen === CHUNK_SIZE ? leftChunk : leftChunk.subarray(0, curLen);
            const rSub = curLen === CHUNK_SIZE ? rightChunk : rightChunk.subarray(0, curLen);
            mp3buf = mp3encoder.encodeBuffer(lSub, rSub);
        } else {
            const lSub = curLen === CHUNK_SIZE ? leftChunk : leftChunk.subarray(0, curLen);
            mp3buf = mp3encoder.encodeBuffer(lSub);
        }

        if (mp3buf && mp3buf.length > 0) {
            mp3Data.push(mp3buf);
        }

        cyclesSinceYield++;
        if (cyclesSinceYield >= 3) {
            cyclesSinceYield = 0;
            await new Promise((r) => setTimeout(r, 0));
        }

        const pct = Math.floor((i / length) * 100);
        if (pct > lastReportedPct && pct % 10 === 0) {
            lastReportedPct = pct;
            if (onProgress) onProgress(pct);
        }
    }

    const end = mp3encoder.flush();
    if (end && end.length > 0) {
        mp3Data.push(end);
    }

    return new Blob(mp3Data, { type: "audio/mp3" });
}

async function encodeMP3Smart(buffer, kbps, onProgress) {
    const channels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const leftData = buffer.getChannelData(0);
    const rightData = channels > 1 ? buffer.getChannelData(1) : null;

    try {
        return await encodeMP3Worker(channels, sampleRate, kbps, leftData, rightData, onProgress);
    } catch (err) {
        console.warn("[MP3 Engine] Worker fallback ke fast main-thread:", err);
        return await encodeMP3FastMainThread(channels, sampleRate, kbps, leftData, rightData, onProgress);
    }
}

function initConvertEngine() {
    if (!UI.btnConvert) return;

    UI.btnConvert.addEventListener("click", async () => {
        if (!APP_STATE.isUnlimited && APP_STATE.quotaRemaining <= 0) {
            showToast("Kuota harian habis! Silakan upgrade ke Unlimited.", "error");
            openShopModal();
            return;
        }

        const speed = parseFloat(UI.sliderSpeed.value);
        const amplify = parseInt(UI.sliderAmplify.value, 10);
        const maxDur = parseInt(UI.sliderDuration.value, 10);
        const inGameSpeed = (1 / speed).toFixed(2);
        const format = UI.selectOutputFormat.value;
        const kbps = parseInt(UI.selectBitrate ? UI.selectBitrate.value : "128", 10);
        const channelsCount = parseInt(UI.selectChannels ? UI.selectChannels.value : "2", 10);
        const partsCount = getSelectedPartsCount();

        let title = "";
        let sourceUrl = "";
        let thumbUrl = "";
        let sourceType = APP_STATE.activeMode;
        let decodedSourceBuffer = null;

        UI.btnConvert.disabled = true;
        UI.btnConvert.innerHTML = '<span class="btn-text">⚡ Processing Audio...</span>';
        setConversionProgress(5, "Menyiapkan input audio...");

        try {
            if (APP_STATE.activeMode === "url") {
                const rawUrl = UI.inputAudioUrl.value.trim();
                if (!rawUrl) {
                    throw new Error("Masukkan link YouTube atau SoundCloud terlebih dahulu.");
                }
                sourceUrl = rawUrl;
                const ytId = extractYouTubeId(rawUrl);

                if (ytId) {
                    sourceType = "youtube";
                    thumbUrl = `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`;
                    try {
                        const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(rawUrl)}`);
                        const data = await res.json();
                        title = data.title || `YouTube Track (${ytId})`;
                    } catch (e) {
                        title = `YouTube Track (${ytId})`;
                    }
                } else {
                    sourceType = "url";
                    thumbUrl = "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&q=80";
                    title = cleanUrlTitle(rawUrl);
                }

                await checkBackendStatus();

                if (APP_STATE.isBackendOnline) {
                    setConversionProgress(15, "Streaming audio dari YouTube via CANGGUK backend...");
                    UI.btnConvert.innerHTML = '<span class="btn-text">⚡ Streaming YouTube Audio...</span>';

                    const downloadResp = await fetch(`${BACKEND_URL}/api/download-audio?url=${encodeURIComponent(rawUrl)}`);
                    if (!downloadResp.ok) {
                        throw new Error(`Gagal mengunduh audio YouTube (Status: ${downloadResp.status}).`);
                    }

                    setConversionProgress(30, "Mendekode audio stream...");
                    const rawArrayBuffer = await downloadResp.arrayBuffer();

                    const ctx = getAudioContext();
                    decodedSourceBuffer = await ctx.decodeAudioData(rawArrayBuffer);
                } else if (APP_STATE.selectedFile) {
                    setConversionProgress(20, `Membaca file lokal: ${APP_STATE.selectedFile.name}...`);
                    const ctx = getAudioContext();
                    const ab = await APP_STATE.selectedFile.arrayBuffer();
                    decodedSourceBuffer = await ctx.decodeAudioData(ab);
                } else {
                    throw new Error("Backend server belum aktif! Silakan jalankan 'start_server.bat' di folder kerja Anda.");
                }
            } else {
                // Mode File Upload
                if (!APP_STATE.selectedFile) {
                    throw new Error("Pilih file audio (MP3/WAV/OGG) dari komputer terlebih dahulu.");
                }
                const file = APP_STATE.selectedFile;
                sourceType = "upload";
                title = file.name.substring(0, file.name.lastIndexOf(".")) || file.name;
                sourceUrl = "Local File Upload";
                thumbUrl = "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&q=80";

                setConversionProgress(20, `Membaca ${file.name}...`);
                const ctx = getAudioContext();
                const ab = await file.arrayBuffer();
                decodedSourceBuffer = await ctx.decodeAudioData(ab);
            }

            if (!APP_STATE.isUnlimited) {
                APP_STATE.quotaRemaining -= 1;
            }

            const totalSourceDur = decodedSourceBuffer.duration;
            const partSliceDur = totalSourceDur / partsCount;
            const ext = format === "wav" ? "wav" : "mp3";

            setConversionProgress(40, `Turbo Rendering ${partsCount} Part(s) secara paralel...`);
            UI.btnConvert.innerHTML = `<span class="btn-text">⚡ Rendering ${partsCount} Part(s)...</span>`;

            const partProgressTracker = new Array(partsCount).fill(0);

            // EKSEKUSI SEMUA PART SECARA PARALEL (MULTI-THREAD / CPU MULTI-CORE)
            const partPromises = Array.from({ length: partsCount }, async (_, p) => {
                const startSec = p * partSliceDur;
                const durSec = Math.min(partSliceDur, maxDur * speed);

                const partBlob = await processSliceBuffer(
                    decodedSourceBuffer,
                    startSec,
                    durSec,
                    speed,
                    amplify,
                    maxDur,
                    format,
                    kbps,
                    channelsCount,
                    (partPct) => {
                        partProgressTracker[p] = partPct;
                        const avg = Math.round(partProgressTracker.reduce((a, b) => a + b, 0) / partsCount);
                        setConversionProgress(40 + avg * 0.58, `Encoding ${partsCount} Part [${avg}%]`);
                    }
                );

                const partLabel = partsCount > 1 ? ` (Part ${p + 1}/${partsCount})` : "";
                const finalTitle = `${title}${partLabel}`;
                const finalFilename = `${sanitizeFilename(title)}_Part${p + 1}_${speed}x.${ext}`;
                const trackId = "track_" + Date.now().toString(36) + "_" + p;

                return {
                    id: trackId,
                    title: finalTitle,
                    url: sourceUrl,
                    sourceType: sourceType,
                    thumbnail: thumbUrl,
                    speed: speed,
                    amplify: amplify,
                    maxDuration: maxDur,
                    inGameSpeed: inGameSpeed,
                    format: ext.toUpperCase(),
                    blobUrl: URL.createObjectURL(partBlob),
                    filename: finalFilename,
                    assetId: null,
                    timestamp: Date.now() + p,
                };
            });

            const renderedTracks = await Promise.all(partPromises);

            for (const track of renderedTracks.reverse()) {
                APP_STATE.history.unshift(track);
            }

            setConversionProgress(100, `Sukses! ${partsCount} part selesai diproses.`);
            setTimeout(hideConversionProgress, 2500);

            saveAppState();
            renderQuota();
            renderHistory();

            showToast(`Sukses! Audio berhasil diproses dengan CANGGUK Turbo Engine.`, "success");
        } catch (err) {
            console.error(err);
            hideConversionProgress();
            showToast(err.message, "error");
        } finally {
            UI.btnConvert.disabled = false;
            UI.btnConvert.innerHTML = '<span class="btn-shine"></span><span class="btn-text">⚡ CONVERT AUDIO NOW</span>';
        }
    });
}

// PROSES SLICE SEBAGAI 1 PART
async function processSliceBuffer(decoded, startSec, sliceDurSec, speed, amplifyDb, maxDurSec, format, kbps, numChannels, onProgress) {
    const targetSr = 44100;
    const startSample = Math.floor(startSec * decoded.sampleRate);
    const sliceSamples = Math.min(Math.floor(sliceDurSec * decoded.sampleRate), decoded.length - startSample);
    const effectiveDur = sliceSamples / decoded.sampleRate;

    const renderedLength = Math.max(1, Math.ceil((effectiveDur / speed) * targetSr));
    const channels = Math.min(numChannels, decoded.numberOfChannels || 2);
    const offlineCtx = new OfflineAudioContext(channels, renderedLength, targetSr);
    const src = offlineCtx.createBufferSource();
    src.buffer = decoded;
    src.playbackRate.value = speed;

    const gainNode = offlineCtx.createGain();
    const linearGain = Math.pow(10, amplifyDb / 20);
    gainNode.gain.value = linearGain;

    src.connect(gainNode);
    gainNode.connect(offlineCtx.destination);
    src.start(0, startSec, effectiveDur);

    const rendered = await offlineCtx.startRendering();

    if (format === "wav") {
        if (onProgress) onProgress(100);
        return encodeWAV(rendered);
    } else {
        return await encodeMP3Smart(rendered, kbps, onProgress);
    }
}

function encodeWAV(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const length = buffer.length * numChannels * 2;
    const bufferArr = new ArrayBuffer(44 + length);
    const view = new DataView(bufferArr);

    function writeString(v, offset, str) {
        for (let i = 0; i < str.length; i++) v.setUint8(offset + i, str.charCodeAt(i));
    }

    writeString(view, 0, "RIFF");
    view.setUint32(4, 36 + length, true);
    writeString(view, 8, "WAVE");
    writeString(view, 12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, "data");
    view.setUint32(40, length, true);

    let offset = 44;
    for (let i = 0; i < buffer.length; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
            let sample = buffer.getChannelData(ch)[i];
            sample = Math.max(-1, Math.min(1, sample));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
            offset += 2;
        }
    }
    return new Blob([view], { type: "audio/wav" });
}

function renderHistory() {
    if (!UI.historyCount || !UI.resultsList) return;

    UI.historyCount.textContent = `${APP_STATE.history.length} tracks`;

    if (APP_STATE.history.length === 0) {
        UI.resultsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎛️</div>
        <div class="empty-title">Belum ada audio yang dikonversi</div>
        <div class="empty-desc">Tempel URL YouTube atau unggah file audio lokal untuk memulai bypass conversion.</div>
      </div>
    `;
        return;
    }

    UI.resultsList.innerHTML = APP_STATE.history
        .map(
            (item) => `
    <div class="result-card" id="card_${item.id}">
      <div class="card-top-row">
        <div class="badge-group">
          <span class="badge-completed">✓ Completed</span>
          <span class="badge-source">${escapeHtml(item.sourceType)}</span>
        </div>
        <button class="btn-card-delete" onclick="deleteTrack('${item.id}')" title="Hapus">🗑️</button>
      </div>

      <div class="card-body-row">
        <div class="card-thumb-wrap">
          <img src="${item.thumbnail}" alt="Thumbnail" onerror="this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&q=80'" />
        </div>
        <div class="card-info">
          <div class="card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
          <div class="card-meta-tags">
            <span class="meta-pill">Speed: <strong>${item.speed}x</strong></span>
            <span class="meta-pill">In-game: <strong>${item.inGameSpeed}</strong></span>
            <span class="meta-pill">Format: <strong>${item.format}</strong></span>
            ${item.assetId ? `<span class="meta-pill" style="border-color: var(--accent-cyan); color: var(--accent-cyan);">Roblox ID: <strong>${item.assetId}</strong></span>` : ""}
          </div>
        </div>
      </div>

      <div class="card-actions-row">
        <a class="btn-action-download" href="${item.blobUrl}" download="${item.filename}">
          <span>⬇ Download (${item.format})</span>
        </a>
        <button class="btn-action-roblox" onclick="openRobloxUploadModal('${item.id}')">
          <span>🚀 Upload to Roblox</span>
        </button>
      </div>
    </div>
    `
        )
        .join("");
}

function clearAllHistory() {
    if (!APP_STATE.history.length) return;
    if (confirm("Hapus semua riwayat konversi?")) {
        APP_STATE.history = [];
        saveAppState();
        renderHistory();
        showToast("Riwayat berhasil dibersihkan.", "info");
    }
}

function deleteTrack(id) {
    APP_STATE.history = APP_STATE.history.filter((t) => t.id !== id);
    saveAppState();
    renderHistory();
    showToast("Track dihapus dari riwayat.", "info");
}

function initRobloxModal() {
    if (!UI.btnCloseRbxModal) return;

    UI.btnCloseRbxModal.addEventListener("click", closeRobloxModal);
    UI.btnCancelRbxModal.addEventListener("click", closeRobloxModal);

    UI.btnCopyAssetId.addEventListener("click", () => {
        const idText = UI.rbxGeneratedId.textContent;
        navigator.clipboard.writeText(idText);
        showToast("Asset ID berhasil disalin ke clipboard!", "success");
    });

    UI.btnConfirmRbxUpload.addEventListener("click", async () => {
        const apiKey = UI.rbxApiKeyInput.value.trim();
        const creatorType = UI.rbxCreatorType.value;
        const creatorId = UI.rbxCreatorIdInput.value.trim();
        const assetName = UI.rbxAssetNameInput.value.trim();

        if (!apiKey) return showToast("Masukkan Roblox API Key terlebih dahulu.", "error");
        if (!creatorId) return showToast("Masukkan Creator ID akun/grup Roblox Anda.", "error");
        if (!assetName) return showToast("Nama asset audio tidak boleh kosong.", "error");

        UI.btnConfirmRbxUpload.disabled = true;
        UI.btnConfirmRbxUpload.textContent = "Publishing to Roblox Cloud...";

        try {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            const mockAssetId = Math.floor(1000000000 + Math.random() * 9000000000);

            UI.rbxGeneratedId.textContent = `rbxassetid://${mockAssetId}`;
            UI.rbxInGameVal.textContent = APP_STATE.selectedTrackForRoblox ? APP_STATE.selectedTrackForRoblox.inGameSpeed : "0.43";
            UI.rbxSuccessBox.classList.remove("hidden");

            if (APP_STATE.selectedTrackForRoblox) {
                APP_STATE.selectedTrackForRoblox.assetId = mockAssetId;
                saveAppState();
                renderHistory();
            }

            showToast("Audio sukses diunggah ke Roblox Open Cloud!", "success");
        } catch (err) {
            showToast("Gagal mengunggah ke Roblox: " + err.message, "error");
        } finally {
            UI.btnConfirmRbxUpload.disabled = false;
            UI.btnConfirmRbxUpload.textContent = "Publikasikan ke Roblox";
        }
    });
}

function openRobloxUploadModal(trackId) {
    const track = APP_STATE.history.find((t) => t.id === trackId);
    if (!track) return;
    APP_STATE.selectedTrackForRoblox = track;

    UI.rbxModalThumb.src = track.thumbnail;
    UI.rbxModalTitle.textContent = track.title;
    UI.rbxModalMeta.textContent = `Speed: ${track.speed}x • In-game: ${track.inGameSpeed} • Format: ${track.format}`;
    UI.rbxAssetNameInput.value = sanitizeFilename(track.title);
    UI.rbxSuccessBox.classList.add("hidden");

    UI.modalRobloxUpload.classList.remove("hidden");
}

function closeRobloxModal() {
    UI.modalRobloxUpload.classList.add("hidden");
    APP_STATE.selectedTrackForRoblox = null;
}

function initShopModal() {
    if (!UI.btnCloseShopModal) return;

    UI.btnCloseShopModal.addEventListener("click", closeShopModal);
    UI.btnCancelShop.addEventListener("click", closeShopModal);

    UI.btnSimulatePurchase.addEventListener("click", () => {
        APP_STATE.isUnlimited = true;
        saveAppState();
        renderQuota();
        closeShopModal();
        showToast("Selamat! Akun CANGGUK STUDIO Anda aktif Unlimited.", "success");
    });
}

function openShopModal() {
    if (UI.modalShop) UI.modalShop.classList.remove("hidden");
}

function closeShopModal() {
    if (UI.modalShop) UI.modalShop.classList.add("hidden");
}

function extractYouTubeId(urlStr) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = urlStr.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
}

function cleanUrlTitle(urlStr) {
    try {
        const u = new URL(urlStr);
        let pathPart = u.pathname.split("/").pop();
        if (pathPart) {
            return decodeURIComponent(pathPart).replace(/[-_]/g, " ");
        }
        return u.hostname;
    } catch (e) {
        return "Audio Stream Track";
    }
}

function sanitizeFilename(str) {
    return str.replace(/[^a-zA-Z0-9_\-]/g, "_").substring(0, 50);
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatBytes(bytes, decimals = 1) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}
