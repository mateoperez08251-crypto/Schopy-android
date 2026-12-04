const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Excluir directorios de compilación nativa que causan crash en Metro (Windows)
config.resolver.blockList = [
  ...(config.resolver.blockList || []),
  /.*\.cxx\/.*/,
  /.*\/android\/app\/build\/.*/,
];

module.exports = config;
