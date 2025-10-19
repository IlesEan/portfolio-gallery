# Portfolio Website

A modern portfolio website built with React, Vite, and Firebase. Features a public gallery with categorized images and a protected admin interface for uploading and managing content.

## Features

- **Public Portfolio Gallery**: Browse images organized by categories
- **Category Filtering**: Filter images by category with an intuitive UI
- **Lightbox View**: Click on images for a full-screen viewing experience
- **Protected Upload Interface**: Secure admin area for uploading images
- **Firebase Authentication**: Email/password authentication for admin access
- **Cloud Storage**: Images stored in Firebase Storage
- **Firestore Database**: Image metadata stored in Firestore
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Tech Stack

- **Frontend**: React 18 + Vite
- **Routing**: React Router DOM
- **Backend Services**: Firebase
  - Authentication
  - Firestore (Database)
  - Storage (File Storage)
  - Hosting
- **Styling**: Custom CSS

## Project Structure

```
portfolio/
├── src/
│   ├── components/
│   │   └── ProtectedRoute.jsx       # Route protection component
│   ├── contexts/
│   │   └── AuthContext.jsx          # Authentication context
│   ├── firebase/
│   │   └── config.js                # Firebase configuration
│   ├── hooks/
│   │   ├── usePortfolio.js          # Firestore hooks
│   │   └── useStorage.js            # Storage hooks
│   ├── pages/
│   │   ├── Gallery.jsx              # Public gallery page
│   │   ├── Login.jsx                # Admin login page
│   │   └── Upload.jsx               # Protected upload page
│   ├── App.jsx                      # Main app component
│   └── main.jsx                     # App entry point
├── firebase.json                     # Firebase hosting config
├── firestore.rules                   # Firestore security rules
├── firestore.indexes.json            # Firestore indexes
├── storage.rules                     # Storage security rules
└── .firebaserc                       # Firebase project config
```

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd portfolio
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" and follow the setup wizard
3. Once created, click on the web icon (</>) to add a web app
4. Copy the Firebase configuration object

### 4. Configure Firebase

1. Open `src/firebase/config.js`
2. Replace the placeholder values with your Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

3. Update `.firebaserc` with your project ID:

```json
{
  "projects": {
    "default": "your-project-id"
  }
}
```

### 5. Enable Firebase Services

In the Firebase Console:

1. **Authentication**:
   - Go to Authentication > Sign-in method
   - Enable "Email/Password" provider
   - Add a user with email/password for admin access

2. **Firestore Database**:
   - Go to Firestore Database
   - Click "Create database"
   - Start in production mode (rules are already configured)

3. **Storage**:
   - Go to Storage
   - Click "Get started"
   - Use production mode (rules are already configured)

### 6. Deploy Security Rules

```bash
# Deploy Firestore rules
npx firebase deploy --only firestore:rules

# Deploy Storage rules
npx firebase deploy --only storage

# Deploy Firestore indexes
npx firebase deploy --only firestore:indexes
```

### 7. Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Building for Production

```bash
npm run build
```

This creates an optimized production build in the `dist` folder.

## Deploying to Firebase Hosting

### First Time Setup

```bash
# Login to Firebase
npx firebase login

# Initialize hosting (if not already done)
npx firebase init hosting
```

### Deploy

```bash
# Build the app
npm run build

# Deploy to Firebase Hosting
npx firebase deploy --only hosting
```

Your site will be live at `https://your-project-id.web.app`

## Usage

### For Visitors

1. Visit the homepage to view the portfolio gallery
2. Click category buttons to filter images
3. Click on any image to view it in a lightbox

### For Admins

1. Navigate to `/login`
2. Sign in with your admin credentials
3. Upload new images with title, description, and category
4. Manage existing images (view and delete)
5. Click "View Gallery" to see the public view
6. Click "Logout" when done

## Firebase Security Rules

### Firestore Rules (`firestore.rules`)

- Public read access for all images
- Only authenticated users can create, update, or delete images

### Storage Rules (`storage.rules`)

- Public read access for all images
- Only authenticated users can upload images
- Maximum file size: 10MB
- Only image files are allowed

## 🔐 Security Notes

**CRITICAL**: This repository contains scripts that use `serviceAccountKey.json` for server-side Firebase operations. This file is automatically excluded from Git via `.gitignore`.

### Setting up serviceAccountKey.json (for scripts only)

If you want to run admin scripts (like image compression):

1. Go to Firebase Console → Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Save as `serviceAccountKey.json` in project root
4. **NEVER commit this file to Git** - it's already in `.gitignore`

### What files to NEVER commit:
- ❌ `serviceAccountKey.json` - Firebase admin credentials
- ❌ `.env` or `.env.local` - Environment variables
- ❌ `firebase-debug.log` - Debug logs

## Environment Variables (Optional)

For additional security, you can move Firebase config to environment variables:

1. Create a `.env` file:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

2. Update `src/firebase/config.js` to use environment variables:

```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build locally
- `npx firebase deploy` - Deploy to Firebase

## Troubleshooting

### Images not loading
- Check that Storage rules are deployed
- Verify the storage bucket name in Firebase config

### Can't upload images
- Ensure you're logged in
- Check that Storage rules allow authenticated uploads
- Verify file is under 10MB and is an image format

### Category filter not working
- Ensure Firestore indexes are deployed
- Check browser console for errors

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
