import type {
  AckCallback,
  BotDifficulty,
  ChatMessage,
  EquipmentSlot,
  GameMode,
  LobbyRole,
  MapId,
  MatchCtfEvent,
  MatchDamageTakenEvent,
  MatchEndCondition,
  MatchEndedEvent,
  MatchFormat,
  MatchGrenadeExplodeEvent,
  MatchHealEvent,
  MatchHitConfirmEvent,
  MatchKillFeedEvent,
  MatchMeleeEvent,
  MatchMode,
  MatchOvertimeEvent,
  MatchShotEvent,
  MatchSnapshot,
  OperatorId,
  PlayerInputPacket,
  PlayerShootPacket,
  RoomPlayer,
  RoomState,
  RoomSummary,
  TeamId,
  WeaponId,
} from './types.js';

export interface CreateRoomPayload {
  nickname: string;
  roomName: string;
  mapId?: MapId;
  matchMode?: MatchMode;
  format: MatchFormat;
  endCondition: MatchEndCondition;
  gameMode?: GameMode;
  botDifficulty?: BotDifficulty;
  password?: string;
  weaponId?: WeaponId;
  operatorId?: OperatorId;
}

export interface CreateBotMatchPayload {
  nickname: string;
  mapId?: MapId;
  matchMode?: MatchMode;
  format: MatchFormat;
  endCondition?: MatchEndCondition;
  gameMode?: GameMode;
  botDifficulty?: BotDifficulty;
  weaponId?: WeaponId;
  operatorId?: OperatorId;
}

export interface JoinRoomPayload {
  nickname: string;
  code: string;
  password?: string;
  weaponId?: WeaponId;
  operatorId?: OperatorId;
}

export interface QuickMatchPayload {
  nickname: string;
  mapId?: MapId;
  format?: MatchFormat;
  weaponId?: WeaponId;
  operatorId?: OperatorId;
}

export interface SetRolePayload {
  role: LobbyRole;
  targetPlayerId?: string;
}

export interface UpdateRoomSettingsPayload {
  roomName?: string;
  mapId?: MapId;
  matchMode?: MatchMode;
  format?: MatchFormat;
  endCondition?: MatchEndCondition;
  gameMode?: GameMode;
  botDifficulty?: BotDifficulty;
}

export interface ClientToServerEvents {
  /** Açık ve şifreli odaların özet listesini ister (şifre asla dönmez) */
  'room:list': (ack: AckCallback<{ rooms: RoomSummary[] }>) => void;

  /** Davet linki (/room/:code) için oda özetini sorgular */
  'room:check': (
    payload: { code: string },
    ack: AckCallback<{ room: RoomSummary }>
  ) => void;

  /** Yeni oda oluşturur ve host olarak katılır */
  'room:create': (
    payload: CreateRoomPayload,
    ack: AckCallback<{ room: RoomState; playerId: string }>
  ) => void;

  /** Tek tıkla şifresiz bot maçı oluşturur, tüm boş yerleri botlarla doldurup anında başlatır */
  'room:create_bot_match': (
    payload: CreateBotMatchPayload,
    ack: AckCallback<{ room: RoomState; playerId: string; snapshot: MatchSnapshot }>
  ) => void;

  /** 6 karakter kod (ve varsa şifre) ile odaya katılır */
  'room:join': (
    payload: JoinRoomPayload,
    ack: AckCallback<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>
  ) => void;

  /** Şifresiz, waiting veya devam eden (playing/overtime) durumda, boş yeri veya bot ile değiştirilebilir yeri olan en dolu ve en eski açık odaya katılır; format verilmezse müsait herhangi bir açık odaya katılır, verilirse o formata göre filtreler */
  'room:quick_match': (
    payload: QuickMatchPayload,
    ack: AckCallback<{ room: RoomState; playerId: string; snapshot?: MatchSnapshot }>
  ) => void;

  /** Mevcut odadan ayrılır (host devri / boş oda temizliği) */
  'room:leave': (ack?: AckCallback<{ ok: true }>) => void;

  /** Oyuncu kendi rolünü, host başka oyuncunun rolünü değiştirir */
  'lobby:set_role': (
    payload: SetRolePayload,
    ack?: AckCallback<{ ok: true }>
  ) => void;

  /** Lobide başlangıç silahını seçer */
  'lobby:select_weapon': (
    payload: { weaponId: WeaponId },
    ack?: AckCallback<{ weaponId: WeaponId }>
  ) => void;

  /** Oyuncunun seçili 3D operatörünü günceller ve odaya yayınlar */
  'lobby:select_operator': (
    payload: { operatorId: OperatorId },
    ack?: AckCallback<{ operatorId: OperatorId }>
  ) => void;

  /** Yalnızca host: oda formatı, bitiş koşulu, zorluk veya oda adını günceller */
  'lobby:update_settings': (
    payload: UpdateRoomSettingsPayload,
    ack?: AckCallback<{ ok: true }>
  ) => void;

  /** Yalnızca host (waiting): belirtilen takıma bot ekler */
  'lobby:add_bot': (
    payload: { team: TeamId; weaponId?: WeaponId },
    ack?: AckCallback<{ bot: RoomPlayer }>
  ) => void;

  /** Yalnızca host (waiting): belirtilen botu odadan çıkarır */
  'lobby:remove_bot': (
    payload: { botId: string },
    ack?: AckCallback<{ ok: true }>
  ) => void;

  /** Yalnızca host (waiting): tüm boş takım slotlarını dengeli botlarla doldurur */
  'lobby:fill_bots': (
    ack?: AckCallback<{ addedCount: number }>
  ) => void;

  /** Yalnızca host (waiting): odadaki tüm botları temizler */
  'lobby:clear_bots': (
    ack?: AckCallback<{ removedCount: number }>
  ) => void;

