/* Facet content: feature copy, style, skin, food and plan. */

export const DISCLAIMER =
  "Facet reads geometry, tone and contrast in one photo. It is a styling and grooming guide, not a medical test or a verdict on your worth. Beauty is subjective and changes with culture, light and taste. If you are under 18, treat the scale as a styling guide and ignore any advice about cosmetic procedures.";

export const FEATURES = [
  {
    key: "symmetry",
    label: "Symmetry",
    caption: "Left-to-right balance",
    weight: 0.16,
    bands: {
      high: { title: "A calm centre line", body: "Your features sit close to a shared centre. That quiet balance does a lot of work before anyone names it." },
      mid: { title: "Close to balanced", body: "You have the small offsets almost every face has. Light, angle and a slight head turn exaggerate them more than anatomy does." },
      low: { title: "Two sides, two readings", body: "Your left and right sides read differently in this photo. The cause is often the camera angle or one-sided light, not bone." },
    },
    action: "Shoot straight-on in soft, even light. Keep brows groomed to a shared height and the hairline level.",
  },
  {
    key: "proportions",
    label: "Proportions",
    caption: "Vertical balance and feature rhythm",
    weight: 0.21,
    bands: {
      high: { title: "Comfortable rhythm", body: "Mid-face and lower face are close to equal, and the eye-to-face rhythm reads easy." },
      mid: { title: "Nearly there", body: "The vertical balance is close. A little hair volume or a different collar can finish the silhouette." },
      low: { title: "Rebalance the frame", body: "The mid-face and lower face read unevenly here. Hair volume and neckline shape can rebalance the whole picture." },
    },
    action: "Add volume where the face needs length, and choose necklines that echo your jaw rather than fight it.",
  },
  {
    key: "jaw",
    label: "Jaw & chin",
    caption: "Definition, width and projection",
    weight: 0.15,
    bands: {
      high: { title: "Structure in the lower face", body: "A defined jaw and balanced chin give the lower face clear structure." },
      mid: { title: "Balanced, not rigid", body: "The jaw is balanced. Definition shifts with body composition, posture and the light you stand in." },
      low: { title: "Softer lower face", body: "The lower face reads softer in this photo. Posture, body composition and a sharper haircut change it more than any cream." },
    },
    action: "Train posture and neck strength, sleep enough, watch sodium, and keep facial-hair edges clean if you wear it.",
  },
  {
    key: "eyes",
    label: "Eye area",
    caption: "Tilt, spacing and aperture",
    weight: 0.14,
    bands: {
      high: { title: "A strong feature", body: "Eye spacing and tilt sit in a harmonious range. The eye area is one of your strongest features." },
      mid: { title: "Balanced, a little tired", body: "The eye area is balanced. Brows and sleep are the quickest levers you have." },
      low: { title: "Rest is the first fix", body: "The eye area reads tired or uneven here. Sleep, hydration and brow shape help before anything else." },
    },
    action: "Shape brows to open the eye, sleep 7 to 9 hours, and use concealer only where you actually need it.",
  },
  {
    key: "mouth",
    label: "Mouth & lips",
    caption: "Width and lip balance",
    weight: 0.07,
    bands: {
      high: { title: "Proportionate", body: "Mouth width and lip balance sit comfortably with the rest of your features." },
      mid: { title: "Balanced", body: "The mouth is balanced. Lip care and a relaxed expression do the rest." },
      low: { title: "Soften the read", body: "The mouth reads wider or narrower than the nose in this photo. Lip care and expression soften it quickly." },
    },
    action: "Keep lips hydrated, brush and floss, practise a relaxed smile, and use a tinted balm if you want definition.",
  },
  {
    key: "nose",
    label: "Nose balance",
    caption: "Width, length and centre line",
    weight: 0.07,
    bands: {
      high: { title: "Balanced in the frame", body: "Nose width and length sit comfortably against the rest of the face. It does not pull focus from the eyes or mouth." },
      mid: { title: "A natural variation", body: "The nose is slightly wider or longer than the mathematical middle. This is common and usually reads as character, not imbalance." },
      low: { title: "A strong centre feature", body: "The nose carries more visual weight in this photo. Grooming the brows and keeping the mouth relaxed balances the centre." },
    },
    action: "Keep brows tidy and the centre of the face calm. Do not chase surgical changes from a single photo; lens distortion changes nose width noticeably.",
  },
  {
    key: "cheekbones",
    label: "Cheekbones",
    caption: "Width, height and support",
    weight: 0.06,
    bands: {
      high: { title: "Clear cheek support", body: "The cheekbones are defined and support the mid-face. That structure gives the face a strong frame." },
      mid: { title: "Soft definition", body: "The cheekbones are present but soft in this light. Sleep, hydration and a little colour bring them forward." },
      low: { title: "Soft mid-face", body: "The mid-face reads soft here. Light from above and a touch of warm colour on the cheeks add definition without changing your face." },
    },
    action: "Use light and colour rather than contouring tricks. A warm blush or bronzer on the cheekbone, plus sleep and hydration, is enough.",
  },
  {
    key: "skin",
    label: "Skin clarity",
    caption: "Tone, texture and shine",
    weight: 0.14,
    bands: {
      high: { title: "Clear and even", body: "Skin reads clear and even in this light. Protect it and keep the routine boring." },
      mid: { title: "Mostly even", body: "Skin is mostly even with some texture or shine. A simple, consistent routine will tighten it up." },
      low: { title: "Highest return on effort", body: "Skin reads uneven, textured or shiny here. A gentle routine is the single highest-return change you can make." },
    },
    action: "Cleanse gently, moisturise, and use SPF every morning. Add one active at a time. See a dermatologist for persistent acne or scarring.",
  },
];

