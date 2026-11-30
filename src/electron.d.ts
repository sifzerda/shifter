// src/electron.d.ts

export {};

declare global {
    interface Window {
        electronAPI: {
            openFile: (filePath: string) => Promise<any>;
            showInFolder: (filePath: string) => Promise<any>;
            convertFile: (options: Record<string, any>) => Promise<any>;
            onConversionProgress: (
                callback: (data: { jobId: any; progress: number }) => void
            ) => () => void;
            getDocumentEngines: () => Promise<any>;

            // covers other methods in your preload script
            [key: string]: any;
        };
    }
}