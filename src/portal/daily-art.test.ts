import { describe, expect, it } from 'vitest';
import type { DailyStep } from '../daily/session';
import { dailyArt } from './growth-art';

const step = (id: string, changes: Partial<DailyStep> = {}): DailyStep =>
  ({ id, role: 'basic', seed: '3', status: 'ready', ...changes });

describe('daily activity illustrations', () => {
  it('shows the original quadrilateral without revealing its split before completion', () => {
    const planned = step('el-split-shape');
    expect(dailyArt(planned).match(/<polygon /g)).toHaveLength(1);
    expect(dailyArt({ ...planned, status: 'opened' }).match(/<polygon /g)).toHaveLength(1);
    expect(dailyArt({ ...planned, status: 'done' }).match(/<polygon /g)).toHaveLength(2);
  });

  it('represents the scheduled tile variant and distinct preschool reference figures', () => {
    expect(dailyArt(step('el-missing-tiles', { seed: '0' }))).not.toEqual(dailyArt(step('el-missing-tiles')));
    expect(dailyArt(step('preschool-P01-03'))).toContain('<polygon ');
    expect(dailyArt(step('preschool-P01-04'))).toContain('<rect ');
  });

  it('loads a poster for the scheduled film without loading playback files', () => {
    const art = dailyArt(step('tile-gap', { role: 'movie', seed: '' }));
    expect(art).toContain('/movie-thumbs/tile-gap.png');
    expect(art).not.toMatch(/(?:<video|\.mp4)/);
  });
});
