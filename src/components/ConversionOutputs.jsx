// src/components/ConversionOutputs.jsx

import { useState } from "react";
import { ChevronDown, Files, ExternalLink, FolderOpen, FileImage } from "lucide-react";
import formatFileSize from "../utils/formatFileSize";

export default function ConversionOutputs({
  files = [],
  onError,
}) {
  const [expanded, setExpanded] = useState(false);

  if (!files.length) return null;

  async function runAction(action, filePath) {
    try {
      await action(filePath);
    } catch (error) {
      onError?.(error.message);
    }
  }

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-border">

      <button
        type="button"
        onClick={() =>
          setExpanded(!expanded)
        }
        className="flex w-full items-center gap-3 bg-surface px-4 py-3 text-sm"
      >

        <Files
          size={17}
          className="text-indigo-400"
        />

        <span className="flex-1 text-left">
          {files.length} generated
          {" "}
          {files.length === 1
            ? "file"
            : "files"}
        </span>

        <ChevronDown
          size={16}
          className={`transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
        />

      </button>

      {expanded && (
        <div className="max-h-72 overflow-y-auto">

          {files.map((file) => (
            <div
              key={file.path}
              className="flex items-center gap-3 border-t border-border px-4 py-3"
            >

              <FileImage
                size={18}
                className="shrink-0 text-indigo-400"
              />

              <div className="min-w-0 flex-1">

                <p className="truncate text-xs">
                  {file.name}
                </p>

                <p className="mt-1 text-xs text-zinc-500">

                  {formatFileSize(file.size)}

                  {file.width && (
                    <>
                      {" · "}
                      {file.width} × {file.height}
                    </>
                  )}

                </p>

              </div>

              <button
                type="button"
                title="Open file"
                aria-label={`Open ${file.name}`}
                onClick={() =>
                  runAction(
                    window.electronAPI.openFile,
                    file.path
                  )
                }
                className="p-2 text-zinc-400 hover:text-white"
              >

                <ExternalLink size={15} />

              </button>

              <button
                type="button"
                title="Show in folder"
                aria-label={`Locate ${file.name}`}
                onClick={() =>
                  runAction(
                    window.electronAPI.showInFolder,
                    file.path
                  )
                }
                className="p-2 text-zinc-400 hover:text-white"
              >

                <FolderOpen size={15} />

              </button>

            </div>
          ))}

        </div>
      )}

    </div>
  );
}