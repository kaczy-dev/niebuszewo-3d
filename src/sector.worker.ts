import {paintSector} from './sectorPaint'
const images=paintSector(size=>new OffscreenCanvas(size,size))
self.postMessage(images,{transfer:images.map(image=>image.data.buffer)})
