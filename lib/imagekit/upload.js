import "server-only";
import ImageKit from "imagekit";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const ALLOWED_PURPOSES = new Set(["products", "storefronts", "categories", "profiles"]);

function detectImageMime(bytes) {
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
    if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
    if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
    if (bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp" && /^(avif|avis)$/.test(bytes.toString("ascii", 8, 12))) return "image/avif";
    return null;
}

let imageKitClient;
function getImageKit() {
    const { IMAGEKIT_PRIVATE_KEY, NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY, NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT } = process.env;
    if (!IMAGEKIT_PRIVATE_KEY || !NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || !NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT) {
        throw new Error("ImageKit credentials are not configured.");
    }
    imageKitClient ??= new ImageKit({
        privateKey: IMAGEKIT_PRIVATE_KEY,
        publicKey: NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY,
        urlEndpoint: NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT,
    });
    return imageKitClient;
}

export async function uploadMarketplaceImage(file, { userId, purpose = "products" } = {}) {
    if (!file || typeof file.arrayBuffer !== "function") throw new TypeError("An image file is required.");
    if (!userId || !/^[a-zA-Z0-9_-]{1,128}$/.test(userId)) throw new TypeError("A valid authenticated user ID is required.");
    if (!ALLOWED_PURPOSES.has(purpose)) throw new TypeError("Unsupported upload purpose.");
    if (file.size < 1 || file.size > MAX_UPLOAD_BYTES) throw new RangeError("Image must be between 1 byte and 5 MB.");
    if (!ALLOWED_MIME_TYPES.has(file.type)) throw new TypeError("Only JPEG, PNG, WebP, and AVIF images are allowed.");

    const bytes = Buffer.from(await file.arrayBuffer());
    if (detectImageMime(bytes) !== file.type) throw new TypeError("Image content does not match its declared MIME type.");
    const result = await getImageKit().upload({
        file: bytes,
        fileName: file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120) || "upload",
        folder: `/kebbimart/${purpose}/${userId}`,
        useUniqueFileName: true,
        checks: "file.size < 5242880",
    });
    return { url: result.url, fileId: result.fileId, width: result.width, height: result.height };
}