  /** Yalnızca host: odadan oyuncu çıkarır */
  'lobby:kick': (
    payload: { targetPlayerId: string },
    ack?: AckCallback<{ ok: true }>
  ) => void;

  /** Lobi/oda sohbetine düz metin mesaj gönderir (1–200 karakter, rate-limited) */
  'lobby:chat': (
    payload: { message: string },
    ack?: AckCallback<{ chatMessage: ChatMessage }>
  ) => void;

  /** Yalnızca host: her iki takımda en az 1 oyuncu varken maçı başlatır */
  'match:start': (ack?: AckCallback<{ ok: true }>) => void;

  /** Yalnızca host: aktif maçı (playing/overtime) veya biten maçı (finished) sonlandırıp odayı lobiye döndürür */
  'match:return_lobby': (ack?: AckCallback<{ ok: true }>) => void;

  /** 60 Hz hareket girdisi */
  'player:input': (input: PlayerInputPacket) => void;

  /** Hitscan ateş isteği (sunucu hız/şarjör/reload/lag-comp doğrular) */
  'player:shoot': (payload: PlayerShootPacket) => void;

  /** Şarjör doldurma (R) */
  'player:reload': (ack?: AckCallback<{ ok: true }>) => void;

  /** Aktif ekipman slotunu değiştirir (primary / pistol / knife / grenade); devam eden şarjör iptal olur */
  'player:switch_slot': (
    payload: { slot: EquipmentSlot },
    ack?: AckCallback<{ slot: EquipmentSlot }>
  ) => void;

  /** Taktik bıçak yakın dövüş saldırısı (sunucu cooldown, menzil, koni ve duvar engeli doğrular) */
  'player:melee': (payload: PlayerShootPacket) => void;

  /** El bombası fırlatma (sunucu bomba stoğu ve güvenli fırlatma noktasını doğrular) */
  'player:throw_grenade': (payload: PlayerShootPacket) => void;

  /** Can yenileme iğnesi (Q): Tam Dolum (100 HP), 600 ms kullanım, 30 sn otomatik yenilenme (doğuşta hazır) */
  'player:heal': (ack?: AckCallback<{ ok: true }>) => void;

  /** Maçta yalnızca doğmadan önce (awaitingDeploy) veya ölüyken (isAlive === false) silah seçimi */
  'player:select_weapon': (
    payload: { weaponId: WeaponId },
    ack?: AckCallback<{ weaponId: WeaponId }>
  ) => void;

  /** Maça ilk girişte (awaitingDeploy) en fazla 5 sn içinde anında doğuş tetikler */
  'player:deploy': (
    payload?: { weaponId?: WeaponId },
    ack?: AckCallback<{ ok: true }>
  ) => void;

  /** Canlı RTT (ms) ölçümü */
  'net:ping': (
    payload: { sentAt: number },
    ack: (res: { sentAt: number; serverTimeMs: number; onlineCount?: number }) => void
  ) => void;

  /** İstemci tarafından ölçülen RTT (ms) bilgisini skor tablosu için bildirir */
  'net:report_ping': (payload: { ping: number }) => void;
}

export interface ServerToClientEvents {
  /** Açık odalar listesi güncellendiğinde lobi tarayıcılarına yayınlanır */
  'rooms:update': (rooms: RoomSummary[]) => void;

  /** Çevrimiçi bağlı istemci sayısı değiştiğinde tüm istemcilere yayınlanır */
  'presence:updated': (payload: { onlineCount: number }) => void;

  /** Oda ayarları, oyuncular, roller, host, sohbet veya durum değiştiğinde oda üyelerine yayınlanır */
  'room:state': (room: RoomState) => void;

  /** Host tarafından odadan çıkarılan oyuncuya gönderilir */
  'room:kicked': (payload: { reason: string }) => void;

  /** 20–30 Hz sunucu otoriteli maç durumu anlık görüntüsü */
  'match:snapshot': (snapshot: MatchSnapshot) => void;

  /** 3P namlu parlaması, mermi izi ve duvar/oyuncu kıvılcımları için atış yayını */
  'match:shot': (event: MatchShotEvent) => void;

  /** 3P bıçak savurma animasyonu ve yakın ses yayını */
  'match:melee': (event: MatchMeleeEvent) => void;

  /** El bombası patlama efekti ve sesi yayını */
  'match:grenade_explode': (event: MatchGrenadeExplodeEvent) => void;

  /** Can yenileme iğnesi başlangıç ve tamamlanma bildirimi */
  'match:heal': (event: MatchHealEvent) => void;

  /** Yalnızca ateş edene: beyaz/kırmızı hitmarker ve ses onayı */
  'match:hit_confirm': (event: MatchHitConfirmEvent) => void;

  /** Yalnızca vurulana: hasar yön göstergesi, ekran sarsıntısı ve ölümde öldüren/silah bilgisi */
  'match:damage_taken': (event: MatchDamageTakenEvent) => void;

  /** Canlı öldürme akışı (Kill Feed) */
  'match:kill_feed': (event: MatchKillFeedEvent) => void;

  /** Süre eşitliğinde Son Vuruş veya Altın Bayrak uzatması başlangıç bildirimi */
  'match:overtime': (event: MatchOvertimeEvent) => void;

  /** Bayrak Taşıma (CTF) bayrak alma, düşürme, iade ve teslim olayları */
  'match:ctf_event': (event: MatchCtfEvent) => void;

  /** Maç sonu kazanan takım ve istatistik özeti */
  'match:ended': (event: MatchEndedEvent) => void;
}

export interface InterServerEvents {
  // İleride yatay ölçekleme adaptörleri için ayrılmıştır
}

export interface SocketData {
  playerId: string;
  nickname: string | null;
  roomCode: string | null;
}
