export function catalogLimit(value) {
    if (!value?.trim() || !Number.isFinite(Number(value))) return 48;
    return Math.min(100, Math.max(1, Math.trunc(Number(value))));
}
