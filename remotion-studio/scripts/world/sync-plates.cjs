#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const STUDIO_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(STUDIO_ROOT, '..');
const SRC_PLATES_DIR = path.join(REPO_ROOT, 'world-kit', 'plates', 'ep01');
const DST_PLATES_DIR = path.join(STUDIO_ROOT, 'public', 'assets', 'plates');
const REGISTRY_OUT = path.join(STUDIO_ROOT, 'src', 'lib', 'world', 'plates-data.json');

const PLACEHOLDER_BYTES_THRESHOLD = 45 * 1024;

function copyFileEnsured(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function isPlaceholderPlate(plateDir, plate) {
  // Phase 0 placeholder layers are lightweight ~20-30 KB grey PNGs.
  // Once final painted layers land, stage/sky/mid layers are significantly larger.
  const sizes = plate.layers.map((l) => fs.statSync(path.join(plateDir, l.file)).size);
  return sizes.every((sz) => sz < PLACEHOLDER_BYTES_THRESHOLD);
}

function collectReferencedFiles(plate) {
  const files = [];
  for (const layer of plate.layers || []) {
    files.push({ kind: `layer:${layer.name}`, rel: layer.file });
  }
  for (const [vname, vmap] of Object.entries(plate.variants || {})) {
    for (const [lname, rel] of Object.entries(vmap || {})) {
      files.push({ kind: `variant:${vname}/${lname}`, rel });
    }
  }
  for (const [mname, rel] of Object.entries(plate.masks || {})) {
    files.push({ kind: `mask:${mname}`, rel });
  }
  for (const ins of plate.inserts || []) {
    for (const [fk, rel] of Object.entries(ins.files || {})) {
      files.push({ kind: `insert:${ins.id}/${fk}`, rel });
    }
  }
  return files;
}

function main() {
  const finalOnly = process.argv.includes('--final-only');
  if (!fs.existsSync(SRC_PLATES_DIR)) {
    console.error(`sync-plates: source directory not found: ${SRC_PLATES_DIR}`);
    process.exit(1);
  }

  const plateDirs = fs
    .readdirSync(SRC_PLATES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const synced = {};
  const skipped = [];

  for (const id of plateDirs) {
    const srcDir = path.join(SRC_PLATES_DIR, id);
    const plateJsonPath = path.join(srcDir, 'plate.json');
    if (!fs.existsSync(plateJsonPath)) {
      skipped.push(`${id} (no plate.json)`);
      continue;
    }

    const plate = JSON.parse(fs.readFileSync(plateJsonPath, 'utf8'));
    if (!Array.isArray(plate.layers) || plate.layers.length === 0) {
      skipped.push(`${id} (concept-only: no layers defined)`);
      continue;
    }

    // Fail loudly if any layer/variant/mask/insert file named in plate.json is missing.
    const refs = collectReferencedFiles(plate);
    const missing = [];
    for (const ref of refs) {
      const full = path.join(srcDir, ref.rel);
      if (!fs.existsSync(full)) {
        missing.push(`${ref.kind} -> ${ref.rel}`);
      }
    }
    if (missing.length > 0) {
      console.error(`sync-plates: FAIL for plate '${id}' — missing referenced file(s):`);
      for (const m of missing) {
        console.error(`  - ${m}`);
      }
      process.exit(1);
    }

    const placeholder = isPlaceholderPlate(srcDir, plate);
    if (finalOnly && placeholder) {
      skipped.push(`${id} (placeholder layers only; skipped by --final-only)`);
      continue;
    }

    const dstDir = path.join(DST_PLATES_DIR, id);
    copyFileEnsured(plateJsonPath, path.join(dstDir, 'plate.json'));
    for (const ref of refs) {
      copyFileEnsured(path.join(srcDir, ref.rel), path.join(dstDir, ref.rel));
    }

    synced[plate.id] = plate;
    const tag = placeholder ? 'placeholder layers' : 'final layers';
    console.log(`sync-plates: synced ${plate.id} (${refs.length} files, ${tag})`);
  }

  fs.mkdirSync(path.dirname(REGISTRY_OUT), { recursive: true });
  fs.writeFileSync(REGISTRY_OUT, JSON.stringify(synced, null, 2) + '\n', 'utf8');
  console.log(
    `sync-plates: wrote registry ${path.relative(REPO_ROOT, REGISTRY_OUT)} (${Object.keys(synced).length} plate(s)).`
  );
  if (skipped.length > 0) {
    console.log(`sync-plates: skipped ${skipped.join(', ')}`);
  }
}

main();
