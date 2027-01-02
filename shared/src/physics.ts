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
  SlideKind,
  Vec3,
} from './types.js';

const SKIN_EPS = 1e-4;
const RAY_EPS = 1e-9;
const HIT_ZONE_EPS = 1e-12;
const STAMINA_ZERO_EPS = 1e-6;
const GRENADE_REST_VY_THRESHOLD = 0.6;
const GRENADE_STOP_SPEED_THRESHOLD = 0.05;
const GRENADE_ROLL_FRICTION_RATE = 5.0;

export function getPlayerHeight(isCrouching: boolean, isSliding = false): number {
  return isSliding
    ? PLAYER_PHYSICS.slidingHeight
    : isCrouching
      ? PLAYER_PHYSICS.crouchingHeight
      : PLAYER_PHYSICS.standingHeight;
}

export function getPlayerEyeHeight(isCrouching: boolean, isSliding = false): number {
  return isSliding
    ? PLAYER_PHYSICS.slidingEyeHeight
    : isCrouching
      ? PLAYER_PHYSICS.crouchingEyeHeight
      : PLAYER_PHYSICS.standingEyeHeight;
}

export function getPlayerAABB(
  x: number,
  y: number,
  z: number,
  isCrouching: boolean,
  isSliding = false
): AABB {
  const hw = PLAYER_PHYSICS.halfWidth;
  return {
    minX: x - hw,
    maxX: x + hw,
    minY: y,
    maxY: y + getPlayerHeight(isCrouching, isSliding),
    minZ: z - hw,
    maxZ: z + hw,
  };
}

/**
 * BO7 Omnimovement Slide (Sprint-Slide ve Walk-Slide) anlık yatay hızını deterministik polinom eğrisiyle hesaplar.
 * Ağır silahlar (Sniper 0.75x) ve CTF bayrak taşıyıcısı (×0.90) hız ölçeğini korur;
 * hafif ekipmanlar üst sınırda (sprint: 8.0 m/s, walk: 6.2 m/s) kalır.
 */
export function evaluateSlideSpeed(
  slideRemainingSec: number,
  moveSpeedMultiplier = 1.0,
  slideKind: SlideKind = 'sprint'
): number {
  const safeRem = Number.isFinite(slideRemainingSec) ? slideRemainingSec : 0;
  const isWalk = slideKind === 'walk';
  const duration = isWalk
    ? PLAYER_PHYSICS.walkSlideDurationSec
    : PLAYER_PHYSICS.slideDurationSec;
  const startSpeed = isWalk
    ? PLAYER_PHYSICS.walkSlideStartSpeed
    : PLAYER_PHYSICS.slideStartSpeed;
  const endSpeed = isWalk
    ? PLAYER_PHYSICS.walkSlideEndSpeed
    : PLAYER_PHYSICS.slideEndSpeed;
  const r = Math.max(0, Math.min(1, safeRem / duration));
  const curve = endSpeed + (startSpeed - endSpeed) * r * (0.35 + 0.65 * r);
  const mult = Math.min(
    1.0,
    Number.isFinite(moveSpeedMultiplier) && moveSpeedMultiplier > 0
      ? moveSpeedMultiplier
      : 1.0
  );
  return curve * mult;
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

interface HorizontalMoveResult {
  x: number;
  z: number;
  vx: number;
  vz: number;
  hit: boolean;
  stepCandidates: number[];
}

function intersectsAnyCollider(
  x: number,
  y: number,
  z: number,
  hw: number,
  height: number,
  colliders: readonly AABB[]
): boolean {
  const minX = x - hw + SKIN_EPS;
  const maxX = x + hw - SKIN_EPS;
  const minY = y + SKIN_EPS;
  const maxY = y + height - SKIN_EPS;
  const minZ = z - hw + SKIN_EPS;
  const maxZ = z + hw - SKIN_EPS;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    if (
      minX < box.maxX &&
      maxX > box.minX &&
      minY < box.maxY &&
      maxY > box.minY &&
      minZ < box.maxZ &&
      maxZ > box.minZ
    ) {
      return true;
    }
  }
  return false;
}

