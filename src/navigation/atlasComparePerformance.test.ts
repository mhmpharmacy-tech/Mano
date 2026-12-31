import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
test('comparison defers picker work until opened and retains mounted choices',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx',import.meta.url),'utf8');
  assert.match(source,/const \[hasOpened, setHasOpened\] = useState\(false\)/);
  assert.match(source,/if \(!event.currentTarget.open\) return;/);
  const file=ts.createSourceFile('AtlasCompare.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const pickers: ts.JsxSelfClosingElement[]=[];
  function visit(node: ts.Node) {
    if (ts.isJsxSelfClosingElement(node) && ts.isIdentifier(node.tagName) && node.tagName.text==='ProductPicker') pickers.push(node);
    ts.forEachChild(node, visit);
  }
  visit(file);
  assert.equal(pickers.length, 1);
  for (const picker of pickers) {
    let child: ts.Node=picker;
    while (child.parent && !(
      ts.isBinaryExpression(child.parent) &&
      child.parent.operatorToken.kind===ts.SyntaxKind.AmpersandAmpersandToken &&
      ts.isIdentifier(child.parent.left) &&
      child.parent.left.text==='hasOpened' &&
      child.parent.right===child
    )) child=child.parent;
    assert.ok(child.parent, 'Each picker must be inside the right-hand branch of hasOpened && …');
  }
  assert.doesNotMatch(source,/setHasOpened\(false\)/);
  assert.match(source,/src=\{normalizedPackshotPath\(entry.visual.path\)\} decoding="async"/);
  assert.match(source,/معادل‌بودن یا مجوز جایگزینی نیست/);
});

test('comparison provides a keyboard jump to results and a return to search',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx', import.meta.url),'utf8');
  for (const fragment of [
    'aria-controls={resultId}', 'focusComparisonTarget(resultHeadingRef.current)',
    'aria-labelledby={resultId +', 'tabIndex={-1}',
    'focus({ preventScroll: true })', "scrollIntoView({ block: 'center', behavior: 'instant' })",
    'focusComparisonTarget(searchRef.current)',
  ]) assert.ok(source.includes(fragment), fragment);
});

test('a long selected name and literal reported strength stay readable in the selected identity card',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx',import.meta.url),'utf8');
  assert.match(source, /data-atlas-choice=\{product.key\}/);
  assert.match(source, /aria-pressed=\{selected\}/);
  assert.match(source, /data-testid="atlas-compare-selected-identity"[\s\S]*?<ProductName product=\{product\}/);
  assert.match(source,/const at = strength \? name\.indexOf\(strength\) : -1/);
  assert.match(source,/<bdi dir="auto"[^>]*inline-block[^>]*\[overflow-wrap:anywhere\][^>]*>\{strength\}<\/bdi>/);
  assert.match(source,/name\.slice\(at \+ strength\.length\)[\s\S]*?: name/);
  assert.match(source, /disabled=\{atLimit && !picked\}/);
});


test('atlas provides direct access to search, categories and comparison',()=>{
  const source=readFileSync(new URL('../screens/ProductAtlasScreen.tsx',import.meta.url),'utf8');
  assert.match(source,/aria-label="مسیر دسترسی به محصولات"/);
  assert.match(source,/disclosure.open=true/);
  assert.ok(source.includes("<AtlasCompare initialCategory={snapshot?.filter} />"));
});

test('gallery reuses label parsing and compare choices only retry guarded sources', () => {
  const gallery = readFileSync(new URL('../components/PublicProductPhotos.tsx', import.meta.url), 'utf8');
  assert.match(gallery, /const coveredUnits = useMemo/);
  assert.match(gallery, /const matchLabel = createPackageSearchMatcher\(query\)/);
  assert.doesNotMatch(gallery, /matchesPackageSearch\(searchText, query\)/);
  const compare = readFileSync(new URL('../components/AtlasCompare.tsx', import.meta.url), 'utf8');
  assert.match(compare, /memo\(function ProductChoice/);
  assert.match(compare, /onSelect=\{onToggle\}/);
  assert.equal(compare.match(/recoverPackshotImage\(event\.currentTarget,/g)?.length, 3);
  assert.match(compare, /fetchPriority=\{selected \? 'auto' : 'low'\}/);
});
