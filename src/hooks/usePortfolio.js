import { useState, useEffect } from 'react';
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
  deleteDoc,
  doc,
  updateDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';

export const usePortfolio = (categoryFilter = null) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchImages();
  }, [categoryFilter]);

  const fetchImages = async () => {
    try {
      setLoading(true);
      setError(null);

      let q;

      if (categoryFilter && categoryFilter !== 'all') {
        q = query(
          collection(db, 'images'),
          where('category', 'array-contains', categoryFilter)
        );
      } else {
        q = query(collection(db, 'images'));
      }

      const querySnapshot = await getDocs(q);
      const imageData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort in memory by sortOrder (ascending), fallback to createdAt (descending)
      imageData.sort((a, b) => {
        const orderA = a.sortOrder ?? Infinity;
        const orderB = b.sortOrder ?? Infinity;

        if (orderA !== orderB) {
          return orderA - orderB;
        }

        // If sortOrder is the same, sort by createdAt descending
        const dateA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const dateB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return dateB - dateA;
      });

      setImages(imageData);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching images:', err);
    } finally {
      setLoading(false);
    }
  };

  const addImage = async (imageData) => {
    try {
      const docRef = await addDoc(collection(db, 'images'), {
        ...imageData,
        createdAt: new Date()
      });
      return docRef.id;
    } catch (err) {
      console.error('Error adding image:', err);
      throw err;
    }
  };

  const updateImage = async (imageId, updates) => {
    try {
      const imageRef = doc(db, 'images', imageId);
      await updateDoc(imageRef, updates);
      await fetchImages();
    } catch (err) {
      console.error('Error updating image:', err);
      throw err;
    }
  };

  const deleteImage = async (imageId) => {
    try {
      await deleteDoc(doc(db, 'images', imageId));
      await fetchImages();
    } catch (err) {
      console.error('Error deleting image:', err);
      throw err;
    }
  };

  const updateSortOrder = async (imageIds) => {
    try {
      // Update sortOrder for multiple images in batch
      const updates = imageIds.map((imageId, index) => {
        const imageRef = doc(db, 'images', imageId);
        return updateDoc(imageRef, { sortOrder: index + 1 });
      });

      await Promise.all(updates);
      await fetchImages();
    } catch (err) {
      console.error('Error updating sort order:', err);
      throw err;
    }
  };

  return {
    images,
    loading,
    error,
    addImage,
    updateImage,
    deleteImage,
    updateSortOrder,
    refreshImages: fetchImages
  };
};

export const useCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'images'));
      const categoriesSet = new Set();

      querySnapshot.docs.forEach(doc => {
        const category = doc.data().category;
        if (Array.isArray(category)) {
          category.forEach(cat => categoriesSet.add(cat));
        } else if (category) {
          categoriesSet.add(category);
        }
      });

      setCategories(['all', ...Array.from(categoriesSet)]);
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  return { categories, loading };
};
