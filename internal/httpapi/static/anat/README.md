# Anatomy asset set (`/static/anat/`)

Хүний биеийн давхаргын 3D загвар: арьс, өөхөн эд, булчин, холбогч эд, араг яс, дотор эрхтэн, судас, мэдрэл.
Эх сурвалж нь BodyParts3D (CC BY 4.0). Үзүүлэгч дээр доорх attribution-ийг заавал харуулна.
Нугас, нугасны мэдрэл, мэдрэлийн сүлжээ, мөч болон гавлын мэдрэлүүд, өвдөгний холбоос ба саран жийргэвч нь эх өгөгдөлд байхгүй тул **схемчилсэн** (flag `d`) байдлаар нэмэгдсэн; эдгээрийг «бодит сегментчилсэн өгөгдөл биш» гэж хэрэглэгчид тэмдэглэж харуулна.
Монгол нэрсийн ихэнх нь «дунд итгэлтэй» (`mq: "m"`) тул анатомийн багшаар хянуулах шаардлагатай.

## Source and licence

| | |
|---|---|
| Dataset | **BodyParts3D**, Database Center for Life Science (DBCLS), ROIS, Japan |
| Main release | 4.0 (2013-06-19), *is-a* tree, 99 % polygon-reduced OBJ set `isa_BP3D_4.0_obj_99.zip` (the *part-of* set is a strict subset) |
| Supplement | 3.0 (2011-09-15), `BodyParts3D_3.0_obj_99.zip`: the 82 structures that 4.0 lacks (list below), plus the T12 intervertebral disc concept id |
| Download | https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html |
| Licence | **CC BY 4.0**: https://creativecommons.org/licenses/by/4.0/ (licence page https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html, updated 2025-02-27; commercial use and redistribution allowed) |
| Reference | Mitsuhashi N, et al. *BodyParts3D: 3D structure database for anatomical concepts.* Nucleic Acids Res. 2009;37:D782-5. PMID 18835852 |

**Required attribution, to be shown in the viewer UI, for example in an info panel or the footer of the lab:**

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (modified)

The files are modified. The changes are listed under `dataset.modifications` and `derived` in `manifest.json` and in the sections below. Every GLB also carries the attribution in `asset.copyright`.

## Frame

glTF is Y-up, units are metres, and the feet are at y = 0. The body is centred on x = z = 0, faces **+z**, and its **left is at +x**. Height is 1.7195 m.
The dataset frame (mm, z-up, body-left +x, posterior +y) was mapped with X = x, Y = z, Z = −y, then scaled by 0.001. This is a proper rotation with no mirroring.
Checked by rendering: the heart apex, stomach and spleen are on the body's left, and the liver is on the right.

## Files

- Two tiers, `hi` (desktop) and `lo` (phones, or a first paint before `hi`), with the same 2,546 nodes and the same ids in both.
- No materials and no textures. Each node carries positions and 8-bit octahedral normals, compressed with **EXT_meshopt_compression** (no Draco).
- Positions are quantised per mesh (`hi` 14 bit, `lo` 13 bit).
  - Every node therefore has a dequantising translation and scale.
  - Use world matrices or `Box3.setFromObject` for bounds, never raw geometry bounds.
- Node name = part id = manifest `id`. The id is one of:
  - the BodyParts3D file id (`FJxxxx`, `FJxxxxM`);
  - the FMA id for 3.0 imports (`FMAxxxx`);
  - `HYPODERMIS`;
  - `D_…` for the schematic structures added in the second pass.
- Chunks with more than 150k hi triangles of **dataset** geometry are split by region: `headneck`, `trunk`, `upperlimb`, `lowerlimb`.
  - Schematic parts were added to the existing unsplit files (`cns_*`, `pns_*`, `connective_*`), so no file was renamed.
  - A part belongs to exactly one file per tier (manifest `file`).
- `meshopt_decoder.js` is meshoptimizer 1.3.0's `MeshoptDecoder` (MIT, © Arseny Kapoulkine), wrapped as a classic script that sets `window.MeshoptDecoder`.
  - It is needed because the production bundle `lab3d-r187.min.js` exposes `GLTFLoader.setMeshoptDecoder` but ships no decoder.

### Sizes

