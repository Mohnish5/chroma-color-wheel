import { useLayoutEffect, useRef } from 'react'
import { ArrowRight, Moon, Sun } from 'lucide-react'
import { fromHex, hex } from '../../color/color'
import { simulate } from '../../color/toolColors'
import { colorCode, type CopyFormat } from '../../color/readouts'
import { CopyColor } from '../CopyColor'
import { Tooltips } from '../Tooltips'
import type { SavedPalette } from '../savedPalettes'
import { ImageColors } from './ImageColors'
import { ContrastChecker, DesignPreviews, Distribution, VisionSimulation } from './PaletteTools'
import { Theory } from './Theory'
import { tools, type ToolId, type ToolRoute } from './routes'
import { ToolLink } from './ToolLink'
import './tools.css'

const example = ['#e9e2cf', '#21444d', '#b94732', '#b59246', '#174b9b']
const demoImage = import.meta.env.BASE_URL + 'studio-still-life.jpg'

function Specimen({ id }: { id: ToolId }) {
  switch (id) {
    case 'image':
      return <div className="specimen-photo"><img src={demoImage} alt="" /><div className="specimen-stripe">
        {['#e6c5a4', '#020356', '#f97b40', '#928b61', '#1b173a'].map((color) => <i key={color} style={{ background: color }} />)}
      </div></div>
    case 'contrast':
      return <div className="specimen-pair specimen-contrast">
        <div><strong>Aa</strong><span>Readable</span></div><div><strong>Aa</strong><span>Low contrast</span></div>
      </div>
    case 'vision':
      return <div className="specimen-vision">
        {[false, true].map((adapted) => <div key={String(adapted)}><span>{adapted ? 'Deuteranopia' : 'Original'}</span>
          <div className="specimen-stripe">{['#af4d39', '#558150', '#1f5c83', '#dbab4b'].map((color) =>
            <i key={color} style={{ background: adapted ? hex(simulate(fromHex(color), 'Deuteranopia')) : color }} />)}</div>
        </div>)}
      </div>
    case 'distribution':
      return <div className="specimen-stripe specimen-distribution">
        <i>60</i><i>30</i><i>10</i>
      </div>
    case 'preview':
      return <div className="specimen-print"><div><span>Studio series</span><strong>Pressure<br />&amp; paper</strong><i /></div></div>
    case 'theory':
      return <div className="specimen-pair specimen-theory">
        <div><i /></div><div><i /></div>
      </div>
  }
}

type Props = {
  route: ToolRoute
  theme: string
  toggleTheme: () => void
  live: string[]
  working?: SavedPalette
  palettes: SavedPalette[]
  source: string
  setSource: (source: string) => void
  format: CopyFormat
  addColors: (id: string, colors: string[]) => void
  setKey: (color: string) => void
}

export default function ColorTools({ route, theme, toggleTheme, live, working, palettes, source, setSource, format, addColors, setKey }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const index = useRef<HTMLElement>(null)
  const tool = tools.find(({ id }) => id === route)
  useLayoutEffect(() => {
    const previousTitle = document.title
    document.title = (tool?.title ?? 'Color tools') + ' · Chroma'
    heading.current?.focus({ preventScroll: true })
    const current = index.current?.querySelector('[aria-current]')
    if (index.current && current && index.current.scrollWidth > index.current.clientWidth) {
      const item = current.getBoundingClientRect()
      const rail = index.current.getBoundingClientRect()
      index.current.scrollBy({ left: item.left - rail.left + (item.width - rail.width) / 2 })
    }
    return () => { document.title = previousTitle }
  }, [tool])

  const saved = palettes.find(({ id }) => source === 'saved:' + id)
  const activeSource = saved ? source : ['example', 'working', 'live'].includes(source) ? source : 'working'
  const colors = saved?.colors.map(({ hex }) => hex) ??
    (activeSource === 'example' ? example : activeSource === 'working' && working ? working.colors.map(({ hex }) => hex) : live)
  const palette = colors.length ? colors : example

  return <div className="tools-shell">
    <header className="tools-bar">
      <div className="tools-bar-inner">
        <nav aria-label="Main navigation">
          <span className="tools-brand">Chroma</span>
          <ToolLink href="/">Wheel</ToolLink>
          <ToolLink href="/tools" aria-current={tool ? 'location' : 'page'}>Tools</ToolLink>
        </nav>
        <button className="icon-button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
          data-tooltip={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}>
          {theme === 'dark' ? <Sun /> : <Moon />}
        </button>
      </div>
    </header>
    <main className="tools-main">
      <div className="tools-intro">
        <h1 ref={heading} tabIndex={-1}>{tool?.title ?? 'Color tools'}</h1>
        <p>{tool?.description ?? 'Sample a reference, test a palette, or see how it behaves in a composition.'}</p>
      </div>
      {tool ? <>
        <nav ref={index} className="tools-index" aria-label="Color tools">
          {tools.map(({ id, title }) => <ToolLink key={id} href={'/tools/' + id} aria-current={id === route ? 'page' : undefined}>{title}</ToolLink>)}
        </nav>
        <div className="tools-workbench">
          <section className="tool-main" key={route} aria-label={tool.title + ' workspace'}>
            {route === 'image' && <ImageColors demo={demoImage} palettes={palettes} addColors={addColors} setKey={setKey} />}
            {route === 'contrast' && <ContrastChecker palette={palette} />}
            {route === 'vision' && <VisionSimulation palette={palette} />}
            {route === 'distribution' && <Distribution palette={palette} />}
            {route === 'preview' && <DesignPreviews palette={palette} />}
            {route === 'theory' && <Theory />}
          </section>
          <aside className="tools-palette" aria-label="Shared palette">
            <label className="field"><strong>Palette source</strong>
              <select aria-label="Palette source" value={activeSource} onChange={(event) => setSource(event.target.value)}>
                <option value="working">Working palette</option>
                <option value="live">Current wheel colors</option>
                <option value="example">Studio example</option>
                {palettes.map(({ id, name }) => <option key={id} value={'saved:' + id}>{name}</option>)}
              </select>
            </label>
            {!colors.length && <p className="note">This palette is empty. Showing studio example colors.</p>}
            <div className="tool-palette-list">
              {palette.map((color, index) => <div key={index}>
                <i className="tool-chip" style={{ backgroundColor: color }} />
                <code dir="ltr">{color}</code>
                <CopyColor value={colorCode(color, format)} label={'Copy palette color ' + (index + 1) + ' ' + format} />
              </div>)}
            </div>
            <CopyColor text={'Copy palette · ' + format} label="Copy tools palette" value={palette.map((color) => colorCode(color, format)).join('\n')} />
          </aside>
        </div>
      </> : <div className="tools-directory">
        {tools.map(({ id, title, description }) => <ToolLink key={id} href={'/tools/' + id}
          className="tools-entry" data-tool={id} aria-labelledby={'tool-' + id}>
          <div className="tool-specimen" aria-hidden="true"><Specimen id={id} /></div>
          <div className="tool-caption"><div><h2 id={'tool-' + id}>{title}</h2><p>{description}</p></div><ArrowRight /></div>
        </ToolLink>)}
      </div>}
    </main>
    <Tooltips />
  </div>
}
