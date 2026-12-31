import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFile, writeFile } from 'node:fs/promises';
import { Illustration } from '../src/components/IllustratedCareGuides.tsx';
import { ILLUSTRATED_CARE_GUIDES } from '../src/data/illustratedCareContent.ts';

const check = process.argv.includes('--check');
for (const guide of ILLUSTRATED_CARE_GUIDES.filter(g => g.id !== 'eye-care')) {
  const panels = guide.steps.map((step, i) => {
    const svg = renderToStaticMarkup(createElement(Illustration, { art: step.art }));
    return svg.replace('<svg ', `<svg x="${(1-i%2)*180}" y="${Math.floor(i/2)*100}" width="180" height="100" `);
  }).join('');
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 200">${panels}</svg>\n`;
  const path = new URL(`../public/assets/education/${guide.id}.svg`, import.meta.url);
  if (check) {
    if (await readFile(path, 'utf8') !== image) throw Error(`Stale illustration: ${guide.id}`);
  } else await writeFile(path, image);
}
