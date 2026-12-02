const { test } = require('node:test');
const assert = require('node:assert/strict');

test('conversion output reset clears every field and creates independent arrays', async () => {
    const { getConversionOutput } = await import('../src/utils/conversionResult.js');
    const first = getConversionOutput();
    const second = getConversionOutput();
    assert.equal(Object.keys(first).length, 15);
    assert.equal(first.outputCount, 0);
    assert.deepEqual(first.outputFiles, []);
    assert.notEqual(first.outputFiles, second.outputFiles);
    for (const [key, value] of Object.entries(first)) {
        if (!['outputCount', 'outputFiles'].includes(key)) assert.equal(value, null, key);
    }
});

test('conversion output preserves all result metadata including zero values', async () => {
    const { getConversionOutput } = await import('../src/utils/conversionResult.js');
    const files = [{ path: 'one.png' }, { path: 'two.png' }];
    assert.deepEqual(getConversionOutput({ outputPath: 'one.png', outputSize: 100, width: 20, height: 30, duration: 0, sampleRate: 48000, channels: 2, bitrate: 192, codec: 'aac', frameRate: 30, videoBitrate: 500, audioCodec: 'aac', pageCount: 2, outputFiles: files, outputCount: 2 }), {
        outputPath: 'one.png', outputSize: 100, outputWidth: 20, outputHeight: 30, outputDuration: 0, outputSampleRate: 48000, outputChannels: 2, outputBitrate: 192, outputCodec: 'aac', outputFrameRate: 30, outputVideoBitrate: 500, outputAudioCodec: 'aac', outputPageCount: 2, outputFiles: files, outputCount: 2,
    });
    assert.equal(getConversionOutput({ outputPath: 'file.pdf' }).outputCount, 1);
});
