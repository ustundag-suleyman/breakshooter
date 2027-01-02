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
  headFront: THREE.CanvasTexture;
  headSide: THREE.CanvasTexture;
  torso: THREE.CanvasTexture;
  vest: THREE.CanvasTexture;
  upperArm: THREE.CanvasTexture;
  forearm: THREE.CanvasTexture;
  thigh: THREE.CanvasTexture;
  shin: THREE.CanvasTexture;
  gear: THREE.CanvasTexture;
  boot: THREE.CanvasTexture;
}

interface OperatorTeamPalette {
  camo: readonly [string, string, string, string];
  vestBase: string;
  vestMid: string;
  vestDark: string;
  accent: string;
  accentBright: string;
  accentShadow: string;
  bootBase: string;
  bootMid: string;
  bootSole: string;
  skinBase: string;
  skinMid: string;
  skinShadow: string;
  skinDeep: string;
  skinHi: string;
}

function getOperatorTeamPalette(
  team: TeamId,
  operatorId: OperatorId
): OperatorTeamPalette {
  const isRed = team === 'red';
  const isOliveGroup = operatorId === 'kaplan' || operatorId === 'kurt';

  const camo: readonly [string, string, string, string] = isRed
    ? isOliveGroup
      ? ['#3C414A', '#4A505B', '#30343C', '#585F6B']
      : ['#40454F', '#4E5460', '#343840', '#5C6370']
    : isOliveGroup
      ? ['#3C506B', '#506888', '#304057', '#627B9B']
      : ['#384C68', '#4C6485', '#2D3D54', '#5E7696'];

  const vestBase = isRed
    ? isOliveGroup
      ? '#383D46'
      : '#3B4049'
    : '#3F5166';
  const vestMid = isRed
    ? isOliveGroup
      ? '#484E59'
      : '#4B515C'
    : '#536982';
  const vestDark = isRed
    ? isOliveGroup
      ? '#2C3038'
      : '#2F343C'
    : '#2E3C4D';

  const skinMap: Record<
    OperatorId,
    { base: string; mid: string; shadow: string; deep: string; hi: string }
  > = {
    kaplan: {
      base: '#ECA979',
      mid: '#DC9768',
      shadow: '#D18D60',
      deep: '#C58054',
      hi: '#F5BD92',
    },
    tilki: {
      base: '#F0B082',
      mid: '#DF9D70',
      shadow: '#D29064',
      deep: '#C68256',
      hi: '#F8C49B',
    },
    kurt: {
      base: '#E49E6E',
      mid: '#D48E5F',
      shadow: '#C88356',
      deep: '#B97448',
      hi: '#F0B388',
    },
    sahin: {
      base: '#E8A577',
      mid: '#D89365',
      shadow: '#CC885B',
      deep: '#BF7B4F',
      hi: '#F2B98E',
    },
  };
  const sk = skinMap[operatorId];

  return {
    camo,
    vestBase,
    vestMid,
    vestDark,
    accent: isRed ? '#E03E36' : '#3B82F6',
    accentBright: isRed ? '#FF5A52' : '#5CA4FF',
    accentShadow: isRed ? '#9C211C' : '#1D4ED8',
    bootBase: isRed ? '#383B42' : '#4B443E',
    bootMid: isRed ? '#4A4E57' : '#5B534C',
    bootSole: isRed ? '#24282F' : '#272C33',
    skinBase: sk.base,
    skinMid: sk.mid,
    skinShadow: sk.shadow,
    skinDeep: sk.deep,
    skinHi: sk.hi,
  };
}

/**
 * Keskin dijital kamuflaj ızgarası (V1_8_5_SQUARE_CHARACTER_SPEC.md §2.2):
 * - stylized (128×128): 8×8 px dijital piksel blokları (4 tonlu, bulanık olmayan)
 * - classic (64×64): 4×4 px dijital piksel blokları
 */
function drawTacticalDigitalCamo(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: readonly [string, string, string, string],
  blockSize: number,
  seed: number,
  legacyTones?: readonly [string, string]
): void {
  px(ctx, 0, 0, size, size, palette[0]);
  for (let y = 0; y < size; y += blockSize) {
    for (let x = 0; x < size; x += blockSize) {
      const gx = x / blockSize;
      const gy = y / blockSize;
      const r = hash2(gx, gy, seed);
      const rCluster = hash2(Math.floor(gx / 2), Math.floor(gy / 2), seed + 17);
      if (r > 0.74 || (rCluster > 0.78 && r > 0.48)) {
        px(ctx, x, y, blockSize, blockSize, palette[1]);
      } else if (r < 0.25 || (rCluster < 0.22 && r < 0.55)) {
        px(ctx, x, y, blockSize, blockSize, palette[2]);
      } else if (r > 0.54 && r < 0.65) {
        px(ctx, x, y, blockSize, blockSize, palette[3]);
      }
    }
  }
  // Snow Base v1.6 character-color contract: retain its two dark camouflage
  // anchors as ordinary pixel blocks while keeping the brighter v1.8.5 palette.
  if (legacyTones) {
    px(ctx, 0, size - blockSize * 2, blockSize, blockSize, legacyTones[0]);
    px(ctx, blockSize, size - blockSize * 2, blockSize, blockSize, legacyTones[1]);
  }
}

