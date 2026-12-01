// src/components/pdf-editor/EditableObject.jsx

import { shapePath, isClosedShape } from "../../../shared/shapeGeometry.js";
import { memo, useEffect, useRef, useState } from "react";
import { Move, RotateCw } from "lucide-react";
import usePDFEditorStore from "../../store/usePDFEditorStore";
import { clamp, getPointerPosition, resizeProportional, pointerRotation, resizeRotatedObject } from "../../utils/editorGeometry";

const HANDLES = [
    { id: "nw", left: "0%", top: "0%", cursor: "nwse-resize" },
    { id: "n", left: "50%", top: "0%", cursor: "ns-resize" },
    { id: "ne", left: "100%", top: "0%", cursor: "nesw-resize" },

    { id: "w", left: "0%", top: "50%", cursor: "ew-resize" },
    { id: "e", left: "100%", top: "50%", cursor: "ew-resize" },

    { id: "sw", left: "0%", top: "100%", cursor: "nesw-resize" },
    { id: "s", left: "50%", top: "100%", cursor: "ns-resize" },
    { id: "se", left: "100%", top: "100%", cursor: "nwse-resize" },
];

function resizeObject(object, dx, dy, direction, geometry) {
    let left = object.x;
    let top = object.y;
    let right = object.x + object.width;
    let bottom = object.y + object.height;

    if (
        ["image", "signature"].includes(object.type) && object.lockAspectRatio
    ) {
        return resizeProportional(object, dx, dy, direction, geometry);
    }

    if (direction.includes("w")) {
        left = clamp(left + dx, 0, right - 4);
    }

    if (direction.includes("e")) {
        right = clamp(right + dx, left + 4, geometry.width);
    }

    if (direction.includes("n")) {
        top = clamp(top + dy, 0, bottom - 4);
    }

    if (direction.includes("s")) {
        bottom = clamp(bottom + dy, top + 4, geometry.height);
    }

    return {
        x: left,
        y: top,

        width: right - left,
        height: bottom - top,
    };
}

const FONT_FAMILIES = {
    "Noto Sans": '"Shifter Noto Sans", "Noto Sans", sans-serif',
    Helvetica: "Arial, Helvetica, sans-serif",
    Times: '"Times New Roman", serif',
    Courier: '"Courier New", monospace',
};

function getFontFamily(font) {
    return Object.hasOwn(FONT_FAMILIES, font)
        ? FONT_FAMILIES[font]
        : FONT_FAMILIES.Helvetica;
}