| chunk / group | nodes | hi file | hi MB | hi tris | lo file | lo MB | lo tris |
|---|---:|---|---:|---:|---|---:|---:|
| skin/all | 4 | `skin_hi.glb` | 0.19 | 44,959 | `skin_lo.glb` | 0.05 | 9,955 |
| fat/all | 1 | `fat_hi.glb` | 0.21 | 49,998 | `fat_lo.glb` | 0.05 | 9,998 |
| muscle_superficial/headneck | 56 | `muscle_superficial_headneck_hi.glb` | 0.34 | 60,487 | `muscle_superficial_headneck_lo.glb` | 0.12 | 11,547 |
| muscle_superficial/trunk | 32 | `muscle_superficial_trunk_hi.glb` | 0.50 | 106,836 | `muscle_superficial_trunk_lo.glb` | 0.13 | 19,348 |
| muscle_superficial/upperlimb | 54 | `muscle_superficial_upperlimb_hi.glb` | 0.25 | 41,970 | `muscle_superficial_upperlimb_lo.glb` | 0.10 | 7,482 |
| muscle_superficial/lowerlimb | 50 | `muscle_superficial_lowerlimb_hi.glb` | 0.29 | 52,098 | `muscle_superficial_lowerlimb_lo.glb` | 0.10 | 9,396 |
| muscle_deep/headneck | 80 | `muscle_deep_headneck_hi.glb` | 0.23 | 29,627 | `muscle_deep_headneck_lo.glb` | 0.12 | 6,127 |
| muscle_deep/trunk | 107 | `muscle_deep_trunk_hi.glb` | 0.89 | 174,871 | `muscle_deep_trunk_lo.glb` | 0.39 | 57,875 |
| muscle_deep/upperlimb | 52 | `muscle_deep_upperlimb_hi.glb` | 0.12 | 11,661 | `muscle_deep_upperlimb_lo.glb` | 0.08 | 4,799 |
| muscle_deep/lowerlimb | 68 | `muscle_deep_lowerlimb_hi.glb` | 0.15 | 15,174 | `muscle_deep_lowerlimb_lo.glb` | 0.11 | 5,884 |
| connective/all | 84 | `connective_hi.glb` | 0.37 | 43,072 | `connective_lo.glb` | 0.16 | 9,588 |
| skeleton/headneck | 74 | `skeleton_headneck_hi.glb` | 0.58 | 111,031 | `skeleton_headneck_lo.glb` | 0.18 | 20,027 |
| skeleton/trunk | 61 | `skeleton_trunk_hi.glb` | 0.67 | 135,826 | `skeleton_trunk_lo.glb` | 0.19 | 24,498 |
| skeleton/upperlimb | 64 | `skeleton_upperlimb_hi.glb` | 0.29 | 47,278 | `skeleton_upperlimb_lo.glb` | 0.12 | 8,670 |
| skeleton/lowerlimb | 64 | `skeleton_lowerlimb_hi.glb` | 0.24 | 35,652 | `skeleton_lowerlimb_lo.glb` | 0.11 | 6,536 |
| organs/headneck | 46 | `organs_headneck_hi.glb` | 0.30 | 53,439 | `organs_headneck_lo.glb` | 0.11 | 11,425 |
| organs/trunk | 253 | `organs_trunk_hi.glb` | 0.96 | 146,620 | `organs_trunk_lo.glb` | 0.43 | 29,662 |
| arteries/headneck | 157 | `arteries_headneck_hi.glb` | 0.44 | 57,326 | `arteries_headneck_lo.glb` | 0.29 | 22,934 |
| arteries/trunk | 335 | `arteries_trunk_hi.glb` | 0.81 | 96,524 | `arteries_trunk_lo.glb` | 0.54 | 34,570 |
| arteries/upperlimb | 86 | `arteries_upperlimb_hi.glb` | 0.22 | 26,086 | `arteries_upperlimb_lo.glb` | 0.14 | 8,456 |
| arteries/lowerlimb | 61 | `arteries_lowerlimb_hi.glb` | 0.16 | 20,396 | `arteries_lowerlimb_lo.glb` | 0.10 | 7,022 |
| veins/all | 395 | `veins_hi.glb` | 1.04 | 129,530 | `veins_lo.glb` | 0.66 | 45,242 |
| cns/all | 113 | `cns_hi.glb` | 0.78 | 141,675 | `cns_lo.glb` | 0.27 | 28,001 |
| pns/all | 249 | `pns_hi.glb` | 0.93 | 161,064 | `pns_lo.glb` | 0.48 | 49,282 |
| **total** | 2546 | 24 files | **10.97** | **1,793,200** | 24 files | **5.02** | **448,324** |

Limits: `hi` ≤ 28 MB / 1.8 M triangles, `lo` ≤ 9 MB / 450 k triangles. Both tiers fit; the `lo` triangle budget is nearly used up.
`manifest.json` is 630 KB raw and 122 KB gzipped. The Go server gzips `.json` automatically.

### Parts per chunk (level = row of the 9-level syllabus)

| level | chunk | mn | parts | of which schematic (`d`) |
|---|---|---|---:|---:|
| 1 | skin | Арьс | 4 (skin, eyebrow, hair of head, pubic hair) | 0 |
| 2 | fat | Өөхөн эд | 1 (`HYPODERMIS`) | 1 |
| 3 | muscle_superficial | Өнгөц булчин | 192 | 0 |
| 3 | muscle_deep | Гүн булчин | 307 | 0 |
| 4 | connective | Холбогч эд | 84 | 14 (knee) |
| 5 | skeleton | Араг яс | 263 | 0 |
| 6 | organs | Дотор эрхтэн | 299 | 0 |
| 7 | arteries | Артери | 639 | 0 |
| 7 | veins | Вен | 395 | 0 |
| 8 | cns | Төв мэдрэлийн систем | 113 | 2 (spinal cord, filum terminale) |
| 8 | pns | Захын мэдрэл | 249 | 213 |
| 9 | (cell level) | Эсийн түвшин | no 3D data; needs histology images or a separate schematic model | |

