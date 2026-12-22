import type { MachineArt } from "@/lib/types";

/**
 * Local photo registry for the 2026 design refresh.
 * All files live in public/images/design-refresh/ (Pexels License, downloaded at w=2400).
 * Credits: docs/design-refresh/CREDITS.md + public/images/design-refresh/photo-manifest.json
 */
export interface PhotoEntry {
  file: string;
  src: string;
  alt: string;
  caption: string;
  pexelsId: number;
  photographer: string;
  sourceUrl: string;
}

function entry(
  file: string,
  pexelsId: number,
  photographer: string,
  alt: string,
  caption: string,
): PhotoEntry {
  return {
    file: `${file}.jpg`,
    src: `/images/design-refresh/${file}.jpg`,
    alt,
    caption,
    pexelsId,
    photographer,
    sourceUrl: `https://www.pexels.com/photo/${pexelsId}/`,
  };
}

const FACILITY = "Illustrative · data-centre environment";
const HARDWARE = "Illustrative hardware · not the exact model";

export const PHOTOS = {
  "hero-data-centre-aisle": entry(
    "hero-data-centre-aisle",
    17489163,
    "panumas nikhomkhai",
    "Long aisle of illuminated server racks inside a data centre",
    FACILITY,
  ),
  "facility-rack-rows": entry(
    "facility-rack-rows",
    17489160,
    "panumas nikhomkhai",
    "Rows of server racks with cable management in a data centre",
    FACILITY,
  ),
  "facility-rack-closeup": entry(
    "facility-rack-closeup",
    17489150,
    "panumas nikhomkhai",
    "Close-up of a server rack with network equipment and cabling",
    FACILITY,
  ),
  "facility-rack-blue-grid": entry(
    "facility-rack-blue-grid",
    17489153,
    "panumas nikhomkhai",
    "Server racks lit in blue along a data-centre corridor",
    FACILITY,
  ),
  "facility-rack-perforated": entry(
    "facility-rack-perforated",
    17489156,
    "panumas nikhomkhai",
    "Perforated doors of server cabinets in a data hall",
    FACILITY,
  ),
  "facility-technician-console": entry(
    "facility-technician-console",
    37605911,
    "panumas nikhomkhai",
    "Technician working at a console beside server racks",
    FACILITY,
  ),
  "facility-network-rack": entry(
    "facility-network-rack",
    37730211,
    "panumas nikhomkhai",
    "Blue-lit network rack with active equipment in a secure data centre",
    FACILITY,
  ),
  "facility-data-hall-blue": entry(
    "facility-data-hall-blue",
    37730212,
    "panumas nikhomkhai",
    "Close-up of server racks with active equipment in a data centre",
    FACILITY,
  ),
  "hardware-rack-units": entry(
    "hardware-rack-units",
    1148820,
    "panumas nikhomkhai",
    "Close-up of a mining rig frame holding graphics cards",
    HARDWARE,
  ),
  "auth-network-racks": entry(
    "auth-network-racks",
    17323801,
    "panumas nikhomkhai",
    "Modern server room featuring network equipment with blue illumination",
    FACILITY,
  ),
  "facility-data-hall": entry(
    "facility-data-hall",
    4508751,
    "Brett Sayles",
    "Data-centre hall lined with rows of server cabinets",
    FACILITY,
  ),
  "facility-fiber-patch": entry(
    "facility-fiber-patch",
    2881229,
    "Brett Sayles",
    "Fibre patch cables connected to a network distribution panel",
    FACILITY,
  ),
  "facility-patch-panel": entry(
    "facility-patch-panel",
    38246354,
    "Omar Ashraf",
    "Network patch panel with connected ethernet cables",
    FACILITY,
  ),
  "facility-engineer-laptop": entry(
    "facility-engineer-laptop",
    1181354,
    "Christina Morillo",
    "Engineer working on a laptop beside server racks",
    FACILITY,
  ),
  "hardware-gpu-white": entry(
    "hardware-gpu-white",
    32728404,
    "Andrey Matveev",
    "White triple-fan graphics card on a neutral background",
    HARDWARE,
  ),
  "hardware-gpu-triple-fan": entry(
    "hardware-gpu-triple-fan",
    33022723,
    "Andrey Matveev",
    "Graphics card with three cooling fans",
    HARDWARE,
  ),
  "hardware-liquid-cooler": entry(
    "hardware-liquid-cooler",
    27350790,
    "Andrey Matveev",
    "Graphics card fitted with a liquid cooling system",
    HARDWARE,
  ),
  "hardware-gpu-dual": entry(
    "hardware-gpu-dual",
    6704953,
    "Sergei Starostin",
    "Dual-fan graphics card close-up",
    HARDWARE,
  ),
  "hardware-gpu-stacked": entry(
    "hardware-gpu-stacked",
    6704947,
    "Sergei Starostin",
    "Stacked graphics cards mounted in a rig frame",
    HARDWARE,
  ),
  "hardware-liquid-cooler-rgb": entry(
    "hardware-liquid-cooler-rgb",
    34552788,
    "Matheus Bertelli",
    "Graphics card with an illuminated liquid cooling block",
    HARDWARE,
  ),
  "hardware-liquid-cooler-display": entry(
    "hardware-liquid-cooler-display",
    34552804,
    "Matheus Bertelli",
    "Liquid-cooled graphics card with an integrated display",
    HARDWARE,
  ),
  "hardware-gpu-fan-macro": entry(
    "hardware-gpu-fan-macro",
    35569902,
    "Natalia S",
    "Macro view of a graphics card cooling fan",
    HARDWARE,
  ),
} as const;

export type PhotoKey = keyof typeof PHOTOS;

/** Hardware photography mapped to the machine's art category, rotated per slug. */
export const ART_PHOTOS: Record<MachineArt, PhotoKey[]> = {
  air: ["hardware-gpu-white", "hardware-gpu-triple-fan", "hardware-gpu-dual", "hardware-gpu-stacked"],
  hydro: ["hardware-liquid-cooler", "hardware-liquid-cooler-rgb", "hardware-liquid-cooler-display"],
  compact: ["hardware-gpu-fan-macro", "hardware-gpu-dual", "hardware-gpu-triple-fan"],
  rack: ["hardware-rack-units", "hardware-gpu-stacked", "hardware-gpu-triple-fan"],
};

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i += 1) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h;
}

export function machinePhoto(machine: { slug: string; art: MachineArt }): PhotoKey {
  const pool = ART_PHOTOS[machine.art] ?? ART_PHOTOS.air;
  return pool[hashSlug(machine.slug) % pool.length];
}

export function photoCaption(key: PhotoKey): string {
  return PHOTOS[key].caption;
}
