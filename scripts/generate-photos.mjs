#!/usr/bin/env node
/**
 * Generates the photographs of the site with the OpenAI image API.
 *
 *   node scripts/generate-photos.mjs                    every photo
 *   node scripts/generate-photos.mjs --only hero,cafe   some of them
 *   node scripts/generate-photos.mjs --out /tmp/test    somewhere else than public/images
 *   node scripts/generate-photos.mjs --models           list the image models the key can use
 *
 * Needs OPENAI_API_KEY, in the environment or in .env.local.
 *
 * The brief, for anyone editing a prompt: these must look like the pictures a
 * professional photographer brought back from a real shoot in Troyes, for a
 * local home-help company. Real homes, real people who are not posing, and
 * daylight: bright, warm and cheerful, never grey or gloomy. The people helped
 * are not all old: some pictures show an older person, others an adult in a
 * wheelchair, someone recovering from an operation or a busy household. And
 * nothing that could be read as care: no uniforms, no medical equipment.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

/** Applied to every prompt: how the picture is taken. */
const STYLE = [
  "Natural-light editorial photograph from a real commissioned photo shoot for a local home-help company, by a professional photographer working with real clients in their own homes, not with models.",
  "Shot handheld on a 35mm or 50mm lens at eye level. Daylight only, and plenty of it: a bright sunny day, light pouring in through the windows, soft highlights, open shadows. No flash, no studio lighting.",
  "Fresh, warm, true-to-life colours: clean whites, warm skin tones, green plants, a few cheerful touches of colour in the clothes and the room. Gentle contrast. Never grey, dull, dim or gloomy.",
  "Unposed: nobody looks at the camera, people are caught mid-gesture or mid-sentence, relaxed, with genuine smiles or an easy laugh.",
  "Real people with ordinary faces and bodies, natural skin texture, everyday clothes. No retouching, no heavy make-up, no perfect teeth, no model looks.",
  "Slightly imperfect framing, lived-in surroundings, shallow but not exaggerated depth of field, sharp focus on the faces.",
  "No text, no lettering, no logos, no signs with words, no watermark.",
  "Not an illustration, not a 3D render, not a stock photo, not an advertisement.",
].join(" ");

/** Applied to every prompt: where it is. */
const PLACE =
  "Setting: Troyes, a mid-sized town in Champagne, north-eastern France, in late spring or summer. Homes are ordinary, well-kept French homes of today: light painted walls, wooden or tiled floors, a few plants and books, large windows letting the sun in. Neither luxurious nor dated: no heavy wallpaper, no lace curtains, no dark old furniture.";

const OLD_TOWN =
  "The old town of Troyes: narrow streets lined with tall medieval half-timbered houses, exposed dark timber beams with cream, ochre and pale pink plaster, upper floors leaning out over the street, stone paving.";

