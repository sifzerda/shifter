const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('conversion service isolates progress, publishes terminal state once and cleans up after cancellation and failure', async () => {
    const { createConversionBatch } = await import('../src/utils/conversionBatch.js');
    const { createConversionTiming } = await import('../src/utils/conversionTiming.js');
    const { getConversionOutput } = await import('../src/utils/conversionResult.js');
    const STATUS = { PENDING: 'pending', FAILED: 'failed', CONVERTING: 'converting', COMPLETED: 'completed', CANCELLED: 'cancelled' };
    const files = ['a', 'b', 'c'].map(id => ({ id, category: 'video', status: STATUS.PENDING, path: id, outputFormat: 'mp4' }));
    const updates = [];
    let progress, unsubscribed = false;
    const state = { files, outputFolder: '/output', updateFile: (id, changes) => updates.push({ id, ...changes }) };
    const useConverterStore = { getState: () => state, setState: changes => Object.assign(state, changes) };
    const api = {
        onConversionProgress: callback => { progress = callback; return () => { unsubscribed = true; }; },
        async convertFile({ jobId }) {
            progress({ jobId: 'wrong', progress: 50 });
            progress({ jobId, progress: 25 });
            if (jobId === 'a') return { cancelled: true };
            if (jobId === 'b') throw new Error('failed');
            return { outputPath: '/output/c.mp4' };
        },
    };
    const source = fs.readFileSync(require.resolve('../src/services/conversionService.js'), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/^export /gm, '');
    const context = { useConverterStore, usePDFStore: { getState: () => ({ isProcessing: false }) }, STATUS, AVAILABLE_CONVERTERS: ['video'], createConversionBatch, createConversionTiming, getConversionOutput, window: { electronAPI: api }, setInterval, clearInterval, Error };
    await vm.runInNewContext(source + '\nconvertCategory("video");', context);
    assert.equal(updates.some(update => update.id === 'wrong'), false);
    assert.deepEqual(updates.filter(update => update.cancelRequested === false).map(update => update.status), ['cancelled', 'failed', 'completed']);
    assert.equal(updates.length, 9);
    assert.equal(state.isConverting, false);
    assert.equal(state.batchTiming, null);
    assert.equal(unsubscribed, true);
});
