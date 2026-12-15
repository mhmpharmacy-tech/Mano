import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createPublishedPackageVisualLookup, publishedPackageVisualCaption, publishedPackageVisualFor } from './publishedPackageVisual.ts';

const registry = JSON.parse(readFileSync(new URL('../data/catalog-review/published-product-photos.json', import.meta.url), 'utf8'));
const lookup = createPublishedPackageVisualLookup(registry);

test('published card visuals resolve by exact base/family product key only', () => {
  for (const entry of registry.entries) {
    const [origin, id] = entry.productKey.split(':');
    if (origin === 'variant') {
      assert.equal(lookup('base', id), undefined);
      assert.equal(lookup('family', id), undefined);
      continue;
    }
    assert.deepEqual(lookup(origin, id), entry);
    assert.equal(entry.clinicalApprovalGranted, false);
    assert.doesNotMatch(publishedPackageVisualCaption(entry), /تأییدشده|تأیید بالینی/);
  }
  const family = registry.entries.find((e: {productKey: string}) => e.productKey.startsWith('family:'));
  assert.equal(lookup('base', family.productKey.slice(7)), undefined);
  assert.equal(lookup('family', 'bb-cold-goldaru'), undefined);
  assert.equal(lookup('family', 'unpublished-product'), undefined);
});

test('card lookup rejects malformed publication data and ambiguous keys', () => {
  const first = registry.entries.find((e: {productKey: string}) => e.productKey.startsWith('family:'));
  const id = first.productKey.slice(7);
  for (const patch of [
    { path: 'https://example.com/image.jpg' },
    { path: '/assets/images/published-products/' + '0'.repeat(64) + '.jpg' },
    { path: '/assets/images/published-products/../private.webp' },
    { sha256: null }, { visualKind: 'unknown' }, { publicationAuthorizedOn: null },
    { clinicalApprovalGranted: true },
  ]) {
    const resolve = createPublishedPackageVisualLookup({ ...registry, entries: [{ ...first, ...patch }] });
    assert.equal(resolve('family', id), undefined);
  }
  assert.equal(createPublishedPackageVisualLookup({ ...registry, schemaVersion: 2 })('family', id), undefined);
  assert.equal(createPublishedPackageVisualLookup({ ...registry, publicationScope: 'private_review' })('family', id), undefined);
  assert.equal(createPublishedPackageVisualLookup({ ...registry, entries: [first, first] })('family', id), undefined);
});

test('reconstruction retains its visual provenance on product cards', () => {
  for (const entry of registry.entries.filter((e: {visualKind: string}) => e.visualKind === 'reference_reconstruction')) {
    const [origin, id] = entry.productKey.split(':');
    const visual = lookup(origin, id);
    assert.ok(visual);
    assert.equal(publishedPackageVisualCaption(visual), entry.labelTextVerified === false ? 'بازسازی تصویری بسته · متن برچسب معتبر نیست' : 'بازسازی تصویری بسته');
  }
});

test('Calcicare 200 mL duplicate card uses the exact existing published package reference only', () => {
  const reference = lookup('family', 'kharazmi-calcicare-200');
  assert.ok(reference);
  assert.equal(reference.sha256, '60b0e1e7d693207c98b17fae23107ed664632bc9f81193f0fee28a6fd77d025d');
  assert.equal(reference.clinicalApprovalGranted, false);
  assert.deepEqual(publishedPackageVisualFor('base', 'kharazmi-calcicare'), reference);
  assert.equal(lookup('base', 'kharazmi-calcicare'), undefined);
  assert.equal(publishedPackageVisualFor('family', 'kharazmi-calcicare'), undefined);
  assert.equal(publishedPackageVisualFor('base', 'kharazmi-calcicare-200'), undefined);
});

