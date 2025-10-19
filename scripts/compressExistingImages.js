// Script to compress existing images in Firebase Storage
// Run this with: node scripts/compressExistingImages.js

import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import sharp from 'sharp';
import fetch from 'node-fetch';

const serviceAccount = JSON.parse(
  readFileSync('./serviceAccountKey.json', 'utf8')
);

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: 'portfolio-70921.firebasestorage.app'
});

const db = admin.firestore();
const bucket = admin.storage().bucket();

async function compressExistingImages() {
  try {
    console.log('Starting image compression...\n');

    // Get all images from Firestore
    const imagesSnapshot = await db.collection('images').get();

    if (imagesSnapshot.empty) {
      console.log('No images found in the database.');
      return;
    }

    console.log(`Found ${imagesSnapshot.size} images to process\n`);

    let processedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const doc of imagesSnapshot.docs) {
      const imageData = doc.data();
      const { url, path, title } = imageData;

      console.log(`Processing: ${title}`);
      console.log(`  Path: ${path}`);

      try {
        // Download the original image
        console.log('  Downloading original...');
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const originalSize = buffer.length;
        console.log(`  Original size: ${(originalSize / 1024 / 1024).toFixed(2)} MB`);

        // Check if already compressed (< 600KB)
        if (originalSize < 600 * 1024) {
          console.log(`  ✓ Already optimized, skipping\n`);
          skippedCount++;
          continue;
        }

        // Compress the image using sharp
        console.log('  Compressing...');
        const compressedBuffer = await sharp(buffer)
          .resize(1920, 1920, {
            fit: 'inside',
            withoutEnlargement: true
          })
          .jpeg({ quality: 85, progressive: true })
          .toBuffer();

        const compressedSize = compressedBuffer.length;
        console.log(`  Compressed size: ${(compressedSize / 1024 / 1024).toFixed(2)} MB`);
        console.log(`  Savings: ${((1 - compressedSize / originalSize) * 100).toFixed(1)}%`);

        // Upload compressed image back to the same path
        console.log('  Uploading compressed version...');
        const file = bucket.file(path);
        await file.save(compressedBuffer, {
          metadata: {
            contentType: 'image/jpeg',
            cacheControl: 'public, max-age=31536000',
          },
        });

        console.log(`  ✓ Success!\n`);
        processedCount++;

      } catch (error) {
        console.error(`  ✗ Error processing image:`, error.message);
        console.log('');
        errorCount++;
      }
    }

    console.log('\n=== Compression Complete ===');
    console.log(`Processed: ${processedCount}`);
    console.log(`Skipped (already optimized): ${skippedCount}`);
    console.log(`Errors: ${errorCount}`);
    console.log(`Total: ${imagesSnapshot.size}`);

  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

compressExistingImages();
