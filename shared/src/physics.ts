import {
  GRENADE_CONFIG,
  PLAYER_HIT_ZONES,
  PLAYER_PHYSICS,
  SERVER_TICK_DT,
} from './constants.js';
import { AVM_MAP_COLLIDERS } from './map.js';
import type {
  AABB,
  FirearmConfig,
  GrenadePhysicsState,
  HitZone,
  MapCollider,
  PlayerMoveInput,
  PlayerPhysicsState,
  RaycastHit,
  Vec3,
} from './types.js';

const SKIN_EPS = 1e-4;
const RAY_EPS = 1e-9;
const HIT_ZONE_EPS = 1e-12;
const GRENADE_REST_VY_THRESHOLD = 0.6;
const GRENADE_STOP_SPEED_THRESHOLD = 0.05;
const GRENADE_ROLL_FRICTION_RATE = 5.0;

export function getPlayerHeight(isCrouching: boolean): number {
  return isCrouching ? PLAYER_PHYSICS.crouchingHeight : PLAYER_PHYSICS.standingHeight;
}

export function getPlayerEyeHeight(isCrouching: boolean): number {
  return isCrouching ? PLAYER_PHYSICS.crouchingEyeHeight : PLAYER_PHYSICS.standingEyeHeight;
}

export function getPlayerAABB(
  x: number,
  y: number,
  z: number,
  isCrouching: boolean
): AABB {
  const hw = PLAYER_PHYSICS.halfWidth;
  return {
    minX: x - hw,
    maxX: x + hw,
    minY: y,
    maxY: y + getPlayerHeight(isCrouching),
    minZ: z - hw,
    maxZ: z + hw,
  };
}

/**
 * Three.js YXZ sağ el kuralı ile birim nişan vektörü:
 * pitch = 0 -> forward = (-Math.sin(yaw), 0, -Math.cos(yaw))
 */
export function getAimDirection(yaw: number, pitch: number): Vec3 {
  const clampedPitch = clampPitch(pitch);
  const cosPitch = Math.cos(clampedPitch);
  return {
    x: -cosPitch * Math.sin(yaw),
    y: Math.sin(clampedPitch),
    z: -cosPitch * Math.cos(yaw),
  };
}

export function clampPitch(pitch: number): number {
  if (!Number.isFinite(pitch)) return 0;
  return Math.max(-PLAYER_PHYSICS.maxPitchRad, Math.min(PLAYER_PHYSICS.maxPitchRad, pitch));
}

export function normalizeYaw(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0;
  let result = yaw % (Math.PI * 2);
  if (result > Math.PI) result -= Math.PI * 2;
  if (result < -Math.PI) result += Math.PI * 2;
  return result;
}

export function aabbIntersects(a: AABB, b: AABB): boolean {
  return (
    a.minX < b.maxX &&
    a.maxX > b.minX &&
    a.minY < b.maxY &&
    a.maxY > b.minY &&
    a.minZ < b.maxZ &&
    a.maxZ > b.minZ
  );
}

/**
 * Eğilmiş oyuncunun ayağa kalkabilmesi için (1.25m -> 1.80m) üst boşluğun açık olup olmadığını kontrol eder.
 */
export function canStandUp(
  x: number,
  y: number,
  z: number,
  colliders: readonly AABB[] = AVM_MAP_COLLIDERS
): boolean {
  const hw = PLAYER_PHYSICS.halfWidth - SKIN_EPS;
  const standingBox: AABB = {
    minX: x - hw,
    maxX: x + hw,
    minY: y + SKIN_EPS,
    maxY: y + PLAYER_PHYSICS.standingHeight - SKIN_EPS,
    minZ: z - hw,
    maxZ: z + hw,
  };

  for (let i = 0; i < colliders.length; i += 1) {
    if (aabbIntersects(standingBox, colliders[i])) {
      return false;
    }
  }
  return true;
}

