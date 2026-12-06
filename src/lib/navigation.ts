/** Full-page navigation. Isolated in a module so tests can mock it
 *  (jsdom's window.location.assign can't be spied on directly). */
export function hardNavigate(path: string): void {
  window.location.assign(path);
}
