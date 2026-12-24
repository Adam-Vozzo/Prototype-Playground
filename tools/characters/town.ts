import { mount } from '../../src/prototypes/gloaming';
void mount(document.body, { signal: new AbortController().signal, slug: 'gloaming' });
