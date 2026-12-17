export const BUCKET = "kebbimart-images";
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const PURPOSES = new Set(["products", "storefronts", "categories", "profiles"]);
const extensions = new Map([
    ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["image/avif", "avif"],
]);

export function validateImage(bytes, type) {
    if (!bytes.length || bytes.length > MAX_UPLOAD_BYTES) return null;
    const signature = bytes.toString("ascii", 0, 12);
    const detected = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? "image/jpeg"
        : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "image/png"
        : /^RIFF[\s\S]{4}WEBP$/.test(signature) ? "image/webp"
        : /^[\s\S]{4}ftypavi[fs]$/.test(signature) ? "image/avif" : null;
    return detected && type === detected ? extensions.get(type) : null;
}

export function ownsImage(url, userId, purpose, origin = process.env.NEXT_PUBLIC_SUPABASE_URL) {
    if (!origin || !userId || !PURPOSES.has(purpose) || typeof url !== "string") return false;
    const prefix = origin + "/storage/v1/object/public/" + BUCKET + "/" + userId + "/" + purpose + "/";
    return url.startsWith(prefix) &&
        /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.(?:jpg|png|webp|avif)$/.test(url.slice(prefix.length));
}