function stepSinglePhysicsTick(
  state: PlayerPhysicsState,
  input: PlayerMoveInput,
  dt: number,
  colliders: readonly AABB[]
): PlayerPhysicsState {
  const yaw = normalizeYaw(input.yaw);
  const pitch = clampPitch(input.pitch);

  // 1. Eğilme / üst boşluk kontrolüyle kalkma
  let isCrouching = state.isCrouching;
  if (input.crouch) {
    isCrouching = true;
  } else if (isCrouching && canStandUp(state.x, state.y, state.z, colliders)) {
    isCrouching = false;
  }

  const hw = PLAYER_PHYSICS.halfWidth;
  const height = getPlayerHeight(isCrouching);

  // 2. Yatay hareket hızı (eğilme > Shift yavaş yürüme (-%30) > normal yürüyüş; hızlı koşma kaldırıldı)
  const rawForward = Number.isFinite(input.forward)
    ? Math.max(-1, Math.min(1, input.forward))
    : 0;
  const rawStrafe = Number.isFinite(input.strafe)
    ? Math.max(-1, Math.min(1, input.strafe))
    : 0;

  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  let wishX = fwdX * rawForward + rightX * rawStrafe;
  let wishZ = fwdZ * rawForward + rightZ * rawStrafe;
  const wishLen = Math.hypot(wishX, wishZ);
  if (wishLen > 1) {
    wishX /= wishLen;
    wishZ /= wishLen;
  }

  // 2b. Shift yavaş yürüme (-%30) ve ADS (-%20); sprint ve stamina tüketimi kaldırıldı
  const hasMoveInput = wishLen > 0.01;
  const effectiveAds = Boolean(input.ads);
  const isSlowWalking = !isCrouching && input.walk === true && hasMoveInput;

  const stamina = PLAYER_PHYSICS.maxStamina;
  const sprintExhausted = false;
  const staminaRegenDelayRemaining = 0;

  const baseSpeed = isCrouching
    ? PLAYER_PHYSICS.crouchSpeed
    : isSlowWalking
      ? PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.slowWalkSpeedMultiplier
      : PLAYER_PHYSICS.walkSpeed;

  const speedMult =
    Number.isFinite(state.moveSpeedMultiplier) && state.moveSpeedMultiplier > 0
      ? state.moveSpeedMultiplier
      : 1.0;

  const adsMult = effectiveAds ? PLAYER_PHYSICS.adsMoveSpeedMultiplier : 1.0;

  let vx = wishX * baseSpeed * speedMult * adsMult;
  let vz = wishZ * baseSpeed * speedMult * adsMult;

  // 3. Zıplama + sabit yerçekimi için tam kinematik dikey entegrasyon (dt-bağımsız 1.068m tepe)
  let vy = Number.isFinite(state.vy) ? state.vy : 0;
  let isGrounded = state.isGrounded;

  if (input.jump && isGrounded) {
    vy = PLAYER_PHYSICS.jumpVelocity;
    isGrounded = false;
  }

  const nextVy = vy - PLAYER_PHYSICS.gravity * dt;
  const dy = 0.5 * (vy + nextVy) * dt;
  vy = nextVy;

  let x = state.x;
  let y = state.y;
  let z = state.z;

  // 4. Eksen bazlı AABB kayma: X ekseni
  const dx = vx * dt;
  let nextX = x + dx;
  if (dx !== 0) {
    const minYCheck = y + SKIN_EPS;
    const maxYCheck = y + height - SKIN_EPS;
    const minZCheck = z - hw + SKIN_EPS;
    const maxZCheck = z + hw - SKIN_EPS;

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (
        maxYCheck <= box.minY ||
        minYCheck >= box.maxY ||
        maxZCheck <= box.minZ ||
        minZCheck >= box.maxZ
      ) {
        continue;
      }

      if (nextX + hw > box.minX && nextX - hw < box.maxX) {
        if (dx > 0) {
          nextX = Math.min(nextX, box.minX - hw);
          vx = 0;
        } else {
          nextX = Math.max(nextX, box.maxX + hw);
          vx = 0;
        }
      }
    }
  }
  x = nextX;

  // 5. Eksen bazlı AABB kayma: Z ekseni
  const dz = vz * dt;
  let nextZ = z + dz;
  if (dz !== 0) {
    const minYCheck = y + SKIN_EPS;
    const maxYCheck = y + height - SKIN_EPS;
    const minXCheck = x - hw + SKIN_EPS;
    const maxXCheck = x + hw - SKIN_EPS;

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (
        maxYCheck <= box.minY ||
        minYCheck >= box.maxY ||
        maxXCheck <= box.minX ||
        minXCheck >= box.maxX
      ) {
        continue;
      }

      if (nextZ + hw > box.minZ && nextZ - hw < box.maxZ) {
        if (dz > 0) {
          nextZ = Math.min(nextZ, box.minZ - hw);
          vz = 0;
        } else {
          nextZ = Math.max(nextZ, box.maxZ + hw);
          vz = 0;
        }
      }
    }
  }
  z = nextZ;

  // 6. Eksen bazlı AABB çözümü: Y ekseni
  let nextY = y + dy;
  isGrounded = false;
  const minXCheck = x - hw + SKIN_EPS;
  const maxXCheck = x + hw - SKIN_EPS;
  const minZCheck = z - hw + SKIN_EPS;
  const maxZCheck = z + hw - SKIN_EPS;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    if (
      maxXCheck <= box.minX ||
      minXCheck >= box.maxX ||
      maxZCheck <= box.minZ ||
      minZCheck >= box.maxZ
    ) {
      continue;
    }

    if (nextY < box.maxY && nextY + height > box.minY) {
      if (dy <= 0) {
        if (nextY < box.maxY && y >= box.maxY - 0.15) {
          nextY = Math.max(nextY, box.maxY);
          vy = 0;
          isGrounded = true;
        }
      } else if (nextY + height > box.minY && y + height <= box.minY + 0.15) {
        nextY = Math.min(nextY, box.minY - height);
        vy = 0;
      }
    }
  }
  y = nextY;

  return {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    yaw,
    pitch,
    isCrouching,
    isGrounded,
    moveSpeedMultiplier: speedMult,
    stamina,
    sprintExhausted,
    staminaRegenDelayRemaining,
  };
}

