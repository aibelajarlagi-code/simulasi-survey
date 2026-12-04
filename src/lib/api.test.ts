// Unduhan CSV per bagian: digabung di browser dengan satu header.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadCsvParts, setToken } from './api';

afterEach(() => vi.unstubAllGlobals());

const BOM = String.fromCharCode(0xfeff);

describe('downloadCsvParts', () => {
  it('menggabungkan bagian CSV, header sekali, BOM di depan', async () => {
    setToken('tok');
    const parts: Record<string, string> = {
      '/api/a': `${BOM}tim,nilai\nTim 1,1\n`,
      '/api/b': `${BOM}tim,nilai\nTim 2,2\n`,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => new Response(parts[url], { status: 200 })),
    );
    let saved: Blob | null = null;
    vi.stubGlobal('URL', { ...URL, createObjectURL: (b: Blob) => ((saved = b), 'blob:x'), revokeObjectURL: () => {} });
    await downloadCsvParts(['/a', '/b'], 'data.csv');
    const bytes = new Uint8Array(await saved!.arrayBuffer());
    // UTF-8 BOM so Excel reads the file as UTF-8 (Blob.text() would drop it when decoding).
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes)).toBe('tim,nilai\nTim 1,1\nTim 2,2\n');
  });
});
