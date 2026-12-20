const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const path = require('path');

const reactVersion = require('react/package.json').version;

// Version-skew demo (DESIGN.md §2 / ADR-0006): this remote runs React 18 while
// the host runs React 19. Two modes, selected at BUILD time:
//   - 'singleton' (default): react is shared as a singleton -> the host's React 19
//     wins, the remote reuses it (one React), and webpack logs a version warning.
//   - 'isolated': react is NOT shared -> the remote bundles its own React 18,
//     producing two React instances ("two Reacts") and a runtime hook error.
const skewMode = process.env.VERSION_SKEW_MODE || 'singleton';
const shared =
  skewMode === 'isolated'
    ? {}
    : {
        react: { singleton: true, eager: true, requiredVersion: '^18.0.0' },
        'react-dom': { singleton: true, eager: true, requiredVersion: '^18.0.0' },
      };

module.exports = {
  entry: './src/index.js',
  mode: 'development',
  devServer: {
    static: { directory: path.join(__dirname, 'public') },
    port: 3004,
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
      name: 'remoteReact18',
      filename: 'remoteEntry.js',
      exposes: { './VersionSkew': './src/VersionSkew', './LegacyApi': './src/LegacyApi' },
      shared,
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
};
