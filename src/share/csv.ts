/**
 * Builds a CSV file. Spreadsheets run cells that begin with = + - @ as formulas,
 * so text like that gets an apostrophe in front and stays plain text.
 */
export function toCsv(rows: readonly (readonly (string | number)[])[], separator: ',' | ';'): string {
    const lines = rows.map((row) => row.map((cell) => writeCell(cell, separator)).join(separator));
    // The mark at the start tells Excel that the file is UTF-8.
    return `\uFEFF${lines.join('\r\n')}\r\n`;
}

function writeCell(cell: string | number, separator: ',' | ';'): string {
    if (typeof cell === 'number') {
        // Where ";" separates cells, a comma is the decimal sign.
        return separator === ';' ? String(cell).replace('.', ',') : String(cell);
    }
    const safe = /^\s*[=+\-@\t\r|%]/.test(cell) ? `'${cell}` : cell;
    return /[",;\r\n]/.test(safe) || safe !== safe.trim() ? `"${safe.replaceAll('"', '""')}"` : safe;
}
