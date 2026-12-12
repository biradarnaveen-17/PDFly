import { describe, expect, it } from 'vitest';
import { movePage, rotatePage, type PageReference } from './page-order';

const pages: PageReference[] = [
  { id: 'a', sourceId: 'one', sourcePage: 1, rotation: 0 },
  { id: 'b', sourceId: 'one', sourcePage: 2, rotation: 90 },
  { id: 'c', sourceId: 'two', sourcePage: 1, rotation: 0 },
];

describe('page ordering', () => {
  it('moves a page without changing its rotation or source reference', () => {
    expect(movePage(pages, 0, 2).map((page) => page.id)).toEqual(['b', 'c', 'a']);
    expect(movePage(pages, 0, 2)[0]).toEqual(pages[1]);
    expect(pages.map((page) => page.id)).toEqual(['a', 'b', 'c']);
  });

  it('leaves the sequence unchanged for invalid and no-op moves', () => {
    expect(movePage(pages, -1, 1)).toBe(pages);
    expect(movePage(pages, 0, 3)).toBe(pages);
    expect(movePage(pages, 1, 1)).toBe(pages);
  });

  it('rotates in either direction and wraps around at 360 degrees', () => {
    expect(rotatePage(pages[0], -1).rotation).toBe(270);
    expect(rotatePage(pages[1], 1).rotation).toBe(180);
  });
});
