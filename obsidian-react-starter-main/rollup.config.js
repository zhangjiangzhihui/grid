const { babel } = require("@rollup/plugin-babel");
const commonjs = require("@rollup/plugin-commonjs");
const replace = require("@rollup/plugin-replace");
const resolve = require("@rollup/plugin-node-resolve");
const typescript = require("@rollup/plugin-typescript");

module.exports = {
  input: "src/index.ts",
  output: {
    format: "cjs",
    file: "main.js",
    exports: "default",
  },
  external: ["obsidian", "electron", "fs", "os", "path"],
  plugins: [
    resolve({
      browser: true,
    }),
    commonjs(),
    replace({
      "process.env.NODE_ENV": JSON.stringify(
        process.env.NODE_ENV || "production"
      ),
      preventAssignment: true,
    }),
    typescript(),
    babel({
      presets: ["@babel/preset-react", "@babel/preset-typescript"],
      extensions: [".ts", ".tsx"],
      babelHelpers: "bundled",
    }),
  ],
};
