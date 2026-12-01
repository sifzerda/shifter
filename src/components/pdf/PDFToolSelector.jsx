// src/components/pdf/PDFToolSelector.jsx

import {
    Combine,
    Scissors,
    Images,
    RotateCw,
    FileArchive,
    Crop,
    FileText,
    FileSearch,
} from "lucide-react";

import usePDFStore from "../../store/usePDFStore";

import {
    PDF_TOOL_CONFIG,
} from "../../../shared/pdfTools";

const ICONS = {
    merge: Combine,
    split: Scissors,
    images: Images,
    rotate: RotateCw,
    compress: FileArchive,
    crop: Crop,
    headerFooter: FileText,
    ocr: FileSearch,
};

export default function PDFToolSelector() {
    const activeTool = usePDFStore(
        (state) => state.activeTool
    );

    const setActiveTool = usePDFStore(
        (state) => state.setActiveTool
    );

    const isProcessing = usePDFStore(
        (state) => state.isProcessing
    );

    return (
        <div className="grid grid-cols-2 gap-3">

            {Object.entries(PDF_TOOL_CONFIG).map(
                ([id, config]) => {
                    const Icon = ICONS[id];

                    const active = activeTool === id;

                    return (
                        <button
                            key={id}
                            type="button"
                            disabled={isProcessing}
                            onClick={() => setActiveTool(id)}
                            className={`rounded-xl border p-4 text-left transition-colors disabled:opacity-50 ${
                                active
                                    ? "border-indigo-500 bg-indigo-500/10"
                                    : "border-border bg-panel hover:border-zinc-500"
                            }`}
                        >
                            <Icon
                                size={24}
                                className="mb-3 text-indigo-400"
                            />

                            <h3 className="text-sm font-semibold">
                                {config.title}
                            </h3>

                            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                                {config.description}
                            </p>

                        </button>
                    );
                }
            )}

        </div>
    );
}