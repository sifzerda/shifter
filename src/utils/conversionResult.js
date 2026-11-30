// Keep queue initialization, retry and successful output metadata consistent.
const OUTPUT_FIELDS = {
    outputPath: "outputPath",
    outputSize: "outputSize",
    outputWidth: "width",
    outputHeight: "height",
    outputDuration: "duration",
    outputSampleRate: "sampleRate",
    outputChannels: "channels",
    outputBitrate: "bitrate",
    outputCodec: "codec",
    outputFrameRate: "frameRate",
    outputVideoBitrate: "videoBitrate",
    outputAudioCodec: "audioCodec",
    outputPageCount: "pageCount",
};

export function getConversionOutput(result = {}) {
    const output = Object.fromEntries(
        Object.entries(OUTPUT_FIELDS).map(([key, source]) => [
            key, result[source] ?? null,
        ])
    );
    return {
        ...output,
        outputFiles: result.outputFiles ?? [],
        outputCount: result.outputCount ?? (result.outputPath ? 1 : 0),
    };
}
