import { clsx } from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { CollabMenu } from '@/modules/collab/components/CollabMenu';
import { CommentPins } from '@/modules/collab/components/CommentPins';
import { RemoteCursorsOverlay } from '@/modules/collab/components/RemoteCursorsOverlay';
import { useCollabPointerPresence } from '@/modules/collab/hooks/useCollabSession';
import { useCollabStore } from '@/modules/collab/store';
import { useWhereabouts } from '@/modules/export/hooks/useWhereabouts';
import { usePremiumAccess } from '@/modules/licensing/premiumAccess';
import { RedactionOverlay } from '@/modules/redaction/components/RedactionOverlay';
import { useSettingsStore } from '@/modules/settings/store';
import { loadWatermarkLogoImage, watermarkFromSettings } from '@/modules/settings/watermark';
import { TextLayer } from '@/modules/text-extraction/components/TextLayer';
import { THIS_DEVICE } from '@/shared/lib/platform';
import { computeLayout } from '../engine/computeLayout';
import { fitPreviewSize } from '../engine/fitPreviewSize';
import { getPresetById, getPresetLabel } from '../engine/presets';
import {
  type TextEditRequest,
  useAnnotationInteraction,
  useScreenshotTransformEnabled,
} from '../hooks/useAnnotationInteraction';
import { useBeautifyRender } from '../hooks/useBeautifyRender';
import { useEditorShortcuts } from '../hooks/useEditorShortcuts';
import { useViewZoomShortcuts } from '../hooks/useViewZoomShortcuts';
import { selectScene, useEditorStore } from '../store';
import type { RenderInput } from '../types';
import { TextEditorOverlay } from './TextEditorOverlay';
import { ZoomMenu } from './ZoomMenu';

/** Stage padding (p-8) around the preview, subtracted from the measured stage size. */
const STAGE_PADDING = 64;

const WHEREABOUTS = {
  shared: 'Shared',
  backup: 'Cloud backup on',
  local: `Editing on ${THIS_DEVICE}`,
};

