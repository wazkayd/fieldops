/** Loads a page afresh, dropping everything the browser was holding for the previous person. */
export function openFresh(path: string) {
  window.location.assign(path);
}
