import {
  type TemplateListingResponse,
  templateStyleToCustomPresetInput,
} from '@xcreener/marketplace-core';
import { Button } from '@xcreener/ui';
import { useCallback, useEffect, useState } from 'react';
import { createCustomPreset, storedToFramePreset } from '@/db/presets';
import { useEditorStore } from '@/modules/editor';
import { SceneThumbnail } from '@/modules/editor/components/SceneThumbnail';
import { DEFAULT_TRANSFORM, type RenderInput } from '@/modules/editor/types';
import { fetchMarketplaceTemplate, fetchMarketplaceTemplates } from '@/modules/marketplace/api';
import { TemplateCard } from './TemplateCard';

const SHOWN = 4;

function presetInput({ style, title }: TemplateListingResponse) {
  const input = templateStyleToCustomPresetInput(style, title);
  const background =
    input.style.background.type === 'image'
      ? ({ type: 'image', source: null } as const)
      : input.style.background;
  return { ...input, style: { ...input.style, background } };
}

function previewInput(item: TemplateListingResponse, screenshot: ImageBitmap): RenderInput {
  return {
    screenshot,
    ...presetInput(item).style,
    frame: item.style.frame,
    transform: DEFAULT_TRANSFORM,
    annotations: [],
    selectedAnnotationId: null,
  };
}

interface CommunityTemplatesProps {
  query: string;
  screenshot: ImageBitmap | null;
}

/** Presets shared by other people. Installing one adds it to the user's presets. */
export function CommunityTemplates({ query, screenshot }: CommunityTemplatesProps) {
  const addCustomPreset = useEditorStore((s) => s.addCustomPreset);
  const [items, setItems] = useState<TemplateListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [installStatus, setInstallStatus] = useState<Record<string, string>>({});
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems((await fetchMarketplaceTemplates()).items);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleInstall(slug: string) {
    const setStatus = (status: string) =>
      setInstallStatus((previous) => ({ ...previous, [slug]: status }));
    setStatus('installing');
    try {
      const stored = await createCustomPreset(presetInput(await fetchMarketplaceTemplate(slug)));
      addCustomPreset(storedToFramePreset(stored));
      setStatus('installed');
    } catch (cause) {
      setStatus(cause instanceof Error ? cause.message : 'Install failed');
    }
  }

  const matches = items.filter((item) =>
    `${item.title} ${item.tags.join(' ')}`.toLowerCase().includes(query)
  );
  const shown = showAll || query ? matches : matches.slice(0, SHOWN);

  return (
    <section className="space-y-4">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground">From the community</h2>
        {!query && matches.length > SHOWN ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-[13px]"
            onClick={() => setShowAll((value) => !value)}
          >
            {showAll ? 'Show fewer' : 'See all'}
          </Button>
        ) : null}
      </div>

      {loading ? <p className="text-[13px] text-muted">Loading templates…</p> : null}
      {error ? (
        <div className="flex items-center gap-3 text-[13px] text-muted">
          <p role="alert">Couldn't load community templates. {error}</p>
          <Button type="button" size="sm" variant="secondary" onClick={() => void load()}>
            Retry
          </Button>
        </div>
      ) : null}
      {!loading && !error && matches.length === 0 ? (
        <p className="text-[13px] text-muted">No templates found.</p>
      ) : null}

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
        {shown.map((item) => {
          const status = installStatus[item.slug];
          const installed = status === 'installed';
          const installing = status === 'installing';
          return (
            <TemplateCard
              key={item.id}
              name={item.title}
              hint={[item.featured ? 'Featured' : null, item.tags.join(', ')]
                .filter(Boolean)
                .join(' · ')}
              action={installed ? 'Installed' : installing ? 'Installing…' : 'Install'}
              disabled={installed || installing}
              error={installed || installing ? undefined : status}
              onAction={() => void handleInstall(item.slug)}
            >
              {screenshot ? (
                <SceneThumbnail input={previewInput(item, screenshot)} />
              ) : item.previewUrl ? (
                <img
                  src={item.previewUrl}
                  alt=""
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              ) : null}
            </TemplateCard>
          );
        })}
      </ul>
    </section>
  );
}
