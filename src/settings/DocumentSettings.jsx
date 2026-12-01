// src/settings/DocumentSettings.jsx

import {
  useEffect,
  useState,
} from "react";

import {
  CheckCircle2,
  AlertCircle,
  Printer,
  FileText,
} from "lucide-react";
import PDFImageSettings from "./PDFImageSettings";
import { SettingsPanel, SelectField, NumberField, Checkbox } from "./SettingsControls";
import useConverterStore from "../store/useConverterStore";

const PAGE_SIZES = [
  "A3",
  "A4",
  "A5",
  "Letter",
  "Legal",
];

export default function DocumentSettings() {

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
          setPandocAvailable(result.pandoc.available);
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
    <SettingsPanel title="Document settings" disabled={isConverting} reset={reset}>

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

          <Checkbox label="Preserve detected line breaks" checked={settings.preserveLayout}
            onChange={(preserveLayout) => update({ preserveLayout })} />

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
            Converted files do not preserve PDF digital signatures or certification. The source PDF is not modified.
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

    </SettingsPanel>
  );
}
