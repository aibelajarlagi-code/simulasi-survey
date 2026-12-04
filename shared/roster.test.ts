import { describe, expect, it } from 'vitest';
import { assignTeams, isBlocking, normalizeRole, parseCsv, readRoster, TEAM_SHAPE, type RosterRow } from './roster';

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
    expect(parseCsv('nama\tperan\nAni\tQC\n\n')).toEqual([
      ['nama', 'peran'],
      ['Ani', 'QC'],
    ]);
  });

  it('mengenali sebutan peran', () => {
    expect(normalizeRole('Supervisor')).toBe('pm_supervisor');
    expect(normalizeRole(' PM ')).toBe('pm_supervisor');
    expect(normalizeRole('Enumerator')).toBe('enumerator');
    expect(normalizeRole('Data Entry')).toBe('data_entry');
    expect(normalizeRole('QC Officer')).toBe('qc_officer');
    expect(normalizeRole('Fasilitator')).toBeNull();
  });

  it('melaporkan baris bermasalah dengan nomor barisnya', () => {
    const r = readRoster(
      'Nama,Mitra,Peran,Tim\nAni,M1,QC,\n,M1,QC,\nBudi,M2,Kasir,\nCici,M3,PM,Tim 2\nAni,M1,QC,\nDedi,M1,QC,x',
    );
    expect(r.rows.map((x) => [x.name, x.role, x.team])).toEqual([
      ['Ani', 'qc_officer', null],
      ['Cici', 'pm_supervisor', 2],
    ]);
    expect(r.issues.map((i) => [i.line, i.code])).toEqual([
      [3, 'missing_name'],
      [4, 'bad_role'],
      [6, 'duplicate'],
      [7, 'bad_team'],
    ]);
    expect(readRoster('a,b\n1,2').issues[0].code).toBe('no_header');
  });
});

const roster = (teams: number, partners: string[]): RosterRow[] => {
  const rows: RosterRow[] = [];
  let line = 2;
  let p = 0;
  for (const [role, k] of Object.entries(TEAM_SHAPE))
    for (let i = 0; i < teams * k; i++)
      rows.push({
        line: line++,
        name: `${role}-${i}`,
        partner: partners[p++ % partners.length],
        role: role as RosterRow['role'],
        team: null,
      });
  return rows;
};

describe('pembagian tim', () => {
  it('14 tim berisi 1 supervisor, 2 enumerator, 1 data entry, 1 QC', () => {
    const { teams, issues } = assignTeams(roster(14, ['A', 'B', 'C', 'D', 'E', 'F']));
    expect(issues).toEqual([]);
    expect(teams).toHaveLength(14);
    for (const t of teams)
      expect(t.map((m) => m.role)).toEqual(['pm_supervisor', 'enumerator', 'enumerator', 'data_entry', 'qc_officer']);
  });

  it('seimbang antar mitra: tidak ada dua orang dari mitra yang sama bila mitra cukup', () => {
    const { teams } = assignTeams(roster(14, ['A', 'B', 'C', 'D', 'E', 'F']));
    for (const t of teams) expect(new Set(t.map((m) => m.partner)).size).toBe(5);
  });

  it('nomor tim dari CSV dipertahankan, sisanya mengisi slot kosong', () => {
    const rows = roster(2, ['A', 'B', 'C']);
    rows[0].team = 2; // first supervisor goes to team 2
    const { teams, issues } = assignTeams(rows);
    expect(issues).toEqual([]);
    expect(teams[1][0].name).toBe('pm_supervisor-0');
    expect(teams[0][0].name).toBe('pm_supervisor-1');
  });

  it('kelebihan peran memblokir impor; kekurangan hanya peringatan', () => {
    const extra = [...roster(1, ['A']), { line: 99, name: 'X', partner: 'A', role: 'qc_officer' as const, team: null }];
    const a = assignTeams(extra);
    expect(a.issues.map((i) => i.code)).toEqual(['too_many']);
    expect(a.issues.some(isBlocking)).toBe(true);
    const short = roster(1, ['A']).filter((r) => r.role !== 'data_entry');
    const b = assignTeams(short);
    expect(b.issues).toEqual([{ code: 'short', params: { team: 1, role: 'data_entry', missing: 1 } }]);
    expect(b.issues.some(isBlocking)).toBe(false);
    const full = roster(1, ['A']).map((r) => ({ ...r, team: 1 }));
    full.push({ line: 50, name: 'Y', partner: 'B', role: 'pm_supervisor', team: 1 });
    expect(assignTeams(full).issues.map((i) => i.code)).toEqual(['team_full']);
  });
});
