import { describe, expect, it } from 'vitest';
import { assignTeams, isBlocking, parseCsv, readRoster, type RosterRow, type SurveyCatalog } from './roster';

const SURVEYS: SurveyCatalog[] = [
  {
    key: 'sph',
    title: 'Survei Harga Properti',
    personas: ['r1', 'r2', 'r3', 'r4', 'r5'].map((k) => ({ key: k, name: `Persona ${k}` })),
  },
  {
    key: 'sk',
    title: 'Survei Konsumen',
    personas: [
      { key: 'r1', name: 'Bu Ani' },
      { key: 'r2', name: 'Pak Budi' },
    ],
  },
];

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

  it('membaca survei (kode atau judul), kelompok, dan persona', () => {
    const r = readRoster(
      'Nama;Lembaga;Survei;Kelompok;Persona 1;Persona 2\nAni;L1;SPH;Kelompok 2;r1;r4\nBudi;L2;Survei Konsumen;;Bu Ani;',
      SURVEYS,
    );
    expect(r.issues).toEqual([]);
    expect(r.rows).toEqual([
      { line: 2, name: 'Ani', partner: 'L1', survey: 'sph', team: 2, persona1: 'r1', persona2: 'r4' },
      { line: 3, name: 'Budi', partner: 'L2', survey: 'sk', team: null, persona1: 'Bu Ani', persona2: null },
    ]);
  });

  it('melaporkan baris bermasalah dengan nomor barisnya', () => {
    const r = readRoster(
      'Nama,Lembaga,Tim,Survei\nAni,M1,,\n,M1,,\nCici,M3,Tim 2,\nAni,M1,,\nDedi,M1,x,\nEka,M2,,XYZ',
      SURVEYS,
    );
    expect(r.rows.map((x) => [x.name, x.team])).toEqual([
      ['Ani', null],
      ['Cici', 2],
    ]);
    expect(r.issues.map((i) => [i.line, i.code])).toEqual([
      [3, 'missing_name'],
      [5, 'duplicate'],
      [6, 'bad_team'],
      [7, 'bad_survey'],
    ]);
    expect(readRoster('a,b\n1,2').issues[0].code).toBe('no_header');
    // The same name in two different groups is two people.
    expect(readRoster('Nama,Tim\nSari,1\nSari,6').rows).toHaveLength(2);
  });
});

const roster = (people: number, partners: string[], survey: string | null = null): RosterRow[] =>
  Array.from({ length: people }, (_, i) => ({
    line: i + 2,
    name: `orang-${i}`,
    partner: partners[i % partners.length],
    survey,
    team: null,
    persona1: null,
    persona2: null,
  }));

describe('pembagian kelompok', () => {
  it('42 orang menjadi 14 triad, seimbang antar lembaga', () => {
    const { teams, issues } = assignTeams(roster(42, ['A', 'B', 'C', 'D', 'E', 'F']));
    expect(issues).toEqual([]);
    expect(teams.map((t) => t.members.length)).toEqual(Array(14).fill(3));
    for (const t of teams) expect(new Set(t.members.map((m) => m.partner)).size).toBe(3);
    expect(teams[0].members.map((m) => m.seat)).toEqual([1, 2, 3]);
  });

  it('sisa satu atau dua orang membuat kelompok berempat', () => {
    expect(assignTeams(roster(10, ['A', 'B'])).teams.map((t) => t.members.length)).toEqual([4, 3, 3]);
    const eleven = assignTeams(roster(11, ['A', 'B']));
    expect(eleven.teams.map((t) => t.members.length).sort()).toEqual([3, 4, 4]);
    expect(eleven.issues).toEqual([]);
  });

  it('kelompok tidak mencampur survei; persona diisi otomatis bila kosong', () => {
    const rows = [...roster(3, ['A', 'B', 'C'], 'sph'), ...roster(4, ['A', 'B'], 'sk')].map((r, i) => ({
      ...r,
      line: i + 2,
      name: `p${i}`,
    }));
    rows[0].persona2 = 'Persona r5';
    const { teams, issues } = assignTeams(rows, SURVEYS);
    expect(issues).toEqual([]);
    expect(teams.map((t) => [t.survey, t.members.length])).toEqual([
      ['sph', 3],
      ['sk', 4],
    ]);
    expect(teams[0].personas).toEqual([
      { persona1: 'r1', persona2: 'r5' },
      { persona1: 'r2', persona2: 'r4' },
      { persona1: 'r3', persona2: 'r1' },
    ]);
    // Two personas for four people: the import still works, personas repeat.
    expect(teams[1].personas!.every((p) => ['r1', 'r2'].includes(p.persona1))).toBe(true);
  });

  it('nomor kelompok dari CSV dipertahankan, sisanya mengisi nomor kosong', () => {
    const rows = roster(6, ['A', 'B', 'C']);
    rows[0].team = 2;
    const { teams, issues } = assignTeams(rows);
    expect(issues).toEqual([]);
    expect(teams.map((t) => t.number)).toEqual([1, 2]);
    expect(teams[1].members.map((m) => m.name)).toContain('orang-0');
  });

  it('masalah yang memblokir impor', () => {
    const full = roster(5, ['A']).map((r) => ({ ...r, team: 1 }));
    expect(assignTeams(full).issues.map((i) => i.code)).toEqual(['team_full']);
    const mixed = roster(2, ['A']).map((r, i) => ({ ...r, team: 1, survey: i ? 'sk' : 'sph' }));
    expect(assignTeams(mixed, SURVEYS).issues.map((i) => i.code)).toContain('mixed_survey');
    const badPersona = roster(3, ['A'], 'sk');
    badPersona[0].persona1 = 'Tidak Ada';
    expect(assignTeams(badPersona, SURVEYS).issues.map((i) => i.code)).toEqual(['bad_persona']);
    const noSurvey = roster(3, ['A']);
    noSurvey[1].persona1 = 'r1';
    expect(assignTeams(noSurvey).issues.map((i) => i.code)).toEqual(['persona_needs_survey']);
    const gap = roster(3, ['A']).map((r) => ({ ...r, team: 3 }));
    expect(assignTeams(gap).issues.map((i) => i.code)).toEqual(['empty_team', 'empty_team']);
    for (const r of [full, mixed, badPersona, noSurvey, gap])
      expect(assignTeams(r, SURVEYS).issues.some(isBlocking)).toBe(true);
  });

  it('kurang dari tiga orang hanya peringatan', () => {
    const { teams, issues } = assignTeams(roster(2, ['A', 'B']));
    expect(teams.map((t) => t.members.length)).toEqual([2]);
    expect(issues).toEqual([{ code: 'short', params: { team: 1, missing: 1 } }]);
    expect(issues.some(isBlocking)).toBe(false);
  });
});
