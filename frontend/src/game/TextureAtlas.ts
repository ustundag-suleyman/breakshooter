import * as THREE from 'three';
import {
  DEFAULT_OPERATOR_ID,
  type MapMaterialId,
  type OperatorId,
  type TeamId,
} from '@breakshooter/shared';

function configurePixelTexture(canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture {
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

function createCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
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

function generateMapTexture(materialId: MapMaterialId): THREE.CanvasTexture {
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
  private readonly mapTextures = new Map<MapMaterialId, THREE.CanvasTexture>();
  private readonly teamSkins = new Map<string, CharacterSkinTextures>();
  private dummyTextures: { torso: THREE.CanvasTexture; head: THREE.CanvasTexture } | null = null;
  private shotgunShellTexture: THREE.Texture | null = null;

  public getMapTexture(materialId: MapMaterialId): THREE.CanvasTexture {
    let tex = this.mapTextures.get(materialId);
    if (!tex) {
      tex = generateMapTexture(materialId);
      this.mapTextures.set(materialId, tex);
    }
    return tex;
  }

  public getTeamSkin(
    team: TeamId,
    operatorId: OperatorId = DEFAULT_OPERATOR_ID
  ): CharacterSkinTextures {
    const key = `${team}:${operatorId}`;
    let skin = this.teamSkins.get(key);
    if (!skin) {
      skin = generateTeamSkin(team, operatorId);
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
