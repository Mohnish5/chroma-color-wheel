import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map((entry) => entry.isDirectory()
    ? listFiles(resolve(directory, entry.name)) : [resolve(directory, entry.name)]))).flat()
}

export function offline() {
  let outDir, publicDir
  return {
    name: 'chroma-offline',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      publicDir = config.build.copyPublicDir && config.publicDir
    },
    async writeBundle(_options, bundle) {
      const publicAssets = publicDir
        ? (await listFiles(publicDir)).map((file) => relative(publicDir, file).replaceAll('\\', '/'))
        : []
      const paths = [...new Set([...Object.keys(bundle), ...publicAssets])]
        .filter((path) => !path.split('/').some((part) => part.startsWith('.')) &&
          !/^(?:_headers|_redirects|wrangler\.(?:toml|jsonc?)|sw\.js|index\.html)$/.test(path))
        .sort()
      const html = await readFile(resolve(outDir, 'index.html'), 'utf8')
      const template = await readFile(new URL('./worker.js', import.meta.url), 'utf8')
      const hash = createHash('sha256').update(template).update(html)
      for (const path of paths) hash.update(path).update(await readFile(resolve(outDir, path)))
      await writeFile(resolve(outDir, 'sw.js'),
        'const version = ' + JSON.stringify(hash.digest('hex').slice(0, 16)) +
        '\nconst files = ' + JSON.stringify(paths) +
        '\nconst shellHtml = ' + JSON.stringify(html) + '\n' + template)
    },
  }
}
