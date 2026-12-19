import { bgClient } from './bgClient';
import type { PlayerProfile } from './types';

/**
 * Non-blocking backend synchronization for Stickman Duel runs, leaderboards, and match activity.
 */
export class BackendSync {
  private player: PlayerProfile | null = null;
  private activeSessionId: string | null = null;
  private activeModeKey: string | null = null;

  public async ensureSession(): Promise<PlayerProfile | null> {
    if (this.player) return this.player;
    try {
      const res = await bgClient.ensureSession();
      this.player = res.player;
      return this.player;
    } catch {
      return null;
    }
  }

  public getPlayer(): PlayerProfile | null {
    return this.player;
  }

  public setLocalHandle(handle: string): void {
    if (this.player) {
      this.player = { ...this.player, handle };
    }
  }

  public async beginMatch(modeKey: string): Promise<void> {
    this.activeSessionId = null;
    this.activeModeKey = modeKey;
    try {
      const player = await this.ensureSession();
      if (!player) return;
      const res = await bgClient.startRun('stickman_duel', modeKey);
      if (this.activeModeKey === modeKey) {
        this.activeSessionId = res.sessionId;
      }
    } catch {
      // Offline / non-blocking.
    }
  }

  public async submitScore(
    modeKey: string,
    boardKey: string,
    scoreValue: number,
    durationMs: number,
    extra?: Record<string, string | number | boolean>,
  ): Promise<void> {
    const sessionId = this.activeSessionId;
    if (!sessionId || this.activeModeKey !== modeKey || scoreValue < 1) return;
    this.activeSessionId = null;
    try {
      await bgClient.submitRun({
        sessionId,
        gameId: 'stickman_duel',
        boardKey,
        scoreValue: Math.round(scoreValue),
        durationMs: Math.round(durationMs),
        extra,
      });
    } catch {
      // Ignore network errors.
    }
  }

  public trackMatchEnd(
    mode: string,
    durationMs: number,
    won: boolean,
    parries: number,
  ): void {
    this.activeSessionId = null;
    void this.ensureSession().then((p) => {
      if (!p) return;
      void bgClient
        .trackActivity([
          {
            gameId: 'stickman_duel',
            eventType: 'match_end',
            mode,
            durationMs: Math.round(durationMs),
            metadata: { won, parries },
          },
        ])
        .catch(() => {});
    });
  }
}
