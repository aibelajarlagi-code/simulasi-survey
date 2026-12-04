// Fase 9: banner status koneksi.
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { id } from '../i18n/id';
import ConnectionBanner from './ConnectionBanner';

afterEach(() => vi.restoreAllMocks());

describe('ConnectionBanner', () => {
  it('muncul saat perangkat offline dan hilang saat tersambung lagi', () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    render(<ConnectionBanner />);
    expect(screen.queryByText(id.connection.offline)).toBeNull();
    online.mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event('offline')));
    expect(screen.getByText(id.connection.offline)).toBeTruthy();
    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    expect(screen.queryByText(id.connection.offline)).toBeNull();
  });
});
