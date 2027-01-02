import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { ask } from '@tauri-apps/plugin-dialog';
import type { IntegrationProvider } from '@xcreener/integrations-core';
import { INTEGRATION_LABELS, isEnterpriseIntegrationProvider } from '@xcreener/integrations-core';
import { Button, Label, Select } from '@xcreener/ui';
import { useCallback, useRef, useState } from 'react';
import { captureExportCompleted } from '@/integrations/posthog/events';
import { isCloudConfigured } from '@/modules/cloud/config';
import { useCloudAuthStore } from '@/modules/cloud/store';
import { revokeShare, uploadShare } from '@/modules/cloud/uploadShare';
import { useEditorStore } from '@/modules/editor/store';
import { SendToIntegrationDialog } from '@/modules/integrations/components/SendToIntegrationDialog';
import { useIntegrationsStore } from '@/modules/integrations/store';
import { hasEnterpriseIntegrationsAccess } from '@/modules/licensing/premiumAccess';
import { SliderField } from '@/shared/components/SliderField';
import { useDismiss } from '@/shared/hooks/useDismiss';
import { THIS_DEVICE } from '@/shared/lib/platform';
import { useExportRender } from '../hooks/useExportRender';
import { useExportStore } from '../store';
import { copyExportToClipboard } from '../utils/copyExport';
import { EXPORT_FORMATS, type ExportFormat, formatLabel } from '../utils/formats';
import { saveExportBlob } from '../utils/saveExport';
import { SharePopover } from './SharePopover';

