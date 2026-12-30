import * as THREE from 'three';
import {
  DEFAULT_OPERATOR_ID,
  type MapMaterialId,
  type OperatorId,
  type TeamId,
} from '@breakshooter/shared';
import type { VisualStyle } from './settings.ts';

let activeStylizedLegacyContext: {
  materialId: MapMaterialId;
  targetSize: number;
  maxAnisotropy: number;
} | null = null;

function applyStylizedLegacyDetailPass(
  ctx: CanvasRenderingContext2D,
  materialId: MapMaterialId,
  size: number
): void {
  // Şeffaf tel örgü: saydam arka planı koru, yalnızca tel kesişimlerinde keskin parlama ekle
  if (materialId === 'port_fence_chainlink') {
    for (let y = 4; y < size - 2; y += 12) {
      for (let x = 4; x < size - 2; x += 12) {
        px(ctx, x, y, 1, 1, '#CFD9E3');
      }
    }
    return;
  }

  // İnce kenar pahı ve yüzey mikro-doku katmanı (64×64 stilize okunurluk)
  const seed = materialId.length * 19 + materialId.charCodeAt(0);
  for (let y = 1; y < size - 1; y += 4) {
    for (let x = 1; x < size - 1; x += 4) {
      const r = hash2(x, y, seed);
      if (r > 0.89) {
        px(ctx, x, y, 1, 1, 'rgba(255, 252, 244, 0.14)');
      } else if (r < 0.11) {
        px(ctx, x, y, 1, 1, 'rgba(18, 22, 28, 0.14)');
      }
    }
  }
  // Üst ışık pahı ve alt temas gölgesi (1px)
  px(ctx, 0, 0, size, 1, 'rgba(255, 252, 244, 0.12)');
  px(ctx, 0, size - 1, size, 1, 'rgba(15, 19, 25, 0.16)');
}

function configurePixelTexture(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
  if (activeStylizedLegacyContext) {
    const rawCtx = canvas.getContext('2d');
    if (rawCtx) {
      applyStylizedLegacyDetailPass(
        rawCtx,
        activeStylizedLegacyContext.materialId,
        activeStylizedLegacyContext.targetSize
      );
    }
    return configureStylizedTexture(
      canvas,
      repeat,
      activeStylizedLegacyContext.maxAnisotropy
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function configureStylizedTexture(
  canvas: HTMLCanvasElement,
  repeat = true,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.max(1, Math.min(4, maxAnisotropy));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const targetSize = activeStylizedLegacyContext ? activeStylizedLegacyContext.targetSize : size;
  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const scale = targetSize / size;
  return [canvas, scale === 1 ? ctx : createScaledContext(ctx, scale)];
}

function createScaledContext(
  ctx: CanvasRenderingContext2D,
  scale: number
): CanvasRenderingContext2D {
  if (scale === 1) return ctx;
  return {
    get imageSmoothingEnabled() {
      return ctx.imageSmoothingEnabled;
    },
    set imageSmoothingEnabled(v: boolean) {
      ctx.imageSmoothingEnabled = v;
    },
    get fillStyle() {
      return ctx.fillStyle;
    },
    set fillStyle(v: string | CanvasGradient | CanvasPattern) {
      ctx.fillStyle = v;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    },
    clearRect(x: number, y: number, w: number, h: number) {
      ctx.clearRect(x * scale, y * scale, w * scale, h * scale);
    },
  } as unknown as CanvasRenderingContext2D;
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Deterministik piksel gürültüsü (her açılışta aynı temiz doku) */
function hash2(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function isDesertMaterial(materialId: MapMaterialId): boolean {
  return materialId.startsWith('desert_');
}

function isSnowMaterial(materialId: MapMaterialId): boolean {
  return materialId.startsWith('snow_');
}

export interface SnowMaterialSurfaceProps {
  roughness: number;
  metalness: number;
}

/** SNOW_BASE_SPEC_V1_6_0.md §2 — 14 snow_* materyalinin PBR pürüzlülük/metallik değerleri */
export const SNOW_MATERIAL_SURFACE_PROPS: Readonly<
  Record<string, SnowMaterialSurfaceProps>
> = {
  snow_ground: { roughness: 0.92, metalness: 0.0 },
  snow_asphalt_road: { roughness: 0.88, metalness: 0.04 },
  snow_concrete_wall: { roughness: 0.86, metalness: 0.04 },
  snow_bunker_floor: { roughness: 0.84, metalness: 0.06 },
  snow_bunker_wall: { roughness: 0.85, metalness: 0.05 },
  snow_steel_truss: { roughness: 0.56, metalness: 0.42 },
  snow_catwalk_grate: { roughness: 0.58, metalness: 0.38 },
  snow_ramp_tread: { roughness: 0.72, metalness: 0.24 },
  snow_container_navy: { roughness: 0.68, metalness: 0.26 },
  snow_container_red: { roughness: 0.70, metalness: 0.24 },
  snow_wood_crate: { roughness: 0.86, metalness: 0.05 },
  snow_sandbag: { roughness: 0.94, metalness: 0.0 },
  snow_spawn_red: { roughness: 0.64, metalness: 0.22 },
  snow_spawn_blue: { roughness: 0.64, metalness: 0.22 },
};

export function getSnowMaterialSurfaceProps(
  materialId: MapMaterialId
): SnowMaterialSurfaceProps | null {
  return SNOW_MATERIAL_SURFACE_PROPS[materialId] ?? null;
}

/**
 * SNOW_BASE_SPEC_V1_6_0.md §2 — 14 yeni KARLI ASKERİ ÜS materyali:
 * - `stylized`: hero zemin/duvar materyalleri (`snow_ground`, `snow_asphalt_road`,
 *   `snow_concrete_wall`, `snow_bunker_wall`) `128×128`, diğer 10 materyal `64×64`
 * - `classic`: tamamı `32×32` piksel-art
 */
function generateSnowTexture(
  materialId: MapMaterialId,
  style: VisualStyle,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const isStylized = style === 'stylized';
  const isHero =
    materialId === 'snow_ground' ||
    materialId === 'snow_asphalt_road' ||
    materialId === 'snow_concrete_wall' ||
    materialId === 'snow_bunker_wall';
  const size = isStylized ? (isHero ? 128 : 64) : 32;
  const s = size / 32;
  const [c, ctx] = createCanvas(size);
  const f = (x: number, y: number, w: number, h: number, color: string) =>
    px(
      ctx,
      Math.round(x * s),
      Math.round(y * s),
      Math.max(1, Math.round(w * s)),
      Math.max(1, Math.round(h * s)),
      color
    );

  switch (materialId) {
    case 'snow_ground': {
      // Rüzgârla sürüklenmiş arktik kar örtüsü; diyagonal yumuşak buz-mavi kar dalgaları
      px(ctx, 0, 0, size, size, '#DCE5F0');
      const step = isStylized ? 2 : 2;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const drift = Math.sin(((x + y * 0.7) / size) * Math.PI * 4) * 0.5 + 0.5;
          const r = hash2(x, y, 1601);
          if (drift > 0.74 || r > 0.84) {
            px(ctx, x, y, step, step, '#EDF3FA');
          } else if (drift < 0.22 && r < 0.55) {
            px(ctx, x, y, step, step, '#C4D2E2');
          } else if (r < 0.11) {
            px(ctx, x, y, step, step, '#B2C2D4');
          }
        }
      }
      // Hafif bot / teker izi gölge kırıkları
      f(4, 7, 5, 1.5, '#C4D2E2');
      f(17, 19, 6, 1.5, '#B2C2D4');
      f(22, 10, 4, 1, '#C4D2E2');
      f(9, 25, 5, 1.5, '#C4D2E2');
      break;
    }

    case 'snow_asphalt_road': {
      // Kardan temizlenmiş soğuk koyu asfalt; granül taş, ince çatlak ve kenar kar serpintisi
      px(ctx, 0, 0, size, size, '#39414C');
      const step = 2;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const r = hash2(x, y, 1602);
          if (r > 0.82) px(ctx, x, y, step, step, '#4A5462');
          else if (r < 0.17) px(ctx, x, y, step, step, '#2A313A');
        }
      }
      // İnce çatlak çizgileri
      f(6, 5, 9, 0.75, '#2A313A');
      f(14, 5, 1, 6, '#2A313A');
      f(19, 20, 8, 0.75, '#2A313A');
      f(4, 24, 6, 0.75, '#2A313A');
      // Kenarlarda hafif buzlu kar serpintisi (#C8D4E2)
      for (let x = 0; x < size; x += 2) {
        const rTop = hash2(x, 1, 1603);
        const rBot = hash2(x, 29, 1604);
        if (rTop > 0.62) {
          px(ctx, x, 0, 2, Math.max(1, Math.round(rTop * 2.5 * s)), '#C8D4E2');
        }
        if (rBot > 0.66) {
          const h = Math.max(1, Math.round(rBot * 2.2 * s));
          px(ctx, x, size - h, 2, h, '#C8D4E2');
        }
      }
      break;
    }

    case 'snow_concrete_wall': {
      // Prefabrik askeri üs çevre betonu; dikey panel derzleri, alt ıslak şerit, üst don/kar birikimi
      px(ctx, 0, 0, size, size, '#747E8A');
      const step = 2;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const r = hash2(x, y, 1605);
          if (r > 0.84) px(ctx, x, y, step, step, '#8B95A1');
          else if (r < 0.16) px(ctx, x, y, step, step, '#5B6470');
        }
      }
      // Dikey panel derzleri ve ışık kenarı
      for (const pxCol of [0, 16]) {
        f(pxCol, 0, 1, 32, '#5B6470');
        f(pxCol + 1, 0, 1, 32, '#8B95A1');
      }
      // Yatay panel bağlantı derzi
      f(0, 15, 32, 1, '#5B6470');
      f(0, 16, 32, 0.75, '#8B95A1');
      // Alt ıslak koyulaşma şeridi
      f(0, 26, 32, 6, '#5B6470');
      f(0, 29, 32, 3, '#4B535E');
      // Üst kenarda ince don/kar birikimi (2–3px ölçekli)
      f(0, 0, 32, 2.5, '#CAD6E4');
      f(0, 0, 32, 1, '#E2ECF7');
      for (let x = 0; x < 32; x += 2) {
        if (hash2(x, 3, 1606) > 0.52) {
          f(x, 2.5, 2, 1, '#CAD6E4');
        }
      }
      break;
    }

    case 'snow_bunker_floor': {
      // Sığınak içi ağır dökme beton döşeme; 2×2 genleşme derz ızgarası, mat aşınma
      px(ctx, 0, 0, size, size, '#525B66');
      const step = 2;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const r = hash2(x, y, 1607);
          if (r > 0.82) px(ctx, x, y, step, step, '#626C78');
          else if (r < 0.16) px(ctx, x, y, step, step, '#404852');
          else if (r > 0.48 && r < 0.52) px(ctx, x, y, step, step, '#7B8591');
        }
      }
      // 2×2 genleşme derz ızgarası
      f(0, 0, 32, 1, '#404852');
      f(0, 16, 32, 1, '#404852');
      f(0, 0, 1, 32, '#404852');
      f(16, 0, 1, 32, '#404852');
      f(1, 1, 14, 0.75, '#626C78');
      f(17, 17, 14, 0.75, '#626C78');
      // Köşe kiri
      f(1, 1, 3, 3, '#404852');
      f(17, 1, 3, 3, '#404852');
      f(1, 17, 3, 3, '#404852');
      f(17, 17, 3, 3, '#404852');
      break;
    }

    case 'snow_bunker_wall': {
      // Ağır brutalist askeri sığınak betonu; yatay kalıp izleri, tie-holes, kalın su basman
      px(ctx, 0, 0, size, size, '#646E7A');
      const step = 2;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const r = hash2(x, y, 1608);
          if (r > 0.84) px(ctx, x, y, step, step, '#798490');
          else if (r < 0.16) px(ctx, x, y, step, step, '#4D5661');
        }
      }
      // Yatay kalıp izleri
      for (const yRow of [0, 8, 16, 24]) {
        f(0, yRow, 32, 0.75, '#4D5661');
        f(0, yRow + 0.75, 32, 0.75, '#798490');
      }
      // Düzenli gergi deliği noktaları (tie-holes)
      for (const ty of [4, 12, 20]) {
        for (const tx of [4, 12, 20, 28]) {
          f(tx, ty, 1.2, 1.2, '#3B434D');
        }
      }
      // Üst hafif korniş + kalın alt su basman şeridi
      f(0, 0, 32, 2, '#798490');
      f(0, 26, 32, 6, '#4D5661');
      f(0, 26, 32, 1, '#3B434D');
      f(0, 30, 32, 2, '#3B434D');
      break;
    }

    case 'snow_steel_truss': {
      // Koyu antrasit-çelik köprü/kule kirişi; perçinli flanş şeritleri, kaynak vurgusu, kırağı
      px(ctx, 0, 0, size, size, '#37424F');
      // Yatay ve dikey flanş çerçeveleri
      f(0, 0, 32, 4, '#262F3A');
      f(0, 28, 32, 4, '#262F3A');
      f(0, 4, 32, 1.5, '#6A7888');
      f(0, 26.5, 32, 1.5, '#4B5868');
      f(0, 0, 3, 32, '#262F3A');
      f(29, 0, 3, 32, '#262F3A');
      f(3, 4, 1, 23, '#4B5868');
      // Orta kaynak kirişi & perçin sırası
      f(0, 15, 32, 2, '#262F3A');
      f(0, 17, 32, 1, '#4B5868');
      for (let rx = 4; rx < 30; rx += 4) {
        f(rx, 1.5, 1.2, 1.2, '#6A7888');
        f(rx, 29.2, 1.2, 1.2, '#6A7888');
        f(rx, 15.4, 1.2, 1.2, '#6A7888');
      }
      // Hafif kırağı parlaması
      for (let y = 5; y < 26; y += 3) {
        for (let x = 4; x < 28; x += 4) {
          if (hash2(x, y, 1609) > 0.85) {
            f(x, y, 1.5, 1, '#6A7888');
          }
        }
      }
      break;
    }

    case 'snow_catwalk_grate': {
      // Çelik ızgara yürüme tabliyesi; düzenli elmas/kare kabartma ızgara + yan güvenlik şeridi
      px(ctx, 0, 0, size, size, '#252C34');
      // Izgara kafesi
      for (let y = 0; y < 32; y += 4) {
        f(0, y, 32, 1.5, '#485360');
        f(0, y, 32, 0.75, '#627080');
      }
      for (let x = 0; x < 32; x += 4) {
        f(x, 0, 1.5, 32, '#485360');
        f(x, 0, 0.75, 32, '#627080');
      }
      // Kesişim elmas/kare kabartma parlamaları
      for (let y = 0; y < 32; y += 4) {
        for (let x = 0; x < 32; x += 4) {
          f(x, y, 1, 1, '#8A99AA');
        }
      }
      // İki kenarda yan güvenlik şeridi
      f(0, 0, 32, 2, '#627080');
      f(0, 30, 32, 2, '#627080');
      f(0, 2, 32, 0.75, '#8A99AA');
      break;
    }

    case 'snow_ramp_tread': {
      // Kaymaz tırtıklı metal/beton rampa basamağı; üst uçta ince sarı-gri uyarı kenar bandı
      px(ctx, 0, 0, size, size, '#505A66');
      // Üst kenar uyarı/aşınma bandı (v=1 üst -> y: 0..6)
      f(0, 0, 32, 5, '#6B7684');
      for (let x = 0; x < 32; x += 6) {
        f(x, 1, 3.5, 3, '#D69E2E');
      }
      f(0, 5, 32, 1.5, '#303842');
      // Kaymaz tırtıklı basamak çizgileri
      for (let y = 8; y < 24; y += 4) {
        f(2, y, 28, 1.2, '#6B7684');
        f(2, y + 1.2, 28, 1, '#303842');
      }
      // Alın yüzeyi koyu gölge
      f(0, 25, 32, 7, '#303842');
      f(0, 25, 32, 1, '#414B56');
      break;
    }

    case 'snow_container_navy':
    case 'snow_container_red': {
      const isNavy = materialId === 'snow_container_navy';
      const base = isNavy ? '#2B415A' : '#8F3D39';
      const light = isNavy ? '#3A5574' : '#A94E49';
      const dark = isNavy ? '#1E2F42' : '#6B2A27';
      const frost = isNavy ? '#BAC9D9' : '#C4D0DC';
      const rust = isNavy ? '#6C4330' : '#582522';
      px(ctx, 0, 0, size, size, base);
      // Dikey trapez oluk gölgeleri
      for (let x = 0; x < 32; x += 4) {
        f(x, 3, 1, 26, dark);
        f(x + 2, 3, 1, 26, light);
      }
      // Üst & alt yapısal çerçeve + dikey kilit çubukları
      f(0, 0, 32, 3, dark);
      f(0, 29, 32, 3, dark);
      f(3, 2, 1.2, 28, '#526070');
      f(27.8, 2, 1.2, 28, '#526070');
      // Üst köşe/kenar kar birikintisi & kırağı izi
      f(0, 0, 32, 1.6, frost);
      for (let x = 0; x < 32; x += 3) {
        if (hash2(x, 2, isNavy ? 1611 : 1612) > 0.45) {
          f(x, 1.5, 2.5, 1.2, frost);
        }
      }
      // Hafif pas / boya dökülmesi noktaları
      for (let y = 6; y < 27; y += 3) {
        for (let x = 2; x < 30; x += 3) {
          if (hash2(x, y, isNavy ? 1613 : 1614) > 0.89) {
            f(x, y, 1.8, 1.2, rust);
          }
        }
      }
      // Soluk seri numarası şablonu
      f(14, 7, 10, 3.5, dark);
      f(15.5, 8, 7, 1.5, frost);
      break;
    }

    case 'snow_wood_crate': {
      // Askeri mühimmat ahşap sandığı; çapraz çıta, yatay damarlar, koyu metal köşe kelepçeleri
      px(ctx, 0, 0, size, size, '#8A6A46');
      for (let y = 4; y < 28; y += 6) {
        f(3, y, 26, 1, '#4B3926');
        f(3, y + 1, 26, 1.2, '#A28058');
      }
      // Çapraz çıta çerçevesi
      for (let i = 4; i < 27; i += 1) {
        f(i, i, 3, 2, '#664D32');
        f(i, i + 2, 2.2, 0.9, '#4B3926');
      }
      // Dış ahşap çerçeve
      f(0, 0, 32, 3.5, '#664D32');
      f(0, 28.5, 32, 3.5, '#664D32');
      f(0, 0, 3.5, 32, '#664D32');
      f(28.5, 0, 3.5, 32, '#664D32');
      f(0, 0, 32, 1, '#A28058');
      f(3.5, 3.5, 25, 0.8, '#4B3926');
      f(3.5, 28, 25, 0.8, '#4B3926');
      // Koyu metal köşe kelepçeleri
      for (const [cx, cy] of [[0, 0], [28, 0], [0, 28], [28, 28]] as const) {
        f(cx, cy, 4, 4, '#2F3640');
        f(cx + 1, cy + 1, 1.5, 1.5, '#5B6675');
      }
      // Hafif mühimmat stencil izi
      f(17, 7, 8, 3, '#4B3926');
      f(18, 8, 6, 1, '#A28058');
      break;
    }

    case 'snow_sandbag': {
      // Üst üste dizili şaşırtmalı çuval kum torbaları + üst sırada ince kar tozu
      px(ctx, 0, 0, size, size, '#847862');
      const rows = 4;
      const bagH = size / rows;
      const bagW = size / 2;
      for (let r = 0; r < rows; r += 1) {
        const y0 = Math.round(r * bagH);
        const shift = (r % 2) * (bagW * 0.5);
        for (let cIdx = -1; cIdx <= 2; cIdx += 1) {
          const x0 = Math.round(cIdx * bagW + shift);
          const pad = isStylized ? 2 : 1;
          const bw = Math.round(bagW) - pad * 2;
          const bh = Math.round(bagH) - pad;
          px(ctx, x0 + pad, y0 + 1, bw, bh, '#A89B82');
          px(
            ctx,
            x0 + pad + 1,
            y0 + 1,
            Math.max(1, bw - 2),
            Math.max(1, Math.round(bh * 0.28)),
            r === 0 ? '#D4DFEA' : '#BDB198'
          );
          px(
            ctx,
            x0 + pad,
            y0 + bh - Math.max(1, Math.round(bh * 0.25)),
            bw,
            Math.max(1, Math.round(bh * 0.25)),
            '#847862'
          );
          px(ctx, x0 + pad + 1, y0 + 2, 1, Math.max(1, bh - 2), '#6E6450');
          px(ctx, x0 + pad + bw - 2, y0 + 2, 1, Math.max(1, bh - 2), '#6E6450');
        }
      }
      break;
    }

    case 'snow_spawn_red':
    case 'snow_spawn_blue': {
      const isRed = materialId === 'snow_spawn_red';
      const plate = isRed ? '#5B383B' : '#2D4058';
      const band = isRed ? '#DC3C36' : '#2F7CF6';
      const bright = isRed ? '#FF6B63' : '#6FB1FF';
      const dark = isRed ? '#352325' : '#1D2A3B';
      // Koyu metalik zırh plakası
      px(ctx, 0, 0, size, size, plate);
      // Dikey zırh kapısı panel dikişleri
      f(0, 0, 2, 32, dark);
      f(15.5, 0, 1, 32, dark);
      f(30, 0, 2, 32, dark);
      f(0, 0, 32, 2.5, dark);
      f(0, 28, 32, 4, dark);
      // Yatay parlak takım güvenlik şeridi
      f(0, 6, 32, 1, dark);
      f(0, 7, 32, 7, band);
      f(0, 7, 32, 1.5, bright);
      f(0, 14, 32, 1, dark);
      // Uyarı diyagonalleri (alt bant)
      for (let y = 21; y < 26; y += 1) {
        for (let x = 2; x < 30; x += 1) {
          const stripe = ((x + y) >> 2) % 2 === 0;
          f(x, y, 1, 1, stripe ? band : dark);
        }
      }
      // Perçin noktaları
      for (const rx of [4, 12, 20, 28]) {
        f(rx, 3.5, 1.2, 1.2, bright);
        f(rx, 17, 1.2, 1.2, bright);
      }
      break;
    }

    default:
      px(ctx, 0, 0, size, size, '#DCE5F0');
      break;
  }

  return isStylized
    ? configureStylizedTexture(c, true, maxAnisotropy)
    : configurePixelTexture(c, true);
}

