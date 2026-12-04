// Berkas CSV unduhan. BOM agar Excel membaca UTF-8; sel dikutip bila perlu.

const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n;\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function csvResponse(filename: string, header: string[], rows: unknown[][]): Response {
  const lines = [header.join(','), ...rows.map((r) => r.map(cell).join(','))];
  return new Response('﻿' + lines.join('\n') + '\n', {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename}"`,
    },
  });
}
