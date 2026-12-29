import { discoveredData, getClassDisplayName } from '../data/bundle.js';
import { getClassColor, VARIANT_CLASSES } from '../utils/class-colors.js';

interface PartyRosterProps {
  onAddMember: (className: string) => void;
}

export function PartyRoster({ onAddMember }: PartyRosterProps) {
  const { classNames } = discoveredData;

  return (
    <div className="flex w-full flex-shrink-0 flex-col border-b border-border-default pb-3 md:w-[172px] md:border-b-0 md:border-r md:pb-0 md:pr-3">
      <div className="mb-2 text-[11px] uppercase tracking-widest text-text-dim">
        Class Roster
      </div>
      <div className="flex flex-wrap gap-1.5 md:flex-col">
        {classNames.filter((slug) => !VARIANT_CLASSES.has(getClassDisplayName(slug))).map((slug) => {
          const displayName = getClassDisplayName(slug);
          const color = getClassColor(displayName);
          return (
            <button
              key={slug}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', slug)}
              onClick={() => onAddMember(slug)}
              className="cursor-grab rounded border-none px-2 py-1.5 text-left text-xs font-medium text-text-primary transition-colors hover:brightness-125"
              style={{ backgroundColor: `${color}15` }}
            >
              <span className="mr-1.5 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />
              {displayName}
            </button>
          );
        })}
      </div>
    </div>
  );
}