/**
 * Sunucu (60 Hz otorite) ve istemci (prediction + Poligon) için ortak deterministik 3D hareket fiziği.
 */
export function stepPlayerPhysics(
  state: PlayerPhysicsState,
  input: PlayerMoveInput,
  dt: number,
  colliders: readonly AABB[] = AVM_MAP_COLLIDERS
): PlayerPhysicsState {
  if (!Number.isFinite(dt) || dt <= 0) {
    return {
      ...state,
      yaw: normalizeYaw(input.yaw),
      pitch: clampPitch(input.pitch),
      stamina: PLAYER_PHYSICS.maxStamina,
      sprintExhausted: false,
      staminaRegenDelayRemaining: 0,
    };
  }

  const clampedDt = Math.min(0.1, dt);
  if (clampedDt <= SERVER_TICK_DT + 1e-6) {
    return stepSinglePhysicsTick(state, input, clampedDt, colliders);
  }

  const substeps = Math.ceil(clampedDt / SERVER_TICK_DT);
  const subDt = clampedDt / substeps;
  let current = state;
  for (let i = 0; i < substeps; i += 1) {
    current = stepSinglePhysicsTick(current, input, subDt, colliders);
  }
  return current;
}

/**
 * Kay-Kajiya slab yöntemi ile ışın-AABB kesişim testi.
 */