test('V122 exact previously published supplement photos are linked without duplicating image bytes', () => {
  for (const [origin, id, sourceKey, sha256, path] of [
    ['base', 'pharmanutra-sideral-gocce', 'variant:var_iron_sideral', 'f00d3c3c9b9d05c64fbbac251f0950f7562ca7abbdbf926e99916bce946ea324', '/assets/images/products/sideral-gocce.webp'],
    ['family', 'vivakids-multivitamin-drops-30', 'variant:var_multi_vivakids_drops', '5dc41541e508ce6a2947080f27ec7673e67e3cf39d1102326489ada001ca6070', '/assets/images/products/vivakids-multivitamin-drops-30.webp'],
  ] as const) {
    const visual = publishedPackageVisualFor(origin, id);
    assert.ok(visual);
    assert.equal(visual.productKey, sourceKey);
    assert.equal(visual.sha256, sha256);
    assert.equal(visual.path, path);
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.visualKind, 'photographic_reference');
    assert.equal(lookup(origin, id), undefined);
    assert.equal(publishedPackageVisualFor(origin === 'base' ? 'family' : 'base', id), undefined);
  }
  assert.equal(publishedPackageVisualFor('family', 'fefol-kids-immunity-120'), undefined);
});


test('V127 approved package reconstructions are exact-key illustrations, never verified labels', () => {
  for (const [origin, id, hash] of [["base","aptamil-1","1fd986814fd5cbe72c43520a0a7929d345cd77df06b48063cbb24c322f2ce30e"],["family","aptamil-ha1-400","7b7d9a1eb4e007bcdb8506279ae83159987aed29c10b44bd916bb46ce8930a4b"]] as const) {
    const visual = publishedPackageVisualFor(origin, id);
    assert.ok(visual);
    assert.equal(visual.sha256, hash);
    assert.equal(visual.path, '/assets/images/published-products/' + hash + '.png');
    assert.equal(visual.labelTextVerified, false);
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.equal(visual.visualKind, 'reference_reconstruction');
    assert.match(publishedPackageVisualCaption(visual), /متن برچسب معتبر نیست/);
    assert.equal(publishedPackageVisualFor(origin === 'base' ? 'family' : 'base', id), undefined);
  }
});


test('Irofix 150 mL Iranian market visual uses only the exact existing authorized variant', () => {
  const visual = publishedPackageVisualFor('family', 'dayonix-irofix-syrup-150');
  assert.ok(visual);
  assert.equal(visual.productKey, 'variant:var_iron_irofix_syrup');
  assert.equal(visual.sha256, 'b3ef359b7c016d757a543b97723871e80945249ab01ad633f0edd098afaecd19');
  assert.equal(visual.path, '/assets/images/products/irofix-syrup-150.webp');
  assert.equal(visual.visualKind, 'photographic_reference');
  assert.equal(visual.clinicalApprovalGranted, false);
  assert.equal(lookup('family', 'dayonix-irofix-syrup-150'), undefined);
  assert.equal(publishedPackageVisualFor('base', 'dayonix-irofix-syrup-150'), undefined);
  assert.notEqual(publishedPackageVisualFor('family', 'dayonix-irofix-drops-30')?.sha256, visual.sha256);
  assert.equal(publishedPackageVisualFor('family', 'dayonix-irofix-forte-drops-30'), undefined);
});


test('V128 Clovyraz historical reconstruction is exact-key and not label evidence', () => {
  const visual = publishedPackageVisualFor('family', 'cloviraz-razan-120');
  assert.ok(visual);
  assert.equal(visual.sha256, '3f72e2b27f4d1baef154e4a25d8b950e68870886a8a4823e63975bab7ba363a5');
  assert.equal(visual.visualKind, 'reference_reconstruction');
  assert.equal(visual.labelTextVerified, false);
  assert.equal(visual.clinicalApprovalGranted, false);
  assert.match(publishedPackageVisualCaption(visual), /متن برچسب معتبر نیست/);
  assert.equal(publishedPackageVisualFor('base', 'cloviraz-razan-120'), undefined);
  assert.equal(publishedPackageVisualFor('family', 'zoviramin-amin-120'), undefined);
});


