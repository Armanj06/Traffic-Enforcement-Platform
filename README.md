# TraffiQ Intel

AI Traffic Enforcement Intelligence Platform prototype built with React, Vite, and lucide-react.

## Run

```bash
npm install
npm run dev
```

The app includes:

- Real image upload flow that creates a new case record
- Local image preprocessing signals for brightness, contrast, and sharpness
- Browser OCR using Tesseract.js for Indian vehicle number plate extraction
- Indian state/UT registration validation and formatting
- Persistent case storage in the browser
- Multi-violation demo scanning
- Smart severity scoring and dynamic danger score
- Annotated evidence canvas using the uploaded image when available
- License plate and case summary panel
- Predictive violation heatmap interface
- Dynamic AI officer deployment recommendations
- Evidence report preview
- Analytics and searchable records driven by stored cases

Note: this prototype runs a local browser-based OCR engine. It reports confidence and keeps officer verification in the loop because no OCR model can be 100% accurate on every blurred, angled, tiny, or occluded traffic plate. For production, replace the browser OCR utility with a trained plate detector plus EasyOCR/PaddleOCR backend.

## Build

```bash
npm run build
```