export const SHAPES = {
  oval: {
    name: "Oval",
    blurb: "Length and width are balanced. Most cuts, frames and collars sit well, so choose by texture and taste rather than rules.",
    hair: [
      { name: "Textured crop", why: "Keeps the outline clean and adds a little height without lengthening the face." },
      { name: "Soft side part", why: "A timeless line that works with the natural balance of an oval face." },
      { name: "Medium flow", why: "Lets the face stay the focus while adding movement and softness." },
    ],
    glasses: [
      { name: "Rectangular", why: "Adds a crisp horizontal line without fighting your proportions." },
      { name: "Round metal", why: "Softens the silhouette and keeps the look light." },
    ],
  },
  round: {
    name: "Round",
    blurb: "Soft width and a curved jaw. Angular lines and height on top create contrast and make the face read longer.",
    hair: [
      { name: "High textured quiff", why: "Height on top balances the width of the cheeks." },
      { name: "Short sides, long top", why: "Creates a vertical line and sharpens the outline." },
      { name: "Angular fringe", why: "A straight or diagonal fringe adds structure across the forehead." },
    ],
    glasses: [
      { name: "Rectangular", why: "Angles contrast the softness of a round face." },
      { name: "Browline", why: "A strong top line draws the eye upward and adds structure." },
    ],
  },
  square: {
    name: "Square",
    blurb: "A strong jaw and broad forehead. Soft layers and curved frames take the edge off without hiding the structure.",
    hair: [
      { name: "Soft side sweep", why: "Breaks the straight jaw line and adds movement." },
      { name: "Textured layers", why: "Softens the corners of the face while keeping the shape." },
      { name: "Short beard, faded edges", why: "Follows the jaw instead of squaring it further." },
    ],
    glasses: [
      { name: "Round", why: "Curves balance the strong angles of a square face." },
      { name: "Oval", why: "Keeps the frame soft and proportionate." },
    ],
  },
  oblong: {
    name: "Oblong",
    blurb: "More length than width. Width on the sides and a fringe shorten the read; avoid stacking too much height on top.",
    hair: [
      { name: "Side-swept fringe", why: "Cuts the visual length of the forehead." },
      { name: "Medium length with width", why: "Adds volume at the sides rather than the crown." },
      { name: "Textured short back", why: "Keeps the outline compact and balanced." },
    ],
    glasses: [
      { name: "Tall frames", why: "Fill the vertical space and balance a longer face." },
      { name: "Oversized round", why: "Adds width and softness across the middle of the face." },
    ],
  },
  heart: {
    name: "Heart",
    blurb: "A wider forehead and narrower chin. Volume near the jaw and softer frames balance the upper face.",
    hair: [
      { name: "Chin-length layers", why: "Adds weight where the jaw is narrower." },
      { name: "Side part with soft volume", why: "Draws the eye across rather than up." },
      { name: "Textured fringe", why: "Breaks up a wider forehead without hiding it." },
    ],
    glasses: [
      { name: "Bottom-heavy", why: "Adds visual weight to the lower half of the face." },
      { name: "Rimless", why: "Keeps the focus away from the width of the forehead." },
    ],
  },
  diamond: {
    name: "Diamond",
    blurb: "Cheekbones are the widest point, with a narrower forehead and chin. Soft fringes and oval frames even out the angles.",
    hair: [
      { name: "Soft side fringe", why: "Adds width at the forehead and softens the cheekbones." },
      { name: "Textured medium cut", why: "Balances the narrow chin with movement at the jaw." },
      { name: "Loose layers", why: "Keeps the outline soft rather than sharply tapered." },
    ],
    glasses: [
      { name: "Oval", why: "Softens the width at the cheekbones." },
      { name: "Cat-eye", why: "Lifts the eye line and balances the narrower forehead." },
    ],
  },
  triangle: {
    name: "Triangle",
    blurb: "A wider jaw than forehead. Volume up top and lighter frames draw the eye upward.",
    hair: [
      { name: "Volume on top", why: "Adds width at the forehead to balance a wider jaw." },
      { name: "Short, textured crown", why: "Moves attention up and keeps the sides lean." },
      { name: "Soft fringe", why: "Builds the upper third without a heavy block." },
    ],
    glasses: [
      { name: "Browline", why: "Strengthens the top of the face." },
      { name: "Light rectangular", why: "Adds width up top without emphasising the jaw." },
    ],
  },
  unknown: {
    name: "Unclear",
    blurb: "The photo did not give a reliable face shape. A straight-on photo in even light will fill this in.",
    hair: [
      { name: "Clean side part", why: "A safe, flattering line for most faces." },
      { name: "Textured crop", why: "Low maintenance and works with most hair types." },
      { name: "Soft medium cut", why: "Adds movement without committing to a strong shape." },
    ],
    glasses: [
      { name: "Rectangle", why: "A neutral frame that suits most faces." },
      { name: "Round metal", why: "A softer alternative that rarely clashes." },
    ],
  },
};

