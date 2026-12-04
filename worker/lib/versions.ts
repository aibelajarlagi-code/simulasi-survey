// Tampilan publik record_versions (SPEC 4: record_versions_public).
// Sebelum diungkap, versi injeksi tampil sebagai serah terima biasa oleh peserta yang menyerahkan,
// dan kolom is_injected tidak pernah dikirim.

export interface VersionRow {
  id: string;
  record_id: string;
  version_no: number;
  value: string;
  actor_id: string | null;
  actor_role: string;
  change_type: string;
  note: string | null;
  is_injected: number;
  handoff_actor_id: string | null;
  handoff_actor_role: string | null;
  created_at: string;
}

export interface PublicVersion {
  id: string;
  recordId: string;
  versionNo: number;
  value: unknown;
  actorId: string | null;
  actorRole: string;
  changeType: string;
  note: string | null;
  createdAt: string;
  isInjected?: boolean;
}

export function toPublicVersion(v: VersionRow, revealed: boolean): PublicVersion {
  const base = {
    id: v.id,
    recordId: v.record_id,
    versionNo: v.version_no,
    value: JSON.parse(v.value),
    createdAt: v.created_at,
  };
  if (revealed) {
    return {
      ...base,
      actorId: v.actor_id,
      actorRole: v.actor_role,
      changeType: v.change_type,
      note: v.note,
      isInjected: v.is_injected === 1,
    };
  }
  if (v.is_injected === 1 || v.change_type === 'injected') {
    return {
      ...base,
      actorId: v.handoff_actor_id,
      actorRole: v.handoff_actor_role ?? 'handoff',
      changeType: 'handoff',
      note: null,
    };
  }
  return { ...base, actorId: v.actor_id, actorRole: v.actor_role, changeType: v.change_type, note: v.note };
}
