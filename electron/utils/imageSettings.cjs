function resolveImageSettings(settings = {}) {
    if (settings.preserveExistingSettings === false) return { ...settings };

    return {
        ...settings,
        width: undefined,
        height: undefined,
        maintainAspectRatio: true,
        quality: 100,
        compressionLevel: 6,
        preserveMetadata: true,
        preserveTransparency: true,
        preserveAnimation: true,
        lossless: true,
        background: "#ffffff",
    };
}

module.exports = { resolveImageSettings };