export function raycastAABB(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  box: AABB
): RaycastHit | null {
  if (!Number.isFinite(maxDist) || maxDist < 0) {
    return null;
  }

  let tMin = -Infinity;
  let tMax = Infinity;
  let hitAxis: 'x' | 'y' | 'z' = 'x';
  let hitSign = 0;

  // X slab
  if (Math.abs(dir.x) < RAY_EPS) {
    if (origin.x < box.minX || origin.x > box.maxX) return null;
  } else {
    const inv = 1 / dir.x;
    let t1 = (box.minX - origin.x) * inv;
    let t2 = (box.maxX - origin.x) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = 'x';
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  // Y slab
  if (Math.abs(dir.y) < RAY_EPS) {
    if (origin.y < box.minY || origin.y > box.maxY) return null;
  } else {
    const inv = 1 / dir.y;
    let t1 = (box.minY - origin.y) * inv;
    let t2 = (box.maxY - origin.y) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = 'y';
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  // Z slab
  if (Math.abs(dir.z) < RAY_EPS) {
    if (origin.z < box.minZ || origin.z > box.maxZ) return null;
  } else {
    const inv = 1 / dir.z;
    let t1 = (box.minZ - origin.z) * inv;
    let t2 = (box.maxZ - origin.z) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = 'z';
      hitSign = sign;
    }
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }

  if (tMax < 0) return null;
  const distance = tMin >= 0 ? tMin : 0;
  if (distance > maxDist) return null;

  return {
    hit: true,
    distance,
    point: {
      x: origin.x + dir.x * distance,
      y: origin.y + dir.y * distance,
      z: origin.z + dir.z * distance,
    },
    normal: {
      x: hitAxis === 'x' ? hitSign : 0,
      y: hitAxis === 'y' ? hitSign : 0,
      z: hitAxis === 'z' ? hitSign : 0,
    },
  };
}

/**
 * Harita AABB kutuları üzerinde en yakın ışın kesişimini döndürür (duvar arkası engel testi).
 */
export function raycastMap(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS
): RaycastHit | null {
  let closest: RaycastHit | null = null;
  let bestDist = maxDist;

  for (let i = 0; i < colliders.length; i += 1) {
    const collider = colliders[i];
    const hit = raycastAABB(origin, dir, bestDist, collider);
    if (hit && hit.distance < bestDist) {
      bestDist = hit.distance;
      closest = {
        ...hit,
        colliderId: collider.id,
      };
    }
  }

  return closest;
}

/**
 * Oyuncu/hedef manken gövde kutusu ile ışın kesişimi (bölge sınıflaması classifyPlayerHitZone ile yapılır).
 */
export function raycastPlayerBox(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  playerPos: Vec3,
  isCrouching: boolean
): RaycastHit | null {
  const box = getPlayerAABB(playerPos.x, playerPos.y, playerPos.z, isCrouching);
  return raycastAABB(origin, dir, maxDist, box);
}

/**
 * İsabet noktasının yüksekliğine göre oyuncunun vurulan bölgesini (kafa / üst gövde / alt gövde) sınıflar.
 */
export function classifyPlayerHitZone(
  hitY: number,
  playerBaseY: number,
  isCrouching: boolean
): HitZone {
  const bounds = isCrouching ? PLAYER_HIT_ZONES.crouching : PLAYER_HIT_ZONES.standing;
  const relY = hitY - playerBaseY;
  if (relY + HIT_ZONE_EPS >= bounds.upperMaxY) {
    return 'head';
  }
  if (relY + HIT_ZONE_EPS >= bounds.lowerMaxY) {
    return 'upper';
  }
  return 'lower';
}

/**
 * Silah bölgesel vuruş ve mesafe hasar düşüşü hesabı.
 * `weapon.zoneDamage` ve `hitZone` birlikte verildiğinde bölgesel taban hasarı kullanır; aksi halde `damagePerPellet` kullanır.
 */
export function calculateWeaponDamage(
  weapon: FirearmConfig,
  distanceMeters: number,
  hitZone?: HitZone
): number {
  const baseDamage =
    weapon.zoneDamage && hitZone ? weapon.zoneDamage[hitZone] : weapon.damagePerPellet;
  const dist = Math.max(0, distanceMeters);
  if (dist <= weapon.falloffStartMeters) {
    return baseDamage;
  }
  if (dist >= weapon.falloffEndMeters) {
    return Math.max(1, Math.round(baseDamage * weapon.minDamageRatio));
  }
  const t =
    (dist - weapon.falloffStartMeters) /
    (weapon.falloffEndMeters - weapon.falloffStartMeters);
  const ratio = 1 - t * (1 - weapon.minDamageRatio);
  return Math.max(1, Math.round(baseDamage * ratio));
}

/**
 * Birim yön vektörüne koni içinde deterministik/rastgele saçma sapması uygular.
 */
export function applySpreadToDirection(
  dir: Vec3,
  spreadRad: number,
  angleRad: number,
  radialFraction: number
): Vec3 {
  if (spreadRad <= 0 || radialFraction <= 0) {
    return dir;
  }

  // dir'e dik iki birim eksen (right, up) oluştur
  const refX = Math.abs(dir.y) > 0.99 ? 1 : 0;
  const refY = Math.abs(dir.y) > 0.99 ? 0 : 1;
  const refZ = 0;

  let rx = dir.y * refZ - dir.z * refY;
  let ry = dir.z * refX - dir.x * refZ;
  let rz = dir.x * refY - dir.y * refX;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen;
  ry /= rLen;
  rz /= rLen;

  const ux = ry * dir.z - rz * dir.y;
  const uy = rz * dir.x - rx * dir.z;
  const uz = rx * dir.y - ry * dir.x;

  const tanOffset = Math.tan(spreadRad * radialFraction);
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);

  const ox = dir.x + (rx * cosA + ux * sinA) * tanOffset;
  const oy = dir.y + (ry * cosA + uy * sinA) * tanOffset;
  const oz = dir.z + (rz * cosA + uz * sinA) * tanOffset;
  const len = Math.hypot(ox, oy, oz) || 1;

  return { x: ox / len, y: oy / len, z: oz / len };
}