function hasStepUpHeadroom(
  x: number,
  y: number,
  yStep: number,
  z: number,
  hw: number,
  height: number,
  colliders: readonly AABB[]
): boolean {
  const minX = x - hw + SKIN_EPS;
  const maxX = x + hw - SKIN_EPS;
  const minY = y + SKIN_EPS;
  const maxY = yStep + height - SKIN_EPS;
  const minZ = z - hw + SKIN_EPS;
  const maxZ = z + hw - SKIN_EPS;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    if (
      minX < box.maxX &&
      maxX > box.minX &&
      minY < box.maxY &&
      maxY > box.minY &&
      minZ < box.maxZ &&
      maxZ > box.minZ
    ) {
      return false;
    }
  }
  return true;
}

function findHighestSupportY(
  x: number,
  z: number,
  maxAllowedY: number,
  hw: number,
  colliders: readonly AABB[]
): number {
  const minX = x - hw + SKIN_EPS;
  const maxX = x + hw - SKIN_EPS;
  const minZ = z - hw + SKIN_EPS;
  const maxZ = z + hw - SKIN_EPS;
  let bestY = -Infinity;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    if (
      maxX <= box.minX ||
      minX >= box.maxX ||
      maxZ <= box.minZ ||
      minZ >= box.maxZ
    ) {
      continue;
    }
    if (box.maxY <= maxAllowedY + SKIN_EPS && box.maxY > bestY) {
      bestY = box.maxY;
    }
  }
  return bestY;
}

function resolveHorizontalSlide(
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  vx: number,
  vz: number,
  hw: number,
  height: number,
  colliders: readonly AABB[],
  collectStepMaxHeight: number
): HorizontalMoveResult {
  let nextX = x + dx;
  let outVx = vx;
  let hit = false;
  const stepCandidates: number[] = [];

  const pushCandidate = (maxY: number): void => {
    for (let k = 0; k < stepCandidates.length; k += 1) {
      if (Math.abs(stepCandidates[k] - maxY) < 1e-5) return;
    }
    stepCandidates.push(maxY);
  };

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
        hit = true;
        if (
          collectStepMaxHeight > 0 &&
          box.maxY > y + SKIN_EPS &&
          box.maxY - y <= collectStepMaxHeight + 1e-6
        ) {
          pushCandidate(box.maxY);
        }
        if (dx > 0) {
          nextX = Math.min(nextX, box.minX - hw);
          outVx = 0;
        } else {
          nextX = Math.max(nextX, box.maxX + hw);
          outVx = 0;
        }
      }
    }
  }

  let nextZ = z + dz;
  let outVz = vz;
  if (dz !== 0) {
    const minYCheck = y + SKIN_EPS;
    const maxYCheck = y + height - SKIN_EPS;
    const minXCheck = nextX - hw + SKIN_EPS;
    const maxXCheck = nextX + hw - SKIN_EPS;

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
        hit = true;
        if (
          collectStepMaxHeight > 0 &&
          box.maxY > y + SKIN_EPS &&
          box.maxY - y <= collectStepMaxHeight + 1e-6
        ) {
          pushCandidate(box.maxY);
        }
        if (dz > 0) {
          nextZ = Math.min(nextZ, box.minZ - hw);
          outVz = 0;
        } else {
          nextZ = Math.max(nextZ, box.maxZ + hw);
          outVz = 0;
        }
      }
    }
  }

  return {
    x: nextX,
    z: nextZ,
    vx: outVx,
    vz: outVz,
    hit,
    stepCandidates,
  };
}