/**
 * DESERT_MAP_SPEC.md §9.1 — 13 yeni ÇÖL KARAKOLU materyali:
 * - `stylized`: hero taş/zemin `128×128`, yapısal materyaller `64×64`
 * - `classic`: tamamı `32×32` piksel-art
 */
function generateDesertTexture(
  materialId: MapMaterialId,
  style: VisualStyle,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const isStylized = style === 'stylized';
  const size = isStylized
    ? materialId === 'desert_sand_cobble' || materialId === 'desert_sandstone_wall'
      ? 128
      : 64
    : 32;
  const s = size / 32; // temel 32 birimden hedef çözünürlüğe ölçek (1, 2 veya 4)
  const [c, ctx] = createCanvas(size);
  const f = (x: number, y: number, w: number, h: number, color: string) =>
    px(ctx, Math.round(x * s), Math.round(y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), color);

  switch (materialId) {
    case 'desert_sand_cobble': {
      // Sıcak altın çöl kumu + kısmen kumla örtülü taş parke blokları
      px(ctx, 0, 0, size, size, '#DFC394');
      // Rüzgar dalgası ve ince kum tanesi gradyanları
      const grainStep = isStylized ? 2 : 2;
      for (let y = 0; y < size; y += grainStep) {
        const wave = Math.sin((y / size) * Math.PI * 6) * 0.5 + 0.5;
        for (let x = 0; x < size; x += grainStep) {
          const r = hash2(x, y, 701);
          if (r > 0.78) px(ctx, x, y, grainStep, grainStep, '#E6CE9F');
          else if (r < 0.17) px(ctx, x, y, grainStep, grainStep, '#D2B27F');
          else if (wave > 0.76 && r > 0.45 && r < 0.62) {
            px(ctx, x, y, grainStep, Math.max(1, grainStep - 1), '#C19E6B');
          }
        }
      }
      // Düzensiz taş parke blokları (bazıları kum altında kalmış gibi kısmi)
      const rows = isStylized ? 8 : 4;
      const cols = isStylized ? 8 : 4;
      const cellH = size / rows;
      const cellW = size / cols;
      for (let row = 0; row < rows; row += 1) {
        const offsetX = (row % 2) * (cellW * 0.5);
        for (let col = -1; col <= cols; col += 1) {
          const hVal = hash2(col + 17, row + 31, 702);
          if (hVal < 0.34) continue; // kumla örtülü alan
          const bx = Math.round(col * cellW + offsetX + 1);
          const by = Math.round(row * cellH + 1);
          const bw = Math.max(2, Math.round(cellW - (isStylized ? 3 : 2)));
          const bh = Math.max(2, Math.round(cellH - (isStylized ? 3 : 2)));
          const stoneTone = hVal > 0.7 ? '#CBB99C' : '#B8A487';
          // Derz gölgesi
          px(ctx, bx - 1, by - 1, bw + 2, bh + 2, '#9B866B');
          px(ctx, bx, by, bw, bh, stoneTone);
          // Üst-sol hafif güneş parlaması + sağ-alt pah gölgesi
          px(ctx, bx, by, bw, 1, '#D8C7AB');
          px(ctx, bx, by, 1, bh, '#D8C7AB');
          px(ctx, bx, by + bh - 1, bw, 1, '#A69072');
          // Kısmi kum sürüklenmesi
          if (hVal < 0.52) {
            px(ctx, bx + Math.floor(bw * 0.45), by + Math.floor(bh * 0.5), Math.ceil(bw * 0.55), Math.ceil(bh * 0.5), '#D2B27F');
          }
        }
      }
      break;
    }

    case 'desert_sandstone_wall': {
      // Üst %70 sıcak çöl sıvası, alt %30 kaba kesme kumtaşı blokları
      px(ctx, 0, 0, size, size, '#DEC49C');
      const plasterH = Math.round(size * 0.7);
      const step = isStylized ? 2 : 2;
      for (let y = 0; y < plasterH; y += step) {
        for (let x = 0; x < size; x += step) {
          const r = hash2(x, y, 711);
          if (r > 0.84) px(ctx, x, y, step, step, '#E7D1AE');
          else if (r < 0.16) px(ctx, x, y, step, step, '#D3B68B');
          else if (r > 0.46 && r < 0.52) px(ctx, x, y, step, step, '#C7A97D');
        }
      }
      // Rüzgar aşınması ve sıcak sıva dalgaları
      f(2, 4, 8, 2, '#D3B68B');
      f(17, 8, 10, 3, '#C7A97D');
      f(7, 14, 9, 2, '#D3B68B');
      f(21, 17, 7, 2, '#C7A97D');
      // Üst ince taş korniş bandı
      f(0, 0, 32, 1.5, '#EAD4B0');
      f(0, 1.5, 32, 0.75, '#B99B72');

      // Alt %30 kesme kumtaşı blokları + derin harç
      px(ctx, 0, plasterH, size, size - plasterH, '#947A58');
      const stoneRows = isStylized ? 4 : 2;
      const stoneCols = isStylized ? 6 : 3;
      const rowH = (size - plasterH) / stoneRows;
      const colW = size / stoneCols;
      for (let r = 0; r < stoneRows; r += 1) {
        const y0 = Math.round(plasterH + r * rowH);
        const h0 = Math.max(2, Math.round(rowH) - (isStylized ? 2 : 1));
        const shift = (r % 2) * (colW * 0.5);
        for (let cIdx = -1; cIdx <= stoneCols; cIdx += 1) {
          const x0 = Math.round(cIdx * colW + shift);
          const w0 = Math.max(2, Math.round(colW) - (isStylized ? 2 : 1));
          const tone = hash2(cIdx + 9, r + 5, 712) > 0.5 ? '#CBB088' : '#B99B72';
          px(ctx, x0, y0 + 1, w0, h0, tone);
          px(ctx, x0, y0 + 1, w0, 1, '#DEC49C');
          if (isStylized) {
            px(ctx, x0, y0 + h0, w0, 1, '#A68861');
          }
        }
      }
      // Sıva-taş birleşim çizgisi
      px(ctx, 0, plasterH - 1, size, isStylized ? 2 : 1, '#B99B72');
      break;
    }

    case 'desert_fortress_wall': {
      // Ağır kale sur duvarı: iri yatay kademeli kesme taş + alt kum gradyanı
      px(ctx, 0, 0, size, size, '#8E7250');
      const rows = isStylized ? 6 : 4;
      const cols = isStylized ? 4 : 3;
      const rowH = size / rows;
      const colW = size / cols;
      for (let r = 0; r < rows; r += 1) {
        const y0 = Math.round(r * rowH);
        const bh = Math.max(2, Math.round(rowH) - (isStylized ? 2 : 1));
        const shift = (r % 2) * (colW * 0.5);
        for (let col = -1; col <= cols; col += 1) {
          const x0 = Math.round(col * colW + shift);
          const bw = Math.max(2, Math.round(colW) - (isStylized ? 2 : 1));
          const hv = hash2(col + 13, r + 7, 721);
          const tone = hv > 0.66 ? '#D4B990' : hv > 0.33 ? '#C4A57B' : '#B29166';
          px(ctx, x0 + 1, y0 + 1, bw, bh, tone);
          px(ctx, x0 + 1, y0 + 1, bw, 1, '#E2CAA3');
          px(ctx, x0 + 1, y0 + bh, bw, 1, '#A18259');
          if (isStylized && hv > 0.5) {
            px(ctx, x0 + 3, y0 + 3, Math.max(2, Math.floor(bw * 0.4)), 1, '#DFC69E');
          }
        }
      }
      // Alt kum birikinti gradyanı
      const sandBand = Math.round(size * 0.16);
      for (let y = size - sandBand; y < size; y += 1) {
        const ratio = (y - (size - sandBand)) / sandBand;
        for (let x = 0; x < size; x += 2) {
          if (hash2(x, y, 722) < ratio * 0.85) {
            px(ctx, x, y, 2, 1, '#D4B990');
          }
        }
      }
      break;
    }

    case 'desert_sandstone_trim': {
      // Oyma sütun, parapet ve köşe çerçeve taşı
      px(ctx, 0, 0, size, size, '#E4CEA7');
      for (let y = 0; y < size; y += 2) {
        for (let x = 0; x < size; x += 2) {
          const r = hash2(x, y, 731);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#EDE0C2');
          else if (r < 0.16) px(ctx, x, y, 2, 2, '#D5BC93');
        }
      }
      // Üst & alt kabartma silme şeritleri
      f(0, 0, 32, 3, '#EDE0C2');
      f(0, 3, 32, 1.5, '#AE926B');
      f(0, 4.5, 32, 1, '#D5BC93');
      f(0, 15, 32, 1, '#AE926B');
      f(0, 16, 32, 1, '#EDE0C2');
      f(0, 27, 32, 1.5, '#AE926B');
      f(0, 28.5, 32, 3.5, '#D5BC93');
      // Dikey temiz taş kesim çizgileri
      f(0, 0, 1, 32, '#AE926B');
      f(16, 0, 1, 32, '#C7AD84');
      break;
    }

    case 'desert_arch_stone': {
      // Kemer lentosu & tonoz kesme taşı + kilit taşı vurgusu
      px(ctx, 0, 0, size, size, '#967B59');
      const cols = isStylized ? 6 : 4;
      const colW = size / cols;
      const midRow = Math.round(size * 0.5);
      for (let row = 0; row < 2; row += 1) {
        const y0 = row === 0 ? 0 : midRow;
        const bh = (row === 0 ? midRow : size - midRow) - (isStylized ? 2 : 1);
        const shift = row === 1 ? colW * 0.5 : 0;
        for (let col = -1; col <= cols; col += 1) {
          const x0 = Math.round(col * colW + shift);
          const bw = Math.round(colW) - (isStylized ? 2 : 1);
          const isKeystone = row === 0 && col === Math.floor(cols / 2);
          const tone = isKeystone
            ? '#EAD5B2'
            : (col + row) % 2 === 0
              ? '#DEC59D'
              : '#C8AC83';
          px(ctx, x0 + 1, y0 + 1, bw, bh, tone);
          px(ctx, x0 + 1, y0 + 1, bw, 1, '#F0DEC0');
          px(ctx, x0 + 1, y0 + bh, bw, 1, '#AE9169');
        }
      }
      // Alt kemer pervaz gölgesi
      f(0, 29, 32, 3, '#B5976E');
      f(0, 28, 32, 1, '#967B59');
      break;
    }

    case 'desert_stone_floor': {
      // A 2. kat teras ve iç mekân düzenli dikdörtgen kesme taş döşemesi
      px(ctx, 0, 0, size, size, '#9A815F');
      const rows = isStylized ? 4 : 2;
      const cols = isStylized ? 4 : 2;
      const rowH = size / rows;
      const colW = size / cols;
      for (let r = 0; r < rows; r += 1) {
        const shift = (r % 2) * (colW * 0.5);
        for (let col = -1; col <= cols; col += 1) {
          const x0 = Math.round(col * colW + shift);
          const y0 = Math.round(r * rowH);
          const bw = Math.round(colW) - (isStylized ? 2 : 1);
          const bh = Math.round(rowH) - (isStylized ? 2 : 1);
          const hv = hash2(col + 5, r + 11, 741);
          const tone = hv > 0.55 ? '#D7C2A0' : hv > 0.2 ? '#C9B28E' : '#B39A74';
          px(ctx, x0 + 1, y0 + 1, bw, bh, tone);
          px(ctx, x0 + 1, y0 + 1, bw, 1, '#E4D2B3');
          px(ctx, x0 + 1, y0 + 1, 1, bh, '#E0CCA9');
          px(ctx, x0 + 1, y0 + bh, bw, 1, '#B39A74');
        }
      }
      break;
    }

    case 'desert_stone_stair': {
      // Üst yatay yüzey açık taş kenar bandı + dikey alın yüzeyi sıcak gölgeli taş sırası
      px(ctx, 0, 0, size, size, '#BFA279');
      // Üst aşınmış açık taş kenar bandı (v=1 üst kısım -> y: 0..9)
      f(0, 0, 32, 8, '#E3CFA9');
      f(0, 0, 32, 2, '#EFE0C2');
      f(0, 8, 32, 1.5, '#947855');
      // Dikey alın taş derzleri
      f(8, 9, 1, 23, '#947855');
      f(18, 9, 1, 23, '#947855');
      f(27, 9, 1, 23, '#947855');
      // Orta yatay taş dokusu ve alt basamak gölgesi
      f(0, 18, 32, 1, '#A68860');
      f(0, 26, 32, 6, '#947855');
      for (let y = 10; y < 26; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 751);
          if (r > 0.82) f(x, y, 2, 1, '#D2B78F');
          else if (r < 0.16) f(x, y, 2, 1, '#A88A62');
        }
      }
      break;
    }

    case 'desert_terracotta_roof': {
      // Dikey yarım-silindir oluklu pişmiş toprak kiremit sıraları
      px(ctx, 0, 0, size, size, '#C26B4A');
      const tileW = isStylized ? 8 : 4;
      for (let x = 0; x < size; x += tileW) {
        px(ctx, x, 0, Math.max(1, Math.round(tileW * 0.2)), size, '#964B31');
        px(ctx, x + Math.round(tileW * 0.2), 0, Math.round(tileW * 0.35), size, '#D6805D');
        px(ctx, x + Math.round(tileW * 0.55), 0, Math.round(tileW * 0.3), size, '#C26B4A');
        px(ctx, x + Math.round(tileW * 0.85), 0, Math.max(1, tileW - Math.round(tileW * 0.85)), size, '#A8583B');
      }
      // Yatay kiremit bindirme sıraları + tozlu kenarlar
      const rowStep = isStylized ? 16 : 8;
      for (let y = 0; y < size; y += rowStep) {
        px(ctx, 0, y, size, isStylized ? 2 : 1, '#964B31');
        px(ctx, 0, y + (isStylized ? 2 : 1), size, 1, '#B8785A');
      }
      // İnce çöl tozu benekleri
      for (let y = 0; y < size; y += 4) {
        for (let x = 0; x < size; x += 4) {
          if (hash2(x, y, 761) > 0.86) {
            px(ctx, x, y, 2, 1, '#D2A682');
          }
        }
      }
      break;
    }

    case 'desert_timber_wall': {
      // Koyu eskitilmiş sedir/çöl ahşap yatay kalaslar + koyu çerçeve kiriş + alt kumtaşı kaide
      px(ctx, 0, 0, size, size, '#7A583E');
      const plankH = isStylized ? 8 : 4;
      const plinthY = Math.round(size * 0.82);
      for (let y = 0; y < plinthY; y += plankH) {
        const tone = ((y / plankH) % 2) === 0 ? '#7A583E' : '#674831';
        px(ctx, 0, y, size, plankH, tone);
        px(ctx, 0, y, size, 1, '#8D694C');
        px(ctx, 0, y + plankH - 1, size, 1, '#523724');
        // Ahşap damar çizgileri
        for (let x = 0; x < size; x += 4) {
          if (hash2(x, y, 771) > 0.65) {
            px(ctx, x, y + Math.floor(plankH * 0.45), 3, 1, '#523724');
          }
        }
      }
      // Koyu çerçeve ve dikey yapısal direkler (#4A3120)
      f(0, 0, 32, 2.5, '#4A3120');
      f(0, 0, 2.5, 26.5, '#4A3120');
      f(29.5, 0, 2.5, 26.5, '#4A3120');
      f(15, 0, 2, 26.5, '#4A3120');
      f(0, 12.5, 32, 2, '#4A3120');
      // Alt kumtaşı kaide
      px(ctx, 0, plinthY, size, size - plinthY, '#CBB088');
      px(ctx, 0, plinthY, size, isStylized ? 2 : 1, '#947A58');
      f(10, 26.5, 1, 5.5, '#947A58');
      f(22, 26.5, 1, 5.5, '#947A58');
      break;
    }

    case 'desert_wood_crate': {
      // Güçlendirilmiş ahşap erzak sandığı: kalın dış çerçeve + diyagonal çıta + çiviler
      px(ctx, 0, 0, size, size, '#A2764C');
      // İç yatay tahtalar ve aralık gölgeleri
      for (let y = 4; y < 28; y += 6) {
        f(3, y, 26, 1, '#543720');
        f(3, y + 1, 26, 1, '#B3875C');
      }
      // Diyagonal takviye çıtası
      for (let i = 4; i < 27; i += 1) {
        f(i, i, 3.2, 2.2, '#8C623D');
        f(i, i + 2.2, 2.4, 1, '#543720');
      }
      // Kalın dış ahşap çerçeve
      f(0, 0, 32, 4, '#8C623D');
      f(0, 28, 32, 4, '#8C623D');
      f(0, 0, 4, 32, '#8C623D');
      f(28, 0, 4, 32, '#8C623D');
      // Çerçeve iç/dış pah gölgeleri
      f(0, 0, 32, 1, '#A2764C');
      f(3, 3, 26, 1, '#6E4B2D');
      f(3, 28, 26, 1, '#543720');
      f(3, 3, 1, 26, '#6E4B2D');
      f(28, 3, 1, 26, '#543720');
      // Köşe koyu demir çiviler
      f(1.2, 1.2, 1.6, 1.6, '#3A332D');
      f(29.2, 1.2, 1.6, 1.6, '#3A332D');
      f(1.2, 29.2, 1.6, 1.6, '#3A332D');
      f(29.2, 29.2, 1.6, 1.6, '#3A332D');
      break;
    }

    case 'desert_sandbag': {
      // İstifli şaşırtmalı şişkin jüt çuval sıraları + bağ dikişleri
      px(ctx, 0, 0, size, size, '#846E4D');
      const rows = 4;
      const bagH = size / rows;
      const bagW = size / 2;
      for (let r = 0; r < rows; r += 1) {
        const y0 = Math.round(r * bagH);
        const shift = (r % 2) * (bagW * 0.5);
        for (let cIdx = -1; cIdx <= 2; cIdx += 1) {
          const x0 = Math.round(cIdx * bagW + shift);
          const pad = isStylized ? 2 : 1;
          const bw = Math.round(bagW) - pad * 2;
          const bh = Math.round(bagH) - pad;
          // Ana jüt gövde
          px(ctx, x0 + pad, y0 + 1, bw, bh, '#CBB58D');
          // Üst şişkin ışık şeridi
          px(ctx, x0 + pad + 1, y0 + 1, Math.max(1, bw - 2), Math.max(1, Math.round(bh * 0.28)), '#DCC8A2');
          // Alt kıvrım gölgesi
          px(ctx, x0 + pad, y0 + bh - Math.max(1, Math.round(bh * 0.26)), bw, Math.max(1, Math.round(bh * 0.26)), '#9E8762');
          // Dikey çuval bağ dikişleri
          px(ctx, x0 + pad + 1, y0 + 2, 1, Math.max(1, bh - 2), '#846E4D');
          px(ctx, x0 + pad + bw - 2, y0 + 2, 1, Math.max(1, bh - 2), '#846E4D');
        }
      }
      break;
    }

    case 'desert_spawn_red':
    case 'desert_spawn_blue': {
      const isRed = materialId === 'desert_spawn_red';
      const bandBase = isRed ? '#B8342E' : '#285BB8';
      const bandBorder = isRed ? '#7E1E1A' : '#1A3B7A';
      const bandBright = isRed ? '#E35B54' : '#5E92F2';
      // Kesme kumtaşı taban
      px(ctx, 0, 0, size, size, '#D2B68C');
      const step = 2;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          const r = hash2(x, y, isRed ? 781 : 782);
          if (r > 0.84) px(ctx, x, y, step, step, '#DFC59C');
          else if (r < 0.14) px(ctx, x, y, step, step, '#BEA076');
        }
      }
      // Yatay taş derzleri
      f(0, 16, 32, 1, '#9E825E');
      f(0, 24, 32, 1, '#9E825E');
      f(10, 16, 1, 8, '#9E825E');
      f(24, 16, 1, 8, '#9E825E');
      f(16, 24, 1, 8, '#9E825E');
      // Üst bantta yıpranmış takım taş/sancak şeridi + altın-krem bordür
      f(0, 3.5, 32, 1, '#E8C996');
      f(0, 4.5, 32, 1, bandBorder);
      f(0, 5.5, 32, 7, bandBase);
      f(0, 12.5, 32, 1, bandBorder);
      f(0, 13.5, 32, 1, '#E8C996');
      // Şerit içi geometrik ok/sancak motifi
      for (let x = 2; x < 30; x += 8) {
        f(x, 7, 4, 2, bandBright);
        f(x + 1, 9, 2, 1.5, '#E8C996');
      }
      // Alt kumtaşı kaide
      f(0, 27, 32, 5, '#B99B72');
      f(0, 27, 32, 1, '#947A58');
      break;
    }

    default:
      px(ctx, 0, 0, size, size, '#DEC49C');
      break;
  }

  return isStylized
    ? configureStylizedTexture(c, true, maxAnisotropy)
    : configurePixelTexture(c, true);
}