## `manifest.json` schema (`schema: 1`)

```
{
  schema: 1, generated: ISO time,
  dataset: { name, version, publisher, url, licence, licenceUrl, licencePage, attribution, modifications, reference },
  frame:   { units:"m", up:"+y", front:"+z", bodyLeft:"+x", feet:"y=0", height },
  derived: [ { id | flag | ids, note } ],                // what is not raw dataset geometry; `ids` = list of part ids the note covers
  chunks:  [ { id, level, mn, en } ],                    // display order = load order suggestion
  sys:     [ "articular","cardiovascular","digestive","endocrine","genital","integumentary",
             "lymphoid","muscular","nervous","respiratory","sense","skeletal","urinary" ],
  reg:     [ "head","neck","thorax","abdomen","pelvis","back","upper limb","lower limb","multi" ],
  files:   [ { path, tier:"hi"|"lo", chunk, group:"all"|"headneck"|"trunk"|"upperlimb"|"lowerlimb", bytes, nodes, tris } ],
  keys:    [ "id","fma","en","la","mn","mq","c","sys","reg","side","par","ctr","size","tris","file","flags" ],
  parts:   [ [ ...one array per part, values in `keys` order... ] ],
  groups:  { "FMAxxxx" | "D_…" | "CRANIAL_NERVES": [ en, la, mn ] }   // names of parent groups referenced by `par`
}
```

The second pass was purely additive:
- `schema` is still 1;
- `keys`, `sys`, `reg`, `chunks` and all 48 file paths are unchanged;
- all 2,317 earlier part ids keep their file, chunk and names.

The only correction is `FJ3211`. It is now named *Intervertebral disk of twelfth thoracic vertebra* («12-р цээжний нугаламын нугалам хоорондын жийргэвч»), with fma FMA13509 from release 3.0; it was a generic *Intervertebral disk*.

Part row fields:

| key | meaning |
|---|---|
| `id` | node name in the GLB |
| `fma` | FMA concept id (empty for 17 unnamed mirror files, for `HYPODERMIS` and for all `D_…` parts) |
| `en`, `la`, `mn` | English (dataset), Latin (TA98/TA2 form), Mongolian; empty string = unknown (never guessed) |
| `mq` | Mongolian name confidence: `h` = from a cited Mongolian source, `m` = composed from attested terms (needs review), `""` = none |
| `c` | chunk id |
| `sys`, `reg` | indices into `sys` / `reg` |
| `side` | `L`, `R` (body left / right) or `M` (midline / unpaired) |
| `par` | parent group id: the smallest *part-of* compound (else the *is-a* parent) as FMA id, or a `D_…` group for schematic parts (median nerve → `D_BRACHIAL_PLEXUS_R`, …); names in `groups` |
| `ctr`, `size` | world bbox centre and size in metres (from the `hi` geometry) |
| `tris` | `[hi, lo]` triangle counts |
| `file` | `[hiIndex, loIndex]` into `files` |
| `flags` | `s` = space or cavity, not tissue (ventricles and similar; hide or render as a ghost); `d` = derived / schematic, **not dataset geometry**; `3` = from release 3.0; `m` = mirror-named file; `x` = excluded from the catalogue (see «Засвар (review 1)»; the node stays in the GLB, viewers must skip it) |

Sided names are built by rule from the base term. Mongolian names take the prefix «Баруун …» or «Зүүн …», Latin names carry no side word, because the side is in `side`. Numbered names (ribs, vertebrae, teeth, digits, spinal nerves) are filled from templates: Arabic numerals in Mongolian, Roman numerals in Latin (spinal nerves keep the segment code, e.g. *Nervus spinalis C5*).

### Naming coverage (2,546 parts)

- Latin: 2,155.
- Mongolian: 1,725 (`h` 433, `m` 1,292).
- The 229 schematic parts:
  - every part has a Latin name;
  - 223 have a Mongolian name (`h` 145, `m` 78);
  - 6 are empty: iliohypogastric, sural and pudendal nerves, left and right, because no Mongolian source was found.
- Wording choices that a teacher should confirm, all taken from the earlier term table:
  - «цээжний» (sources also use «цээжний / цээжин»);
  - «сээрний» (also «сээр», «ууц»);
  - tibial = «шилбэний» (ICD-10 MN: «шаантны»);
  - radial = «цацрагийн» (ICD-10 MN: «шууны»);
  - vagus = «тэнэгч мэдрэл» (also «хэрэгч мэдрэл»);
  - menisci «саран жийргэвч», cruciate ligaments «чагтан холбоос», patellar ligament «тойгны өөрийн холбоос».
