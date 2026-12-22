import { describe, expect, it } from 'vitest';
import { RATE_LIMITS, VALIDATION } from '@breakshooter/shared';
import { RoomManager } from '../rooms/RoomManager.js';

describe('RoomManager — Oda, Şifre, Kapasite, Host Devri, Kick ve Sohbet Güvenliği', () => {
  it('şifreli oda oluşturur, şifreyi asla istemciye sızdırmaz ve hatalı denemelerde rate-limit uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });

    const created = rm.createRoom('p1', {
      nickname: 'Kaptan_99',
      roomName: 'AVM Kapışma #1',
      format: '1v1',
      endCondition: 'kills_10',
      password: 'gizli-sifre',
    });

    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const code = created.data.room.code;
    expect(code).toMatch(/^[A-Z0-9]{6}$/);
    expect(created.data.room.hasPassword).toBe(true);
    expect(JSON.stringify(created.data.room)).not.toContain('gizli-sifre');

    const summaries = rm.listRooms();
    expect(summaries).toHaveLength(1);
    expect(summaries[0].hasPassword).toBe(true);
    expect(JSON.stringify(summaries)).not.toContain('gizli-sifre');

    // Hatalı şifre denemeleri limit aşılana kadar INVALID_PASSWORD, ardından RATE_LIMITED döner
    let now = 50_000;
    for (let i = 0; i < RATE_LIMITS.passwordMaxFailuresPerWindow; i += 1) {
      const bad = rm.joinRoom(
        'attacker',
        { nickname: 'Misafir', code, password: 'yanlis' },
        now + i * 100
      );
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.error.code).toBe('INVALID_PASSWORD');
    }

    const blocked = rm.joinRoom(
      'attacker',
      { nickname: 'Misafir', code, password: 'gizli-sifre' },
      now + 1000
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error.code).toBe('RATE_LIMITED');

    // Farklı oyuncu doğru şifre ve davet linki formatıyla katılabilir
    const joined = rm.joinRoom('p2', {
      nickname: 'Mert_TR',
      code: `https://breakshooter.vercel.app/room/${code}`,
      password: 'gizli-sifre',
    });
    expect(joined.ok).toBe(true);
    if (joined.ok) {
      expect(joined.data.room.players).toHaveLength(2);
      expect(joined.data.room.players.find((p) => p.id === 'p2')?.role).toBe('blue');
    }
  });

  it('1v1/2v2/3v3 kapasitelerini, izleyici limitini ve takım dolu kontrollerini uygular', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const created = rm.createRoom('p1', {
      nickname: 'Host',
      roomName: 'Düello',
      format: '1v1',
      endCondition: 'kills_10',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const code = created.data.room.code;

    expect(rm.joinRoom('p2', { nickname: 'Rakip', code }).ok).toBe(true);
    // 3. kişi 1v1 dolu takımlar nedeniyle izleyici olarak katılır
    const p3 = rm.joinRoom('p3', { nickname: 'Izleyici1', code });
    expect(p3.ok).toBe(true);
    if (p3.ok) {
      expect(p3.data.room.players.find((p) => p.id === 'p3')?.role).toBe('spectator');
    }

    // İzleyici dolu takıma geçemez -> TEAM_FULL
    const switchRes = rm.setRole('p3', 'red');
    expect(switchRes.ok).toBe(false);
    if (!switchRes.ok) expect(switchRes.error.code).toBe('TEAM_FULL');

    // İzleyici kotası dolunca ROOM_FULL döner
    for (let i = 2; i <= VALIDATION.maxSpectatorsPerRoom; i += 1) {
      expect(rm.joinRoom(`spec_${i}`, { nickname: `Spec_${i}`, code }).ok).toBe(true);
    }
    const overflow = rm.joinRoom('extra', { nickname: 'Fazla', code });
    expect(overflow.ok).toBe(false);
    if (!overflow.ok) expect(overflow.error.code).toBe('ROOM_FULL');
  });

  it('host yetkisi (ayarlar, rol atama, kick), otomatik host devri ve boş oda temizliği çalışır', () => {
    const kickedCalls: Array<{ playerId: string; code: string; reason: string }> = [];
    const rm = new RoomManager({
      enableGameLoop: false,
      hooks: {
        onPlayerKicked: (playerId, code, reason) =>
          kickedCalls.push({ playerId, code, reason }),
      },
    });

    const created = rm.createRoom('p1', {
      nickname: 'HostOne',
      roomName: 'AVM',
      format: '2v2',
      endCondition: 'kills_25',
    });
    if (!created.ok) throw new Error('create failed');
    const code = created.data.room.code;

    rm.joinRoom('p2', { nickname: 'PlayerTwo', code });
    rm.joinRoom('p3', { nickname: 'PlayerThree', code });

    // Host olmayan ayar güncelleyemez veya başkasının rolünü değiştiremez / kick atamaz
    expect(rm.updateSettings('p2', { format: '3v3' }).ok).toBe(false);
    expect(rm.setRole('p2', 'spectator', 'p3').ok).toBe(false);
    expect(rm.kickPlayer('p2', 'p3').ok).toBe(false);

    // Host başkasını izleyiciye alabilir ve kick atabilir
    expect(rm.setRole('p1', 'spectator', 'p3').ok).toBe(true);
    expect(rm.getRoomState(code)?.players.find((p) => p.id === 'p3')?.role).toBe(
      'spectator'
    );

    expect(rm.kickPlayer('p1', 'p3').ok).toBe(true);
    expect(kickedCalls).toHaveLength(1);
    expect(kickedCalls[0].playerId).toBe('p3');
    expect(rm.getPlayerRoomCode('p3')).toBeNull();

    // Host ayrılınca yetki otomatik p2'ye geçer
    rm.leaveRoom('p1');
    const stateAfterLeave = rm.getRoomState(code);
    expect(stateAfterLeave?.hostId).toBe('p2');
    expect(stateAfterLeave?.players.find((p) => p.id === 'p2')?.isHost).toBe(true);

    // Son oyuncu da ayrılınca oda tamamen temizlenir
    rm.leaveRoom('p2');
    expect(rm.getRoomCount()).toBe(0);
    expect(rm.getRoomState(code)).toBeNull();
  });

  it('sohbet XSS etiketlerini temizler ve boş kalan mesajları reddeder', () => {
    const rm = new RoomManager({ enableGameLoop: false });
    const created = rm.createRoom('p1', {
      nickname: 'Kaptan',
      roomName: 'Güvenli Oda',
      format: '1v1',
      endCondition: 'kills_10',
    });
    if (!created.ok) throw new Error('create failed');

    const pureScript = rm.sendChatMessage('p1', '<script>alert(1)</script>');
    expect(pureScript.ok).toBe(false);

    const mixed = rm.sendChatMessage('p1', '<b>Selam</b> <img src=x onerror=alert(1)> ekip!');
    expect(mixed.ok).toBe(true);
    if (mixed.ok) {
      expect(mixed.data.chatMessage.message).toBe('Selam ekip!');
      expect(mixed.data.chatMessage.message).not.toContain('<');
      expect(mixed.data.chatMessage.message).not.toContain('>');
    }
  });
});
