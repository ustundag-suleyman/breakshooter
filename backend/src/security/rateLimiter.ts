import { isIP } from 'node:net';
import { RATE_LIMITS } from '@breakshooter/shared';

interface TokenBucketState {
  tokens: number;
  lastRefillMs: number;
}

interface SlidingWindowState {
  timestamps: number[];
  lastEventMs: number;
}

export interface HandshakeLike {
  address?: string;
  headers?: Record<string, string | string[] | undefined>;
}

export interface ProxyTrustConfig {
  /**
   * Güvenilir reverse proxy hop sayısı.
   * `0` (varsayılan güvenli mod) iken `clientIpHeaders`, `x-forwarded-for` ve `x-real-ip` başlıkları tamamen yok sayılır.
   */
  hopCount: number;
  /**
   * İsteğe bağlı güvenilir proxy IP listesi.
   * Verilirse (boş liste dahil) yalnızca listedeki eş IP'lerinden gelen proxy başlıklarına güvenilir.
   * Verilmezse (`undefined` / `null`) yalnızca loopback / RFC1918 private / RFC6598 CGNAT / link-local / IPv6 ULA eşlere güvenilir.
   */
  trustedProxies?: ReadonlySet<string> | readonly string[] | null;
  /**
   * İsteğe bağlı, açıkça yapılandırılan tekil istemci IP başlık listesi (sıralı, ör. `['cf-connecting-ip', 'true-client-ip']`).
   * Varsayılan boş (`[]`): tanımlı değilse veya `hopCount === 0` ise ya da eş güvenilir proxy değilse kesinlikle yok sayılır.
   */
  clientIpHeaders?: readonly string[] | string | null;
}

export interface ResolvedProxyTrustConfig {
  hopCount: number;
  trustedProxies: ReadonlySet<string> | null;
  clientIpHeaders: readonly string[];
}

export interface ProxyTrustOptions {
  trustProxy?: number | boolean | string;
  trustedProxies?: ReadonlySet<string> | readonly string[] | string | null;
  clientIpHeaders?: readonly string[] | string | null;
}

