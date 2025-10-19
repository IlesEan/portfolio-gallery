import { useState } from 'react';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
import { storage } from '../firebase/config';

export const useStorage = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);

  const uploadImage = (file, path = 'portfolio') => {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No file provided'));
        return;
      }

      setUploading(true);
      setError(null);
      setUploadProgress(0);

      const timestamp = Date.now();
      const fileName = `${timestamp}_${file.name}`;
      const storageRef = ref(storage, `${path}/${fileName}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          setError(error.message);
          setUploading(false);
          reject(error);
        },
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            setUploading(false);
            setUploadProgress(100);
            resolve({
              url: downloadURL,
              path: uploadTask.snapshot.ref.fullPath
            });
          } catch (err) {
            setError(err.message);
            setUploading(false);
            reject(err);
          }
        }
      );
    });
  };

  const deleteImage = async (imagePath) => {
    try {
      const imageRef = ref(storage, imagePath);
      await deleteObject(imageRef);
    } catch (err) {
      console.error('Error deleting image from storage:', err);
      throw err;
    }
  };

  return {
    uploadImage,
    deleteImage,
    uploading,
    uploadProgress,
    error
  };
};