export function Canvas() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const padding = useEditorStore((s) => s.padding);
  const background = useEditorStore((s) => s.background);
  const borderRadius = useEditorStore((s) => s.borderRadius);
  const shadow = useEditorStore((s) => s.shadow);
  const scene = useEditorStore(useShallow(selectScene));
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId);
  const transform = useEditorStore((s) => s.transform);
  const viewZoom = useEditorStore((s) => s.viewZoom);
  const customPresets = useEditorStore((s) => s.customPresets);
  const annotations = useEditorStore((s) => s.annotations);
  const selectedAnnotationId = useEditorStore((s) => s.selectedAnnotationId);
  const activeTool = useEditorStore((s) => s.activeTool);
  const watermarkSettings = useSettingsStore(
    useShallow((s) => ({
      watermarkEnabled: s.watermarkEnabled,
      watermarkDisplayName: s.watermarkDisplayName,
      watermarkUrl: s.watermarkUrl,
      watermarkLogoPath: s.watermarkLogoPath,
      watermarkPosition: s.watermarkPosition,
      watermarkOpacity: s.watermarkOpacity,
      useTeamBrandKit: s.useTeamBrandKit,
    }))
  );

  const premium = usePremiumAccess();
  const [watermarkLogo, setWatermarkLogo] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    const config = watermarkFromSettings(watermarkSettings, premium);
    if (!config.enabled || !config.logoPath) {
      setWatermarkLogo(null);
      return;
    }

    let cancelled = false;
    void loadWatermarkLogoImage(config.logoPath)
      .then((image) => {
        if (!cancelled) {
          setWatermarkLogo(image);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWatermarkLogo(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [watermarkSettings, premium]);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [textEditRequest, setTextEditRequest] = useState<TextEditRequest | null>(null);
  const live = useCollabStore((s) => s.documentId !== null);
  const whereabouts = useWhereabouts();
  const participantCount = useCollabStore((s) => s.participants.length);
  const commentMode = useCollabStore((s) => s.commentMode);
  const setPendingAnchor = useCollabStore((s) => s.setPendingAnchor);

  const frame = useMemo(
    () => (screenshot ? getPresetById(selectedPresetId, customPresets) : null),
    [screenshot, selectedPresetId, customPresets]
  );

  const renderInput = useMemo<RenderInput | null>(() => {
    if (!screenshot) {
      return null;
    }

    return {
      screenshot,
      background,
      padding,
      borderRadius,
      shadow,
      ...scene,
      frame,
      transform,
      annotations,
      selectedAnnotationId,
      watermark: watermarkFromSettings(watermarkSettings, premium),
      watermarkLogo,
    };
  }, [
    screenshot,
    background,
    padding,
    borderRadius,
    shadow,
    scene,
    frame,
    transform,
    annotations,
    selectedAnnotationId,
    watermarkSettings,
    premium,
    watermarkLogo,
  ]);

  const layout = useMemo(() => (renderInput ? computeLayout(renderInput) : null), [renderInput]);

  const displaySize = useMemo(() => {
    if (!layout || containerSize.width <= 0 || containerSize.height <= 0) {
      return { width: 0, height: 0 };
    }

    if (viewZoom !== null) {
      return {
        width: Math.round(layout.canvasWidth * viewZoom),
        height: Math.round(layout.canvasHeight * viewZoom),
      };
    }

    const fitted = fitPreviewSize(
      layout.canvasWidth,
      layout.canvasHeight,
      containerSize.width,
      containerSize.height
    );
    // Never zoom past actual size, so a canvas that grows (padding, inset) keeps the same
    // zoom while it still fits the stage instead of shrinking the content.
    if (fitted.width > layout.canvasWidth) {
      return { width: Math.round(layout.canvasWidth), height: Math.round(layout.canvasHeight) };
    }
    return fitted;
  }, [layout, containerSize, viewZoom]);

  const displayScale = useMemo(() => {
    if (!layout || displaySize.width <= 0) {
      return 1;
    }
    return displaySize.width / layout.canvasWidth;
  }, [displaySize.width, layout]);

  useCollabPointerPresence(
    canvasRef,
    layout?.canvasWidth ?? 0,
    layout?.canvasHeight ?? 0,
    displayScale
  );

  const handleCanvasClick = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (!commentMode || !layout) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - rect.left) / displayScale / layout.canvasWidth;
      const y = (event.clientY - rect.top) / displayScale / layout.canvasHeight;
      setPendingAnchor({ x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) });
    },
    [commentMode, displayScale, layout, setPendingAnchor]
  );

  const handleTextEdit = useCallback((request: TextEditRequest) => {
    setTextEditRequest(request);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      setContainerSize({
        width: Math.max(0, Math.floor(rect.width) - STAGE_PADDING),
        height: Math.max(0, Math.floor(rect.height) - STAGE_PADDING),
      });
    };

    updateSize();

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  const canvasMounted = displaySize.width > 0;

  useBeautifyRender(canvasRef, renderInput, displaySize.width);
  useScreenshotTransformEnabled(canvasRef, canvasMounted && activeTool === 'move');
  useAnnotationInteraction({
    canvasRef,
    layoutWidth: layout?.canvasWidth ?? 0,
    layoutHeight: layout?.canvasHeight ?? 0,
    onTextEdit: handleTextEdit,
    enabled: canvasMounted,
  });
  useEditorShortcuts();
  useViewZoomShortcuts(displayScale);

  const exportLabel = layout
    ? `${Math.round(layout.canvasWidth)} × ${Math.round(layout.canvasHeight)}`
    : null;

  const presetLabel = frame ? getPresetLabel(frame) : 'Auto';

  return (
    <section className="flex h-full min-h-0 w-full flex-col" aria-label="Export preview">
      <div
        ref={containerRef}
        className="app-stage flex min-h-0 flex-1 overflow-auto p-8"
        data-testid="canvas-preview-stage"
      >
        {screenshot && layout && displaySize.width > 0 ? (
          <div
            className="relative m-auto shrink-0 overflow-hidden shadow-[0_8px_30px_rgb(0_0_0/0.22)] ring-1 ring-black/10"
            style={{
              width: displaySize.width,
              height: displaySize.height,
              aspectRatio: `${layout.canvasWidth} / ${layout.canvasHeight}`,
            }}
            data-testid="canvas-export-frame"
          >
            <canvas
              ref={canvasRef}
              data-testid="editor-canvas"
              className="block h-full w-full touch-none"
              onClick={handleCanvasClick}
            />
            <RemoteCursorsOverlay
              layoutWidth={layout.canvasWidth}
              layoutHeight={layout.canvasHeight}
              displayScale={displayScale}
            />
            <CommentPins />
            <TextEditorOverlay
              request={textEditRequest}
              displayScale={displayScale}
              onClose={() => setTextEditRequest(null)}
            />
            <RedactionOverlay displayScale={displayScale} />
            <TextLayer displayScale={displayScale} />
          </div>
        ) : (
          <p className="m-auto text-sm text-muted">Preparing preview…</p>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-background px-3 py-1 text-[13px]">
        <div className="flex min-w-0 items-center gap-2">
          <p
            className={clsx(
              'shrink-0 rounded-sm px-2 py-0.5 font-medium',
              live || whereabouts !== 'local'
                ? 'bg-out-soft text-out-ink'
                : 'bg-fill text-foreground'
            )}
          >
            {live
              ? `Live session${
                  participantCount > 0
                    ? ` · ${participantCount} ${participantCount === 1 ? 'person' : 'people'}`
                    : ''
                }`
              : WHEREABOUTS[whereabouts]}
          </p>
          <CollabMenu />
        </div>
        {layout ? (
          <div className="flex shrink-0 items-center gap-3">
            <p
              className={clsx('text-muted tabular-nums', live && 'hidden')}
              data-testid="canvas-export-meta"
            >
              {presetLabel} · {exportLabel}
            </p>
            <ZoomMenu scale={displayScale} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
