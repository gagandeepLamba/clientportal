const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// pdf-lib depends on tslib. Metro's web resolver picks tslib's ESM wrapper, whose default export is missing
// ("Cannot destructure property '__extends' of ... undefined"). Pointing at the plain CommonJS build fixes iOS, Android and web alike.
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'tslib') return { type: 'sourceFile', filePath: path.join(__dirname, 'node_modules/tslib/tslib.js') };
  return (defaultResolve || context.resolveRequest)(context, moduleName, platform);
};
module.exports = config;