export const PALETTES = {
  warm: {
    name: "Warm",
    note: "Your skin reads warm. Earth tones, cream and olive sit naturally next to it.",
    colors: [
      { name: "Camel", hex: "#B98B5E" },
      { name: "Olive", hex: "#6E7150" },
      { name: "Rust", hex: "#9C5438" },
      { name: "Cream", hex: "#E8DDC8" },
      { name: "Chocolate", hex: "#4A3528" },
      { name: "Mustard", hex: "#C39B3C" },
    ],
    metals: "Gold, bronze and warm brass.",
    contrast: "Use cream instead of pure white near the face.",
  },
  cool: {
    name: "Cool",
    note: "Your skin reads cool. Navy, slate and burgundy sharpen the contrast without shouting.",
    colors: [
      { name: "Navy", hex: "#22324A" },
      { name: "Slate", hex: "#5C6B78" },
      { name: "Burgundy", hex: "#6B2F38" },
      { name: "Ivory", hex: "#EDE9E1" },
      { name: "Charcoal", hex: "#2E3033" },
      { name: "Cool grey", hex: "#9AA3AA" },
    ],
    metals: "Silver, steel and white gold.",
    contrast: "Use ivory instead of cream near the face.",
  },
  neutral: {
    name: "Neutral",
    note: "Your skin sits between warm and cool. Borrow from both sides and keep the contrast deliberate.",
    colors: [
      { name: "Forest", hex: "#33463A" },
      { name: "Taupe", hex: "#8B7E6D" },
      { name: "Denim", hex: "#4B6480" },
      { name: "Off-white", hex: "#EFEAE0" },
      { name: "Espresso", hex: "#3B2F2A" },
      { name: "Sage", hex: "#8C9A82" },
    ],
    metals: "Brushed silver or muted gold.",
    contrast: "Mix one warm and one cool neutral rather than matching everything.",
  },
};

