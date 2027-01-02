/** Numbers on a pager, read the way people read them in 1996: by saying the digits out loud. Seen at rest areas, one at a time. */
export interface Page { code: string; means: string }

/** Until you've seen one sunrise it's for whoever had this pager before you. Keyed by leg number, 1–12. */
export const STRANGER: Record<number, Page> = {
  1: { code: '0840', means: 'Good morning' }, 3: { code: '10105', means: 'Where are you now?' }, 5: { code: '3341', means: 'Lonely' }, 7: { code: '0906', means: 'Running late' },
  9: { code: '4510', means: 'Off to work' }, 11: { code: '10105', means: 'Where are you now?' }, 12: { code: '0840', means: 'Good morning' },
};
/** After that it's for you. */
export const FRIENDS: Record<number, Page> = {
  1: { code: '4649', means: 'Be good to me tonight' }, 3: { code: '724106', means: 'What are you up to?' }, 5: { code: '889', means: 'Hurry up' }, 7: { code: '0906', means: 'Running late' },
  9: { code: '4510', means: 'Off to work' }, 11: { code: '999', means: 'Thank you' }, 12: { code: '0840', means: 'Good morning' },
};
