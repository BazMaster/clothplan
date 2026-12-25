import type { Plan } from '../core/plan.ts';
import type { Layout, Placement } from '../core/problem.ts';
import { fromSteps, STEPS_PER_MM, toSteps, type LengthUnit } from '../core/units.ts';

/**
 * Describes the cutting map as plain shapes in pixels. The page draws them with
 * Vue and the SVG file is written from the same list, so both always match.
 */
export interface Label {
    x: number;
    y: number;
    text: string;
    size: number;
    bold: boolean;
    anchor: 'start' | 'middle' | 'end';
    /** Turned to read from bottom to top. */
    upright: boolean;
}

export interface Line {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
}

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface DrawnPiece extends Box {
    color: ThreadColor;
    title: string;
    labels: Label[];
}

export interface Drawing {
    width: number;
    height: number;
    tapes: Box[];
    roll: Box;
    ticks: Line[];
    tickLabels: Label[];
    repeats: Line[];
    pieces: DrawnPiece[];
    end: Line;
}

export interface ThreadColor {
    fill: string;
    line: string;
}

/** Colour helps to group pieces. The number on each piece carries the meaning. */
export const THREAD_COLORS: readonly ThreadColor[] = [
    { fill: '#bcd3ea', line: '#2f5f8f' },
    { fill: '#f3cf9b', line: '#96601a' },
    { fill: '#bfdcc0', line: '#3d7146' },
    { fill: '#eebfc4', line: '#9c3f4d' },
    { fill: '#d5c8ea', line: '#64509a' },
    { fill: '#e6e09a', line: '#756b12' },
    { fill: '#b3dcdb', line: '#22706f' },
    { fill: '#dccabb', line: '#785439' },
];

export const TAPE = 26;
const PADDING = 10;
const TEXT = 12;

export function colorOf(part: number): ThreadColor {
    return THREAD_COLORS[part % THREAD_COLORS.length] ?? { fill: '#dddddd', line: '#444444' };
}

export interface DrawingOptions {
    plan: Plan;
    layout: Layout;
    /** true: the roll runs from left to right. false: from top to bottom. */
    horizontal: boolean;
    pixelsPerMm: number;
    /** Writes a length in the unit of the plan, without the unit name. */
    formatLength: (steps: number) => string;
    describe: (placement: Placement) => string;
}

export function drawMap(options: DrawingOptions): Drawing {
    const { plan, layout, horizontal, formatLength } = options;
    const scale = options.pixelsPerMm / STEPS_PER_MM;
    const { fabric } = plan;
    const across = (fabric.rollWidth ?? 0) * scale;
    const along = layout.length * scale;
    // Two tapes: one along the roll and one across it. They meet in the corner.
    const box = (x: number, y: number, w: number, h: number): Box =>
        horizontal
            ? { x: TAPE + y * scale, y: TAPE + x * scale, width: h * scale, height: w * scale }
            : { x: TAPE + x * scale, y: TAPE + y * scale, width: w * scale, height: h * scale };
    const lineAlong = (at: number, from: number, to: number): Line =>
        horizontal
            ? { x1: TAPE + at, y1: from, x2: TAPE + at, y2: to }
            : { x1: from, y1: TAPE + at, x2: to, y2: TAPE + at };
    const lineAcross = (at: number, from: number, to: number): Line =>
        horizontal
            ? { x1: from, y1: TAPE + at, x2: to, y2: TAPE + at }
            : { x1: TAPE + at, y1: from, x2: TAPE + at, y2: to };

    const step = tickStep(plan.unit, options.pixelsPerMm);
    const ticks: Line[] = [];
    const tickLabels: Label[] = [];
    const addTicks = (length: number, line: typeof lineAlong, isTop: boolean): void => {
        for (let at = 0; at <= length; at += step) {
            const position = at * scale;
            ticks.push(line(position, TAPE - 8, TAPE));
            // Leave out a number that would run over the end of the tape.
            if (at > 0 && position + 4 < length * scale) {
                const place = TAPE + position;
                tickLabels.push({
                    x: isTop ? place - 3 : TAPE - 10,
                    y: isTop ? TAPE - 10 : place - 3,
                    text: formatLength(at),
                    size: 11,
                    bold: false,
                    anchor: isTop ? 'end' : 'start',
                    upright: !isTop,
                });
            }
        }
    };
    addTicks(layout.length, lineAlong, horizontal);
    addTicks(fabric.rollWidth ?? 0, lineAcross, !horizontal);

    const repeats: Line[] = [];
    const addRepeats = (repeat: number, length: number, line: typeof lineAlong, to: number): void => {
        if (repeat * scale < 8) {
            return;
        }
        for (let at = repeat; at < length; at += repeat) {
            repeats.push(line(at * scale, TAPE, TAPE + to));
        }
    };
    addRepeats(fabric.repeatAlong ?? 0, layout.length, lineAlong, across);
    addRepeats(fabric.repeatAcross ?? 0, fabric.rollWidth ?? 0, lineAcross, along);

    const width = TAPE + (horizontal ? along : across);
    const height = TAPE + (horizontal ? across : along);
    return {
        width: width + PADDING,
        height: height + PADDING,
        tapes: [
            { x: TAPE, y: 0, width: width - TAPE, height: TAPE },
            { x: 0, y: TAPE, width: TAPE, height: height - TAPE },
        ],
        roll: { x: TAPE, y: TAPE, width: width - TAPE, height: height - TAPE },
        ticks,
        tickLabels,
        repeats,
        pieces: layout.placements.map((placement) => {
            const place = box(placement.x, placement.y, placement.across, placement.along);
            return {
                ...place,
                color: colorOf(placement.part),
                title: options.describe(placement),
                labels: pieceLabels(place, placement, plan, horizontal, formatLength),
            };
        }),
        end: lineAlong(along, TAPE - 8, TAPE + across + 6),
    };
}

