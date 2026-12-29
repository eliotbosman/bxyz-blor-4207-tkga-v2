import { skapa } from '../karna/dom.js';

export function startaTextur() {
  document.body.append(skapa('div', { className: 'textur', ariaHidden: 'true', inert: true }));
}
