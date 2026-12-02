// "Next steps" developmental milestone tracker for ages ~3–4, based on a parent-made checklist
// (shared by a parent on Reddit). It is a parent's observation tool, not a diagnostic or clinical instrument.

export interface MilestoneGroup {
  id: string;
  title: string;
  items: { id: string; text: string; /** a parent practice rather than a child skill */ practice?: boolean }[];
}

export interface MilestoneSection {
  id: string;
  emoji: string;
  title: string;
  blurb?: string;
  groups: MilestoneGroup[];
}

type Raw = [string, string[]][]; // [group title, items]

const build = (id: string, emoji: string, title: string, raw: Raw, blurb?: string, practice = false): MilestoneSection => ({
  id,
  emoji,
  title,
  blurb,
  groups: raw.map(([gt, items], gi) => ({
    id: `${id}.${gi + 1}`,
    title: gt,
    items: items.map((text, ii) => ({ id: `${id}.${gi + 1}.${ii + 1}`, text, practice: practice || undefined })),
  })),
});

export const MILESTONE_SECTIONS: MilestoneSection[] = [
  build('soc', '🧩', 'Social & joint attention', [
    ['Spontaneous showing', ['Brings objects to show you (not for help or to open)', 'Pure sharing behavior without a practical purpose']],
    ['Gaze following', ['Follows your eye gaze when you say "Look!"', 'Searches for what you are looking at across the room']],
    [
      'Social referencing',
      ['Looks at your face when a stranger enters', 'Checks your reaction to loud or unexpected noises', 'Uses your emotional response to guide their own reaction'],
    ],
    ['Response to name', ['Responds to name 80–90% of the time on first call', 'Responds consistently across different contexts']],
  ]),
  build('lang', '🗣️', 'Pragmatic & expressive language', [
    ['Protolanguage to phrases', ['Uses 2-word combinations (e.g. "Want juice")', 'Uses 3-word combinations (e.g. "Want apple juice please")', 'Moves beyond single-word utterances']],
    ['Declarative commenting', ['Points at objects to share an experience (e.g. "Big plane!")', 'Comments without requesting something', 'Shares observations spontaneously']],
    [
      'Answering "what" questions',
      ['Identifies actions in books (e.g. "What is the bear doing?" → "Eating")', 'Answers simple "what" questions about familiar activities', 'Shows comprehension beyond just naming'],
    ],
    [
      'Reduced echolalia',
      ['Still repeats some phrases but changes words to fit the context', 'Shows evidence of processing and adapting language', 'Uses repeated phrases with communicative intent'],
    ],
  ]),
  build('play', '🎭', 'Imaginative & symbolic play', [
    ['Object substitution', ['Uses a block as a phone', 'Uses a banana as a bridge or other object', 'Shows flexible symbolic thinking']],
    ['Simple role play', ['Pretends to be a doctor, chef or other role', 'Feeds stuffed animals', 'Takes on simple character roles']],
    ['Sequence play', ['Multi-step play sequences (e.g. drives car → gas station → fills up)', 'Moves beyond repeating a single action', 'Creates simple narratives in play']],
    ['Peer interest', ['Watches other children on the playground', 'Tries to imitate peer activities', 'Shows interest in what other kids are doing']],
  ]),
  build('cog', '🧠', 'Cognitive & executive function', [
    [
      'Transitioning',
      ['Moves from a high-interest activity (iPad/TV) to a low-interest one (dinner/bath)', 'Responds to one verbal warning', 'Shows improved flexibility'],
    ],
    ['Instruction following', ['Follows two-step commands (e.g. "Get shoes and put them by the door")', 'Completes both parts of the instruction', 'Keeps focus across multiple steps']],
  ]),
  build('adv', '🎯', 'Advanced social-communication', [
    ['Protodeclarative pointing', ['Points at things to show you (not just to request)', '"Look, a bird!" type pointing', 'Shares attention for social connection']],
    [
      'Gaze shifting (three-way look)',
      ['Child → object → parent pattern', 'Checks whether you are looking when they point', 'Considered the gold standard for social connection'],
    ],
    ['Answering "wh-" questions', ['"Where is the ball?"', '"Who is that?"', 'Goes beyond simple object naming']],
    [
      'Social imitation',
      ['Copies non-functional actions (clapping, funny faces)', 'Spontaneously imitates dancing to music', 'Shows you they copied you and delights in it'],
    ],
  ]),
  build('adp', '🌟', 'Advanced imaginative & symbolic play', [
    ['Directed (agentic) play', ['Makes a doll or dinosaur drive the car', 'Understands that objects have "agency"', 'Characters perform actions independently']],
    ['Multi-step sequences', ['Cooking → plating → feeding → cleaning up', '3–4 connected play actions', 'Logical play narratives']],
    ['Complex object substitution', ['Banana as a phone', 'Block as a piece of cake', 'Neutral objects used creatively']],
    ['Occupational role play', ['Doctor play with medical tools', 'Chef with cooking activities', 'Librarian, teacher or other roles']],
  ]),
  build('prag', '💬', 'Pragmatic language (social use of speech)', [
    ['Requesting help', ['"Help me, please"', '"Open this"', 'Uses language instead of frustration behaviors']],
    ['Initiating communication circles', ['Approaches you to start an interaction', 'Does not only respond when you speak', 'Starts social engagement on their own']],
    ['Shared emotion', ['Shows you something to share joy', 'Laughs and looks to see if you are laughing', 'Seeks emotional connection through shared experience']],
  ]),
  build(
    'par',
    '📊',
    'Things to try (parent strategies)',
    [
      ['Narrating', ['Describe their actions as they do them', 'E.g. "You\'re building a tall tower! Oh no, it fell!"', 'Link actions to vocabulary']],
      ['The expectant pause', ['Wait 3–5 seconds before giving a wanted item', 'Creates a "social vacuum" for them to fill', 'Encourages a word or point to start']],
      [
        'Parallel play → interactive play',
        ['Build your own tower next to theirs', 'Do not take over their play', 'Put your block on their tower to create a "social bridge"', 'Watch whether they accept the shared play'],
      ],
    ],
    'Ways to help skills grow. Mark one "emerging" when you are trying it and "mastered" when it is a habit.',
    true,
  ),
];

export const ALL_MILESTONE_ITEMS = MILESTONE_SECTIONS.flatMap((s) =>
  s.groups.flatMap((g) => g.items.map((i) => ({ ...i, sectionId: s.id, groupTitle: g.title, sectionTitle: s.title }))),
);

export const MILESTONE_ITEM_BY_ID = Object.fromEntries(ALL_MILESTONE_ITEMS.map((i) => [i.id, i]));

/** Child skills only (parent strategies are not counted in progress). */
export const SKILL_ITEM_IDS = ALL_MILESTONE_ITEMS.filter((i) => !i.practice).map((i) => i.id);
