export type GameId = 'robo_climb' | 'stickman_duel' | 'void_parry';
export type CommentTargetType = 'game' | 'site' | 'all';

export interface PlayerProfile {
  id: string;
  handle: string;
  createdAt: number;
  lastSeenAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  handle: string;
  scoreValue: number;
  extra: Record<string, string | number | boolean> | null;
  updatedAt: number;
}

export interface LeaderboardResponse {
  gameId: GameId;
  boardKey: string;
  sortDir: 'asc' | 'desc';
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
}

export interface ActivityEventPayload {
  gameId: GameId;
  eventType: 'run_start' | 'run_finish' | 'milestone' | 'match_end';
  mode: string;
  durationMs?: number;
  scoreValue?: number;
  metadata?: Record<string, string | number | boolean>;
}

export interface CommentItem {
  id: string;
  targetType: CommentTargetType;
  targetId: string;
  parentId: string | null;
  playerId: string;
  authorHandle: string;
  body: string;
  likesCount: number;
  likedByMe: boolean;
  createdAt: number;
  replies: CommentItem[];
}
