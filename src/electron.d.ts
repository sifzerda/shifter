// src/electron.d.ts

export { };

declare global {
    interface Window {
        electronAPI: {
            openFile: (filePath: string) => Promise<any>;
            showInFolder: (filePath: string) => Promise<any>;
            convertFile: (options: Record<string, any>) => Promise<any>;
            onConversionProgress: (callback: (data: { jobId: any; progress: number }) => void) => () => void;
            getDocumentEngines: () => Promise<any>;

            signPDFWithCertificate(request: { password: string; reason: string; certification?: 0 | 1 | 2 | 3 }): Promise<{ path: string; name: string; size: number } | null>;
            openPDFEditorDocument(): Promise<{
                id: string;
                name: string;
                size: number;
                data: Uint8Array;
            } | null>;

            openPDFEditorProject(): Promise<{
                id: string; name: string; size: number; data: Uint8Array;
                projectPath: string; project: PDFEditorProjectState;
            } | null>;
            savePDFEditorProject(request: PDFEditorProjectState & { documentId: string }): Promise<{ path: string } | null>;
            closePDFEditorDocument(documentId: string): Promise<void>;
            listSavedSignatures(): Promise<SavedSignature[]>;
            saveLibrarySignature(request: { name: string; kind: "signature" | "initials"; asset: PDFEditorAsset }): Promise<SavedSignature[]>;
            updateLibrarySignature(request: { id: string; action: "rename" | "delete" | "use"; name?: string }): Promise<SavedSignature[]>;
            selectPDFEditorImage(): Promise<PDFEditorAsset | null>;

            savePDFEditorDocument(request: {
                documentId: string;

                pages: Array<{
                    id: string;
                    sourceIndex: number;
                    rotation: number;
                }>;

                objects: PDFEditorObject[];

                assets: PDFEditorAsset[];

            }): Promise<{
                path: string;
                name: string;
                size: number;
                pageCount: number;
            } | null>;

            openPDFEditorOutput(filePath: string): Promise<void>;
            showPDFEditorOutput(filePath: string): Promise<void>;


            // covers other methods in your preload script
            [key: string]: any;

        };
    }

    interface PDFEditorProjectState {
        pages: Array<{ id: string; sourceIndex: number; rotation: number }>;
        objects: PDFEditorObject[];
        assets: PDFEditorAsset[];
        activePageId: string | null;
    }

    interface PDFEditorObject {
        id: string;
        pageId: string;

        type:
        | "text"
        | "check"
        | "cross"
        | "highlight"
        | "image"
        | "signature";

        x: number;
        y: number;

        pdfLeft: number;
        pdfTop: number;
        width: number;
        height: number;
        color?: string;
        opacity?: number;
        text?: string;
        fontFamily?: string;
        fontSize?: number;
        bold?: boolean;
        italic?: boolean;
        underline?: boolean;
        alignment?: string;
        thickness?: number;
        assetId?: string;

        aspectRatio?: number;

        lockAspectRatio?: boolean;
    }

    interface PDFEditorAsset {

        id?: string;
        name: string;
        width: number;
        height: number;
        size?: number;
        mimeType: string;
        dataUrl: string;
    }
    interface SavedSignature { id: string; name: string; kind: "signature" | "initials"; asset: PDFEditorAsset; lastUsed: number; }
}
