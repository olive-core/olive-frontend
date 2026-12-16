import { build } from "esbuild";
import path from "node:path";

// Olive's suggestions sit beside the doctor's prescription and must never slip into it
// unasked: not on save, not on print, and a medicine never without a brand the doctor
// picked. These scenarios pin that down through the store and the medicine editor,
// swapping only the network, the router and the medicine snapshot for stubs.
const root = path.resolve(import.meta.dirname, "../..");
const here = path.join(root, "test/suggestions");

const stubs = {
    "@/lib/axios":                       path.join(here, "stubs/axios.ts"),
    "@tanstack/react-router":            path.join(here, "stubs/router.tsx"),
    "@/lib/medicine-search/index-store": path.join(here, "stubs/medicine-index.ts"),
};

await build({
    entryPoints: [path.join(here, "run.ts")],
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    outfile: path.join(here, "build/run.cjs"),
    alias: { "@": path.join(root, "src") },
    // jsdom reads its own stylesheet off disk, so it must stay a runtime require.
    external: ["jsdom"],
    define: { "process.env.NODE_ENV": JSON.stringify("development") },
    plugins: [{
        name: "stubs",
        setup(pluginBuild) {
            pluginBuild.onResolve({ filter: /.*/ }, (args) => (stubs[args.path] ? { path: stubs[args.path] } : null));
        },
    }],
    logLevel: "error",
});
