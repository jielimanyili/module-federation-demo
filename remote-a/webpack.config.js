const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const path = require('path');

const reactVersion = require('react/package.json').version;

module.exports = {
  entry: './src/index.js',
  mode: 'development',
  devServer: {
    static: { directory: path.join(__dirname, 'public') },
    port: 3002,
    // CORS: the host (a different origin) fetches this remote's remoteEntry.js.
    headers: { 'Access-Control-Allow-Origin': '*' },
  },
  output: {
    publicPath: process.env.PUBLIC_PATH || 'auto',
    clean: true,
    filename: '[name].[contenthash].js',
    chunkFilename: '[name].[contenthash].js',
  }, // remote must resolve its own chunks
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
      name: 'remoteA',
      filename: 'remoteEntry.js', // the manifest the host fetches
      exposes: { './Button': './src/Button' },
      shared: {
        react: { singleton: true, eager: true },
        'react-dom': { singleton: true, eager: true },
      },
    }),
    new HtmlWebpackPlugin({ template: './public/index.html' }),
  ],
};
