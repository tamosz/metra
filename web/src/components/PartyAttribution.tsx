import { type PartyMemberResult } from '@metra/engine';
import { getClassDisplayName } from '../data/bundle.js';
import { getClassColor, getClassColorWithOpacity } from '../utils/class-colors.js';
import { formatDps } from '../utils/format.js';

export function PartyAttributionTable({
  members,
  onSelectMember,
  selectedMemberIndex,
  slotValueHeader = 'Slot Value',
}: {
  members: PartyMemberResult[];
  onSelectMember?: (index: number | null) => void;
  selectedMemberIndex?: number | null;
  slotValueHeader?: string;
}) {
  const sorted = members
    .map((member, originalIndex) => ({ member, originalIndex }))
    .sort((a, b) => (b.member.dps + b.member.buffContribution) - (a.member.dps + a.member.buffContribution));

  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-border-default text-[10px] uppercase tracking-widest text-text-dim">
          <th className="pb-1.5 text-left font-medium">Class</th>
          <th className="pb-1.5 text-right font-medium">Own DPS</th>
          <th className="pb-1.5 text-right font-medium">Buff Value</th>
          <th className="pb-1.5 text-right font-medium">{slotValueHeader}</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(({ member, originalIndex }) => {
          const displayName = getClassDisplayName(member.className);
          const color = getClassColor(displayName);
          const isSelected = selectedMemberIndex === originalIndex;
          const slotValue = member.dps + member.buffContribution;
          return (
            <tr
              key={originalIndex}
              onClick={onSelectMember ? () => onSelectMember(isSelected ? null : originalIndex) : undefined}
              className={`border-b border-border-default last:border-0 ${
                onSelectMember ? 'cursor-pointer transition-colors hover:brightness-125' : ''
              }`}
              style={{
                backgroundColor: isSelected ? getClassColorWithOpacity(displayName, 0.12) : undefined,
              }}
            >
              <td className="py-1.5">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-text-primary">{displayName}</span>
              </td>
              <td className="py-1.5 text-right tabular-nums text-text-secondary">{formatDps(member.dps)}</td>
              <td className="py-1.5 text-right tabular-nums">
                {member.buffContribution > 0 ? (
                  <span style={{ color: 'rgb(34, 197, 94)' }}>+{formatDps(member.buffContribution)}</span>
                ) : (
                  <span className="text-text-dim">—</span>
                )}
              </td>
              <td className="py-1.5 text-right tabular-nums font-medium text-text-bright">{formatDps(slotValue)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

interface PartyAttributionProps {
  members: PartyMemberResult[];
  onSelectMember: (index: number | null) => void;
  selectedMemberIndex: number | null;
}

export function PartyAttribution({ members, onSelectMember, selectedMemberIndex }: PartyAttributionProps) {
  const totalDps = members.reduce((sum, m) => sum + m.dps, 0);

  return (
    <div className="mt-4">
      <div className="mb-2 text-[11px] uppercase tracking-widest text-text-dim">DPS Attribution</div>
      {totalDps > 0 && (
        <div className="mb-3 flex h-5 w-full overflow-hidden rounded">
          {members.map((member, i) => {
            const displayName = getClassDisplayName(member.className);
            return (
              <div
                key={i}
                title={`${displayName}: ${formatDps(member.dps)} DPS`}
                style={{ width: `${(member.dps / totalDps) * 100}%`, backgroundColor: getClassColor(displayName) }}
              />
            );
          })}
        </div>
      )}
      <PartyAttributionTable
        members={members}
        onSelectMember={onSelectMember}
        selectedMemberIndex={selectedMemberIndex}
        slotValueHeader="Total Slot Value"
      />
    </div>
  );
}
