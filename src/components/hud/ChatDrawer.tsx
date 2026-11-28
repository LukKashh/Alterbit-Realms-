import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../../game/network.ts';
import type { SystemLogEntry } from '../../App.tsx';
import { WindowCloseButton } from '../WindowCloseButton.tsx';

export interface ChatDrawerProps {
  isPortrait: boolean;
  worldName: string;
  chatSubTab: 'world' | 'system';
  onChangeTab: (tab: 'world' | 'system') => void;
  unreadSystemCount: number;
  unreadSystemTone: 'info' | 'gold' | 'emerald' | 'ruby';
  onClearUnreadSystem: () => void;
  chatMessages: ChatMessage[];
  systemLogs: SystemLogEntry[];
  onSendChat: (text: string) => void;
  onChatTyping?: (isTyping: boolean) => void;
  onClearSystemLogs?: () => void;
  onClose: () => void;
}

export const ChatDrawer: React.FC<ChatDrawerProps> = React.memo(
  ({
    isPortrait,
    worldName,
    chatSubTab,
    onChangeTab,
    unreadSystemCount,
    unreadSystemTone,
    onClearUnreadSystem,
    chatMessages,
    systemLogs,
    onSendChat,
    onChatTyping,
    onClearSystemLogs,
    onClose,
  }) => {
    const [chatInput, setChatInput] = useState('');
    const isTypingRef = useRef(false);
    const typingTimeoutRef = useRef<number | null>(null);

    const setTypingActive = useCallback(
      (next: boolean) => {
        if (typingTimeoutRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = null;
        }
        if (isTypingRef.current !== next) {
          isTypingRef.current = next;
          onChatTyping?.(next);
        }
        if (next && typeof window !== 'undefined') {
          typingTimeoutRef.current = window.setTimeout(() => {
            typingTimeoutRef.current = null;
            if (isTypingRef.current) {
              isTypingRef.current = false;
              onChatTyping?.(false);
            }
          }, 4000);
        }
      },
      [onChatTyping]
    );

    useEffect(() => {
      return () => {
        if (typingTimeoutRef.current !== null && typeof window !== 'undefined') {
          window.clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = null;
        }
        if (isTypingRef.current) {
          isTypingRef.current = false;
          onChatTyping?.(false);
        }
      };
    }, [onChatTyping]);

    return (
      <div
        data-testid="hud-chat-drawer"
        className={`pointer-events-auto fixed left-2 ${
          isPortrait
            ? 'top-[98px] max-h-[calc(100dvh-13.5rem)]'
            : 'top-[106px] max-h-[calc(100dvh-10.5rem)]'
        } z-20 w-[min(21.5rem,calc(100vw-1rem))] pixel-box p-2.5 flex flex-col gap-2 text-[#ecf6ff]`}
      >
        <div className="pixel-box-header -mx-2.5 -mt-2.5 px-2.5 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="chat-tab-world"
              onClick={() => onChangeTab('world')}
              className={`px-2 py-0.5 rounded-[6px] border text-[9px] font-pixel uppercase cursor-pointer transition-colors ${
                chatSubTab === 'world'
                  ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                  : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8] hover:text-[#ecf6ff]'
              }`}
            >
              World Chat
            </button>
            <button
              type="button"
              data-testid="chat-tab-system"
              onClick={() => {
                setTypingActive(false);
                onChangeTab('system');
                onClearUnreadSystem();
              }}
              className={`relative px-2 py-0.5 rounded-[6px] border text-[9px] font-pixel uppercase cursor-pointer transition-colors inline-flex items-center gap-1 ${
                chatSubTab === 'system'
                  ? 'bg-[#0c3559] border-[#38bdf8] text-[#ecf6ff]'
                  : 'bg-[#081223]/80 border-[#284a70] text-[#96b7d8] hover:text-[#ecf6ff]'
              }`}
            >
              <span>System</span>
              {unreadSystemCount > 0 && (
                <span
                  data-testid="chat-tab-system-unread"
                  className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded-[4px] bg-[#060d1b] border border-[#38bdf8]/60 text-[#ecf6ff] text-[8px] font-mono-num font-bold"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      unreadSystemTone === 'gold'
                        ? 'bg-[#facc15]'
                        : unreadSystemTone === 'emerald'
                          ? 'bg-[#34d399]'
                          : unreadSystemTone === 'ruby'
                            ? 'bg-[#fb7185]'
                            : 'bg-[#38bdf8]'
                    }`}
                  />
                  <span>{unreadSystemCount}</span>
                </span>
              )}
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {chatSubTab === 'system' && systemLogs.length > 0 && onClearSystemLogs && (
              <button
                type="button"
                data-testid="chat-system-clear-btn"
                onClick={onClearSystemLogs}
                className="px-1.5 py-0.5 rounded-[5px] bg-[#081223] hover:bg-[#10243e] border border-[#2c537e] text-[8px] font-pixel uppercase text-[#96b7d8] hover:text-[#ecf6ff] cursor-pointer"
              >
                Clear
              </button>
            )}
            <WindowCloseButton
              size="sm"
              testId="chat-close-btn"
              ariaLabel="Close Chat"
              onClick={() => {
                setTypingActive(false);
                onClose();
              }}
            />
          </div>
        </div>

        {chatSubTab === 'world' ? (
          <>
            <div
              data-testid="chat-world-messages-list"
              className="h-36 overflow-y-auto flex flex-col gap-1 text-xs pr-1"
            >
              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={m.system ? 'text-[#fde68a] font-semibold' : 'text-[#ecf6ff]'}
                >
                  <span className="font-bold text-[#7dd3fc]">{m.senderName}: </span>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = chatInput.trim();
                setTypingActive(false);
                if (clean) {
                  onSendChat(clean);
                  setChatInput('');
                }
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                data-testid="chat-world-input"
                value={chatInput}
                maxLength={140}
                onFocus={() => {
                  if (chatInput.trim().length > 0) {
                    setTypingActive(true);
                  }
                }}
                onBlur={() => {
                  setTypingActive(false);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setChatInput(val);
                  setTypingActive(val.trim().length > 0);
                }}
                placeholder={`Chat in ${worldName}...`}
                className="hud-input flex-1 px-2 py-1 text-xs"
              />
              <button
                type="submit"
                data-testid="chat-world-send-btn"
                className="pixel-btn pixel-btn-primary !py-1 !px-2.5 !text-[10px]"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div
            data-testid="chat-system-logs-list"
            className="h-44 overflow-y-auto flex flex-col gap-1.5 text-xs pr-1"
          >
            {systemLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-3 py-4 text-[11px] text-[#96b7d8]">
                <span className="font-bold text-[#ecf6ff]">No System Notices Yet</span>
                <span className="text-[10px] opacity-80">
                  In-world actions, masteries, locks, and events appear here.
                </span>
              </div>
            ) : (
              systemLogs
                .slice()
                .reverse()
                .map((entry) => {
                  const toneStyle =
                    entry.tone === 'gold'
                      ? 'bg-[#3b2506]/80 border-[#f5b942]/55 text-[#fde68a]'
                      : entry.tone === 'emerald'
                        ? 'bg-[#052e16]/80 border-[#34d399]/55 text-[#6ee7b7]'
                        : entry.tone === 'ruby'
                          ? 'bg-[#450a0a]/80 border-[#f87171]/55 text-[#fecaca]'
                          : 'bg-[#0a1c33]/85 border-[#38bdf8]/45 text-[#ecf6ff]';
                  const dotColor =
                    entry.tone === 'gold'
                      ? 'bg-[#f5b942]'
                      : entry.tone === 'emerald'
                        ? 'bg-[#34d399]'
                        : entry.tone === 'ruby'
                          ? 'bg-[#f87171]'
                          : 'bg-[#38bdf8]';
                  const timeStr = new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  });
                  return (
                    <div
                      key={entry.id}
                      data-testid="chat-system-log-item"
                      className={`rounded-[7px] border px-2 py-1.5 flex items-start justify-between gap-2 ${toneStyle}`}
                    >
                      <div className="flex items-start gap-1.5 min-w-0">
                        <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${dotColor}`} />
                        <span className="text-[11px] font-semibold leading-snug break-words">
                          {entry.text}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {entry.count > 1 && (
                          <span className="px-1 py-0.2 rounded-[4px] bg-white/15 font-mono-num font-black text-[9px]">
                            ×{entry.count}
                          </span>
                        )}
                        <span className="text-[9px] font-mono-num opacity-75">{timeStr}</span>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}
      </div>
    );
  }
);

ChatDrawer.displayName = 'ChatDrawer';
