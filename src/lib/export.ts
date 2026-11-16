export type RangePreset = 'today' | '7d' | '30d' | 'all' | 'custom';

export interface DateRange {
  start: Date;
  end: Date;
}

export function presetRange(preset: RangePreset, custom?: { from: string; to: string }): DateRange {
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  if (preset === 'today') {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (preset === '7d') {
    const start = new Date();
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (preset === '30d') {
    const start = new Date();
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (preset === 'custom' && custom) {
    const start = new Date(custom.from);
    start.setHours(0, 0, 0, 0);
    const cEnd = new Date(custom.to);
    cEnd.setHours(23, 59, 59, 999);
    return { start, end: cEnd };
  }
  const start = new Date(0);
  return { start, end };
}

export function downloadCSV(filename: string, rows: (string | number)[][]): void {
  if (rows.length === 0) return;
  const escape = (val: string | number): string => {
    const s = String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = rows.map((r) => r.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printReport(): void {
  window.print();
}