function Mark({ object }) {
    const check = object.type === "check";

    const thickness = Math.min(object.thickness, object.width / 3, object.height / 3);

    return (
        <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${object.width} ${object.height}`}
            className="pointer-events-none block"
        >
            {check ? (
                <path
                    d={`
                        M ${object.width * 0.12} ${object.height * 0.50}
                        L ${object.width * 0.40} ${object.height * 0.80}
                        L ${object.width * 0.88} ${object.height * 0.15}
                    `}

                    fill="none"
                    stroke={object.color}
                    strokeWidth={thickness}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            ) : (
                <path
                    d={`
                        M ${object.width * 0.16} ${object.height * 0.16}
                        L ${object.width * 0.84} ${object.height * 0.84}

                        M ${object.width * 0.84} ${object.height * 0.16}
                        L ${object.width * 0.16} ${object.height * 0.84}
                    `}

                    fill="none"
                    stroke={object.color}
                    strokeWidth={thickness}
                    strokeLinecap="round"
                />
            )}
        </svg>
    );
}

function EditableObject({
    object,
    geometry,
    surfaceRef,
    selected,
    disabled,
    onSelect,
    onUpdate,
}) {
    const [draft, setDraft] = useState(null);
    const asset = usePDFEditorStore((state) => state.assets[object.assetId]);
    const interaction = useRef(null);
    const textareaRef = useRef(null);

    const current = draft || object;

    useEffect(() => {
        if (
            selected &&
            object.type === "text" &&
            object.text === "" &&
            !disabled
        ) {
            textareaRef.current?.focus();
        }
    }, [selected, object.id, object.type, disabled]);

    function startInteraction(event, mode, direction = null) {
        if (
            disabled || event.button !== 0 || !surfaceRef.current
        ) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        onSelect(object.id);

        const start = getPointerPosition(event, surfaceRef.current, geometry);

        interaction.current = {
            mode,
            direction,
            start,
            original: object,
            latest: object,
        };

        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function moveInteraction(event) {
        const session = interaction.current;

        if (
            !session || !surfaceRef.current
        ) {
            return;
        }

        event.stopPropagation();

        const position = getPointerPosition(event, surfaceRef.current, geometry);

        const dx = position.x - session.start.x;
        const dy = position.y - session.start.y;
        const original = session.original;

        let changes;

        if (session.mode === "move") {
            changes = {
                x: clamp(original.x + dx, 0, Math.max(0, geometry.width - original.width)),
                y: clamp(original.y + dy, 0, Math.max(0, geometry.height - original.height)),
            };
        } else if (session.mode === "rotate") {
            const rotation = pointerRotation(original, session.start, position);
            changes = { rotation: event.shiftKey ? Math.round(rotation / 15) * 15 % 360 : rotation };
        } else if (original.rotation) {
            changes = resizeRotatedObject(original, dx, dy, session.direction);
        } else {
            changes = resizeObject(
                original,
                dx,
                dy,
                session.direction,
                geometry
            );
        }

        session.latest = {
            ...original,
            ...changes,
        };

        setDraft(session.latest);
    }

    function finishInteraction(event) {
        const session = interaction.current;

        if (!session) return;

        event.stopPropagation();

        interaction.current = null;

        const latest = session.latest;
        const original = session.original;

        setDraft(null);

        if (
            latest.x !== original.x ||
            latest.y !== original.y ||
            latest.width !== original.width ||
            latest.height !== original.height ||
            (latest.rotation || 0) !== (original.rotation || 0)
        ) {
            onUpdate(object.id, {
                x: latest.x,
                y: latest.y,
                width: latest.width,
                height: latest.height,
                rotation: latest.rotation || 0,
            });
        }

        if (
            event.currentTarget.hasPointerCapture(event.pointerId)
        ) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    }

    function cancelInteraction() {
        interaction.current = null;
        setDraft(null);
    }

    const interactionHandlers = {
        onPointerMove: moveInteraction,
        onPointerUp: finishInteraction,
        onPointerCancel: cancelInteraction,
        onLostPointerCapture: cancelInteraction,
    };

    return (
        <div
            className="absolute"

            style={{
                left: current.x,
                top: current.y,
                width: current.width,
                height: current.height,
                transform: `rotate(${current.rotation || 0}deg)`,
                transformOrigin: "center",
                outline: selected ? "1px solid #6366f1" : "none",
                zIndex: 1,
                touchAction: "none",
            }}

            onPointerDown={(event) => {
                event.stopPropagation();

                if (!disabled) {
                    onSelect(object.id);
                }
            }}
        >

            {current.type === "form" && <FormPreview object={current} disabled={disabled} onChange={fieldValue => onUpdate(object.id, { fieldValue })} />}

            {/* Text object */}

            {current.type === "text" && (
                <textarea
                    ref={textareaRef}
                    value={current.text}
                    disabled={disabled}
                    spellCheck={false}
                    wrap="soft"
                    maxLength={10000}

                    onChange={(event) =>
                        onUpdate(object.id, {
                            text: event.target.value,
                        })
                    }

                    className="block h-full w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none"

                    style={{
                        fontFamily: getFontFamily(current.fontFamily),
                        fontSize: current.fontSize,
                        fontWeight: current.bold ? 700 : 400,
                        fontStyle: current.italic ? "italic" : "normal",
                        textDecoration: current.underline ? "underline" : "none",
                        textAlign: current.alignment,
                        color: current.color,
                        lineHeight: 1.2,
                        opacity: current.opacity,
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        wordBreak: "normal",
                        boxSizing: "border-box",
                    }}
                />
            )}

            {current.type === "shape" && (
                <div className="h-full w-full cursor-move" onPointerDown={event => startInteraction(event, "move")} {...interactionHandlers}>
                    <svg width="100%" height="100%" viewBox={`0 0 ${current.width} ${current.height}`} className="pointer-events-none block overflow-visible">
                        <path d={shapePath(current)} fill={current.filled && isClosedShape(current.shapeKind) ? current.fillColor : "none"}
                            fillOpacity={current.opacity} stroke={current.color} strokeWidth={current.thickness} strokeOpacity={current.opacity} strokeLinecap="round" />
                    </svg>
                </div>
            )}

            {current.type === "ink" && (
                <div className="h-full w-full cursor-move" onPointerDown={event => startInteraction(event, "move")} {...interactionHandlers}>
                    <svg width="100%" height="100%" viewBox={`0 0 ${current.width} ${current.height}`} className="pointer-events-none block overflow-visible">
                        <polyline points={current.points.map(([x,y]) => `${x * current.width},${y * current.height}`).join(" ")}
                            fill="none" stroke={current.color} strokeWidth={current.thickness} strokeOpacity={current.opacity}
                            strokeLinecap="round" strokeLinejoin="miter" />
                    </svg>
                </div>
            )}

            {/* Check and cross objects */}

            {["check", "cross"].includes(current.type) && (
                <div className="h-full w-full cursor-move"

                    onPointerDown={
                        (event) => startInteraction(event, "move")
                    } {...interactionHandlers}>
                    <Mark object={current} />
                </div>
            )}

            {/* Highlight object */}

            {current.type === "highlight" && (
                <div className="h-full w-full cursor-move"

                    style={{
                        backgroundColor: current.color,
                        opacity: current.opacity,
                        mixBlendMode: "multiply",
                    }}
                    onPointerDown={(event) => startInteraction(event, "move")
                    }
                    {...interactionHandlers}
                />
            )}

            {/* Image and signature objects */}

            {["image", "signature"].includes(current.type) && (
                <div
                    className="h-full w-full cursor-move"

                    onPointerDown={(event) =>
                        startInteraction(
                            event,
                            "move"
                        )
                    }

                    {...interactionHandlers}
                >
                    {asset && (
                        <img src={asset.dataUrl}
                            alt={current.type === "signature" ? "Signature" : asset.name}
                            draggable={false}
                            className="pointer-events-none block h-full w-full select-none"
                            style={{ opacity: current.opacity, objectFit: "fill" }}
                        />
                    )}
                </div>
            )}

            {/* Move handle */}

            {selected && !disabled && (
                <button type="button"
                    title="Move object"
                    className="absolute -top-6 left-0 flex h-5 items-center justify-center rounded bg-indigo-600 px-2 text-white"
                    style={{ cursor: "move", touchAction: "none" }}
                    onPointerDown={(event) => startInteraction(event, "move")
                    }
                    {...interactionHandlers}
                >
                    <Move size={13} />
                </button>
            )}

            {selected && !disabled && current.type !== "form" && (
                <button type="button" title="Rotate object (Shift: 15° snap)"
                    aria-label="Rotate object" className="absolute -top-6 right-0 flex h-5 items-center rounded bg-indigo-600 px-2 text-white cursor-grab"
                    onPointerDown={(event) => startInteraction(event, "rotate")}
                    {...interactionHandlers}>
                    <RotateCw size={13} />
                </button>
            )}

            {/* Resize handles */}

            {selected && !disabled &&
                HANDLES.map((handle) => (
                    <div key={handle.id}
                        role="presentation"
                        className="absolute size-2 border border-indigo-600 bg-white"
                        style={{
                            left: handle.left,
                            top: handle.top,
                            transform: "translate(-50%, -50%)",
                            cursor: current.rotation ? "move" : handle.cursor,
                            touchAction: "none",
                        }}
                        onPointerDown={(event) => startInteraction(event, "resize", handle.id)
                        }
                        {...interactionHandlers}
                    />
                ))
            }

        </div>
    );
}

function FormPreview({ object, disabled, onChange }) {
    const { fieldKind, fieldValue, fieldOptions, fieldName } = object;
    const props = { disabled, "aria-label": fieldName || "Form field", className: "block h-full w-full border border-zinc-500 bg-white text-black text-xs px-1", style: { fontFamily: "Arial, sans-serif" } };
    if (fieldKind === "checkbox") return <input type="checkbox" aria-label={props["aria-label"]} disabled={disabled} checked={fieldValue === true} onChange={e => onChange(e.target.checked)} className="block h-full w-full accent-indigo-600" />;
    if (fieldKind === "radio") return <div className="flex h-full flex-col overflow-hidden bg-white text-black text-xs">
        {fieldOptions.map(option => <label key={option} className="flex min-h-0 flex-1 items-center gap-1 overflow-hidden"><input type="radio" name={object.id} disabled={disabled} checked={fieldValue === option} onChange={() => onChange(option)} />{option}</label>)}
    </div>;
    if (["dropdown", "list"].includes(fieldKind)) return <select {...props} size={fieldKind === "list" ? Math.min(12, fieldOptions.length + 1) : 1} value={fieldValue} onChange={e => onChange(e.target.value)}><option value="">None</option>{fieldOptions.map(option => <option key={option}>{option}</option>)}</select>;
    const textProps = { ...props, value: fieldValue, maxLength: 10000, onChange: e => onChange(e.target.value) };
    return fieldKind === "multiline" ? <textarea {...textProps} className={`${props.className} resize-none`} /> : <input {...textProps} type="text" />;
}

export default memo(EditableObject);