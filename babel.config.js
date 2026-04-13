module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './',
          },
          extensions: ['.ios.js', '.android.js', '.native.js', '.js', '.jsx', '.json', '.ts', '.tsx', '.riv'],
        },
      ],
      'react-native-reanimated/plugin',
    ],
  };
};
