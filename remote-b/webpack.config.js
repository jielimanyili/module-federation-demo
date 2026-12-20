const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const path = require('path');

const reactVersion = require('react/package.json').version;

// NOTE: version skew is documented in DESIGN.md §2 / ADR-0002 but NOT run live.
// A remote on a different React major + `eager: true` + `singleton` can load two
// React instances and break hooks at runtime. The live demo keeps all three apps
// on React 19 (current) — the skew scenario is documented, not deployed.
module.exports = {
  entry: './src/index.js',
  mode: 'development',
  devServer: {
    static: { directory: path.join(__dirname, 'public') },
    port: 3003,
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  output: {
    publicPath: process.env.PUBLIC_PATH || 'auto',
    clean: true,
    filename: '[name].[contenthash].js',
    chunkFilename: '[name].[contenthash].js',
  },
  resolve: { extensions: ['.js', '.jsx'] },
  optimization: {
    minimize: true,
    concatenateModules: false, // scope hoisting breaks the MF shared-module runtime
    minimizer: [
      new TerserPlugin({ terserOptions: { mangle: false } }), // name mangling breaks MF shared modules
    ],
  },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: { loader: 'babel-loader', options: { presets: ['@babel/preset-env', '@babel/preset-react'] } },
      },
    ],
  },
  plugins: [
    new webpack.DefinePlugin({ 'process.env.REACT_VERSION': JSON.stringify(reactVersion) }),
    new ModuleFederationPlugin({
      name: 'remoteB',
      filename: 'remoteEntry.js',
      exposes: { './Panel': './src/Panel' },
      shared: {
        react: { singleton: true, eager: true },
        'react-dom': { singleton: true, eager: true },
      },
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
};
