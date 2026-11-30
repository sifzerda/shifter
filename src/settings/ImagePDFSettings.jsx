// src/settings/ImagePDFSettings.jsx

import { FileText } from "lucide-react";
import useConverterStore from "../store/useConverterStore";

const PAGE_SIZES = [
  ["image", "Fit to image"],
  ["A3", "A3"],
  ["A4", "A4"],
  ["A5", "A5"],
  ["Letter", "Letter"],
  ["Legal", "Legal"],
];

const inputClass = "w-full rounded-lg border border-border " + "bg-surface px-3 py-2 text-sm";

export default function ImagePDFSettings() {
  const files = useConverterStore((s) => s.files);
  const settings = useConverterStore((s) => s.imageSettings);
  const update = useConverterStore((s) => s.setImageSettings);
  const hasPDFOutput = files.some((file) => file.category === "image" && file.outputFormat === "pdf");

  if (!hasPDFOutput) return null;

  return (
    <div className="space-y-4 border-t border-border pt-5">

      <h3 className="flex items-center gap-2 text-sm font-semibold">

        <FileText
          size={18}
          className="text-indigo-400"
        />

        PDF output settings

      </h3>

      <div className="grid grid-cols-2 gap-4">

        <label className="space-y-2 text-sm">

          <span>Page size</span>

          <select
            value={settings.pdfPageSize}
            onChange={(event) =>
              update({
                pdfPageSize:
                  event.target.value,
              })
            }
            className={inputClass}
          >

            {PAGE_SIZES.map(([value, label]) => (
              <option
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}

          </select>

        </label>

        <label className="space-y-2 text-sm">

          <span>Orientation</span>

          <select
            disabled={
              settings.pdfPageSize === "image"
            }
            value={settings.pdfOrientation}
            onChange={(event) =>
              update({
                pdfOrientation:
                  event.target.value,
              })
            }
            className={inputClass}
          >

            <option value="auto">
              Automatic
            </option>

            <option value="portrait">
              Portrait
            </option>

            <option value="landscape">
              Landscape
            </option>

          </select>

        </label>

        <label className="space-y-2 text-sm">

          <span>Page margin (mm)</span>

          <input
            type="number"
            min="0"
            max="40"
            value={settings.pdfMargin}
            onChange={(event) =>
              update({
                pdfMargin:
                  event.target.value,
              })
            }
            className={inputClass}
          />

        </label>

        {settings.pdfPageSize === "image" && (
          <label className="space-y-2 text-sm">

            <span>Image DPI</span>

            <select
              value={settings.pdfImageDpi}
              onChange={(event) =>
                update({
                  pdfImageDpi: Number(
                    event.target.value
                  ),
                })
              }
              className={inputClass}
            >

              {[72, 96, 150, 300, 600].map(
                (dpi) => (
                  <option
                    key={dpi}
                    value={dpi}
                  >
                    {dpi} DPI
                  </option>
                )
              )}

            </select>

          </label>
        )}

      </div>

      <label className="flex items-center gap-3 text-sm">

        <input
          type="checkbox"
          checked={settings.pdfLossless}
          onChange={(event) =>
            update({
              pdfLossless:
                event.target.checked,
            })
          }
          className="size-4 accent-indigo-500"
        />

        Lossless image embedding

      </label>

      <p className="text-xs text-zinc-500">

        Lossless embedding retains image
        quality. Disabling it uses JPEG
        compression and the image quality setting.

        Image resizing controls do not apply
        to PDF output.

      </p>

    </div>
  );
}