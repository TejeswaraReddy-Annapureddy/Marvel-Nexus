/**
 * Editorial prerequisite overrides for the Infinity Saga seed films.
 * hard = story-critical and always added to a plan; soft = recommended background, used only for ordering.
 */
export const PREREQ_OVERRIDES: Record<string, { hard: string[]; soft: string[] }> = {
  'iron-man-2-2010': { hard: [], soft: ['iron-man-2008'] },
  'the-avengers-2012': { hard: [], soft: ['iron-man-2008', 'thor-2011', 'captain-america-the-first-avenger-2011'] },
  'iron-man-3-2013': { hard: [], soft: ['the-avengers-2012'] },
  'thor-the-dark-world-2013': { hard: [], soft: ['thor-2011', 'the-avengers-2012'] },
  'captain-america-the-winter-soldier-2014': { hard: [], soft: ['captain-america-the-first-avenger-2011', 'the-avengers-2012'] },
  'avengers-age-of-ultron-2015': { hard: ['the-avengers-2012'], soft: [] },
  'captain-america-civil-war-2016': { hard: ['the-avengers-2012'], soft: ['avengers-age-of-ultron-2015', 'captain-america-the-winter-soldier-2014'] },
  'guardians-of-the-galaxy-vol-2-2017': { hard: [], soft: ['guardians-of-the-galaxy-2014'] },
  'spider-man-homecoming-2017': { hard: [], soft: ['captain-america-civil-war-2016'] },
  'thor-ragnarok-2017': { hard: [], soft: ['thor-2011'] },
  'black-panther-2018': { hard: [], soft: ['captain-america-civil-war-2016'] },
  'avengers-infinity-war-2018': { hard: ['the-avengers-2012'], soft: ['avengers-age-of-ultron-2015', 'captain-america-civil-war-2016', 'thor-ragnarok-2017', 'black-panther-2018', 'doctor-strange-2016', 'guardians-of-the-galaxy-2014'] },
  'ant-man-and-the-wasp-2018': { hard: [], soft: ['ant-man-2015', 'captain-america-civil-war-2016'] },
  'avengers-endgame-2019': { hard: ['avengers-infinity-war-2018'], soft: ['captain-marvel-2019', 'ant-man-2015'] },
  'spider-man-far-from-home-2019': { hard: [], soft: ['avengers-endgame-2019', 'spider-man-homecoming-2017'] },
};
