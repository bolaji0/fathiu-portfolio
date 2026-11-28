import { $$, copy, toast } from './util.js';

/* The contact form posts straight to FormSubmit (action set at build time),
   which emails it on and redirects back here with #thanks. */
export function initContact() {
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => copy(b.dataset.copy)));
  if (location.hash === '#thanks') {
    setTimeout(() => toast('Message sent — thank you. I’ll reply by email.'), 600);
    history.replaceState(null, '', '#contact');
    document.getElementById('contact')?.scrollIntoView();
  }
}
