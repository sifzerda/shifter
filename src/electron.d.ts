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

            openPDFEditorDocument(): Promise<{
                id: string;
                name: string;
                size: number;
                data: Uint8Array;
            } | null>;

            closePDFEditorDocument(documentId: string): Promise<void>;

            savePDFEditorDocument(request: {
                documentId: string;

                pages: Array<{
                    id: string;
                    sourceIndex: number;
                    rotation: number;
                }>;

                objects: PDFEditorObject[];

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

    interface PDFEditorObject {
        id: string;
        pageId: string;

        type:
        | "text"
        | "check"
        | "cross"
        | "highlight";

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
    }
}