import { Disclosure } from '../layout'
import type { SavedPalette } from '../savedPalettes'
import { ImageColors } from './ImageColors'
import { ContrastChecker, DesignPreviews, Distribution, VisionSimulation } from './PaletteTools'
import { Theory } from './Theory'
import './tools.css'

export default function ColorTools({ palette, palettes, addColors, setKey }: {
  palette: string[]
  palettes: SavedPalette[]
  addColors: (id: string, colors: string[]) => void
  setKey: (color: string) => void
}) {
  return <div className="color-tools">
    <Disclosure section="imageTools" label="Image colors">
      <ImageColors palettes={palettes} addColors={addColors} setKey={setKey} />
    </Disclosure>
    <Disclosure section="contrastTools" label="Contrast checker"><ContrastChecker palette={palette} /></Disclosure>
    <Disclosure section="visionTools" label="Color vision simulation"><VisionSimulation palette={palette} /></Disclosure>
    <Disclosure section="distributionTools" label="60–30–10 composition"><Distribution palette={palette} /></Disclosure>
    <Disclosure section="designTools" label="Design previews"><DesignPreviews palette={palette} /></Disclosure>
    <Disclosure section="theoryTools" label="Color theory"><Theory /></Disclosure>
  </div>
}
