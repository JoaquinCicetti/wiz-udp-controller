export const SCENES = [
  'Ocean',
  'Romance',
  'Sunset',
  'Party',
  'Fireplace',
  'Cozy',
  'Forest',
  'Pastel Colors',
  'Wake-up',
  'Bedtime',
  'Warm White',
  'Daylight',
  'Cool White',
  'Night Light',
  'Focus',
  'Relax',
  'True Colors',
  'TV Time',
  'Plant Growth',
  'Spring',
  'Summer',
  'Fall',
  'Deep Dive',
  'Jungle',
  'Mojito',
  'Club',
  'Christmas',
  'Halloween',
  'Candlelight',
  'Golden White',
  'Pulse',
  'Steampunk',
];

export function sceneId(nameOrId: string): number {
  const id = Number(nameOrId);
  if (Number.isInteger(id) && id >= 1 && id <= SCENES.length) {
    return id;
  }
  const wanted = nameOrId.toLowerCase();
  const index = SCENES.findIndex((name) => name.toLowerCase() === wanted);
  if (index === -1) {
    throw new RangeError(`Unknown scene "${nameOrId}". Run "wiz scenes" to list them.`);
  }
  return index + 1;
}

export function sceneName(id: number): string | undefined {
  return SCENES[id - 1];
}