/**
 * 32×32 paslı endüstriyel nakliye konteyneri:
 * oluklu dikey sac gölgeleri, kilit çubukları, üst/alt çerçeve, pas akıntıları ve piksel seri numarası.
 */
function drawPortContainerCanvas(
  ctx: CanvasRenderingContext2D,
  base: string,
  grooveShadow: string,
  highlight: string,
  rust: string,
  frame: string,
  stencil: string,
  seed: number,
  codeBars: readonly number[]
): void {
  px(ctx, 0, 0, 32, 32, base);

  // Dikey oluklu sac (4 px ritim: 1px gölge, 2px ana yüz, 1px parlama)
  for (let x = 0; x < 32; x += 4) {
    px(ctx, x, 3, 1, 26, grooveShadow);
    px(ctx, x + 3, 3, 1, 26, highlight);
  }

  // Üst ve alt yapısal çelik çerçeve + köşe kilit blokları
  px(ctx, 0, 0, 32, 3, frame);
  px(ctx, 0, 29, 32, 3, frame);
  px(ctx, 0, 2, 32, 1, highlight);
  px(ctx, 0, 28, 32, 1, grooveShadow);
  px(ctx, 0, 0, 3, 3, grooveShadow);
  px(ctx, 29, 0, 3, 3, grooveShadow);
  px(ctx, 0, 29, 3, 3, grooveShadow);
  px(ctx, 29, 29, 3, 3, grooveShadow);

  // Dikey çelik kilit çubukları + kapı mandalı detayı
  px(ctx, 3, 2, 1, 28, '#4E555E');
  px(ctx, 4, 2, 1, 28, grooveShadow);
  px(ctx, 27, 2, 1, 28, '#4E555E');
  px(ctx, 28, 2, 1, 28, grooveShadow);
  px(ctx, 2, 14, 3, 3, '#3A414A');
  px(ctx, 26, 14, 3, 3, '#3A414A');

  // Deterministik pas akıntıları, yıpranma benekleri ve alt köşe korozyonu
  for (let x = 1; x < 31; x += 1) {
    const rTop = hash2(x, 3, seed);
    if (rTop > 0.78) {
      const dripLen = 2 + Math.floor(hash2(x, 7, seed + 1) * 5);
      px(ctx, x, 3, 1, dripLen, rust);
    }
    const rBot = hash2(x, 27, seed + 2);
    if (rBot > 0.64) {
      const rustH = 2 + Math.floor(hash2(x, 23, seed + 3) * 4);
      px(ctx, x, 29 - rustH, 1, rustH, rust);
    }
  }
  for (let y = 6; y < 26; y += 2) {
    for (let x = 2; x < 30; x += 2) {
      const r = hash2(x, y, seed + 5);
      if (r > 0.91) px(ctx, x, y, 2, 1, rust);
      else if (r < 0.06) px(ctx, x, y, 1, 2, grooveShadow);
    }
  }

  // Küçük soluk piksel seri numarası / şablon kodu (sağ üst bölgede)
  px(ctx, 13, 6, 12, 5, grooveShadow);
  for (let i = 0; i < codeBars.length; i += 1) {
    const mask = codeBars[i];
    const gx = 14 + i * 3;
    for (let bit = 0; bit < 6; bit += 1) {
      if ((mask & (1 << bit)) !== 0) {
        px(ctx, gx + (bit % 2), 7 + Math.floor(bit / 2), 1, 1, stencil);
      }
    }
  }
  // Sol alt minik yük tonaj çizgisi
  px(ctx, 7, 23, 5, 1, stencil);
  px(ctx, 7, 25, 3, 1, stencil);
}

function drawPortContainerTexture(
  base: string,
  grooveShadow: string,
  highlight: string,
  rust: string,
  frame: string,
  stencil: string,
  seed: number,
  codeBars: readonly number[]
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(32);
  drawPortContainerCanvas(
    ctx,
    base,
    grooveShadow,
    highlight,
    rust,
    frame,
    stencil,
    seed,
    codeBars
  );
  return configurePixelTexture(c);
}