function parseIpv6Groups(raw: string): number[] | null {
  const doubleColonParts = raw.split('::');
  if (doubleColonParts.length > 2) return null;

  const parseSegmentList = (segmentStr: string, allowEmbeddedIpv4: boolean): number[] | null => {
    if (segmentStr === '') return [];
    const tokens = segmentStr.split(':');
    const groups: number[] = [];

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i]!;
      if (token.includes('.')) {
        if (!allowEmbeddedIpv4 || i !== tokens.length - 1 || isIP(token) !== 4) {
          return null;
        }
        const octets = token.split('.').map(Number);
        if (octets.length !== 4 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) {
          return null;
        }
        groups.push((octets[0]! << 8) | octets[1]!, (octets[2]! << 8) | octets[3]!);
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(token)) return null;
        groups.push(Number.parseInt(token, 16));
      }
    }

    return groups;
  };

  if (doubleColonParts.length === 1) {
    const groups = parseSegmentList(doubleColonParts[0]!, true);
    return groups && groups.length === 8 ? groups : null;
  }

  const left = parseSegmentList(doubleColonParts[0]!, false);
  const right = parseSegmentList(doubleColonParts[1]!, true);
  if (!left || !right) return null;

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;

  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function formatCanonicalIpv6(groups: number[]): string {
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;

  for (let i = 0; i < 8; i += 1) {
    if (groups[i] === 0) {
      if (curStart === -1) curStart = i;
      curLen += 1;
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  if (bestLen < 2) {
    return groups.map((g) => g.toString(16)).join(':');
  }

  const left = groups
    .slice(0, bestStart)
    .map((g) => g.toString(16))
    .join(':');
  const right = groups
    .slice(bestStart + bestLen)
    .map((g) => g.toString(16))
    .join(':');
  return `${left}::${right}`;
}

/**
 * Geçerli IPv4/IPv6 adresini kanonik biçime dönüştürür.
 * IPv4-mapped IPv6 adreslerini (`::ffff:127.0.0.1`, `::FFFF:c0a8:0101` vb.) IPv4'e indirger.
 */
export function normalizeValidIp(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const family = isIP(trimmed);
  if (family === 4) {
    return trimmed;
  }

  if (family === 6) {
    const groups = parseIpv6Groups(trimmed);
    if (!groups) return null;

    // ::ffff:0:0/96 (IPv4-mapped IPv6) -> kanonik IPv4
    if (
      groups[0] === 0 &&
      groups[1] === 0 &&
      groups[2] === 0 &&
      groups[3] === 0 &&
      groups[4] === 0 &&
      groups[5] === 0xffff
    ) {
      const a = (groups[6]! >> 8) & 0xff;
      const b = groups[6]! & 0xff;
      const c = (groups[7]! >> 8) & 0xff;
      const d = groups[7]! & 0xff;
      return `${a}.${b}.${c}.${d}`;
    }

    return formatCanonicalIpv6(groups);
  }

  return null;
}

/**
 * IP adresinin yalnızca yerel/özel ağ aralığında (loopback, RFC1918 private,
 * RFC6598 CGNAT 100.64.0.0/10, link-local veya IPv6 ULA) olup olmadığını doğrular.
 */
export function isPrivateOrLoopbackIp(rawIp: string): boolean {
  const normalized = normalizeValidIp(rawIp);
  if (!normalized) return false;

  const family = isIP(normalized);
  if (family === 4) {
    const [a, b] = normalized.split('.').map(Number);
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 10) return true; // 10.0.0.0/8 RFC 1918
    if (a === 100 && b !== undefined && b >= 64 && b <= 127) return true; // 100.64.0.0/10 RFC 6598 CGNAT
    if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC 1918
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC 1918
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
    return false;
  }

  if (family === 6) {
    const groups = parseIpv6Groups(normalized);
    if (!groups) return false;
    // ::1/128 loopback
    if (
      groups[0] === 0 &&
      groups[1] === 0 &&
      groups[2] === 0 &&
      groups[3] === 0 &&
      groups[4] === 0 &&
      groups[5] === 0 &&
      groups[6] === 0 &&
      groups[7] === 1
    ) {
      return true;
    }
    // fc00::/7 Unique Local Address (ULA)
    if ((groups[0]! & 0xfe00) === 0xfc00) return true;
    // fe80::/10 Link-Local
    if ((groups[0]! & 0xffc0) === 0xfe80) return true;
    return false;
  }

  return false;
}

/**
 * `TRUST_PROXY` / `trustProxy` değerini güvenli hop sayısına dönüştürür.
 * Tanımsız, `0`, `'false'` veya geçersiz değerlerde güvenli varsayılan olarak `0` döner.
 */
export function parseTrustProxyHops(
  value: number | boolean | string | undefined
): number {
  if (value === undefined || value === false) return 0;
  if (value === true) return 1;

  if (typeof value === 'number') {
    if (!Number.isFinite(value) || !Number.isInteger(value) || value <= 0) {
      return 0;
    }
    return value;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (
      !trimmed ||
      trimmed === '0' ||
      trimmed === 'false' ||
      trimmed === 'no' ||
      trimmed === 'off'
    ) {
      return 0;
    }
    if (trimmed === 'true' || trimmed === 'yes' || trimmed === 'on') {
      return 1;
    }
    if (/^\d+$/.test(trimmed)) {
      const parsed = Number.parseInt(trimmed, 10);
      return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 0;
    }
  }

  return 0;
}

function parseTrustedProxies(
  input: ReadonlySet<string> | readonly string[] | string | null | undefined
): ReadonlySet<string> | null {
  if (input === undefined || input === null) {
    return null;
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    const set = new Set<string>();
    for (const entry of trimmed.split(',')) {
      const valid = normalizeValidIp(entry);
      if (valid) set.add(valid);
    }
    return set;
  }

  const set = new Set<string>();
  for (const entry of input) {
    if (typeof entry !== 'string') continue;
    const valid = normalizeValidIp(entry);
    if (valid) set.add(valid);
  }
  return set;
}

const VALID_HEADER_NAME_RE = /^[a-z0-9_-]+$/;

function parseClientIpHeaders(
  input: readonly string[] | string | null | undefined
): readonly string[] {
  if (input === undefined || input === null) {
    return [];
  }

  const rawEntries = typeof input === 'string' ? input.split(',') : input;
  const headers: string[] = [];
  const seen = new Set<string>();

  for (const entry of rawEntries) {
    if (typeof entry !== 'string') continue;
    const normalized = entry.trim().toLowerCase();
    if (!normalized || !VALID_HEADER_NAME_RE.test(normalized) || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    headers.push(normalized);
  }

  return headers;
}

/**
 * Sunucu seçenekleri ve ortam değişkenlerinden (`TRUST_PROXY`, `TRUSTED_PROXIES`, `CLIENT_IP_HEADER`)
 * deterministik proxy güven yapılandırması üretir. Varsayılan: `{ hopCount: 0, trustedProxies: null, clientIpHeaders: [] }`.
 */
export function resolveProxyTrustConfig(
  options: ProxyTrustOptions = {},
  env: NodeJS.ProcessEnv = process.env
): ResolvedProxyTrustConfig {
  const hopCount =
    options.trustProxy !== undefined
      ? parseTrustProxyHops(options.trustProxy)
      : parseTrustProxyHops(env.TRUST_PROXY);

  const trustedProxies =
    options.trustedProxies !== undefined
      ? parseTrustedProxies(options.trustedProxies)
      : parseTrustedProxies(env.TRUSTED_PROXIES);

  const clientIpHeaders =
    options.clientIpHeaders !== undefined
      ? parseClientIpHeaders(options.clientIpHeaders)
      : parseClientIpHeaders(env.CLIENT_IP_HEADER);

  return {
    hopCount,
    trustedProxies,
    clientIpHeaders,
  };
}

/**
 * Doğrudan bağlantı eşinin (`socket.handshake.address` / `req.socket.remoteAddress`)
 * yapılandırmaya göre güvenilir bir reverse proxy olup olmadığını doğrular.
 */
export function isTrustedProxyPeer(
  peerIp: string,
  proxyConfig?: ProxyTrustConfig
): boolean {
  const hopCount = parseTrustProxyHops(proxyConfig?.hopCount);
  if (hopCount <= 0) return false;

  const normalizedPeer = normalizeValidIp(peerIp);
  if (!normalizedPeer) return false;

  const allowlist = proxyConfig?.trustedProxies;
  if (allowlist !== undefined && allowlist !== null) {
    if (allowlist instanceof Set && allowlist.has(normalizedPeer)) {
      return true;
    }
    for (const entry of allowlist) {
      if (normalizeValidIp(entry) === normalizedPeer) {
        return true;
      }
    }
    return false;
  }

  return isPrivateOrLoopbackIp(normalizedPeer);
}

/**
 * Express `app.set('trust proxy', ...)` ayarını `extractClientIp` ile birebir tutarlı üretir.
 */
export function createExpressTrustProxySetting(
  config: ResolvedProxyTrustConfig
): false | ((ip: string, hopIndex: number) => boolean) {
  if (config.hopCount <= 0) {
    return false;
  }

  return (ip: string, hopIndex: number): boolean => {
    if (hopIndex >= config.hopCount) {
      return false;
    }
    if (hopIndex === 0) {
      return isTrustedProxyPeer(ip, config);
    }
    return true;
  };
}

function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  lowerName: string
): string | string[] | undefined {
  if (!headers) return undefined;
  if (Object.prototype.hasOwnProperty.call(headers, lowerName)) {
    return headers[lowerName];
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === lowerName) {
      return value;
    }
  }
  return undefined;
}

