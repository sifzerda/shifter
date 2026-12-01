import {
    SlidersHorizontal, Bold, Italic, Underline, AlignLeft, AlignCenter,
    AlignRight, Trash2, ArrowUp, ArrowDown, BringToFront, SendToBack,
} from "lucide-react";
import { normalizeRotation } from "../../utils/editorGeometry";
import usePDFEditorStore from "../../store/usePDFEditorStore";
import { HIGHLIGHT_COLORS } from "../../../shared/pdfEditor";

const INPUT_CLASS = "w-full rounded-md border border-border bg-surface px-3 py-2 text-sm";
const FORMATTING = [["bold", "Bold", Bold], ["italic", "Italic", Italic], ["underline", "Underline", Underline]];
const ALIGNMENTS = [["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]];
const LAYERS = [
    ["Forward", "Bring forward", ArrowUp, "moveObjectLayer", "forward"],
    ["Backward", "Send backward", ArrowDown, "moveObjectLayer", "backward"],
    ["Front", "Bring to front", BringToFront, "moveObjectToEdge", "front"],
    ["Back", "Send to back", SendToBack, "moveObjectToEdge", "back"],
];

function Field({ label, children }) {
    return <label className="block space-y-2 text-xs">
        <span className="text-zinc-400">{label}</span>
        {children}
    </label>;
}

function ToggleButton({ Icon, active, title, onClick }) {
    return <button type="button" title={title} aria-label={title} aria-pressed={active}
        onClick={onClick}
        className={`flex flex-1 items-center justify-center rounded-md border p-2 ${active
            ? "border-indigo-500 bg-indigo-500/15 text-indigo-400"
            : "border-border bg-surface text-zinc-400"}`}>
        <Icon size={17} />
    </button>;
}

function ColorField({ label, value, onChange }) {
    return <Field label={label}>
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)}
            className="h-10 w-full cursor-pointer rounded border border-border bg-surface" />
    </Field>;
}

function RangeField({ label, value, onChange, min, max, step = 1, display }) {
    return <Field label={label}>
        <input type="range" min={min} max={max} step={step} value={value}
            onChange={(event) => onChange(Number(event.target.value))}
            className="w-full accent-indigo-500" />
        {display != null && <span className="block text-xs text-zinc-400">{display}</span>}
    </Field>;
}

function TextProperties({ value, change }) {
    return <>
        <Field label="Font family">
            <select className={INPUT_CLASS} value={value("fontFamily")} onChange={(event) => change("fontFamily")(event.target.value)}>
                {["Noto Sans", "Helvetica", "Times", "Courier"].map((font) => <option key={font}>{font}</option>)}
            </select>
        </Field>
        <Field label="Font size">
            <input type="number" min={6} max={96} value={value("fontSize")} className={INPUT_CLASS}
                onChange={(event) => {
                    const size = Number(event.target.value);
                    if (size >= 6 && size <= 96) change("fontSize")(size);
                }} />
        </Field>
        <Field label="Formatting">
            <div className="flex gap-2">
                {FORMATTING.map(([key, title, Icon]) => <ToggleButton key={key} Icon={Icon} title={title}
                    active={value(key)} onClick={() => change(key)(!value(key))} />)}
            </div>
        </Field>
        <Field label="Alignment">
            <div className="flex gap-2">
                {ALIGNMENTS.map(([alignment, Icon]) => <ToggleButton key={alignment} Icon={Icon} title={alignment}
                    active={value("alignment") === alignment} onClick={() => change("alignment")(alignment)} />)}
            </div>
        </Field>
        <ColorField label="Text colour" value={value("color", "fontColor")} onChange={change("color", "fontColor")} />
    </>;
}

function MarkProperties({ object, settings, value, change }) {
    return <>
        <ColorField label="Mark colour" value={value("color", "markColor")} onChange={change("color", "markColor")} />
        {!object && <RangeField label="Default size" min={8} max={48} value={settings.markSize}
            onChange={change("markSize")} display={`${settings.markSize} pt`} />}
        <RangeField label="Stroke thickness" min={0.5} max={8} step={0.5}
            value={value("thickness", "markThickness")} onChange={change("thickness", "markThickness")} />
    </>;
}

function OpacityField({ value, onChange, max = 1 }) {
    return <RangeField label="Opacity" min={0.1} max={max} step={0.05} value={value}
        onChange={onChange} display={`${Math.round(value * 100)}%`} />;
}

