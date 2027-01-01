import { clsx } from 'clsx';
import { type ReactNode, useState } from 'react';
import { BalanceBar } from '@/modules/balance';
import { CommentsPanel } from '@/modules/collab/components/CommentsPanel';
import { useCollabSession } from '@/modules/collab/hooks/useCollabSession';
import { useCollabStore } from '@/modules/collab/store';
import { ExportBar } from '@/modules/export/components/ExportBar';
import { RedactionBar } from '@/modules/redaction/components/RedactionBar';
import { useAutoRedaction } from '@/modules/redaction/hooks/useAutoRedaction';
import { StyleSuggestionBar } from '@/modules/style-suggestion/components/StyleSuggestionBar';
import { useAutoStyleSuggestion } from '@/modules/style-suggestion/hooks/useAutoStyleSuggestion';
import { TextExtractionBar, useAutoTextExtraction } from '@/modules/text-extraction';
import { Icon } from '@/shared/components/Icon';
import { useCustomPresetsLoader } from '../hooks/useCustomPresets';
import { useEditorStore } from '../store';
import {
  AnnotationToolbar,
  AnnotationToolStrip,
  useHasAnnotationOptions,
} from './AnnotationToolbar';
import { Canvas } from './Canvas';
import { FormatStrip } from './FormatStrip';
import { PresetBar } from './PresetBar';
import { PresetPicker } from './PresetPicker';
import { BackgroundControls, CaptureControls } from './StyleBar';
import { TemplatePicker } from './TemplatePicker';
import { TitleBar } from './TitleBar';

const TABS = [
  { id: 'scene', label: 'Scene', icon: 'color' },
  { id: 'capture', label: 'Capture', icon: 'frame' },
  { id: 'text', label: 'Text', icon: 'text' },
  { id: 'redact', label: 'Redact', icon: 'hide' },
] as const;

type InspectorTab = (typeof TABS)[number]['id'];

interface EditorViewProps {
  /** Shown instead of the stage while no capture is open. */
  emptyState: ReactNode;
}

export function EditorView({ emptyState }: EditorViewProps) {
  useCustomPresetsLoader();
  useAutoRedaction();
  useAutoStyleSuggestion();
  useAutoTextExtraction();
  // Remounts what keeps local state about one capture: a drag image, a text being edited.
  const captureId = useEditorStore((s) => s.captureId);
  const hasScreenshot = useEditorStore((s) => s.screenshot !== null);
  const hasAnnotationOptions = useHasAnnotationOptions();
  const documentId = useCollabStore((s) => s.documentId);
  useCollabSession(documentId);
  const [tab, setTab] = useState<InspectorTab>('scene');

  if (!hasScreenshot) {
    return emptyState;
  }

  // Hidden panels stay mounted: Balance and the background tabs keep state between visits.
  const panel = (id: InspectorTab, children: ReactNode) => (
    <div
      hidden={tab !== id}
      className="flex min-h-full flex-col gap-5 p-4"
      data-testid={`inspector-${id}`}
    >
      <h2 className="text-base leading-6 font-bold text-foreground">
        {TABS.find((item) => item.id === id)?.label}
      </h2>
      {children}
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1">
      <AnnotationToolStrip />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1">
          <Canvas key={captureId} />
        </div>
        <FormatStrip />
      </div>

      <aside
        className="relative flex min-h-0 w-70 shrink-0 flex-col border-l border-border bg-surface"
        aria-label="Editor tools"
      >
        {documentId ? <CommentsPanel /> : null}
        <div hidden={documentId !== null} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {hasAnnotationOptions ? (
              <section
                aria-label="Annotation options"
                className="border-b border-border p-4"
                data-testid="annotation-toolbar-section"
              >
                <AnnotationToolbar />
              </section>
            ) : null}
            {panel(
              'scene',
              <>
                <StyleSuggestionBar />
                <div className="flex flex-col gap-2">
                  <PresetBar />
                  <TemplatePicker />
                </div>
                <BackgroundControls />
                <div className="mt-auto">
                  <PresetPicker label="Save scene as preset" side="top" />
                </div>
              </>
            )}
            {panel(
              'capture',
              <CaptureControls renderMargins={(children) => <BalanceBar>{children}</BalanceBar>} />
            )}
            {panel(
              'text',
              <>
                <TitleBar />
                <div className="border-t border-border pt-4">
                  <TextExtractionBar />
                </div>
              </>
            )}
            {panel('redact', <RedactionBar />)}
          </div>
          <div className="shrink-0 border-t border-border p-4">
            <ExportBar key={captureId} />
          </div>
        </div>
      </aside>

      {documentId ? null : (
        <fieldset className="mx-0 flex w-17 min-w-0 shrink-0 flex-col gap-1 border-0 border-l border-solid border-border bg-surface p-2">
          <legend className="sr-only">Inspector</legend>
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              className={clsx(
                'sg-focus-ring flex h-13 flex-col items-center justify-center gap-1 rounded-md text-xs font-medium transition-colors',
                tab === id
                  ? 'bg-fill text-primary'
                  : 'text-muted hover:bg-foreground/[0.05] hover:text-foreground'
              )}
              onClick={() => setTab(id)}
            >
              <Icon name={icon} className="size-5" />
              {label}
            </button>
          ))}
        </fieldset>
      )}
    </div>
  );
}
