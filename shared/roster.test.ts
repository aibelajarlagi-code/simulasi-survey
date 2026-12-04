import { describe, expect, it } from 'vitest';
import { assignTeams, isBlocking, parseCsv, readRoster, TEAM_SIZE, type RosterRow } from './roster';

describe('CSV peserta', () => {
  it('membaca koma, titik koma, tab, dan kutip', () => {
    expect(parseCsv('nama,mitra\n"Sari, A.",Mitra A\n')).toEqual([
      ['nama', 'mitra'],
      ['Sari, A.', 'Mitra A'],
    ]);
    expect(parseCsv('﻿nama;mitra\r\nBudi;"Mitra ""B"""')).toEqual([
      ['nama', 'mitra'],
      ['Budi', 'Mitra "B"'],
    ]);
    expect(parseCsv('nama\tlembaga\nAni\tL1\n\n')).toEqual([
      ['nama', 'lembaga'],
      ['Ani', 'L1'],
    ]);
  });

  it('melaporkan baris bermasalah dengan nomor barisnya', () => {
    const r = readRoster('Nama,Lembaga,Tim\nAni,M1,\n,M1,\nCici,M3,Tim 2\nAni,M1,\nDedi,M1,x');
    expect(r.rows.map((x) => [x.name, x.partner, x.team])).toEqual([
      ['Ani', 'M1', null],
      ['Cici', 'M3', 2],
    ]);
    expect(r.issues.map((i) => [i.line, i.code])).toEqual([
      [3, 'missing_name'],
      [5, 'duplicate'],
      [6, 'bad_team'],
    ]);
    expect(readRoster('a,b\n1,2').issues[0].code).toBe('no_header');
  });

  it('kolom peran lama diabaikan', () => {
    const r = readRoster('nama,mitra,peran\nAni,M1,QC\nBudi,M2,Supervisor');
    expect(r.issues).toEqual([]);
    expect(r.rows).toHaveLength(2);
  });
});

const roster = (people: number, partners: string[]): RosterRow[] =>
  Array.from({ length: people }, (_, i) => ({
    line: i + 2,
    name: `orang-${i}`,
    partner: partners[i % partners.length],
    team: null,
  }));

describe('pembagian tim (triad)', () => {
  it('42 orang menjadi 14 tim bertiga', () => {
    const { teams, issues } = assignTeams(roster(42, ['A', 'B', 'C', 'D', 'E', 'F']));
    expect(issues).toEqual([]);
    expect(teams).toHaveLength(14);
    for (const t of teams) expect(t).toHaveLength(TEAM_SIZE);
  });

  it('seimbang antar mitra: tidak ada dua orang dari mitra yang sama bila mitra cukup', () => {
    const { teams } = assignTeams(roster(42, ['A', 'B', 'C', 'D', 'E', 'F']));
    for (const t of teams) expect(new Set(t.map((m) => m.partner)).size).toBe(3);
  });

  it('nomor tim dari CSV dipertahankan, sisanya mengisi slot kosong', () => {
    const rows = roster(6, ['A', 'B', 'C']);
    rows[0].team = 2;
    const { teams, issues } = assignTeams(rows);
    expect(issues).toEqual([]);
    expect(teams[1].map((m) => m.name)).toContain('orang-0');
    expect(teams[0].map((m) => m.name)).not.toContain('orang-0');
  });

  it('tim penuh memblokir impor; kekurangan orang hanya peringatan', () => {
    const full = roster(4, ['A']).map((r) => ({ ...r, team: 1 }));
    const a = assignTeams(full);
    expect(a.issues.map((i) => i.code)).toContain('team_full');
    expect(a.issues.some(isBlocking)).toBe(true);
    const b = assignTeams(roster(4, ['A', 'B']));
    // Four people are spread over two teams; how to handle a short triad is still an open decision.
    expect(b.issues).toEqual([
      { code: 'short', params: { team: 1, missing: 1 } },
      { code: 'short', params: { team: 2, missing: 1 } },
    ]);
    expect(b.issues.some(isBlocking)).toBe(false);
  });
});
