import { useEffect, useRef, useState } from "react";
import { ClipboardList } from "lucide-react";

const inputClass = "mt-1 block w-full rounded border border-zinc-600 bg-zinc-900 p-2 text-white";

function FieldInput({ field, value, change }) {
    if (field.kind === "checkbox") return <input type="checkbox" checked={value} onChange={e => change(e.target.checked)} />;
    if (field.kind === "text") return <input className={inputClass} value={value} maxLength={Math.min(field.maxLength, 10000)} onChange={e => change(e.target.value)} />;
    if (field.kind === "multiline") return <textarea className={inputClass} rows={3} value={value} maxLength={Math.min(field.maxLength, 10000)} onChange={e => change(e.target.value)} />;
    if (field.kind === "radio") return <select className={inputClass} value={value} onChange={e => change(e.target.value)}><option value="">No selection</option>{field.options.map(option => <option key={option}>{option}</option>)}</select>;
    if (["dropdown", "list"].includes(field.kind)) return <select className={inputClass} multiple={field.multiple} size={field.kind === "list" ? Math.min(6, Math.max(2, field.options.length)) : undefined} value={field.multiple ? value : value[0] ?? ""} onChange={e => change(Array.from(e.target.selectedOptions, o => o.value).filter(Boolean))}>
        {!field.multiple && <option value="">No selection</option>}{field.options.map(option => <option key={option}>{option}</option>)}
    </select>;
    return <span className="text-zinc-400">{field.kind === "signature" ? "Digital signature field" : "Unsupported field"}</span>;
}

export default function ExistingFormFiller({ disabled }) {
    const [expanded, setExpanded] = useState(false);
    const [document, setDocument] = useState(null);
    const [changes, setChanges] = useState(new Map());
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [output, setOutput] = useState(null);
    const session = useRef(null);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            if (session.current) window.electronAPI.closeExistingPDFForm(session.current).catch(() => {});
        };
    }, []);
    async function run(action) {
        setBusy(true); setError(""); setOutput(null);
        try { await action(); } catch (err) { setError(err.message || String(err)); }
        finally {
            setBusy(false);
            if (!mounted.current && session.current) window.electronAPI.closeExistingPDFForm(session.current).catch(() => {});
        }
    }
    function open() { return run(async () => {
        const result = await window.electronAPI.inspectExistingPDFForm();
        if (!result) return;
        session.current = result.id;
        setDocument(result); setChanges(new Map());
    }); }
    function save() { return run(async () => {
        setOutput(await window.electronAPI.fillExistingPDFForm({ id: document.id, changes: [...changes].map(([name, value]) => ({ name, value })) }));
    }); }
    function close() { return run(async () => {
        await window.electronAPI.closeExistingPDFForm(document.id);
        session.current = null; setDocument(null); setChanges(new Map());
    }); }
    return <section className="rounded-xl border border-zinc-700 p-4 space-y-3">
        <button type="button" disabled={busy || disabled} onClick={() => setExpanded(v => !v)} className="flex items-center gap-2 font-semibold disabled:opacity-50"><ClipboardList size={20} /> Fill existing PDF forms</button>
        {expanded && <div className="space-y-3">
            <p className="text-sm text-zinc-400">Fill existing AcroForm fields and save a separate interactive PDF. Signed PDFs and XFA forms are not supported.</p>
            <fieldset disabled={busy || disabled} className="space-y-3 disabled:opacity-50">
                <button type="button" className="rounded bg-indigo-600 px-4 py-2 text-white" onClick={open}>{busy ? "Working…" : "Choose PDF form"}</button>
                {document && <>
                    <div className="flex items-center justify-between gap-2"><strong className="break-all">{document.name}</strong><button type="button" className="underline" onClick={close}>Close</button></div>
                    {!document.fields.length && <p>No supported interactive fields found. Use the PDF editor for static or scanned forms.</p>}
                    <div className="max-h-96 overflow-auto space-y-3">
                        {document.fields.map(field => <fieldset key={field.name} disabled={field.readOnly} className="rounded border border-zinc-700 p-2 disabled:opacity-60">
                            <label className="block text-sm break-all">{field.name}{field.required ? " (required)" : ""}{field.readOnly ? " (read-only)" : ""}
                                <FieldInput field={field} value={changes.has(field.name) ? changes.get(field.name) : field.value} change={value => setChanges(old => new Map(old).set(field.name, value))} />
                            </label>
                        </fieldset>)}
                    </div>
                    <button type="button" disabled={!changes.size} onClick={save} className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">Save filled PDF</button>
                </>}
            </fieldset>
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {output && <div className="text-sm"><p role="status">Saved: {output.name}</p><button type="button" className="underline" onClick={async () => { try { await window.electronAPI.openPDFEditorOutput(output.path); } catch (err) { setError(err.message || String(err)); } }}>Open filled PDF</button></div>}
        </div>}
    </section>;
}
