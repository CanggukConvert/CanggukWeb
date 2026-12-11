// CANGGUK STUDIO — Local Backend Server (Node.js)
// Melayani Web Dashboard & Mengunduh Audio YouTube Penuh Tanpa Batasan Browser CORS

const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const { exec, spawn } = require("child_process");

const PORT = 3000;
const PUBLIC_DIR = __dirname;
const YTDLP_PATH = path.join(__dirname, "yt-dlp.exe");

// Helper download dengan follow redirect multi-hop (GitHub 302 -> 302 -> 200)
function downloadFile(fileUrl, destPath) {
    return new Promise((resolve, reject) => {
        function get(currentUrl, redirectCount = 0) {
            if (redirectCount > 5) return reject(new Error("Too many redirects"));
            const protocol = currentUrl.startsWith("https") ? https : http;
            protocol
                .get(currentUrl, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" } }, (res) => {
                    if ([301, 302, 303, 307, 308].includes(res.statusCode)) {
                        res.resume();
                        return get(res.headers.location, redirectCount + 1);
                    }
                    if (res.statusCode !== 200) {
                        res.resume();
                        return reject(new Error(`Download failed with status: ${res.statusCode}`));
                    }
                    const fileStream = fs.createWriteStream(destPath);
                    res.pipe(fileStream);
                    fileStream.on("finish", () => {
                        fileStream.close(() => resolve(destPath));
                    });
                    fileStream.on("error", (err) => {
                        fs.unlink(destPath, () => { });
                        reject(err);
                    });
                })
                .on("error", reject);
        }
        get(fileUrl);
    });
}

// Pastikan yt-dlp.exe tersedia
async function ensureYtDlp() {
    if (fs.existsSync(YTDLP_PATH)) {
        try {
            const stats = fs.statSync(YTDLP_PATH);
            if (stats.size > 1024 * 1024) {
                return YTDLP_PATH;
            } else {
                console.warn("[Setup] yt-dlp.exe corrupt/invalid. Mengunduh ulang...");
                fs.unlinkSync(YTDLP_PATH);
            }
        } catch (e) { }
    }

    // Cek apakah yt-dlp terpasang di sistem PATH
    const sysPath = await new Promise((resolve) => {
        exec("where yt-dlp", (err, stdout) => {
            if (!err && stdout.trim()) {
                resolve(stdout.trim().split("\r\n")[0]);
            } else {
                resolve(null);
            }
        });
    });

    if (sysPath) {
        console.log(`[Setup] Menggunakan yt-dlp dari sistem: ${sysPath}`);
        return sysPath;
    }

    // Coba unduh via curl.exe (bawaan Windows)
    console.log("[Setup] Mengunduh yt-dlp.exe resmi dari GitHub Releases...");
    const curlSuccess = await new Promise((resolve) => {
        exec(`curl.exe -L -o "${YTDLP_PATH}" "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"`, (err) => {
            if (!err && fs.existsSync(YTDLP_PATH) && fs.statSync(YTDLP_PATH).size > 1024 * 1024) {
                resolve(true);
            } else {
                resolve(false);
            }
        });
    });

    if (curlSuccess) {
        console.log("[Setup] yt-dlp.exe berhasil diunduh via curl!");
        return YTDLP_PATH;
    }

    // Fallback unduh via Node.js stream
    try {
        await downloadFile("https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe", YTDLP_PATH);
        console.log("[Setup] yt-dlp.exe berhasil diunduh via Node.js!");
        return YTDLP_PATH;
    } catch (err) {
        console.error("[Setup Error] Gagal mengunduh yt-dlp:", err.message);
        return null;
    }
}

// Download stream audio via yt-dlp langsung ke browser
function downloadWithYtDlp(binPath, targetUrl, res) {
    console.log(`[CANGGUK Engine] Mengunduh audio YouTube: ${targetUrl}`);

    // Optimasi format 140 (AAC 128k m4a) & multi-fragments untuk download 3x lebih cepat
    const proc = spawn(binPath, [
        "--no-check-certificates",
        "--no-playlist",
        "-f", "ba[ext=m4a]/140/ba[ext=mp3]/bestaudio/best",
        "--concurrent-fragments", "5",
        "--buffer-size", "256K",
        "-o", "-",
        targetUrl,
    ]);

    let headerSent = false;

    proc.stdout.on("data", (chunk) => {
        if (!headerSent) {
            headerSent = true;
            res.writeHead(200, {
                "Content-Type": "audio/octet-stream",
                "Access-Control-Allow-Origin": "*",
                "Transfer-Encoding": "chunked",
            });
        }
        res.write(chunk);
    });

    proc.stdout.on("end", () => {
        if (!headerSent) {
            res.writeHead(500, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
            res.end(JSON.stringify({ error: "Stream audio kosong dari YouTube." }));
        } else {
            res.end();
        }
    });

    proc.stderr.on("data", (data) => {
        const msg = data.toString();
        if (msg.includes("ERROR:")) {
            console.error("[yt-dlp Error]", msg.trim());
        }
    });

    proc.on("error", (err) => {
        console.error("[Proc Error]", err);
        if (!res.headersSent) {
            res.writeHead(500, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
            res.end(JSON.stringify({ error: err.message }));
        }
    });

    proc.on("close", (code) => {
        console.log(`[CANGGUK Engine] Selesai proses stream (exit code: ${code}).`);
    });
}

// HTTP SERVER (WHATWG URL API, Tanpa Deprecation Warning)
const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || "localhost:3000"}`);
    const pathname = reqUrl.pathname;

    // CORS Headers
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    // API Status
    if (pathname === "/api/status") {
        const hasBin = fs.existsSync(YTDLP_PATH);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "online", brand: "CANGGUK STUDIO", ytdlpReady: hasBin }));
        return;
    }

    // API Download YouTube Audio
    if (pathname === "/api/download-audio") {
        const targetUrl = reqUrl.searchParams.get("url");
        if (!targetUrl) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Parameter url wajib diisi." }));
            return;
        }

        const bin = await ensureYtDlp();
        if (!bin) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Komponen yt-dlp.exe belum siap. Periksa koneksi internet server." }));
            return;
        }

        downloadWithYtDlp(bin, targetUrl, res);
        return;
    }

    // Static File Serving (Utamakan index.html)
    let reqFile = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
    reqFile = decodeURIComponent(reqFile);
    let filePath = path.join(PUBLIC_DIR, reqFile);

    if (!fs.existsSync(filePath)) {
        filePath = path.join(PUBLIC_DIR, "index.html");
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
        ".html": "text/html; charset=UTF-8",
        ".js": "text/javascript; charset=UTF-8",
        ".css": "text/css; charset=UTF-8",
        ".json": "application/json",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
    };

    const contentType = mimeTypes[ext] || "application/octet-stream";

    fs.readFile(filePath, (err, content) => {
        if (err) {
            res.writeHead(404, { "Content-Type": "text/plain" });
            res.end("404 Not Found");
        } else {
            res.writeHead(200, { "Content-Type": contentType });
            res.end(content);
        }
    });
});

server.listen(PORT, () => {
    console.log("==================================================");
    console.log(`🎛️ CANGGUK STUDIO Backend Server Aktif: http://localhost:${PORT}`);
    console.log(`🌐 Buka di browser Anda: http://localhost:${PORT}`);
    console.log("==================================================");
    ensureYtDlp().then((bin) => {
        if (bin) console.log("[Ready] Engine downloader YouTube siap digunakan!");
    });
});