function extractHeaderTokens(
  headerValue: string | string[] | undefined
): string[] {
  if (headerValue === undefined) return [];
  const entries = Array.isArray(headerValue) ? headerValue : [headerValue];
  const tokens: string[] = [];
  for (const entry of entries) {
    if (typeof entry !== 'string') continue;
    for (const part of entry.split(',')) {
      const trimmed = part.trim();
      if (trimmed.length > 0) {
        tokens.push(trimmed);
      }
    }
  }
  return tokens;
}

function extractSingleHeaderIp(
  headerValue: string | string[] | undefined
): string | null {
  if (headerValue === undefined) return null;
  if (typeof headerValue === 'string') {
    return normalizeValidIp(headerValue);
  }
  const nonEmpty = headerValue
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (nonEmpty.length !== 1) return null;
  return normalizeValidIp(nonEmpty[0]!);
}

/**
 * İstemci IP'sini spoofing'e dayanıklı biçimde çıkarır:
 * - Varsayılan (`hopCount = 0`) modda `clientIpHeaders`, `x-forwarded-for` ve `x-real-ip` tamamen yok sayılır.
 * - `hopCount > 0` iken yalnızca doğrudan bağlantı eşi (`handshake.address`) güvenilir bir proxy ise
 *   (ya `trustedProxies` allowlist'inde, ya da allowlist verilmemişse loopback/private/CGNAT/link-local/ULA)
 *   proxy başlıkları okunur.
 * - `clientIpHeaders` açıkça yapılandırılmışsa önce bu başlıklardan sırayla geçerli tekil istemci IP'si okunur
 *   (ör. Cloudflare `cf-connecting-ip`, `true-client-ip`).
 * - Hiçbiri yoksa `x-forwarded-for` çoklu/virgüllü tüm geçerli IP'leri ayrıştırır ve sağdan `hopCount` konumundaki
 *   IP'yi (`ips[Math.max(0, ips.length - hopCount)]`) seçer; `x-real-ip` yalnızca `x-forwarded-for`
 *   yoksa yedek olarak kullanılır.
 */