/** file name (without .jpg) → what the picture shows. */
const PHOTOS = {
  hero: `Wide horizontal composition with the two people in the right half of the frame and a calmer, softer, brighter left half (the pale stone facade of a house, light blue shutters, a climbing rose in flower, a quiet street receding, nothing else). The front door of a neat town house on a sunny morning. A woman of about 45 in everyday clothes (jeans, a plain coloured top, no uniform, no apron), a tote bag on her shoulder, has just arrived on the doorstep; a woman of about 62 with short hair and a light linen shirt holds the door open and welcomes her, both laughing. Both are seen from the waist up, at three-quarter angle. Pots of geraniums by the door. Bright morning sun.`,

  "hero-compagnie": `Wide horizontal composition with the two people in the right half of the frame and a calmer, softer, brighter left half (a gravel path and a lawn receding, the pale water of a canal, trees out of focus, nothing else). A town park in spring. A man of about 83 in a flat cap and a light zipped jacket sits on a green wooden bench, his cane resting against it, beside a woman of about 48 in a plain coat. He is telling a story with one hand raised; she is turned towards him, listening and laughing. Both are seen from the waist up, at three-quarter angle. Soft pale sunlight through the leaves.`,
  "hero-aide-a-domicile": `Wide horizontal composition with the two people in the right half of the frame and a calmer, softer, brighter left half (a large window with the sun coming in, a pale plain wall, a shelf with plants out of focus, nothing else). A bright kitchen-dining room. A woman of about 45 in everyday clothes (jeans, a plain coloured top, no uniform, no apron) unpacks a wicker market basket onto the table: tomatoes, a baguette, a bunch of radishes. A man of about 40 in a T-shirt, seated in a manual wheelchair at the table, takes a paper bag from her and says something that makes her laugh. Both are seen from the waist up, at three-quarter angle; only the top of the wheelchair is visible. Sunny daylight.`,
  "conversation-lecture": `A woman of about 76 with a bright scarf and a woman of about 35 sit at a table by a sunny window, a pot of coffee, two cups and an open local newspaper between them. The older woman is telling a story with one hand raised; the younger one leans forward and laughs. Plants on the window sill, sunlight across the table.`,

  "promenades-sorties": `A gravel path in a town park on a sunny summer morning: plane trees in full leaf, lawns, a river behind. A man of about 45 in a polo shirt propels his own manual wheelchair along the path; beside him walks a woman of about 50 in a light jacket. They are chatting and laughing, he points at something ahead. Seen from the front at a short distance, dappled sunlight.`,

  "aide-informatique-administrative": `At a bright dining table, a man of about 70 in a light shirt holds a tablet and smiles, pleased, reading glasses on his nose. A woman of about 30 sits beside him and points at the screen with a pen. A ring binder, a few opened envelopes and a cup on the table. Sunlight from the side, a bookshelf and plants in the soft background.`,

  "jeux-de-societe": `Two people playing Scrabble at a table on a sunny terrace, under a parasol: a woman of about 78 in a summer blouse places a tile and grins, a woman of about 40 opposite her throws her head back laughing. The board, wooden tile racks, a score sheet with a pencil, a jug of water with lemon and two glasses. A garden in bloom in the soft background.`,

  "sorties-culturelles": `Inside a bright museum gallery with pale stone walls, a woman of about 72 with a handbag on her arm and a man of about 45 stand in front of a large backlit display of old stained-glass panels in vivid blues, reds and golds. She points at a detail, delighted; he smiles as she comments. Coloured light on their faces. Seen from the side.`,

  "accompagnement-rendez-vous": `The glass entrance of a modern medical centre on a sunny day, seen from the forecourt, with a tree and a bench. A man of about 60 in a light jacket walks out with one forearm crutch, relaxed and smiling; beside him a woman of about 45 in everyday clothes carries his document folder and says something to him. No medical staff, no equipment, no lettering on the building.`,

  "aide-aux-courses": `A French covered market hall with iron columns and sun coming through the glass roof. At a colourful greengrocer's stall, a man of about 70 in a linen shirt picks out tomatoes and jokes with the stallholder, whose arm reaches in at the edge of the frame; beside him a woman of about 30 holds a wicker shopping basket already holding bread and strawberries, laughing. Crates of bright vegetables and fruit.`,

  "preparation-repas": `A bright, simple kitchen with white cupboards and a wooden worktop, herbs in pots on the window sill. A man of about 40 in a T-shirt, a tea towel over his shoulder, stirs a pan on the hob and turns his head, smiling. Beside him, a woman of about 50 with her left forearm in a plain white plaster cast sits on a stool at the worktop, tasting from a wooden spoon with her other hand. Chopped vegetables on a board, sunlight through the window.`,

  "garde-de-nuit": `Early evening in a cosy living room, the last blue light in the window and two lamps giving a warm golden glow. A woman of about 80 in a soft cardigan sits in an armchair with a cup of herbal tea, smiling; on the sofa nearby a woman of about 50 with a book open on her lap laughs with her. A plaid, a plant, bookshelves. Warm and peaceful, well lit, not dark.`,

  famille: `A café terrace on a small square of ${OLD_TOWN.replace("The old town of Troyes: ", "the old town of Troyes, with ")} A man of about 80 in a flat cap and a woman of about 50, his daughter, sit at a small round table with two espresso cups; she shows him something on her phone and he laughs, leaning towards her. Other tables out of focus. Soft daylight.`,

  cafe: `Close view of a small round zinc café table seen from slightly above: two espresso cups on saucers, a glass of water, a small notebook with a pen. The wrinkled hands of an elderly person rest on the table on one side; on the other, the hands of a younger person hold a cup. Faces not visible. Rattan bistro chairs and the paving of an old French street in the soft background.`,

  "aide-menagere-repassage": `A bright living room with a wooden floor and a big window, plants and a sofa. A woman of about 45 in everyday clothes (jeans, a plain coloured top, no uniform, no apron) irons a blue shirt on an ironing board near the window, a small pile of neatly folded laundry beside her, and turns her head to speak, smiling. In the background, slightly out of focus, a woman of about 38 works at a laptop at the dining table and looks up, answering her. Sunlight on the floor.`,

  "nettoyage-vitres": `Inside a bright house, a man of about 35 in everyday clothes cleans a large glazed garden door with a squeegee, a bucket on a towel at his feet. A man of about 65 in a polo shirt stands a few steps away holding a cup of coffee, chatting with him, amused. Strong sunlight through the clean glass, a green garden blurred outside.`,

  jardinage: `The back garden of an ordinary French house on a sunny June day: a mown lawn, a hedge, roses and lavender in bloom, a small vegetable patch. A man of about 40 in work trousers and a T-shirt trims the hedge with hand shears, a wheelbarrow beside him. A woman of about 62 in a straw hat and gardening gloves stands next to him holding a basket of cut roses and points at a branch, both smiling.`,

  "portage-repas": `At the open front door of a small terraced house on a sunny day, seen from the bright hallway inside. A woman of about 40 in a light jacket stands on the doorstep handing a paper bag with stacked meal containers to a man of about 80 in a checked shirt; they are sharing a joke, both laughing. A plant and a coat rack in the hallway, a sunlit street and a flowering shrub behind her.`,

  "transport-accompagne": `A quiet residential street with ordinary French houses and trees, on a sunny day. A small light-coloured hatchback is parked at the kerb with the passenger door open. A man of about 45 in a short-sleeved shirt offers his forearm to a woman of about 72 in a summer jacket who is stepping out of the car, smiling at him; her handbag is on her arm. Seen from the pavement, slightly from the side. No taxi sign, no markings on the car.`,

  "repit-aidants": `A bright living room. In the foreground, a man of about 80 in a light jumper sits on the sofa beside a woman of about 50; they look together at an open photograph album on the coffee table and he points at a picture, both laughing. In the background, slightly out of focus, his wife, a woman of about 76, stands by the door with her coat and bag, about to go out, looking back at them with a smile. Sunlight through the window.`,

  "personnes-agees": `A sunny garden terrace behind an ordinary house. A woman of about 82 in a light cardigan sits at a small table shelling peas into a bowl; a woman of about 45 in everyday clothes (jeans, a plain coloured top, no uniform, no apron) sits beside her doing the same, and they are laughing together. A jug of water, a colander, flower pots, the garden in bloom behind them.`,

  handicap: `A bright, modern living room with a wooden floor and a large window. A woman of about 35 with shoulder-length hair, seated in a manual wheelchair, waters the plants on a low shelf and looks up, laughing; beside her a woman of about 45 in everyday clothes (jeans, a plain coloured top, no uniform, no apron) holds a second watering can and a folded basket of laundry on her hip. Sunlight, plants, books. Relaxed, ordinary, no medical equipment.`,
};

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : (args[i + 1] ?? "");
};

