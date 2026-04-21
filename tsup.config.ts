export default {
  entry: {
    index: "src/index.ts",
    "cli/generate-types": "src/cli/generate-types.ts"
  },
  tsconfig: "tsconfig.build.json",
  format: ["cjs", "esm"],
  outDir: "dist",
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  splitting: false
};