test('2026-12-15 owner reconstructions remain exact-key recognition visuals and Osteocare stays held', () => {
  for (const [origin,id,hash] of [["base","aptamil-pepti-2","7017fd4d8f22d21aa0180779984bf1d2e36110d69603ea04ec2a39fa8215816c"],["family","pre-aptamil-400","62380a2bdaae2e17082efae9a4ef5b2aeeaeebf1499e746a518ffc7a8c4d8080"],["base","biogaia-drops","2eff22dcbb85e8240611593074273add8c680d874d64cd4c1c0990f40d70496e"]] as const) {
    const visual = publishedPackageVisualFor(origin,id);
    assert.ok(visual);
    assert.equal(visual.sha256,hash);
    assert.equal(visual.labelTextVerified,false);
    assert.equal(visual.clinicalApprovalGranted,false);
    assert.equal(visual.visualKind,'reference_reconstruction');
    assert.match(publishedPackageVisualCaption(visual), /متن برچسب معتبر نیست/);
    assert.equal(publishedPackageVisualFor(origin === 'base' ? 'family' : 'base', id),undefined);
  }
  assert.equal(publishedPackageVisualFor('base','vitabiotics-osteocare'),undefined);
});


test('NutriBiscuit owner-approved reconstruction is an exact-key recognition visual, not a verified label', () => {
  const visual = publishedPackageVisualFor('family','cerelac-nutribiscuit');
  assert.ok(visual);
  assert.equal(visual.sha256,'46fd9ca9a1a17a2eb055303ab918070e11387d982699b5e4ff80d7c0aba411c3');
  assert.equal(visual.path,'/assets/images/published-products/46fd9ca9a1a17a2eb055303ab918070e11387d982699b5e4ff80d7c0aba411c3.webp');
  assert.equal(visual.visualKind,'reference_reconstruction');
  assert.equal(visual.labelTextVerified,false);
  assert.equal(visual.clinicalApprovalGranted,false);
  assert.match(publishedPackageVisualCaption(visual), /متن برچسب معتبر نیست/);
  assert.equal(publishedPackageVisualFor('base','cerelac-nutribiscuit'),undefined);
});

test('Regular Irofix owner-approved reconstruction resolves only to its 30 mL drops key and is not verified label evidence', () => {
  const visual = publishedPackageVisualFor('family','dayonix-irofix-drops-30');
  assert.ok(visual);
  assert.equal(visual.sha256,'0c553d12c06b03ce5d0e63121b54bfebd6597e6ad393948843f0b8202ff4bda2');
  assert.equal(visual.path,'/assets/images/published-products/0c553d12c06b03ce5d0e63121b54bfebd6597e6ad393948843f0b8202ff4bda2.webp');
  assert.equal(visual.visualKind,'reference_reconstruction');
  assert.equal(visual.labelTextVerified,false);
  assert.equal(visual.clinicalApprovalGranted,false);
  assert.match(publishedPackageVisualCaption(visual), /متن برچسب معتبر نیست/);
  assert.equal(publishedPackageVisualFor('base','dayonix-irofix-drops-30'),undefined);
  assert.notEqual(publishedPackageVisualFor('family','dayonix-irofix-forte-drops-30')?.sha256,visual.sha256);
  assert.notEqual(publishedPackageVisualFor('family','dayonix-irofix-syrup-150')?.sha256,visual.sha256);
});


test('Irox original hair shampoo visual resolves only to the exact product and is not label evidence', () => {
  const visual = publishedPackageVisualFor('base','irox-sweet-sleep-shampoo');
  assert.ok(visual);
  assert.equal(visual.sha256,'472c0103bd03ce1e72160ffc2eac6938d232e4bd3731fcdc4ed22ed8e6275d69');
  assert.equal(visual.visualKind,'photographic_reference');
  assert.equal(visual.labelTextVerified,false);
  assert.equal(visual.clinicalApprovalGranted,false);
  assert.equal(publishedPackageVisualFor('family','irox-sweet-sleep-shampoo'),undefined);
});