export function extractClientIp(
  handshake: HandshakeLike,
  proxyConfig?: ProxyTrustConfig
): string {
  const rawAddress =
    typeof handshake.address === 'string' ? handshake.address.trim() : '';
  const peerIp = rawAddress ? normalizeValidIp(rawAddress) : null;
  const directFallback = peerIp ?? (rawAddress || 'unknown');

  const hopCount = parseTrustProxyHops(proxyConfig?.hopCount);
  if (hopCount <= 0 || !peerIp || !isTrustedProxyPeer(peerIp, proxyConfig)) {
    return directFallback;
  }

  const clientIpHeaders = parseClientIpHeaders(proxyConfig?.clientIpHeaders);
  for (const headerName of clientIpHeaders) {
    const validClientIp = extractSingleHeaderIp(
      getHeader(handshake.headers, headerName)
    );
    if (validClientIp) {
      return validClientIp;
    }
  }

  const xffTokens = extractHeaderTokens(
    getHeader(handshake.headers, 'x-forwarded-for')
  );
  if (xffTokens.length > 0) {
    const validIps: string[] = [];
    for (const token of xffTokens) {
      const valid = normalizeValidIp(token);
      if (valid) validIps.push(valid);
    }
    if (validIps.length > 0) {
      const index = Math.max(0, validIps.length - hopCount);
      return validIps[index]!;
    }
    return peerIp;
  }

  const xRealIpTokens = extractHeaderTokens(
    getHeader(handshake.headers, 'x-real-ip')
  );
  if (xRealIpTokens.length > 0) {
    const validRealIps: string[] = [];
    for (const token of xRealIpTokens) {
      const valid = normalizeValidIp(token);
      if (valid) validRealIps.push(valid);
    }
    if (validRealIps.length > 0) {
      return validRealIps[validRealIps.length - 1]!;
    }
  }

  return peerIp;
}

