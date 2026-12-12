/** Lets other features hand a question to Élias (opens the chat and sends it). */
export const ELIAS_ASK_EVENT = 'elias:ask';

export function askEliasAbout(question: string) {
  window.dispatchEvent(new CustomEvent<string>(ELIAS_ASK_EVENT, { detail: question }));
}
