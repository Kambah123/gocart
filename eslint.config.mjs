import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const config = [
    ...nextCoreWebVitals,
    {
        ignores: [".next/**", "node_modules/**", "out/**", "build/**", "app/generated/**"],
    },
    {
        rules: {
            // This app loads data in client components via useEffect + setState.
            // The rule targets React Compiler-style data flow; migrating these
            // pages to server components is a separate refactor, so it stays off
            // rather than leaving lint permanently red.
            "react-hooks/set-state-in-effect": "off",
        },
    },
];

export default config;