function generateLegacyMapTexture(materialId: MapMaterialId): THREE.CanvasTexture {
  switch (materialId) {
    case 'mall_floor_tile': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#E8DFD1');
      // 2x2 AVM karo deseni
      px(ctx, 16, 0, 16, 16, '#DDD2C0');
      px(ctx, 0, 16, 16, 16, '#DDD2C0');
      // İnce piksel parlama ve taş dokusu
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 1);
          if (r > 0.84) px(ctx, x, y, 2, 2, '#F1EAE0');
          else if (r < 0.12) px(ctx, x, y, 2, 2, '#D5C9B6');
        }
      }
      // Derz çizgileri
      px(ctx, 0, 0, 32, 1, '#C4B7A3');
      px(ctx, 0, 16, 32, 1, '#C4B7A3');
      px(ctx, 0, 0, 1, 32, '#C4B7A3');
      px(ctx, 16, 0, 1, 32, '#C4B7A3');
      // Köşe mozaik karoları
      px(ctx, 15, 15, 3, 3, '#CFC3B0');
      px(ctx, 0, 0, 2, 2, '#CFC3B0');
      return configurePixelTexture(c);
    }

    case 'mall_ceiling_grid': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#E4E8EE');
      // Tavan ızgara çerçevesi
      px(ctx, 0, 0, 32, 2, '#B7C2D0');
      px(ctx, 0, 0, 2, 32, '#B7C2D0');
      px(ctx, 0, 16, 32, 1, '#C7D1DE');
      px(ctx, 16, 0, 1, 32, '#C7D1DE');
      // LED tavan aydınlatma paneli
      px(ctx, 4, 4, 10, 10, '#BDE6FF');
      px(ctx, 5, 5, 8, 8, '#F5FCFF');
      px(ctx, 19, 19, 10, 10, '#BDE6FF');
      px(ctx, 20, 20, 8, 8, '#F5FCFF');
      return configurePixelTexture(c);
    }

    case 'mall_wall_base': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#DFD6C7');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 3);
          if (r > 0.86) px(ctx, x, y, 2, 2, '#E8E0D2');
          else if (r < 0.12) px(ctx, x, y, 2, 2, '#D3C9B9');
        }
      }
      // Yatay dekoratif AVM şeridi
      px(ctx, 0, 12, 32, 3, '#52A7A1');
      px(ctx, 0, 15, 32, 2, '#E09F52');
      // Alt süpürgelik
      px(ctx, 0, 27, 32, 5, '#C9BEB0');
      px(ctx, 0, 27, 32, 1, '#B3A798');
      // Dikey panel çizgisi
      px(ctx, 0, 0, 1, 32, '#CFC5B6');
      return configurePixelTexture(c);
    }

    case 'spawn_wall_red': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#D8CFC2');
      // Üstte Kırmızı Takım banner şeridi
      px(ctx, 0, 4, 32, 8, '#C94545');
      px(ctx, 0, 4, 32, 1, '#8F2D2D');
      px(ctx, 0, 11, 32, 2, '#8F2D2D');
      // Piksel yön ok motifi
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 6, 4, 2, '#F7B0AC');
        px(ctx, x + 1, 8, 2, 1, '#F7B0AC');
      }
      px(ctx, 0, 27, 32, 5, '#BFB4A5');
      return configurePixelTexture(c);
    }

    case 'spawn_wall_blue': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#D8CFC2');
      // Üstte Mavi Takım banner şeridi
      px(ctx, 0, 4, 32, 8, '#3B6FD4');
      px(ctx, 0, 4, 32, 1, '#264B96');
      px(ctx, 0, 11, 32, 2, '#264B96');
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 6, 4, 2, '#B6D5FF');
        px(ctx, x + 1, 8, 2, 1, '#B6D5FF');
      }
      px(ctx, 0, 27, 32, 5, '#BFB4A5');
      return configurePixelTexture(c);
    }

    case 'mall_column': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#F0E8DC');
      // Dikey taş blok derzleri
      for (let x = 0; x < 32; x += 8) {
        px(ctx, x, 0, 1, 32, '#D2C5B4');
        px(ctx, x + 1, 0, 1, 32, '#F8F3EB');
      }
      // Üst ve alt başlık
      px(ctx, 0, 0, 32, 4, '#B89F7D');
      px(ctx, 0, 4, 32, 1, '#9E8563');
      px(ctx, 0, 28, 32, 4, '#B89F7D');
      px(ctx, 0, 27, 32, 1, '#9E8563');
      return configurePixelTexture(c);
    }

    case 'shop_facade_teal': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#3A9691');
      // Çerçeve
      px(ctx, 0, 0, 32, 3, '#276E6A');
      px(ctx, 0, 28, 32, 4, '#276E6A');
      px(ctx, 0, 0, 2, 32, '#276E6A');
      px(ctx, 30, 0, 2, 32, '#276E6A');
      // Piksel vitrin camı
      px(ctx, 4, 6, 24, 18, '#9CE5E0');
      // Cam diyagonal parlama
      px(ctx, 6, 8, 3, 12, '#C8F7F4');
      px(ctx, 11, 8, 2, 8, '#C8F7F4');
      // İç raf ve sarı ürün pikselleri
      px(ctx, 4, 17, 24, 2, '#2E7D78');
      px(ctx, 7, 13, 4, 4, '#F5D76E');
      px(ctx, 15, 14, 5, 3, '#F0A45D');
      px(ctx, 22, 13, 3, 4, '#F5D76E');
      return configurePixelTexture(c);
    }

    case 'shop_facade_coral': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#E08B58');
      // Tente çizgileri (üst)
      for (let x = 0; x < 32; x += 4) {
        px(ctx, x, 0, 2, 7, '#FCE3B4');
        px(ctx, x + 2, 0, 2, 7, '#C96E3D');
      }
      px(ctx, 0, 7, 32, 2, '#B3643B');
      // Vitrin çerçevesi
      px(ctx, 3, 11, 26, 15, '#B3643B');
      px(ctx, 5, 13, 22, 11, '#FDE9C4');
      // Arcade piksel simgeleri
      px(ctx, 8, 16, 4, 5, '#52A7A1');
      px(ctx, 14, 15, 4, 6, '#D95E52');
      px(ctx, 20, 17, 4, 4, '#F2C94C');
      px(ctx, 0, 28, 32, 4, '#B3643B');
      return configurePixelTexture(c);
    }

    case 'food_facade_warm': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#D9A648');
      // Ahşap dikey çıtalar
      for (let x = 0; x < 32; x += 4) {
        px(ctx, x, 0, 1, 32, '#A87B2D');
      }
      // Menü panosu
      px(ctx, 4, 5, 24, 11, '#43352B');
      px(ctx, 5, 6, 22, 9, '#574437');
      px(ctx, 7, 8, 12, 2, '#FFF0C2');
      px(ctx, 7, 11, 8, 1, '#F5C45E');
      px(ctx, 21, 8, 4, 4, '#E07A47');
      // Alt tezgah şeridi
      px(ctx, 0, 24, 32, 3, '#FFF0C2');
      px(ctx, 0, 27, 32, 5, '#A87B2D');
      return configurePixelTexture(c);
    }

    case 'cover_wood_bench': {
      const [c, ctx] = createCanvas(16);
      px(ctx, 0, 0, 16, 16, '#B87D4B');
      // Yatay piksel tahta çıtalar
      px(ctx, 0, 0, 16, 2, '#C88D5B');
      px(ctx, 0, 3, 16, 1, '#7D4E2A');
      px(ctx, 0, 4, 16, 3, '#9E6639');
      px(ctx, 0, 7, 16, 1, '#7D4E2A');
      px(ctx, 0, 8, 16, 3, '#B87D4B');
      px(ctx, 0, 11, 16, 1, '#7D4E2A');
      // Alt metal ayak şeridi
      px(ctx, 0, 12, 16, 4, '#5E5754');
      px(ctx, 2, 13, 3, 2, '#736B68');
      px(ctx, 11, 13, 3, 2, '#736B68');
      return configurePixelTexture(c);
    }

    case 'cover_counter_tile': {
      const [c, ctx] = createCanvas(16);
      // Üst mermer/tezgah parlama
      px(ctx, 0, 0, 16, 3, '#9AA4B0');
      px(ctx, 0, 3, 16, 2, '#6E7885');
      // Alt mozaik karo gövde
      px(ctx, 0, 5, 16, 11, '#545C66');
      for (let y = 5; y < 16; y += 4) {
        for (let x = 0; x < 16; x += 4) {
          const alt = ((x + y) / 4) % 2 === 0;
          px(ctx, x, y, 3, 3, alt ? '#66707D' : '#5B6470');
        }
      }
      return configurePixelTexture(c);
    }

    case 'cover_planter_green': {
      const [c, ctx] = createCanvas(16);
      // Üst 6px: Terraria canlı yaprak katmanları
      px(ctx, 0, 0, 16, 6, '#3CA652');
      for (let y = 0; y < 6; y += 1) {
        for (let x = 0; x < 16; x += 1) {
          const r = hash2(x, y, 12);
          if (r > 0.72) px(ctx, x, y, 1, 1, '#6CD47A');
          else if (r < 0.28) px(ctx, x, y, 1, 1, '#2D8540');
        }
      }
      // Saksı kenarı + alt 10px taş saksı
      px(ctx, 0, 6, 16, 2, '#CFC1B0');
      px(ctx, 0, 8, 16, 8, '#B8A896');
      px(ctx, 0, 11, 16, 1, '#9E8E7C');
      px(ctx, 7, 8, 1, 8, '#9E8E7C');
      px(ctx, 15, 8, 1, 8, '#9E8E7C');
      return configurePixelTexture(c);
    }

    case 'fountain_stone': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#C8BFB0');
      // Üst kenar taşı
      px(ctx, 0, 0, 32, 5, '#E8E1D5');
      px(ctx, 0, 5, 32, 1, '#A49B8B');
      // Kesme taş tuğla deseni
      for (let row = 0; row < 4; row += 1) {
        const y = 6 + row * 6;
        px(ctx, 0, y + 5, 32, 1, '#9D9383');
        const offset = (row % 2) * 8;
        for (let x = offset; x < 32; x += 16) {
          px(ctx, x, y, 1, 6, '#9D9383');
          px(ctx, x + 2, y + 1, 12, 3, row % 2 === 0 ? '#D4CBC0' : '#AEA494');
        }
      }
      return configurePixelTexture(c);
    }

    case 'fountain_water': {
      const [c, ctx] = createCanvas(16);
      px(ctx, 0, 0, 16, 16, '#0EA5E9');
      // Dikey şelale/su köpük çizgileri
      for (let x = 0; x < 16; x += 2) {
        px(ctx, x, 0, 1, 16, x % 4 === 0 ? '#38BDF8' : '#0284C7');
      }
      px(ctx, 1, 2, 2, 3, '#BAE6FD');
      px(ctx, 7, 6, 2, 4, '#BAE6FD');
      px(ctx, 12, 1, 2, 3, '#E0F2FE');
      px(ctx, 4, 11, 2, 4, '#BAE6FD');
      px(ctx, 11, 10, 2, 3, '#BAE6FD');
      return configurePixelTexture(c);
    }

    // === TERK EDİLMİŞ LİMAN (v1.4.0 — 22 Prosedürel Piksel Materyal) ===
    case 'port_asphalt_yard': {
      const [c, ctx] = createCanvas(64);
      px(ctx, 0, 0, 64, 64, '#58606B');
      // Agrega gürültüsü ve yüzey ton varyasyonu
      for (let y = 0; y < 64; y += 2) {
        for (let x = 0; x < 64; x += 2) {
          const r = hash2(x, y, 41);
          if (r > 0.80) px(ctx, x, y, 2, 2, '#68717D');
          else if (r < 0.16) px(ctx, x, y, 2, 2, '#4E5661');
          else if (r > 0.48 && r < 0.53) px(ctx, x, y, 1, 1, '#717B88');
        }
      }
      // Koyu yağ / nem lekeleri
      px(ctx, 11, 14, 9, 6, '#4A525C');
      px(ctx, 13, 15, 5, 4, '#414852');
      px(ctx, 42, 44, 11, 7, '#4A525C');
      px(ctx, 45, 46, 5, 3, '#3F4650');
      px(ctx, 38, 10, 6, 4, '#4A525C');
      // 32×32 beton-asfalt genleşme derz çizgileri
      px(ctx, 0, 0, 64, 1, '#454C56');
      px(ctx, 0, 32, 64, 1, '#454C56');
      px(ctx, 0, 1, 64, 1, '#636C78');
      px(ctx, 0, 33, 64, 1, '#636C78');
      px(ctx, 0, 0, 1, 64, '#454C56');
      px(ctx, 32, 0, 1, 64, '#454C56');
      px(ctx, 1, 0, 1, 64, '#636C78');
      px(ctx, 33, 0, 1, 64, '#636C78');
      // İnce çatlak çizgileri
      const cracks: readonly [number, number][] = [
        [8, 32], [9, 31], [10, 30], [11, 29], [11, 28], [12, 27], [13, 27], [14, 26],
        [48, 0], [48, 2], [49, 3], [50, 4], [50, 5], [51, 6], [52, 7],
        [32, 48], [31, 49], [30, 50], [29, 50], [28, 51], [27, 52],
      ];
      for (const [cx, cy] of cracks) {
        px(ctx, cx, cy, 1, 1, '#3B424B');
      }
      // Derz kenarlarında seyrek kuru ot / yosun tutamları (düşük doygunluk)
      px(ctx, 2, 31, 2, 1, '#58644B');
      px(ctx, 3, 32, 1, 2, '#4A553F');
      px(ctx, 31, 18, 2, 2, '#58644B');
      px(ctx, 33, 19, 1, 1, '#6B7458');
      px(ctx, 56, 31, 2, 2, '#4F5B44');
      px(ctx, 1, 58, 2, 1, '#58644B');
      return configurePixelTexture(c);
    }

    case 'port_concrete_wall': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#8B949E');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 42);
          if (r > 0.84) px(ctx, x, y, 2, 2, '#99A2AC');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#7E8791');
        }
      }
      // Üst ışık kenarı
      px(ctx, 0, 0, 32, 2, '#9FA8B2');
      // Yatay beton kalıp derzleri
      px(ctx, 0, 10, 32, 1, '#727B85');
      px(ctx, 0, 11, 32, 1, '#98A1AB');
      px(ctx, 0, 21, 32, 1, '#727B85');
      px(ctx, 0, 22, 32, 1, '#98A1AB');
      // Dikey kalıp eki
      px(ctx, 16, 0, 1, 27, '#79828C');
      // 2×2 px kalıp tie-rod delikleri
      px(ctx, 5, 5, 2, 2, '#58606B');
      px(ctx, 21, 5, 2, 2, '#58606B');
      px(ctx, 5, 15, 2, 2, '#58606B');
      px(ctx, 21, 15, 2, 2, '#58606B');
      // Alt 5px nem / yosun geçişi
      px(ctx, 0, 27, 32, 5, '#6B7478');
      for (let x = 0; x < 32; x += 2) {
        if (hash2(x, 26, 43) > 0.45) px(ctx, x, 26, 2, 1, '#737D82');
        if (hash2(x, 30, 44) > 0.55) px(ctx, x, 29, 2, 3, '#5E686B');
      }
      return configurePixelTexture(c);
    }

    case 'port_office_plaster': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#A4ABB0');
      for (let y = 2; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 45);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#B0B7BC');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#969EA4');
        }
      }
      // Üst saçak çizgisi
      px(ctx, 0, 0, 32, 2, '#737C86');
      px(ctx, 0, 2, 32, 1, '#8C959E');
      // Dökülen sıva altında beton yamaları
      px(ctx, 4, 18, 7, 5, '#828B94');
      px(ctx, 5, 19, 5, 3, '#76808A');
      px(ctx, 20, 9, 6, 4, '#828B94');
      px(ctx, 22, 10, 3, 2, '#78818B');
      // İnce dikey yağmur izleri
      px(ctx, 7, 3, 1, 11, '#8F98A0');
      px(ctx, 15, 3, 1, 16, '#8F98A0');
      px(ctx, 26, 3, 1, 13, '#8F98A0');
      // Alt süpürgelik bandı
      px(ctx, 0, 29, 32, 3, '#838C94');
      return configurePixelTexture(c);
    }

    case 'port_hangar_metal': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#697480');
      // Dikey 4px oluklu galvaniz sac
      for (let x = 0; x < 32; x += 4) {
        px(ctx, x, 0, 1, 32, '#555F6B');
        px(ctx, x + 1, 0, 2, 32, '#697480');
        px(ctx, x + 3, 0, 1, 32, '#7E8A96');
      }
      // Yatay perçin sırası ve levha eki
      px(ctx, 0, 15, 32, 1, '#49525C');
      for (let x = 1; x < 32; x += 4) {
        px(ctx, x, 2, 1, 1, '#49525C');
        px(ctx, x, 14, 1, 1, '#49525C');
        px(ctx, x, 17, 1, 1, '#49525C');
      }
      // Alt pas sızıntısı ve oksit benekleri
      for (let x = 0; x < 32; x += 1) {
        const r = hash2(x, 28, 46);
        if (r > 0.42) {
          const h = 2 + Math.floor(hash2(x, 25, 47) * 5);
          px(ctx, x, 32 - h, 1, h, '#8A523B');
        }
        if (hash2(x, 16, 48) > 0.78) {
          px(ctx, x, 16, 1, 3, '#7C4B38');
        }
      }
      return configurePixelTexture(c);
    }

    case 'port_roof_tar': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#47505B');
      // 8px yatay membran ek şeritleri
      for (let y = 0; y < 32; y += 8) {
        px(ctx, 0, y, 32, 1, '#3A424C');
        px(ctx, 0, y + 1, 32, 1, '#505A66');
      }
      // Çakıl pikselleri
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 49);
          if (r > 0.78) px(ctx, x, y, 1, 1, '#56606D');
          else if (r < 0.22) px(ctx, x, y, 1, 1, '#3E4650');
        }
      }
      return configurePixelTexture(c);
    }

    case 'port_fence_chainlink': {
      const [c, ctx] = createCanvas(32);
      // Gerçek alfa şeffaflık — deniz ve dış vinçler tel örgü arasından görünür
      ctx.clearRect(0, 0, 32, 32);
      // Çapraz 1px baklava piksel tel ağı
      for (let y = 2; y < 31; y += 1) {
        for (let x = 2; x < 32; x += 1) {
          const d1 = (x + y) % 6 === 0;
          const d2 = (x - y + 36) % 6 === 0;
          if (d1 && d2) {
            px(ctx, x, y, 1, 1, '#B3BEC9');
          } else if (d1) {
            px(ctx, x, y, 1, 1, '#A3AEB9');
          } else if (d2) {
            px(ctx, x, y, 1, 1, '#8C97A4');
          }
        }
      }
      // Üstte 2px yatay çelik boru
      px(ctx, 0, 0, 32, 1, '#7D8895');
      px(ctx, 0, 1, 32, 1, '#636E7B');
      // Altta 1px gergi teli
      px(ctx, 2, 31, 30, 1, '#5A6572');
      // Sol kenarda 2px dikey çelik direk
      px(ctx, 0, 0, 1, 32, '#4E5864');
      px(ctx, 1, 0, 1, 32, '#6C7784');
      return configurePixelTexture(c);
    }

    case 'port_catwalk_grate': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#5C6775');
      // 2×2 px koyu delikli çelik ızgara dokusu
      for (let y = 2; y < 30; y += 4) {
        for (let x = 2; x < 30; x += 4) {
          px(ctx, x, y, 2, 2, '#323A44');
          px(ctx, x + 2, y, 2, 2, '#47515E');
          px(ctx, x, y + 2, 2, 2, '#47515E');
          px(ctx, x + 2, y + 2, 2, 2, '#3A434E');
        }
      }
      // İki kenarda 2px yıpranmış sarı güvenlik şeridi
      px(ctx, 0, 0, 32, 2, '#C89E38');
      px(ctx, 0, 30, 32, 2, '#C89E38');
      px(ctx, 0, 2, 32, 1, '#363E48');
      px(ctx, 0, 29, 32, 1, '#363E48');
      for (let x = 3; x < 32; x += 7) {
        px(ctx, x, 0, 2, 1, '#8C7029');
        px(ctx, x, 31, 2, 1, '#8C7029');
      }
      return configurePixelTexture(c);
    }

    case 'port_ramp_tread': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#5A6572');
      // Kaymaz baklava saç dokusu
      for (let y = 4; y < 32; y += 4) {
        for (let x = 0; x < 32; x += 4) {
          const shift = ((y / 4) % 2) * 2;
          px(ctx, (x + shift) % 32, y, 2, 1, '#74808E');
          px(ctx, (x + shift + 1) % 32, y + 1, 1, 2, '#4A5460');
        }
      }
      // Yan kenar çelik şeritleri
      px(ctx, 0, 0, 2, 32, '#46505C');
      px(ctx, 30, 0, 2, 32, '#46505C');
      // Üst basamak eşiğinde yüksek görünürlüklü sarı-siyah çapraz kaymaz şeritler
      for (let y = 0; y < 4; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const stripe = ((x + y) >> 2) % 2 === 0;
          px(ctx, x, y, 1, 1, stripe ? '#D4A438' : '#2A3038');
        }
      }
      px(ctx, 0, 4, 32, 1, '#343C46');
      return configurePixelTexture(c);
    }

    case 'port_railing_steel': {
      const [c, ctx] = createCanvas(32);
      // Üst 4px çelik korkuluk borusu
      px(ctx, 0, 0, 32, 1, '#9BA6B4');
      px(ctx, 0, 1, 32, 2, '#828E9C');
      px(ctx, 0, 3, 32, 1, '#586370');
      // 6px koyu gölge boşluk bandı + dikey korkuluk dikmeleri
      px(ctx, 0, 4, 32, 6, '#363E48');
      px(ctx, 2, 4, 2, 6, '#64707D');
      px(ctx, 15, 4, 2, 6, '#64707D');
      px(ctx, 28, 4, 2, 6, '#64707D');
      // 8px sarı-siyah çapraz ikaz bandı
      for (let y = 10; y < 18; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const stripe = ((x + y) >> 2) % 2 === 0;
          px(ctx, x, y, 1, 1, stripe ? '#C99A32' : '#2A3038');
        }
      }
      // Alt 14px oluklu çelik tekmelik
      px(ctx, 0, 18, 32, 14, '#4A5460');
      px(ctx, 0, 18, 32, 1, '#687482');
      for (let x = 0; x < 32; x += 4) {
        px(ctx, x, 19, 1, 13, '#3B434E');
        px(ctx, x + 3, 19, 1, 13, '#5C6775');
      }
      px(ctx, 0, 30, 32, 2, '#343C46');
      return configurePixelTexture(c);
    }

    case 'port_container_rust': {
      return drawPortContainerTexture(
        '#B55C3C',
        '#874028',
        '#CC7452',
        '#663120',
        '#783823',
        '#D9D4CC',
        51,
        [0x3f, 0x2d, 0x36, 0x3b]
      );
    }

    case 'port_container_blue': {
      return drawPortContainerTexture(
        '#3E6B7E',
        '#2B4D5C',
        '#56889C',
        '#854830',
        '#24404D',
        '#CFD8DE',
        52,
        [0x35, 0x3e, 0x2b, 0x39]
      );
    }

    case 'port_container_olive': {
      return drawPortContainerTexture(
        '#5A6D52',
        '#40503A',
        '#728769',
        '#7E4C34',
        '#34422F',
        '#D2D6C8',
        53,
        [0x37, 0x2f, 0x3c, 0x33]
      );
    }

    case 'port_container_mustard': {
      return drawPortContainerTexture(
        '#B59449',
        '#8A6F32',
        '#CBAE66',
        '#7A4A2D',
        '#6E5728',
        '#EAE2C8',
        54,
        [0x3b, 0x31, 0x3e, 0x2d]
      );
    }

    case 'port_crane_yellow': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#C4962E');
      // Perçinli çelik levha çerçevesi ve ışık kenarı
      px(ctx, 0, 0, 32, 2, '#DCBA56');
      px(ctx, 0, 0, 2, 32, '#9A7320');
      px(ctx, 30, 0, 2, 32, '#9A7320');
      px(ctx, 0, 15, 32, 1, '#9A7320');
      px(ctx, 0, 16, 32, 1, '#DCBA56');
      // Çelik çapraz destek kabartması ve perçinler
      for (let i = 3; i < 29; i += 4) {
        px(ctx, i, 3, 1, 1, '#7D5C18');
        px(ctx, i, 13, 1, 1, '#7D5C18');
        px(ctx, i, 18, 1, 1, '#7D5C18');
      }
      // Alt ikaz çaprazları (#282E36 / #C4962E)
      for (let y = 24; y < 32; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const dark = ((x + y) >> 2) % 2 === 0;
          px(ctx, x, y, 1, 1, dark ? '#282E36' : '#C4962E');
        }
      }
      // Pas çizikleri
      px(ctx, 7, 5, 2, 6, '#7D4D2B');
      px(ctx, 21, 19, 3, 4, '#7D4D2B');
      px(ctx, 14, 9, 1, 4, '#7D4D2B');
      return configurePixelTexture(c);
    }

    case 'port_forklift_body': {
      const [c, ctx] = createCanvas(32);
      // Üst 10px: koyu motor ızgarası & güvenlik kafesi çerçevesi
      px(ctx, 0, 0, 32, 10, '#2B323B');
      px(ctx, 0, 0, 32, 2, '#47515E');
      px(ctx, 2, 2, 2, 8, '#47515E');
      px(ctx, 28, 2, 2, 8, '#47515E');
      for (let y = 3; y < 9; y += 2) {
        px(ctx, 6, y, 20, 1, '#47515E');
      }
      // Orta 14px: turuncu-hardal endüstriyel forklift gövdesi
      px(ctx, 0, 10, 32, 14, '#C9782C');
      px(ctx, 0, 10, 32, 2, '#E09142');
      px(ctx, 0, 22, 32, 2, '#99581D');
      // Yan havalandırma yarıkları ve model şeridi
      px(ctx, 4, 14, 10, 1, '#3B2A1E');
      px(ctx, 4, 16, 10, 1, '#3B2A1E');
      px(ctx, 4, 18, 10, 1, '#3B2A1E');
      px(ctx, 18, 14, 9, 4, '#252B33');
      px(ctx, 19, 15, 7, 2, '#E6D6B8');
      // Alt 8px: koyu şasi + sarı-siyah arka tampon şeridi
      px(ctx, 0, 24, 32, 8, '#252B33');
      for (let y = 26; y < 30; y += 1) {
        for (let x = 2; x < 30; x += 1) {
          const yellow = ((x + y) >> 2) % 2 === 0;
          px(ctx, x, y, 1, 1, yellow ? '#D4A438' : '#1E232A');
        }
      }
      return configurePixelTexture(c);
    }

    case 'port_truck_trailer': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#B6BDC4');
      // Dikey alüminyum panel ve perçin hatları
      for (let x = 0; x < 32; x += 8) {
        px(ctx, x, 0, 1, 26, '#969FA8');
        px(ctx, x + 1, 0, 1, 26, '#C6CDD4');
        for (let y = 3; y < 25; y += 4) {
          px(ctx, x + 2, y, 1, 1, '#8A939C');
        }
      }
      // Üst kenar çerçevesi
      px(ctx, 0, 0, 32, 2, '#8F98A2');
      // Orta yatay denizcilik lojistik şeridi
      px(ctx, 0, 12, 32, 5, '#4C6B82');
      px(ctx, 0, 12, 32, 1, '#3A5468');
      px(ctx, 0, 16, 32, 1, '#6889A1');
      // Şeritte soluk piksel logo bloğu
      px(ctx, 6, 13, 8, 2, '#CFD8DE');
      px(ctx, 18, 13, 6, 2, '#CFD8DE');
      // Alt 6px çamur / pas sıçraması
      px(ctx, 0, 26, 32, 6, '#6E584A');
      for (let x = 0; x < 32; x += 2) {
        if (hash2(x, 25, 55) > 0.45) px(ctx, x, 24, 2, 2, '#7D6657');
        if (hash2(x, 29, 56) > 0.50) px(ctx, x, 28, 2, 4, '#5A473C');
      }
      return configurePixelTexture(c);
    }

    case 'port_truck_cab': {
      const [c, ctx] = createCanvas(32);
      // Üst 10px: koyu piksel ön cam + çapraz parlama
      px(ctx, 0, 0, 32, 2, '#3D4E5E');
      px(ctx, 0, 2, 32, 8, '#243240');
      px(ctx, 0, 2, 2, 8, '#3D4E5E');
      px(ctx, 30, 2, 2, 8, '#3D4E5E');
      px(ctx, 15, 2, 2, 8, '#344454');
      // Cam çapraz parlamaları
      px(ctx, 4, 3, 2, 4, '#4D667A');
      px(ctx, 7, 3, 1, 3, '#638096');
      px(ctx, 20, 3, 2, 4, '#4D667A');
      // Orta 12px: arduvaz-teal kupa gövdesi
      px(ctx, 0, 10, 32, 12, '#4A5D6E');
      px(ctx, 0, 10, 32, 1, '#64798C');
      px(ctx, 2, 14, 28, 2, '#3A4A59');
      px(ctx, 2, 18, 28, 1, '#607587');
      // Alt 10px: krom radyatör panjuru + 2 amber far + koyu tampon
      px(ctx, 0, 22, 32, 10, '#262C34');
      px(ctx, 8, 23, 16, 5, '#9CA8B5');
      for (let y = 24; y < 28; y += 2) {
        px(ctx, 9, y, 14, 1, '#4C5663');
      }
      // 2 amber far
      px(ctx, 2, 23, 4, 4, '#E5A93B');
      px(ctx, 3, 24, 2, 2, '#F7D27C');
      px(ctx, 26, 23, 4, 4, '#E5A93B');
      px(ctx, 27, 24, 2, 2, '#F7D27C');
      px(ctx, 0, 29, 32, 3, '#1C2128');
      return configurePixelTexture(c);
    }

    case 'port_crate_wood': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#9C7850');
      // Yatay tahta çıtalar ve çıta arası gölgeler
      for (let y = 4; y < 28; y += 6) {
        px(ctx, 3, y, 26, 1, '#6E5235');
        px(ctx, 3, y + 1, 26, 1, '#A9855C');
      }
      // Çapraz destek tahtası
      for (let i = 4; i < 27; i += 1) {
        px(ctx, i, i, 3, 2, '#B08B60');
        px(ctx, i, i + 2, 2, 1, '#6E5235');
      }
      // Dış ağır ahşap çerçeve
      px(ctx, 0, 0, 32, 4, '#B08B60');
      px(ctx, 0, 28, 32, 4, '#B08B60');
      px(ctx, 0, 0, 4, 32, '#B08B60');
      px(ctx, 28, 0, 4, 32, '#B08B60');
      px(ctx, 3, 3, 26, 1, '#6E5235');
      px(ctx, 3, 28, 26, 1, '#6E5235');
      px(ctx, 3, 3, 1, 26, '#6E5235');
      px(ctx, 28, 3, 1, 26, '#6E5235');
      // Köşe metal çiviler
      px(ctx, 1, 1, 2, 2, '#434A54');
      px(ctx, 29, 1, 2, 2, '#434A54');
      px(ctx, 1, 29, 2, 2, '#434A54');
      px(ctx, 29, 29, 2, 2, '#434A54');
      // Koyu kargo damgası
      px(ctx, 18, 7, 7, 4, '#4B3826');
      px(ctx, 19, 8, 5, 2, '#826341');
      return configurePixelTexture(c);
    }

    case 'port_concrete_barrier': {
      const [c, ctx] = createCanvas(32);
      // Üst 8px: sarı-siyah çapraz Jersey ikaz şeridi
      for (let y = 0; y < 8; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const yellow = ((x + y) >> 2) % 2 === 0;
          px(ctx, x, y, 1, 1, yellow ? '#C99D36' : '#2A3038');
        }
      }
      // Alt 24px: pürüzlü beton Jersey gövde
      px(ctx, 0, 8, 32, 24, '#8D96A0');
      px(ctx, 0, 8, 32, 2, '#A3ACB6');
      px(ctx, 0, 18, 32, 1, '#727B85');
      for (let y = 10; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 57);
          if (r > 0.80) px(ctx, x, y, 2, 2, '#A3ACB6');
          else if (r < 0.18) px(ctx, x, y, 2, 2, '#727B85');
        }
      }
      // Alt kir ve drenaj yuvaları
      px(ctx, 0, 27, 32, 5, '#5E6670');
      px(ctx, 5, 28, 4, 4, '#3F4650');
      px(ctx, 23, 28, 4, 4, '#3F4650');
      return configurePixelTexture(c);
    }

    case 'port_barrel_cluster': {
      const [c, ctx] = createCanvas(32);
      // Sol varil: paslı deniz-yeşili + orta beyaz şerit
      px(ctx, 0, 0, 16, 32, '#3D5E63');
      px(ctx, 0, 0, 2, 32, '#2B4448');
      px(ctx, 13, 0, 3, 32, '#2B4448');
      px(ctx, 4, 0, 3, 32, '#517980');
      px(ctx, 1, 12, 14, 7, '#B8C2C8');
      px(ctx, 1, 12, 2, 7, '#8E99A0');
      // Sağ varil: koyu paslı antrasit + orta sarı şerit
      px(ctx, 16, 0, 16, 32, '#454D57');
      px(ctx, 16, 0, 2, 32, '#2E343C');
      px(ctx, 29, 0, 3, 32, '#2E343C');
      px(ctx, 20, 0, 3, 32, '#5B6572');
      px(ctx, 17, 12, 14, 7, '#C99A32');
      px(ctx, 17, 12, 2, 7, '#997322');
      // İki varil arası gölge ve yatay metal nervür halkaları
      px(ctx, 15, 0, 2, 32, '#1E2329');
      for (const ry of [0, 9, 21, 30]) {
        px(ctx, 0, ry, 32, 2, '#293038');
        if (ry < 30) px(ctx, 0, ry + 2, 32, 1, '#636D78');
      }
      // Hafif pas lekeleri
      px(ctx, 6, 4, 2, 4, '#7E4A32');
      px(ctx, 24, 23, 3, 4, '#7E4A32');
      return configurePixelTexture(c);
    }

    case 'port_spawn_red': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#7E8791');
      for (let y = 0; y < 26; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 58);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#8E97A1');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#6E7781');
        }
      }
      // Üst bantta yıpranmış Kırmızı Sektör şeridi
      px(ctx, 0, 4, 32, 9, '#B83B3B');
      px(ctx, 0, 4, 32, 1, '#7A2424');
      px(ctx, 0, 12, 32, 2, '#7A2424');
      // Soluk kırmızı piksel yön okları
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 6, 4, 2, '#F2A4A0');
        px(ctx, x + 1, 8, 2, 2, '#F2A4A0');
      }
      // Hafif yıpranma pikselleri
      px(ctx, 11, 5, 2, 2, '#8F3333');
      px(ctx, 25, 10, 2, 2, '#8F3333');
      // Alt beton kaide
      px(ctx, 0, 26, 32, 6, '#5F6872');
      px(ctx, 0, 26, 32, 1, '#4C545E');
      return configurePixelTexture(c);
    }

    case 'port_spawn_blue': {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#7E8791');
      for (let y = 0; y < 26; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 59);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#8E97A1');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#6E7781');
        }
      }
      // Üst bantta yıpranmış Mavi Sektör şeridi
      px(ctx, 0, 4, 32, 9, '#3562B8');
      px(ctx, 0, 4, 32, 1, '#204182');
      px(ctx, 0, 12, 32, 2, '#204182');
      // Açık mavi piksel yön okları
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 6, 4, 2, '#A8CEFF');
        px(ctx, x + 1, 8, 2, 2, '#A8CEFF');
      }
      // Hafif yıpranma pikselleri
      px(ctx, 9, 5, 2, 2, '#2C5199');
      px(ctx, 23, 10, 2, 2, '#2C5199');
      // Alt beton kaide
      px(ctx, 0, 26, 32, 6, '#5F6872');
      px(ctx, 0, 26, 32, 1, '#4C545E');
      return configurePixelTexture(c);
    }

    default: {
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#DEC49C');
      return configurePixelTexture(c);
    }
  }
}

