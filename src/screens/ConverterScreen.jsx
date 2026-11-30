
// src/screens/ConverterScreen.jsx

import { useState } from "react";

import {
  Image,
  Music,
  Video,
  FileText,
  FolderOpen,
  RefreshCw,
} from "lucide-react";

import FileDropzone from "../components/FileDropzone";
import FileQueue from "../components/FileQueue";
import useConverterStore from "../store/useConverterStore";

const categories = {
  image: {
    title: "Image Converter",
    description: "Convert images between different file formats.",
    Icon: Image,
  },

  audio: {
    title: "Audio Converter",
    description: "Convert audio files between different formats.",
    Icon: Music,
  },

  video: {
    title: "Video Converter",
    description: "Convert and compress video files.",
    Icon: Video,
  },

  document: {
    title: "Document Converter",
    description: "Convert documents between supported formats.",
    Icon: FileText,
  },
};

export default function ConverterScreen() {
  const category = useConverterStore((s) => s.category);
  const outputFolder = useConverterStore((s) => s.outputFolder);
  const setOutputFolder = useConverterStore((s) => s.setOutputFolder);

  const [error, setError] = useState("");

  const { title, description, Icon } = categories[category];

  async function handleOutputFolder() {
    setError("");

    try {
      const folder =
        await window.electronAPI.selectOutputFolder();

      if (folder) setOutputFolder(folder);
    } catch (err) {
      setError(err.message || "Unable to select folder.");
    }
  }

  return (
    <div className="flex min-h-full flex-col gap-6 p-8">

      <header className="flex items-center gap-4">

        <div className="rounded-xl bg-accent/15 p-3 text-indigo-400">
          <Icon size={30} />
        </div>

        <div>
          <h1 className="text-2xl font-bold">
            {title}
          </h1>

          <p className="mt-1 text-sm text-zinc-400">
            {description}
          </p>
        </div>

      </header>

      <FileDropzone />

      <FileQueue />

      <div className="mt-auto space-y-4">

        <div className="flex items-center gap-4 rounded-xl border border-border bg-panel p-4">

          <FolderOpen size={24} className="text-zinc-400" />

          <div className="min-w-0 flex-1">

            <p className="text-sm font-medium">
              Output folder
            </p>

            <p className="mt-1 truncate text-xs text-zinc-500">
              {outputFolder || "Select a destination folder"}
            </p>

          </div>

          <button
            onClick={handleOutputFolder}
            className="rounded-lg bg-surface px-4 py-2 text-sm hover:bg-zinc-700"
          >
            Browse
          </button>

        </div>

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <button
          disabled
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-4 font-semibold disabled:opacity-40"
        >
          <RefreshCw size={20} />
          Convert all files
        </button>

        <p className="text-center text-xs text-zinc-500">
          Conversion engines will be enabled in the next phase.
        </p>

      </div>

    </div>
  );
}
