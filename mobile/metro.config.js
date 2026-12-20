// Metro config: the app shares pure TypeScript with the web app (../lib, ../data).
// - watchFolders lets Metro read files outside mobile/
// - packages imported from shared files resolve from mobile/node_modules (one React, one zustand)
// - inside shared files, the web alias `@/x` means the repo root; in app code it means ./src
const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const projectRoot = __dirname
const repoRoot = path.resolve(projectRoot, '..')
const config = getDefaultConfig(projectRoot)

config.watchFolders = [path.join(repoRoot, 'lib'), path.join(repoRoot, 'data'), path.join(repoRoot, 'public', 'data')]
config.resolver.nodeModulesPaths = [path.join(projectRoot, 'node_modules')]
for (const ext of ['db', 'wasm']) if (!config.resolver.assetExts.includes(ext)) config.resolver.assetExts.push(ext)

const isShared = (file) => !!file && !path.resolve(file).startsWith(projectRoot + path.sep)
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@shared/')) {
    return context.resolveRequest(context, path.join(repoRoot, moduleName.slice('@shared/'.length)), platform)
  }
  if (moduleName.startsWith('@/') && isShared(context.originModulePath)) {
    return context.resolveRequest(context, path.join(repoRoot, moduleName.slice(2)), platform)
  }
  if (moduleName === 'server-only') throw new Error(`server-only module imported from ${context.originModulePath}`)
  // packages imported by shared files resolve from mobile/node_modules, never the web's (one React, one zustand)
  if (isShared(context.originModulePath) && !moduleName.startsWith('.') && !path.isAbsolute(moduleName)) {
    return context.resolveRequest({ ...context, originModulePath: path.join(projectRoot, 'index.ts') }, moduleName, platform)
  }
  return context.resolveRequest(context, moduleName, platform)
}

// expo-sqlite on web needs SharedArrayBuffer → cross-origin isolation in dev
const enhance = config.server.enhanceMiddleware
config.server.enhanceMiddleware = (middleware, server) => {
  const m = enhance ? enhance(middleware, server) : middleware
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
    return m(req, res, next)
  }
}

module.exports = config