function stepSinglePhysicsTick(
  state: PlayerPhysicsState,
  input: PlayerMoveInput,
  dt: number,
  colliders: readonly AABB[]
): PlayerPhysicsState {
  const yaw = normalizeYaw(input.yaw);
  const pitch = clampPitch(input.pitch);
  const hw = PLAYER_PHYSICS.halfWidth;

  const speedMult =
    Number.isFinite(state.moveSpeedMultiplier) && state.moveSpeedMultiplier > 0
      ? state.moveSpeedMultiplier
      : 1.0;

  let stamina = Number.isFinite(state.stamina)
    ? Math.max(0, Math.min(PLAYER_PHYSICS.maxStamina, state.stamina))
    : PLAYER_PHYSICS.maxStamina;
  let sprintExhausted = Boolean(state.sprintExhausted);
  let staminaRegenDelayRemaining = Number.isFinite(state.staminaRegenDelayRemaining)
    ? Math.max(0, state.staminaRegenDelayRemaining)
    : 0;
  let isCrouching = Boolean(state.isCrouching);
  let isSprinting = Boolean(state.isSprinting);
  let isSliding = Boolean(state.isSliding);
  let slideKind: SlideKind = isSliding
    ? state.slideKind === 'walk'
      ? 'walk'
      : 'sprint'
    : 'none';
  let slideRemainingSec = Number.isFinite(state.slideRemainingSec)
    ? Math.max(0, state.slideRemainingSec)
    : 0;
  let slideCooldownRemaining = Number.isFinite(state.slideCooldownRemaining)
    ? Math.max(0, state.slideCooldownRemaining)
    : 0;
  let slideDirX = Number.isFinite(state.slideDirX) ? state.slideDirX : 0;
  let slideDirZ = Number.isFinite(state.slideDirZ) ? state.slideDirZ : 0;
  let sprintSuppressRemaining = Number.isFinite(state.sprintSuppressRemaining)
    ? Math.max(0, state.sprintSuppressRemaining)
    : 0;

  const wasGrounded = state.isGrounded;
  const wasSliding = isSliding;
  const wasSprinting = isSprinting;

  // Adım 0 — Sayaçlar & Ateş/Bıçak/Bomba Sprint Bastırma
  slideCooldownRemaining = Math.max(0, slideCooldownRemaining - dt);
  sprintSuppressRemaining = input.firing
    ? PLAYER_PHYSICS.fireSprintSuppressSec
    : Math.max(0, sprintSuppressRemaining - dt);

  // Adım 1 — İstek Vektörü (wishX, wishZ, wishLen)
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

  const hasMoveInput = wishLen > 0.01;
  const effectiveAds = Boolean(input.ads);

  // Adım 2 — Aktif Kayma (isSliding === true) Kontrolü & İptaller
  let slideJumped = false;
  let prevSlideSpeed = 0;

  if (wasSliding) {
    const activeSlideDuration =
      slideKind === 'walk'
        ? PLAYER_PHYSICS.walkSlideDurationSec
        : PLAYER_PHYSICS.slideDurationSec;
    const slideElapsed = activeSlideDuration - slideRemainingSec;
    prevSlideSpeed = evaluateSlideSpeed(slideRemainingSec, speedMult, slideKind);
    let slideEnded = false;

    if (input.jump && wasGrounded) {
      if (canStandUp(state.x, state.y, state.z, colliders)) {
        isSliding = false;
        slideKind = 'none';
        isCrouching = false;
        isSprinting = false;
        slideRemainingSec = 0;
        slideCooldownRemaining = PLAYER_PHYSICS.slideCooldownSec;
        slideJumped = true;
        slideEnded = true;
      }
    }

    if (
      !slideEnded &&
      input.slide === true &&
      slideElapsed + 1e-6 >= PLAYER_PHYSICS.slideCancelGraceSec
    ) {
      isSliding = false;
      slideKind = 'none';
      isSprinting = false;
      slideRemainingSec = 0;
      slideCooldownRemaining = PLAYER_PHYSICS.slideCooldownSec;
      isCrouching = !canStandUp(state.x, state.y, state.z, colliders);
      slideEnded = true;
    }

    if (!slideEnded && input.crouch) {
      isSliding = false;
      slideKind = 'none';
      isSprinting = false;
      slideRemainingSec = 0;
      slideCooldownRemaining = PLAYER_PHYSICS.slideCooldownSec;
      isCrouching = true;
      slideEnded = true;
    }

    if (!slideEnded) {
      slideRemainingSec -= dt;
      if (slideRemainingSec <= 0) {
        isSliding = false;
        slideKind = 'none';
        isSprinting = false;
        slideRemainingSec = 0;
        slideCooldownRemaining = PLAYER_PHYSICS.slideCooldownSec;
        isCrouching = !canStandUp(state.x, state.y, state.z, colliders);
      }
    }
  }

  // Adım 3 — Çömelme & Otomatik Kalkma (Kayma aktif değilken)
  if (!wasSliding) {
    const wantsAutoStand = Boolean(input.sprint || (input.jump && wasGrounded));
    if (isCrouching && (!input.crouch || wantsAutoStand)) {
      if (canStandUp(state.x, state.y, state.z, colliders)) {
        isCrouching = false;
      } else {
        isCrouching = true;
      }
    } else if (!isCrouching && input.crouch) {
      isCrouching = true;
    }
  }

  // Adım 4 — Sprint & Slide Başlatma (Kayma aktif değilken)
  if (!isSliding && !slideJumped) {
    const sprintBlockedByCombat =
      effectiveAds || Boolean(input.firing) || sprintSuppressRemaining > 0;
    const canSprint =
      wasGrounded &&
      !isCrouching &&
      input.sprint === true &&
      hasMoveInput &&
      !sprintBlockedByCombat &&
      !sprintExhausted &&
      stamina > 0;

    const canAttemptSlide =
      !wasSliding &&
      input.slide === true &&
      wasGrounded &&
      !isCrouching &&
      !sprintBlockedByCombat &&
      !sprintExhausted &&
      slideCooldownRemaining <= 0 &&
      hasMoveInput;

    if (
      canAttemptSlide &&
      (wasSprinting || canSprint) &&
      stamina >= PLAYER_PHYSICS.slideStaminaCost
    ) {
      isSliding = true;
      slideKind = 'sprint';
      isSprinting = false;
      isCrouching = false;
      slideRemainingSec = PLAYER_PHYSICS.slideDurationSec;
      slideDirX = wishX / wishLen;
      slideDirZ = wishZ / wishLen;
      stamina = Math.max(0, stamina - PLAYER_PHYSICS.slideStaminaCost);
      staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec;
      if (stamina <= STAMINA_ZERO_EPS) {
        stamina = 0;
        sprintExhausted = true;
      }
    } else if (
      canAttemptSlide &&
      stamina >= PLAYER_PHYSICS.walkSlideStaminaCost
    ) {
      isSliding = true;
      slideKind = 'walk';
      isSprinting = false;
      isCrouching = false;
      slideRemainingSec = PLAYER_PHYSICS.walkSlideDurationSec;
      slideDirX = wishX / wishLen;
      slideDirZ = wishZ / wishLen;
      stamina = Math.max(0, stamina - PLAYER_PHYSICS.walkSlideStaminaCost);
      staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec;
      if (stamina <= STAMINA_ZERO_EPS) {
        stamina = 0;
        sprintExhausted = true;
      }
    } else {
      isSprinting = canSprint;
    }
  } else {
    isSprinting = false;
  }

  // Adım 5 — Stamina Güncelleme
  if (isSliding) {
    staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec;
  } else if (isSprinting) {
    stamina = Math.max(0, stamina - PLAYER_PHYSICS.staminaDrainPerSec * dt);
    staminaRegenDelayRemaining = PLAYER_PHYSICS.staminaRegenDelaySec;
    if (stamina <= STAMINA_ZERO_EPS) {
      stamina = 0;
      sprintExhausted = true;
      isSprinting = false;
    }
  } else {
    if (staminaRegenDelayRemaining > 0) {
      staminaRegenDelayRemaining = Math.max(0, staminaRegenDelayRemaining - dt);
    } else if (stamina < PLAYER_PHYSICS.maxStamina) {
      stamina = Math.min(
        PLAYER_PHYSICS.maxStamina,
        stamina + PLAYER_PHYSICS.staminaRegenPerSec * dt
      );
      if (
        sprintExhausted &&
        stamina >= PLAYER_PHYSICS.staminaExhaustedRecoveryThreshold
      ) {
        sprintExhausted = false;
      }
    }
  }

  // Adım 6 — Yatay Hız Hesabı
  let vx: number;
  let vz: number;

  if (isSliding) {
    const slideSpeed = evaluateSlideSpeed(slideRemainingSec, speedMult, slideKind);
    vx = slideDirX * slideSpeed;
    vz = slideDirZ * slideSpeed;
  } else if (slideJumped) {
    const maxJumpSpeed =
      PLAYER_PHYSICS.walkSpeed * PLAYER_PHYSICS.slideJumpMaxSpeedMultiplier * speedMult;
    const jumpHorizSpeed = Math.min(prevSlideSpeed, maxJumpSpeed);
    const hasDir = Math.hypot(slideDirX, slideDirZ) > 1e-6;
    vx = (hasDir ? slideDirX : wishX) * jumpHorizSpeed;
    vz = (hasDir ? slideDirZ : wishZ) * jumpHorizSpeed;
  } else {
    const baseSpeed = isCrouching
      ? PLAYER_PHYSICS.crouchSpeed
      : isSprinting
        ? PLAYER_PHYSICS.sprintSpeed
        : PLAYER_PHYSICS.walkSpeed;
    const adsMult = effectiveAds ? PLAYER_PHYSICS.adsMoveSpeedMultiplier : 1.0;
    vx = wishX * baseSpeed * speedMult * adsMult;
    vz = wishZ * baseSpeed * speedMult * adsMult;
  }

  // Adım 7 — Zıplama + Eksen Bazlı AABB Çarpışma, Step-Up/Step-Down & Duvar/Boşluk Kesmesi
  let height = getPlayerHeight(isCrouching, isSliding);
  const jumped =
    slideJumped || Boolean(input.jump && wasGrounded && !isCrouching && !isSliding);
  let vy = Number.isFinite(state.vy) ? state.vy : 0;
  let isGrounded = wasGrounded;

  if (jumped) {
    vy = PLAYER_PHYSICS.jumpVelocity;
    isGrounded = false;
  }

  const nextVy = vy - PLAYER_PHYSICS.gravity * dt;
  const dy = 0.5 * (vy + nextVy) * dt;
  vy = nextVy;

  const prevX = state.x;
  const prevZ = state.z;
  let x = state.x;
  let y = state.y;
  let z = state.z;

  const dx = vx * dt;
  const dz = vz * dt;
  const allowStepUp = wasGrounded && !jumped && (dx !== 0 || dz !== 0);
  const flatMove = resolveHorizontalSlide(
    x,
    y,
    z,
    dx,
    dz,
    vx,
    vz,
    hw,
    height,
    colliders,
    allowStepUp ? PLAYER_PHYSICS.maxStepHeight : 0
  );

  let chosenX = flatMove.x;
  let chosenY = y;
  let chosenZ = flatMove.z;
  let chosenVx = flatMove.vx;
  let chosenVz = flatMove.vz;

  if (allowStepUp && flatMove.hit && flatMove.stepCandidates.length > 0) {
    const flatDistSq = (flatMove.x - x) ** 2 + (flatMove.z - z) ** 2;
    flatMove.stepCandidates.sort((a, b) => a - b);

    let bestDistSq = flatDistSq;
    for (let c = 0; c < flatMove.stepCandidates.length; c += 1) {
      const yStep = flatMove.stepCandidates[c];
      if (!hasStepUpHeadroom(x, y, yStep, z, hw, height, colliders)) {
        continue;
      }

      const stepMove = resolveHorizontalSlide(
        x,
        yStep,
        z,
        dx,
        dz,
        vx,
        vz,
        hw,
        height,
        colliders,
        0
      );
      const stepDistSq = (stepMove.x - x) ** 2 + (stepMove.z - z) ** 2;
      if (stepDistSq <= bestDistSq + 1e-8) {
        continue;
      }
      if (intersectsAnyCollider(stepMove.x, yStep, stepMove.z, hw, height, colliders)) {
        continue;
      }
      const supportY = findHighestSupportY(stepMove.x, stepMove.z, yStep, hw, colliders);
      if (supportY < yStep - 1e-4) {
        continue;
      }

      bestDistSq = stepDistSq;
      chosenX = stepMove.x;
      chosenY = yStep;
      chosenZ = stepMove.z;
      chosenVx = stepMove.vx;
      chosenVz = stepMove.vz;
    }
  }

  x = chosenX;
  y = chosenY;
  z = chosenZ;
  vx = chosenVx;
  vz = chosenVz;

  // Duvar çarpması erken kayma kesmesi
  if (
    isSliding &&
    dt > 0 &&
    Math.hypot(x - prevX, z - prevZ) / dt < PLAYER_PHYSICS.slideWallAbortMinSpeed
  ) {
    isSliding = false;
    slideKind = 'none';
    slideRemainingSec = 0;
    slideCooldownRemaining = PLAYER_PHYSICS.slideCooldownSec;
    isCrouching = !canStandUp(x, y, z, colliders);
    height = getPlayerHeight(isCrouching, isSliding);
  }

  // Eksen bazlı AABB çözümü: Y ekseni
  const prevY = y;
  let nextY = prevY + dy;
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
        if (nextY < box.maxY && prevY >= box.maxY - 0.15) {
          nextY = Math.max(nextY, box.maxY);
          vy = 0;
          isGrounded = true;
        }
      } else if (nextY + height > box.minY && prevY + height <= box.minY + 0.15) {
        nextY = Math.min(nextY, box.minY - height);
        vy = 0;
      }
    }
  }
  y = nextY;

  // Basamak/rampa inme kenetlenmesi (step-down snap <= maxStepHeight)
  if (!isGrounded && wasGrounded && !jumped && vy <= 0) {
    const supportY = findHighestSupportY(x, z, prevY, hw, colliders);
    if (
      supportY > -Infinity &&
      prevY - supportY > 0 &&
      prevY - supportY <= PLAYER_PHYSICS.maxStepHeight + 1e-6 &&
      !intersectsAnyCollider(x, supportY, z, hw, height, colliders)
    ) {
      y = supportY;
      vy = 0;
      isGrounded = true;
    }
  }

  // Yüksek kenardan boşluğa düşüşte kayma iptali ve havada sprint sıfırlaması
  if (!isGrounded) {
    isSprinting = false;
    if (isSliding) {
      isSliding = false;
      slideKind = 'none';
      slideRemainingSec = 0;
      slideCooldownRemaining = PLAYER_PHYSICS.slideCooldownSec;
      isCrouching = !canStandUp(x, y, z, colliders);
    }
  }

  if (!isSliding) {
    slideKind = 'none';
    slideDirX = 0;
    slideDirZ = 0;
  }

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
    isSprinting,
    isSliding,
    slideKind,
    slideRemainingSec,
    slideCooldownRemaining,
    slideDirX,
    slideDirZ,
    sprintSuppressRemaining,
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
    const subInput = i === 0 || !input.slide ? input : { ...input, slide: false };
    current = stepSinglePhysicsTick(current, subInput, subDt, colliders);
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
 * Işının bir AABB ile [0, maxDist] aralığında kesişip kesişmediğini tahsissiz test eder.
 */
