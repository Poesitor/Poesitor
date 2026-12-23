/** What an admin form action hands back to ActionForm: a message to show, or nothing yet. */
export type FormState = { ok: boolean; message: string } | null;

export const done = (message: string): FormState => ({ ok: true, message });
export const failed = (message: string): FormState => ({ ok: false, message });