test('Irox original image does not resolve the underlying source conflict or label approval', () => {
  const catalog = JSON.parse(readFileSync(new URL('../data/clinical-rules/unified-product-review.json', import.meta.url), 'utf8'));
  const row = catalog.items.find((p: {key: string}) => p.key === 'base:irox-sweet-sleep-shampoo');
  assert.ok(row);
  assert.equal(row.sourceStatus, 'conflict');
  assert.equal(row.pack, null);
  assert.equal(row.reportedIdentity, null);
  assert.equal(row.labelVerified, false);
  assert.equal(row.clinicalApproved, false);
  assert.equal(row.photoApproved, false);
  const visual = publishedPackageVisualFor('base', 'irox-sweet-sleep-shampoo');
  assert.ok(visual);
  assert.match(publishedPackageVisualCaption(visual), /وزن و متن برچسب تأیید نشده/);
});


test('Three exact market reference photos retain clinical conflicts and visible recognition-only warnings', () => {
  const catalog = JSON.parse(readFileSync(new URL('../data/clinical-rules/unified-product-review.json', import.meta.url), 'utf8'));
  const conflicts = JSON.parse(readFileSync(new URL('../data/clinical-rules/catalog-storage-brand-review.json', import.meta.url), 'utf8'));
  for (const [key, hash] of [["base:osteo-quinone-syrup","95d46fc004f948c75e0fb0aec7258dcd567c56d35174322dc9c2ed40c29c0660"],["base:sanostol-omega3","da63a21e4722038e360116088de6d4d5461a1d1fded0550286a212c7ae665812"],["base:eurhovital-omega3-zinc-kids","53484a787a598c365d0f377bf6f26729bd875226e740e4395566dda37f1d65ac"]] as const) {
    const id = key.slice(5);
    const visual = publishedPackageVisualFor('base', id);
    assert.ok(visual);
    assert.equal(visual.sha256, hash);
    assert.equal(visual.identityConflictReferenceOnly, true);
    assert.equal(visual.labelTextVerified, false);
    assert.equal(visual.clinicalApprovalGranted, false);
    assert.match(publishedPackageVisualCaption(visual), /فرمول و غلظت تأیید نشده/);
    const row = catalog.items.find((p: {key: string}) => p.key === key);
    assert.ok(row && row.labelVerified === false && row.clinicalApproved === false && row.photoApproved === false);
    assert.ok(conflicts.identityConflicts.some((p: {key: string; status: string})=>p.key===key && p.status==='unresolved'));
    assert.equal(publishedPackageVisualFor('family', id), undefined);
    for (const patch of [{identityConflictReferenceOnly: false}, {labelTextVerified: true}, {sha256:'0'.repeat(64), path:'/assets/images/published-products/'+'0'.repeat(64)+'.jpg'}]) {
      const resolve = createPublishedPackageVisualLookup({...registry,entries:[{...visual,...patch}]});
      assert.equal(resolve('base',id), undefined);
    }
  }
  for (const key of ["base:eurhovital-ferrokids","base:eurhovital-kinder-multivitamin","base:intrapharm-fefol-kids","base:sanostol-plus-iron"]) assert.equal(publishedPackageVisualFor('base', key.slice(5)), undefined);
});


test('owner-selected Salbutrex 200-dose reference is exact-key visual only', () => {
  const v = publishedPackageVisualFor('family', 'salbutamol-jaber-mdi-200');
  assert.ok(v);
  assert.equal(v.sha256, 'e04ef904a17a461b2e036979fde28005f22688ba17027e27f2cb448cdb9702d4');
  assert.equal(v.visualKind, 'package_reference');
  assert.equal(v.labelTextVerified, false);
  assert.equal(v.clinicalApprovalGranted, false);
  assert.match(publishedPackageVisualCaption(v), /متن برچسب تأیید نشده/);
  assert.notEqual(publishedPackageVisualFor('family','asmasol-arang-mdi-200')?.sha256, v.sha256);
  assert.notEqual(publishedPackageVisualFor('family','starix-pars-mdi-200')?.sha256, v.sha256);
});

