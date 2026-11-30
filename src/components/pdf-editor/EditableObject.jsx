// src/components/pdf-editor/EditableObject.jsx

import {
    memo,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Move,
} from "lucide-react";

import {
    clamp,
    getPointerPosition,
} from "../../utils/editorGeometry";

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

function resizeObject(
    object,
    dx,
    dy,
    direction,
    geometry
) {
    let left = object.x;
    let top = object.y;

    let right =
        object.x + object.width;

    let bottom =
        object.y + object.height;

    if (direction.includes("w")) {
        left = clamp(
            left + dx,
            0,
            right - 4
        );
    }

    if (direction.includes("e")) {
        right = clamp(
            right + dx,
            left + 4,
            geometry.width
        );
    }

    if (direction.includes("n")) {
        top = clamp(
            top + dy,
            0,
            bottom - 4
        );
    }

    if (direction.includes("s")) {
        bottom = clamp(
            bottom + dy,
            top + 4,
            geometry.height
        );
    }

    return {
        x: left,
        y: top,

        width: right - left,
        height: bottom - top,
    };
}

const FONT_FAMILIES = {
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

    const thickness = Math.min(
        object.thickness,
        object.width / 3,
        object.height / 3
    );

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
    const [draft, setDraft] =
        useState(null);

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
    }, [
        selected,
        object.id,
        object.type,
        disabled,
    ]);

    function startInteraction(
        event,
        mode,
        direction = null
    ) {
        if (
            disabled ||
            event.button !== 0 ||
            !surfaceRef.current
        ) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        onSelect(object.id);

        const start = getPointerPosition(
            event,
            surfaceRef.current,
            geometry
        );

        interaction.current = {
            mode,
            direction,

            start,

            original: object,

            latest: object,
        };

        event.currentTarget.setPointerCapture(
            event.pointerId
        );
    }

    function moveInteraction(event) {
        const session = interaction.current;

        if (
            !session ||
            !surfaceRef.current
        ) {
            return;
        }

        event.stopPropagation();

        const position = getPointerPosition(
            event,
            surfaceRef.current,
            geometry
        );

        const dx =
            position.x - session.start.x;

        const dy =
            position.y - session.start.y;

        const original = session.original;

        let changes;

        if (session.mode === "move") {
            changes = {
                x: clamp(
                    original.x + dx,
                    0,
                    Math.max(
                        0,
                        geometry.width - original.width
                    )
                ),

                y: clamp(
                    original.y + dy,
                    0,
                    Math.max(
                        0,
                        geometry.height - original.height
                    )
                ),
            };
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
            latest.height !== original.height
        ) {
            onUpdate(object.id, {
                x: latest.x,
                y: latest.y,
                width: latest.width,
                height: latest.height,
            });
        }

        if (
            event.currentTarget.hasPointerCapture(
                event.pointerId
            )
        ) {
            event.currentTarget.releasePointerCapture(
                event.pointerId
            );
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

                outline: selected
                    ? "1px solid #6366f1"
                    : "none",

                zIndex: selected ? 10 : 1,

                touchAction: "none",
            }}

            onPointerDown={(event) => {
                event.stopPropagation();

                if (!disabled) {
                    onSelect(object.id);
                }
            }}
        >

            {/* Text object */}

            {current.type === "text" && (
                <textarea
                    ref={textareaRef}

                    value={current.text}

                    disabled={disabled}

                    spellCheck={false}

                    wrap="off"

                    onChange={(event) =>
                        onUpdate(object.id, {
                            text: event.target.value,
                        })
                    }

                    className="block h-full w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none"

                    style={{
                        fontFamily: getFontFamily(
                            current.fontFamily
                        ),

                        fontSize: current.fontSize,

                        fontWeight:
                            current.bold ? 700 : 400,

                        fontStyle:
                            current.italic
                                ? "italic"
                                : "normal",

                        textDecoration:
                            current.underline
                                ? "underline"
                                : "none",

                        textAlign: current.alignment,

                        color: current.color,

                        lineHeight: 1.2,

                        opacity: current.opacity,
                    }}
                />
            )}

            {/* Check and cross objects */}

            {["check", "cross"].includes(
                current.type
            ) && (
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
                        <Mark object={current} />
                    </div>
                )}

            {/* Highlight object */}

            {current.type === "highlight" && (
                <div
                    className="h-full w-full cursor-move"

                    style={{
                        backgroundColor: current.color,

                        opacity: current.opacity,

                        mixBlendMode: "multiply",
                    }}

                    onPointerDown={(event) =>
                        startInteraction(
                            event,
                            "move"
                        )
                    }

                    {...interactionHandlers}
                />
            )}

            {/* Move handle */}

            {selected && !disabled && (
                <button
                    type="button"

                    title="Move object"

                    className="absolute -top-6 left-0 flex h-5 items-center justify-center rounded bg-indigo-600 px-2 text-white"

                    style={{
                        cursor: "move",

                        touchAction: "none",
                    }}

                    onPointerDown={(event) =>
                        startInteraction(
                            event,
                            "move"
                        )
                    }

                    {...interactionHandlers}
                >
                    <Move size={13} />
                </button>
            )}

            {/* Resize handles */}

            {selected && !disabled &&
                HANDLES.map((handle) => (
                    <div
                        key={handle.id}

                        role="presentation"

                        className="absolute size-2 border border-indigo-600 bg-white"

                        style={{
                            left: handle.left,
                            top: handle.top,

                            transform:
                                "translate(-50%, -50%)",

                            cursor: handle.cursor,

                            touchAction: "none",
                        }}

                        onPointerDown={(event) =>
                            startInteraction(
                                event,
                                "resize",
                                handle.id
                            )
                        }

                        {...interactionHandlers}
                    />
                ))
            }

        </div>
    );
}

export default memo(EditableObject);