- Mongolian sources (Mongolian Wikipedia, Mongolian biology and anatomy teaching pages, ICD-10 MN) are listed in the pipeline's `terms_sources.txt` and `neuro/terms_neuro_sources.txt`. Terms that could not be attested were left empty.

### Засвар (review 1)

Metadata only: no GLB was rebuilt and no id was renamed. The corrections are made by `tools/anat/scripts/patch-review1.js` (idempotent; `run_all.sh` runs it right after `build.mjs`). The manifest keeps the same key set and 2,546 rows; naming coverage above is unchanged.

- **Sides swapped to match the geometry** (body left = +x; en, mn, side and fma move together): flexor pollicis brevis `FJ1469`/`FJ1469M`, brachium of superior colliculus `FJ1735`/`FJ1736`, middle pharyngeal constrictor `FJ2742`/`FJ2754`, ascending lumbar vein `FJ3493`/`FJ3589`.
- **Liver:** `FJ2823` (labelled *segment VIII*, but at the posterosuperior segment VII position; `FJ2824` is VIII) is now *Hepatovenous segment VII* («элэгний VII сегмент», *Segmentum hepatis VII*, FMA15745, parent FMA15749).
- **Regions:**
  - neck: common carotid arteries `FJ3564`, `FJ3483`; internal jugular veins `FJ3485`, `FJ3585`; platysma `FJ1558`, `FJ1587`; sternothyroid `FJ1575`, `FJ1597`;
  - thorax: brachiocephalic artery `FJ3417`; brachiocephalic veins `FJ3482`, `FJ3583`; subclavian veins `FJ3486`, `FJ3587` (like the subclavian arteries); intercostal muscles `FJ1451`, `FJ1454`, `FJ1454M`, `FJ1455`, `FJ1455M`;
  - pelvis: external anal sphincter `FJ1450`, `FJ1450M`, `FJ2543`, `FJ2548`.
