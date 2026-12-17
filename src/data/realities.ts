// The key selects a collection. Each designation is scoped to a specific world.
type Reality = { label:string; kind:'On screen'|'Alternate'|'Disputed'|'Unknown'; note:string; source?:string };
const screen = 'https://thedirect.com/article/deadpool-and-wolverine-earth-10005-vs-616-differences-explained';
export const REALITIES:Record<string,Reality> = {
  mcu:{label:'Earth-616',kind:'On screen',note:'The main MCU reality in Multiverse of Madness. Spider-Verse uses the alternate Earth-199999 designation. Other timelines in this collection have their own identities.',source:'https://www.9to5marvel.com/mcu-earth-numbers-explained/'},
  'fox-xmen':{label:'Multiple timelines',kind:'Disputed',note:'Earth-10005 identifies Wade’s home reality in Deadpool & Wolverine. The original and revised X-Men timelines are grouped here for viewing.',source:screen},
  'wolverine-deadpool':{label:'Wade’s Earth-10005',kind:'On screen',note:'This is Wade’s home reality. The films also visit other realities and feature variants.',source:screen},
  'raimi-spider-man':{label:'Earth-96283',kind:'Alternate',note:'Reference designation for the world of Tobey Maguire’s Peter Parker.',source:'https://www.9to5marvel.com/tobey-maguire-spider-man-earth-number-96283/'},
  'amazing-spider-man':{label:'Earth-120703',kind:'Alternate',note:'Reference designation for the world of Andrew Garfield’s Peter Parker.',source:'https://www.9to5marvel.com/andrew-garfield-spider-man-earth-number-120703/'},
  'agents-of-shield':{label:'Continuity disputed',kind:'Disputed',note:'The series explores divergent timelines. No single Earth number is applied here.'},
  'sony-spider-man':{label:'Earth unconfirmed',kind:'Unknown',note:'No single verified designation is assigned to this collection.'},
};