function generateMapTexture(
  materialId: MapMaterialId,
  style: VisualStyle = 'stylized',
  maxAnisotropy = 4
): THREE.CanvasTexture {
  if (isDesertMaterial(materialId)) {
    return generateDesertTexture(materialId, style, maxAnisotropy);
  }
  if (isSnowMaterial(materialId)) {
    return generateSnowTexture(materialId, style, maxAnisotropy);
  }
  if (style === 'classic') {
    activeStylizedLegacyContext = null;
    return generateLegacyMapTexture(materialId);
  }
  activeStylizedLegacyContext = {
    materialId,
    targetSize: 64,
    maxAnisotropy,
  };
  try {
    return generateLegacyMapTexture(materialId);
  } finally {
    activeStylizedLegacyContext = null;
  }
}

export interface CharacterSkinTextures {
  torso: THREE.CanvasTexture;
  headFront: THREE.CanvasTexture;
  headSide: THREE.CanvasTexture;
  limb: THREE.CanvasTexture;
  pants: THREE.CanvasTexture;
}

function drawDigitalCamo(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  palette: readonly [string, string, string, string],
  seed: number
): void {
  px(ctx, 0, 0, w, h, palette[0]);
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const r = hash2(x, y, seed);
      if (r > 0.72) px(ctx, x, y, 2, 2, palette[1]);
      else if (r < 0.24) px(ctx, x, y, 2, 2, palette[2]);
      else if (r > 0.48 && r < 0.56) px(ctx, x, y, 2, 2, palette[3]);
    }
  }
}