export const OUTFITS = {
  minimal: [
    { name: "The quiet uniform", occasion: "Everyday", pieces: ["Oxford shirt", "Straight trousers", "Leather sneakers", "Fine knit over the shoulders"], palette: [3, 4, 1] },
    { name: "Soft structure", occasion: "Work", pieces: ["Unstructured blazer", "Fine-gauge knit", "Tapered trousers", "Derbies"], palette: [0, 3, 4] },
    { name: "Low-key evening", occasion: "Evening", pieces: ["Dark shirt", "Pleated trousers", "Loafers", "One metal accent"], palette: [4, 5, 0] },
  ],
  classic: [
    { name: "City classic", occasion: "Work", pieces: ["Navy blazer", "Light shirt", "Grey trousers", "Loafers"], palette: [0, 3, 5] },
    { name: "Weekend tailoring", occasion: "Everyday", pieces: ["Cardigan", "Heavy tee", "Chinos", "Suede shoes"], palette: [1, 3, 4] },
    { name: "Evening separates", occasion: "Evening", pieces: ["Dark jacket", "White shirt", "Dark trousers", "Leather belt"], palette: [4, 3, 0] },
  ],
  street: [
    { name: "Clean street", occasion: "Everyday", pieces: ["Boxy tee", "Wide trousers", "Low-profile runner", "Cap"], palette: [3, 4, 2] },
    { name: "Layer play", occasion: "Weekend", pieces: ["Overshirt", "Hoodie", "Cargo trousers", "Chunky trainers"], palette: [1, 4, 3] },
    { name: "Night shift", occasion: "Evening", pieces: ["Bomber", "Dark tee", "Straight jeans", "Boots"], palette: [4, 0, 2] },
  ],
  creative: [
    { name: "Gallery", occasion: "Work", pieces: ["Textured overshirt", "Wide trousers", "Leather boots", "Statement ring"], palette: [1, 4, 0] },
    { name: "Studio", occasion: "Everyday", pieces: ["Turtleneck", "Pleated trousers", "Sculptural shoe", "Canvas tote"], palette: [4, 5, 3] },
    { name: "Colour block", occasion: "Evening", pieces: ["One accent jacket", "Neutral base", "Dark trousers", "Minimal jewellery"], palette: [2, 3, 4] },
  ],
  athletic: [
    { name: "Everyday sport", occasion: "Everyday", pieces: ["Zip jacket", "Tech tee", "Track pant", "Runner"], palette: [0, 4, 3] },
    { name: "Off-duty", occasion: "Weekend", pieces: ["Heavy hoodie", "Shorts", "Cap", "Trainers"], palette: [1, 3, 4] },
    { name: "Clean gym", occasion: "Training", pieces: ["Fitted tee", "Jogger", "Training shoe", "Simple watch"], palette: [4, 0, 5] },
  ],
};

export const FIT = {
  short: [
    "Keep outfits tonal from top to bottom; it reads as one long line.",
    "Choose a higher rise and a shorter jacket hem to lift the leg line.",
    "Avoid oversized layers that swallow your frame; aim for a clean shoulder seam.",
  ],
  average: [
    "Use one point of structure, such as a jacket or a crisp collar, and keep the rest simple.",
    "A half-tuck or a slightly cropped hem breaks the body into better thirds.",
    "Match shoe colour to trouser colour for a longer line.",
  ],
  tall: [
    "Use texture and layers; you can carry visual weight without looking broad.",
    "Longer coats and wide trousers work when the shoulder is clean.",
    "Break the vertical with a contrasting belt or a cropped jacket.",
  ],
  slim: [
    "Add texture and a little volume: heavy knit, brushed cotton, structured outerwear.",
    "Layering two light pieces beats one oversized piece.",
    "Keep the shoulder seam exact; extra fabric reads as borrowed.",
  ],
  athletic: [
    "Let the shoulder do the work and keep the waist clean.",
    "A straight or relaxed leg balances a developed upper body.",
    "Avoid stacking tight layers; one fitted piece is enough.",
  ],
  broad: [
    "Choose a clean shoulder and a straight body; avoid extra padding.",
    "Vertical details, open collars and darker side panels slim the read.",
    "Keep the trouser line straight or gently tapered, never skinny.",
  ],
};

