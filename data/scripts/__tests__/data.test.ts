import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Jeux de données initiaux Kédem', () => {
  it('contient le lectionnaire et les thèmes d’amorçage valides', () => {
    const dataRoot = path.resolve(__dirname, '../..');
    const lectionary = JSON.parse(
      fs.readFileSync(path.join(dataRoot, 'lectionary', 'starter-lectionary.json'), 'utf-8'),
    ) as unknown[];
    const themes = JSON.parse(
      fs.readFileSync(path.join(dataRoot, 'themes', 'starter-themes.json'), 'utf-8'),
    ) as unknown[];

    expect(lectionary.length).toBeGreaterThanOrEqual(3);
    expect(themes.length).toBeGreaterThanOrEqual(12);
  });
});
