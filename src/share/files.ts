/** Offers text as a file. Nothing leaves the browser. */
export function saveFile(name: string, type: string, text: string): void {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    // Some browsers read the file a moment after the click.
    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 10_000);
}