test('owner-approved loratadine and salbutamol representatives disclose the source brand and never bind as exact product photos', () => {
  const representatives = JSON.parse(readFileSync(new URL('../data/catalog-review/family-representative-visuals.json', import.meta.url), 'utf8'));
  for (const [key, brand, hash] of [
    ['family:loratadine-tehranchemie-60', 'داروپخش', '056de1536c659270e7d69962a204d8aadec4d2a73915f21d04e49f6c26f1e3a8'],
    ['family:salbutamol-daroupakhsh-120', 'البرز دارو', '3611c30b2183cf39e454d70c0d9dca6dfce5908bc19a406d20d1e0b7c492f5f8'],
  ] as const) {
    const row = representatives.entries.find((item: {productKey:string}) => item.productKey === key);
    assert.ok(row);
    assert.equal(row.sha256, hash);
    assert.equal(row.visualKind, 'family_representative');
    assert.equal(row.ownerVisualApproved, true);
    assert.equal(row.clinicalApprovalGranted, false);
    assert.equal(row.labelTextVerified, false);
    assert.match(row.sourceName, new RegExp(brand));
    assert.ok(row.otherBrandNames?.length);
    assert.equal(publishedPackageVisualFor('family', key.slice(7)), undefined);
  }
});

test('Picovi and Liposic retain different source-brand identities in representative gallery only', () => {
  const representatives = JSON.parse(readFileSync(new URL('../data/catalog-review/family-representative-visuals.json', import.meta.url), 'utf8'));
  for (const [key, source, hash] of [
    ['family:picolaxin-behsa-15','پیکووی الحاوی','45d11edc3e0fc01f0014e81e427e3ef822c01738250a957a7835db22f24c2acc'],
    ['family:carbomer-sina-gel-10','لیپوزیک','dddaa7ac9ff3570a1edfaa5ba46d0132ec51fecf382f58a59fd617d17f8cf628'],
  ] as const) {
    const item = representatives.entries.find((row: {productKey: string}) => row.productKey === key);
    assert.ok(item);
    assert.equal(item.sha256,hash);
    assert.match(item.sourceName,new RegExp(source));
    assert.equal(item.labelTextVerified,false);
    assert.equal(item.clinicalApprovalGranted,false);
    assert.equal(item.visualKind,'family_representative');
    assert.equal(publishedPackageVisualFor('family',key.slice(7)),undefined);
  }
});

test('amoxicillin and co-amoxiclav reuse published package bytes only as strength-disclaimed gallery representatives', () => {
  const representatives = JSON.parse(readFileSync(new URL('../data/catalog-review/family-representative-visuals.json', import.meta.url), 'utf8'));
  for (const [key, source, strength] of [
    ['family:amoxicillin-kowsar','family:faramox-bd-200','200 mg/5 mL'],
    ['family:coamoxiclav-tehranchemie-125','family:clavicillin-kowsar','400 mg + 57 mg/5 mL'],
  ] as const) {
    const row = representatives.entries.find((x: {productKey: string}) => x.productKey === key);
    const original = registry.entries.find((x: {productKey: string}) => x.productKey === source);
    assert.ok(row && original);
    assert.equal(row.path, original.path);
    assert.equal(row.sha256, original.sha256);
    assert.equal(row.sourceProductKey, source);
    assert.ok(row.sourceName.includes(strength));
    assert.ok(row.otherBrandNames.length);
    assert.match(row.limitation,/دوز|قدرت/);
    assert.equal(row.clinicalApprovalGranted,false);
    assert.equal(row.labelTextVerified,false);
    assert.equal(publishedPackageVisualFor('family',key.slice(7)),undefined);
  }
});

