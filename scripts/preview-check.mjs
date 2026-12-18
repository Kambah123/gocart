// Runs in a separate Node process before a V2 preview build. No routes or
// service keys are deployed for testing. The entire fixture is rolled back.
if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_GIT_COMMIT_REF === "kebbimart-v2") {
    const { execFileSync } = await import("node:child_process");
    const { readdirSync } = await import("node:fs");
    const suites = readdirSync("tests").filter(file => file.endsWith(".test.mjs")).sort();
    if (!suites.length) throw new Error("No unit tests found.");
    execFileSync(process.execPath, ["--test", "--test-reporter=tap", ...suites.map(file => "tests/" + file)], {
        stdio: "inherit",
        env: { PATH: process.env.PATH, NODE_ENV: "test" },
    });
    await import("./preview-marketplace.mjs");
}
