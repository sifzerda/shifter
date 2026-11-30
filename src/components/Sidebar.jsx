
// src/components/Sidebar.jsx

import {
  FileCog,
  Image,
  Music,
  Video,
  FileText,
  Settings,
  ShieldCheck,
} from "lucide-react";

import useConverterStore from "../store/useConverterStore";

const navigation = [
  { id: "image", label: "Images", Icon: Image },
  { id: "audio", label: "Audio", Icon: Music },
  { id: "video", label: "Video", Icon: Video },
  { id: "document", label: "Documents", Icon: FileText },
];

export default function Sidebar({
  screen,
  setScreen,
  version,
}) {
  const category = useConverterStore((s) => s.category);
  const setCategory = useConverterStore((s) => s.setCategory);

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-panel">

      <div className="flex items-center gap-3 border-b border-border p-5">
        <div className="rounded-lg bg-accent p-2">
          <FileCog size={24} />
        </div>

        <div>
          <h1 className="font-semibold">File Converter</h1>
          <p className="text-xs text-zinc-400">
            Desktop Edition
          </p>
        </div>
      </div>

      <nav className="space-y-1 p-3">

        <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Converters
        </p>

        {navigation.map(({ id, label, Icon }) => {
          const active =
            screen === "converter" && category === id;

          return (
            <button
              key={id}
              onClick={() => {
                setCategory(id);
                setScreen("converter");
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
                active
                  ? "bg-accent/15 text-indigo-400"
                  : "text-zinc-400 hover:bg-surface hover:text-white"
              }`}
            >
              <Icon size={19} />
              {label}
            </button>
          );
        })}

        <div className="my-4 border-t border-border" />

        <button
          onClick={() => setScreen("settings")}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm ${
            screen === "settings"
              ? "bg-accent/15 text-indigo-400"
              : "text-zinc-400 hover:bg-surface"
          }`}
        >
          <Settings size={19} />
          Settings
        </button>

      </nav>

      <div className="mt-auto space-y-3 border-t border-border p-4">

        <div className="flex items-center gap-2 text-xs text-emerald-400">
          <ShieldCheck size={16} />
          Local file processing
        </div>

        <p className="text-xs text-zinc-500">
          Version {version}
        </p>

      </div>
    </aside>
  );
}
