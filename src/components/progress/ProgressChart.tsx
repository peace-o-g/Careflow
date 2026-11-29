import React, { useMemo } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import type { ProgressEntry } from '../../types';

function parseNumeric(value: string): number | null {
  const match = value.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

export default function ProgressChart({ entries, parameter }: { entries: ProgressEntry[]; parameter: string }) {
  const data = useMemo(
    () =>
      [...entries]
        .filter((e) => e.parameter === parameter)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .map((e) => ({
          date: new Date(e.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
          value: parseNumeric(e.value),
          raw: e.value,
        }))
        .filter((d) => d.value !== null),
    [entries, parameter]
  );

  if (data.length === 0) {
    return <p className="text-sm text-ink-500">No {parameter.toLowerCase()} entries yet for this patient.</p>;
  }

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: -20, right: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#EAF0F0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5C7176' }} />
          <YAxis tick={{ fontSize: 11, fill: '#5C7176' }} />
          <Tooltip
            contentStyle={{ borderRadius: 8, borderColor: '#DEE7E8', fontSize: 12 }}
            formatter={(_: number, __: string, item) => [item.payload.raw, parameter]}
          />
          <Line isAnimationActive={false} type="monotone" dataKey="value" stroke="#12808C" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
