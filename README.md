# GreenRanger

A map of recycling drop-off points in Astana, Kazakhstan, and in Seoul, Korea.

Astana has a fair number of places that take plastic, paper, glass, metal and
electronics — they're just hard to find. Most aren't on any list, opening hours
are inconsistent, and half the addresses you find online are wrong. This puts
them on one map.

**Live at [greenranger.kz](https://greenranger.kz)**

## Features

- Map and list views, filterable by material and by type of point
- Sort by distance, and "nearest points": type an address, use your location
  or tap the map to get the three closest points with directions
- "What is this?": take a photo of an item, a model running in the browser
  says which material it is and which bin it goes in, and the map highlights
  the nearest point that takes it (open ones first). The photo never leaves
  the phone
- Details per point: address, hours, phone, what they actually accept
- User reviews and ratings
- Each point shows when someone last confirmed it. Signed-in users can confirm a
  point is still open, or report that it is closed, has wrong hours or address, or
  no longer takes what is listed. Reports go to an admin tab
- Anyone can submit a missing point; an admin reviews it before it goes live
- English, Russian, Kazakh and Korean
- Light and dark themes

## Stack

Next.js (App Router) and TypeScript on the frontend, with Tailwind and the
Google Maps JS SDK. The photo model runs with onnxruntime-web; training is
PyTorch. NestJS and Prisma on the backend, Postgres for storage.
Auth is JWT in an httpOnly cookie. Frontend deploys to Vercel, backend to
Render, database on Neon.

## Photo classifier

`ml/` has the training code. The model is MobileNetV3-Large (ImageNet weights)
fine-tuned on 11,959 photos: 7,279 from two waste datasets and 4,680 everyday
photos from Open Images, Wikimedia Commons and Flickr. Each part is split into
training, validation and test; everyday photos are split by photographer. The
test set (1,841 photos) is only used once per released model, at the end.

| Test photos | This model | Previous model |
|---|---|---|
| Waste datasets (1,091) | 93.3% | 93.9% |
| Everyday photos, all 8 classes (750) | 95.2% | 92.3% |
| Everyday batteries (80) | 82.5% | 58.8% |

Over all test photos it gets 94.1% right, and 99.0% have the right answer in
the top 3. The model file is 8.5 MB (ONNX, fp16 weights) and takes about 20 ms
per photo in Chromium on an M3 laptop, one thread.

Full numbers are in `ml/results/metrics.json`, and the confusion matrix is in
`ml/results/confusion_matrix.png`.

The model has 11 classes: cardboard, paper, plastic, glass, metal, textile,
food, vegetation, mixed trash, battery and electronics. `src/lib/classify.ts`
maps them to the map's materials. Food, vegetation and mixed trash map to
nothing, because no point on the map takes them. Batteries are still the weakest
class: 14 of the 80 test photos were wrong, after training on 357.

The model is a blend: 75% of the best new one and 25% of the previous release
(`ml/blend.py`). On the validation photos that kept most of the gain on
batteries and lost less on the other classes. The two checkpoints aren't in the
repo, so the steps below give a similar model, not this exact file.

If the top class is below 0.58 confidence, the app shows the top 3 and lets
the user choose. It never filters the map on a guess below that. The 0.58 is
the lowest value where at least 98% of answers were right on the validation
set. On the test set, 89% of photos clear it, and 98.3% of those are right.

An int8 version was 4.7 MB but dropped to 56% validation accuracy, so it isn't
used. There were no everyday photos of food, vegetation or mixed trash, so
those three are only measured on the waste datasets.

To retrain:

```bash
cd ml
python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt
# put RealWaste in data/realwaste/ and TrashNet in data/trashnet/
.venv/bin/python fetch_openimages.py
.venv/bin/python prepare_data.py
.venv/bin/python search.py --until 11:00   # tries settings until then, keeps the best
.venv/bin/python export.py       # exports the best one, without blending
.venv/bin/python evaluate.py
```

### Datasets

- **RealWaste**: S. Single, S. Iranmanesh and R. Raad (2023), UCI Machine
  Learning Repository, [doi:10.24432/C5SS4G](https://doi.org/10.24432/C5SS4G).
  4,752 images, CC BY 4.0.
- **TrashNet**: G. Thung and M. Yang (2016),
  [github.com/garythung/trashnet](https://github.com/garythung/trashnet).
  2,527 images, MIT license.
- **Open Images V7**: Google, [storage.googleapis.com/openimages](https://storage.googleapis.com/openimages/web/index.html).
  4,318 photos, CC BY 2.0, cropped to the object.
- **Wikimedia Commons and Flickr**: 362 more battery photos under CC BY, CC BY-SA,
  CC0 or public domain.

`ml/openimages.csv` lists the author, licence and page of every photo from the
last two groups.

## Data

Every point is checked by hand against 2GIS and company websites before it's
published. The dataset lives in `backend/prisma/locations.json`.
If you spot something wrong, the "add a point" form takes corrections too.

Seoul's points are clothing and battery boxes from eleven districts' open data,
not checked by hand. They're in `public/data/seoul-points.json`; the datasets
are listed in `src/lib/seoul.ts` and the sources for Seoul's separation rules
in `src/lib/bins.ts`.

## Running locally

```bash
# frontend
npm install
npm run dev

# backend
cd backend
npm install
npx prisma migrate dev
npm run start:dev
```

Tests: `npm test` for the web app, `ml/.venv/bin/python -m pytest ml` for the
class list.

Both need env files: copy `.env.example` to `.env.local` for the frontend and
`backend/.env.example` to `backend/.env` for the backend.

## Streamlit version

`insights/` is a small Python app (Streamlit) with the same "find the nearest
point" feature. It reads the live API and falls back to the local dataset.

```bash
cd insights
pip install -r requirements.txt
streamlit run app.py
```

## License

© 2026 Danial Baluanov. All rights reserved.

This is a personal project, published for reference only. You may read the code,
but copying, redistributing or reusing it — in whole or in part — requires
written permission.
