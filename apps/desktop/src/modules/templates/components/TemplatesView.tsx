import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEditorStore } from '@/modules/editor';
import { SceneThumbnail } from '@/modules/editor/components/SceneThumbnail';
import { templateInput } from '@/modules/editor/components/TemplatePicker';
import { getPresetById, getPresetLabel } from '@/modules/editor/engine/presets';
import { TEMPLATES } from '@/modules/editor/engine/templates';
import { useCustomPresetsLoader } from '@/modules/editor/hooks/useCustomPresets';
import { useOpenCapture } from '@/modules/history';
import { SearchField } from '@/shared/components/SearchField';
import { usePreviewCapture } from '../hooks/usePreviewCapture';
import { CommunityTemplates } from './CommunityTemplates';
import { SavedPresets } from './SavedPresets';
import { TemplateCard } from './TemplateCard';

function templateHint(presetId: string): string {
  const frame = getPresetById(presetId);
  return frame ? `${getPresetLabel(frame)}, ${frame.width} × ${frame.height}` : '';
}

export function TemplatesView() {
  useCustomPresetsLoader();
  const navigate = useNavigate();
  const { bitmap, stored } = usePreviewCapture();
  const { openCapture, openingId, error } = useOpenCapture();
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const canApply = bitmap !== null && openingId === null;

  const builtIn = useMemo(
    () =>
      TEMPLATES.map((template) => ({
        template,
        input: bitmap ? templateInput(template, bitmap) : null,
      })),
    [bitmap]
  );
  const shown = builtIn.filter(({ template }) => template.name.toLowerCase().includes(query));

  /** Opens the previewed capture first when the editor is empty. */
  const applyInEditor = async (apply: () => void) => {
    if (stored) {
      await openCapture(stored.id);
    }
    if (useEditorStore.getState().screenshot) {
      apply();
      navigate('/');
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex items-start justify-between gap-5">
        <div>
          <h1 className="text-xl leading-8 font-bold text-foreground">Templates</h1>
          <p className="text-[13px] text-muted">
            {stored
              ? `Previewed with your last capture, ${stored.filename}.`
              : bitmap
                ? 'Previewed with the capture open in the editor.'
                : 'Take or import a capture to preview and use them.'}
          </p>
        </div>
        <SearchField
          label="Search templates"
          placeholder="Search templates"
          value={search}
          onChange={setSearch}
        />
      </header>

      {error ? (
        <p className="text-[13px] text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-base font-bold text-foreground">Built in</h2>
        {shown.length === 0 ? <p className="text-[13px] text-muted">No templates found.</p> : null}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-x-5 gap-y-6">
          {shown.map(({ template, input }) => (
            <TemplateCard
              key={template.id}
              name={template.name}
              hint={templateHint(template.presetId)}
              action="Use"
              disabled={!canApply}
              onAction={() =>
                void applyInEditor(() => useEditorStore.getState().applyTemplate(template))
              }
            >
              {input ? (
                <SceneThumbnail input={input} />
              ) : (
                <span className="text-xs text-muted">No capture yet</span>
              )}
            </TemplateCard>
          ))}
        </ul>
      </section>

      <SavedPresets
        query={query}
        canApply={canApply}
        onApply={(apply) => void applyInEditor(apply)}
      />
      <CommunityTemplates query={query} screenshot={bitmap} />
    </div>
  );
}
