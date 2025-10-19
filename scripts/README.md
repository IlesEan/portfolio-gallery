# Scripts

## compressExistingImages.js

Compress existing images in Firebase Storage to improve performance.

### Prerequisites

1. Service account key (`serviceAccountKey.json`) in project root
2. Dependencies installed: `npm install firebase-admin sharp node-fetch`

### Run

```bash
node scripts/compressExistingImages.js
```

### What it does

- Downloads each image from Firebase Storage
- Compresses images > 600KB (skips already optimized)
- Settings: Max 1920px, 85% quality, progressive JPEG
- Uploads back to same path (overwrites original)
- Shows size savings

**Warning**: Overwrites original images!

---

## migrateSortOrder.js

Add `sortOrder` field to existing images.

### Run

```bash
node scripts/migrateSortOrder.js
```