export const BODY_STYLE = {
  slim: {
    label: "Lean frame",
    note: "You can carry texture and layers without bulk. Keep the shoulder exact and add visual weight with knitwear, overshirts and a straight leg.",
    piece: "Brushed overshirt",
    avoid: "Skinny trousers and oversized shoulders that swallow the frame.",
  },
  average: {
    label: "Balanced frame",
    note: "You have room for one structured piece and one relaxed piece. A clean shoulder and a half-tuck create an easy line.",
    piece: "Straight-leg trouser",
    avoid: "Stacking loose layers until the waist disappears.",
  },
  athletic: {
    label: "Athletic frame",
    note: "Let the shoulder lead and keep the waist clean. A straight or relaxed leg balances a developed upper body.",
    piece: "Straight-leg trouser",
    avoid: "Tight layers and padded shoulders that add bulk.",
  },
  broad: {
    label: "Broad frame",
    note: "Use a clean shoulder, open collars and vertical details. Keep the trouser straight or gently tapered and avoid extra padding.",
    piece: "Open-collar overshirt",
    avoid: "Boxy double layers and skinny trousers.",
  },
};

export const FACE_NECKLINE = {
  oval: { line: "Crew or open collar", piece: "Crew-neck tee", note: "Most necklines work; choose texture over rules." },
  round: { line: "V-neck or open collar", piece: "V-neck knit", note: "A vertical opening lengthens the read of a round face." },
  square: { line: "Soft crew or rounded collar", piece: "Soft crew tee", note: "Curves take the edge off a strong jaw without hiding it." },
  oblong: { line: "Boat neck or wide crew", piece: "Boat-neck top", note: "Width at the shoulder shortens a longer face." },
  heart: { line: "Scoop or soft cowl", piece: "Scoop-neck top", note: "A lower, softer neckline balances a wider forehead." },
  diamond: { line: "Open collar or sweetheart", piece: "Open-collar shirt", note: "Width at the collarbone balances cheekbones." },
  triangle: { line: "Boat neck or structured collar", piece: "Structured collar shirt", note: "Build the upper line to balance a wider jaw." },
  unknown: { line: "Crew or open collar", piece: "Clean crew tee", note: "A simple neckline is the safest starting point." },
};

export const SKIN_FABRIC = {
  dry: { fabric: "Soft merino, brushed cotton or modal", note: "Keep rough wool off the face and neck; a soft scarf helps in cold air." },
  oily: { fabric: "Linen, cotton poplin or a breathable blend", note: "Light layers and a clean collar reduce friction and shine at the neck." },
  combination: { fabric: "Cotton poplin with a light knit layer", note: "Breathable base, removable layer; avoid tight synthetic collars." },
  normal: { fabric: "Cotton, linen or a fine wool blend", note: "You can wear most fabrics; choose the one that feels good on the neck." },
  sensitive: { fabric: "Fragrance-free cotton or smooth modal", note: "Wash new pieces before wearing and keep tags and rough seams away from the face." },
};