function HighlightProperties({ value, change }) {
    const color = value("color", "highlightColor");
    const setColor = change("color", "highlightColor");
    return <>
        <Field label="Fluorescent colours">
            <div className="grid grid-cols-5 gap-2">
                {HIGHLIGHT_COLORS.map((item) => <button key={item.color} type="button" title={item.name}
                    aria-label={item.name} aria-pressed={color === item.color} onClick={() => setColor(item.color)}
                    className={`aspect-square rounded-md ${color === item.color
                        ? "ring-2 ring-indigo-400 ring-offset-2 ring-offset-zinc-900" : ""}`}
                    style={{ backgroundColor: item.color }} />)}
            </div>
        </Field>
        <ColorField label="Custom colour" value={color} onChange={setColor} />
        <OpacityField max={0.8} value={value("opacity", "highlightOpacity")} onChange={change("opacity", "highlightOpacity")} />
    </>;
}

function ImageProperties({ value, change }) {
    return <>
        <OpacityField value={value("opacity", "imageOpacity")} onChange={change("opacity", "imageOpacity")} />
        <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={value("lockAspectRatio")}
                onChange={(event) => change("lockAspectRatio")(event.target.checked)} className="size-4 accent-indigo-500" />
            Lock aspect ratio
        </label>
    </>;
}