/**
 * Silahın duruş, yer/hava durumu, yatay hareket hızı ve dürbün (ADS) durumuna göre efektif mermi dağılım açısını (radyan) hesaplar.
 * - Havada (isGrounded === false): airSpreadMultiplier uygulanır (Sarsılmaz MPT-76 için min 0.032 rad), eğilme/hareket/ADS indirimi uygulanmaz.
 * - Yerde + dürbün açık (isAds && adsSpreadRad tanımlı): sabit durumda `adsSpreadRad`, yürürken `adsSpreadRad + (moveSpreadRad ?? 0) * speedRatio * 0.25`.
 * - Yerde (dürbünsüz veya adsSpreadRad tanımsız): eğilmede taban dağılım %25 daralır; `moveSpreadRad` tanımlı silahlarda yatay hıza bağlı dağılım eklenir.
 */
export function computeEffectiveSpreadRad(
  weapon: FirearmConfig,
  isCrouching: boolean,
  isGrounded = true,
  horizontalSpeed = 0,
  isAds = false
): number {
  if (!isGrounded) {
    let effectiveSpread = weapon.baseSpreadRad * weapon.airSpreadMultiplier;
    if (weapon.id === 'rifle') {
      effectiveSpread = Math.max(effectiveSpread, 0.032);
    }
    return effectiveSpread;
  }

  const safeSpeed =
    Number.isFinite(horizontalSpeed) && horizontalSpeed > 0 ? horizontalSpeed : 0;
  const speedRatio =
    safeSpeed < 0.15 ? 0 : Math.min(1, safeSpeed / PLAYER_PHYSICS.walkSpeed);

  if (isAds && weapon.adsSpreadRad !== undefined) {
    return weapon.adsSpreadRad + (weapon.moveSpreadRad ?? 0) * speedRatio * 0.25;
  }

  const base = isCrouching ? weapon.baseSpreadRad * 0.75 : weapon.baseSpreadRad;
  const crouchMoveFactor = isCrouching ? 0.75 : 1.0;
  return base + (weapon.moveSpreadRad ?? 0) * speedRatio * crouchMoveFactor;
}