function normalizePasswordKeyIp(clientIp: string): string {
  const valid = normalizeValidIp(clientIp);
  if (valid) return valid;
  const trimmed = clientIp.trim();
  return trimmed.length > 0 ? trimmed : 'unknown';
}

const PASSWORD_CACHE_PRUNE_THRESHOLD = 1000;

/**
 * İstemci başına hız sınırlayıcı: hareket girdisi, ateş, sohbet, lobi aksiyonları ve şifre denemeleri.
 */
export class ClientRateLimiter {
  private readonly inputBuckets = new Map<string, TokenBucketState>();
  private readonly shootBuckets = new Map<string, TokenBucketState>();
  private readonly meleeBuckets = new Map<string, TokenBucketState>();
  private readonly grenadeBuckets = new Map<string, TokenBucketState>();
  private readonly healBuckets = new Map<string, TokenBucketState>();
  private readonly slotSwitchBuckets = new Map<string, TokenBucketState>();
  private readonly chatWindows = new Map<string, SlidingWindowState>();
  private readonly actionWindows = new Map<string, SlidingWindowState>();
  private readonly passwordFailureWindows = new Map<string, number[]>();
  private readonly pingReportLastMs = new Map<string, number>();

  private allowTokenBucket(
    map: Map<string, TokenBucketState>,
    clientId: string,
    maxPerSecond: number,
    burst: number,
    nowMs: number
  ): boolean {
    const ratePerMs = maxPerSecond / 1000;
    let bucket = map.get(clientId);
    if (!bucket) {
      bucket = { tokens: burst, lastRefillMs: nowMs };
      map.set(clientId, bucket);
    }

    const elapsed = Math.max(0, nowMs - bucket.lastRefillMs);
    bucket.tokens = Math.min(burst, bucket.tokens + elapsed * ratePerMs);
    bucket.lastRefillMs = nowMs;

    if (bucket.tokens < 1) {
      return false;
    }

    bucket.tokens -= 1;
    return true;
  }

