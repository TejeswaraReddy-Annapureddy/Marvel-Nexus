export type ConnectionStatus = 'confirmed' | 'disputed' | 'speculative';
export interface Connection {
  a: string; // universe id
  b: string;
  status: ConnectionStatus;
  label: string;
  evidence: string; // what the source material shows
}

/** Only crossovers shown in released material are marked confirmed. Nothing here predicts future stories. */
export const CONNECTIONS: Connection[] = [
  { a: 'mcu', b: 'wolverine-deadpool', status: 'confirmed', label: 'Deadpool & Wolverine', evidence: 'Released as an MCU film that brings Fox-era characters into the main universe.' },
  { a: 'fox-xmen', b: 'wolverine-deadpool', status: 'confirmed', label: 'Fox characters return', evidence: 'Deadpool & Wolverine revisits characters and events from the Fox films.' },
  { a: 'mcu', b: 'raimi-spider-man', status: 'confirmed', label: 'No Way Home', evidence: 'Spider-Man: No Way Home features characters from this series.' },
  { a: 'mcu', b: 'amazing-spider-man', status: 'confirmed', label: 'No Way Home', evidence: 'Spider-Man: No Way Home features characters from this series.' },
  { a: 'mcu', b: 'sony-spider-man', status: 'confirmed', label: 'Venom and Morbius scenes', evidence: 'Scenes in Venom: Let There Be Carnage and Morbius reference the main universe.' },
  { a: 'mcu', b: 'defenders', status: 'confirmed', label: 'Daredevil and Punisher', evidence: 'Characters from the Netflix series appear in Marvel Studios productions. How much Netflix-era story carries over is not fully clarified.' },
  { a: 'mcu', b: 'agents-of-shield', status: 'disputed', label: 'Marvel Television', evidence: 'Early episodes reference MCU films, but later films do not acknowledge the series.' },
  { a: 'mcu', b: 'fantastic-four-first-steps', status: 'speculative', label: 'Same franchise', evidence: 'Released in the MCU slate. Any story link to the main universe is not established here.' },
];
