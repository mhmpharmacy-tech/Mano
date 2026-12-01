import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const primary = await readFile(new URL("../index.html", import.meta.url), "utf8");
const preview = await readFile(new URL("../preview/index.html", import.meta.url), "utf8");
const previewCode = await readFile(new URL("../src/app.js", import.meta.url), "utf8");

test("the primary web page boots the React application in Persian RTL", () => {
  assert.match(primary, /<html[^>]*lang=["']fa["']/);
  assert.match(primary, /<html[^>]*dir=["']rtl["']/);
  assert.match(primary, /id=["']root["']/);
  assert.match(primary, /src=["']\/src\/main\.tsx["']/);
  assert.doesNotMatch(primary, /src=["']\/src\/app\.js["']/);
});

test("the separate design preview retains its original interface and demo entry", () => {
  assert.match(preview, /class="hero"/);
  assert.match(preview, /id="supplements-home-card"/);
  assert.match(preview, /src="\/src\/app\.js"/);
  assert.doesNotMatch(preview, /maximum-scale=1/);
});

test("the design demo cannot submit patient information or persist session data", () => {
  assert.doesNotMatch(previewCode, /localStorage|sessionStorage|fetch\(|XMLHttpRequest/);
  assert.match(previewCode, /ارسال واقعی غیرفعال است/);
});


// Exercise the real alpha pipeline, not a CSS blend illusion.
test('mascot has real transparency and does not erase isolated white details', async () => {
  const { PNG } = await import('pngjs');
  const { transparentMascot } = await import('../scripts/prepare-mascot.mjs');
  const fixture = new PNG({width:24,height:24});
  for(let y=0;y<24;y++)for(let x=0;x<24;x++){
    const i=(y*24+x)*4;
    const inside=x>=5&&x<19&&y>=5&&y<19;
    const whiteDetail=x>=9&&x<15&&y>=9&&y<15;
    fixture.data.set(inside&&!whiteDetail?[24,68,76,255]:[245,247,247,255],i);
  }
  const cut = PNG.sync.read(transparentMascot(PNG.sync.write(fixture)));
  assert.equal(cut.data[3],0);
  assert.equal(cut.data[(12*24+12)*4+3],255);
  const source = await readFile(new URL('../public/assets/images/img_mano_orbit_hero.png', import.meta.url));
  const result = PNG.sync.read(transparentMascot(source));
  for (const i of [0,result.width-1,(result.height-1)*result.width,result.width*result.height-1]) assert.equal(result.data[i*4+3],0);
});