  public allowInput(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.inputBuckets,
      clientId,
      RATE_LIMITS.inputMaxPerSecond,
      RATE_LIMITS.inputBurst,
      nowMs
    );
  }

  public allowShoot(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.shootBuckets,
      clientId,
      RATE_LIMITS.shootMaxPerSecond,
      RATE_LIMITS.shootBurst,
      nowMs
    );
  }

  public allowMelee(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.meleeBuckets,
      clientId,
      RATE_LIMITS.meleeMaxPerSecond,
      RATE_LIMITS.meleeBurst,
      nowMs
    );
  }

  public allowGrenade(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.grenadeBuckets,
      clientId,
      RATE_LIMITS.grenadeMaxPerSecond,
      RATE_LIMITS.grenadeBurst,
      nowMs
    );
  }

  public allowHeal(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.healBuckets,
      clientId,
      RATE_LIMITS.healMaxPerSecond,
      RATE_LIMITS.healBurst,
      nowMs
    );
  }

  public allowSlotSwitch(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.slotSwitchBuckets,
      clientId,
      RATE_LIMITS.slotSwitchMaxPerSecond,
      RATE_LIMITS.slotSwitchBurst,
      nowMs
    );
  }

  public allowChat(clientId: string, nowMs = Date.now()): boolean {
    let state = this.chatWindows.get(clientId);
    if (!state) {
      state = { timestamps: [], lastEventMs: 0 };
      this.chatWindows.set(clientId, state);
    }

    if (
      state.lastEventMs > 0 &&
      nowMs >= state.lastEventMs &&
      nowMs - state.lastEventMs < RATE_LIMITS.chatMinIntervalMs
    ) {
      return false;
    }

    const cutoff = nowMs - RATE_LIMITS.chatWindowMs;
    state.timestamps = state.timestamps.filter((ts) => ts > cutoff);

    if (state.timestamps.length >= RATE_LIMITS.chatMaxPerWindow) {
      return false;
    }

    state.timestamps.push(nowMs);
    state.lastEventMs = nowMs;
    return true;
  }

  public allowAction(clientId: string, nowMs = Date.now()): boolean {
    let state = this.actionWindows.get(clientId);
    if (!state) {
      state = { timestamps: [], lastEventMs: 0 };
      this.actionWindows.set(clientId, state);
    }

    const cutoff = nowMs - RATE_LIMITS.actionWindowMs;
    state.timestamps = state.timestamps.filter((ts) => ts > cutoff);

    if (state.timestamps.length >= RATE_LIMITS.actionMaxPerWindow) {
      return false;
    }

    state.timestamps.push(nowMs);
    state.lastEventMs = nowMs;
    return true;
  }

  public isPasswordRateLimited(
    clientIp: string,
    roomCode: string,
    nowMs = Date.now()
  ): boolean {
    const key = `${normalizePasswordKeyIp(clientIp)}:${roomCode}`;
    const existing = this.passwordFailureWindows.get(key);
    if (!existing) return false;

    const cutoff = nowMs - RATE_LIMITS.passwordFailWindowMs;
    const recent = existing.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      this.passwordFailureWindows.delete(key);
      return false;
    }
    this.passwordFailureWindows.set(key, recent);
    return recent.length >= RATE_LIMITS.passwordMaxFailuresPerWindow;
  }

  public recordPasswordFailure(
    clientIp: string,
    roomCode: string,
    nowMs = Date.now()
  ): void {
    const key = `${normalizePasswordKeyIp(clientIp)}:${roomCode}`;
    const cutoff = nowMs - RATE_LIMITS.passwordFailWindowMs;
    const existing = (this.passwordFailureWindows.get(key) ?? []).filter(
      (ts) => ts > cutoff
    );
    existing.push(nowMs);
    this.passwordFailureWindows.set(key, existing);

    if (this.passwordFailureWindows.size > PASSWORD_CACHE_PRUNE_THRESHOLD) {
      this.pruneExpiredPasswordFailures(nowMs);
    }
  }

  public clearPasswordFailures(clientIp: string, roomCode: string): void {
    this.passwordFailureWindows.delete(
      `${normalizePasswordKeyIp(clientIp)}:${roomCode}`
    );
  }

  public clearRoomPasswordFailures(roomCode: string): void {
    const suffix = `:${roomCode}`;
    for (const key of this.passwordFailureWindows.keys()) {
      if (key.endsWith(suffix)) {
        this.passwordFailureWindows.delete(key);
      }
    }
  }

  private pruneExpiredPasswordFailures(nowMs: number): void {
    const cutoff = nowMs - RATE_LIMITS.passwordFailWindowMs;
    for (const [key, timestamps] of this.passwordFailureWindows.entries()) {
      const recent = timestamps.filter((ts) => ts > cutoff);
      if (recent.length === 0) {
        this.passwordFailureWindows.delete(key);
      } else {
        this.passwordFailureWindows.set(key, recent);
      }
    }
  }

  public allowPingReport(clientId: string, nowMs = Date.now()): boolean {
    const lastMs = this.pingReportLastMs.get(clientId);
    if (
      lastMs !== undefined &&
      nowMs >= lastMs &&
      nowMs - lastMs < RATE_LIMITS.pingReportMinIntervalMs
    ) {
      return false;
    }
    this.pingReportLastMs.set(clientId, nowMs);
    return true;
  }

  public removeClient(clientId: string): void {
    this.inputBuckets.delete(clientId);
    this.shootBuckets.delete(clientId);
    this.meleeBuckets.delete(clientId);
    this.grenadeBuckets.delete(clientId);
    this.healBuckets.delete(clientId);
    this.slotSwitchBuckets.delete(clientId);
    this.chatWindows.delete(clientId);
    this.actionWindows.delete(clientId);
    this.pingReportLastMs.delete(clientId);
    // Şifre deneme sayaçları IP+oda anahtarlıdır; soket reconnect ile sıfırlanmaz.
  }
}
