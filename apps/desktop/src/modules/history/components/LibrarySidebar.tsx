import { clsx } from 'clsx';
import { useState } from 'react';
import { useCloudAuthStore } from '@/modules/cloud/store';
import { Icon, type IconName } from '@/shared/components/Icon';
import {
  Sidebar,
  SidebarGroup,
  SidebarItemContent,
  sidebarItemClass,
} from '@/shared/components/Sidebar';
import type { useLibraryOverview } from '../hooks/useLibraryOverview';
import { useHistoryStore } from '../store';

interface LibrarySidebarProps {
  overview: ReturnType<typeof useLibraryOverview>;
  onCreateCollection: (name: string) => Promise<void>;
}

/** One filter at a time: a kind, a source, a collection or a tag. */
export function LibrarySidebar({ overview, onCreateCollection }: LibrarySidebarProps) {
  const collections = useHistoryStore((s) => s.collections);
  const activeTag = useHistoryStore((s) => s.activeTag);
  const activeCollectionId = useHistoryStore((s) => s.activeCollectionId);
  const sourceFilter = useHistoryStore((s) => s.sourceFilter);
  const kind = useHistoryStore((s) => s.kind);
  const showOnly = useHistoryStore((s) => s.showOnly);
  const isAuthenticated = useCloudAuthStore((s) => s.isAuthenticated);
  const [draftName, setDraftName] = useState<string | null>(null);
  const unfiltered = activeTag === null && activeCollectionId === null;

  const item = (
    label: string,
    icon: IconName,
    active: boolean,
    filter: Parameters<typeof showOnly>[0],
    count?: number
  ) => (
    <button
      type="button"
      aria-pressed={active}
      className={sidebarItemClass(active)}
      onClick={() => showOnly(filter)}
    >
      <SidebarItemContent icon={icon} label={label} count={count} active={active} />
    </button>
  );

  return (
    <Sidebar label="Library filters">
      <SidebarGroup>
        {item('Everything', 'grid', unfiltered && sourceFilter === 'all', {})}
        {item(
          'Images',
          'photo',
          unfiltered && kind === 'image',
          { sourceFilter: 'local', kind: 'image' },
          overview.imageCount
        )}
        {item(
          'Recordings',
          'video',
          unfiltered && kind === 'recording',
          { sourceFilter: 'local', kind: 'recording' },
          overview.recordingCount
        )}
        {isAuthenticated
          ? item('Cloud', 'globe', unfiltered && sourceFilter === 'cloud', {
              sourceFilter: 'cloud',
            })
          : null}
      </SidebarGroup>

      <SidebarGroup
        title="Collections"
        action={
          <button
            type="button"
            aria-label="New collection"
            title="New collection"
            className="sg-focus-ring flex size-6 items-center justify-center rounded-md hover:bg-foreground/[0.06]"
            onClick={() => setDraftName((name) => (name === null ? '' : null))}
          >
            <Icon name="plus" />
          </button>
        }
      >
        {draftName === null ? null : (
          <form
            className="p-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (draftName.trim()) {
                void onCreateCollection(draftName.trim()).then(() => setDraftName(null));
              }
            }}
          >
            <input
              // biome-ignore lint/a11y/noAutofocus: the field appears because the user asked for it.
              autoFocus
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setDraftName(null);
                }
              }}
              placeholder="Collection name"
              aria-label="Collection name"
              className="sg-focus-ring w-full rounded-md border border-border px-2"
            />
          </form>
        )}
        {collections.map((collection) => (
          <div key={collection.id}>
            {item(
              collection.name,
              'folder',
              activeCollectionId === collection.id,
              { activeCollectionId: collection.id },
              overview.collectionCounts[collection.id] ?? 0
            )}
          </div>
        ))}
      </SidebarGroup>

      {overview.tags.length > 0 ? (
        <SidebarGroup title="Tags">
          <div className="flex flex-wrap gap-2 px-3 pt-1">
            {overview.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={activeTag === tag}
                className={clsx(
                  'sg-focus-ring h-6 max-w-full truncate rounded-sm px-2 text-xs font-medium transition-colors',
                  activeTag === tag
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-fill hover:bg-foreground/[0.12]'
                )}
                onClick={() => showOnly(activeTag === tag ? {} : { activeTag: tag })}
              >
                {tag}
              </button>
            ))}
          </div>
        </SidebarGroup>
      ) : null}
    </Sidebar>
  );
}