/**
 * v1.3.0 32×32 Dijital Kamuflaj & Operatöre Özel Asker Yüz/Uzuv Dokuları (DESIGN_SYSTEM.md §5.3):
 * - Kırmızı Takım: karbon-füme dijital kamuflaj + #DA463E / #FF6B63 yüksek görünürlüklü şeritler
 * - Mavi Takım: zeytin-çelik dijital kamuflaj + #3B82F6 / #60A5FA yüksek görünürlüklü şeritler
 */
function generateTeamSkin(
  team: TeamId,
  operatorId: OperatorId = DEFAULT_OPERATOR_ID
): CharacterSkinTextures {
  const isRed = team === 'red';
  const camo: readonly [string, string, string, string] = isRed
    ? ['#242933', '#333A47', '#1A1E26', '#454E5E']
    : ['#2B383B', '#3A4C52', '#1F2A2E', '#4E626A'];
  const vestBase = isRed ? '#363B38' : '#2E3B3E';
  const vestDark = isRed ? '#252A28' : '#212B2E';
  const vestHi = isRed ? '#4E5651' : '#45575B';
  const accent = isRed ? '#DA463E' : '#3B82F6';
  const accentBright = isRed ? '#FF6B63' : '#60A5FA';

  // 1. Torso (32×32): dijital kamuflaj + yaka + hücum yeleği tabanı + yüksek kontrastlı takım şeridi + kemer
  const [tc, tctx] = createCanvas(32);
  drawDigitalCamo(tctx, 32, 32, camo, isRed ? 201 : 301);
  // Omuz üstü parlak takım şeridi
  px(tctx, 0, 0, 32, 3, accent);
  px(tctx, 0, 0, 32, 1, accentBright);
  // Yelek alt tabanı
  px(tctx, 4, 5, 24, 19, vestBase);
  px(tctx, 6, 7, 20, 15, vestDark);
  // Yelek şeritleri ve MOLLE kayışları
  for (let y = 8; y < 20; y += 3) {
    px(tctx, 6, y, 20, 1, vestHi);
  }
  // Göğüs orta takım şeridi
  px(tctx, 11, 7, 10, 3, accent);
  px(tctx, 12, 7, 8, 1, accentBright);
  // Kemer & metal toka
  px(tctx, 0, 24, 32, 4, '#181B22');
  px(tctx, 12, 24, 8, 4, '#8A96A8');
  px(tctx, 14, 25, 4, 2, '#181B22');

  // 2. Head Front (32×32): belirgin piksel asker yüzü (kaş, göz, burun, çene) + operatör yüz detayları
  const [hfc, hfctx] = createCanvas(32);
  if (operatorId === 'kaplan') {
    // Kaplan yumuşak 3D yüz: sıcak ten, hafif çatık kararlı kaşlar, net gözler, yumuşak yanak/çene gölgeleri
    px(hfctx, 0, 0, 32, 32, '#E6A878');
    // Üst miğfer gölge geçişi
    px(hfctx, 0, 0, 32, 5, '#2B3238');
    px(hfctx, 0, 5, 32, 2, '#1B2025');
    px(hfctx, 0, 7, 32, 2, '#C8875B');
    // Yumuşak yanak ve çene kontur gölgeleri
    px(hfctx, 0, 7, 3, 25, '#BD7E53');
    px(hfctx, 29, 7, 3, 25, '#BD7E53');
    px(hfctx, 3, 18, 2, 11, '#D69567');
    px(hfctx, 27, 18, 2, 11, '#D69567');
    px(hfctx, 3, 25, 26, 4, '#CF9064');
    px(hfctx, 11, 25, 10, 3, '#DCA072');
    px(hfctx, 2, 28, 28, 4, '#B5764B');
    // Hafif çatık kararlı kalın kaşlar ve kaş altı yumuşak gölge
    px(hfctx, 6, 12, 7, 1, '#C9885C');
    px(hfctx, 19, 12, 7, 1, '#C9885C');
    px(hfctx, 5, 10, 5, 2, '#241712');
    px(hfctx, 9, 11, 5, 2, '#241712');
    px(hfctx, 22, 10, 5, 2, '#241712');
    px(hfctx, 18, 11, 5, 2, '#241712');
    // Net odaklanmış gözler
    px(hfctx, 6, 13, 6, 3, '#FAF7F5');
    px(hfctx, 20, 13, 6, 3, '#FAF7F5');
    px(hfctx, 9, 13, 3, 3, '#171110');
    px(hfctx, 20, 13, 3, 3, '#171110');
    px(hfctx, 9, 13, 1, 1, '#3A2E2C');
    px(hfctx, 22, 13, 1, 1, '#3A2E2C');
    px(hfctx, 6, 16, 6, 1, '#D39264');
    px(hfctx, 20, 16, 6, 1, '#D39264');
    // Yumuşak burun köprüsü ve gölgesi
    px(hfctx, 15, 14, 2, 4, '#D69466');
    px(hfctx, 14, 18, 4, 2, '#C58154');
    // Kararlı düz ağız ve alt dudak gölgesi
    px(hfctx, 11, 22, 10, 2, '#8F5132');
    px(hfctx, 11, 22, 1, 2, '#753E24');
    px(hfctx, 20, 22, 1, 2, '#753E24');
    px(hfctx, 13, 24, 6, 1, '#C28156');
    // 3D çene kayışı temas gölgesi (dış kenarlarda ince)
    px(hfctx, 0, 15, 2, 14, '#22272E');
    px(hfctx, 30, 15, 2, 14, '#22272E');
    px(hfctx, 2, 29, 28, 3, '#22272E');
  } else if (operatorId === 'tilki') {
    // Tilki yumuşak 3D yüz: sıcak keşif teni, 2 tonlu saç geçişi, çevik odaklanmış ifade
    px(hfctx, 0, 0, 32, 32, '#E8AC7E');
    // Üst 2 tonlu kısa dik saç ve alın geçiş gölgesi
    px(hfctx, 0, 0, 32, 6, '#2A221E');
    px(hfctx, 0, 6, 4, 6, '#2A221E');
    px(hfctx, 28, 6, 4, 6, '#2A221E');
    px(hfctx, 4, 6, 5, 2, '#2A221E');
    px(hfctx, 11, 6, 6, 3, '#2A221E');
    px(hfctx, 19, 6, 5, 2, '#2A221E');
    px(hfctx, 5, 2, 6, 3, '#42352E');
    px(hfctx, 14, 1, 6, 4, '#42352E');
    px(hfctx, 22, 2, 5, 3, '#42352E');
    px(hfctx, 15, 2, 3, 2, '#54443B');
    px(hfctx, 3, 8, 26, 2, '#CB8C60');
    // Yumuşak yanak ve çene kontur gölgeleri
    px(hfctx, 0, 11, 3, 21, '#C2845A');
    px(hfctx, 29, 11, 3, 21, '#C2845A');
    px(hfctx, 3, 19, 2, 10, '#D9996C');
    px(hfctx, 27, 19, 2, 10, '#D9996C');
    px(hfctx, 5, 18, 3, 1, '#F0BA8F');
    px(hfctx, 24, 18, 3, 1, '#F0BA8F');
    px(hfctx, 3, 25, 26, 4, '#D29368');
    px(hfctx, 12, 25, 8, 3, '#E0A376');
    px(hfctx, 2, 28, 28, 4, '#B97B51');
    // Keskin çevik kaşlar ve kaş altı yumuşak gölge
    px(hfctx, 6, 12, 7, 1, '#CC8D62');
    px(hfctx, 19, 12, 7, 1, '#CC8D62');
    px(hfctx, 5, 10, 6, 2, '#2A1D17');
    px(hfctx, 10, 11, 3, 2, '#2A1D17');
    px(hfctx, 21, 10, 6, 2, '#2A1D17');
    px(hfctx, 19, 11, 3, 2, '#2A1D17');
    // Canlı, net gözler
    px(hfctx, 6, 13, 6, 3, '#FAF7F5');
    px(hfctx, 20, 13, 6, 3, '#FAF7F5');
    px(hfctx, 8, 13, 3, 3, '#171110');
    px(hfctx, 21, 13, 3, 3, '#171110');
    px(hfctx, 8, 13, 1, 1, '#473A35');
    px(hfctx, 21, 13, 1, 1, '#473A35');
    px(hfctx, 6, 16, 6, 1, '#D5966A');
    px(hfctx, 20, 16, 6, 1, '#D5966A');
    // Yumuşak burun köprüsü ve gölgesi
    px(hfctx, 15, 14, 2, 4, '#D9986B');
    px(hfctx, 14, 18, 4, 2, '#C78559');
    // Kendinden emin hafif tebessümlü ağız
    px(hfctx, 11, 22, 10, 2, '#935536');
    px(hfctx, 11, 22, 1, 2, '#7B4227');
    px(hfctx, 20, 21, 2, 2, '#7B4227');
    px(hfctx, 13, 24, 6, 1, '#C4845A');
  } else if (operatorId === 'kurt') {
    // Kurt yumuşak 3D yüz: bronz komando teni, bandana alın geçişi, yoğun çatık bakış
    px(hfctx, 0, 0, 32, 32, '#DE9B6B');
    // Üst dağınık koyu saç + takım bandanası + bandana altı gölge
    px(hfctx, 0, 0, 32, 5, '#1F1916');
    px(hfctx, 5, 1, 7, 2, '#332924');
    px(hfctx, 18, 2, 8, 2, '#332924');
    px(hfctx, 0, 5, 32, 5, accent);
    px(hfctx, 0, 5, 32, 1, accentBright);
    px(hfctx, 0, 10, 32, 2, '#B57449');
    // Köşeli komando yanak ve hafif kirli sakal çene gölgeleri
    px(hfctx, 0, 10, 3, 22, '#B47348');
    px(hfctx, 29, 10, 3, 22, '#B47348');
    px(hfctx, 3, 19, 3, 9, '#CC8A5C');
    px(hfctx, 26, 19, 3, 9, '#CC8A5C');
    px(hfctx, 4, 24, 24, 5, '#C28054');
    px(hfctx, 11, 25, 10, 3, '#D29062');
    px(hfctx, 2, 28, 28, 4, '#A86940');
    // Sert çatık kalın kaşlar ve kaş altı gölge
    px(hfctx, 6, 12, 7, 1, '#BE7C50');
    px(hfctx, 19, 12, 7, 1, '#BE7C50');
    px(hfctx, 5, 10, 5, 2, '#1D130E');
    px(hfctx, 9, 11, 5, 2, '#1D130E');
    px(hfctx, 22, 10, 5, 2, '#1D130E');
    px(hfctx, 18, 11, 5, 2, '#1D130E');
    // Odaklanmış sert gözler
    px(hfctx, 6, 13, 6, 3, '#FAF7F5');
    px(hfctx, 20, 13, 6, 3, '#FAF7F5');
    px(hfctx, 9, 13, 3, 3, '#140F0E');
    px(hfctx, 20, 13, 3, 3, '#140F0E');
    px(hfctx, 9, 13, 1, 1, '#382D2B');
    px(hfctx, 22, 13, 1, 1, '#382D2B');
    px(hfctx, 6, 16, 6, 1, '#C48256');
    px(hfctx, 20, 16, 6, 1, '#C48256');
    // Belirgin burun köprüsü ve gölgesi
    px(hfctx, 15, 14, 2, 4, '#CE8B5D');
    px(hfctx, 14, 18, 4, 2, '#BA774B');
    // Ciddi kararlı düz ağız
    px(hfctx, 11, 22, 10, 2, '#86492B');
    px(hfctx, 11, 22, 1, 2, '#6B361D');
    px(hfctx, 20, 22, 1, 2, '#6B361D');
    px(hfctx, 13, 24, 6, 1, '#B6754B');
  } else {
    // Şahin yumuşak 3D yüz: deneyimli komutan teni, bere geçişi, sert kaşlar, gür katmanlı sakal ve bıyık
    px(hfctx, 0, 0, 32, 32, '#DFA071');
    // Taktik bere & takım şeridi + alın gölgesi
    px(hfctx, 0, 0, 32, 6, '#262B34');
    px(hfctx, 4, 1, 12, 2, '#363E4A');
    px(hfctx, 0, 6, 32, 2, accent);
    px(hfctx, 0, 6, 32, 1, accentBright);
    px(hfctx, 0, 8, 32, 2, '#BE7D52');
    // Şakak ve yanak yumuşak gölgeleri
    px(hfctx, 0, 8, 3, 24, '#B6774C');
    px(hfctx, 29, 8, 3, 24, '#B6774C');
    px(hfctx, 3, 14, 2, 7, '#CE8E60');
    px(hfctx, 27, 14, 2, 7, '#CE8E60');
    // Gür komutan kaşları ve kaş altı gölge
    px(hfctx, 6, 12, 7, 1, '#C28156');
    px(hfctx, 19, 12, 7, 1, '#C28156');
    px(hfctx, 5, 10, 8, 2, '#2D2018');
    px(hfctx, 19, 10, 8, 2, '#2D2018');
    px(hfctx, 7, 10, 3, 1, '#4A3A2E');
    px(hfctx, 22, 10, 3, 1, '#4A3A2E');
    // Otoriter odaklanmış gözler
    px(hfctx, 6, 13, 6, 3, '#FAF7F5');
    px(hfctx, 20, 13, 6, 3, '#FAF7F5');
    px(hfctx, 9, 13, 3, 3, '#16100F');
    px(hfctx, 20, 13, 3, 3, '#16100F');
    px(hfctx, 9, 13, 1, 1, '#3C302C');
    px(hfctx, 22, 13, 1, 1, '#3C302C');
    px(hfctx, 6, 16, 6, 1, '#C7865A');
    px(hfctx, 20, 16, 6, 1, '#C7865A');
    // Güçlü burun köprüsü ve gölgesi
    px(hfctx, 15, 14, 2, 4, '#CE8D60');
    px(hfctx, 14, 18, 4, 2, '#BB7A4E');
    // 3D sakal & bıyıkla doğal birleşen katmanlı gür sakal
    px(hfctx, 2, 17, 3, 4, '#4B392C');
    px(hfctx, 27, 17, 3, 4, '#4B392C');
    px(hfctx, 1, 20, 30, 12, '#3A2C22');
    px(hfctx, 0, 20, 3, 12, '#261C15');
    px(hfctx, 29, 20, 3, 12, '#261C15');
    px(hfctx, 2, 29, 28, 3, '#261C15');
    px(hfctx, 6, 20, 20, 3, '#544235');
    px(hfctx, 8, 20, 16, 1, '#634F40');
    px(hfctx, 11, 23, 10, 2, '#231912');
    px(hfctx, 13, 24, 6, 1, '#7A4831');
    px(hfctx, 6, 25, 20, 4, '#49382C');
    px(hfctx, 11, 26, 10, 2, '#574437');
  }

  // 3. Head Side (32×32)
  const [hsc, hsctx] = createCanvas(32);
  if (operatorId === 'kaplan') {
    px(hsctx, 0, 0, 32, 32, '#D9986A');
    px(hsctx, 0, 0, 32, 16, '#2B3136');
    px(hsctx, 0, 10, 32, 3, accent);
    px(hsctx, 12, 16, 6, 16, '#181C20');
  } else if (operatorId === 'tilki') {
    px(hsctx, 0, 0, 32, 32, '#DCA072');
    px(hsctx, 0, 26, 32, 6, '#C2845A');
    px(hsctx, 0, 0, 32, 13, '#2A221E');
    px(hsctx, 4, 2, 10, 4, '#42352E');
    px(hsctx, 18, 4, 9, 4, '#42352E');
    px(hsctx, 0, 13, 6, 9, '#2A221E');
    px(hsctx, 0, 13, 32, 2, '#BE8056');
    px(hsctx, 9, 12, 14, 12, '#1E242E');
    px(hsctx, 10, 13, 12, 10, '#2D3542');
    px(hsctx, 13, 15, 6, 6, accent);
  } else if (operatorId === 'kurt') {
    px(hsctx, 0, 0, 32, 32, '#D39162');
    px(hsctx, 0, 26, 32, 6, '#B47348');
    px(hsctx, 0, 0, 32, 6, '#1F1916');
    px(hsctx, 6, 1, 10, 3, '#332924');
    px(hsctx, 0, 6, 32, 5, accent);
    px(hsctx, 0, 6, 32, 1, accentBright);
    px(hsctx, 0, 11, 32, 2, '#A86940');
    px(hsctx, 12, 11, 5, 5, '#1F1916');
    px(hsctx, 11, 16, 8, 8, '#C28054');
  } else if (operatorId === 'sahin') {
    px(hsctx, 0, 0, 32, 32, '#D49466');
    px(hsctx, 0, 0, 32, 9, '#262B34');
    px(hsctx, 5, 2, 12, 3, '#353D49');
    px(hsctx, 0, 9, 32, 2, accent);
    px(hsctx, 0, 9, 32, 1, accentBright);
    px(hsctx, 0, 11, 32, 2, '#B6774C');
    px(hsctx, 0, 12, 9, 9, '#3A2C22');
    px(hsctx, 12, 14, 8, 6, '#BE7E53');
    px(hsctx, 0, 20, 32, 12, '#3A2C22');
    px(hsctx, 0, 20, 32, 2, '#4D3B2E');
    px(hsctx, 0, 28, 32, 4, '#291E16');
  }

  // 4. Arm/Limb (32×32): operatöre özel kol + pazubantı + eldiven
  const [lc, lctx] = createCanvas(32);
  if (operatorId === 'kurt') {
    // Kurt: açık kaslı ten kol + üstte kısa kol bandı + bilek sargısı + parmaksız eldiven
    px(lctx, 0, 0, 32, 32, '#E3A373');
    px(lctx, 0, 0, 32, 6, camo[0]);
    px(lctx, 0, 4, 32, 3, accent);
    px(lctx, 0, 11, 32, 2, '#C78355');
    // Kumaş bilek sargısı (takım rengi + siyah)
    px(lctx, 0, 21, 32, 4, '#181C22');
    px(lctx, 0, 22, 32, 2, accent);
    // Parmaksız komando eldiveni
    px(lctx, 0, 25, 32, 4, '#1E222A');
    px(lctx, 0, 29, 32, 3, '#E3A373');
  } else {
    drawDigitalCamo(lctx, 32, 32, camo, isRed ? 204 : 304);
    // Yüksek görünürlüklü takım kol pazubantı
    px(lctx, 0, 5, 32, 5, accent);
    px(lctx, 0, 5, 32, 1, accentBright);
    if (operatorId === 'tilki') {
      // Kıvrık kol + yarım parmak hafif eldiven
      px(lctx, 0, 17, 32, 7, '#E3A373');
      px(lctx, 0, 21, 32, 2, '#1F242D'); // saat
      px(lctx, 0, 24, 32, 5, '#252B34');
      px(lctx, 0, 29, 32, 3, '#E3A373');
    } else if (operatorId === 'sahin') {
      // Ağır zırhlı manşet + güçlendirilmiş eldiven
      px(lctx, 0, 18, 32, 6, '#3B4250');
      px(lctx, 0, 20, 32, 2, '#64748B');
      px(lctx, 0, 24, 32, 8, '#171A21');
    } else {
      // Kaplan: taktik bileklik + siyah tam parmak eldiven
      px(lctx, 0, 21, 32, 2, '#475569');
      px(lctx, 0, 23, 32, 9, '#161920');
      px(lctx, 4, 25, 24, 2, '#2B313D');
    }
  }

  // 5. Pants & Boots (32×32): 32×32 dijital kamuflaj + dizlik + ağır taktik bot
  const [pc, pctx] = createCanvas(32);
  drawDigitalCamo(pctx, 32, 32, camo, isRed ? 205 : 305);
  // Yan dikişte ince takım şeridi
  px(pctx, 0, 2, 3, 18, accent);
  // Koruyucu dizlik
  px(pctx, 4, 10, 24, 6, '#232830');
  px(pctx, 6, 11, 20, 4, '#39414E');
  // Taktik bot (ağır tabanlı)
  px(pctx, 0, 22, 32, 10, '#1B1E24');
  px(pctx, 0, 22, 32, 2, '#343A46');
  px(pctx, 0, 29, 32, 3, '#101216');

  return {
    torso: configurePixelTexture(tc, false),
    headFront: configurePixelTexture(hfc, false),
    headSide: configurePixelTexture(hsc, false),
    limb: configurePixelTexture(lc, false),
    pants: configurePixelTexture(pc, false),
  };
}