const FORM_KINDS = [["text", "Text"], ["multiline", "Multiline text"], ["checkbox", "Checkbox"], ["radio", "Radio group"], ["dropdown", "Dropdown"], ["list", "List box"]];
function FormProperties({ object }) {
    if (!object) return <p className="text-xs text-zinc-400">Click the page to place a form field, then configure it here.</p>;
    const update = (changes) => usePDFEditorStore.getState().updateObject(object.id, changes);
    const choice = ["radio", "dropdown", "list"].includes(object.fieldKind);
    return <>
        <Field label="Field type"><select className={INPUT_CLASS} value={object.fieldKind} onChange={e => update({ fieldKind: e.target.value, fieldValue: e.target.value === "checkbox" ? false : "" })}>
            {FORM_KINDS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></Field>
        <Field label="Field name"><input className={INPUT_CLASS} maxLength={64} value={object.fieldName} onChange={e => update({ fieldName: e.target.value })} /></Field>
        {choice && <Field label="Options (one per line)"><textarea key={`${object.id}:${object.fieldOptions.join("\n")}`} className={INPUT_CLASS} rows={4} maxLength={1200} defaultValue={object.fieldOptions.join("\n")} onBlur={e => {
            const options = [...new Set(e.target.value.split(/\r?\n/).map(v => v.trim()).filter(Boolean))].slice(0, 12).map(v => v.slice(0, 100));
            if (options.length && new Set(options).size === options.length) update({ fieldOptions: options, fieldValue: options.includes(object.fieldValue) ? object.fieldValue : "" });
            else e.target.value = object.fieldOptions.join("\n");
        }} /></Field>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={object.required} onChange={e => update({ required: e.target.checked })} /> Required</label>
        <p className="text-xs text-zinc-400">Fill the field on the page. Form fields export as interactive widgets, not flattened text.</p>
    </>;
}

function InkProperties({ value, change }) {
    return <>
        <ColorField label="Pen colour" value={value("color", "inkColor")} onChange={change("color", "inkColor")} />
        <RangeField label="Pen thickness" min={0.5} max={12} step={0.5} value={value("thickness", "inkThickness")}
            onChange={change("thickness", "inkThickness")} display={`${value("thickness", "inkThickness")} pt`} />
        <OpacityField value={value("opacity", "inkOpacity")} onChange={change("opacity", "inkOpacity")} />
    </>;
}

function ShapeProperties({ object, value, change }) {
    const kind = value("shapeKind");
    return <>
        {!object && <Field label="Shape"><select className={INPUT_CLASS} value={kind} onChange={e => change("shapeKind")(e.target.value)}>
            {[["rectangle","Rectangle"],["ellipse","Ellipse / circle"],["line","Line"],["arrow","Arrow"]].map(([key,label]) => <option key={key} value={key}>{label}</option>)}
        </select></Field>}
        <ColorField label="Border colour" value={value("color","shapeColor")} onChange={change("color","shapeColor")} />
        <RangeField label="Border thickness" min={0.5} max={12} step={0.5} value={value("thickness","shapeThickness")} onChange={change("thickness","shapeThickness")} />
        <OpacityField value={value("opacity","shapeOpacity")} onChange={change("opacity","shapeOpacity")} />
        {["rectangle","ellipse"].includes(kind) && <>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={value("filled","shapeFilled")} onChange={e => change("filled","shapeFilled")(e.target.checked)} /> Fill shape</label>
            {value("filled","shapeFilled") && <ColorField label="Fill colour" value={value("fillColor","shapeFillColor")} onChange={change("fillColor","shapeFillColor")} />}
        </>}
    </>;
}

const PANELS = {
    shape: ShapeProperties,
    ink: InkProperties,
    form: FormProperties,
    text: TextProperties,
    check: MarkProperties,
    cross: MarkProperties,
    highlight: HighlightProperties,
    image: ImageProperties,
    signature: ImageProperties,
};

function ObjectActions({ object }) {
    function act(action, argument) {
        usePDFEditorStore.getState()[action](object.id, argument);
    }
    return <div className="space-y-3 border-t border-border pt-4">
        <p className="text-xs font-medium text-zinc-400">Dimensions</p>
        <div className="grid grid-cols-2 gap-2">
            {[["Width", object.width], ["Height", object.height]].map(([label, size]) =>
                <div key={label} className="rounded-md bg-surface p-2">
                    <p className="text-xs text-zinc-500">{label}</p>
                    <p className="text-sm">{size.toFixed(1)}</p>
                </div>)}
        </div>
        {object.type !== "form" && <>
        <Field label="Rotation (degrees)">
            <input type="number" min={0} max={359} step={1} className={INPUT_CLASS}
                value={object.rotation || 0} onChange={(event) => {
                    if (event.target.value !== "" && Number.isFinite(event.target.valueAsNumber)) {
                        act("updateObject", { rotation: normalizeRotation(event.target.valueAsNumber) });
                    }
                }} />
        </Field>
        <div className="grid grid-cols-3 gap-2">
            {[["−90°", -90], ["Reset", null], ["+90°", 90]].map(([label, delta]) =>
                <button key={label} type="button" className="rounded-md border border-border bg-surface p-2 text-xs"
                    onClick={() => act("updateObject", { rotation: delta === null ? 0 : normalizeRotation((object.rotation || 0) + delta) })}>
                    {label}
                </button>)}
        </div>
        </>}
        <p className="text-xs font-medium text-zinc-400">Layer order</p>
        <div className="grid grid-cols-2 gap-2">
            {LAYERS.map(([label, title, Icon, action, argument]) =>
                <button key={label} type="button" title={title} onClick={() => act(action, argument)}
                    className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface p-2 text-xs hover:text-white">
                    <Icon size={15} />{label}
                </button>)}
        </div>
        <button type="button" onClick={() => act("deleteObject")}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-sm text-red-400 hover:bg-red-500/20">
            <Trash2 size={16} />Delete object
        </button>
    </div>;
}

export default function EditorProperties() {
    const settings = usePDFEditorStore((state) => state.settings);
    const activeTool = usePDFEditorStore((state) => state.activeTool);
    const object = usePDFEditorStore((state) => state.objects.find((item) => item.id === state.selectedObjectId));
    const busy = usePDFEditorStore((state) => state.isSaving || state.isLoading);
    const type = object?.type || (activeTool === "text-highlight" ? "highlight" : activeTool);
    const Panel = Object.hasOwn(PANELS, type) ? PANELS[type] : null;

    const value = (key, settingsKey = key) => object?.[key] ?? settings[settingsKey];
    const change = (key, settingsKey = key) => (next) => {
        const state = usePDFEditorStore.getState();
        if (state.isLoading || state.isSaving) return;
        if (object) state.updateObject(object.id, { [key]: next });
        else state.updateSettings({ [settingsKey]: next });
    };

    return <aside className="flex w-60 shrink-0 flex-col border-l border-border bg-panel">
        <header className="flex items-center gap-2 border-b border-border p-3">
            <SlidersHorizontal size={17} className="text-indigo-400" />
            <h3 className="text-sm font-semibold">Properties</h3>
        </header>
        <fieldset disabled={busy} className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 disabled:opacity-50">
            <p className="text-xs text-zinc-500">
                {object ? `Selected: ${type}` : type === "select" ? "Select an object or editing tool." : `Default ${type} settings`}
            </p>
            {Panel && <Panel object={object} settings={settings} value={value} change={change} />}
            {object && <ObjectActions object={object} />}
        </fieldset>
    </aside>;
}
