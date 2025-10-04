/// <reference types="vitest" />

import { defineConfig } from "vite"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import solid from "vite-plugin-solid"
import dts from "vite-plugin-dts"

const __dirname = dirname(fileURLToPath(import.meta.url))

const define = { "import.meta.vitest": "undefined" }

const plugins = [
    solid(),
    dts({
        tsconfigPath: resolve(__dirname, "tsconfig.json"),
        entryRoot: "lib",
        include: ["lib/hook", "lib/components"],
        rollupTypes: false,
        exclude: "**/*.test.{ts,tsx}",
    }),
]

export default defineConfig({
    define,
    plugins,
    build: {
        lib: {
            entry: [
                resolve(__dirname, "lib/hook"),
                resolve(__dirname, "lib/components"),
            ],
            formats: ["es"],
        },
        rollupOptions: {
            external: [
                "solid-js",
                "solid-js/store",
                "solid-js/web",
                "@solidjs/router",
            ],
            output: {
                preserveModules: true,
                preserveModulesRoot: "lib",
            },
        },
    },
    test: {
        includeSource: [
            "lib/hook/**/*.{ts,tsx}",
            "lib/components/**/*.{ts,tsx}",
        ],
        environment: "jsdom",
        globals: true,
        setupFiles: "./src/vitest.setup.ts",
        server: { deps: { inline: [/@solidjs\/router/] } },
        css: {
            include: /.+/,
        },
    },
})