/**
 * İç panel kenar çerçevesi (AO) — Seçenek 1 blok yüzeylerinin kenar ayrımını keskinleştirir:
 * - stylized: 3 px koyu iç kenar gölgesi + üstte 2 px hafif kenar parlaması
 * - classic: 1 px sade kenar gölgesi
 */
function drawPanelFrameAO(
  ctx: CanvasRenderingContext2D,
  size: number,
  isStylized: boolean
): void {
  if (isStylized) {
    const b = 3;
    const edge = 'rgba(18, 22, 29, 0.34)';
    px(ctx, 0, 0, size, b, edge);
    px(ctx, 0, size - b, size, b, edge);
    px(ctx, 0, b, b, size - b * 2, edge);
    px(ctx, size - b, b, b, size - b * 2, edge);
    px(ctx, b, b, size - b * 2, 2, 'rgba(255, 255, 255, 0.11)');
  } else {
    const edge = 'rgba(18, 22, 29, 0.32)';
    px(ctx, 0, 0, size, 1, edge);
    px(ctx, 0, size - 1, size, 1, edge);
    px(ctx, 0, 1, 1, size - 2, edge);
    px(ctx, size - 1, 1, 1, size - 2, edge);
  }
}

/**
 * Breakshooter v1.8.5 — 10 Slotlu Segment Bazlı Karakter Doku Üreticisi
 * (V1_8_5_SQUARE_CHARACTER_SPEC.md §2.1–§2.3 & §4.1):
 * - stylized: 128×128, NearestFilter mag + LinearMipmapLinearFilter min + mipmaps + anisotropy
 * - classic:  64×64, NearestFilter mag/min, mipmapsiz, sadeleştirilmiş 10 slot
 */
