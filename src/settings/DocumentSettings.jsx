// src/settings/DocumentSettings.jsx

import {
  useEffect,
  useState,
} from "react";

import {
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Printer,
  FileText,
} from "lucide-react";
import PDFImageSettings from "./PDFImageSettings";
import useConverterStore from "../store/useConverterStore";

const inputClass =
  "w-full rounded-lg border border-border " +
  "bg-surface px-3 py-2 text-sm";

const PAGE_SIZES = [
  "A3",
  "A4",
  "A5",
  "Letter",
  "Legal",
];

function SelectField({
  label,
  value,
  options,
  onChange,
}) {
  return (
    <label className="block space-y-2 text-sm">

      <span>{label}</span>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={inputClass}
      >
        {options.map((option) => (
          <option
            key={option}
            value={option}
          >
            {option}
          </option>
        ))}
      </select>

    </label>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  placeholder,
  onChange,
}) {
  return (
    <label className="block space-y-2 text-sm">

      <span>{label}</span>

      <input
        type="number"
        min={min}
        max={max}
        value={value}
        placeholder={placeholder}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={inputClass}
      />

    </label>
  );
}

export default function DocumentSettings() {
  const [expanded, setExpanded] =
    useState(true);

  const [pandocAvailable, setPandocAvailable] =
    useState(null);

  const settings = useConverterStore(
    (s) => s.documentSettings
  );

  const update = useConverterStore(
    (s) => s.setDocumentSettings
  );

  const reset = useConverterStore(
    (s) => s.resetDocumentSettings
  );

  const files = useConverterStore(
    (s) => s.files
  );

  const isConverting = useConverterStore(
    (s) => s.isConverting
  );

  const documentFiles = files.filter(
    (file) => file.category === "document"
  );

  const hasPDFInput = documentFiles.some(
    (file) => file.extension === "pdf"
  );

  const hasPDFOutput = documentFiles.some(
    (file) => file.outputFormat === "pdf"
  );

  useEffect(() => {
    let active = true;

    window.electronAPI
      .getDocumentEngines()
      .then((result) => {
        if (active) {
          setPandocAvailable(
            result.pandoc.available
          );
        }
      })
      .catch(() => {
        if (active) {
          setPandocAvailable(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-panel">

      <button
        type="button"
        onClick={() =>
          setExpanded(!expanded)
        }
        className="flex w-full items-center gap-3 p-4"
      >

        <SlidersHorizontal
          size={20}
          className="text-indigo-400"
        />

        <span className="flex-1 text-left font-semibold">
          Document settings
        </span>

        <ChevronDown
          size={18}
          className={`transition-transform ${expanded ? "rotate-180" : ""
            }`}
        />

      </button>

      {expanded && (
        <fieldset
          disabled={isConverting}
          className="space-y-6 border-t border-border p-5 disabled:opacity-60">

          {/* Engine status */}

          <div className="flex items-center gap-3 rounded-lg bg-surface p-3">

            {pandocAvailable === true ? (
              <CheckCircle2 size={20} className="text-emerald-400" />
            ) : (
              <AlertCircle size={20} className="text-amber-400" />
            )}

            <div>

              <p className="text-sm font-medium">Bundled document engine</p>

              <p className="mt-1 text-xs text-zinc-400">
                {pandocAvailable === null
                  ? "Checking Pandoc..."
                  : pandocAvailable
                    ? "Pandoc is available"
                    : "Pandoc executable not found"}
              </p>

            </div>

          </div>

          {/* PDF generation settings */}

          {hasPDFOutput && (
            <div className="space-y-4">

              <h3 className="flex items-center gap-2 text-sm font-semibold">

                <Printer size={18} className="text-indigo-400" />PDF generation</h3>

              <div className="grid grid-cols-2 gap-4">

                <SelectField
                  label="Page size"
                  value={settings.pageSize}
                  options={PAGE_SIZES}
                  onChange={(pageSize) =>
                    update({ pageSize })
                  }
                />

                <SelectField
                  label="Orientation"
                  value={settings.orientation}
                  options={[
                    "portrait",
                    "landscape",
                  ]}
                  onChange={(orientation) =>
                    update({ orientation })
                  }
                />

                <NumberField
                  label="Margin (mm)"
                  min={0}
                  max={40}
                  value={settings.margin}
                  onChange={(margin) =>
                    update({ margin })
                  }
                />

                <NumberField
                  label="Font size (pt)"
                  min={8}
                  max={36}
                  value={settings.fontSize}
                  onChange={(fontSize) =>
                    update({ fontSize })
                  }
                />

              </div>

            </div>
          )}

          {/* PDF extraction settings */}

          {hasPDFInput && (
            <div className="space-y-4">

              <h3 className="flex items-center gap-2 text-sm font-semibold">

                <FileText
                  size={18}
                  className="text-indigo-400"
                />

                PDF extraction

              </h3>

              <label className="flex items-center gap-3 text-sm">

                <input
                  type="checkbox"
                  checked={
                    settings.preserveLayout
                  }
                  onChange={(event) =>
                    update({
                      preserveLayout:
                        event.target.checked,
                    })
                  }
                  className="size-4 accent-indigo-500"
                />

                Preserve detected line breaks

              </label>

              <div className="grid grid-cols-2 gap-4">

                <NumberField
                  label="First page"
                  min={1}
                  placeholder="Beginning"
                  value={settings.firstPage}
                  onChange={(firstPage) =>
                    update({ firstPage })
                  }
                />

                <NumberField
                  label="Last page"
                  min={1}
                  placeholder="End"
                  value={settings.lastPage}
                  onChange={(lastPage) =>
                    update({ lastPage })
                  }
                />

              </div>

              <p className="text-xs text-zinc-500">
                Leave page fields empty to
                extract the entire document.
              </p>

            </div>
          )}

          <PDFImageSettings />

          <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">

            <AlertCircle
              size={18}
              className="shrink-0 text-amber-400"
            />

            <p className="text-xs leading-relaxed text-zinc-400">

              Complex document formatting may
              change during conversion.
              Scanned PDFs require OCR, which
              is not currently supported.

            </p>

          </div>

          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
          >

            <RotateCcw size={15} />

            Reset defaults

          </button>

        </fieldset>
      )}

    </section>
  );
}