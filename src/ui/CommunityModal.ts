import { BgApiError, bgClient } from '../systems/bgClient';
import type { BackendSync } from '../systems/BackendSync';
import type { CommentItem, LeaderboardEntry } from '../systems/types';

const STYLE_ID = 'sd-community-styles';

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
    .sd-comm-card { width: min(720px, 100%); max-height: min(88dvh, 740px); display: flex; flex-direction: column; gap: 12px; background: #1c1a17; border: 1px solid rgba(245, 200, 76, 0.55); border-radius: 10px; padding: 18px; color: #f4efe6; overflow: hidden; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55); }
    .sd-comm-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .sd-comm-title { font-size: 17px; font-weight: 900; letter-spacing: 3px; color: #ffd54f; text-transform: uppercase; }
    .sd-comm-handle { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 10px; border-radius: 7px; background: rgba(255, 213, 79, 0.08); border: 1px solid rgba(255, 213, 79, 0.25); }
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
    .sd-comm-table td { padding: 8px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); font-variant-numeric: tabular-nums; }
    .sd-comm-me { background: rgba(245, 200, 76, 0.14); }
    .sd-comm-anchor { padding: 8px 10px; border-radius: 7px; border: 1px solid #f5c84c; background: rgba(245, 200, 76, 0.12); display: flex; justify-content: space-between; font-size: 12px; font-variant-numeric: tabular-nums; }
    .sd-comm-btn { min-height: 36px; padding: 6px 12px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.22); background: #2b2823; color: #f4efe6; font-weight: 700; font-size: 12px; cursor: pointer; }
    .sd-comm-btn.primary { background: #f5c84c; color: #141311; border-color: #f5c84c; }
    .sd-comm-btn.ghost { background: transparent; border-color: rgba(255, 255, 255, 0.18); color: #cfc7b8; min-height: 30px; padding: 3px 8px; font-size: 11px; }
    .sd-comm-item { padding: 10px; border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(20, 19, 17, 0.85); display: flex; flex-direction: column; gap: 6px; }
    .sd-comm-item-head { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; color: #cfc7b8; }
    .sd-comm-item-body { font-size: 13px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; -webkit-user-select: text; }
    .sd-comm-replies { margin-left: 14px; padding-left: 10px; border-left: 2px solid rgba(245, 200, 76, 0.3); display: flex; flex-direction: column; gap: 8px; }
    .sd-comm-status { font-size: 11px; color: #ffd54f; min-height: 16px; }
    .sd-comm-empty { padding: 18px; text-align: center; color: #cfc7b8; font-size: 13px; border: 1px dashed rgba(255, 255, 255, 0.2); border-radius: 7px; }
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
  private replyToId: string | null = null;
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
        await this.backend.ensureSession();
        const res = await bgClient.updateHandle(val);
        this.backend.setLocalHandle(res.handle);
        handleStatus.textContent = `Saved: ${res.handle}`;
      } catch (err) {
        handleStatus.textContent = err instanceof BgApiError ? err.message : 'Save failed';
      }
    });

    this.overlay = wrap;
    this.uiRoot.appendChild(wrap);
    window.addEventListener('keydown', this.onKeyDown, true);

    void this.backend.ensureSession().then((player) => {
      if (player && handleInput && this.overlay === wrap) {
        handleInput.value = player.handle;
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
      void this.renderLeaderboard(container);
    });

    const area = container.querySelector<HTMLElement>('[data-lb-area]');
    if (!area) return;

    try {
      const data = await bgClient.getLeaderboard('stickman_duel', this.activeBoardKey, 20);
      if (data.entries.length === 0) {
        area.innerHTML = '<div class="sd-comm-empty">No scores recorded yet. Enter the arena!</div>';
        return;
      }

      const myId = this.backend.getPlayer()?.id;
      const rows = data.entries
        .map((row: LeaderboardEntry) => {
          const isMe = myId === row.playerId;
          const wave = typeof row.extra?.wave === 'number' ? `Wave ${row.extra.wave}` : '';
          return `<tr class="${isMe ? 'sd-comm-me' : ''}"><td>#${row.rank}</td><td>${escapeHtml(row.handle)}${isMe ? ' (YOU)' : ''}</td><td style="color:#cfc7b8">${escapeHtml(wave)}</td><td style="text-align:right;color:#ffd54f;font-weight:700">${new Intl.NumberFormat().format(row.scoreValue)}</td></tr>`;
        })
        .join('');

      const inList = data.me && data.entries.some((e) => e.playerId === data.me?.playerId);
      const anchor =
        data.me && !inList
          ? `<div class="sd-comm-anchor"><span>Your Rank: #${data.me.rank} · ${escapeHtml(data.me.handle)}</span><strong>${new Intl.NumberFormat().format(data.me.scoreValue)}</strong></div>`
          : '';

      area.innerHTML = `
        <table class="sd-comm-table">
          <thead><tr><th>#</th><th>Fighter</th><th>Detail</th><th style="text-align:right">Score</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${anchor}
      `;
    } catch {
      area.innerHTML = '<div class="sd-comm-empty">Leaderboard unavailable right now.</div>';
    }
  }

  private async renderComments(container: HTMLElement): Promise<void> {
    container.innerHTML = `
      <form data-c-form style="display:flex;flex-direction:column;gap:8px;">
        <textarea class="sd-comm-textarea" maxlength="500" minlength="2" placeholder="Share combos, wave records, or match tips…" data-c-input required></textarea>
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

    const load = async () => {
      try {
        const res = await bgClient.getComments('game', 'stickman-duel', null, 20);
        if (res.items.length === 0) {
          listEl.innerHTML = '<div class="sd-comm-empty">No comments yet. Start the thread!</div>';
          return;
        }
        const myId = this.backend.getPlayer()?.id;
        const renderItem = (c: CommentItem, isReply = false): string => {
          const isMe = myId === c.playerId;
          const replies = !isReply
            ? `<div class="sd-comm-replies">${c.replies.map((r) => renderItem(r, true)).join('')}</div>`
            : '';
          const replyBox =
            !isReply && this.replyToId === c.id
              ? `<form data-r-form="${escapeHtml(c.id)}" style="display:flex;gap:6px;margin-top:4px;"><input class="sd-comm-input" maxlength="500" minlength="2" placeholder="Write a reply…" required /><button type="submit" class="sd-comm-btn primary">Send</button></form>`
              : '';
          return `
            <div class="sd-comm-item">
              <div class="sd-comm-item-head">
                <strong style="color:#f4efe6">${escapeHtml(c.authorHandle)}${isMe ? ' (YOU)' : ''}</strong>
                <span>${escapeHtml(formatAgo(c.createdAt))}</span>
              </div>
              <div class="sd-comm-item-body">${escapeHtml(c.body)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="sd-comm-btn ghost" data-vote="${escapeHtml(c.id)}">${c.likedByMe ? '♥' : '♡'} ${c.likesCount}</button>
                ${!isReply ? `<button type="button" class="sd-comm-btn ghost" data-reply="${escapeHtml(c.id)}">Reply</button>` : ''}
                ${isMe ? `<button type="button" class="sd-comm-btn ghost" data-del="${escapeHtml(c.id)}">Delete</button>` : `<button type="button" class="sd-comm-btn ghost" data-rep="${escapeHtml(c.id)}">Report</button>`}
              </div>
              ${replyBox}
              ${replies}
            </div>
          `;
        };
        listEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;">${res.items.map((c) => renderItem(c)).join('')}</div>`;
      } catch {
        listEl.innerHTML = '<div class="sd-comm-empty">Comments unavailable right now.</div>';
      }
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
        await load();
      } catch (err) {
        status.textContent = err instanceof BgApiError ? err.message : 'Failed to post';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Post Comment';
      }
    });

    listEl.addEventListener('click', async (e) => {
      const el = e.target as HTMLElement;
      const voteBtn = el.closest<HTMLButtonElement>('[data-vote]');
      if (voteBtn?.dataset.vote) {
        await bgClient.voteComment(voteBtn.dataset.vote).catch(() => {});
        await load();
        return;
      }
      const replyBtn = el.closest<HTMLButtonElement>('[data-reply]');
      if (replyBtn?.dataset.reply) {
        this.replyToId = this.replyToId === replyBtn.dataset.reply ? null : replyBtn.dataset.reply;
        await load();
        return;
      }
      const delBtn = el.closest<HTMLButtonElement>('[data-del]');
      if (delBtn?.dataset.del) {
        await bgClient.deleteComment(delBtn.dataset.del).catch(() => {});
        await load();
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
        await bgClient.postComment({
          targetType: 'game',
          targetId: 'stickman-duel',
          parentId: rf.dataset.rForm,
          body,
        });
        this.replyToId = null;
        await load();
      } catch (err) {
        status.textContent = err instanceof BgApiError ? err.message : 'Reply failed';
      }
    });

    await load();
  }
}