/** The number always comes first. The sizes and the name appear when they fit. */
function pieceLabels(
    box: Box,
    placement: Placement,
    plan: Plan,
    horizontal: boolean,
    formatLength: (steps: number) => string,
): Label[] {
    const labels: Label[] = [];
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;
    const number = `${placement.part + 1}`;
    const name = plan.parts[placement.part]?.name ?? '';
    const [sideX, sideY] = horizontal
        ? [placement.along, placement.across]
        : [placement.across, placement.along];
    const sizes = `${formatLength(sideX)} × ${formatLength(sideY)}`;
    const add = (text: string, x: number, y: number, size: number, bold = false, upright = false) => {
        labels.push({ x, y, text, size, bold, anchor: 'middle', upright });
    };

    // Long narrow strips: one line, written along the strip.
    const isTall = box.height > box.width;
    const long = Math.max(box.width, box.height);
    const short = Math.min(box.width, box.height);
    const strip = Math.max(7, Math.min(13, short - 3));
    const oneLine = `${number}: ${sizes}`;
    const needsStrip =
        textWidth(sizes, TEXT) >= box.width - 8 && textWidth(oneLine, strip) < long - 6;

    const lines = [
        ...(name && textWidth(name, TEXT) < box.width - 8 ? [name] : []),
        ...(textWidth(sizes, TEXT) < box.width - 8 ? [sizes] : []),
    ];
    if (!needsStrip && box.height >= 34 + lines.length * 15 && box.width >= 24) {
        const top = centerY - (22 + lines.length * 15) / 2;
        add(number, centerX, top + 18, 22, true);
        lines.forEach((line, index) => {
            add(line, centerX, top + 34 + index * 15, TEXT);
        });
        return labels;
    }
    const text = [oneLine, number].find((line) => textWidth(line, strip) < long - 6);
    if (text && short >= 8) {
        const shift = strip * 0.35;
        add(text, isTall ? centerX + shift : centerX, isTall ? centerY : centerY + shift, strip, true, isTall);
    }
    return labels;
}

/** A careful guess: real widths depend on the font. */
function textWidth(text: string, size: number): number {
    return text.length * size * 0.56;
}

/** The smallest handy step whose marks are at least 44 pixels apart. */
function tickStep(unit: LengthUnit, pixelsPerMm: number): number {
    const handy = {
        mm: [50, 100, 200, 500, 1_000, 2_000, 5_000, 10_000, 50_000, 100_000],
        cm: [5, 10, 20, 50, 100, 200, 500, 1_000, 5_000, 10_000],
        in: [2, 6, 12, 24, 36, 72, 180, 360, 1_800, 3_600],
    }[unit];
    const steps = handy.map((value) => toSteps(value, unit));
    return (
        steps.find((step) => fromSteps(step, 'mm') * pixelsPerMm >= 44) ??
        steps.at(-1) ??
        STEPS_PER_MM
    );
}
