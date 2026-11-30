// src/settings/PDFImageSettings.jsx

import { Image } from "lucide-react";
import useConverterStore from "../store/useConverterStore";

const DPI_OPTIONS = [
  72,
  96,
  150,
  200,
  300,
  400,
  600,
];

const IMAGE_FORMATS = [
  "png",
  "jpg",
  "webp",
  "tiff",
];

export default function PDFImageSettings() {
  const files = useConverterStore((s) => s.files);
  const settings = useConverterStore((s) => s.documentSettings);
  const update = useConverterStore((s) => s.setDocumentSettings);
  const hasImageOutput = files.some((file) => file.category === "document" && file.extension === "pdf" && IMAGE_FORMATS.includes(file.outputFormat));

  if (!hasImageOutput) return null;

  return (
    <div className="space-y-4 border-t border-border pt-5">

      <h3 className="flex items-center gap-2 text-sm font-semibold">

        <Image
          size={18}
          className="text-indigo-400"
        />

        PDF image rendering

      </h3>

      <label className="block space-y-2 text-sm">

        <span>Rendering resolution</span>

        <select
          value={settings.renderDpi}
          onChange={(event) =>
            update({
              renderDpi: Number(
                event.target.value
              ),
            })
          }
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >

          {DPI_OPTIONS.map((dpi) => (
            <option
              key={dpi}
              value={dpi}
            >
              {dpi} DPI
            </option>
          ))}

        </select>

      </label>

      <div className="space-y-2">

        <div className="flex justify-between text-sm">

          <label htmlFor="pdf-image-quality">
            Image quality
          </label>

          <span className="text-indigo-400">
            {settings.imageQuality}%
          </span>

        </div>

        <input
          id="pdf-image-quality"
          type="range"
          min="1"
          max="100"
          value={settings.imageQuality}
          onChange={(event) =>
            update({
              imageQuality: Number(
                event.target.value
              ),
            })
          }
          className="w-full accent-indigo-500"
        />

        <p className="text-xs text-zinc-500">
          Applies to JPEG and WebP output.
        </p>

      </div>

      <div className="rounded-lg bg-surface p-3 text-xs leading-relaxed text-zinc-400">

        Each selected PDF page will be saved
        as a separate image.

        <br />

        Higher DPI produces larger and more
        detailed images.

      </div>

    </div>
  );
}