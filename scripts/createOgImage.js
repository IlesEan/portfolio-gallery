// Script to create OG image from a portfolio image
// Run this with: node scripts/createOgImage.js

import admin from 'firebase-admin';
import { readFileSync, writeFileSync } from 'fs';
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

async function createOgImage() {
  try {
    console.log('Searching for "Still Pond, Moody Skies"...\n');

    // Find the image by title
    const imagesSnapshot = await db.collection('images')
      .where('title', '==', 'Still Pond, Moody Skies')
      .get();

    if (imagesSnapshot.empty) {
      console.error('❌ Image not found with title "Still Pond, Moody Skies"');
      console.log('\nTrying to search all images...');

      const allImages = await db.collection('images').get();
      console.log('\nAvailable images:');
      allImages.forEach(doc => {
        console.log(`- ${doc.data().title}`);
      });
      process.exit(1);
    }

    const imageDoc = imagesSnapshot.docs[0];
    const imageData = imageDoc.data();
    const { url, title } = imageData;

    console.log(`✓ Found: ${title}`);
    console.log(`  URL: ${url}\n`);

    // Download the image
    console.log('Downloading image...');
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log('Resizing to 1200x630 for Open Graph...');

    // Resize to OG image dimensions (1200x630)
    const ogImageBuffer = await sharp(buffer)
      .resize(1200, 630, {
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 90, progressive: true })
      .toBuffer();

    // Save to public folder
    const outputPath = './public/og-image.jpg';
    writeFileSync(outputPath, ogImageBuffer);

    console.log(`\n✓ Success! OG image created at: ${outputPath}`);
    console.log('  Dimensions: 1200x630px');
    console.log(`  Size: ${(ogImageBuffer.length / 1024).toFixed(2)} KB\n`);

  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

createOgImage();