/**
 * Silahın tek bir atışında üreteceği tüm mermi/saçma yön vektörlerini oluşturur.
 * - Yerde (isGrounded === true): `isAds` açık ve `adsSpreadRad` tanımlıysa dürbün dağılımı, aksi halde eğilmede %25 daha dar taban dağılım + varsa yatay hız kaynaklı `moveSpreadRad`.
 * - Havada (isGrounded === false): airSpreadMultiplier uygulanır (Sarsılmaz MPT-76 için min 0.032 rad), eğilme/ADS indirimi uygulanmaz.
 */
export function generatePelletDirections(
  baseDir: Vec3,
  weapon: FirearmConfig,
  isCrouching: boolean,
  isGrounded = true,
  rng: () => number = Math.random,
  horizontalSpeed = 0,
  isAds = false
): Vec3[] {
  const effectiveSpread = computeEffectiveSpreadRad(
    weapon,
    isCrouching,
    isGrounded,
    horizontalSpeed,
    isAds
  );

  if (weapon.pellets <= 1) {
    const angle = rng() * Math.PI * 2;
    const radius = Math.sqrt(rng());
    return [applySpreadToDirection(baseDir, effectiveSpread, angle, radius)];
  }

  const directions: Vec3[] = [];
  // 1 merkez saçma (dar sapma)
  directions.push(
    applySpreadToDirection(baseDir, effectiveSpread * 0.25, rng() * Math.PI * 2, Math.sqrt(rng()))
  );

  // Kalan saçmalar eşit açısal sektörler + hafif rastgele sapma
  const ringCount = weapon.pellets - 1;
  const sectorStep = (Math.PI * 2) / ringCount;
  const phaseOffset = rng() * Math.PI * 2;

  for (let i = 0; i < ringCount; i += 1) {
    const jitter = (rng() - 0.5) * sectorStep * 0.5;
    const angle = phaseOffset + i * sectorStep + jitter;
    const radius = 0.4 + rng() * 0.6;
    directions.push(applySpreadToDirection(baseDir, effectiveSpread, angle, radius));
  }

  return directions;
}

/**
 * El bombası mesafe bazlı hasar hesabı:
 * <= 1.5 m -> tam 30; 1.5–5.0 m -> doğrusal düşüş (min 8); > 5.0 m -> 0.
 */
export function calculateGrenadeDamage(distanceMeters: number): number {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    return GRENADE_CONFIG.maxDamage;
  }
  if (distanceMeters <= GRENADE_CONFIG.fullDamageRadiusMeters) {
    return GRENADE_CONFIG.maxDamage;
  }
  if (distanceMeters > GRENADE_CONFIG.blastRadiusMeters) {
    return 0;
  }
  const span =
    GRENADE_CONFIG.blastRadiusMeters - GRENADE_CONFIG.fullDamageRadiusMeters;
  const t =
    span > 0 ? (distanceMeters - GRENADE_CONFIG.fullDamageRadiusMeters) / span : 1;
  const raw =
    GRENADE_CONFIG.maxDamage - t * (GRENADE_CONFIG.maxDamage - GRENADE_CONFIG.minDamage);
  return Math.max(GRENADE_CONFIG.minDamage, Math.round(raw));
}

/**
 * Oyuncunun göz konumundan duvar/tavan içine gömülmeden güvenli el bombası fırlatma durumunu hesaplar.
 */