export const SKINCARE = {
  dry: {
    label: "Dry",
    am: [
      { step: "Rinse or cream cleanse", detail: "Lukewarm water is enough in the morning; skip foaming cleansers." },
      { step: "Hydrating serum", detail: "Hyaluronic acid or glycerin on damp skin." },
      { step: "Rich moisturiser", detail: "Ceramides, squalane or shea. Press it in, do not rub." },
      { step: "SPF 30-50", detail: "A creamy formula; reapply if you are outside." },
    ],
    pm: [
      { step: "Cream cleanser", detail: "Massage for 30 seconds, then rinse lukewarm." },
      { step: "Barrier cream", detail: "Ceramides and cholesterol; this is the main event." },
      { step: "Face oil (optional)", detail: "Two drops on very dry patches, after moisturiser." },
    ],
    focus: ["Ceramides", "Glycerin", "Squalane"],
    avoid: "Foaming cleansers, alcohol-heavy toners and daily scrubs.",
  },
  oily: {
    label: "Oily",
    am: [
      { step: "Gel cleanse", detail: "Gentle, not stripping. Tight skin is a sign you over-cleaned." },
      { step: "Niacinamide", detail: "Helps with oil flow and redness; 5% is plenty." },
      { step: "Gel moisturiser", detail: "Lightweight but real; skipping it makes oil worse." },
      { step: "SPF 30-50", detail: "Fluid or gel formulas feel lighter." },
    ],
    pm: [
      { step: "Double cleanse", detail: "Cleansing balm first if you wore SPF or makeup, then gel cleanse." },
      { step: "Salicylic acid 2%", detail: "Two or three nights a week on the T-zone. Do not stack with retinoids." },
      { step: "Light moisturiser", detail: "Niacinamide or ceramide gel." },
    ],
    focus: ["Niacinamide", "Salicylic acid", "Zinc"],
    avoid: "Harsh scrubs, alcohol toners and picking at spots.",
  },
  combination: {
    label: "Combination",
    am: [
      { step: "Gentle cleanse", detail: "A gel or milk cleanser, depending on how the cheeks feel." },
      { step: "Niacinamide", detail: "Balances oil without drying the cheeks." },
      { step: "Light moisturiser", detail: "More on the cheeks, less on the T-zone." },
      { step: "SPF 30-50", detail: "Every morning, including cloudy days." },
    ],
    pm: [
      { step: "Cleanse", detail: "Same gentle cleanser; remove SPF fully." },
      { step: "Salicylic acid", detail: "Two nights a week, only on the T-zone." },
      { step: "Moisturiser", detail: "A ceramide cream on the cheeks, gel on the centre." },
    ],
    focus: ["Niacinamide", "Salicylic acid", "Ceramides"],
    avoid: "Using strong actives across the whole face at once.",
  },
  normal: {
    label: "Normal",
    am: [
      { step: "Gentle cleanse", detail: "Keep it short; the goal is not squeaky clean." },
      { step: "Vitamin C", detail: "A 10-15% serum if your skin tolerates it." },
      { step: "Moisturiser", detail: "Lightweight lotion or gel." },
      { step: "SPF 30-50", detail: "The single most useful anti-ageing step." },
    ],
    pm: [
      { step: "Cleanse", detail: "Remove SPF and the day." },
      { step: "Retinoid", detail: "Start twice a week; build slowly. Pea-sized amount." },
      { step: "Moisturiser", detail: "Ceramides or squalane to buffer the retinoid." },
    ],
    focus: ["Vitamin C", "Retinoid", "SPF"],
    avoid: "Adding three new actives in the same week.",
  },
  sensitive: {
    label: "Sensitive",
    am: [
      { step: "Fragrance-free cleanse", detail: "Lukewarm water; pat dry, do not rub." },
      { step: "Barrier serum", detail: "Panthenol, colloidal oatmeal or glycerin." },
      { step: "Fragrance-free moisturiser", detail: "Short ingredient list." },
      { step: "Mineral SPF", detail: "Zinc oxide formulas are usually gentler." },
    ],
    pm: [
      { step: "Gentle cleanse", detail: "No scrubs, no hot water." },
      { step: "Azelaic acid (optional)", detail: "Introduce once a week if your skin tolerates it." },
      { step: "Barrier cream", detail: "Ceramides and panthenol." },
    ],
    focus: ["Panthenol", "Colloidal oatmeal", "Ceramides"],
    avoid: "Essential oils, fragrance, physical scrubs and rapid active stacking.",
  },
};

