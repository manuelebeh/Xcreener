import { beforeEach, expect, it, vi } from 'vitest';
import { useEditorStore } from '@/modules/editor/store';
import { useRedactionStore } from '../store';
import { maskWhenScanned } from './useAutoRedaction';
import { useRedactionScan } from './useRedactionScan';

const { detect } = vi.hoisted(() => ({ detect: vi.fn() }));
// The hook only memoizes: run it without a component.
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useCallback: (callback: unknown) => callback,
}));
vi.mock('@/tauri/commands', () => ({ detectSensitiveData: detect }));
vi.mock('@/integrations/posthog/events', () => ({ captureRedactionTriggered: vi.fn() }));
vi.mock('../utils/screenshotToPngBytes', () => ({ screenshotToPngBytes: vi.fn() }));

const bitmap = () => ({ width: 100, height: 100 }) as ImageBitmap;
const region = { kind: 'email', x: 1, y: 1, width: 10, height: 5 };

beforeEach(() => {
  useRedactionStore.getState().clear();
  useEditorStore.setState({ screenshot: bitmap() });
});

it('drops what it found when the capture was replaced during the scan', async () => {
  detect.mockImplementation(async () => {
    useEditorStore.setState({ screenshot: bitmap() });
    return [region];
  });
  expect(await useRedactionScan().scan()).toBe('stale');
  expect(useRedactionStore.getState().detections).toEqual([]);
});

it('keeps what it found otherwise', async () => {
  detect.mockResolvedValue([region]);
  expect(await useRedactionScan().scan()).toBe('done');
  expect(useRedactionStore.getState().detections).toHaveLength(1);
});

it('masks each item once when automatic masking is started again on the same capture', async () => {
  const finish: ((regions: unknown[]) => void)[] = [];
  detect.mockImplementation(() => new Promise((resolve) => finish.push(resolve)));
  useEditorStore.setState({ captureId: 7, annotations: [], history: { past: [], future: [] } });
  const { scan, maskAll } = useRedactionScan();

  const first = maskWhenScanned(7, scan, maskAll);
  await vi.waitFor(() => expect(finish).toHaveLength(1));
  // Left and came back before the first scan ended.
  const second = maskWhenScanned(7, scan, maskAll);
  await vi.waitFor(() => expect(finish).toHaveLength(2));
  for (const resolve of finish) {
    resolve([region]);
  }
  await Promise.all([first, second]);

  expect(useEditorStore.getState().annotations).toHaveLength(1);
});
