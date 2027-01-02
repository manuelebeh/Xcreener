import { Button } from '@xcreener/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from '@/shared/hooks/useDismiss';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '../api';
import { useCollabStore } from '../store';

export function NotificationsBell() {
  const notifications = useCollabStore((s) => s.notifications);
  const setNotifications = useCollabStore((s) => s.setNotifications);
  const unread = useCollabStore((s) => s.notifications.filter((item) => !item.readAt).length);
  const markRead = useCollabStore((s) => s.markNotificationRead);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(rootRef, open, close);

  useEffect(() => {
    void fetchNotifications()
      .then(setNotifications)
      .catch((fetchError) => {
        useCollabStore
          .getState()
          .setStatusMessage(
            fetchError instanceof Error ? fetchError.message : 'Could not load notifications'
          );
      });
  }, [setNotifications]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={unread > 0 ? `Notifications (${unread} unread)` : 'Notifications'}
        aria-expanded={open}
        className="sg-focus-ring relative flex size-8 items-center justify-center rounded-md text-foreground transition-colors hover:bg-foreground/[0.06]"
        onClick={() => setOpen((value) => !value)}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8a5 5 0 0 1 10 0c0 4 1.5 5 1.5 5h-13S5 12 5 8Z" />
          <path d="M8.5 16a1.5 1.5 0 0 0 3 0" />
        </svg>
        {unread > 0 ? (
          <span className="absolute top-1 right-1 size-2 rounded-full bg-primary ring-2 ring-background" />
        ) : null}
      </button>
      {open ? (
        <div
          data-tauri-drag-region="false"
          className="absolute right-0 z-30 mt-2 w-80 rounded-lg border border-border bg-surface p-2 shadow-xl"
        >
          <div className="flex items-center justify-between py-1 pl-3">
            <p className="text-sm font-bold">Notifications</p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-[13px]"
              disabled={unread === 0}
              onClick={() => {
                void markAllNotificationsRead().then(() =>
                  setNotifications(
                    notifications.map((item) => ({
                      ...item,
                      readAt: item.readAt ?? new Date().toISOString(),
                    }))
                  )
                );
              }}
            >
              Mark all read
            </Button>
          </div>
          <ul className="max-h-80 overflow-y-auto text-[13px]">
            {notifications.length === 0 ? (
              <li className="px-3 py-2 text-muted">No notifications yet</li>
            ) : (
              notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    disabled={Boolean(notification.readAt)}
                    title={notification.readAt ? undefined : 'Mark as read'}
                    className="sg-focus-ring flex w-full items-center gap-3 rounded-md px-3 py-2 text-left enabled:hover:bg-foreground/[0.05] disabled:cursor-default"
                    onClick={() => {
                      void markNotificationRead(notification.id).then(() =>
                        markRead(notification.id)
                      );
                    }}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold capitalize">{notification.type}</span>
                      <span className="block truncate text-muted">
                        {typeof notification.payload.body === 'string'
                          ? notification.payload.body
                          : JSON.stringify(notification.payload)}
                      </span>
                    </span>
                    {notification.readAt ? null : (
                      <span
                        className="size-2 shrink-0 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
