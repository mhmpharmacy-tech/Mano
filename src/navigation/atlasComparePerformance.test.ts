import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
test('comparison defers picker work until opened and retains mounted choices',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx',import.meta.url),'utf8');
  assert.match(source,/const \[hasOpened, setHasOpened\] = useState\(false\)/);
  assert.match(source,/if\(event.currentTarget.open\)setHasOpened\(true\)/);
  const file=ts.createSourceFile('AtlasCompare.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const pickers: ts.JsxSelfClosingElement[]=[];
  function visit(node: ts.Node) {
    if (ts.isJsxSelfClosingElement(node) && ts.isIdentifier(node.tagName) && node.tagName.text==='ProductPicker') pickers.push(node);
    ts.forEachChild(node, visit);
  }
  visit(file);
  assert.equal(pickers.length, 2);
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

test('valid pairs provide a keyboard jump to results and a return to either existing search',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx',import.meta.url),'utf8');
  assert.match(source,/const resultsJump = a && b && a\.group === b\.group \?/);
  assert.match(source,/aria-controls=\{resultsJump\.controls\} onClick=\{resultsJump\.show\}/);
  assert.match(source,/<section id=\{resultId\}[^>]* aria-labelledby=\{resultId \+ '-heading'\}/);
  assert.match(source,/<h2 id=\{resultId \+ '-heading'\} ref=\{resultHeadingRef\} tabIndex=\{-1\}/);
  assert.match(source,/target\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(source,/target\?\.scrollIntoView\(\{ block: 'center', behavior: 'instant' \}\)/);
  assert.match(source,/label="محصول اول" searchRef=\{firstSearchRef\} resultsJump=\{resultsJump\}/);
  assert.match(source,/label="محصول دوم" searchRef=\{secondSearchRef\} resultsJump=\{resultsJump\}/);
  assert.match(source,/onClick=\{\(\) => focusComparisonTarget\(firstSearchRef\.current\)\}/);
  assert.match(source,/onClick=\{\(\) => focusComparisonTarget\(secondSearchRef\.current\)\}/);
  assert.match(source,/candidate\.key !== other\.key && candidate\.group === other\.group/);
});

test('a long selected name and literal reported strength stay readable in the selected identity card',()=>{
  const source=readFileSync(new URL('../components/AtlasCompare.tsx',import.meta.url),'utf8');
  assert.match(source, /data-atlas-choice=\{product.key\}/);
  assert.match(source, /aria-pressed=\{selected\}/);
  assert.match(source, /data-testid="atlas-compare-selected-identity"[\s\S]*?<ProductName product=\{selected\}/);
  assert.match(source,/const at = strength \? name\.indexOf\(strength\) : -1/);
  assert.match(source,/<bdi dir="auto"[^>]*inline-block[^>]*\[overflow-wrap:anywhere\][^>]*>\{strength\}<\/bdi>/);
  assert.match(source,/name\.slice\(at \+ strength\.length\)[\s\S]*?: name/);
  assert.match(source,/selected\.reportedIdentity\?\.strength && <p[\s\S]*?<bdi dir="auto"[^>]*>\{selected\.reportedIdentity\.strength\}<\/bdi>/);
  assert.match(source,/<ProductName product=\{a\}/);
  assert.match(source,/<ProductName product=\{b\}/);
});


test('atlas provides direct access to search, categories and comparison',()=>{
  const source=readFileSync(new URL('../screens/ProductAtlasScreen.tsx',import.meta.url),'utf8');
  assert.match(source,/aria-label="مسیر دسترسی به محصولات"/);
  assert.match(source,/disclosure.open=true/);
  assert.match(source,/<AtlasCompare \/>/);
});
