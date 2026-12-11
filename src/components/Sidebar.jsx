// src/components/Sidebar.jsx

import { Image, Music, Video, FileText, Settings, ShieldCheck, FilePenLine, Info } from "lucide-react";
import useConverterStore from "../store/useConverterStore";

const navigation = [
    { id: "image", label: "Images", Icon: Image },
    { id: "audio", label: "Audio", Icon: Music },
    { id: "video", label: "Video", Icon: Video },
    { id: "document", label: "Documents", Icon: FileText },
];

/* -------------------- NAVIGATION BUTTON -------------------- */

function NavButton({ Icon, label, active, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-current={active ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${active ? "bg-accent/15 text-blue-500" : "text-zinc-400 hover:bg-surface hover:text-white"}`}
        >
            <Icon size={19} />
            {label}
        </button>
    );
}

/* -------------------- NAVIGATION HEADING -------------------- */

function NavHeading({ children }) {
    return (
        <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {children}
        </p>
    );
}

/* -------------------- SIDEBAR -------------------- */

export default function Sidebar({ screen, setScreen, version }) {
    const category = useConverterStore((s) => s.category);
    const setCategory = useConverterStore((s) => s.setCategory);

    return (
        <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-panel">

            {/* Application branding */}

            <div className="flex items-center gap-3 border-b border-border p-5">
                <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="Shifter" className="h-11 w-11 shrink-0 rounded-lg object-contain" draggable={false} />

                <div>
                    <h1 className="font-semibold">Shifter</h1>
                    <p className="text-xs text-zinc-400">Desktop File Converter</p>
                </div>
            </div>

            {/* Navigation */}

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">

                {/* Converters */}

                <NavHeading>Converters</NavHeading>

                {navigation.map(({ id, label, Icon }) => (
                    <NavButton
                        key={id}
                        Icon={Icon}
                        label={label}
                        active={screen === "converter" && category === id}
                        onClick={() => {
                            setCategory(id);
                            setScreen("converter");
                        }}
                    />
                ))}

                <div className="my-4 border-t border-border" />

                {/* PDF Tools */}

                <NavHeading>Tools</NavHeading>

                <NavButton
                    Icon={FilePenLine}
                    label="PDF Tools"
                    active={screen === "pdf-tools"}
                    onClick={() => setScreen("pdf-tools")}
                />

                <div className="my-4 border-t border-border" />

                {/* Application */}

                <NavHeading>Application</NavHeading>

                <NavButton
                    Icon={Settings}
                    label="Settings"
                    active={screen === "settings"}
                    onClick={() => setScreen("settings")}
                />

                <NavButton
                    Icon={Info}
                    label="Info"
                    active={screen === "info"}
                    onClick={() => setScreen("info")}
                />

            </nav>

            {/* Footer */}

            <div className="mt-auto space-y-3 border-t border-border p-4">
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                    <ShieldCheck size={16} />
                    Local file processing
                </div>

                <p className="text-xs text-zinc-500">Version {version}</p>
            </div>

        </aside>
    );
}