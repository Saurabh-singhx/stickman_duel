import { BgApiError, bgClient } from '../systems/bgClient';
import type { BackendSync } from '../systems/BackendSync';
import type { CommentItem, LeaderboardEntry } from '../systems/types';
import { renderProfileAvatar } from './avatars';

const STYLE_ID = 'sd-community-styles';
const LB_PAGE_SIZE = 10;
const COMMENTS_PAGE_SIZE = 15;

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatAgo(ts: number): string {
  const diff = Math.round((ts - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(diff, 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .sd-comm-backdrop { position: absolute; inset: 0; z-index: 48; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(14, 13, 11, 0.84); backdrop-filter: blur(5px); pointer-events: auto; }
    .sd-comm-card { width: min(740px, 100%); max-height: min(88dvh, 760px); display: flex; flex-direction: column; gap: 12px; background: #1c1a17; border: 1px solid rgba(245, 200, 76, 0.55); border-radius: 10px; padding: 18px; color: #f4efe6; overflow: hidden; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55); }
    .sd-comm-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .sd-comm-title { font-size: 17px; font-weight: 900; letter-spacing: 3px; color: #ffd54f; text-transform: uppercase; }
    .sd-comm-handle { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border-radius: 7px; background: rgba(255, 213, 79, 0.08); border: 1px solid rgba(255, 213, 79, 0.25); }
    .sd-avatar-badge { display: inline-flex; align-items: center; justify-content: center; border-radius: 999px; border: 1.5px solid #ffd54f; flex-shrink: 0; overflow: hidden; box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.45); }
    .sd-player-inline { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
    .sd-comm-input, .sd-comm-textarea { user-select: text; -webkit-user-select: text; background: #141311; color: #f4efe6; border: 1px solid rgba(255, 255, 255, 0.22); border-radius: 6px; padding: 8px 10px; font-size: 13px; }
    .sd-comm-input { flex: 1; min-width: 150px; min-height: 36px; }
    .sd-comm-textarea { width: 100%; min-height: 74px; resize: vertical; line-height: 1.45; }
    .sd-comm-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .sd-comm-tab { min-height: 38px; padding: 6px 14px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.2); background: #26231f; color: #cfc7b8; font-weight: 700; font-size: 12px; cursor: pointer; }
    .sd-comm-tab[aria-selected="true"] { background: #f5c84c; color: #141311; border-color: #f5c84c; }
    .sd-comm-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding-right: 4px; overscroll-behavior: contain; }
    .sd-comm-pills { display: flex; gap: 6px; flex-wrap: wrap; }
    .sd-comm-pill { min-height: 32px; padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.2); background: #141311; color: #cfc7b8; font-size: 12px; font-weight: 600; cursor: pointer; }
    .sd-comm-pill[aria-selected="true"] { border-color: #ffd54f; color: #ffd54f; background: rgba(255, 213, 79, 0.12); }
    .sd-comm-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .sd-comm-table th { text-align: left; padding: 8px 10px; color: #cfc7b8; border-bottom: 1px solid rgba(255, 213, 79, 0.25); font-size: 11px; text-transform: uppercase; }
    .sd-comm-table td { padding: 8px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); font-variant-numeric: tabular-nums; vertical-align: middle; }
    .sd-comm-me { background: rgba(245, 200, 76, 0.14); }
    .sd-comm-anchor { padding: 8px 10px; border-radius: 7px; border: 1px solid #f5c84c; background: rgba(245, 200, 76, 0.12); display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; font-variant-numeric: tabular-nums; margin-top: 8px; }
    .sd-comm-pagination { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
    .sd-comm-page-info { font-size: 12px; color: #cfc7b8; font-variant-numeric: tabular-nums; }
    .sd-comm-btn { min-height: 36px; padding: 6px 12px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.22); background: #2b2823; color: #f4efe6; font-weight: 700; font-size: 12px; cursor: pointer; }
    .sd-comm-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .sd-comm-btn.primary { background: #f5c84c; color: #141311; border-color: #f5c84c; }
    .sd-comm-btn.ghost { background: transparent; border-color: rgba(255, 255, 255, 0.18); color: #cfc7b8; min-height: 30px; padding: 3px 8px; font-size: 11px; }
    .sd-comm-status { font-size: 11px; color: #ffd54f; min-height: 16px; }
    .sd-comm-empty { padding: 18px; text-align: center; color: #cfc7b8; font-size: 13px; border: 1px dashed rgba(255, 255, 255, 0.2); border-radius: 7px; }

    /* Reddit-style thread tree */
    .sd-reddit-tree { display: flex; flex-direction: column; gap: 10px; }
    .sd-reddit-node { position: relative; border-radius: 8px; padding: 10px 12px; background: rgba(20, 19, 17, 0.88); border: 1px solid rgba(245, 200, 76, 0.18); }
    .sd-reddit-node.is-reply { padding: 8px 0 2px; background: transparent; border: none; border-radius: 0; }
    .sd-reddit-row { display: grid; grid-template-columns: 24px 1fr; gap: 8px; }
    .sd-reddit-gutter { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .sd-reddit-rail-btn { flex: 1; width: 18px; min-height: 16px; padding: 0; border: none; background: transparent; display: flex; justify-content: center; cursor: pointer; }
    .sd-reddit-rail-line { width: 2px; height: 100%; border-radius: 999px; background: rgba(245, 200, 76, 0.25); transition: background 0.14s ease; }
    .sd-reddit-rail-btn:hover .sd-reddit-rail-line { background: #ffd54f; }
    .sd-reddit-main { min-width: 0; }
    .sd-reddit-head { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11px; color: #cfc7b8; }
    .sd-reddit-author { font-size: 12px; font-weight: 700; color: #f4efe6; }
    .sd-reddit-author.is-me { color: #ffd54f; }
    .sd-reddit-body { margin-top: 5px; font-size: 13px; line-height: 1.48; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; color: #f4efe6; }
    .sd-reddit-actions { margin-top: 7px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .sd-reddit-pill-btn { display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 2px 9px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.18); background: #24211c; color: #cfc7b8; font-size: 11px; font-weight: 700; cursor: pointer; }
    .sd-reddit-pill-btn:hover:not(:disabled) { border-color: #ffd54f; color: #f4efe6; }
    .sd-reddit-pill-btn.active { border-color: #ffd54f; background: rgba(245, 200, 76, 0.18); color: #ffd54f; }
    .sd-reddit-pill-btn.danger:hover:not(:disabled) { border-color: #f87171; color: #fca5a5; }
    .sd-reddit-children { margin-top: 6px; display: flex; flex-direction: column; gap: 6px; }
    .sd-reddit-collapsed-bar { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 6px; background: rgba(245, 200, 76, 0.08); font-size: 11px; color: #cfc7b8; }
    .sd-reddit-expand-btn { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 5px; border: 1px solid rgba(245, 200, 76, 0.55); background: rgba(245, 200, 76, 0.15); color: #ffd54f; font-size: 12px; font-weight: 800; cursor: pointer; }
    .sd-reddit-reply-form { margin-top: 8px; display: flex; gap: 6px; flex-wrap: wrap; }
  `;
  document.head.appendChild(style);
}

/** In-game Leaderboard, Comments & Handle modal for Stickman Duel. */
export class CommunityModal {
  private readonly uiRoot: HTMLElement;
  private readonly backend: BackendSync;
  private overlay: HTMLElement | null = null;
  private activeTab: 'leaderboard' | 'comments' = 'leaderboard';
  private activeBoardKey = 'waves:alltime';
  private lbOffset = 0;
  private commentsItems: CommentItem[] = [];
  private commentsCursor: number | null = null;
  private commentsLoadingMore = false;
  private replyTarget: { rootId: string; mentionHandle?: string } | null = null;
  private readonly collapsedIds = new Set<string>();
  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.overlay) {
      e.stopPropagation();
      this.close();
    }
  };

  public constructor(uiRoot: HTMLElement, backend: BackendSync) {
    this.uiRoot = uiRoot;
    this.backend = backend;
    injectStyles();
  }

  public open(initialBoard?: string, tab: 'leaderboard' | 'comments' = 'leaderboard'): void {
    this.activeTab = tab;
    this.lbOffset = 0;
    if (initialBoard) this.activeBoardKey = initialBoard;
    this.close();

    const wrap = document.createElement('div');
    wrap.className = 'sd-comm-backdrop interactive';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Stickman Duel leaderboard and comments');
    wrap.innerHTML = `
      <div class="sd-comm-card">
        <div class="sd-comm-head">
          <div class="sd-comm-title">Stickman Duel · Community</div>
          <button type="button" class="sd-comm-btn" data-comm-close>Close [ESC]</button>
        </div>

        <form class="sd-comm-handle" data-handle-form>
          <span data-handle-avatar>${renderProfileAvatar('guest', 26)}</span>
          <span style="font-size:12px;color:#cfc7b8">Fighter Handle:</span>
          <input class="sd-comm-input" type="text" maxlength="24" minlength="3" placeholder="ShadowDuelist#1024…" data-handle-input required />
          <button type="submit" class="sd-comm-btn">Save</button>
          <span class="sd-comm-status" data-handle-status></span>
        </form>

        <div class="sd-comm-tabs" role="tablist">
          <button type="button" role="tab" class="sd-comm-tab" data-tab="leaderboard" aria-selected="${this.activeTab === 'leaderboard'}">Leaderboard</button>
          <button type="button" role="tab" class="sd-comm-tab" data-tab="comments" aria-selected="${this.activeTab === 'comments'}">Comments</button>
        </div>

        <div class="sd-comm-scroll" data-comm-body></div>
      </div>
    `;

    wrap.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).matches('input, textarea')) {
        e.stopPropagation();
      }
    });
    wrap.querySelector('[data-comm-close]')?.addEventListener('click', () => this.close());
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) this.close();
    });

    for (const btn of wrap.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab === 'comments' ? 'comments' : 'leaderboard';
        for (const t of wrap.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
          t.setAttribute('aria-selected', String(t.dataset.tab === this.activeTab));
        }
        void this.renderActiveTab();
      });
    }

    const handleForm = wrap.querySelector<HTMLFormElement>('[data-handle-form]');
    const handleInput = wrap.querySelector<HTMLInputElement>('[data-handle-input]');
    const handleStatus = wrap.querySelector<HTMLElement>('[data-handle-status]');
    const handleAvatar = wrap.querySelector<HTMLElement>('[data-handle-avatar]');
    handleForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!handleInput || !handleStatus) return;
      const val = handleInput.value.trim();
      if (val.length < 3) {
        handleStatus.textContent = 'Min 3 chars';
        return;
      }
      handleStatus.textContent = 'Saving…';
      try {
        const player = await this.backend.ensureSession();
        const res = await bgClient.updateHandle(val);
        this.backend.setLocalHandle(res.handle);
        if (handleAvatar) {
          handleAvatar.innerHTML = renderProfileAvatar(player?.id ?? res.handle, 26);
        }
        handleStatus.textContent = `Saved: ${res.handle}`;
      } catch (err) {
        handleStatus.textContent = err instanceof BgApiError ? err.message : 'Save failed';
      }
    });

    this.overlay = wrap;
    this.uiRoot.appendChild(wrap);
    window.addEventListener('keydown', this.onKeyDown, true);

    void this.backend.ensureSession().then((player) => {
      if (player && this.overlay === wrap) {
        if (handleInput) handleInput.value = player.handle;
        if (handleAvatar) handleAvatar.innerHTML = renderProfileAvatar(player.id || player.handle, 26);
      }
      void this.renderActiveTab();
    });
  }

  public close(): void {
    if (!this.overlay) return;
    window.removeEventListener('keydown', this.onKeyDown, true);
    this.overlay.remove();
    this.overlay = null;
  }

  private async renderActiveTab(): Promise<void> {
    const body = this.overlay?.querySelector<HTMLElement>('[data-comm-body]');
    if (!body) return;
    if (this.activeTab === 'leaderboard') {
      await this.renderLeaderboard(body);
    } else {
      await this.renderComments(body);
    }
  }

  private async renderLeaderboard(container: HTMLElement): Promise<void> {
    const todayKey = new Date().toISOString().slice(0, 10);
    const boards = [
      { key: 'waves:alltime', label: 'Endless Waves' },
      { key: `daily:${todayKey}`, label: 'Daily Duel' },
      { key: 'bossrush:best', label: 'Boss Rush' },
    ];

    container.innerHTML = `
      <div class="sd-comm-pills" role="tablist" data-lb-pills>
        ${boards
          .map(
            (b) =>
              `<button type="button" class="sd-comm-pill" role="tab" data-board="${escapeHtml(b.key)}" aria-selected="${b.key === this.activeBoardKey}">${escapeHtml(b.label)}</button>`,
          )
          .join('')}
      </div>
      <div data-lb-area><div class="sd-comm-empty">Loading leaderboard…</div></div>
    `;

    container.querySelector('[data-lb-pills]')?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-board]');
      if (!btn?.dataset.board) return;
      this.activeBoardKey = btn.dataset.board;
      this.lbOffset = 0;
      void this.renderLeaderboard(container);
    });

    const area = container.querySelector<HTMLElement>('[data-lb-area]');
    if (!area) return;

    await this.loadLeaderboardPage(area);
  }

  private async loadLeaderboardPage(area: HTMLElement): Promise<void> {
    area.innerHTML = '<div class="sd-comm-empty">Loading leaderboard…</div>';
    try {
      const data = await bgClient.getLeaderboard('stickman_duel', this.activeBoardKey, LB_PAGE_SIZE, this.lbOffset);
      if (data.entries.length === 0 && this.lbOffset === 0) {
        area.innerHTML = '<div class="sd-comm-empty">No scores recorded yet. Enter the arena!</div>';
        return;
      }
      if (data.entries.length === 0 && this.lbOffset > 0) {
        this.lbOffset = Math.max(0, this.lbOffset - LB_PAGE_SIZE);
        await this.loadLeaderboardPage(area);
        return;
      }

      const myId = this.backend.getPlayer()?.id;
      const rows = data.entries
        .map((row: LeaderboardEntry) => {
          const isMe = myId === row.playerId;
          const wave = typeof row.extra?.wave === 'number' ? `Wave ${row.extra.wave}` : '';
          const avatar = renderProfileAvatar(row.playerId || row.handle, 24);
          return `<tr class="${isMe ? 'sd-comm-me' : ''}"><td>#${row.rank}</td><td><div class="sd-player-inline">${avatar}<span>${escapeHtml(row.handle)}${isMe ? ' (YOU)' : ''}</span></div></td><td style="color:#cfc7b8">${escapeHtml(wave)}</td><td style="text-align:right;color:#ffd54f;font-weight:700">${new Intl.NumberFormat().format(row.scoreValue)}</td></tr>`;
        })
        .join('');

      const inList = data.me && data.entries.some((e) => e.playerId === data.me?.playerId);
      const anchor =
        data.me && !inList
          ? `<div class="sd-comm-anchor"><span class="sd-player-inline">${renderProfileAvatar(data.me.playerId || data.me.handle, 22)}<span>Your Rank: #${data.me.rank} · ${escapeHtml(data.me.handle)}</span></span><strong>${new Intl.NumberFormat().format(data.me.scoreValue)}</strong></div>`
          : '';

      const pageIndex = Math.floor(data.offset / LB_PAGE_SIZE) + 1;
      const totalPages = Math.max(1, Math.ceil(data.total / LB_PAGE_SIZE));
      const pagination =
        data.total > LB_PAGE_SIZE || data.offset > 0
          ? `<div class="sd-comm-pagination">
              <button type="button" class="sd-comm-btn ghost" data-lb-prev ${data.offset <= 0 ? 'disabled' : ''}>← Prev</button>
              <span class="sd-comm-page-info">Page ${pageIndex} / ${totalPages} (${data.total} fighters)</span>
              <button type="button" class="sd-comm-btn ghost" data-lb-next ${!data.hasMore ? 'disabled' : ''}>Next →</button>
            </div>`
          : '';

      area.innerHTML = `
        <table class="sd-comm-table">
          <thead><tr><th>#</th><th>Fighter</th><th>Detail</th><th style="text-align:right">Score</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${anchor}
        ${pagination}
      `;

      area.querySelector('[data-lb-prev]')?.addEventListener('click', () => {
        this.lbOffset = Math.max(0, this.lbOffset - LB_PAGE_SIZE);
        void this.loadLeaderboardPage(area);
      });
      area.querySelector('[data-lb-next]')?.addEventListener('click', () => {
        if (data.hasMore) {
          this.lbOffset += LB_PAGE_SIZE;
          void this.loadLeaderboardPage(area);
        }
      });
    } catch {
      area.innerHTML = '<div class="sd-comm-empty">Leaderboard unavailable right now.</div>';
    }
  }

  private async renderComments(container: HTMLElement): Promise<void> {
    this.commentsItems = [];
    this.commentsCursor = null;
    this.replyTarget = null;

    container.innerHTML = `
      <form data-c-form style="display:flex;flex-direction:column;gap:8px;">
        <textarea class="sd-comm-textarea" maxlength="500" minlength="2" placeholder="Share Stickman Duel strategies, wave builds, or feedback…" data-c-input required></textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="sd-comm-status" data-c-status></span>
          <button type="submit" class="sd-comm-btn primary" data-c-submit>Post Comment</button>
        </div>
      </form>
      <div data-c-list><div class="sd-comm-empty">Loading comments…</div></div>
    `;

    const form = container.querySelector<HTMLFormElement>('[data-c-form]');
    const input = container.querySelector<HTMLTextAreaElement>('[data-c-input]');
    const status = container.querySelector<HTMLElement>('[data-c-status]');
    const submitBtn = container.querySelector<HTMLButtonElement>('[data-c-submit]');
    const listEl = container.querySelector<HTMLElement>('[data-c-list]');
    if (!form || !input || !status || !submitBtn || !listEl) return;

    const renderList = (): void => {
      if (this.commentsItems.length === 0) {
        listEl.innerHTML = '<div class="sd-comm-empty">No comments for Stickman Duel yet. Start the duel chat!</div>';
        return;
      }

      const myId = this.backend.getPlayer()?.id;

      const renderNode = (c: CommentItem, depth: number, rootId: string): string => {
        const isMe = Boolean(myId && myId === c.playerId);
        const isCollapsed = this.collapsedIds.has(c.id);
        const childCount = c.replies?.length ?? 0;
        const avatarSize = depth === 0 ? 24 : 20;
        const avatar = renderProfileAvatar(c.playerId || c.authorHandle, avatarSize);

        if (isCollapsed) {
          return `
            <div class="sd-reddit-node ${depth > 0 ? 'is-reply' : ''}" data-cid="${escapeHtml(c.id)}">
              <div class="sd-reddit-collapsed-bar">
                <button type="button" class="sd-reddit-expand-btn" data-collapse="${escapeHtml(c.id)}" aria-label="Expand comment thread">+</button>
                ${avatar}
                <strong class="sd-reddit-author ${isMe ? 'is-me' : ''}">${escapeHtml(c.authorHandle)}${isMe ? ' (YOU)' : ''}</strong>
                <span>· ${escapeHtml(formatAgo(c.createdAt))}</span>
                <span>(${childCount + 1} ${childCount === 0 ? 'comment' : 'comments'} hidden)</span>
              </div>
            </div>
          `;
        }

        const showReplyBox = depth === 0 && this.replyTarget?.rootId === rootId;
        const prefill = this.replyTarget?.mentionHandle ? `@${this.replyTarget.mentionHandle} ` : '';
        const replyBox = showReplyBox
          ? `<form class="sd-reddit-reply-form" data-r-form="${escapeHtml(rootId)}">
              <input class="sd-comm-input" maxlength="500" minlength="2" placeholder="Write a reply…" value="${escapeHtml(prefill)}" required />
              <button type="submit" class="sd-comm-btn primary">Reply</button>
              <button type="button" class="sd-comm-btn ghost" data-r-cancel>Cancel</button>
            </form>`
          : '';

        const childrenHtml =
          childCount > 0
            ? `<div class="sd-reddit-children">${c.replies.map((r) => renderNode(r, depth + 1, rootId)).join('')}</div>`
            : '';

        return `
          <div class="sd-reddit-node ${depth > 0 ? 'is-reply' : ''}" data-cid="${escapeHtml(c.id)}">
            <div class="sd-reddit-row">
              <div class="sd-reddit-gutter">
                ${avatar}
                <button type="button" class="sd-reddit-rail-btn" data-collapse="${escapeHtml(c.id)}" title="Collapse thread" aria-label="Collapse thread">
                  <span class="sd-reddit-rail-line"></span>
                </button>
              </div>
              <div class="sd-reddit-main">
                <div class="sd-reddit-head">
                  <strong class="sd-reddit-author ${isMe ? 'is-me' : ''}">${escapeHtml(c.authorHandle)}${isMe ? ' (YOU)' : ''}</strong>
                  <span>· ${escapeHtml(formatAgo(c.createdAt))}</span>
                </div>
                <div class="sd-reddit-body">${escapeHtml(c.body)}</div>
                <div class="sd-reddit-actions">
                  <button type="button" class="sd-reddit-pill-btn ${c.likedByMe ? 'active' : ''}" data-vote="${escapeHtml(c.id)}" aria-pressed="${c.likedByMe}">
                    ▲ ${c.likesCount}
                  </button>
                  <button type="button" class="sd-reddit-pill-btn" data-reply-root="${escapeHtml(rootId)}" data-reply-author="${escapeHtml(depth > 0 ? c.authorHandle : '')}">
                    Reply
                  </button>
                  <button type="button" class="sd-reddit-pill-btn" data-collapse="${escapeHtml(c.id)}">
                    [–] Hide
                  </button>
                  ${
                    isMe
                      ? `<button type="button" class="sd-reddit-pill-btn danger" data-del="${escapeHtml(c.id)}">Delete</button>`
                      : `<button type="button" class="sd-reddit-pill-btn" data-rep="${escapeHtml(c.id)}">Report</button>`
                  }
                </div>
                ${replyBox}
                ${childrenHtml}
              </div>
            </div>
          </div>
        `;
      };

      const loadMoreHtml =
        this.commentsCursor != null
          ? `<div style="display:flex;justify-content:center;padding-top:6px;">
              <button type="button" class="sd-comm-btn ghost" data-c-more ${this.commentsLoadingMore ? 'disabled' : ''}>
                ${this.commentsLoadingMore ? 'Loading…' : 'Load more comments'}
              </button>
            </div>`
          : '';

      listEl.innerHTML = `<div class="sd-reddit-tree">${this.commentsItems.map((c) => renderNode(c, 0, c.id)).join('')}</div>${loadMoreHtml}`;
    };

    const load = async (append = false): Promise<void> => {
      try {
        const res = await bgClient.getComments(
          'game',
          'stickman-duel',
          append ? this.commentsCursor : null,
          COMMENTS_PAGE_SIZE,
        );
        this.commentsItems = append ? [...this.commentsItems, ...res.items] : res.items;
        this.commentsCursor = res.nextCursor;
        renderList();
      } catch {
        if (!append) {
          listEl.innerHTML = '<div class="sd-comm-empty">Comments unavailable right now.</div>';
        }
      }
    };

    const findComment = (id: string): CommentItem | null => {
      for (const item of this.commentsItems) {
        if (item.id === id) return item;
        for (const r of item.replies) {
          if (r.id === id) return r;
        }
      }
      return null;
    };

    const removeComment = (id: string): void => {
      this.commentsItems = this.commentsItems
        .filter((c) => c.id !== id)
        .map((c) => ({ ...c, replies: c.replies.filter((r) => r.id !== id) }));
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = input.value.trim();
      if (body.length < 2) return;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Posting…';
      status.textContent = '';
      try {
        await this.backend.ensureSession();
        await bgClient.postComment({ targetType: 'game', targetId: 'stickman-duel', body });
        input.value = '';
        status.textContent = 'Posted!';
        await load(false);
      } catch (err) {
        status.textContent = err instanceof BgApiError ? err.message : 'Failed to post';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Post Comment';
      }
    });

    listEl.addEventListener('click', async (e) => {
      const el = e.target as HTMLElement;

      const moreBtn = el.closest<HTMLButtonElement>('[data-c-more]');
      if (moreBtn && !this.commentsLoadingMore && this.commentsCursor != null) {
        this.commentsLoadingMore = true;
        renderList();
        await load(true);
        this.commentsLoadingMore = false;
        renderList();
        return;
      }

      const collapseBtn = el.closest<HTMLButtonElement>('[data-collapse]');
      if (collapseBtn?.dataset.collapse) {
        const id = collapseBtn.dataset.collapse;
        if (this.collapsedIds.has(id)) {
          this.collapsedIds.delete(id);
        } else {
          this.collapsedIds.add(id);
        }
        renderList();
        return;
      }

      const voteBtn = el.closest<HTMLButtonElement>('[data-vote]');
      if (voteBtn?.dataset.vote) {
        const id = voteBtn.dataset.vote;
        const res = await bgClient.voteComment(id).catch(() => null);
        if (res) {
          const target = findComment(id);
          if (target) {
            target.likedByMe = res.liked;
            target.likesCount = res.likesCount;
          }
          renderList();
        }
        return;
      }

      const replyBtn = el.closest<HTMLButtonElement>('[data-reply-root]');
      if (replyBtn?.dataset.replyRoot) {
        const rootId = replyBtn.dataset.replyRoot;
        const mentionHandle = replyBtn.dataset.replyAuthor || undefined;
        if (
          this.replyTarget?.rootId === rootId &&
          (this.replyTarget.mentionHandle ?? undefined) === mentionHandle
        ) {
          this.replyTarget = null;
        } else {
          this.replyTarget = { rootId, mentionHandle };
        }
        renderList();
        const inputEl = listEl.querySelector<HTMLInputElement>('[data-r-form] input');
        if (inputEl) {
          inputEl.focus();
          inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
        }
        return;
      }

      if (el.closest('[data-r-cancel]')) {
        this.replyTarget = null;
        renderList();
        return;
      }

      const delBtn = el.closest<HTMLButtonElement>('[data-del]');
      if (delBtn?.dataset.del) {
        const id = delBtn.dataset.del;
        await bgClient.deleteComment(id).catch(() => {});
        removeComment(id);
        renderList();
        return;
      }

      const repBtn = el.closest<HTMLButtonElement>('[data-rep]');
      if (repBtn?.dataset.rep) {
        await bgClient.reportComment(repBtn.dataset.rep, 'flagged').catch(() => {});
        repBtn.textContent = 'Reported';
        repBtn.disabled = true;
      }
    });

    listEl.addEventListener('submit', async (e) => {
      const rf = (e.target as HTMLElement).closest<HTMLFormElement>('[data-r-form]');
      if (!rf?.dataset.rForm) return;
      e.preventDefault();
      const ri = rf.querySelector('input');
      const body = ri?.value.trim() ?? '';
      if (body.length < 2) return;
      try {
        await this.backend.ensureSession();
        await bgClient.postComment({
          targetType: 'game',
          targetId: 'stickman-duel',
          parentId: rf.dataset.rForm,
          body,
        });
        this.replyTarget = null;
        await load(false);
      } catch (err) {
        status.textContent = err instanceof BgApiError ? err.message : 'Reply failed';
      }
    });

    await load(false);
  }
}
