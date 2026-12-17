// Runs in a separate Node process before a V2 preview build. No routes or
// service keys are deployed for testing. The entire fixture is rolled back.
if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "kebbimart-v2") {
    await import("./preview-marketplace.mjs");
}
