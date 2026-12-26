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
      // 1. Koyu yıpranmış beton zemin karoları
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#363A42');
      px(ctx, 16, 0, 16, 16, '#2E323A');
      px(ctx, 0, 16, 16, 16, '#2E323A');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 101);
          if (r > 0.86) px(ctx, x, y, 2, 2, '#4A4F59');
          else if (r < 0.12) px(ctx, x, y, 2, 2, '#22252C');
          else if (r > 0.44 && r < 0.47) px(ctx, x, y, 2, 1, '#5C3A2E');
        }
      }
      // Derin derzler
      px(ctx, 0, 0, 32, 1, '#1E2128');
      px(ctx, 0, 16, 32, 1, '#1E2128');
      px(ctx, 0, 0, 1, 32, '#1E2128');
      px(ctx, 16, 0, 1, 32, '#1E2128');
      // Piksel beton çatlakları
      px(ctx, 5, 6, 4, 1, '#22252C');
      px(ctx, 8, 7, 3, 1, '#22252C');
      px(ctx, 10, 8, 2, 1, '#22252C');
      px(ctx, 21, 22, 5, 1, '#22252C');
      px(ctx, 24, 23, 3, 1, '#22252C');
      return configurePixelTexture(c);
    }

    case 'mall_ceiling_grid': {
      // 2. Koyu çelik ızgara tavan + sıcak amber/kırmızı tavan ışıkları
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#12151B');
      // Çelik kiriş & ızgara çerçevesi
      px(ctx, 0, 0, 32, 3, '#2B303A');
      px(ctx, 0, 0, 3, 32, '#2B303A');
      px(ctx, 0, 15, 32, 2, '#1D2128');
      px(ctx, 15, 0, 2, 32, '#1D2128');
      px(ctx, 3, 3, 12, 12, '#1D2128');
      px(ctx, 17, 3, 15, 12, '#171B22');
      px(ctx, 3, 17, 12, 15, '#171B22');
      px(ctx, 17, 17, 15, 15, '#1D2128');
      // İnce ızgara çizgileri
      for (let i = 5; i < 32; i += 4) {
        px(ctx, i, 3, 1, 29, '#12151B');
        px(ctx, 3, i, 29, 1, '#12151B');
      }
      // Sıcak amber gömülü tavan ışık paneli
      px(ctx, 5, 5, 8, 8, '#E8A95A');
      px(ctx, 6, 6, 6, 6, '#FCD9A4');
      // Kırmızı taktik uyarı ışığı (çapraz kare)
      px(ctx, 20, 20, 8, 5, '#DA463E');
      px(ctx, 21, 21, 6, 3, '#FF8A7A');
      return configurePixelTexture(c);
    }

    case 'mall_wall_base': {
      // 3. Çatlak ve paslı endüstriyel tuğla-beton duvar
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#3E4148');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 103);
          if (r > 0.82) px(ctx, x, y, 2, 2, '#4B4F58');
          else if (r < 0.16) px(ctx, x, y, 2, 2, '#33363D');
        }
      }
      // Dökülmüş sıva altından görünen paslı endüstriyel tuğla bölgesi
      px(ctx, 5, 7, 12, 9, '#24272E');
      for (let row = 0; row < 3; row += 1) {
        const y = 8 + row * 3;
        const off = (row % 2) * 3;
        for (let x = 6 + off; x < 16; x += 5) {
          px(ctx, x, y, 4, 2, row % 2 === 0 ? '#5C342B' : '#472720');
        }
      }
      // Yatay paslı kiriş çizgisi & çatlaklar
      px(ctx, 0, 19, 32, 2, '#2B2E36');
      px(ctx, 22, 3, 1, 7, '#22252C');
      px(ctx, 23, 9, 2, 4, '#22252C');
      px(ctx, 25, 13, 1, 4, '#22252C');
      // Alt koyu beton süpürgelik
      px(ctx, 0, 26, 32, 6, '#24272E');
      px(ctx, 0, 26, 32, 1, '#1A1D24');
      px(ctx, 0, 0, 1, 32, '#292C33');
      return configurePixelTexture(c);
    }

    case 'spawn_wall_red': {
      // 4. Kırmızı Takım başlangıç odası endüstriyel taktik duvarı
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#2B2E36');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 104);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#363A44');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#22252C');
        }
      }
      // Yüksek görünürlüklü parlak kırmızı taktik şerit + koyu çerçeve
      px(ctx, 0, 5, 32, 9, '#6E1F1B');
      px(ctx, 0, 6, 32, 7, '#DA463E');
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 8, 4, 2, '#FF6B63');
        px(ctx, x + 1, 10, 2, 1, '#FF9A94');
      }
      // Alt koyu çelik süpürgelik
      px(ctx, 0, 26, 32, 6, '#1C1F26');
      px(ctx, 0, 26, 32, 1, '#3A404D');
      return configurePixelTexture(c);
    }

    case 'spawn_wall_blue': {
      // 5. Mavi Takım başlangıç odası endüstriyel taktik duvarı
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#2B2E36');
      for (let y = 0; y < 27; y += 2) {
        for (let x = 0; x < 32; x += 2) {
          const r = hash2(x, y, 105);
          if (r > 0.85) px(ctx, x, y, 2, 2, '#363A44');
          else if (r < 0.14) px(ctx, x, y, 2, 2, '#22252C');
        }
      }
      // Yüksek görünürlüklü parlak mavi taktik şerit + koyu çerçeve
      px(ctx, 0, 5, 32, 9, '#1D3A73');
      px(ctx, 0, 6, 32, 7, '#3B82F6');
      for (let x = 2; x < 32; x += 8) {
        px(ctx, x, 8, 4, 2, '#93C5FD');
        px(ctx, x + 1, 10, 2, 1, '#DBEAFE');
      }
      // Alt koyu çelik süpürgelik
      px(ctx, 0, 26, 32, 6, '#1C1F26');
      px(ctx, 0, 26, 32, 1, '#3A404D');
      return configurePixelTexture(c);
    }

    case 'mall_column': {
      // 6. Sarı-siyah tehlike şeritli endüstriyel çelik kolon
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#373C45');
      // Dikey perçinli çelik paneller
      for (let x = 0; x < 32; x += 8) {
        px(ctx, x, 5, 1, 22, '#23272F');
        px(ctx, x + 1, 5, 2, 22, '#464C57');
        px(ctx, x + 3, 8, 1, 1, '#647082');
        px(ctx, x + 3, 22, 1, 1, '#647082');
      }
      // Dikey pas akıntıları
      px(ctx, 6, 6, 2, 9, '#693728');
      px(ctx, 21, 14, 2, 11, '#693728');
      // Üst & alt 45° sarı-siyah tehlike şeritleri
      for (let y = 0; y < 5; y += 1) {
        for (let x = 0; x < 32; x += 1) {
          const stripe = Math.floor((x + y) / 4) % 2 === 0;
          px(ctx, x, y, 1, 1, stripe ? '#D4A024' : '#181A20');
          px(ctx, x, 27 + y, 1, 1, stripe ? '#D4A024' : '#181A20');
        }
      }
      px(ctx, 0, 5, 32, 1, '#181A20');
      px(ctx, 0, 26, 32, 1, '#181A20');
      return configurePixelTexture(c);
    }

    case 'shop_facade_teal': {
      // 7. Terk edilmiş çelik kepenkli & kırık camlı endüstriyel cephe (soğuk çelik)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#262D36');
      // Çelik çerçeve
      px(ctx, 0, 0, 32, 3, '#1C222B');
      px(ctx, 0, 28, 32, 4, '#1C222B');
      px(ctx, 0, 0, 2, 32, '#1C222B');
      px(ctx, 30, 0, 2, 32, '#1C222B');
      // Kısmen inmiş metal kepenk olukları (üst yarı)
      px(ctx, 3, 4, 26, 11, '#303742');
      for (let y = 5; y < 15; y += 2) {
        px(ctx, 3, y, 26, 1, '#222832');
      }
      px(ctx, 3, 14, 26, 1, '#465161');
      // Alt kırık/tozlu koyu petrol camı
      px(ctx, 4, 15, 24, 12, '#2C4752');
      px(ctx, 6, 16, 8, 10, '#3D6270');
      // Çapraz cam yansıması ve kırık siyah yarık
      px(ctx, 8, 17, 2, 7, '#5D8696');
      px(ctx, 19, 17, 5, 5, '#13171F');
      px(ctx, 18, 22, 3, 3, '#13171F');
      px(ctx, 16, 19, 2, 2, '#5D8696');
      return configurePixelTexture(c);
    }

    case 'shop_facade_coral': {
      // 8. Paslı oluklu sac & eski endüstriyel tabela cephesi (sıcak pas)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#4A2820');
      // Oluklu paslı sac dikey şeritleri
      for (let x = 0; x < 32; x += 3) {
        px(ctx, x, 0, 2, 32, '#5E342A');
        px(ctx, x + 2, 0, 1, 32, '#351C16');
      }
      // Üst/alt pas-turuncu metal kirişler
      px(ctx, 0, 0, 32, 4, '#8F4A32');
      px(ctx, 0, 4, 32, 1, '#2A1612');
      px(ctx, 0, 28, 32, 4, '#361D17');
      // Koyu endüstriyel pencere boşluğu
      px(ctx, 5, 9, 22, 14, '#1B1E26');
      px(ctx, 5, 9, 22, 1, '#8F4A32');
      px(ctx, 15, 9, 2, 14, '#5E342A');
      px(ctx, 5, 16, 22, 1, '#5E342A');
      // Akmış pas şeritleri
      px(ctx, 7, 23, 2, 5, '#8F4A32');
      px(ctx, 22, 23, 2, 4, '#8F4A32');
      return configurePixelTexture(c);
    }

    case 'food_facade_warm': {
      // 9. Yıpranmış elektrik/kontrol panolu endüstriyel bölme cephesi
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#3B3835');
      for (let x = 0; x < 32; x += 8) {
        px(ctx, x, 0, 1, 32, '#2E2B28');
      }
      // Koyu elektrik kabini & havalandırma ızgarası
      px(ctx, 4, 5, 24, 15, '#1E2229');
      px(ctx, 5, 6, 22, 13, '#282D36');
      for (let y = 8; y < 14; y += 2) {
        px(ctx, 7, y, 10, 1, '#14171D');
      }
      // Küçük kırmızı durum LED'i + kadran
      px(ctx, 21, 8, 2, 2, '#DA463E');
      px(ctx, 21, 12, 4, 4, '#39414E');
      px(ctx, 22, 13, 2, 2, '#B57A34');
      // Eski sıcak kehribar uyarı şeridi
      px(ctx, 0, 23, 32, 3, '#B57A34');
      px(ctx, 0, 23, 32, 1, '#D49A48');
      px(ctx, 0, 26, 32, 6, '#2E2B28');
      return configurePixelTexture(c);
    }

    case 'cover_wood_bench': {
      // 10. Koyu askeri ahşap mühimmat sandığı (32×32)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#464E35');
      // Yatay koyu zeytin/ahşap çıtalar
      for (let y = 0; y < 32; y += 8) {
        px(ctx, 0, y, 32, 2, '#535C40');
        px(ctx, 0, y + 3, 32, 4, '#363D29');
        px(ctx, 0, y + 7, 32, 1, '#22261A');
      }
      // Köşelerde koyu metal destek kuşakları
      px(ctx, 0, 0, 4, 32, '#2B3038');
      px(ctx, 28, 0, 4, 32, '#2B3038');
      px(ctx, 0, 0, 32, 3, '#2B3038');
      px(ctx, 0, 29, 32, 3, '#2B3038');
      // Soluk sarı mühimmat şablon işareti
      px(ctx, 9, 13, 6, 2, '#B89C4E');
      px(ctx, 9, 17, 14, 2, '#B89C4E');
      px(ctx, 18, 13, 5, 2, '#B89C4E');
      return configurePixelTexture(c);
    }

    case 'cover_counter_tile': {
      // 11. Koyu zırhlı endüstriyel metal sandık / ağır çelik barikat (32×32)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#3A414D');
      // Üst parlama kenarı & zırh çerçevesi
      px(ctx, 0, 0, 32, 3, '#596373');
      px(ctx, 0, 3, 32, 2, '#2A303A');
      px(ctx, 0, 28, 32, 4, '#232830');
      px(ctx, 0, 0, 3, 32, '#2A303A');
      px(ctx, 29, 0, 3, 32, '#2A303A');
      // İç zırh plakası ve yatay kaburgalar
      px(ctx, 5, 7, 22, 19, '#2A303A');
      px(ctx, 6, 8, 20, 17, '#3A414D');
      px(ctx, 6, 15, 20, 2, '#232830');
      // Perçin noktaları
      px(ctx, 7, 9, 2, 2, '#6F7A8C');
      px(ctx, 23, 9, 2, 2, '#6F7A8C');
      px(ctx, 7, 22, 2, 2, '#6F7A8C');
      px(ctx, 23, 22, 2, 2, '#6F7A8C');
      // Ortada paslı çizik ve ince sarı-siyah köşe uyarı bandı
      px(ctx, 11, 11, 8, 2, '#6B3B2B');
      px(ctx, 15, 19, 6, 2, '#6B3B2B');
      for (let x = 4; x < 28; x += 4) {
        px(ctx, x, 26, 2, 2, '#D4A024');
        px(ctx, x + 2, 26, 2, 2, '#181A20');
      }
      return configurePixelTexture(c);
    }

    case 'cover_planter_green': {
      // 12. Paslı endüstriyel metal variller & koyu askeri kasa yığını (32×32)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#2B2E35');
      // Sol zeytin-yeşil varil (x: 1..11)
      px(ctx, 1, 2, 10, 22, '#364935');
      px(ctx, 1, 2, 10, 2, '#4A6148');
      px(ctx, 1, 9, 10, 2, '#243123');
      px(ctx, 1, 16, 10, 2, '#243123');
      px(ctx, 3, 11, 4, 4, '#8A452C');
      // Orta petrol-çelik varil (x: 12..21)
      px(ctx, 12, 1, 9, 23, '#2E434A');
      px(ctx, 12, 1, 9, 2, '#435F69');
      px(ctx, 12, 8, 9, 2, '#1E2C31');
      px(ctx, 12, 15, 9, 2, '#1E2C31');
      px(ctx, 15, 18, 4, 3, '#8A452C');
      // Sağ paslı kırmızı varil (x: 22..31)
      px(ctx, 22, 3, 9, 21, '#6B3126');
      px(ctx, 22, 3, 9, 2, '#8A452C');
      px(ctx, 22, 10, 9, 2, '#461F18');
      px(ctx, 22, 17, 9, 2, '#461F18');
      // Alt koyu beton palet/taban
      px(ctx, 0, 24, 32, 8, '#2B2E35');
      px(ctx, 0, 24, 32, 2, '#1C1F26');
      px(ctx, 4, 27, 8, 3, '#3B404A');
      px(ctx, 20, 27, 8, 3, '#3B404A');
      return configurePixelTexture(c);
    }

    case 'fountain_stone': {
      // 13. Yıpranmış beton merkez platform / kuru endüstriyel havuz duvarı
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#43474F');
      // Üst parlama kenarı
      px(ctx, 0, 0, 32, 4, '#585D68');
      px(ctx, 0, 4, 32, 1, '#22252B');
      // Çatlak koyu beton bloklar
      for (let row = 0; row < 4; row += 1) {
        const y = 5 + row * 7;
        px(ctx, 0, y + 6, 32, 1, '#22252B');
        const offset = (row % 2) * 8;
        for (let x = offset; x < 32; x += 16) {
          px(ctx, x, y, 1, 7, '#22252B');
          px(ctx, x + 2, y + 1, 12, 4, row % 2 === 0 ? '#43474F' : '#353840');
        }
      }
      // Kenar yosun ve pas izleri
      px(ctx, 3, 14, 5, 3, '#4B4837');
      px(ctx, 21, 22, 6, 4, '#66392A');
      px(ctx, 12, 6, 4, 2, '#4B4837');
      return configurePixelTexture(c);
    }

    case 'fountain_water': {
      // 14. Endüstriyel soğutma/yağmur suyu birikintisi (32×32, koyu çelik-petrol)
      const [c, ctx] = createCanvas(32);
      px(ctx, 0, 0, 32, 32, '#1F3946');
      for (let y = 0; y < 32; y += 2) {
        for (let x = 0; x < 32; x += 4) {
          const r = hash2(x, y, 114);
          if (r > 0.6) px(ctx, x, y, 4, 2, '#284B5C');
        }
      }
      // İnce soğuk petrol dalga çizgileri
      px(ctx, 3, 5, 9, 1, '#3D6D82');
      px(ctx, 18, 11, 10, 1, '#3D6D82');
      px(ctx, 6, 19, 11, 1, '#3D6D82');
      px(ctx, 16, 26, 9, 1, '#3D6D82');
      // Hafif amber/kırmızı ortam yansıma pikselleri
      px(ctx, 9, 6, 3, 1, '#7A4A3E');
      px(ctx, 22, 12, 3, 1, '#7A4A3E');
      px(ctx, 11, 20, 4, 1, '#7A4A3E');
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
