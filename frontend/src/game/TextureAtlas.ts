import * as THREE from 'three';
import type { MapMaterialId, TeamId } from '@breakshooter/shared';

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

function generateTeamSkin(team: TeamId): CharacterSkinTextures {
  const isRed = team === 'red';
  const primary = isRed ? '#DC2626' : '#2563EB';
  const bright = isRed ? '#F87171' : '#60A5FA';
  const vest = isRed ? '#241D20' : '#1C2333';
  const vestHi = isRed ? '#3B2E33' : '#2E3A54';
  const stripe = isRed ? '#FFE4E2' : '#E0F2FE';
  const visorGlow = isRed ? '#FCA5A5' : '#7DD3FC';
  const pantsMain = isRed ? '#7F1D1D' : '#1E3A8A';
  const pantsDark = isRed ? '#5B1313' : '#152A64';

  // Torso (16x16): takım ceketi + koyu taktik yelek + parlak omuz şeridi + kemer
  const [tc, tctx] = createCanvas(16);
  px(tctx, 0, 0, 16, 16, primary);
  px(tctx, 0, 0, 16, 2, stripe);
  px(tctx, 2, 3, 12, 9, vest);
  px(tctx, 3, 4, 4, 3, vestHi);
  px(tctx, 9, 4, 4, 3, vestHi);
  px(tctx, 6, 8, 4, 2, bright);
  px(tctx, 0, 12, 16, 2, '#1A1718');
  px(tctx, 6, 12, 4, 2, '#D4B46A'); // kemer tokası
  px(tctx, 0, 14, 16, 2, pantsMain);

  // Head Front (16x16): takım kaskı + koyu vizör + piksel yansıma
  const [hfc, hfctx] = createCanvas(16);
  px(hfctx, 0, 0, 16, 16, primary);
  px(hfctx, 0, 2, 16, 2, stripe);
  px(hfctx, 1, 5, 14, 5, '#18181B');
  px(hfctx, 2, 6, 4, 1, visorGlow);
  px(hfctx, 10, 6, 3, 1, visorGlow);
  px(hfctx, 3, 10, 10, 4, '#E8C4A2'); // alt yüz
  px(hfctx, 5, 12, 6, 1, '#C49A76');
  px(hfctx, 0, 14, 16, 2, vest);

  // Head Side (16x16)
  const [hsc, hsctx] = createCanvas(16);
  px(hsctx, 0, 0, 16, 16, primary);
  px(hsctx, 0, 2, 16, 2, stripe);
  px(hsctx, 0, 6, 16, 2, bright);
  px(hsctx, 4, 9, 8, 4, vest);
  px(hsctx, 0, 14, 16, 2, vest);

  // Arm/Limb (16x16)
  const [lc, lctx] = createCanvas(16);
  px(lctx, 0, 0, 16, 16, primary);
  px(lctx, 0, 0, 16, 2, stripe);
  px(lctx, 0, 7, 16, 2, vestHi);
  px(lctx, 0, 12, 16, 4, vest); // eldiven

  // Pants & Boots (16x16)
  const [pc, pctx] = createCanvas(16);
  px(pctx, 0, 0, 16, 16, pantsMain);
  px(pctx, 2, 5, 12, 3, vestHi); // dizlik
  px(pctx, 0, 10, 16, 2, pantsDark);
  px(pctx, 0, 12, 16, 4, '#1F1B1D'); // taktik bot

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
  private readonly teamSkins = new Map<TeamId, CharacterSkinTextures>();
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

  public getTeamSkin(team: TeamId): CharacterSkinTextures {
    let skin = this.teamSkins.get(team);
    if (!skin) {
      skin = generateTeamSkin(team);
      this.teamSkins.set(team, skin);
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
