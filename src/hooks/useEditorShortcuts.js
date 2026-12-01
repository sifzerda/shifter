// src/hooks/useEditorShortcuts.js

import { useEffect } from "react";

import usePDFEditorStore
    from "../store/usePDFEditorStore";

import {
    savePDFDocument,
    savePDFProject,
} from "../services/pdfEditorService";

const OBJECT_SHORTCUTS = {
    c: (state) =>
        state.copyObject(
            state.selectedObjectId
        ),

    x: (state) =>
        state.cutObject(
            state.selectedObjectId
        ),

    d: (state, geometry) =>
        state.duplicateObject(
            state.selectedObjectId,
            geometry
        ),
};

const HISTORY_SHORTCUTS = {
    z: (state, event) =>
        event.shiftKey
            ? state.redo()
            : state.undo(),

    y: (state) =>
        state.redo(),
};

export default function useEditorShortcuts(
    geometry
) {
    useEffect(() => {
        function handleKeyDown(event) {
            const state =
                usePDFEditorStore.getState();

            if (
                !state.document ||
                state.isLoading ||
                state.isSaving ||
                event.defaultPrevented ||
                event.isComposing
            ) {
                return;
            }

            // Ignore shortcuts while dialogs are open.
            if (
                document.querySelector(
                    '[role="dialog"][aria-modal="true"]'
                )
            ) {
                return;
            }

            const target = event.target;

            const isTyping =
                target instanceof HTMLElement &&
                (
                    target.matches(
                        "input, textarea, select"
                    ) ||
                    target.isContentEditable
                );

            const key =
                event.key.toLowerCase();

            const modifier =
                event.ctrlKey ||
                event.metaKey;

            // Save even while typing.
            if (modifier && key === "s") {
                event.preventDefault();

                if (event.shiftKey) savePDFProject();
                else savePDFDocument();

                return;
            }

            if (event.key === "Escape") {
                state.setActiveTool("select");

                state.setSelectedObject(null);

                if (isTyping) {
                    target.blur();
                }

                return;
            }

            if (isTyping) return;

            if (
                event.key === "Delete" ||
                event.key === "Backspace"
            ) {
                if (state.selectedObjectId) {
                    event.preventDefault();

                    state.deleteObject(
                        state.selectedObjectId
                    );
                }

                return;
            }

            if (!modifier) return;

            if (
                key === "v" &&
                state.clipboard &&
                geometry
            ) {
                event.preventDefault();

                state.pasteObject(geometry);

                return;
            }

            if (
                Object.hasOwn(
                    OBJECT_SHORTCUTS,
                    key
                ) &&
                state.selectedObjectId
            ) {
                event.preventDefault();

                OBJECT_SHORTCUTS[key](
                    state,
                    geometry
                );

                return;
            }

            if (
                Object.hasOwn(
                    HISTORY_SHORTCUTS,
                    key
                )
            ) {
                event.preventDefault();

                HISTORY_SHORTCUTS[key](
                    state,
                    event
                );
            }
        }

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [geometry]);
}