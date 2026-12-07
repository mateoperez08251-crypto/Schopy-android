const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const rootPrefix = escapeRegex(path.resolve(__dirname));

const EXCLUDED_DIRS = [
  '.cxx',
  'android/app/build',
  'android/build',
  'android/.gradle',
  'functions',
  'supabase',
  'tests',
  'scripts',
  'marketing',
  'dist',
  'public',
  'stitch_export',
  'pomelli_export',
  '_design_ref',
  'graphify-out',
  '.venv',
  'Anthropic-Cybersecurity-Skills',
  '.claude',
  '.impeccable',
  '.firebase',
];

const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : config.resolver.blockList
    ? [config.resolver.blockList]
    : [];

const extraExclusions = EXCLUDED_DIRS.map((relDir) => {
  const parts = relDir.split('/').map(escapeRegex).join('[\\\\/]');
  return new RegExp(`^${rootPrefix}[\\\\/]${parts}([\\\\/].*)?$`);
});

config.resolver.blockList = [
  ...existingBlockList,
  /.*[\\/]\.cxx([\\/].*)?$/,
  ...extraExclusions,
];

module.exports = config;