export function ExportBar() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const captureId = useEditorStore((s) => s.captureId);
  const format = useExportStore((s) => s.format);
  const quality = useExportStore((s) => s.quality);
  const shareExpiry = useExportStore((s) => s.shareExpiry);
  const isExporting = useExportStore((s) => s.isExporting);
  const lastMessage = useExportStore((s) => s.lastMessage);
  const setFormat = useExportStore((s) => s.setFormat);
  const setQuality = useExportStore((s) => s.setQuality);
  const setShareExpiry = useExportStore((s) => s.setShareExpiry);
  const setIsExporting = useExportStore((s) => s.setIsExporting);
  const lastShareToken = useExportStore((s) => s.shareTokens[captureId]);
  const setShareToken = useExportStore((s) => s.setShareToken);
  const markShared = useExportStore((s) => s.markShared);
  const setLastMessage = useExportStore((s) => s.setLastMessage);
  const isAuthenticated = useCloudAuthStore((s) => s.isAuthenticated);
  const cloudConfigured = isCloudConfigured();
  const connections = useIntegrationsStore((s) => s.connections);
  const [shareOpen, setShareOpen] = useState(false);
  const shareRef = useRef<HTMLDivElement>(null);
  const closeShare = useCallback(() => setShareOpen(false), []);
  useDismiss(shareRef, shareOpen, closeShare);

  const { exportImage } = useExportRender();
  const dragBlobRef = useRef<Blob | null>(null);
  const [dragReady, setDragReady] = useState(false);
  const [sendProvider, setSendProvider] = useState<IntegrationProvider | null>(null);
  const [pendingSendBlob, setPendingSendBlob] = useState<Blob | null>(null);
  const [pendingSendFormat, setPendingSendFormat] = useState<ExportFormat>('png');

  const runExport = useCallback(
    async (action: 'save' | 'copy' | 'drag' | 'share' | 'send', provider?: IntegrationProvider) => {
      if (!screenshot || isExporting) {
        return;
      }

      if (
        action === 'send' &&
        provider &&
        isEnterpriseIntegrationProvider(provider) &&
        !hasEnterpriseIntegrationsAccess()
      ) {
        setLastMessage('Jira, Confluence, and Teams require Team Pro.');
        return;
      }

      setIsExporting(true);
      setLastMessage(null);

      try {
        if (action === 'copy') {
          const { size, durationMs } = await copyExportToClipboard(exportImage, 'png');
          captureExportCompleted({ format: 'png', file_size: size, duration_ms: durationMs });
          setLastMessage('Copied to clipboard');
          return;
        }

        const result = await exportImage(format, quality);
        captureExportCompleted({
          format: result.format,
          file_size: result.blob.size,
          duration_ms: result.durationMs,
        });

        const compressionMessage =
          result.compressionPercent && result.compressionPercent > 0
            ? ` · −${result.compressionPercent}%`
            : '';

        if (action === 'save') {
          const path = await saveExportBlob(result.blob, format);
          setLastMessage(path ? `Saved to ${path}${compressionMessage}` : 'Export cancelled');
          return;
        }

        if (action === 'share') {
          if (!isAuthenticated) {
            setLastMessage('Sign in to Xcreener cloud in Settings before sharing');
            return;
          }

          const confirmed = await ask(
            'Upload this capture to Xcreener cloud and create a shareable link?',
            {
              title: 'Share to cloud',
              kind: 'info',
              okLabel: 'Upload',
              cancelLabel: 'Cancel',
            }
          );

          if (!confirmed) {
            setLastMessage('Cloud upload cancelled');
            return;
          }

          const share = await uploadShare(result.blob, shareExpiry, `xcreener-export.${format}`);
          markShared(captureId);
          setShareToken(captureId, share.token);
          await writeText(share.url);
          setLastMessage(`Share link copied · ${share.url}${compressionMessage}`);
          return;
        }

        if (action === 'send') {
          if (!provider) {
            return;
          }

          const confirmed = await ask(
            `Send this capture to ${INTEGRATION_LABELS[provider]}? The image leaves this device only for this upload.`,
            {
              title: `Send to ${INTEGRATION_LABELS[provider]}`,
              kind: 'info',
              okLabel: 'Continue',
              cancelLabel: 'Cancel',
            }
          );

          if (!confirmed) {
            setLastMessage('Send cancelled');
            return;
          }

          setPendingSendBlob(result.blob);
          setPendingSendFormat(format);
          setSendProvider(provider);
          setLastMessage(`Choose a ${INTEGRATION_LABELS[provider]} destination…`);
          return;
        }

        dragBlobRef.current = result.blob;
        setDragReady(true);
        setLastMessage(`Drag the handle to another app${compressionMessage}`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setLastMessage(message);
      } finally {
        setIsExporting(false);
      }
    },
    [
      captureId,
      exportImage,
      format,
      isAuthenticated,
      isExporting,
      markShared,
      quality,
      screenshot,
      setIsExporting,
      setLastMessage,
      setShareToken,
      shareExpiry,
    ]
  );

  const handleDragStart = useCallback(
    (event: React.DragEvent<HTMLElement>) => {
      if (!dragBlobRef.current) {
        event.preventDefault();
        return;
      }

      const file = new File([dragBlobRef.current], `xcreener-export.${format}`, {
        type: dragBlobRef.current.type,
      });
      event.dataTransfer.setData('text/uri-list', URL.createObjectURL(file));
      event.dataTransfer.items.add(file);
      event.dataTransfer.effectAllowed = 'copy';
    },
    [format]
  );

  if (!screenshot) {
    return null;
  }

  return (
    <div className="space-y-3" data-testid="export-bar">
      <div className="flex gap-2">
        <Button
          type="button"
          className="h-9! flex-1 text-[13px]"
          onClick={() => runExport('save')}
          disabled={isExporting}
          data-testid="export-save-button"
        >
          {isExporting ? 'Exporting…' : 'Save'}
        </Button>
        <Label htmlFor="export-format" className="sr-only">
          Format
        </Label>
        <div className="w-[86px] shrink-0">
          <Select
            id="export-format"
            className="h-9!"
            value={format}
            onChange={(event) => setFormat(event.target.value as ExportFormat)}
            data-testid="export-format-select"
          >
            {EXPORT_FORMATS.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {format !== 'png' ? (
        <SliderField
          label="Quality"
          readout={`${quality}%`}
          value={quality}
          min={50}
          max={100}
          onChange={setQuality}
        />
      ) : null}

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="flex-1 text-[13px]"
          onClick={() => runExport('copy')}
          disabled={isExporting}
          data-testid="export-copy-button"
        >
          Copy
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="flex-1 text-[13px]"
          onClick={() => runExport('drag')}
          disabled={isExporting}
          data-testid="export-drag-button"
        >
          Drag out
        </Button>
        {cloudConfigured ? (
          <div ref={shareRef} className="flex-1">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="w-full text-[13px]"
              aria-expanded={shareOpen}
              aria-haspopup="dialog"
              onClick={() => setShareOpen((value) => !value)}
              data-testid="export-share-toggle"
            >
              Share
            </Button>
            {shareOpen ? (
              <SharePopover
                expiry={shareExpiry}
                onExpiryChange={setShareExpiry}
                busy={isExporting}
                isAuthenticated={isAuthenticated}
                connections={connections}
                onShare={() => void runExport('share')}
                onSend={(provider) => {
                  closeShare();
                  void runExport('send', provider);
                }}
                onClose={closeShare}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      {dragReady && dragBlobRef.current ? (
        <button
          type="button"
          draggable
          onDragStart={handleDragStart}
          className="sg-focus-ring flex w-full cursor-grab items-center justify-center rounded-md border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs text-foreground active:cursor-grabbing"
          data-testid="export-drag-handle"
        >
          Drag this image into Slack, Mail, Finder…
        </button>
      ) : null}

      <p
        className="text-[13px] break-words text-muted"
        role="status"
        data-testid="export-status-message"
      >
        {lastMessage ?? `Your edits stay on ${THIS_DEVICE} until you share.`}
      </p>

      {lastShareToken ? (
        <Button
          variant="ghost"
          size="sm"
          data-testid="revoke-last-share"
          onClick={() => {
            void revokeShare(lastShareToken)
              .then(() => {
                setShareToken(captureId, undefined);
                setLastMessage('Share link revoked');
              })
              .catch((error) =>
                setLastMessage(error instanceof Error ? error.message : String(error))
              );
          }}
        >
          Revoke last link
        </Button>
      ) : null}

      {sendProvider && pendingSendBlob ? (
        <SendToIntegrationDialog
          provider={sendProvider}
          exportBlob={pendingSendBlob}
          filename={`xcreener-export.${pendingSendFormat}`}
          mimeType={pendingSendBlob.type || 'image/png'}
          onClose={() => {
            setSendProvider(null);
            setPendingSendBlob(null);
          }}
          onSent={async (message, url) => {
            markShared(captureId);
            if (url) {
              await writeText(url);
              setLastMessage(`${message} · link copied`);
              return;
            }
            setLastMessage(message);
          }}
        />
      ) : null}
    </div>
  );
}
