const RELEASES_API = "https://api.github.com/repos/rasuon/codeAI/releases/latest";
const RELEASES_URL = "https://github.com/rasuon/codeAI/releases/latest";

function detectOperatingSystem() {
    const platform = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent;
    const value = platform.toLowerCase();

    if (value.includes("win")) return "windows";
    if (value.includes("mac")) return "macos";
    if (value.includes("linux") && !value.includes("android")) return "linux";
    return "unknown";
}

function getAssetScore(name, operatingSystem) {
    const value = name.toLowerCase();

    if (operatingSystem === "windows") {
        if (value.endsWith(".exe") || value.endsWith(".msi")) return 4;
        if (value.includes("win")) return 3;
    }

    if (operatingSystem === "macos") {
        if (value.endsWith(".dmg") || value.endsWith(".pkg")) return 4;
        if (value.includes("mac") || value.includes("darwin") || value.includes("osx")) return 3;
    }

    if (operatingSystem === "linux") {
        if (value.endsWith(".appimage")) return 4;
        if (value.endsWith(".deb") || value.endsWith(".rpm")) return 3;
        if (value.includes("linux")) return 4;
    }

    return 0;
}

function findAsset(release, operatingSystem) {
    return release.assets
        .map((asset) => ({ asset, score: getAssetScore(asset.name, operatingSystem) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)[0]?.asset;
}

async function getLatestRelease() {
    const response = await fetch(RELEASES_API, {
        headers: { Accept: "application/vnd.github+json" }
    });

    if (!response.ok) {
        throw new Error(`GitHub returned ${response.status}`);
    }

    return response.json();
}

async function downloadForOperatingSystem(link) {
    const requestedOS = link.dataset.downloadOs;
    const operatingSystem = requestedOS === "auto"
        ? detectOperatingSystem()
        : requestedOS;
    const status = document.querySelector("#download-status");

    if (operatingSystem === "unknown") {
        if (status) status.textContent = "Choose your platform from the options below.";
        window.location.href = RELEASES_URL;
        return;
    }

    if (status) status.textContent = `Finding the ${operatingSystem} release…`;

    try {
        const release = await getLatestRelease();
        const asset = findAsset(release, operatingSystem);

        if (!asset) {
            if (status) status.textContent = `No ${operatingSystem} build found. Opening GitHub Releases…`;
            window.location.href = release.html_url || RELEASES_URL;
            return;
        }

        if (status) status.textContent = `Downloading ${asset.name}…`;
        window.location.href = asset.browser_download_url;
    } catch (error) {
        if (status) status.textContent = "Could not reach GitHub Releases. Opening the release page…";
        window.location.href = RELEASES_URL;
    }
}

document.querySelectorAll("[data-download-os]").forEach((link) => {
    link.addEventListener("click", (event) => {
        event.preventDefault();
        downloadForOperatingSystem(link);
    });
});

const status = document.querySelector("#download-status");
const detectedOS = detectOperatingSystem();

if (status && detectedOS !== "unknown") {
    const labels = {
        windows: "Windows",
        macos: "macOS",
        linux: "Linux"
    };
    const label = labels[detectedOS];
    status.textContent = `Ready to download for ${label} from GitHub Releases.`;
}