function generateCharacterSkin(
  team: TeamId,
  operatorId: OperatorId = DEFAULT_OPERATOR_ID,
  style: VisualStyle = 'stylized',
  maxAnisotropy = 4
): CharacterSkinTextures {
  const isStylized = style === 'stylized';
  const size = isStylized ? 128 : 64;
  const sc = size / 128; // 1.0 (stylized 128×128) | 0.5 (classic 64×64)
  const blockSize = isStylized ? 8 : 4;
  const pal = getOperatorTeamPalette(team, operatorId);
  const seedBase =
    (team === 'red' ? 1100 : 2100) +
    (operatorId === 'kaplan'
      ? 10
      : operatorId === 'tilki'
        ? 20
        : operatorId === 'kurt'
          ? 30
          : 40);

  // 128×128 referans koordinatından hedef boyuta keskin dikdörtgen yardımcısı
  const rect = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string
  ): void => {
    px(
      ctx,
      Math.round(x * sc),
      Math.round(y * sc),
      Math.max(1, Math.round(w * sc)),
      Math.max(1, Math.round(h * sc)),
      color
    );
  };

  // v1.8.6 §1.2 takım rengi şeritleri: ana `accent` + üst `accentBright` + alt `accentShadow` kenar.
  // Hedef çözünürlükte (stylized 128 / classic 64) tam sayı hesaplanır; classic'te ana şerit >= 2 px.
  const teamBand = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ): void => {
    const X = Math.round(x * sc);
    const Y = Math.round(y * sc);
    const W = Math.max(1, Math.round(w * sc));
    const H = Math.max(isStylized ? 1 : 2, Math.round(h * sc));
    const edge = isStylized ? Math.min(2, Math.floor(H / 3)) : H >= 4 ? 1 : 0;
    px(ctx, X, Y, W, H, pal.accent);
    if (edge > 0) {
      px(ctx, X, Y, W, edge, pal.accentBright);
      px(ctx, X, Y + H - edge, W, edge, pal.accentShadow);
    }
  };
  // Dikey şerit: sol kenar parlak, sağ kenar gölge
  const teamStripeV = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ): void => {
    const X = Math.round(x * sc);
    const Y = Math.round(y * sc);
    const W = Math.max(isStylized ? 1 : 2, Math.round(w * sc));
    const H = Math.max(1, Math.round(h * sc));
    const edge = isStylized ? 2 : 1;
    px(ctx, X, Y, W, H, pal.accent);
    px(ctx, X, Y, edge, H, pal.accentBright);
    px(ctx, X + W - edge, Y, edge, H, pal.accentShadow);
  };

  const finalize = (canvas: HTMLCanvasElement): THREE.CanvasTexture =>
    isStylized
      ? configureStylizedTexture(canvas, false, maxAnisotropy)
      : configurePixelTexture(canvas, false);

  // =========================================================================
  // 1. headFront (128×128 / 64×64) — Seçenek 1 keskin taktik asker yüzü
  // =========================================================================
  const [hfc, hfctx] = createCanvas(size);
  px(hfctx, 0, 0, size, size, pal.skinBase);

  // Kare yüz çerçeve gölgeleri (üst alın, sol/sağ yanak, alt çene)
  rect(hfctx, 0, 0, 128, 22, pal.skinDeep);
  rect(hfctx, 0, 22, 128, 10, pal.skinShadow);
  rect(hfctx, 0, 20, 10, 108, pal.skinShadow);
  rect(hfctx, 118, 20, 10, 108, pal.skinShadow);
  rect(hfctx, 10, 104, 108, 14, pal.skinDeep);
  rect(hfctx, 18, 110, 92, 6, pal.skinMid);
  rect(hfctx, 0, 124, 128, 4, operatorId === 'kaplan' ? '#1E222A' : '#9B5E3A');
  // Hafif elmacık parlaması (stylized)
  if (isStylized) {
    rect(hfctx, 16, 70, 18, 8, pal.skinHi);
    rect(hfctx, 94, 70, 18, 8, pal.skinHi);
  }

  // Operatör üst alın çerçevesi (miğfer / saç / bandana / bere)
  if (operatorId === 'kaplan') {
    rect(hfctx, 0, 0, 128, 16, team === 'red' ? '#3C414A' : '#42566E');
    rect(hfctx, 0, 16, 128, 4, team === 'red' ? '#2E323A' : '#304054');
    rect(hfctx, 0, 20, 128, 10, pal.skinDeep);
    // Dış çene kayışı temas gölgesi
    rect(hfctx, 0, 48, 8, 80, '#363E48');
    rect(hfctx, 120, 48, 8, 80, '#363E48');
    rect(hfctx, 8, 116, 112, 12, '#363E48');
    rect(hfctx, 8, 114, 112, 2, '#222830');
  } else if (operatorId === 'tilki') {
    // Sıcak kestane-kahve kâkül pikselleri (#4E3A2D / #664E3D)
    rect(hfctx, 0, 0, 128, 18, '#4E3A2D');
    rect(hfctx, 0, 18, 14, 24, '#4E3A2D');
    rect(hfctx, 114, 18, 14, 24, '#4E3A2D');
    rect(hfctx, 16, 18, 18, 8, '#4E3A2D');
    rect(hfctx, 44, 18, 24, 10, '#4E3A2D');
    rect(hfctx, 82, 18, 22, 8, '#4E3A2D');
    rect(hfctx, 18, 4, 24, 10, '#664E3D');
    rect(hfctx, 54, 4, 26, 10, '#664E3D');
    rect(hfctx, 90, 6, 22, 8, '#664E3D');
    rect(hfctx, 12, 28, 104, 8, pal.skinDeep);
  } else if (operatorId === 'kurt') {
    // Dağınık koyu kestane saç + üstte takım bandanası
    rect(hfctx, 0, 0, 128, 12, '#3D2D24');
    rect(hfctx, 18, 2, 28, 6, '#564134');
    rect(hfctx, 74, 4, 30, 6, '#564134');
    rect(hfctx, 0, 12, 128, 20, pal.accent);
    rect(hfctx, 0, 12, 128, 3, pal.accentBright);
    rect(hfctx, 0, 29, 128, 3, pal.accentShadow);
    rect(hfctx, 0, 32, 128, 2, '#222830');
    rect(hfctx, 0, 34, 128, 8, pal.skinDeep);
  } else {
    // Şahin: bere kenarı + takım şeridi + alın gölgesi (v1.9.1 Kırmızı: mat füme)
    rect(hfctx, 0, 0, 128, 16, team === 'red' ? '#383D46' : '#3E4D60');
    rect(hfctx, 14, 4, 42, 6, team === 'red' ? '#4A505C' : '#506278');
    rect(hfctx, 0, 16, 128, 8, pal.accent);
    rect(hfctx, 0, 16, 128, 2, pal.accentBright);
    rect(hfctx, 0, 24, 128, 10, pal.skinDeep);
  }

  // Kaşlar (y: 40..50): keskin, kararlı, hafif içe çatık kalın dikdörtgen kaşlar
  const browColor = operatorId === 'sahin' ? '#2D2018' : '#211713';
  rect(hfctx, 20, 40, 30, 8, browColor);
  rect(hfctx, 38, 44, 14, 7, browColor);
  rect(hfctx, 78, 40, 30, 8, browColor);
  rect(hfctx, 76, 44, 14, 7, browColor);
  // Kaş altı 3 px gölge
  rect(hfctx, 22, 49, 28, 3, pal.skinDeep);
  rect(hfctx, 78, 49, 28, 3, pal.skinDeep);

  // Gözler (y: 52..66): yüksek kontrastlı temiz dikdörtgen gözler
  // Sol göz (x: 24..46)
  rect(hfctx, 24, 52, 22, 14, '#F8F6F2');
  rect(hfctx, 34, 52, 12, 14, '#141110');
  if (isStylized) {
    rect(hfctx, 35, 54, 3, 3, '#475569');
  }
  rect(hfctx, 24, 66, 22, 2, pal.skinShadow);
  // Sağ göz (x: 82..104)
  rect(hfctx, 82, 52, 22, 14, '#F8F6F2');
  rect(hfctx, 82, 52, 12, 14, '#141110');
  if (isStylized) {
    rect(hfctx, 90, 54, 3, 3, '#475569');
  }
  rect(hfctx, 82, 66, 22, 2, pal.skinShadow);

  // Burun (x: 58..70, y: 66..78): sade temiz küçük burun gölgesi
  rect(hfctx, 60, 66, 8, 10, pal.skinMid);
  rect(hfctx, 58, 74, 12, 4, pal.skinDeep);

  // Ağız / Şahin Sakalı
  if (operatorId === 'sahin') {
    // Alt 46 px sıcak kahve (#4D3A2C / #634C3A) katmanlı kare sakal, belirgin bıyık & ağız ayrımı
    rect(hfctx, 6, 70, 14, 16, '#4D3A2C');
    rect(hfctx, 108, 70, 14, 16, '#4D3A2C');
    rect(hfctx, 4, 82, 120, 46, '#4D3A2C');
    rect(hfctx, 0, 82, 10, 46, '#3A2B20');
    rect(hfctx, 118, 82, 10, 46, '#3A2B20');
    rect(hfctx, 8, 118, 112, 10, '#3A2B20');
    // Gür üst bıyık & elmacık/çene sıcak kahve vurguları
    rect(hfctx, 26, 80, 76, 11, '#634C3A');
    rect(hfctx, 34, 80, 60, 4, '#755B47');
    // Belirgin ağız aralığı (bıyık ile çene sakalı arasında net ten & dudak ayrımı)
    rect(hfctx, 42, 91, 44, 10, pal.skinMid);
    rect(hfctx, 46, 94, 36, 5, '#8A4F34');
    rect(hfctx, 46, 94, 36, 2, '#6A3822');
    // Çene sakal hacmi
    rect(hfctx, 24, 103, 80, 13, '#584333');
    rect(hfctx, 42, 106, 44, 8, '#634C3A');
    if (isStylized) {
      for (let by = 86; by < 120; by += 8) {
        for (let bx = 14; bx < 114; bx += 10) {
          if (by >= 90 && by <= 101 && bx >= 38 && bx <= 88) continue;
          const r = hash2(bx, by, seedBase + 5);
          if (r > 0.7) rect(hfctx, bx, by, 4, 6, '#634C3A');
          else if (r < 0.24) rect(hfctx, bx, by, 4, 6, '#3A2B20');
        }
      }
    }
  } else {
    // Sade kararlı düz ağız (x: 46..82, y: 88..94)
    rect(hfctx, 46, 88, 36, 6, '#8E4F32');
    rect(hfctx, 46, 88, 4, 6, '#6F3A22');
    if (operatorId === 'tilki') {
      // Tilki sağ köşede hafif özgüvenli yükseliş
      rect(hfctx, 78, 86, 6, 6, '#6F3A22');
    } else {
      rect(hfctx, 78, 88, 4, 6, '#6F3A22');
    }
    rect(hfctx, 52, 95, 24, 3, pal.skinDeep);
  }

  // =========================================================================
  // 2. headSide (128×128 / 64×64) — Yan kafa, şakak/kulak & operatör üst bandı
  // =========================================================================
  const [hsc, hsctx] = createCanvas(size);
  px(hsctx, 0, 0, size, size, pal.skinBase);
  rect(hsctx, 0, 106, 128, 22, pal.skinDeep);
  rect(hsctx, 46, 56, 32, 32, pal.skinShadow);
  rect(hsctx, 54, 62, 16, 20, pal.skinDeep);

  if (operatorId === 'kaplan') {
    rect(hsctx, 0, 0, 128, 56, team === 'red' ? '#3C414A' : '#42566E');
    rect(hsctx, 0, 48, 128, 8, team === 'red' ? '#2E323A' : '#304054');
    rect(hsctx, 0, 56, 128, 6, pal.skinDeep);
    // Dikey çene kayışı
    rect(hsctx, 48, 56, 22, 72, '#343C46');
    rect(hsctx, 52, 56, 4, 72, '#4B5563');
    // v1.8.6 §1.2 #1: kask yan takım bandı
    teamBand(hsctx, 0, 28, 128, 14);
  } else if (operatorId === 'tilki') {
    rect(hsctx, 0, 0, 128, 48, '#4E3A2D');
    rect(hsctx, 14, 8, 38, 16, '#664E3D');
    rect(hsctx, 70, 14, 36, 14, '#664E3D');
    rect(hsctx, 0, 48, 26, 34, '#4E3A2D');
    rect(hsctx, 0, 48, 128, 6, pal.skinDeep);
    // Kulaklık temas gölgesi
    rect(hsctx, 38, 48, 52, 48, team === 'red' ? '#343942' : '#3B4554');
    rect(hsctx, 46, 56, 36, 32, team === 'red' ? '#464C57' : '#4F5C6E');
    // v1.8.6 §1.2 #1: kulaklık bandı üstü takım şeridi + kulaklık alt vurgusu
    teamBand(hsctx, 0, 38, 128, 10);
    teamBand(hsctx, 46, 88, 36, 8);
  } else if (operatorId === 'kurt') {
    rect(hsctx, 0, 0, 128, 20, '#3D2D24');
    rect(hsctx, 20, 4, 42, 10, '#564134');
    rect(hsctx, 0, 20, 128, 20, pal.accent);
    rect(hsctx, 0, 20, 128, 3, pal.accentBright);
    rect(hsctx, 0, 37, 128, 3, pal.accentShadow);
    rect(hsctx, 0, 40, 128, 6, pal.skinDeep);
    rect(hsctx, 0, 44, 20, 26, '#3D2D24');
  } else {
    rect(hsctx, 0, 0, 128, 32, team === 'red' ? '#383D46' : '#3E4D60');
    rect(hsctx, 18, 8, 46, 10, team === 'red' ? '#4A505C' : '#506278');
    // v1.8.6 §1.2 #1: bere kıvrım bandı takım renginde (10 -> 14 px)
    teamBand(hsctx, 0, 28, 128, 14);
    rect(hsctx, 0, 42, 128, 6, pal.skinDeep);
    rect(hsctx, 0, 46, 34, 38, '#4D3A2C');
    rect(hsctx, 0, 82, 128, 46, '#4D3A2C');
    rect(hsctx, 0, 82, 128, 6, '#634C3A');
    rect(hsctx, 0, 114, 128, 14, '#3A2B20');
  }
  drawPanelFrameAO(hsctx, size, isStylized);

  // =========================================================================
  // 3. torso (128×128 / 64×64) — Keskin dijital kamuflaj + yaka/dikiş/kemer AO
  // =========================================================================
  const [tc, tctx] = createCanvas(size);
  drawTacticalDigitalCamo(
    tctx,
    size,
    pal.camo,
    blockSize,
    seedBase + 101,
    team === 'red' ? ['#343840', '#3E434D'] : ['#2B3E54', '#324050']
  );
  // Yaka gölgesi
  rect(tctx, 0, 0, 128, 12, 'rgba(16, 20, 26, 0.45)');
  // Yan dikiş çizgileri
  rect(tctx, 6, 8, 3, 112, 'rgba(16, 20, 26, 0.35)');
  rect(tctx, 119, 8, 3, 112, 'rgba(16, 20, 26, 0.35)');
  // Alt kemer temas gölgesi
  rect(tctx, 0, 112, 128, 16, 'rgba(14, 18, 24, 0.55)');
  drawPanelFrameAO(tctx, size, isStylized);

  // =========================================================================
  // 4. vest (128×128 / 64×64) — YENİ! Mat Cordura + MOLLE + Velcro + dikişler
  // =========================================================================
  const [vc, vctx] = createCanvas(size);
  px(vctx, 0, 0, size, size, pal.vestBase);
  // İnce mat Cordura dokuma pikselleri
  const corduraStep = isStylized ? 4 : 4;
  for (let y = 0; y < size; y += corduraStep) {
    for (let x = 0; x < size; x += corduraStep) {
      const r = hash2(x, y, seedBase + 202);
      if (r > 0.72) px(vctx, x, y, corduraStep, corduraStep, pal.vestMid);
      else if (r < 0.24) px(vctx, x, y, corduraStep, corduraStep, pal.vestDark);
    }
  }
  // Üstte Velcro yama çerçevesi
  rect(vctx, 20, 10, 88, 24, pal.vestDark);
  rect(vctx, 23, 13, 82, 18, pal.vestBase);
  rect(vctx, 20, 10, 88, 2, '#222830');
  rect(vctx, 20, 32, 88, 2, '#222830');

  // Yatay MOLLE kayış hatları (y: 24, 42, 60, 78, 96) + dikey dikiş bağlantıları
  for (const my of [24, 42, 60, 78, 96]) {
    rect(vctx, 6, my, 116, 4, pal.vestDark);
    rect(vctx, 6, my - 2, 116, 2, pal.vestMid);
    rect(vctx, 6, my + 4, 116, 2, '#222830');
    if (isStylized) {
      for (let mx = 16; mx <= 112; mx += 16) {
        rect(vctx, mx, my - 2, 2, 8, '#222830');
        rect(vctx, mx + 2, my, 2, 3, team === 'red' ? '#7E848E' : '#7C8A98');
      }
    }
  }
  // Şarjör cebi kapak dikişi & plastik toka pikselleri
  rect(vctx, 18, 106, 92, 3, '#222830');
  rect(vctx, 56, 102, 16, 10, '#222830');
  rect(vctx, 59, 104, 10, 6, team === 'red' ? '#6F757F' : '#6E7B8C');

  // Operatör yelek detayları
  if (operatorId === 'sahin') {
    for (const [rx, ry] of [
      [12, 12],
      [110, 12],
      [12, 110],
      [110, 110],
    ] as const) {
      rect(vctx, rx - 1, ry - 1, 7, 7, '#222830');
      rect(vctx, rx, ry, 5, 5, team === 'red' ? '#ADB3BD' : '#A6B5C7');
      if (isStylized) {
        rect(vctx, rx, ry, 2, 2, team === 'red' ? '#DDE2EA' : '#DCE6F2');
      }
    }
  } else if (operatorId === 'kurt') {
    for (let i = 0; i < 88; i += 4) {
      rect(vctx, 14 + i, 12 + Math.floor(i * 0.95), 10, 6, '#333A44');
    }
  }
  // v1.8.6 §1.2 #3: 2 dikey askı şeridi (10 px) + göğüs plakası üstü yatay bar (8 px) + bel kuşağı (6 px)
  teamStripeV(vctx, 26, 0, 10, 128);
  teamStripeV(vctx, 92, 0, 10, 128);
  teamBand(vctx, 36, 36, 56, 8);
  teamBand(vctx, 0, 114, 26, 6);
  teamBand(vctx, 36, 114, 56, 6);
  teamBand(vctx, 102, 114, 26, 6);
  // Dış 3 px koyu dikiş çerçevesi
  rect(vctx, 0, 0, 128, 3, '#222830');
  rect(vctx, 0, 125, 128, 3, '#222830');
  rect(vctx, 0, 0, 3, 128, '#222830');
  rect(vctx, 125, 0, 3, 128, '#222830');
  drawPanelFrameAO(vctx, size, isStylized);

  // =========================================================================
  // 5. upperArm (128×128 / 64×64) — AYRILDI! Yalnızca üst kol + pazubantı
  // =========================================================================
  const [uac, uactx] = createCanvas(size);
  if (operatorId === 'kurt') {
    // Kaslı açık ten + hacim gölgesi + orta takım pazubantı (y: 54..78)
    px(uactx, 0, 0, size, size, '#E6A274');
    rect(uactx, 0, 0, 18, 128, '#D08C5E');
    rect(uactx, 110, 0, 18, 128, '#D08C5E');
    rect(uactx, 38, 10, 48, 38, '#F3BC93');
    rect(uactx, 38, 84, 48, 34, '#F3BC93');
    rect(uactx, 0, 54, 128, 2, '#181D24');
    teamBand(uactx, 0, 56, 128, 28);
    rect(uactx, 0, 82, 128, 2, '#181D24');
  } else {
    drawTacticalDigitalCamo(uactx, size, pal.camo, blockSize, seedBase + 303);
    // Omuz üstü dikiş gölgesi
    rect(uactx, 0, 0, 128, 12, 'rgba(16, 20, 26, 0.42)');
    rect(uactx, 62, 0, 4, 128, 'rgba(16, 20, 26, 0.25)');
    // Yüksek görünürlüklü takım pazubantı (y: 66..90, 24 px) — ELDİVEN YOK!
    rect(uactx, 0, 54, 128, 2, '#181D24');
    teamBand(uactx, 0, 56, 128, 28);
    rect(uactx, 0, 82, 128, 2, '#181D24');
  }
  // v1.8.6 §1.2 #2: omuz üstü ikinci ince takım şeridi (kol başına 3 ayrı şerit: omuz + pazubantı + omuz kapağı geometrisi)
  teamBand(uactx, 0, 8, 128, 4);
  drawPanelFrameAO(uactx, size, isStylized);

  // =========================================================================
  // 6. forearm (128×128 / 64×64) — AYRILDI! İkinci pazubantı YOK!
  // =========================================================================
  const [fac, factx] = createCanvas(size);
  if (operatorId === 'tilki') {
    // Üst 18 px kıvrılmış koyu kol manşeti + açık önkol teni + alt 16 px eldiven bileği
    rect(factx, 0, 0, 128, 18, pal.camo[2]);
    rect(factx, 0, 12, 128, 4, pal.camo[0]);
    rect(factx, 0, 16, 128, 3, '#181D24');
    rect(factx, 0, 19, 128, 93, '#F0B082');
    rect(factx, 0, 19, 16, 93, '#D69468');
    rect(factx, 112, 19, 16, 93, '#D69468');
    rect(factx, 42, 28, 40, 72, '#F7C49B');
    // v1.8.6 §1.2 #2: bileklik bandı (14 px) + ince ikinci çizgi
    teamBand(factx, 0, 92, 128, 14);
    teamBand(factx, 0, 84, 128, 3);
    rect(factx, 0, 112, 128, 16, '#262C35');
    rect(factx, 0, 112, 128, 3, '#3D4654');
  } else if (operatorId === 'kurt') {
    // Açık kaslı önkol teni + alt bölgede (y: 82..112, 30 px) takım bilekliği
    px(factx, 0, 0, size, size, '#E6A274');
    rect(factx, 0, 0, 16, 128, '#CF8B5E');
    rect(factx, 112, 0, 16, 128, '#CF8B5E');
    rect(factx, 40, 12, 44, 62, '#F2BA91');
    rect(factx, 0, 79, 128, 3, '#1A1F27');
    rect(factx, 0, 82, 128, 30, pal.accent);
    rect(factx, 0, 82, 128, 4, pal.accentBright);
    rect(factx, 0, 96, 128, 3, pal.accentShadow);
    rect(factx, 0, 108, 128, 4, pal.accentShadow);
    rect(factx, 0, 112, 128, 3, '#1A1F27');
  } else if (operatorId === 'sahin') {
    // Dijital kamuflaj + alt yarıda (y: 62..128) ağır zırhlı önkol manşeti
    drawTacticalDigitalCamo(factx, size, pal.camo, blockSize, seedBase + 404);
    const cuffBody = team === 'red' ? '#464C56' : '#536275';
    const cuffEdge = team === 'red' ? '#737B88' : '#8CA0B5';
    const cuffEdgeSoft = team === 'red' ? '#636B78' : '#738599';
    const cuffSeam = team === 'red' ? '#2A2E36' : '#28303B';
    rect(factx, 0, 60, 128, 3, '#222830');
    rect(factx, 0, 62, 128, 66, cuffBody);
    rect(factx, 0, 62, 128, 2, cuffEdge);
    // v1.8.6 §1.2 #2: takım bileklik bandı (14 px) + ince ikinci çizgi
    teamBand(factx, 0, 64, 128, 14);
    teamBand(factx, 0, 52, 128, 3);
    // Yatay zırh plakası dikişleri & parlak metal kenarlar
    rect(factx, 0, 92, 128, 3, cuffSeam);
    rect(factx, 0, 95, 128, 2, cuffEdge);
    rect(factx, 0, 114, 128, 3, cuffSeam);
    rect(factx, 0, 117, 128, 2, cuffEdgeSoft);
  } else {
    // Kaplan: dijital kamuflaj + dirsek/bilek kıvrım gölgesi + alt 18 px koyu bilek manşeti
    drawTacticalDigitalCamo(factx, size, pal.camo, blockSize, seedBase + 404);
    rect(factx, 0, 0, 128, 10, 'rgba(16, 20, 26, 0.34)');
    rect(factx, 0, 52, 128, 4, 'rgba(16, 20, 26, 0.22)');
    rect(factx, 0, 108, 128, 3, '#222830');
    rect(factx, 0, 110, 128, 18, '#3B4450');
    rect(factx, 0, 114, 128, 5, '#525E6E');
    rect(factx, 48, 113, 32, 7, '#2A313C');
    // v1.8.6 §1.2 #2: bileklik bandı (14 px) + ince ikinci çizgi
    teamBand(factx, 0, 84, 128, 14);
    teamBand(factx, 0, 74, 128, 3);
  }
  drawPanelFrameAO(factx, size, isStylized);

  // =========================================================================
  // 7. thigh (128×128 / 64×64) — AYRILDI! Kargo cebi + kılıf kayış izi (dizlik/bot YOK!)
  // =========================================================================
  const [thc, thctx] = createCanvas(size);
  drawTacticalDigitalCamo(thctx, size, pal.camo, blockSize, seedBase + 505);
  // Büyük kargo cebi dikiş dikdörtgeni
  rect(thctx, 22, 24, 84, 54, 'rgba(20, 25, 32, 0.22)');
  rect(thctx, 22, 24, 84, 3, '#1C222A');
  rect(thctx, 22, 75, 84, 3, '#1C222A');
  rect(thctx, 22, 24, 3, 54, '#1C222A');
  rect(thctx, 103, 24, 3, 54, '#1C222A');
  // Cep kapağı gölgesi
  rect(thctx, 22, 38, 84, 3, '#1C222A');
  rect(thctx, 25, 41, 78, 4, 'rgba(14, 18, 24, 0.35)');
  // Yatay bacak kılıfı kayış izi (y: 52..64)
  rect(thctx, 0, 52, 128, 12, '#222831');
  rect(thctx, 0, 52, 128, 2, '#3A4350');
  rect(thctx, 0, 62, 128, 2, '#14181E');
  // Dikey pantolon yan dikişi
  rect(thctx, 62, 0, 3, 128, 'rgba(16, 20, 26, 0.3)');
  // v1.8.6 §1.2 #4: dış yan dikey takım şeridi (8 px, tüm boy) + diz üstü kayış bandı (10 px)
  teamStripeV(thctx, 6, 0, 8, 128);
  teamBand(thctx, 0, 100, 128, 10);
  drawPanelFrameAO(thctx, size, isStylized);

  // =========================================================================
  // 8. shin (128×128 / 64×64) — AYRILDI! Dizlik kayışı + bot üstü paça kıvrımı
  // =========================================================================
  const [shc, shctx] = createCanvas(size);
  drawTacticalDigitalCamo(shctx, size, pal.camo, blockSize, seedBase + 606);
  // Üstte dizlik arka bağlama kayışı (y: 8..24)
  rect(shctx, 0, 8, 128, 16, '#232932');
  rect(shctx, 0, 8, 128, 2, '#3B4452');
  rect(shctx, 0, 22, 128, 2, '#14181E');
  // Pantolon yan dikişi
  rect(shctx, 62, 24, 4, 78, 'rgba(16, 20, 26, 0.32)');
  // v1.8.6 §1.2 #5: dış dikey takım şeridi (6 px) + bilek manşeti bandı (10 px)
  teamStripeV(shctx, 20, 24, 6, 76);
  teamBand(shctx, 0, 84, 128, 10);
  // Altta bot üstü paça kıvrımı & lastik büzgü gölgesi (y: 100..128)
  rect(shctx, 0, 100, 128, 4, 'rgba(16, 20, 26, 0.45)');
  rect(shctx, 0, 108, 128, 4, 'rgba(255, 255, 255, 0.07)');
  rect(shctx, 0, 114, 128, 5, 'rgba(14, 18, 24, 0.5)');
  rect(shctx, 0, 121, 128, 7, 'rgba(12, 15, 20, 0.62)');
  drawPanelFrameAO(shctx, size, isStylized);

  // =========================================================================
  // 9. gear (128×128 / 64×64) — Aydınlık nötr #D4DCE3 kompozit + pah gölgesi + perçin
  //    (sRGB vertexColors çarpımında zırh/dizlik/miğfer tonlarını ezmeden net okunur)
  // =========================================================================
  const [gc, gctx] = createCanvas(size);
  px(gctx, 0, 0, size, size, '#D4DCE3');
  const grainStep = isStylized ? 4 : 4;
  for (let y = 0; y < size; y += grainStep) {
    for (let x = 0; x < size; x += grainStep) {
      const r = hash2(x, y, seedBase + 707);
      if (r > 0.78) px(gctx, x, y, grainStep, grainStep, '#E0E7EE');
      else if (r < 0.2) px(gctx, x, y, grainStep, grainStep, '#B8C0C8');
    }
  }
  // Yatay hafif taktik oluk/kaburga çizgileri
  for (const gy of [36, 64, 92]) {
    rect(gctx, 8, gy, 112, 2, '#9EA8B3');
    rect(gctx, 8, gy + 2, 112, 2, '#E6EDF3');
  }
  // Dış kenarlarda 4 px pah/panel gölgesi (#85909C) + 2 px iç üst ışık
  const gb = isStylized ? 4 : 2;
  px(gctx, 0, 0, size, gb, '#85909C');
  px(gctx, 0, size - gb, size, gb, '#85909C');
  px(gctx, 0, gb, gb, size - gb * 2, '#85909C');
  px(gctx, size - gb, gb, gb, size - gb * 2, '#85909C');
  rect(gctx, 4, 4, 120, 2, '#EDF2F7');
  rect(gctx, 4, 4, 2, 120, '#EDF2F7');
  // Köşe cıvata/perçin detayları
  if (isStylized) {
    for (const [bx, by] of [
      [10, 10],
      [114, 10],
      [10, 114],
      [114, 114],
    ] as const) {
      rect(gctx, bx, by, 4, 4, '#929DAA');
      rect(gctx, bx, by, 2, 2, '#F1F5F9');
    }
  }

  // =========================================================================
  // 10. boot (128×128 / 64×64) — Sıcak taktik kahve-arduvaz üst + görünür bağcık + dişli taban
  // =========================================================================
  const [bc, bctx] = createCanvas(size);
  // Üst 26 px: bot boğazı & yumuşak yaka
  const isRedBoot = team === 'red';
  rect(bctx, 0, 0, 128, 26, isRedBoot ? '#32363D' : '#4A423B');
  rect(bctx, 0, 0, 128, 4, isRedBoot ? '#24282F' : '#322C27');
  rect(bctx, 0, 12, 128, 2, isRedBoot ? '#2B2F36' : '#3B342E');
  rect(bctx, 0, 23, 128, 3, isRedBoot ? '#20242A' : '#2B2622');

  // Orta 64 px (y: 26..90): Kırmızıda mat füme, Mavide sıcak taktik kahve-arduvaz üst + yan dikiş panelleri
  rect(bctx, 0, 26, 128, 64, pal.bootBase);
  rect(bctx, 6, 30, 32, 54, pal.bootMid);
  rect(bctx, 90, 30, 32, 54, pal.bootMid);
  rect(bctx, 38, 26, 3, 64, isRedBoot ? '#23272E' : '#2C2621');
  rect(bctx, 87, 26, 3, 64, isRedBoot ? '#23272E' : '#2C2621');
  // v1.8.6 §1.2 #5: üst manşet takım bandı
  teamBand(bctx, 0, 6, 128, 12);
  // Dil & 4 sıralı net kontrastlı bağcık + metal kancalar
  rect(bctx, 41, 26, 46, 64, isRedBoot ? '#2C3038' : '#38312B');
  for (const ly of [34, 48, 62, 76]) {
    // Metal bağcık kancaları / delikleri
    rect(bctx, 42, ly, 6, 6, '#9AA3AE');
    rect(bctx, 80, ly, 6, 6, '#9AA3AE');
    // Bağcık şeridi + gölge
    rect(bctx, 48, ly + 1, 32, 5, isRedBoot ? '#6E7480' : '#8A7E71');
    rect(bctx, 48, ly + 6, 32, 2, isRedBoot ? '#1C2026' : '#221E1B');
  }

  // Alt 38 px (y: 90..128): kalın kauçuk orta taban + dişli tırtıklı dış taban (#272C33)
  rect(bctx, 0, 90, 128, 18, '#343A43');
  rect(bctx, 0, 90, 128, 3, '#4B5360');
  // v1.8.6 §1.2 #5: topuk takım çizgisi (4 px)
  rect(bctx, 0, 100, 128, 4, pal.accent);
  rect(bctx, 0, 108, 128, 20, pal.bootSole);
  for (let tx = 4; tx < 124; tx += 12) {
    rect(bctx, tx, 112, 6, 14, '#3E4652');
    rect(bctx, tx, 112, 6, 2, '#545F6E');
  }
  drawPanelFrameAO(bctx, size, isStylized);

  return {
    headFront: finalize(hfc),
    headSide: finalize(hsc),
    torso: finalize(tc),
    vest: finalize(vc),
    upperArm: finalize(uac),
    forearm: finalize(fac),
    thigh: finalize(thc),
    shin: finalize(shc),
    gear: finalize(gc),
    boot: finalize(bc),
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
        skin.headFront.anisotropy = clamped;
        skin.headSide.anisotropy = clamped;
        skin.torso.anisotropy = clamped;
        skin.vest.anisotropy = clamped;
        skin.upperArm.anisotropy = clamped;
        skin.forearm.anisotropy = clamped;
        skin.thigh.anisotropy = clamped;
        skin.shin.anisotropy = clamped;
        skin.gear.anisotropy = clamped;
        skin.boot.anisotropy = clamped;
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
      skin = generateCharacterSkin(team, operatorId, style, this.maxAnisotropy);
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
      skin.headFront.dispose();
      skin.headSide.dispose();
      skin.torso.dispose();
      skin.vest.dispose();
      skin.upperArm.dispose();
      skin.forearm.dispose();
      skin.thigh.dispose();
      skin.shin.dispose();
      skin.gear.dispose();
      skin.boot.dispose();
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