export function createThrownGrenadeState(
  eyeOrigin: Vec3,
  yaw: number,
  pitch: number,
  colliders: readonly AABB[] = AVM_MAP_COLLIDERS
): GrenadePhysicsState {
  const dir = getAimDirection(yaw, pitch);
  const r = GRENADE_CONFIG.radiusMeters;
  const desiredOffset = 0.45;
  const checkDist = desiredOffset + r + 0.05;

  let minWallHit = checkDist;
  for (let i = 0; i < colliders.length; i += 1) {
    const hit = raycastAABB(eyeOrigin, dir, minWallHit, colliders[i]);
    if (hit && hit.distance < minWallHit) {
      minWallHit = hit.distance;
    }
  }

  const spawnDist =
    minWallHit < checkDist ? Math.max(0, minWallHit - r - 0.05) : desiredOffset;

  let x = eyeOrigin.x + dir.x * spawnDist;
  let y = Math.max(r + 0.01, eyeOrigin.y + dir.y * spawnDist);
  let z = eyeOrigin.z + dir.z * spawnDist;

  if (spawnDist > 0) {
    const grenadeBox: AABB = {
      minX: x - r,
      maxX: x + r,
      minY: y - r,
      maxY: y + r,
      minZ: z - r,
      maxZ: z + r,
    };
    for (let i = 0; i < colliders.length; i += 1) {
      if (aabbIntersects(grenadeBox, colliders[i])) {
        x = eyeOrigin.x;
        y = Math.max(r + 0.01, eyeOrigin.y);
        z = eyeOrigin.z;
        break;
      }
    }
  }

  return {
    x,
    y,
    z,
    vx: dir.x * GRENADE_CONFIG.throwSpeed,
    vy: dir.y * GRENADE_CONFIG.throwSpeed + GRENADE_CONFIG.throwUpwardBoost,
    vz: dir.z * GRENADE_CONFIG.throwSpeed,
  };
}