export const SKIN_NOTES = [
  "Patch test a new product on your jaw for three nights before using it widely.",
  "Introduce one active at a time and give it four weeks.",
  "Do not use lemon, baking soda or skin-lightening products. Uneven tone is not a flaw to bleach.",
  "Persistent acne, scarring or a changing mole belongs with a dermatologist, not an app.",
];

export const HAIR_CARE = {
  straight: "Wash every 2-3 days, use a light conditioner, and add texture spray or matte clay to the roots for hold.",
  wavy: "Wash 2-3 times a week, scrunch in a light cream, and diffuse on low heat. Avoid brushing dry waves.",
  curly: "Use a leave-in conditioner and a gel cast on soaking-wet hair, then diffuse. Sleep on satin to reduce frizz.",
  coily: "Layer leave-in, oil and cream (the LOC method), protect at night, and book regular trims to keep ends healthy.",
  bald: "Cleanse the scalp gently, moisturise it, and use SPF. A clean outline is the whole game.",
  any: "Wash less than you think, condition more than you think, and get a trim every 6-8 weeks.",
};

export const FOODS = [
  { name: "Eggs", why: "Complete protein and choline; a cheap anchor for breakfast.", tag: "Protein" },
  { name: "Salmon or sardines", why: "Omega-3 fats support skin and reduce dryness.", tag: "Fats" },
  { name: "Greek yoghurt", why: "Protein plus probiotics; good with fruit or oats.", tag: "Protein" },
  { name: "Lentils and beans", why: "Fibre, iron and plant protein for steady energy.", tag: "Fibre" },
  { name: "Leafy greens", why: "Folate, vitamin C and water; easy to add to any meal.", tag: "Micros" },
  { name: "Berries", why: "Polyphenols and vitamin C; a low-effort sweet fix.", tag: "Micros" },
  { name: "Walnuts and seeds", why: "Healthy fats and zinc; a small handful is enough.", tag: "Fats" },
  { name: "Olive oil", why: "A simple fat that makes vegetables taste better.", tag: "Fats" },
];

export const HABITS = [
  { title: "Sleep 7-9 hours", body: "The cheapest skin and eye treatment there is. Keep a consistent wake time." },
  { title: "Drink water through the day", body: "Aim for pale-yellow urine, not a fixed number of litres." },
  { title: "Protein at every meal", body: "Roughly 1.2-1.6 g per kg of body weight if you train; spread it out." },
  { title: "Walk 7-8k steps", body: "Low impact, good for mood and circulation. Add a walk after dinner." },
  { title: "Strength train twice a week", body: "Two short sessions change posture and shoulder shape more than any product." },
  { title: "Limit alcohol and sugary drinks", body: "Both show up in skin, sleep and puffiness before anywhere else." },
  { title: "SPF every morning", body: "UV damage is the main driver of uneven tone and fine lines." },
  { title: "Check your posture", body: "Chin slightly back, shoulders down. It changes how your jaw reads in photos." },
];

export const PLAN = [
  { week: "Week 1", title: "Baseline", items: ["Take a straight-on photo in daylight", "Start cleanse, moisturise and SPF", "Book a haircut or shape-up", "Clear one drawer of clothes that do not fit"] },
  { week: "Week 2", title: "Add one thing", items: ["Introduce one active (or none if sensitive)", "Two strength sessions", "Walk after dinner three times", "Try the palette from your results"] },
  { week: "Week 3", title: "Refine", items: ["Get the haircut maintained at the edges", "Tailor one pair of trousers", "Keep a consistent sleep window", "Compare a new photo in the same light"] },
  { week: "Week 4", title: "Keep", items: ["Keep the routine you actually did", "Drop what you skipped twice", "Refresh the wardrobe basics", "Book the next trim and repeat"] },
];

