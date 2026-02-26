const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");

module.exports = [
  // Plugin sandbox code (code.ts)
  {
    entry: "./src/code.ts",
    output: {
      filename: "code.js",
      path: path.resolve(__dirname, "dist"),
    },
    module: {
      rules: [{ test: /\.ts$/, use: "ts-loader", exclude: /node_modules/ }],
    },
    resolve: {
      extensions: [".ts", ".js"],
    },
  },
  // Plugin UI (ui.html with inlined JS/CSS)
  {
    entry: "./src/ui.ts",
    output: {
      filename: "ui.js",
      path: path.resolve(__dirname, "dist"),
    },
    module: {
      rules: [{ test: /\.ts$/, use: "ts-loader", exclude: /node_modules/ }],
    },
    resolve: {
      extensions: [".ts", ".js"],
    },
    plugins: [
      new HtmlWebpackPlugin({
        template: "./src/ui.html",
        filename: "ui.html",
        inject: "body",
        inlineSource: ".(js|css)$",
      }),
    ],
  },
];
