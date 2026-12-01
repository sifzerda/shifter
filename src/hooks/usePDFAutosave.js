import { useEffect, useState } from "react";
import usePDFEditorStore from "../store/usePDFEditorStore";
import { getProjectSnapshot } from "../services/pdfEditorService";

export default function usePDFAutosave() {
    const [status, setStatus] = useState("");
    useEffect(() => {
        let last = null;
        let running = false;
        let disposed = false;
        async function tick() {
            if (running || disposed) return;
            const state = usePDFEditorStore.getState();
            if (!state.document || !state.dirty) {
                last = null;
                setStatus("");
                return;
            }
            if (state.isLoading || state.isSaving) return;
            if (last?.id === state.document.id && last.pages === state.pages && last.objects === state.objects) return;
            running = true;
            try {
                await window.electronAPI.savePDFRecovery(getProjectSnapshot(state));
                last = { id: state.document.id, pages: state.pages, objects: state.objects };
                if (!disposed) setStatus("Recovery saved");
            } catch (error) {
                if (!disposed) setStatus(`Autosave unavailable: ${error.message || error}`);
            } finally { running = false; }
        }
        const timer = setInterval(tick, 15000);
        // A manual save can clear the recovery even if the next edit uses the same arrays.
        const unsubscribe = usePDFEditorStore.subscribe(state => {
            if (!state.dirty) last = null;
        });
        return () => { disposed = true; clearInterval(timer); unsubscribe(); };
    }, []);
    return status;
}
