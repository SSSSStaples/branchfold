import {copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';

export const LAYOUT_SCHEMA_VERSION = 1;
const validColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);

export function sanitizeLayout(layout) {
  if (!layout || typeof layout !== 'object' || typeof layout.spots !== 'object' || !layout.spots ||
      !Array.isArray(layout.edges) || !Number.isSafeInteger(layout.nextIndex)) throw Error('The layout cannot be saved.');
  const spots = {};
  for (const [id, spot] of Object.entries(layout.spots)) {
    if (!/^[a-z0-9_-]{1,64}$/i.test(id) || !Array.isArray(spot?.position) || spot.position.length !== 2 ||
        spot.position.some(value => !Number.isFinite(value) || Math.abs(value) > 1e7)) throw Error('Invalid node position.');
    spots[id] = {position:[...spot.position],temp:!!spot.temp,hidden:!!spot.hidden,manual:!!spot.manual};
    if (spot.temp && spot.starLevel === 2) spots[id].starLevel = 2;
    if (validColor(spot.color)) spots[id].color = spot.color;
  }
  if (Object.keys(spots).length > 1000 || layout.edges.length > 1000 ||
      layout.edges.some(edge => !Array.isArray(edge) || edge.length !== 2 || !edge.every(id => Object.hasOwn(spots,id)))) {
    throw Error('Invalid connection.');
  }
  const edges = layout.edges.map(edge => [...edge]);
  const edgeStyles = {};
  for (const edge of edges) {
    const key = JSON.stringify(edge);
    const item = layout.edgeStyles?.[key];
    if (!item) continue;
    const style = {};
    if (validColor(item.color)) style.color = item.color;
    if (Array.isArray(item.bend) && item.bend.length === 2 &&
        item.bend.every(value => Number.isFinite(value) && Math.abs(value) <= 1e7)) style.bend = [...item.bend];
    edgeStyles[key] = style;
  }
  const result = {schemaVersion:LAYOUT_SCHEMA_VERSION,spots,edges,edgeStyles,nextIndex:layout.nextIndex};
  if (['light','cream','sage'].includes(layout.theme)) result.theme=layout.theme;
  if (typeof layout.grouping==='boolean') result.grouping=layout.grouping;
  if (Number.isSafeInteger(layout.paletteVersion) && layout.paletteVersion >= 0) result.paletteVersion=layout.paletteVersion;
  if (Number.isSafeInteger(layout.autoChainVersion) && layout.autoChainVersion >= 0) result.autoChainVersion=layout.autoChainVersion;
  if (typeof layout.branchAnchor === 'string' && Object.hasOwn(spots,layout.branchAnchor)) result.branchAnchor=layout.branchAnchor;
  if (Array.isArray(layout.seenIds)) result.seenIds = layout.seenIds.filter(id => Object.hasOwn(spots,id));
  if (Array.isArray(layout.autoEdges)) result.autoEdges = layout.autoEdges.filter(key => typeof key === 'string');
  return result;
}

export function migrateLayout(value) {
  if (!value || typeof value !== 'object') throw Error('Invalid Branchfold layout data.');
  const version = value.schemaVersion ?? 0;
  if (version > LAYOUT_SCHEMA_VERSION) throw Error(`Branchfold layout version ${version} is newer than this build supports.`);
  return sanitizeLayout(value);
}

export function layoutPath(directory, chat) {return join(directory,`${chat}.json`);}

export function loadLayout(directory, chat) {
  const primary = layoutPath(directory,chat);
  const backup = `${primary}.bak`;
  let primaryError;
  if (existsSync(primary)) {
    try {return {layout:migrateLayout(JSON.parse(readFileSync(primary,'utf8'))),recovered:false};}
    catch (error) {primaryError=error;}
  }
  if (existsSync(backup)) {
    try {
      const layout=migrateLayout(JSON.parse(readFileSync(backup,'utf8')));
      copyFileSync(backup,primary);
      return {layout,recovered:true};
    }
    catch { /* Report the primary failure below. */ }
  }
  if (primaryError) throw Error(`Branchfold layout is damaged and no valid backup is available: ${primaryError.message}`);
  return {layout:null,recovered:false};
}

export function saveLayout(directory, chat, layout) {
  const clean = sanitizeLayout(layout);
  mkdirSync(directory,{recursive:true});
  const primary = layoutPath(directory,chat);
  const backup = `${primary}.bak`;
  const temporary = `${primary}.${randomUUID()}.tmp`;
  writeFileSync(temporary,JSON.stringify(clean),'utf8');
  try {
    if (existsSync(primary)) copyFileSync(primary,backup);
    renameSync(temporary,primary);
  } catch (error) {
    try {if (existsSync(temporary)) renameSync(temporary,`${temporary}.failed`);} catch { /* Preserve original error. */ }
    throw error;
  }
  return clean;
}