export function rayIntersectsAABB(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  box: AABB
): boolean {
  if (!Number.isFinite(maxDist) || maxDist < 0) {
    return false;
  }

  let tMin = -Infinity;
  let tMax = Infinity;

  if (Math.abs(dir.x) < RAY_EPS) {
    if (origin.x < box.minX || origin.x > box.maxX) return false;
  } else {
    const inv = 1 / dir.x;
    let t1 = (box.minX - origin.x) * inv;
    let t2 = (box.maxX - origin.x) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  if (Math.abs(dir.y) < RAY_EPS) {
    if (origin.y < box.minY || origin.y > box.maxY) return false;
  } else {
    const inv = 1 / dir.y;
    let t1 = (box.minY - origin.y) * inv;
    let t2 = (box.maxY - origin.y) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  if (Math.abs(dir.z) < RAY_EPS) {
    if (origin.z < box.minZ || origin.z > box.maxZ) return false;
  } else {
    const inv = 1 / dir.z;
    let t1 = (box.minZ - origin.z) * inv;
    let t2 = (box.maxZ - origin.z) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  if (tMax < 0) return false;
  const distance = tMin >= 0 ? tMin : 0;
  return distance <= maxDist;
}

/**
 * İki 3D nokta arasında engel olmadan doğrudan görüş hattı (LOS) olup olmadığını kontrol eder.
 */
export function hasLineOfSight(
  origin: Vec3,
  target: Vec3,
  colliders: readonly MapCollider[] = AVM_MAP_COLLIDERS,
  marginMeters = 0.05
): boolean {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dz = target.z - origin.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= marginMeters) return true;

  const dir: Vec3 = { x: dx / dist, y: dy / dist, z: dz / dist };
  const maxDist = Math.max(0, dist - marginMeters);
  for (let i = 0; i < colliders.length; i += 1) {
    if (rayIntersectsAABB(origin, dir, maxDist, colliders[i])) {
      return false;
    }
  }
  return true;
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
  isCrouching: boolean,
  isSliding = false
): RaycastHit | null {
  const box = getPlayerAABB(playerPos.x, playerPos.y, playerPos.z, isCrouching, isSliding);
  return raycastAABB(origin, dir, maxDist, box);
}

/**
 * İsabet noktasının yüksekliğine göre oyuncunun vurulan bölgesini (kafa / üst gövde / alt gövde) sınıflar.
 */
export function classifyPlayerHitZone(
  hitY: number,
  playerBaseY: number,
  isCrouching: boolean,
  isSliding = false
): HitZone {
  const bounds =
    isCrouching || isSliding ? PLAYER_HIT_ZONES.crouching : PLAYER_HIT_ZONES.standing;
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
  isAds = false,
  isSliding = false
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
    safeSpeed < 0.15 ? 0 : Math.min(1.15, safeSpeed / PLAYER_PHYSICS.walkSpeed);

  if (isAds && weapon.adsSpreadRad !== undefined) {
    return weapon.adsSpreadRad + (weapon.moveSpreadRad ?? 0) * speedRatio * 0.25;
  }

  const crouchBonus = isCrouching && !isSliding;
  const base = crouchBonus ? weapon.baseSpreadRad * 0.75 : weapon.baseSpreadRad;
  const crouchMoveFactor = crouchBonus ? 0.75 : 1.0;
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
  isAds = false,
  isSliding = false
): Vec3[] {
  const effectiveSpread = computeEffectiveSpreadRad(
    weapon,
    isCrouching,
    isGrounded,
    horizontalSpeed,
    isAds,
    isSliding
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
 * <= 2.0 m -> tam 50; 2.0–8.0 m -> doğrusal düşüş (min 8); > 8.0 m -> 0.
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
