// A single-page app does not reload, so the browser leaves the focus where it was.
// The router asks for a focus move; the new page's heading takes it once.
let requested = false;

export function requestFocus(value: boolean) {
  requested = value;
}

export function takeFocusRequest(): boolean {
  const value = requested;
  requested = false;
  return value;
}