async function apiKey() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY;
  const env = await readFile(path.join(root, ".env.local"), "utf8").catch(() => "");
  const line = env.split("\n").find((l) => /^\s*OPENAI_API_KEY\s*=/.test(l));
  const value = line?.split("=").slice(1).join("=").trim().replace(/^["']|["']$/g, "");
  if (!value) {
    console.error("OPENAI_API_KEY is missing: add it to .env.local or to the environment.");
    process.exit(1);
  }
  return value;
}

async function call(key, endpoint, body) {
  const res = await fetch(`https://api.openai.com/v1/${endpoint}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status} ${json.error?.message ?? res.statusText}`);
  return json;
}

const key = await apiKey();

if (args.includes("--models")) {
  const { data } = await call(key, "models");
  const ids = data.map((m) => m.id).filter((id) => /image|dall/i.test(id)).sort();
  console.log(ids.join("\n") || "No image model available with this key.");
  process.exit(0);
}

const model = flag("model") ?? "gpt-image-2.6-sunburst";
const quality = flag("quality") ?? "high";
/** The pictures behind the top of the main pages are shown full width, so they are generated larger. */
const sizeOf = (name) => flag("size") ?? (name.startsWith("hero") ? "2048x1152" : "1536x1024");
const out = path.resolve(flag("out") ?? path.join(root, "public/images"));
const only = flag("only")?.split(",").filter(Boolean);
const names = only ?? Object.keys(PHOTOS);
const unknown = names.filter((name) => !PHOTOS[name]);
if (unknown.length) {
  console.error(`Unknown photo: ${unknown.join(", ")}`);
  process.exit(1);
}

await mkdir(out, { recursive: true });
console.log(`${names.length} photo(s) · ${model} · ${quality} → ${out}`);

async function generate(name) {
  const started = Date.now();
  const { data } = await call(key, "images/generations", {
    model,
    prompt: `${PHOTOS[name]}\n\n${PLACE}\n\n${STYLE}`,
    size: sizeOf(name),
    quality,
    output_format: "jpeg",
    output_compression: 88,
    n: 1,
  });
  await writeFile(path.join(out, `${name}.jpg`), Buffer.from(data[0].b64_json, "base64"));
  console.log(`✓ ${name} (${Math.round((Date.now() - started) / 1000)} s)`);
}

// Three at a time: fast enough, and well under the rate limits of a new key.
const queue = [...names];
const failed = [];
await Promise.all(
  Array.from({ length: Math.min(3, queue.length) }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      try {
        await generate(name);
      } catch (error) {
        failed.push(name);
        console.error(`✗ ${name}: ${error.message}`);
      }
    }
  }),
);

if (failed.length) {
  console.error(`\nFailed: ${failed.join(", ")}. Run again with --only ${failed.join(",")}`);
  process.exit(1);
}
