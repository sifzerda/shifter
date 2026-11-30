import { Image } from "lucide-react";
import useConverterStore from "../store/useConverterStore";
import { SelectField, RangeField } from "./SettingsControls";

const DPI_OPTIONS = [72, 96, 150, 200, 300, 400, 600].map((dpi) => [dpi, `${dpi} DPI`]);
const IMAGE_FORMATS = ["png", "jpg", "webp", "tiff"];

export default function PDFImageSettings() {
  const hasImageOutput = useConverterStore((s) => s.files.some((file) => file.category === "document" && file.extension === "pdf" && IMAGE_FORMATS.includes(file.outputFormat)));
  const settings = useConverterStore((s) => s.documentSettings);
  const update = useConverterStore((s) => s.setDocumentSettings);
  if (!hasImageOutput) return null;

  return <div className="space-y-4 border-t border-border pt-5">
    <h3 className="flex items-center gap-2 text-sm font-semibold">
      <Image size={18} className="text-indigo-400" /> PDF image rendering
    </h3>
    <SelectField label="Rendering resolution" value={settings.renderDpi} options={DPI_OPTIONS}
      onChange={(value) => update({ renderDpi: Number(value) })} />
    <RangeField label="Image quality" min={1} max={100} suffix="%" value={settings.imageQuality}
      onChange={(imageQuality) => update({ imageQuality })} description="Applies to JPEG and WebP output." />
    <div className="rounded-lg bg-surface p-3 text-xs leading-relaxed text-zinc-400">
      Each selected PDF page will be saved as a separate image.<br />
      Higher DPI produces larger and more detailed images.
    </div>
  </div>;
}