/**
 * 64×64 mat ripstop taktik kumaş dokusu (VISUAL_STYLE_V1_5_0.md §3.2 & §3.4).
 */
function drawRipstopFabric(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: string,
  weaveLight: string,
  seamShadow: string,
  seed: number
): void {
  px(ctx, 0, 0, w, h, base);
  for (let y = 0; y < h; y += 4) {
    px(ctx, 0, y, w, 1, seamShadow);
  }
  for (let x = 0; x < w; x += 4) {
    px(ctx, x, 0, 1, h, seamShadow);
  }
  for (let y = 1; y < h; y += 4) {
    for (let x = 1; x < w; x += 4) {
      const r = hash2(x, y, seed);
      if (r > 0.56) {
        px(ctx, x, y, 2, 2, weaveLight);
      } else if (r < 0.16) {
        px(ctx, x + 1, y + 1, 2, 1, seamShadow);
      }
    }
  }
}

/**
 * v1.6.0 Stilize 64×64 4 Operatör Dokusu (SNOW_BASE_SPEC_V1_6_0.md §5.1):
 * - ACESFilmic altında karanlık sığınak, sıcak kumtaşı ve parlak kar önünde net seçilen
 *   aydınlık orta-ton ripstop kumaş + aydınlık ekipman (#3E4652/#525D6D/#677488)
 * - Genişletilmiş yüksek doygunluklu Al-Kırmızı (#F04438/#FF7A70) ve Kobalt Mavi (#3B82F6/#7CC4FF) takım şeritleri
 */
