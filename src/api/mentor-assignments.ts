// src/api/mentor-assignments.ts
import { apiFetch } from "./fetch-client";
import { translate } from "@/lib/i18n";

export class MentorAssignApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = "MentorAssignApiError";
  }
}

export interface MentorAssignMentor {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  photoUrl: string | null;
}

export interface MentorAssignApprenant {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  photoUrl: string | null;
  mentorId: string | null;
  mentorNom: string | null;
}

export interface MentorAssignmentsData {
  mentors: MentorAssignMentor[];
  apprenants: MentorAssignApprenant[];
}

export async function listMentorAssignments(): Promise<MentorAssignmentsData> {
  const res = await apiFetch("/admin/mentor-assignments");
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new MentorAssignApiError(
      json?.error ?? translate("Erreur lors du chargement des assignations."),
      res.status,
    );
  }
  return json?.data as MentorAssignmentsData;
}

export async function assignMentor(
  userId: string,
  mentorId: string | null,
): Promise<void> {
  const res = await apiFetch(`/admin/users/${userId}/mentor`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mentorId }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new MentorAssignApiError(
      json?.error ?? translate("Erreur lors de l'assignation du mentor."),
      res.status,
    );
  }
}
