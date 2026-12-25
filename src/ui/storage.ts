/** Private windows and strict settings can block storage. The page works without it. */
export function readStored(key: string): string | null {
    try {
        return localStorage.getItem(`clothplan:${key}`);
    } catch {
        return null;
    }
}

export function writeStored(key: string, value: string): void {
    try {
        localStorage.setItem(`clothplan:${key}`, value);
    } catch {
        // Nothing to do: the plan stays on the page until it is closed.
    }
}