function generateStylizedTeamSkin(
  team: TeamId,
  operatorId: OperatorId = DEFAULT_OPERATOR_ID,
  maxAnisotropy = 4
): CharacterSkinTextures {
  const isRed = team === 'red';
  const uniformBase = isRed ? '#58464B' : '#435F7D';
  const uniformLight = isRed ? '#6E585E' : '#57789C';
  const uniformShadow = isRed ? '#403236' : '#314760';
  const vestBase = isRed ? '#6E484B' : '#486A90';
  const vestPlate = isRed ? '#85575B' : '#5D84B0';
  const vestPouchShadow = isRed ? '#4F3437' : '#354F6E';
  const accent = isRed ? '#F04438' : '#3B82F6';
  const accentBright = isRed ? '#FF7A70' : '#7CC4FF';
  const accentShadow = isRed ? '#B52620' : '#1D4ED8';
  const gearBase = '#3E4652';
  const gearMid = '#525D6D';
  const gearLight = '#677488';

  // 1. Torso (64×64): mat ripstop kumaş + plaka taşıyıcı + 3'lü şarjör cebi + genişletilmiş Velcro & göğüs yaması
  const [tc, tctx] = createCanvas(64);
  drawRipstopFabric(tctx, 64, 64, uniformBase, uniformLight, uniformShadow, isRed ? 801 : 901);
  // Omuz üstü Velcro takım bandı (8px: y 0..8)
  px(tctx, 0, 0, 64, 8, accent);
  px(tctx, 0, 0, 64, 2, accentBright);
  px(tctx, 0, 7, 64, 1, accentShadow);
  // Hücum yeleği tabanı ve plaka
  px(tctx, 8, 10, 48, 38, vestBase);
  px(tctx, 10, 12, 44, 34, vestPouchShadow);
  px(tctx, 13, 13, 38, 19, vestPlate);
  // Omuz askıları ve MOLLE yatay dikiş hatları
  px(tctx, 12, 8, 8, 8, vestPouchShadow);
  px(tctx, 44, 8, 8, 8, vestPouchShadow);
  for (let y = 23; y <= 30; y += 4) {
    px(tctx, 14, y, 36, 1, vestPouchShadow);
    px(tctx, 14, y + 1, 36, 1, uniformLight);
  }
  // Göğüs orta yüksek kontrast takım yaması (28×8: x 18..46, y 14..22)
  px(tctx, 18, 14, 28, 8, accent);
  px(tctx, 19, 14, 26, 2, accentBright);
  px(tctx, 18, 21, 28, 1, accentShadow);
  // 3'lü şarjör cebi üst kapak ve dikiş çizgileri
  for (let i = 0; i < 3; i += 1) {
    const px0 = 13 + i * 13;
    px(tctx, px0, 33, 11, 13, vestBase);
    px(tctx, px0, 33, 11, 4, vestPlate);
    px(tctx, px0, 37, 11, 1, vestPouchShadow);
    px(tctx, px0 + 4, 36, 3, 3, accent);
  }
  // Operatöre özel yelek vurgusu
  if (operatorId === 'sahin') {
    // Ağır balistik göğüs perçinleri
    px(tctx, 15, 14, 2, 2, '#94A3B8');
    px(tctx, 47, 14, 2, 2, '#94A3B8');
    px(tctx, 15, 30, 2, 2, '#94A3B8');
    px(tctx, 47, 30, 2, 2, '#94A3B8');
  } else if (operatorId === 'kurt') {
    // Çapraz göğüs kayışı
    for (let i = 0; i < 34; i += 1) {
      px(tctx, 12 + i, 12 + Math.floor(i * 0.9), 4, 2, gearBase);
    }
  } else if (operatorId === 'tilki') {
    // Göğüs telsiz cebi ve omuz kablo kılavuzu
    px(tctx, 13, 14, 8, 12, gearBase);
    px(tctx, 15, 10, 2, 6, gearLight);
    px(tctx, 15, 16, 4, 2, accentBright);
  }
  // Bel kemeri + fırçalanmış çelik toka (#3E4652 / #525D6D / #677488)
  px(tctx, 0, 48, 64, 8, gearBase);
  px(tctx, 0, 48, 64, 1, gearLight);
  px(tctx, 24, 48, 16, 8, '#94A3B8');
  px(tctx, 25, 49, 14, 6, gearMid);
  px(tctx, 28, 50, 8, 4, gearBase);

  // 2. Head Front (64×64): aydınlık stilize ten (#EBB082–#F4BD92) + operatör karakter detayları
  const [hfc, hfctx] = createCanvas(64);
  const f = (x: number, y: number, w: number, h: number, color: string) =>
    px(hfctx, x * 2, y * 2, w * 2, h * 2, color);

  if (operatorId === 'kaplan') {
    px(hfctx, 0, 0, 64, 64, '#F1B98D');
    // Aydınlık arduvaz miğfer kenarı + gölge geçişi
    f(0, 0, 32, 5, gearMid);
    px(hfctx, 0, 8, 64, 2, gearLight);
    f(0, 5, 32, 2, gearBase);
    f(0, 7, 32, 2, '#D89A6E');
    // Yumuşak elmacık/yanak/çene düzlemleri
    f(0, 7, 3, 25, '#CE9064');
    f(29, 7, 3, 25, '#CE9064');
    f(3, 17, 3, 11, '#E2A478');
    f(26, 17, 3, 11, '#E2A478');
    px(hfctx, 10, 34, 8, 4, '#F7CAA2');
    px(hfctx, 46, 34, 8, 4, '#F7CAA2');
    f(3, 25, 26, 4, '#DC9F73');
    f(11, 25, 10, 3, '#EBB082');
    f(2, 28, 28, 4, '#C6875C');
    // Kararlı kaşlar + kaş altı gölge
    f(6, 12, 7, 1, '#D6986C');
    f(19, 12, 7, 1, '#D6986C');
    f(5, 10, 5, 2, '#2B1D17');
    f(9, 11, 5, 2, '#2B1D17');
    f(22, 10, 5, 2, '#2B1D17');
    f(18, 11, 5, 2, '#2B1D17');
    // Net odaklanmış gözler + hafif iris parlaması
    f(6, 13, 6, 3, '#FAF7F5');
    f(20, 13, 6, 3, '#FAF7F5');
    f(9, 13, 3, 3, '#171110');
    f(20, 13, 3, 3, '#171110');
    px(hfctx, 19, 27, 2, 2, '#64748B');
    px(hfctx, 41, 27, 2, 2, '#64748B');
    f(6, 16, 6, 1, '#DE9F72');
    f(20, 16, 6, 1, '#DE9F72');
    // Burun köprüsü ışık/gölge düzlemleri
    px(hfctx, 30, 28, 4, 9, '#F7C9A1');
    px(hfctx, 29, 36, 6, 3, '#D29064');
    // Kararlı ağız
    f(11, 22, 10, 2, '#9A5B3B');
    f(11, 22, 1, 2, '#7D4428');
    f(20, 22, 1, 2, '#7D4428');
    f(13, 24, 6, 1, '#CE8E62');
    // Çene kayışı temas gölgesi
    f(0, 15, 2, 14, gearBase);
    f(30, 15, 2, 14, gearBase);
    f(2, 29, 28, 3, gearBase);
  } else if (operatorId === 'tilki') {
    px(hfctx, 0, 0, 64, 64, '#F4BD92');
    // 64×64 çok tonlu stilize saç tutamları
    f(0, 0, 32, 6, '#322924');
    f(0, 6, 4, 6, '#322924');
    f(28, 6, 4, 6, '#322924');
    f(4, 6, 5, 2, '#322924');
    f(11, 6, 6, 3, '#322924');
    f(19, 6, 5, 2, '#322924');
    px(hfctx, 8, 2, 12, 7, '#483A32');
    px(hfctx, 26, 1, 14, 9, '#483A32');
    px(hfctx, 44, 3, 12, 7, '#483A32');
    px(hfctx, 12, 3, 5, 4, '#5E4D42');
    px(hfctx, 30, 2, 6, 5, '#5E4D42');
    px(hfctx, 48, 4, 4, 4, '#5E4D42');
    f(3, 8, 26, 2, '#DA9D72');
    // Yanak / çene düzlemleri
    f(0, 11, 3, 21, '#D2946A');
    f(29, 11, 3, 21, '#D2946A');
    f(3, 19, 2, 10, '#E4A87C');
    f(27, 19, 2, 10, '#E4A87C');
    px(hfctx, 10, 35, 8, 3, '#F9CEA8');
    px(hfctx, 46, 35, 8, 3, '#F9CEA8');
    f(3, 25, 26, 4, '#DEA278');
    f(12, 25, 8, 3, '#ECB286');
    f(2, 28, 28, 4, '#C98B62');
    // Keskin çevik kaşlar
    f(6, 12, 7, 1, '#DA9C72');
    f(19, 12, 7, 1, '#DA9C72');
    f(5, 10, 6, 2, '#33241D');
    f(10, 11, 3, 2, '#33241D');
    f(21, 10, 6, 2, '#33241D');
    f(19, 11, 3, 2, '#33241D');
    // Gözler
    f(6, 13, 6, 3, '#FAF7F5');
    f(20, 13, 6, 3, '#FAF7F5');
    f(8, 13, 3, 3, '#171110');
    f(21, 13, 3, 3, '#171110');
    px(hfctx, 17, 27, 2, 2, '#64748B');
    px(hfctx, 43, 27, 2, 2, '#64748B');
    f(6, 16, 6, 1, '#E2A57A');
    f(20, 16, 6, 1, '#E2A57A');
    px(hfctx, 30, 28, 4, 9, '#F9CEA8');
    px(hfctx, 29, 36, 6, 3, '#D59469');
    f(11, 22, 10, 2, '#9E5E3F');
    f(20, 21, 2, 2, '#86492D');
    f(13, 24, 6, 1, '#D2946A');
  } else if (operatorId === 'kurt') {
    px(hfctx, 0, 0, 64, 64, '#EBB082');
    // Dağınık koyu saç + kırışıklıklı takım bandanası
    f(0, 0, 32, 5, '#2C231E');
    px(hfctx, 10, 2, 14, 5, '#42352E');
    px(hfctx, 36, 3, 16, 5, '#42352E');
    f(0, 5, 32, 5, accent);
    px(hfctx, 0, 10, 64, 2, accentBright);
    px(hfctx, 6, 14, 22, 1, accentShadow);
    px(hfctx, 34, 16, 24, 1, accentShadow);
    px(hfctx, 0, 19, 64, 1, accentShadow);
    f(0, 10, 32, 2, '#CA895E');
    // Köşeli yanak + hafif kirli sakal/çene gölgesi
    f(0, 10, 3, 22, '#C7875C');
    f(29, 10, 3, 22, '#C7875C');
    f(3, 19, 3, 9, '#DC9C70');
    f(26, 19, 3, 9, '#DC9C70');
    f(4, 24, 24, 5, '#CC8C62');
    for (let y = 46; y < 60; y += 2) {
      for (let x = 8; x < 56; x += 3) {
        if (hash2(x, y, 821) > 0.52) {
          px(hfctx, x, y, 1, 1, '#6B4B37');
        }
      }
    }
    f(2, 28, 28, 4, '#BC7E54');
    // Sert odaklanmış kaşlar & gözler
    f(6, 12, 7, 1, '#D09064');
    f(19, 12, 7, 1, '#D09064');
    f(5, 10, 5, 2, '#271B15');
    f(9, 11, 5, 2, '#271B15');
    f(22, 10, 5, 2, '#271B15');
    f(18, 11, 5, 2, '#271B15');
    f(6, 13, 6, 3, '#FAF7F5');
    f(20, 13, 6, 3, '#FAF7F5');
    f(9, 13, 3, 3, '#140F0E');
    f(20, 13, 3, 3, '#140F0E');
    px(hfctx, 19, 27, 2, 2, '#525B68');
    px(hfctx, 41, 27, 2, 2, '#525B68');
    f(6, 16, 6, 1, '#D59468');
    f(20, 16, 6, 1, '#D59468');
    px(hfctx, 30, 28, 4, 9, '#F3BE92');
    px(hfctx, 29, 36, 6, 3, '#C9895D');
    f(11, 22, 10, 2, '#915233');
    f(13, 24, 6, 1, '#C7865B');
  } else {
    // Şahin: mat yün bere + takım bandı + çok katmanlı gür sakal/bıyık
    px(hfctx, 0, 0, 64, 64, '#EEB385');
    f(0, 0, 32, 6, gearBase);
    for (let y = 0; y < 12; y += 2) {
      for (let x = 0; x < 64; x += 4) {
        if (hash2(x, y, 831) > 0.6) px(hfctx, x, y, 2, 1, gearMid);
      }
    }
    f(0, 6, 32, 2, accent);
    px(hfctx, 0, 12, 64, 2, accentBright);
    f(0, 8, 32, 2, '#CF8F64');
    f(0, 8, 3, 24, '#C8895E');
    f(29, 8, 3, 24, '#C8895E');
    // Kaşlar ve gözler
    f(6, 12, 7, 1, '#D39368');
    f(19, 12, 7, 1, '#D39368');
    f(5, 10, 8, 2, '#3A2A20');
    f(19, 10, 8, 2, '#3A2A20');
    px(hfctx, 14, 20, 6, 2, '#735A47');
    px(hfctx, 44, 20, 6, 2, '#735A47');
    f(6, 13, 6, 3, '#FAF7F5');
    f(20, 13, 6, 3, '#FAF7F5');
    f(9, 13, 3, 3, '#16100F');
    f(20, 13, 3, 3, '#16100F');
    f(6, 16, 6, 1, '#D8976B');
    f(20, 16, 6, 1, '#D8976B');
    px(hfctx, 30, 28, 4, 9, '#F5C296');
    px(hfctx, 29, 36, 6, 3, '#CC8B60');
    // Çok katmanlı 64×64 sakal ve bıyık tel gölgeleri
    f(2, 17, 3, 4, '#594435');
    f(27, 17, 3, 4, '#594435');
    f(1, 20, 30, 12, '#433226');
    f(0, 20, 3, 12, '#31231A');
    f(29, 20, 3, 12, '#31231A');
    f(2, 29, 28, 3, '#31231A');
    for (let y = 40; y < 62; y += 2) {
      for (let x = 4; x < 60; x += 2) {
        const r = hash2(x, y, 832);
        if (r > 0.78) px(hfctx, x, y, 1, 3, '#755C49');
        else if (r > 0.48) px(hfctx, x, y, 1, 3, '#594435');
      }
    }
    f(11, 23, 10, 2, '#2B1F17');
    f(13, 24, 6, 1, '#8A543B');
  }

  // 3. Head Side (64×64)
  const [hsc, hsctx] = createCanvas(64);
  const hs = (x: number, y: number, w: number, h: number, color: string) =>
    px(hsctx, x * 2, y * 2, w * 2, h * 2, color);
  if (operatorId === 'kaplan') {
    px(hsctx, 0, 0, 64, 64, '#ECB184');
    hs(0, 0, 32, 16, gearMid);
    hs(0, 10, 32, 3, accent);
    px(hsctx, 0, 20, 64, 2, accentBright);
    hs(12, 16, 6, 16, gearBase);
  } else if (operatorId === 'tilki') {
    px(hsctx, 0, 0, 64, 64, '#F1B98E');
    hs(0, 26, 32, 6, '#D2946A');
    hs(0, 0, 32, 13, '#322924');
    hs(4, 2, 10, 4, '#483A32');
    hs(18, 4, 9, 4, '#5E4D42');
    hs(0, 13, 6, 9, '#322924');
    hs(0, 13, 32, 2, '#CE9066');
    hs(9, 12, 14, 12, gearBase);
    hs(10, 13, 12, 10, gearMid);
    hs(13, 15, 6, 6, accent);
    px(hsctx, 26, 30, 12, 2, accentBright);
  } else if (operatorId === 'kurt') {
    px(hsctx, 0, 0, 64, 64, '#EBB082');
    hs(0, 26, 32, 6, '#C7875C');
    hs(0, 0, 32, 6, '#2C231E');
    hs(6, 1, 10, 3, '#42352E');
    hs(0, 6, 32, 5, accent);
    px(hsctx, 0, 12, 64, 2, accentBright);
    px(hsctx, 0, 20, 64, 2, accentShadow);
    hs(0, 11, 32, 2, '#BC7E54');
    hs(12, 11, 5, 5, '#2C231E');
    hs(11, 16, 8, 8, '#D59568');
  } else {
    px(hsctx, 0, 0, 64, 64, '#EDB284');
    hs(0, 0, 32, 9, gearBase);
    hs(5, 2, 12, 3, gearMid);
    hs(0, 9, 32, 2, accent);
    px(hsctx, 0, 18, 64, 2, accentBright);
    hs(0, 11, 32, 2, '#C8895E');
    hs(0, 12, 9, 9, '#433226');
    hs(12, 14, 8, 6, '#D09064');
    hs(0, 20, 32, 12, '#433226');
    hs(0, 20, 32, 2, '#594435');
    hs(0, 28, 32, 4, '#31231A');
  }

  // 4. Arm / Limb (64×64): ripstop kol / açık kol + genişletilmiş 13px pazubantı (y: 9..22) + aydınlık eldiven
  const [lc, lctx] = createCanvas(64);
  if (operatorId === 'kurt') {
    px(lctx, 0, 0, 64, 64, '#F0B78A');
    px(lctx, 0, 0, 64, 12, uniformBase);
    px(lctx, 0, 9, 64, 13, accent);
    px(lctx, 0, 9, 64, 3, accentBright);
    px(lctx, 0, 21, 64, 1, accentShadow);
    // Kaslı kol hacim gölgesi
    px(lctx, 0, 24, 64, 4, '#D39367');
    px(lctx, 8, 28, 48, 3, '#F6C59C');
    // Kumaş bilek sargısı
    px(lctx, 0, 42, 64, 8, gearBase);
    px(lctx, 0, 44, 64, 4, accent);
    // Parmaksız komando eldiveni
    px(lctx, 0, 50, 64, 8, gearBase);
    px(lctx, 8, 52, 48, 3, gearMid);
    px(lctx, 0, 58, 64, 6, '#F0B78A');
  } else {
    drawRipstopFabric(lctx, 64, 64, uniformBase, uniformLight, uniformShadow, isRed ? 804 : 904);
    // Genişletilmiş yüksek görünürlüklü takım kol pazubantı (13px: y 9..22, üst 3px accentBright)
    px(lctx, 0, 9, 64, 13, accent);
    px(lctx, 0, 9, 64, 3, accentBright);
    px(lctx, 0, 21, 64, 1, accentShadow);
    if (operatorId === 'tilki') {
      // Kıvrık kol manşet gölgesi + açık önkol + saat + yarım parmak eldiven
      px(lctx, 0, 32, 64, 4, uniformShadow);
      px(lctx, 0, 36, 64, 12, '#F2BA8E');
      px(lctx, 0, 42, 64, 4, gearBase);
      px(lctx, 22, 41, 14, 6, '#38BDF8');
      px(lctx, 0, 48, 64, 10, gearBase);
      px(lctx, 8, 50, 48, 3, gearMid);
      px(lctx, 0, 58, 64, 6, '#F2BA8E');
    } else if (operatorId === 'sahin') {
      // Ağır zırhlı bileklik manşeti + güçlendirilmiş eldiven
      px(lctx, 0, 36, 64, 12, gearMid);
      px(lctx, 0, 40, 64, 4, gearLight);
      px(lctx, 0, 48, 64, 16, gearBase);
      px(lctx, 8, 52, 48, 4, gearMid);
    } else {
      // Kaplan: taktik bileklik + tam parmak eldiven boğumları
      px(lctx, 0, 42, 64, 4, gearLight);
      px(lctx, 0, 46, 64, 18, gearBase);
      for (let kx = 8; kx <= 48; kx += 12) {
        px(lctx, kx, 50, 8, 4, gearMid);
      }
    }
  }

  // 5. Pants & Boots (64×64): ripstop pantolon + her iki yan kenarda 10px takım şeridi + aydınlık dizlik & bot
  const [pc, pctx] = createCanvas(64);
  drawRipstopFabric(pctx, 64, 64, uniformBase, uniformLight, uniformShadow, isRed ? 805 : 905);
  // Sol yan kenar takım şeridi (10px: x 0..10, y 4..42)
  px(pctx, 0, 4, 10, 38, accent);
  px(pctx, 0, 4, 3, 38, accentBright);
  px(pctx, 9, 4, 1, 38, accentShadow);
  // Sağ yan kenar takım şeridi (10px: x 54..64, y 4..42)
  px(pctx, 54, 4, 10, 38, accent);
  px(pctx, 61, 4, 3, 38, accentBright);
  px(pctx, 54, 4, 1, 38, accentShadow);
  // Koruyucu dizlik (#3E4652 / #525D6D / #677488)
  px(pctx, 10, 20, 44, 12, gearBase);
  px(pctx, 14, 22, 36, 8, gearMid);
  px(pctx, 14, 22, 36, 2, gearLight);
  // Taktik bot + bağcık + kalın kauçuk dış taban
  px(pctx, 0, 44, 64, 20, gearBase);
  px(pctx, 0, 44, 64, 4, gearMid);
  for (let ly = 49; ly <= 55; ly += 3) {
    px(pctx, 22, ly, 20, 1, gearLight);
  }
  px(pctx, 0, 58, 64, 6, '#2F3640');

  return {
    torso: configureStylizedTexture(tc, false, maxAnisotropy),
    headFront: configureStylizedTexture(hfc, false, maxAnisotropy),
    headSide: configureStylizedTexture(hsc, false, maxAnisotropy),
    limb: configureStylizedTexture(lc, false, maxAnisotropy),
    pants: configureStylizedTexture(pc, false, maxAnisotropy),
  };
}

function generateDummyTextures(): { torso: THREE.CanvasTexture; head: THREE.CanvasTexture } {
  // Yüksek kontrastlı sarı-kırmızı hedef tahtası gövde
  const [tc, tctx] = createCanvas(16);
  px(tctx, 0, 0, 16, 16, '#EAB308');
  px(tctx, 1, 1, 14, 14, '#FDE047');
  px(tctx, 3, 3, 10, 10, '#FAF7F5');
  px(tctx, 5, 5, 6, 6, '#DA463E');
  px(tctx, 7, 7, 2, 2, '#FAF7F5');

  const [hc, hctx] = createCanvas(16);
  px(hctx, 0, 0, 16, 16, '#CA8A04');
  px(hctx, 2, 2, 12, 12, '#FACC15');
  px(hctx, 4, 5, 2, 2, '#1C1818');
  px(hctx, 10, 5, 2, 2, '#1C1818');
  px(hctx, 5, 10, 6, 2, '#DA463E');

  return {
    torso: configurePixelTexture(tc, false),
    head: configurePixelTexture(hc, false),
  };
}

/**
 * 16×16 kırmızı 12 cal pixel-art fişek kovanı dokusu (DESIGN_SYSTEM.md §6.2 A):
 * Yatay 2px yiv şeritleri (#DA463E / #B82822), üst ışık yansıması (#F06058),
 * ön koyu kapatma bandı (#6E1616) ve arka pirinç geçişi (#E4B84D).
 */
export function createShotgunShellTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(
      new Uint8Array([0xda, 0x46, 0x3e, 0xff]),
      1,
      1
    );
    fallback.magFilter = THREE.NearestFilter;
    fallback.minFilter = THREE.NearestFilter;
    fallback.generateMipmaps = false;
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return fallback;
  }

  const [c, ctx] = createCanvas(16);
  px(ctx, 0, 0, 16, 16, '#DA463E');
  // Yatay 2px yiv şeritleri
  for (let y = 0; y < 16; y += 4) {
    px(ctx, 0, y + 2, 16, 2, '#B82822');
  }
  // Üst ışık yansıması (2px)
  px(ctx, 0, 0, 16, 2, '#F06058');
  // Ön koyu kırmızı kapalı ağız bandı (2px)
  px(ctx, 0, 0, 2, 16, '#6E1616');
  // Arka pirinç geçişi (3px)
  px(ctx, 13, 0, 3, 16, '#E4B84D');
  px(ctx, 13, 0, 1, 16, '#A67C23');
  return configurePixelTexture(c, false);
}

export class TextureAtlas {
  private readonly mapTextures = new Map<string, THREE.CanvasTexture>();
  private readonly teamSkins = new Map<string, CharacterSkinTextures>();
  private dummyTextures: { torso: THREE.CanvasTexture; head: THREE.CanvasTexture } | null = null;
  private shotgunShellTexture: THREE.Texture | null = null;
  private maxAnisotropy = 4;

  public setMaxAnisotropy(maxAnisotropy: number): void {
    const clamped = Math.max(1, Math.min(4, Math.floor(maxAnisotropy || 1)));
    this.maxAnisotropy = clamped;
    for (const [key, tex] of this.mapTextures.entries()) {
      if (key.startsWith('stylized:')) {
        tex.anisotropy = clamped;
        tex.needsUpdate = true;
      }
    }
    for (const [key, skin] of this.teamSkins.entries()) {
      if (key.startsWith('stylized:')) {
        skin.torso.anisotropy = clamped;
        skin.headFront.anisotropy = clamped;
        skin.headSide.anisotropy = clamped;
        skin.limb.anisotropy = clamped;
        skin.pants.anisotropy = clamped;
      }
    }
  }

  public getMapTexture(
    materialId: MapMaterialId,
    style: VisualStyle = 'stylized'
  ): THREE.CanvasTexture {
    const key = `${style}:${materialId}`;
    let tex = this.mapTextures.get(key);
    if (!tex) {
      tex = generateMapTexture(materialId, style, this.maxAnisotropy);
      this.mapTextures.set(key, tex);
    }
    return tex;
  }

  public getTeamSkin(
    team: TeamId,
    operatorId: OperatorId = DEFAULT_OPERATOR_ID,
    style: VisualStyle = 'stylized'
  ): CharacterSkinTextures {
    const key = `${style}:${team}:${operatorId}`;
    let skin = this.teamSkins.get(key);
    if (!skin) {
      skin =
        style === 'classic'
          ? generateTeamSkin(team, operatorId)
          : generateStylizedTeamSkin(team, operatorId, this.maxAnisotropy);
      this.teamSkins.set(key, skin);
    }
    return skin;
  }

  public getDummyTextures(): { torso: THREE.CanvasTexture; head: THREE.CanvasTexture } {
    if (!this.dummyTextures) {
      this.dummyTextures = generateDummyTextures();
    }
    return this.dummyTextures;
  }

  public getShotgunShellTexture(): THREE.Texture {
    if (!this.shotgunShellTexture) {
      this.shotgunShellTexture = createShotgunShellTexture();
    }
    return this.shotgunShellTexture;
  }

  public dispose(): void {
    for (const tex of this.mapTextures.values()) {
      tex.dispose();
    }
    this.mapTextures.clear();

    for (const skin of this.teamSkins.values()) {
      skin.torso.dispose();
      skin.headFront.dispose();
      skin.headSide.dispose();
      skin.limb.dispose();
      skin.pants.dispose();
    }
    this.teamSkins.clear();

    if (this.dummyTextures) {
      this.dummyTextures.torso.dispose();
      this.dummyTextures.head.dispose();
      this.dummyTextures = null;
    }

    if (this.shotgunShellTexture) {
      this.shotgunShellTexture.dispose();
      this.shotgunShellTexture = null;
    }
  }
}
