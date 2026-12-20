const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const path = require('path');

const remotesConfig = require('./remotes.json');
const reactVersion = require('react/package.json').version;

// Production URLs come from env (set by the S3+CloudFront deploy); dev falls back to remotes.json.
const remoteAUrl = process.env.REMOTE_A_URL || `remoteA@${remotesConfig.remoteA}`;
const remoteBUrl = process.env.REMOTE_B_URL || `remoteB@${remotesConfig.remoteB}`;
const remoteReact18Url = process.env.REMOTE_REACT18_URL || `remoteReact18@${remotesConfig.remoteReact18}`;

// Plain entry URLs (no "name@" prefix) for the host's health-check hook.
const remoteAEntry = remoteAUrl.split('@').slice(1).join('@');
const remoteBEntry = remoteBUrl.split('@').slice(1).join('@');
const remoteReact18Entry = remoteReact18Url.split('@').slice(1).join('@');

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
      'process.env.REMOTE_A_ENTRY': JSON.stringify(remoteAEntry),
      'process.env.REMOTE_B_ENTRY': JSON.stringify(remoteBEntry),
      'process.env.REMOTE_REACT18_ENTRY': JSON.stringify(remoteReact18Entry),
      'process.env.REACT_VERSION': JSON.stringify(reactVersion),
    }),
    new ModuleFederationPlugin({
      name: 'host',
      remotes: {
        remoteA: remoteAUrl,
        remoteB: remoteBUrl,
        remoteReact18: remoteReact18Url,
      },
      shared: {
        react: { singleton: true, eager: true },
        'react-dom': { singleton: true, eager: true },
      },
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
};
