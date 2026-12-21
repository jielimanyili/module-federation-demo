const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');

const remotesConfig = require('./remotes.json');
const reactVersion = require('react/package.json').version;

// Runtime registry (id -> baseUrl). Base URLs are stable identity; the *version*
// is read from each remote's version.json at runtime (dynamic remotes). Dev falls
// back to remotes.json (localhost); prod overrides via env.
const registry = [
  { id: 'remoteA', baseUrl: process.env.REMOTE_A_BASE || remotesConfig.remoteA },
  { id: 'remoteB', baseUrl: process.env.REMOTE_B_BASE || remotesConfig.remoteB },
  { id: 'remoteReact18', baseUrl: process.env.REMOTE_REACT18_BASE || remotesConfig.remoteReact18 },
];

module.exports = {
  entry: './src/index.js',
  mode: 'development',
  devServer: {
    static: { directory: path.join(__dirname, 'public') },
    port: 3001,
    historyApiFallback: true, // deep links resolve to index.html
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
    new webpack.DefinePlugin({
      'process.env.REMOTES_REGISTRY': JSON.stringify(registry),
      'process.env.REACT_VERSION': JSON.stringify(reactVersion),
    }),
    new ModuleFederationPlugin({
      name: 'host',
      // No `remotes` here — remotes are resolved at runtime via loadRemote.js
      // (version.json -> remoteEntry.js), so the host never rebuilds when a
      // remote's version changes.
      shared: {
        react: { singleton: true, eager: true },
        'react-dom': { singleton: true, eager: true },
      },
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
    // Serve the mock /me profile (login-user demo) from dist/ in production too.
    new CopyWebpackPlugin({ patterns: [{ from: 'public/me.json', to: 'me.json' }] }),
  ],
};
