import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  return (await Promise.all(entries.map((entry) => entry.isDirectory()
    ? listFiles(resolve(directory, entry.name)) : [resolve(directory, entry.name)]))).flat()
}

export function offline() {
  let outDir
  return {
    name: 'chroma-offline',
    apply: 'build',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    async closeBundle() {
      const files = (await listFiles(outDir)).filter((file) => !/[/\\]sw\.js$/.test(file)).sort()
      const paths = files.map((file) => relative(outDir, file).replaceAll('\\', '/'))
      const template = await readFile(new URL('./worker.js', import.meta.url), 'utf8')
      const hash = createHash('sha256').update(template)
      for (const [i, file] of files.entries()) hash.update(paths[i]).update(await readFile(file))
      await writeFile(resolve(outDir, 'sw.js'),
        'const version = ' + JSON.stringify(hash.digest('hex').slice(0, 16)) +
        '\nconst files = ' + JSON.stringify(paths) + '\n' + template)
    },
  }
}
