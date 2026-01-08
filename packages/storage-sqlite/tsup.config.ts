import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  clean: true,
  plugins: [
    {
      name: "fix-node-sqlite",
      renderChunk(code) {
        if (code.includes('from "sqlite"')) {
          return {
            code: code.replace('from "sqlite"', 'from "node:sqlite"'),
          };
        }
      },
    },
  ],
});