export const IMPROVEMENTS = {
  skin: {
    title: "Make skin the first win",
    impact: "High",
    effort: "Low",
    time: "2-6 weeks",
    why: "Skin clarity is the fastest visible change because it is on every square centimetre of the face.",
    how: ["Morning: gentle cleanse, moisturiser, SPF.", "Night: cleanse, one treatment, moisturiser.", "Introduce one active at a time and give it four weeks.", "Do not pick, scrub or bleach."],
  },
  sleep: {
    title: "Protect sleep before products",
    impact: "High",
    effort: "Low",
    time: "1 week",
    why: "Sleep shows up in under-eye shadows, puffiness and skin tone before it shows up anywhere else.",
    how: ["Pick a wake time and keep it, including weekends.", "Dim screens for the last 45 minutes.", "Keep the room cool and dark.", "If you snore or wake unrefreshed, talk to a doctor."],
  },
  hair: {
    title: "Get the haircut to do the work",
    impact: "High",
    effort: "Low",
    time: "2 weeks",
    why: "Hair frames the face. The right shape changes the read of your jaw and forehead more than a new wardrobe.",
    how: ["Take your face-shape result to a barber or stylist.", "Ask for a shape that works with your hair type, not against it.", "Book the next trim before you leave.", "Keep the neckline and edges clean between visits."],
  },
  brows: {
    title: "Clean the brow line",
    impact: "Medium",
    effort: "Low",
    time: "1 week",
    why: "Brows frame the eyes and control how awake and symmetric the upper face reads.",
    how: ["Remove only the obvious stray hairs between and below the brow.", "Keep the natural shape; do not over-pluck.", "Brush them upward and trim only what sticks out.", "A tint can help if they are very light."],
  },
  fit: {
    title: "Fix fit before buying more",
    impact: "High",
    effort: "Low",
    time: "1 week",
    why: "The same clothes look dramatically better when the shoulder, hem and waist are right.",
    how: ["Check the shoulder seam sits at the edge of your shoulder.", "Hem trousers to the top of the shoe.", "Take one favourite piece to a tailor.", "Remove anything you have not worn in a year."],
  },
  posture: {
    title: "Train the way you stand",
    impact: "Medium",
    effort: "Medium",
    time: "4-8 weeks",
    why: "Forward head posture softens the jaw and shortens the neck in photos. It is trainable.",
    how: ["Chin tucks: 10 slow reps, twice a day.", "Wall slides: 2 sets of 10, most days.", "Strengthen upper back twice a week.", "Set the monitor at eye level."],
  },
  jaw: {
    title: "Change the lower face honestly",
    impact: "Medium",
    effort: "Medium",
    time: "8-12 weeks",
    why: "Bone does not change with creams. Body composition, sodium, sleep and posture change how the jaw reads.",
    how: ["Keep a steady weight or reduce slowly if that is your goal.", "Reduce very salty meals and late alcohol.", "Sleep enough; puffiness is fluid, not bone.", "Do not buy mewing or jaw-trainer gadgets promising bone change."],
  },
  mouth: {
    title: "Soften the mouth read",
    impact: "Low",
    effort: "Low",
    time: "2 weeks",
    why: "Lip care and a relaxed expression change the mouth read faster than any proportion rule.",
    how: ["Exfoliate lips gently once a week and use balm daily.", "Brush and floss; see a dentist for staining.", "Practise a relaxed smile with the tongue resting on the palate.", "Use a tinted balm if you want definition without lipstick."],
  },
  symmetry: {
    title: "Blame the camera first",
    impact: "Low",
    effort: "Low",
    time: "Immediate",
    why: "A slight head turn or one-sided light creates more visible asymmetry than most people actually have.",
    how: ["Face the camera straight on, chin level.", "Stand facing a window, not with it behind you.", "Hold the phone at eye height, not below.", "Take three photos and compare; do not judge from one."],
  },
  sunscreen: {
    title: "Wear SPF every morning",
    impact: "High",
    effort: "Low",
    time: "Daily",
    why: "UV is the main driver of uneven tone, dark marks and early lines. It is the closest thing to a cheat code.",
    how: ["Choose SPF 30-50 that you like the feel of.", "Use two finger-lengths for the face and neck.", "Reapply if you are outside for hours.", "Do not rely on makeup SPF alone."],
  },
};