function stepSingleGrenadeTick(
  state: GrenadePhysicsState,
  dt: number,
  colliders: readonly AABB[]
): GrenadePhysicsState {
  const r = GRENADE_CONFIG.radiusMeters;
  const restitution = GRENADE_CONFIG.bounceRestitution;
  const groundFriction = GRENADE_CONFIG.groundFriction;

  let x = state.x;
  let y = state.y;
  let z = state.z;
  let vx = Number.isFinite(state.vx) ? state.vx : 0;
  let vy = Number.isFinite(state.vy) ? state.vy : 0;
  let vz = Number.isFinite(state.vz) ? state.vz : 0;

  // 1. Yerçekimi ile kinematik dikey yer değiştirme
  const nextVy = vy - GRENADE_CONFIG.gravity * dt;
  const dy = 0.5 * (vy + nextVy) * dt;
  vy = nextVy;

  // 2. X ekseni çarpışma ve sekme
  const dx = vx * dt;
  if (dx !== 0) {
    let nextX = x + dx;
    let hitX = false;
    const minYCheck = y - r + SKIN_EPS;
    const maxYCheck = y + r - SKIN_EPS;
    const minZCheck = z - r + SKIN_EPS;
    const maxZCheck = z + r - SKIN_EPS;

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (
        maxYCheck <= box.minY ||
        minYCheck >= box.maxY ||
        maxZCheck <= box.minZ ||
        minZCheck >= box.maxZ
      ) {
        continue;
      }

      if (nextX + r > box.minX && nextX - r < box.maxX) {
        if (dx > 0) {
          nextX = Math.min(nextX, box.minX - r);
          hitX = true;
        } else {
          nextX = Math.max(nextX, box.maxX + r);
          hitX = true;
        }
      }
    }

    x = nextX;
    if (hitX) {
      vx = -vx * restitution;
    }
  }

  // 3. Z ekseni çarpışma ve sekme
  const dz = vz * dt;
  if (dz !== 0) {
    let nextZ = z + dz;
    let hitZ = false;
    const minYCheck = y - r + SKIN_EPS;
    const maxYCheck = y + r - SKIN_EPS;
    const minXCheck = x - r + SKIN_EPS;
    const maxXCheck = x + r - SKIN_EPS;

    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      if (
        maxYCheck <= box.minY ||
        minYCheck >= box.maxY ||
        maxXCheck <= box.minX ||
        minXCheck >= box.maxX
      ) {
        continue;
      }

      if (nextZ + r > box.minZ && nextZ - r < box.maxZ) {
        if (dz > 0) {
          nextZ = Math.min(nextZ, box.minZ - r);
          hitZ = true;
        } else {
          nextZ = Math.max(nextZ, box.maxZ + r);
          hitZ = true;
        }
      }
    }

    z = nextZ;
    if (hitZ) {
      vz = -vz * restitution;
    }
  }

  // 4. Y ekseni çarpışma (zemin/siper üstü sekmesi + sürtünme veya tavan sekmesi)
  let nextY = y + dy;
  let hitFloor = false;
  let hitCeiling = false;
  const minXCheck = x - r + SKIN_EPS;
  const maxXCheck = x + r - SKIN_EPS;
  const minZCheck = z - r + SKIN_EPS;
  const maxZCheck = z + r - SKIN_EPS;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    if (
      maxXCheck <= box.minX ||
      minXCheck >= box.maxX ||
      maxZCheck <= box.minZ ||
      minZCheck >= box.maxZ
    ) {
      continue;
    }

    if (nextY - r < box.maxY && nextY + r > box.minY) {
      if (dy <= 0 && y - r >= box.maxY - 0.15) {
        nextY = Math.max(nextY, box.maxY + r);
        hitFloor = true;
      } else if (dy > 0 && y + r <= box.minY + 0.15) {
        nextY = Math.min(nextY, box.minY - r);
        hitCeiling = true;
      }
    }
  }
  y = nextY;

  if (hitFloor) {
    const impactSpeed = Math.abs(vy);
    if (impactSpeed >= GRENADE_REST_VY_THRESHOLD) {
      vy = impactSpeed * restitution;
      vx *= groundFriction;
      vz *= groundFriction;
    } else {
      vy = 0;
      const damp = Math.pow(groundFriction, dt * GRENADE_ROLL_FRICTION_RATE);
      vx *= damp;
      vz *= damp;
    }
    if (Math.hypot(vx, vz) < GRENADE_STOP_SPEED_THRESHOLD) {
      vx = 0;
      vz = 0;
    }
  } else if (hitCeiling) {
    vy = -Math.abs(vy) * restitution;
  }

  return { x, y, z, vx, vy, vz };
}

/**
 * Sunucu (60 Hz otorite) ve Poligon için ortak deterministik el bombası fiziği.
 * Yerçekimi, duvar/zemin/tavan sekmesi ve zemin sürtünmesi uygular; tünel geçişini alt adımlarla önler.
 */
export function stepGrenadePhysics(
  state: GrenadePhysicsState,
  dt: number,
  colliders: readonly AABB[] = AVM_MAP_COLLIDERS
): GrenadePhysicsState {
  if (!Number.isFinite(dt) || dt <= 0) {
    return { ...state };
  }

  const clampedDt = Math.min(0.1, dt);
  const speed = Math.hypot(state.vx, state.vy, state.vz);
  const maxStepDist = GRENADE_CONFIG.radiusMeters * 0.5;
  const distSubsteps = Math.ceil((speed * clampedDt) / maxStepDist);
  const timeSubsteps = Math.ceil(clampedDt / SERVER_TICK_DT);
  const substeps = Math.max(1, Math.min(16, Math.max(distSubsteps, timeSubsteps)));
  const subDt = clampedDt / substeps;

  let current = state;
  for (let i = 0; i < substeps; i += 1) {
    current = stepSingleGrenadeTick(current, subDt, colliders);
  }
  return current;
}
