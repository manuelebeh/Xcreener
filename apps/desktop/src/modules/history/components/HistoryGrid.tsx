import type { StoredCapture } from '@/db/captures';
import { groupByDay } from '../utils/format';
import { HistoryCard } from './HistoryCard';

interface HistoryGridProps {
  captures: StoredCapture[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

export function HistoryGrid({ captures, selectedId, onSelect, onOpen }: HistoryGridProps) {
  return (
    <div className="space-y-5" data-testid="history-grid">
      {groupByDay(captures).map((group) => (
        <section key={group.label} className="space-y-3">
          <h2 className="text-sm font-bold text-foreground">{group.label}</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(208px,1fr))] gap-4">
            {group.items.map((capture) => (
              <HistoryCard
                key={capture.id}
                capture={capture}
                isSelected={selectedId === capture.id}
                onSelect={() => onSelect(capture.id)}
                onOpen={() => onOpen(capture.id)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
