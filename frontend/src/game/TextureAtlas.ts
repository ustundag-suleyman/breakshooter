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

/**
 * v1.3.0 Terk Edilmiş Endüstriyel Arena — 14 MapMaterialId 32×32 Piksel-Art Dokusu
 * Kaynak: DESIGN_SYSTEM.md §5.4 (home-hero-bg.jpg endüstriyel harabe paleti).
 * AVM_MAP_COLLIDERS geometrisine dokunulmadan tüm yüzeyler yenilenir.
 */
function generateMapTexture(materialId: MapMaterialId): THREE.CanvasTexture {
  switch (materialId) {
    case 'mall_floor_tile': {
      // 1. Aydınlık yıpranmış endüstriyel beton zemin karoları
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#626975');
      px(ctx, 16, 0, 16, 16, '#565D69');
      px(ctx, 0, 16, 16, 16, '#565D69');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 101);
          if (r > 0.86) px(ctx, x, y, 2, 2, '#7A8291');
          else if (r < 0.12) px(ctx, x, y, 2, 2, '#454B57');
          else if (r > 0.44 && r < 0.47) px(ctx, x, y, 2, 1, '#855A49');
        }
      }
      // Belirgin karo derzleri
      px(ctx, 0, 0, 32, 1, '#3D434F');
      px(ctx, 0, 16, 32, 1, '#3D434F');
      px(ctx, 0, 0, 1, 32, '#3D434F');
      px(ctx, 16, 0, 1, 32, '#3D434F');
      // Piksel beton çatlakları
      px(ctx, 5, 6, 4, 1, '#414754');
      px(ctx, 8, 7, 3, 1, '#414754');
      px(ctx, 10, 8, 2, 1, '#414754');
      px(ctx, 21, 22, 5, 1, '#414754');
      px(ctx, 24, 23, 3, 1, '#414754');
      return configurePixelTexture(c);
    }

    case 'mall_ceiling_grid': {
      // 2. Çelik ızgara tavan + aydınlık sıcak amber/kırmızı tavan ışıkları
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#2F3643');
      // Çelik kiriş & ızgara çerçevesi
      px(ctx, 0, 0, 32, 3, '#525B6B');
      px(ctx, 0, 0, 3, 32, '#525B6B');
      px(ctx, 0, 15, 32, 2, '#414957');
      px(ctx, 15, 0, 2, 32, '#414957');
      px(ctx, 3, 3, 12, 12, '#3B4250');
      px(ctx, 17, 3, 15, 12, '#343B48');
      px(ctx, 3, 17, 12, 15, '#343B48');
      px(ctx, 17, 17, 15, 15, '#3B4250');
      // İnce ızgara çizgileri
      for (let i = 5; i < 32; i += 4) {
        px(ctx, i, 3, 1, 29, '#282E3A');
        px(ctx, 3, i, 29, 1, '#282E3A');
      }
      // Sıcak amber gömülü tavan ışık paneli
      px(ctx, 5, 5, 8, 8, '#F5BD6E');
      px(ctx, 6, 6, 6, 6, '#FFF1CC');
      // Kırmızı taktik uyarı ışığı (çapraz kare)
      px(ctx, 20, 20, 8, 5, '#E85A52');
      px(ctx, 21, 21, 6, 3, '#FFB0A6');
      return configurePixelTexture(c);
    }

    case 'mall_wall_base': {
      // 3. Yıpranmış açık gri-sıcak taş tuğla-beton duvar
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#737780');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 103);
          if (r > 0.82) px(ctx, x, y, 2, 2, '#868B96');
          else if (r < 0.16) px(ctx, x, y, 2, 2, '#626670');
        }
      }
      // Dökülmüş sıva altından görünen sıcak paslı endüstriyel tuğla bölgesi
      px(ctx, 5, 7, 12, 9, '#4D515C');
      for (let row = 0; row < 3; row += 1) {
        const y = 8 + row * 3;
        const off = (row % 2) * 3;
        for (let x = 6 + off; x < 16; x += 5) {
          px(ctx, x, y, 4, 2, row % 2 === 0 ? '#945848' : '#7A4437');
        }
      }
      // Yatay beton kiriş çizgisi & çatlaklar
      px(ctx, 0, 19, 32, 2, '#555A66');
      px(ctx, 22, 3, 1, 7, '#474C57');
      px(ctx, 23, 9, 2, 4, '#474C57');
      px(ctx, 25, 13, 1, 4, '#474C57');
      // Alt beton süpürgelik
      px(ctx, 0, 26, 32, 6, '#505561');
      px(ctx, 0, 26, 32, 1, '#3E434E');
      px(ctx, 0, 0, 1, 32, '#5A5F6B');
      return configurePixelTexture(c);
    }

    case 'spawn_wall_red': {
      // 4. Kırmızı Takım başlangıç odası endüstriyel taktik duvarı
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#565B67');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 104);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#686E7D');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#484D59');
        }
      }
      // Yüksek görünürlüklü parlak kırmızı taktik şerit + çerçeve
      px(ctx, 0, 5, 32, 9, '#912D28');
      px(ctx, 0, 6, 32, 7, '#E8544C');
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 8, 4, 2, '#FF857D');
        px(ctx, x + 1, 10, 2, 1, '#FFB8B3');
      }
      // Alt çelik süpürgelik
      px(ctx, 0, 26, 32, 6, '#404654');
      px(ctx, 0, 26, 32, 1, '#667085');
      return configurePixelTexture(c);
    }

    case 'spawn_wall_blue': {
      // 5. Mavi Takım başlangıç odası endüstriyel taktik duvarı
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#565B67');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 105);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#686E7D');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#484D59');
        }
      }
      // Yüksek görünürlüklü parlak mavi taktik şerit + çerçeve
      px(ctx, 0, 5, 32, 9, '#254C99');
      px(ctx, 0, 6, 32, 7, '#4B90FA');
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 8, 4, 2, '#A8D0FF');
        px(ctx, x + 1, 10, 2, 1, '#E6F2FF');
      }
      // Alt çelik süpürgelik
      px(ctx, 0, 26, 32, 6, '#404654');
      px(ctx, 0, 26, 32, 1, '#667085');
      return configurePixelTexture(c);
    }

    case 'mall_column': {
      // 6. Belirgin sarı-siyah tehlike şeritli endüstriyel çelik kolon
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#646C7A');
      // Dikey perçinli çelik paneller
      for (let x = 0; x < 32; x += 8) {
        px(ctx, x, 5, 1, 22, '#434A57');
        px(ctx, x + 1, 5, 2, 22, '#7B8596');
        px(ctx, x + 3, 8, 1, 1, '#9EADC2');
        px(ctx, x + 3, 22, 1, 1, '#9EADC2');
      }
      // Dikey pas akıntıları
      px(ctx, 6, 6, 2, 9, '#945440');
      px(ctx, 21, 14, 2, 11, '#945440');
      // Üst & alt 45° yüksek kontrastlı sarı-siyah tehlike şeritleri
      for (let y = 0; y < 5; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const stripe = Math.floor((x + y) / 4) % 2 === 0;
          px(ctx, x, y, 1, 1, stripe ? '#F5C23B' : '#262A33');
          px(ctx, x, 27 + y, 1, 1, stripe ? '#F5C23B' : '#262A33');
        }
      }
      px(ctx, 0, 5, 32, 1, '#262A33');
      px(ctx, 0, 26, 32, 1, '#262A33');
      return configurePixelTexture(c);
    }

    case 'shop_facade_teal': {
      // 7. Terk edilmiş çelik kepenkli & kırık camlı endüstriyel cephe (soğuk çelik)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#4C5869');
      // Çelik çerçeve
      px(ctx, 0, 0, 32, 3, '#3B4554');
      px(ctx, 0, 28, 32, 4, '#3B4554');
      px(ctx, 0, 0, 2, 32, '#3B4554');
      px(ctx, 30, 0, 2, 32, '#3B4554');
      // Kısmen inmiş metal kepenk olukları (üst yarı)
      px(ctx, 3, 4, 26, 11, '#5D6A7D');
      for (let y = 5; y < 15; y += 2) {
        px(ctx, 3, y, 26, 1, '#444F5E');
      }
      px(ctx, 3, 14, 26, 1, '#77879E');
      // Alt kırık/tozlu petrol camı
      px(ctx, 4, 15, 24, 12, '#4A7382');
      px(ctx, 6, 16, 8, 10, '#6292A3');
      // Çapraz cam yansıması ve kırık yarık
      px(ctx, 8, 17, 2, 7, '#8EC0D1');
      px(ctx, 19, 17, 5, 5, '#252C38');
      px(ctx, 18, 22, 3, 3, '#252C38');
      px(ctx, 16, 19, 2, 2, '#8EC0D1');
      return configurePixelTexture(c);
    }

    case 'shop_facade_coral': {
      // 8. Paslı oluklu sac & eski endüstriyel tabela cephesi (sıcak pas)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#7A483C');
      // Oluklu paslı sac dikey şeritleri
      for (let x = 0; x < 32; x += 3) {
        px(ctx, x, 0, 2, 32, '#91584A');
        px(ctx, x + 2, 0, 1, 32, '#5E352B');
      }
      // Üst/alt pas-turuncu metal kirişler
      px(ctx, 0, 0, 32, 4, '#BD6D4F');
      px(ctx, 0, 4, 32, 1, '#4D2B22');
      px(ctx, 0, 28, 32, 4, '#5E372D');
      // Endüstriyel pencere boşluğu
      px(ctx, 5, 9, 22, 14, '#363D4A');
      px(ctx, 5, 9, 22, 1, '#BD6D4F');
      px(ctx, 15, 9, 2, 14, '#91584A');
      px(ctx, 5, 16, 22, 1, '#91584A');
      // Akmış pas şeritleri
      px(ctx, 7, 23, 2, 5, '#BD6D4F');
      px(ctx, 22, 23, 2, 4, '#BD6D4F');
      return configurePixelTexture(c);
    }

    case 'food_facade_warm': {
      // 9. Yıpranmış elektrik/kontrol panolu sıcak gri endüstriyel bölme cephesi
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#6E6964');
      for (let x = 0; x < 32; x += 8) {
        px(ctx, x, 0, 1, 32, '#59544F');
      }
      // Elektrik kabini & havalandırma ızgarası
      px(ctx, 4, 5, 24, 15, '#3E4552');
      px(ctx, 5, 6, 22, 13, '#505969');
      for (let y = 8; y < 14; y += 2) {
        px(ctx, 7, y, 10, 1, '#303642');
      }
      // Küçük kırmızı durum LED'i + kadran
      px(ctx, 21, 8, 2, 2, '#F25C54');
      px(ctx, 21, 12, 4, 4, '#667287');
      px(ctx, 22, 13, 2, 2, '#E0A14E');
      // Eski sıcak kehribar uyarı şeridi
      px(ctx, 0, 23, 32, 3, '#E0A14E');
      px(ctx, 0, 23, 32, 1, '#F7C472');
      px(ctx, 0, 26, 32, 6, '#59544F');
      return configurePixelTexture(c);
    }

    case 'cover_wood_bench': {
      // 10. Okunabilir askeri ahşap mühimmat sandığı (32×32)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#737D5A');
      // Yatay zeytin/ahşap çıtalar
      for (let y = 0; y < 32; y += 8) {
        px(ctx, 0, y, 32, 2, '#86916A');
        px(ctx, 0, y + 3, 32, 4, '#606A4B');
        px(ctx, 0, y + 7, 32, 1, '#444C35');
      }
      // Köşelerde çelik destek kuşakları
      px(ctx, 0, 0, 4, 32, '#4F5866');
      px(ctx, 28, 0, 4, 32, '#4F5866');
      px(ctx, 0, 0, 32, 3, '#4F5866');
      px(ctx, 0, 29, 32, 3, '#4F5866');
      // Belirgin sarı mühimmat şablon işareti
      px(ctx, 9, 13, 6, 2, '#E8CB74');
      px(ctx, 9, 17, 14, 2, '#E8CB74');
      px(ctx, 18, 13, 5, 2, '#E8CB74');
      return configurePixelTexture(c);
    }

    case 'cover_counter_tile': {
      // 11. Zırhlı endüstriyel metal sandık / ağır çelik barikat (32×32)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#657082');
      // Üst parlama kenarı & zırh çerçevesi
      px(ctx, 0, 0, 32, 3, '#8B98AD');
      px(ctx, 0, 3, 32, 2, '#4E5766');
      px(ctx, 0, 28, 32, 4, '#434B59');
      px(ctx, 0, 0, 3, 32, '#4E5766');
      px(ctx, 29, 0, 3, 32, '#4E5766');
      // İç zırh plakası ve yatay kaburgalar
      px(ctx, 5, 7, 22, 19, '#505A6B');
      px(ctx, 6, 8, 20, 17, '#657082');
      px(ctx, 6, 15, 20, 2, '#434B59');
      // Perçin noktaları
      px(ctx, 7, 9, 2, 2, '#A3B0C4');
      px(ctx, 23, 9, 2, 2, '#A3B0C4');
      px(ctx, 7, 22, 2, 2, '#A3B0C4');
      px(ctx, 23, 22, 2, 2, '#A3B0C4');
      // Ortada paslı çizik ve net sarı-siyah köşe uyarı bandı
      px(ctx, 11, 11, 8, 2, '#9C5E48');
      px(ctx, 15, 19, 6, 2, '#9C5E48');
      for (let x = 4; x < 28; x += 4) {
        px(ctx, x, 26, 2, 2, '#F5C23B');
        px(ctx, x + 2, 26, 2, 2, '#262A33');
      }
      return configurePixelTexture(c);
    }

    case 'cover_planter_green': {
      // 12. Paslı endüstriyel metal variller & askeri kasa yığını (32×32)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#4F5663');
      // Sol zeytin-yeşil varil (x: 1..11)
      px(ctx, 1, 2, 10, 22, '#5E7A5C');
      px(ctx, 1, 2, 10, 2, '#779675');
      px(ctx, 1, 9, 10, 2, '#435941');
      px(ctx, 1, 16, 10, 2, '#435941');
      px(ctx, 3, 11, 4, 4, '#BA6647');
      // Orta petrol-çelik varil (x: 12..21)
      px(ctx, 12, 1, 9, 23, '#52737D');
      px(ctx, 12, 1, 9, 2, '#6C94A1');
      px(ctx, 12, 8, 9, 2, '#3A535C');
      px(ctx, 12, 15, 9, 2, '#3A535C');
      px(ctx, 15, 18, 4, 3, '#BA6647');
      // Sağ paslı kırmızı varil (x: 22..31)
      px(ctx, 22, 3, 9, 21, '#9E5040');
      px(ctx, 22, 3, 9, 2, '#C26755');
      px(ctx, 22, 10, 9, 2, '#73382C');
      px(ctx, 22, 17, 9, 2, '#73382C');
      // Alt beton palet/taban
      px(ctx, 0, 24, 32, 8, '#4F5663');
      px(ctx, 0, 24, 32, 2, '#3A404D');
      px(ctx, 4, 27, 8, 3, '#676F80');
      px(ctx, 20, 27, 8, 3, '#676F80');
      return configurePixelTexture(c);
    }

    case 'fountain_stone': {
      // 13. Yıpranmış açık beton merkez platform / kuru endüstriyel havuz duvarı
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#757B87');
      // Üst parlama kenarı
      px(ctx, 0, 0, 32, 4, '#9098A6');
      px(ctx, 0, 4, 32, 1, '#494E59');
      // Çatlak beton bloklar
      for (let row = 0; row < 4; row += 1) {
        const y = 5 + row * 7;
        px(ctx, 0, y + 6, 32, 1, '#494E59');
        const offset = (row % 2) * 8;
        for (let x = offset; x < 32; x += 16) {
          px(ctx, x, y, 1, 7, '#494E59');
          px(ctx, x + 2, y + 1, 12, 4, row % 2 === 0 ? '#757B87' : '#646A75');
        }
      }
      // Kenar yosun ve pas izleri
      px(ctx, 3, 14, 5, 3, '#7A775A');
      px(ctx, 21, 22, 6, 4, '#965A46');
      px(ctx, 12, 6, 4, 2, '#7A775A');
      return configurePixelTexture(c);
    }

    case 'fountain_water': {
      // 14. Endüstriyel soğutma/yağmur suyu birikintisi (32×32, aydınlık çelik-petrol)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#396275');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 4) {
          const r = hash2(x, y, 114);
          if (r > 0.6) px(ctx, x, y, 4, 2, '#4A7C94');
        }
      }
      // İnce soğuk petrol dalga çizgileri
      px(ctx, 3, 5, 9, 1, '#6BA6C2');
      px(ctx, 18, 11, 10, 1, '#6BA6C2');
      px(ctx, 6, 19, 11, 1, '#6BA6C2');
      px(ctx, 16, 26, 9, 1, '#6BA6C2');
      // Hafif amber/kırmızı ortam yansıma pikselleri
      px(ctx, 9, 6, 3, 1, '#B37664');
      px(ctx, 22, 12, 3, 1, '#B37664');
      px(ctx, 11, 20, 4, 1, '#B37664');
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
  px(hfctx, 0, 0, 32, 32, '#E3A373');
  // Yan gölge çerçevesi
  px(hfctx, 0, 0, 3, 32, '#BA7B4F');
  px(hfctx, 29, 0, 3, 32, '#BA7B4F');
  px(hfctx, 0, 28, 32, 4, '#BA7B4F');

  // Üst alın bölgesi (operatöre göre miğfer gölgesi / saç / bandana / bere)
  if (operatorId === 'kaplan') {
    px(hfctx, 0, 0, 32, 8, '#2B3136');
    px(hfctx, 0, 6, 32, 2, '#181C20');
  } else if (operatorId === 'tilki') {
    px(hfctx, 0, 0, 32, 8, '#2A221E');
    px(hfctx, 6, 4, 10, 2, '#42352E');
    px(hfctx, 0, 7, 5, 4, '#2A221E');
    px(hfctx, 27, 7, 5, 4, '#2A221E');
  } else if (operatorId === 'kurt') {
    px(hfctx, 0, 0, 32, 5, '#1F1916');
    px(hfctx, 0, 5, 32, 5, accent);
    px(hfctx, 0, 5, 32, 1, accentBright);
  } else if (operatorId === 'sahin') {
    px(hfctx, 0, 0, 32, 7, '#262B34');
    px(hfctx, 0, 6, 32, 2, accent);
  }

  // Sert kaşlar ve belirgin gözler
  px(hfctx, 5, 11, 8, 2, '#2A1D17');
  px(hfctx, 19, 11, 8, 2, '#2A1D17');
  px(hfctx, 7, 13, 5, 3, '#FAF7F5');
  px(hfctx, 20, 13, 5, 3, '#FAF7F5');
  px(hfctx, 8, 13, 3, 3, '#120E0E');
  px(hfctx, 21, 13, 3, 3, '#120E0E');
  // Burun gölgesi & kararlı ağız
  px(hfctx, 14, 16, 4, 4, '#C78355');
  px(hfctx, 11, 22, 10, 2, '#8F5233');

  // Operatör çene/sakal/kayış detayları
  if (operatorId === 'kaplan') {
    // Çene kayışı
    px(hfctx, 0, 14, 3, 14, '#181C20');
    px(hfctx, 29, 14, 3, 14, '#181C20');
    px(hfctx, 3, 26, 26, 3, '#181C20');
  } else if (operatorId === 'sahin') {
    // Gür piksel bıyık ve sakal
    px(hfctx, 2, 20, 28, 12, '#3A2C22');
    px(hfctx, 5, 20, 22, 3, '#524034');
    px(hfctx, 10, 23, 12, 2, '#2A1F17');
    px(hfctx, 6, 26, 20, 4, '#47362A');
  }

  // 3. Head Side (32×32)
  const [hsc, hsctx] = createCanvas(32);
  px(hsctx, 0, 0, 32, 32, '#D9986A');
  if (operatorId === 'kaplan') {
    px(hsctx, 0, 0, 32, 16, '#2B3136');
    px(hsctx, 0, 10, 32, 3, accent);
    px(hsctx, 12, 16, 6, 16, '#181C20');
  } else if (operatorId === 'tilki') {
    px(hsctx, 0, 0, 32, 14, '#2A221E');
    px(hsctx, 10, 12, 12, 12, '#1E242E');
    px(hsctx, 13, 15, 6, 6, accent);
  } else if (operatorId === 'kurt') {
    px(hsctx, 0, 0, 32, 6, '#1F1916');
    px(hsctx, 0, 6, 32, 5, accent);
    px(hsctx, 0, 6, 32, 1, accentBright);
  } else if (operatorId === 'sahin') {
    px(hsctx, 0, 0, 32, 10, '#262B34');
    px(hsctx, 0, 9, 32, 2, accent);
    px(hsctx, 0, 21, 32, 11, '#3A2C22');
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
