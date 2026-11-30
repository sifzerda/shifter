import { FileText } from "lucide-react";
import useConverterStore from "../store/useConverterStore";
import { SelectField, NumberField, Checkbox } from "./SettingsControls";

const PAGE_SIZES = [["image", "Fit to image"], "A3", "A4", "A5", "Letter", "Legal"];
const DPI_OPTIONS = [72, 96, 150, 300, 600].map((dpi) => [dpi, `${dpi} DPI`]);

export default function ImagePDFSettings() {
  const hasPDFOutput = useConverterStore((s) => s.files.some((file) => file.category === "image" && file.outputFormat === "pdf"));
  const settings = useConverterStore((s) => s.imageSettings);
  const update = useConverterStore((s) => s.setImageSettings);
  if (!hasPDFOutput) return null;

  return <div className="space-y-4 border-t border-border pt-5">
    <h3 className="flex items-center gap-2 text-sm font-semibold">
      <FileText size={18} className="text-indigo-400" /> PDF output settings
    </h3>
    <div className="grid grid-cols-2 gap-4">
      <SelectField label="Page size" value={settings.pdfPageSize} options={PAGE_SIZES}
        onChange={(pdfPageSize) => update({ pdfPageSize })} />
      <SelectField label="Orientation" value={settings.pdfOrientation} disabled={settings.pdfPageSize === "image"}
        options={[["auto", "Automatic"], ["portrait", "Portrait"], ["landscape", "Landscape"]]}
        onChange={(pdfOrientation) => update({ pdfOrientation })} />
      <NumberField label="Page margin (mm)" min={0} max={40} value={settings.pdfMargin}
        onChange={(pdfMargin) => update({ pdfMargin })} />
      {settings.pdfPageSize === "image" && <SelectField label="Image DPI" value={settings.pdfImageDpi} options={DPI_OPTIONS}
        onChange={(value) => update({ pdfImageDpi: Number(value) })} />}
    </div>
    <Checkbox label="Lossless image embedding" checked={settings.pdfLossless}
      onChange={(pdfLossless) => update({ pdfLossless })} />
    <p className="text-xs text-zinc-500">
      Lossless embedding retains image quality. Disabling it uses JPEG compression and the image quality setting.
      Image resizing controls do not apply to PDF output.
    </p>
  </div>;
}
