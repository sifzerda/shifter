import { useState } from "react";
import { ShieldCheck } from "lucide-react";

export default function CertificateSigning({ disabled }) {
    const [expanded, setExpanded] = useState(false);
    const [password, setPassword] = useState("");
    const [reason, setReason] = useState("");
    const [certification, setCertification] = useState(0);
    const [visible, setVisible] = useState(false);
    const [page, setPage] = useState("1");
    const [corner, setCorner] = useState("bottom-right");
    const [label, setLabel] = useState("");
    const [busy, setBusy] = useState(false);
    const [output, setOutput] = useState(null);
    const [error, setError] = useState("");
    async function sign(event) {
        event.preventDefault();
        if (busy || disabled) return;
        setBusy(true); setOutput(null); setError("");
        const request = { password, reason, certification, ...(visible ? { appearance: { page: Number(page), corner, label } } : {}) };
        setPassword("");
        try { setOutput(await window.electronAPI.signPDFWithCertificate(request)); }
        catch (err) { setError(err.message || String(err)); }
        finally { request.password = ""; setBusy(false); }
    }
    return <section className="rounded-xl border border-zinc-700 p-4 space-y-3">
        <button type="button" disabled={busy || disabled} onClick={() => { setExpanded(!expanded); setPassword(""); }} className="flex items-center gap-2 font-semibold disabled:opacity-50">
            <ShieldCheck size={20} /> Certificate-based PDF signing
        </button>
        {expanded && <form onSubmit={sign} className="space-y-3">
            <p className="text-sm text-zinc-400">Sign a finished PDF using a local P12/PFX certificate. A new PDF is created. Further editing may invalidate the signature. This tool does not verify certificate trust.</p>
            <fieldset disabled={busy || disabled} className="space-y-3 disabled:opacity-50">
                <label className="block text-sm">Certificate password
                    <input type="password" autoComplete="off" maxLength={1024} value={password} onChange={e => setPassword(e.target.value)} className="mt-1 block w-full rounded border border-zinc-600 bg-transparent p-2" />
                </label>
                <label className="block text-sm">Signing reason (optional)
                    <input maxLength={200} value={reason} onChange={e => setReason(e.target.value)} className="mt-1 block w-full rounded border border-zinc-600 bg-transparent p-2" />
                </label>
                <label className="block text-sm">Signature type
                    <select value={certification} onChange={e => setCertification(Number(e.target.value))} className="mt-1 block w-full rounded border border-zinc-600 bg-zinc-900 p-2 text-white">
                        <option value={0}>Approval signature</option>
                        <option value={1}>Certification — no changes</option>
                        <option value={2}>Certification — form filling and signing</option>
                        <option value={3}>Certification — forms, signing and annotations</option>
                    </select>
                </label>
                {certification !== 0 && <p className="text-sm text-amber-400">Certification permissions are checked by compatible PDF readers. Shifter cannot make incremental edits or add further digital signatures to certified files.</p>}
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={visible} onChange={e => setVisible(e.target.checked)} /> Visible signature
                </label>
                {visible && <div className="space-y-2">
                    <label className="block text-sm">Page number
                        <input type="number" min={1} max={500} step={1} required value={page} onChange={e => setPage(e.target.value)} className="mt-1 block w-full rounded border border-zinc-600 bg-transparent p-2" />
                    </label>
                    <label className="block text-sm">Position
                        <select value={corner} onChange={e => setCorner(e.target.value)} className="mt-1 block w-full rounded border border-zinc-600 bg-zinc-900 p-2 text-white">
                            {[["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"], ["top-right", "Top right"], ["top-left", "Top left"]].map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                        </select>
                    </label>
                    <label className="block text-sm">Display label (optional, not verified identity)
                        <input maxLength={80} value={label} onChange={e => setLabel(e.target.value)} className="mt-1 block w-full rounded border border-zinc-600 bg-transparent p-2" />
                    </label>
                    <p className="text-xs text-amber-400">The signature box may cover existing content. Choose an empty corner. Rotated pages are not supported for visible signing.</p>
                </div>}
                <button type="submit" className="rounded bg-indigo-600 px-4 py-2 text-white">{busy ? "Signing…" : "Choose files and sign"}</button>
            </fieldset>
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {output && <div className="space-y-2 text-sm"><p role="status">Signed copy saved: {output.name}</p><button type="button" className="underline" onClick={async () => { try { await window.electronAPI.openPDFEditorOutput(output.path); } catch (err) { setError(err.message || String(err)); } }}>Open signed PDF</button></div>}
        </form>}
    </section>;
}
