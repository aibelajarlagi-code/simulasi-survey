// Versi record dan serah terima (SPEC 4 record_versions, SPEC 6). Nilai lama tidak pernah dihapus:
// setiap perubahan atau serah terima menambah versi baru dan memindahkan records.current_version_id.
import type { Answer } from '../../shared/validation';

export const HOLDERS = ['enumerator', 'data_entry', 'qc_officer', 'pm_supervisor'] as const;
export type Holder = (typeof HOLDERS)[number];

export const TRIGGERS = {
  enumerator: 'enumerator_to_data_entry',
  data_entry: 'data_entry_to_qc',
  qc_officer: 'qc_to_supervisor',
} as const;
export type Trigger = (typeof TRIGGERS)[keyof typeof TRIGGERS];

export const nextHolder = (h: Holder): Holder | null => HOLDERS[HOLDERS.indexOf(h) + 1] ?? null;

export type ChangeType = 'entry' | 'edit' | 'handoff' | 'injected' | 'qc_correction';

/** Statements that append a version to a record and make it current. Run them in one batch. */
export function addVersion(
  db: D1Database,
  v: {
    recordId: string;
    value: Answer;
    actorId: string | null;
    actorRole: string;
    changeType: ChangeType;
    note?: string | null;
    isInjected?: boolean;
    handoffActorId?: string | null;
  },
): D1PreparedStatement[] {
  const id = crypto.randomUUID();
  return [
    db
      .prepare(
        `INSERT INTO record_versions (id, record_id, version_no, value, actor_id, actor_role, change_type, note, is_injected, handoff_actor_id)
         SELECT ?, ?, COALESCE(MAX(version_no), 0) + 1, ?, ?, ?, ?, ?, ?, ? FROM record_versions WHERE record_id = ?`,
      )
      .bind(
        id,
        v.recordId,
        JSON.stringify(v.value),
        v.actorId,
        v.actorRole,
        v.changeType,
        v.note ?? null,
        v.isInjected ? 1 : 0,
        v.handoffActorId ?? null,
        v.recordId,
      ),
    db.prepare('UPDATE records SET current_version_id = ? WHERE id = ?').bind(id, v.recordId),
  ];
}

/** The fields that make an answer what it is (notes and probing results are not compared). */
export function sameValue(a: Answer | undefined, b: Answer | undefined): boolean {
  const core = (x: Answer | undefined) =>
    JSON.stringify([
      x?.amount ?? null,
      x?.unit ?? null,
      x?.period ?? null,
      !!x?.na,
      x?.choice ?? null,
      x?.text ?? null,
    ]);
  return core(a) === core(b);
}

export interface CurrentRecord {
  id: string;
  value: Answer;
}

/**
 * Hands every record of an interview to the next role: one `handoff` version per record, the new
 * holder, and a row in `handoffs` recording that the sender ticked "sudah saya periksa".
 * Fase 6 applies scheduled injection rules for `trigger` here, on the values being handed over.
 */
export function handoffStatements(
  db: D1Database,
  opts: {
    interviewId: string;
    from: Holder;
    actorId: string;
    records: CurrentRecord[];
    /** Values changed by the injection engine; these records get an `injected` version instead of `handoff`. */
    injections?: Map<string, { value: Answer; note: string }>;
    /**
     * Paper mode: data entry finishes typing the sheet the enumerator handed over. The versions are the
     * typist's; the handoff row names the enumerator who handed the sheet over.
     */
    paper?: { typistId: string };
  },
): D1PreparedStatement[] {
  const to = nextHolder(opts.from);
  const trigger = TRIGGERS[opts.from as keyof typeof TRIGGERS];
  if (!to || !trigger) throw new Error(`no handoff after ${opts.from}`);
  return [
    ...opts.records.flatMap((r) => {
      const injected = opts.injections?.get(r.id);
      return injected
        ? addVersion(db, {
            recordId: r.id,
            value: injected.value,
            actorId: null,
            actorRole: 'system',
            changeType: 'injected',
            note: injected.note,
            isInjected: true,
            handoffActorId: opts.paper?.typistId ?? opts.actorId,
          })
        : addVersion(db, {
            recordId: r.id,
            value: r.value,
            actorId: opts.paper?.typistId ?? opts.actorId,
            actorRole: opts.paper ? 'data_entry' : opts.from,
            changeType: 'handoff',
          });
    }),
    db.prepare('UPDATE interviews SET holder = ? WHERE id = ?').bind(to, opts.interviewId),
    db
      .prepare('INSERT INTO handoffs (id, interview_id, trigger, actor_id, checked) VALUES (?, ?, ?, ?, 1)')
      .bind(crypto.randomUUID(), opts.interviewId, trigger, opts.actorId),
  ];
}
