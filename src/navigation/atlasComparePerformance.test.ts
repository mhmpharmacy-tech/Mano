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
