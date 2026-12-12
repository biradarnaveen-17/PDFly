export interface PageReference {
  id: string;
  sourceId: string;
  sourcePage: number;
  rotation: number;
}

export function movePage(pages: PageReference[], from: number, to: number): PageReference[] {
  if (
    from < 0 ||
    to < 0 ||
    from >= pages.length ||
    to >= pages.length ||
    from === to
  ) {
    return pages;
  }

  const reordered = [...pages];
  const [page] = reordered.splice(from, 1);
  reordered.splice(to, 0, page);
  return reordered;
}

export function rotatePage(page: PageReference, direction: -1 | 1): PageReference {
  return {
    ...page,
    rotation: (page.rotation + direction * 90 + 360) % 360,
  };
}
