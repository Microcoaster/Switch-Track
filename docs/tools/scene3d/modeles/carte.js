// Ce que carte.py lit : le modèle 3D de la carte et ses pastilles, exportés du projet EasyEDA Pro.
//
//     cp hardware/easyeda/MicroCoaster-SwitchTrack.eprj2 copie.eprj2
//     easyeda-pro open --path <dossier>/copie.eprj2 --mode half_offline
//     easyeda-pro invoke --session <session> --code-file docs/tools/scene3d/modeles/carte.js --timeout 560000 --args '{"d":"<dossier>"}'
//
// Écrit <dossier>/carte3d.zip et <dossier>/pads.json. Toujours sur une copie : le projet publié ne bouge pas.
await eda.dmt_Project.waitForReady();
const carte = (await eda.dmt_Board.getAllBoardsInfo()).find(b => /Switch Track/.test(b.name));
const onglet = await eda.dmt_EditorControl.openDocument(carte.pcb.uuid);
await eda.dmt_EditorControl.waitForDocumentReady(onglet);
await new Promise(ok => setTimeout(ok, 8000));
const mm = v => +(v * 0.0254).toFixed(3), d = __CLI__.args.d;
const ligne = (nom, p) => { const j = JSON.parse(JSON.stringify(p)); return [nom, j.padNumber, j.layer, mm(j.x), mm(j.y), j.rotation, j.pad, j.hole, j.net]; };
const pads = [], pieces = await eda.pcb_PrimitiveComponent.getAll();
for (const c of pieces) for (const p of await eda.pcb_PrimitiveComponent.getAllPinsByPrimitiveId(c.getState_PrimitiveId()) || []) pads.push(ligne(c.getState_Designator(), p));
// les points de test et le pont JP1 ne sont pas des composants
for (const p of await eda.pcb_PrimitivePad.getAll()) if (!JSON.parse(JSON.stringify(p)).parentComponentPrimitiveId) pads.push(ligne('', p));
await eda.sys_FileSystem.saveFileToFileSystem(d + '/pads.json', new File([JSON.stringify(pads)], 'pads.json'));
const f = await eda.pcb_ManufactureData.get3DFile('carte', 'obj', ['Component Model', 'Silkscreen'], 'Parts', true);
await eda.sys_FileSystem.saveFileToFileSystem(d + '/carte3d.zip', f);
return { pieces: pieces.length, pastilles: pads.length, modele: f.size };
