import test from "node:test";
import assert from "node:assert/strict";
import { destination } from "../lib/auth/destination.mjs";
import { validateImage, ownsImage, MAX_UPLOAD_BYTES } from "../lib/storage/images.mjs";

test("post-login routes allow local destinations only and respect dashboard roles", () => {
    assert.equal(destination("CUSTOMER", "/orders"), "/orders");
    assert.equal(destination("VENDOR", null), "/store");
    assert.equal(destination("ADMIN", "/"), "/admin");
    for (const target of ["/admin", "/store", "//example.org", "https://example.org", "/profile/../admin"]) {
        assert.equal(destination("CUSTOMER", target), "/");
    }
});

test("image URLs must match project, owner, folder and generated filename", () => {
    const origin = "https://example.supabase.co";
    const url = origin + "/storage/v1/object/public/kebbimart-images/user1/profiles/866953aa-ca32-4f65-8563-580cab28504b.png";
    assert.equal(ownsImage(url, "user1", "profiles", origin), true);
    assert.equal(ownsImage(url, "user2", "profiles", origin), false);
    assert.equal(ownsImage(url, "user1", "products", origin), false);
    for (const bad of [url + "/../logo.png", url + "?other", url.replace(origin, origin + ".example.org"), url.replace("profiles", "profiles/..")]) {
        assert.equal(ownsImage(bad, "user1", "profiles", origin), false);
    }
});

test("upload checks enforce the declared image format and size", () => {
    const png = Buffer.from("89504e470d0a1a0a", "hex");
    assert.equal(validateImage(png, "image/png"), "png");
    assert.equal(validateImage(png, "image/jpeg"), null);
    assert.equal(validateImage(Buffer.from("<svg/>"), "image/svg+xml"), null);
    assert.equal(validateImage(Buffer.concat([png,Buffer.alloc(MAX_UPLOAD_BYTES)]), "image/png"), null);
});
