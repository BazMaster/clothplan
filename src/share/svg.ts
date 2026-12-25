import type { Box, Drawing, Label, Line } from './drawing.ts';

/** Writes the cutting map as a standalone SVG file with a white background. */
export function toSvg(drawing: Drawing, title: string): string {
    const { width, height, tapes, roll, ticks, tickLabels, repeats, pieces, end } = drawing;
    const parts = [
        `<title>${escapeXml(title)}</title>`,
        box({ x: 0, y: 0, width, height }, 'fill="#ffffff"'),
        ...tapes.map((tape) => box(tape, 'fill="#f6d25c"')),
        box(roll, 'fill="#eef1f4" stroke="#1d2b45"'),
        ...ticks.map((tick) => line(tick, 'stroke="#1d2b45"')),
        ...tickLabels.map(text),
        ...repeats.map((repeat) => line(repeat, 'stroke="#8d99ad" stroke-dasharray="2 4"')),
        ...pieces.map((piece) =>
            [
                '<g>',
                `<title>${escapeXml(piece.title)}</title>`,
                box(piece, `fill="${piece.color.fill}" stroke="${piece.color.line}"`),
                ...piece.labels.map(text),
                '</g>',
            ].join(''),
        ),
        line(end, 'stroke="#b3261e" stroke-width="2"'),
    ];
    const size = `width="${round(width)}" height="${round(height)}"`;
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" ${size} ` +
        `viewBox="0 0 ${round(width)} ${round(height)}" font-family="sans-serif" fill="#1d2b45">\n` +
        `${parts.join('\n')}\n</svg>\n`
    );
}

export function escapeXml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function box({ x, y, width, height }: Box, look: string): string {
    const place = `x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}"`;
    return `<rect ${place} ${look}/>`;
}

function line({ x1, y1, x2, y2 }: Line, look: string): string {
    return `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}" ${look}/>`;
}

function text(label: Label): string {
    const { x, y, size, bold, anchor, upright } = label;
    const turn = upright ? ` transform="rotate(-90 ${round(x)} ${round(y)})"` : '';
    const weight = bold ? ' font-weight="700"' : '';
    return (
        `<text x="${round(x)}" y="${round(y)}" font-size="${size}" text-anchor="${anchor}"` +
        `${weight}${turn}>${escapeXml(label.text)}</text>`
    );
}

function round(value: number): number {
    return Math.round(value * 100) / 100;
}