test('one medicine representative can list different package brands without clinical aliasing', () => {
  const gallery = JSON.parse(readFileSync(new URL('../data/catalog-review/family-representative-visuals.json', import.meta.url), 'utf8'));
  const expected: Record<string,string[]> = {"family:flutizox-jaber-mdi-50":["family:flixotide-armad-mdi-125"],"family:loratadine-tehranchemie-60":["family:loratadine-nixada-60"],"family:salbutamol-daroupakhsh-120":["family:salbutamol-kharazmi-120","family:salbutamol-emad-120"],"family:amoxicillin-kowsar":["family:amorax-dana-125"],"family:pulmicort-cobel-neb-05":["family:pulmicort-cobel-neb-025"],"family:ondansetron-exir":["family:ondansetron-asa","family:ondansetron-daroupakhsh"],"family:catosin-plus-sina-mdi-25-125":["family:seroflo-koushan-mdi-25-125"],"family:zimexir-exir":["family:azithromycin-toliddaru","family:azithromycin-farabi"],"family:domperidone-sinapishgam-120":["family:domperidone-nona-100","family:domperidone-ofogh-200"],"family:mebendazole-nikan-100":["family:mebendazole-mehr-100","family:mebendazole-rouz-100","family:mebendazole-modava-100"],"family:cephalexin-dana-125":["family:cephalexin-dana-250","family:cephalexin-jaber-125","family:cephalexin-jaber-250","family:cephalexin-loghman-125","family:cephalexin-loghman-250","family:cephalexin-kowsar-125","family:cephalexin-kowsar-250"],"family:acetaminophen-pharmachemi-rectal-125":["family:acetaminophen-pharmachemi-rectal-325","family:acetaminophen-daroupakhsh-rectal-325"],"family:simethicone-amin":["family:dimetin-toliddaru","family:dimetimax-shahrdaru","family:dicolic-kharazmi","family:dicolic-gut-kharazmi","family:salinal-sehat"],"family:phenolglycerin-hannan-10":["family:phenolglycerin-kimiagar-10"],"family:clotrimazole-tehranchemie-cream-15":["family:clotrimazole-parsdaru-cream-15"],"family:hydrocortisone-irandarou-cream-15":["family:hydrocortisone-toliddaru-cream-15","family:dermid-pouber-cream-15"],"family:betazone-caspian-oint-15":["family:betamethasone-behsa-oint-15"],"family:alenda-sina-400":["family:albendazole-cipla-400","family:kingazole-rayan-400"]};
  for (const item of gallery.entries) {
    assert.deepEqual(item.representedProductKeys,expected[item.productKey]);
    if (expected[item.productKey]) {
      assert.ok(item.otherBrandNames.length);
      assert.equal(item.labelTextVerified,false);
      assert.equal(item.clinicalApprovalGranted,false);
      for (const key of expected[item.productKey]) {
        assert.equal(publishedPackageVisualFor('family',key.slice(7)),undefined);
      }
    }
  }
});

test('Dextromethorphan generic syrup and Tylofen suspension are gallery-only references, not exact Exir/Minophen packs', () => {
  const gallery=JSON.parse(readFileSync(new URL('../data/catalog-review/family-representative-visuals.json',import.meta.url),'utf8'));
  for(const [key,source,sha] of [
    ['family:dextromethorphan-exir-60','unassigned:dextromethorphan-120','4968e33511e4d30b4814066e252f1cbb3dfa5f6d45c368d59061e3b1ca761ec3'],
    ['family:minophen-minoo','family:tylofen-exir','d4c4edc65e8757ca5c78d1b1fd6d8cc436f5e213b3680d42cedb09a9b3b95ffd'],
  ] as const){
    const row=gallery.entries.find((x:{productKey:string})=>x.productKey===key);
    assert.ok(row);
    assert.equal(row.sha256,sha);
    assert.equal(row.sourceProductKey,source);
    assert.equal(row.visualKind,'family_representative');
    assert.equal(row.labelTextVerified,false);
    assert.equal(row.clinicalApprovalGranted,false);
    assert.equal(publishedPackageVisualFor('family',key.slice(7)),undefined);
    assert.match(row.limitation,/بسته|سازنده/);
  }
});
