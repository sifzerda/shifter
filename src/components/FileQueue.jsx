
// src/components/FileQueue.jsx

import { memo } from "react";

import {
  Image,
  Music,
  Video,
  FileText,
  X,
  ArrowRight,
  Files,
} from "lucide-react";

import useConverterStore from "../store/useConverterStore";
import formatFileSize from "../utils/formatFileSize";
import { getOutputFormats } from "../../shared/formats";

const icons = {
  image: Image,
  audio: Music,
  video: Video,
  document: FileText,
};

const FileRow = memo(function FileRow({ file }) {
  const removeFile = useConverterStore((s) => s.removeFile);
  const setOutputFormat = useConverterStore(
    (s) => s.setOutputFormat
  );

  const Icon = icons[file.category] || FileText;
  const formats = getOutputFormats(file.extension);

  return (
    <div className="flex items-center gap-4 border-b border-border px-4 py-4 last:border-b-0">

      <div className="rounded-lg bg-surface p-3">
        <Icon size={22} className="text-indigo-400" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {file.name}
        </p>

        <p className="mt-1 text-xs text-zinc-500">
          {formatFileSize(file.size)}
        </p>
      </div>

      <span className="rounded bg-surface px-2 py-1 text-xs uppercase text-zinc-300">
        {file.extension}
      </span>

      <ArrowRight size={16} className="text-zinc-500" />

      <select
        value={file.outputFormat}
        onChange={(event) =>
          setOutputFormat(file.id, event.target.value)
        }
        className="w-24 rounded-lg border border-border bg-surface px-3 py-2 text-sm uppercase"
      >
        {formats.map((format) => (
          <option key={format} value={format}>
            {format.toUpperCase()}
          </option>
        ))}
      </select>

      <span className="w-20 text-center text-xs capitalize text-zinc-400">
        {file.status}
      </span>

      <button
        aria-label={`Remove ${file.name}`}
        onClick={() => removeFile(file.id)}
        className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
      >
        <X size={18} />
      </button>

    </div>
  );
});

export default function FileQueue() {
  const allFiles = useConverterStore((s) => s.files);
  const category = useConverterStore((s) => s.category);
  const clearCategory = useConverterStore((s) => s.clearCategory);

  const files = allFiles.filter(
    (file) => file.category === category
  );

  return (
    <section>

      <div className="mb-3 flex items-center justify-between">

        <h2 className="font-semibold">
          Conversion queue
          <span className="ml-2 text-sm font-normal text-zinc-500">
            ({files.length})
          </span>
        </h2>

        {files.length > 0 && (
          <button
            onClick={() => clearCategory(category)}
            className="text-sm text-zinc-400 hover:text-red-400"
          >
            Clear queue
          </button>
        )}

      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-panel">

        {files.length === 0 ? (
          <div className="p-10 text-center">

            <Files
              size={32}
              className="mx-auto mb-3 text-zinc-600"
            />

            <p className="text-sm text-zinc-400">
              No files added
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              Add files to begin a conversion.
            </p>

          </div>
        ) : (
          files.map((file) => (
            <FileRow key={file.id} file={file} />
          ))
        )}

      </div>

    </section>
  );
}
