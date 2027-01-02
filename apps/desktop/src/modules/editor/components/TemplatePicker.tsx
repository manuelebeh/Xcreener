import { useMemo } from 'react';
import { PickerDialog } from '@/shared/components/PickerDialog';
import { getPresetById } from '../engine/presets';
import { TEMPLATES, type Template, templateTexts } from '../engine/templates';
import { useEditorStore } from '../store';
import { DEFAULT_SHADOW, type RenderInput } from '../types';
import { ThumbnailChoice } from './SceneThumbnail';

/** The template applied to a capture, as the thumbnails draw it. */
export function templateInput(template: Template, screenshot: ImageBitmap): RenderInput {
  const frame = getPresetById(template.presetId);
  return {
    screenshot,
    background: template.background,
    padding: template.padding,
    borderRadius: template.borderRadius,
    shadow: DEFAULT_SHADOW,
    glassBorder: { enabled: false, thickness: 0 },
    mockup: { style: template.mockup, url: '' },
    backgroundPattern: template.pattern,
    alignment: template.alignment,
    frame,
    transform: { scale: template.size, offsetX: 0, offsetY: 0 },
    annotations: frame ? templateTexts(template, frame) : [],
    selectedAnnotationId: null,
  };
}

function TemplateGrid({ onPick }: { onPick: () => void }) {
  const screenshot = useEditorStore((s) => s.screenshot);
  const applyTemplate = useEditorStore((s) => s.applyTemplate);

  const choices = useMemo(
    () =>
      screenshot
        ? TEMPLATES.map((template) => ({ template, input: templateInput(template, screenshot) }))
        : [],
    [screenshot]
  );

  return (
    <div className="grid grid-cols-3 gap-3">
      {choices.map(({ template, input }) => (
        <ThumbnailChoice
          key={template.id}
          label={template.name}
          selected={false}
          input={input}
          onClick={() => {
            applyTemplate(template);
            onPick();
          }}
        />
      ))}
    </div>
  );
}

export function TemplatePicker() {
  return (
    <PickerDialog label="Template" value="Browse" testId="template-picker">
      {(close) => <TemplateGrid onPick={close} />}
    </PickerDialog>
  );
}