- **Latin:** portal vein branches *Ramus dexter / sinister venae portae hepatis* (`FJ1913`, `FJ2405` / `FJ1893`, `FJ2404`); *Arteria gastrica dextra / sinistra* (`FJ3594` / `FJ3499`); *Arteria pulmonalis dextra / sinistra* (`FJ3019` / `FJ2924`).
- **Mongolian:** obturator nerves «Баруун / Зүүн бөглөрөх мэдрэл» (`D_N_OBTURATOR_R/L`, as in the muscle cards; `neuro/terms_neuro.tsv` updated). Semilunar cusps named after the valve, «уушгины их биеийн хавхлагын … хагас сарны хавтас» (`FJ2434`, `FJ2417`, `FJ2427`) and «аортын хавхлагын … хагас сарны хавтас» (`FJ2431` «баруун хойд (титэмгүй)», `FJ2426`, `FJ2435`).
- **Groups:** FMA7309 *Pulmo dexter* «Баруун уушиг», FMA7310 *Pulmo sinister* «Зүүн уушиг», FMA73703 / FMA73704 «зүрхний баруун / зүүн талын хана»; portal vein branch groups FMA15414 *Ramus dexter venae portae hepatis* and FMA15415 *Ramus sinister venae portae hepatis* (they carried the trunk's *Vena portae hepatis*).
- **Excluded with flag `x`** (also listed in `derived` with `flag: "x"`). The viewer catalogue is therefore 2,543 parts.
  - `FJ2409` (labelled *Hepatovenous segment VII*): a duplicate of `FJ2822` (segment VI); the mean distance between the two meshes is 2.0 / 2.5 mm (each way).
  - `FJ1858` (labelled *Hepatovenous segment IX*): a duplicate of `FJ2823` (segment VII); the mean distance is 1.4 / 2.0 mm.
  - `FJ2190` (labelled *Right fibular vein*): it lies in the left thigh, not the right leg. Its bbox mirrors `FJ2192` *Set of perforating veins* (right) within about 1 mm, so it is probably the left set. A teacher should confirm this before it is renamed and restored.
- **Review 3** (section 7 of the same script):
  - **Capital letters:** every Mongolian part and group name now starts with a capital letter (about 600 names, mostly midline organs and groups, began in lower case; lists that show names verbatim mixed both). Only a lower-case Cyrillic first letter is changed; names that start with a digit or a Roman numeral (*II хүзүүний нугалам*) stay as they are. The earlier sections now write capitalised names too.
  - **New Mongolian names** for structures the viewer labels by default, `mq` = `m` (composed from attested terms, needs review). Deltoid = «гурвалжин булчин», as the clavicular part already in the manifest:
    - `FJ1467` / `FJ1467M` *Pars acromialis musculi deltoidei* «Баруун / Зүүн гурвалжин булчингийн мөрний сэртний хэсэг» (acromion = «мөрний сэртэн»); group FMA34678;
    - `FJ1513` / `FJ1513M` *Pars spinalis musculi deltoidei* «Баруун / Зүүн гурвалжин булчингийн далны нурууны хэсэг» (spine of scapula = «далны нуруу»); group FMA34679;
    - `FJ1423` / `FJ1423M` *Tractus iliotibialis* «Баруун / Зүүн ташаа-шилбэний зам» (ilium «ташаа», tibia «шилбэ», tract «зам», as *Tractus opticus* «харааны зам»).
  - Mongolian coverage is now 1,731 parts (`h` 433, `m` 1,298). Still without a Mongolian name among the default labels: the gastrocnemius heads (`FJ1394`, `FJ1397` and mirrors); no attested Mongolian term was found.

## How the layers were made

### Classification

Chunks are assigned by rules on the FMA *is-a* tree, applied in this order:
1. skin;
2. 3.0 imports by name;
3. heart and liver sub-parts → organs;
4. artery (FMA50720) / vein (FMA50723) / nerve (FMA65132) / neuraxis (FMA256237);
5. ligament, tendon, membrane, retinaculum, aponeurosis, raphe, intervertebral disc and similar → connective;
6. bone (FMA5018) / cartilage (FMA55107) / tooth → skeleton;
7. muscle (FMA5022) → muscle;
8. everything else → organs.

**Superficial vs deep muscles** follow layer lists from Terminologia Anatomica / Gray's: the first layer under the deep fascia is superficial. A fallback for unlisted muscles casts rays inward from the skin and marks a muscle superficial when it is first hit for at least 15 % of its area or at least 20 cm².
**Region** comes from the name where possible, otherwise from the nearest bone, with trunk rules for back, pelvis (below the pelvic brim) and the thorax/abdomen split at the diaphragm.
**Side** comes from the name, otherwise from geometry.

### Derived and altered geometry

- **Skin (`FJ2810`)**: the dataset skin is a closed shell about 2 mm thick, made of an outer and an inner surface. Only the outer surface is kept. Each vertex was assigned to a surface by two tests: an outward ray hits deeper tissue first, and the normal points towards the nearest bone. Where the tests agreed the vertex was a seed; the rest were assigned by breadth-first fill from the seeds and smoothed.
  - Open borders remain only at the eye and nostril orifices.
- **Subcutaneous fat (`HYPODERMIS`, flag `d`)**: this layer is **schematic**, not segmented data. BodyParts3D has no adipose tissue.
  - Outer face = the skin's inner surface, inset 0.15 mm.
  - Inner face = offset inward by a region-typical thickness, clamped to the measured gap to the first muscle, bone, connective tissue or organ minus 0.8 mm, then smoothed.
  - Thickness p10 / median / p90 = 1.1 / 3.9 / 10.4 mm.
- **82 structures from release 3.0 (flag `3`)**: 4.0 lacks these, so they were imported from 3.0:
  - lung lobes;
  - latissimus dorsi, rectus abdominis, internal oblique, transversus abdominis, pyramidalis, quadratus lumborum, spinalis cervicis, multifidus, parts of longus colli;
  - all facial muscles;
  - masseter, temporalis and the pterygoids;
  - extensor digitorum brevis, dorsal interossei of the foot;
  - epicranial aponeurosis and inguinal ligaments.

  They were warped into 4.0 space with an inverse-distance displacement field fitted on 496 structures present in both releases (12 nearest, softening 25 mm). The leave-one-out residual is 2.7 mm on average, with a worst case of 30.5 mm.
- **17 files without a concept id (flag `m`)**: these are mirror copies. The name comes from the mirrored `…M` file, the side from geometry, and `fma` is left empty.
- **Clean-up**: welded on a 0.001 mm grid. Removed:
  - degenerate, duplicate and zero-area triangles;
  - debris islands under 0.1 mm² of area;
  - stray specks under 1 mm that hold less than 1 % of a file's triangles.

  In total 11,819 of 7.50 M raw triangles were dropped.

### Schematic nervous system and knee structures (flag `d`, ids `D_…`)

**Real data first.** Before generating anything, both BodyParts3D releases (4.0 *is-a* and *part-of* trees, and 3.0) were searched for meshes of the spinal cord, spinal nerves, plexuses, limb nerves, vagus, phrenic, sympathetic trunk, cruciate and collateral ligaments, menisci, intervertebral discs and ossicles. The results:
- **4.0** has intervertebral discs C2–L5 (already in `connective`) and the *Central canal of spinal cord*, which is only its upper 3.5 cm inside the medulla. Nothing else from the list exists.
- **3.0** adds nothing new apart from the T12 disc concept id (used for `FJ3211`, see above). Its concept list names *spinal cord* (FMA7647), but there is no mesh for it.
- **Ossicles** exist in neither release and were not drawn.

Everything else below is therefore **schematic**: generated from anatomical landmarks of the dataset meshes, not segmented. Each structure is an ordinary part with Latin, English and Mongolian names, `system`, `region`, `side`, `parent`, bbox and per-tier triangle counts. The `derived[]` array of the manifest carries one method note per group, with the exact `ids` it covers.

| group | parts | chunk | parent |
|---|---|---|---|
| Spinal cord, filum terminale | `D_SPINAL_CORD`, `D_FILUM_TERMINALE` | cns | — |
| Cauda equina (intradural L2–Co1 roots) | `D_CAUDA_EQUINA` | pns | — |
| 31 pairs of spinal nerves C1–C8, T1–T12, L1–L5, S1–S5, Co1 (roots, ganglion swelling, short trunk) | `D_SPN_<code>_<R/L>` | pns | `SPINAL_NERVES` |
| Intercostal T1–T11, subcostal T12 | `D_ICN_T<k>_<R/L>` | pns | the spinal nerve |
| Cervical plexus (C1–C4 loops), lesser occipital, great auricular, transverse cervical, supraclavicular, **phrenic** | `D_CERVICAL_PLEXUS_*`, `D_N_…` | pns | `D_CERVICAL_PLEXUS_*` |
| Brachial plexus trunks (superior, middle, inferior) and cords (lateral, posterior, medial) | `D_BP_…` | pns | `D_BRACHIAL_PLEXUS_*` |
| Musculocutaneous (→ lateral cutaneous nerve of forearm), axillary, radial (superficial and deep branches), median (palmar digital nerves), ulnar (deep branch, palmar digital nerves) | `D_N_…` | pns | brachial plexus / parent nerve |
| Lumbar plexus, iliohypogastric, ilioinguinal, genitofemoral, lateral cutaneous nerve of thigh, femoral (→ saphenous), obturator | `D_LUMBAR_PLEXUS_*`, `D_N_…` | pns | `D_LUMBAR_PLEXUS_*` |
| Lumbosacral trunk, sacral plexus, superior and inferior gluteal, sciatic → tibial (→ medial and lateral plantar, plantar digital) and common fibular (→ deep and superficial fibular), sural, pudendal | `D_N_…` | pns | `D_SACRAL_PLEXUS_*` / parent nerve |
| Vagus (with recurrent laryngeal), accessory, hypoglossal, glossopharyngeal, facial (temporal, zygomatic, buccal, marginal mandibular, cervical branches), vestibulocochlear, trigeminal (ganglion; V1 joins the dataset ophthalmic nerve) → maxillary, mandibular (→ inferior alveolar, lingual) | `D_N_…` | pns | `CRANIAL_NERVES` / parent nerve |
| Sympathetic trunk with ganglia | `D_SYMPATHETIC_TRUNK_*` | pns | — |
| Medial and lateral menisci, ACL, PCL, tibial and fibular collateral ligaments, patellar ligament | `D_MENISCUS_*`, `D_ACL_*`, `D_PCL_*`, `D_MCL_*`, `D_LCL_*`, `D_PATELLAR_LIGAMENT_*` | connective (sys `articular`) | `D_KNEE_JOINT_*` |

The 229 schematic parts take hi 155,018 and lo 46,236 triangles.

**Method.**
- **Vertebral canal.** The canal centreline is the largest inscribed circle in the ring plane of each vertebra, rejecting points inside bone.
- **Intervertebral foramina.** Found by an escape-ray search between adjacent vertebrae (and ribs at thoracic levels), then made symmetric left/right.
- **Spinal cord.** An elliptical tube from the lower end of the dataset medulla to the conus at L1–L2. Its width profile is 8–13 mm, with cervical (C4–T1) and lumbosacral (T11–L1) enlargements. Roots leave the cord at their segment and descend inside the canal to their foramen, so lower thoracic roots run 5–9 cm alongside the cord.
- **Peripheral nerves.** Routed through waypoints taken from three kinds of landmark:
  - bone landmarks: epicondyles, spiral groove, surgical and radial necks, carpal tunnel, Guyon canal, obturator canal, greater sciatic notch, fibular neck, malleoli;
  - artery centrelines: subclavian, axillary, brachial, radial, ulnar, femoral, popliteal, tibial, plantar;
  - the gaps between named muscle bellies: interscalene gap, psoas–iliacus groove, adductor magnus–biceps femoris, and others.
- **Relaxation.** Every path is then relaxed out of bone with a radius-plus-clearance push. Runs of samples inside bone are shifted as a unit to the cheaper side, so thin bones are passed rather than zig-zagged through. Where a nerve is meant to be superficial it is kept under the inner skin surface. Laplacian smoothing follows, and a final segment check makes sure no segment between two clear points passes through bone.
- **Tubes.** Each path is swept into a tapered tube directly at the hi and lo resolution, with realistic diameters: sciatic 10–12 mm, brachial plexus trunks 6 mm, digital nerves enlarged to at least 1.2 mm so they stay visible.
- **Menisci.** Wedge-shaped C-rings fitted per compartment between the tibial plateau (bottom) and the femoral condyle (top); the outer edge follows the plateau rim.
- **Ligaments.** Flattened bands or cords between notch, epicondyle, fibular-head, patellar-apex and tibial-tuberosity landmarks; their attachment ends touch bone by design.

**Checks** (pipeline `neuro_check.mjs` and `neuro_audit.json`) — all pass on both sides:
- ulnar nerve 8.7 mm posterior to the medial epicondyle (in the groove);
- radial nerve 14–17 mm posterior to the humeral shaft at mid-length and lateral at the lower third;
- common fibular nerve 15–17 mm lateral at the fibular neck;
- femoral nerve 12–20 mm lateral to the femoral artery below the inguinal ligament;
- tibial nerve behind the medial malleolus;
- sciatic nerve emerging below piriformis;
- right recurrent laryngeal nerve under the right subclavian artery, left one under the aortic arch.

Left/right symmetry over 113 pairs has a median mirrored distance of 1.4 mm. The largest differences are anatomical (phrenic 20 mm — the heart lies to the left —, vagus 12 mm, recurrent laryngeal 8.5 mm) or follow asymmetries in the dataset skeleton (T4 intercostal 8 mm, C8 spinal nerve 5 mm).
Bone contact was audited for the 225 tube parts; the 4 menisci are fitted between bones and were not audited. 215 clear bone, or touch it by at most 1 mm, outside the allowed bony canals. In the other 10 the tube surface reaches 1–4 mm into bone, at single spots covering under 4 % of the path:
- C7 and C8 spinal nerves at the foramina (both sides);
- the T4/T6 intercostal ends;
- the right inferior trunk over rib 1;
- the left tibial nerve at the talus;
- both vagus nerves at the atlas transverse process;
- the right accessory nerve at the thyroid cartilage.

**Known inaccuracies an anatomy teacher should review**
- **Schematic, not specimen data.** Courses are textbook-typical. Branching is simplified: only the main terminal branches and selected muscular and cutaneous branches are drawn. Plexus divisions, rami communicantes, the oesophageal and cardiac plexuses, pulmonary branches, the ansa cervicalis and the meningeal branches are not drawn.
- **Sacrum.** The source sacrum is solid at the midline: the sacral canal is not modelled and the anterior sacral foramina only partly. The cauda equina, filum terminale and S1–S5 roots therefore pass through the sacrum mesh, which is allowed by design.
- **Skull base.** The skull foramina and canals are approximated from bone landmarks, and these segments are allowed to pass through bone:
  - jugular foramen, hypoglossal canal, internal acoustic meatus;
  - facial canal and stylomastoid foramen;
  - foramen rotundum and ovale;
  - infraorbital canal, mandibular canal, mental foramen.

  Intracranial courses are short straight connectors from the brainstem exits, and VIII ends at the meatus.
- **Left recurrent laryngeal nerve.** It hooks under the arch at an estimated position, because the dataset has no ligamentum arteriosum.
- **Phrenic nerves.** They follow the lateral surface of the heart walls (there is no pericardium mesh) and end in three short diaphragmatic branches.
- **Sympathetic ganglia.** These are schematic swellings: superior cervical, middle cervical (C6), cervicothoracic, then one per level T2–S4, ending near the ganglion impar.
- **Knee.**
  - The menisci have no horn insertions or transverse ligament.
  - The cruciate attachments are placed by the notch-wall rule; the ACL band is simplified, without its anteromedial and posterolateral bundles.
  - The dataset patella sits low (its apex is at joint level), so the patellar ligament is only about 2 cm long.
  - The tibial collateral ligament is a single band; its deep fibres to the medial meniscus are not modelled.
- **Not attempted.** Fasciae, joint capsules other than the knee ligaments, ossicles.
- **Section views.** The tubes are closed but single-sided. When a section plane cuts a tube, the viewer has to render the cut with double-sided materials or caps, otherwise the cut half is invisible.

### Simplification (meshoptimizer 1.3, `simplify` with absolute error)

| | hi | lo |
|---|---|---|
| error cap | 1.0 mm | 2.5 mm |
| error ≤ k · thickness (2V/A) | k = 0.20 | k = 0.45 (< ½ sheet thickness, so the two faces of a sheet cannot cross) |
| vessels and nerves | thickness = min(2V/A, ½ median shape diameter), k = 0.20, cap 0.25 r + 0.2 mm | k = 0.5, cap 0.4 r + 0.2 mm |
| floor per part | 2.5 · length / thickness (keeps long tubes segmented), at least 24 triangles | 0.7 · length / thickness, at least 20 triangles |
| budgets (triangles) | skin 45k, fat 50k, superficial muscle 262k, deep muscle 230k, connective 35k, skeleton 330k, organs 200k, arteries 160k, veins 120k, CNS 140k, PNS 15k | 10k, 10k, 47k, 42k, 8k, 60k, 41k, 60k, 40k, 27k, 5k |

These budgets apply to the dataset geometry only. The schematic parts are swept directly at each tier's resolution:
- **hi:** 5–10 sides per ring, a ring at least every 12 mm or every 0.14 rad of bending.
- **lo:** 3–6 sides per ring, a ring every 30 mm or every 0.35 rad.

To make room for the schematic parts, the second pass trimmed some dataset budgets:
- **Superficial muscles:** hi 270k → 262k, lo 50k → 47k.
- **Lo vessels:** the error bound was loosened.

Bones, heart and brain are unchanged.

Further details:
- **Budget allocation** per chunk is a bisection on λ with weight raw^0.75, doubled for key structures. Parts already under budget keep full resolution: small bones such as the carpals are raw in `hi`.
- **Open meshes** keep their borders locked.
- **Volume restore**: after simplification each closed mesh is offset along its normals by (V₀ − V₁)/A₁, which counters the inward shrinkage of tubes.
- **Automatic checks** compare each part with the raw mesh: volume change over 15 %, any bbox axis change over 8 %, or a new open border. A flagged part is redone at ½ and then ¼ of the error. The final build has **0 flagged parts** in both tiers.
- **Normals** are area-weighted and smooth.

## Known gaps (the source does not contain them)

- **Peripheral nervous system**: schematic only (see above). The only dataset nerve meshes are the orbital nerves, the optic and trochlear nerves, and the top 3.5 cm of the central canal.
- **Not modelled at all**: lymph vessels and nodes, capillaries, middle and inner ear (ossicles, cochlea), most fasciae, most joint capsules, and the ligaments of joints other than the knee.
- **Sex**: one male body only.
- **No cell or tissue level (level 9)**: this needs histology images.
- **Fat layer is schematic** (see above).
- **Lungs and some muscles come from 3.0** and are registered, so expect a few mm of misfit, worst near the jaw.

## Loading

```html
<script src="/static/vendor/lab3d-r187.min.js?v=…"></script>
<script src="/static/anat/meshopt_decoder.js?v=…"></script>
```
```js
await MeshoptDecoder.ready;
const loader = new SG3D.GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const man = await (await fetch('/static/anat/manifest.json?v=' + VER)).json();
const tier = innerWidth < 900 || navigator.deviceMemory <= 4 ? 'lo' : 'hi';
for (const f of man.files.filter(f => f.tier === tier)) {       // files are in chunk order
  const gltf = await loader.loadAsync('/static/anat/' + f.path + '?v=' + VER);
  gltf.scene.traverse(o => { if (o.isMesh) { /* o.name = part id; assign material by man.chunks / sys; mark flag d as schematic */ } });
  scene.add(gltf.scene);
}
```

Suggested load order: skin → skeleton → muscles → organs → vessels → nervous system → fat. Fat is usually shown only in sections.
On phones, load `lo` first and fetch `hi` per chunk only when the user isolates that chunk.

## Rebuilding

The build pipeline is kept **outside** `static/`, because this folder is embedded and publicly served. A copy lives in `tools/anat/` (git-ignored).
- **Stack:** Node 20 scripts plus npm packages: `@gltf-transform/*` 4.5, `meshoptimizer` 1.3, `three` 0.188, `three-mesh-bvh` 0.10, `yauzl`.
- **Inputs:** download the two zips and the 4.0 `*_parts_list*.txt`, `*_element_parts.txt` and `*_inclusion_relation_list.txt` files into `raw/`.
- **Run:** `run_all.sh`, which performs these steps:

1. `extract.js`: safe unzip; accepts only `*.obj` and `*.txt`.
2. `scan.js`, `v3scan.js`: headers and bboxes.
3. `prep.mjs`: weld, clean, frame conversion, 3.0 → 4.0 registration.
4. `classify.mjs`: chunk, layer, region, side, names, parent.
5. `skinsplit.mjs`: outer and inner skin surfaces.
6. `simplify.mjs`: tiers, fat layer, checks.
7. `neuro.mjs`: schematic parts, written straight into the tier folders. It must run after `simplify.mjs`. Its modules are:
   - `neuro_lib.mjs`: geometry, relaxation and tubes;
   - `neuro_spine.mjs`: canal and foramina;
   - `neuro_limbs.mjs`: brachial plexus and arm;
   - `neuro_legs.mjs`: lumbosacral plexus and leg;
   - `neuro_head.mjs`: neck, thorax, cranial and sympathetic;
   - `neuro_knee.mjs`: knee structures.

   Outputs are `neuro_parts.json` and `neuro_audit.json`. `neuro_check.mjs` runs the landmark checks.
8. `build.mjs`: GLBs and manifest.
9. `compcheck.mjs`: component audit.

Copy `out/*.glb` and `out/manifest.json` here afterwards. Terms come from three tables, all with the columns `en`, `la`, `mn`, `conf`:
- `terms.tsv` and `terms_extra.tsv`, sources in `terms_sources.txt`;
- `neuro/terms_neuro.tsv`, sources in `neuro/terms_neuro_sources.txt`.
