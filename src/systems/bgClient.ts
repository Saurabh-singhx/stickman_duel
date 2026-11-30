import type {
  ActivityEventPayload,
  CommentItem,
  CommentTargetType,
  GameId,
  LeaderboardResponse,
  PlayerProfile,
} from './types';

export class BgApiError extends Error {
  public readonly status: number;

  public constructor(message: string, status: number) {
    super(message);
    this.name = 'BgApiError';
    this.status = status;
  }
}

const DEFAULT_API_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'https://api.browsergame.fun';

export class BgClient {
  private readonly baseUrl: string;

  public constructor(baseUrl = DEFAULT_API_URL) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  private async request<T>(
    path: string,
    init?: { method?: string; body?: string; headers?: Record<string, string> },
  ): Promise<T> {
    const resp = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
    if (!resp.ok) {
      const errBody = (await resp.json().catch(() => ({}))) as { error?: unknown };
      const message =
        typeof errBody.error === 'string' && errBody.error.length > 0
          ? errBody.error
          : `Request failed (${resp.status})`;
      throw new BgApiError(message, resp.status);
    }
    return (await resp.json()) as T;
  }

  public ensureSession(): Promise<{ player: PlayerProfile; created: boolean }> {
    return this.request('/v1/session', { method: 'POST', body: '{}' });
  }

  public updateHandle(handle: string): Promise<{ handle: string }> {
    return this.request('/v1/me', {
      method: 'PATCH',
      body: JSON.stringify({ handle }),
    });
  }

  public startRun(
    gameId: GameId,
    mode: string,
    clientVersion?: string,
  ): Promise<{ sessionId: string; startedAt: number }> {
    return this.request('/v1/runs/start', {
      method: 'POST',
      body: JSON.stringify({ gameId, mode, clientVersion }),
    });
  }

  public submitRun(input: {
    sessionId: string;
    gameId: GameId;
    boardKey: string;
    scoreValue: number;
    durationMs?: number;
    extra?: Record<string, string | number | boolean>;
  }): Promise<{ isNewPersonalBest: boolean; scoreValue: number }> {
    return this.request('/v1/runs/submit', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public getLeaderboard(
    gameId: GameId,
    boardKey: string,
    limit = 10,
    offset = 0,
  ): Promise<LeaderboardResponse> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return this.request(
      `/v1/leaderboards/${encodeURIComponent(gameId)}/${encodeURIComponent(boardKey)}?${params}`,
    );
  }

  public trackActivity(events: ActivityEventPayload[]): Promise<{ ok: boolean; inserted: number }> {
    return this.request('/v1/activity/batch', {
      method: 'POST',
      body: JSON.stringify({ events }),
    });
  }

  public getComments(
    targetType: CommentTargetType,
    targetId: string,
    cursor?: number | null,
    limit = 20,
  ): Promise<{ items: CommentItem[]; nextCursor: number | null }> {
    const params = new URLSearchParams({
      targetType,
      targetId,
      limit: String(limit),
    });
    if (cursor != null) params.set('cursor', String(cursor));
    return this.request(`/v1/comments?${params}`);
  }

  public postComment(input: {
    targetType: CommentTargetType;
    targetId: string;
    body: string;
    parentId?: string;
  }): Promise<{ id: string; authorHandle: string; createdAt: number }> {
    return this.request('/v1/comments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public voteComment(commentId: string): Promise<{ liked: boolean; likesCount: number }> {
    return this.request(`/v1/comments/${encodeURIComponent(commentId)}/vote`, {
      method: 'POST',
      body: '{}',
    });
  }

  public reportComment(commentId: string, reason?: string): Promise<{ ok: boolean; autoHidden: boolean }> {
    return this.request(`/v1/comments/${encodeURIComponent(commentId)}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  public deleteComment(commentId: string): Promise<{ ok: boolean }> {
    return this.request(`/v1/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
    });
  }
}

export const bgClient = new BgClient();
