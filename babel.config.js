module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        root: ['./src'],
        extensions: ['.ios.js', '.android.js', '.js', '.ts', '.tsx', '.json'],
        alias: {
          '@src': './src',
          '@store': './src/store',
          '@themes': './src/themes',
          '@components': './src/components',
          '@features': './src/features',
          '@screens': './src/features',
          '@navigation': './src/navigation',
          '@zustand': './src/zustand',
          '@services': './src/services',
          '@hooks': './src/hooks',
          '@utils': './src/utils',
          '@constants': './src/constants',
          '@assets': './src/assets',
        },
      },
    ],
    // Reanimated 4 uses the Worklets Babel plugin, and it must be last.
    'react-native-worklets/plugin',
  ],
};
