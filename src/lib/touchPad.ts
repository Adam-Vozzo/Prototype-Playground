/** One captured pointer per zone. Each player keeps control across zone boundaries. */
export function touchPad(
  zone: HTMLElement,
  start: (x: number, y: number) => boolean | void,
  drag: (dx: number, dy: number) => void,
  end: () => void,
) {
  let id = -1,
    x = 0,
    y = 0;
  function clear() {
    if (id === -1) return;
    const old = id;
    id = -1;
    if (zone.hasPointerCapture(old)) zone.releasePointerCapture(old);
    end();
  }
  zone.onpointerdown = (e) => {
    if (id !== -1 || e.button !== 0) return;
    x = e.clientX;
    y = e.clientY;
    if (start(x, y) === false) return;
    id = e.pointerId;
    zone.setPointerCapture(id);
    drag(0, 0);
  };
  zone.onpointermove = (e) => {
    if (e.pointerId === id) drag(e.clientX - x, e.clientY - y);
  };
  zone.onpointerup =
    zone.onpointercancel =
    zone.onlostpointercapture =
      (e) => {
        if (e.pointerId === id) clear();
      };
  return clear;
}
