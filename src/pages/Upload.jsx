import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useStorage } from '../hooks/useStorage';
import { usePortfolio } from '../hooks/usePortfolio';
import DarkModeToggle from '../components/DarkModeToggle';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase/config';
import imageCompression from 'browser-image-compression';

const Upload = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [generatingDescription, setGeneratingDescription] = useState(false);
  const [editingImage, setEditingImage] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('');

  const { currentUser, logout } = useAuth();
  const { uploadImage, deleteImage: deleteFromStorage, uploading, uploadProgress } = useStorage();
  const { addImage, updateImage, images, deleteImage, refreshImages } = usePortfolio();
  const navigate = useNavigate();

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.type.startsWith('image/')) {
        setError('Please select an image file');
        return;
      }

      try {
        // Compress image before upload
        const options = {
          maxSizeMB: 0.5, // Max file size 500KB
          maxWidthOrHeight: 1920, // Max dimension 1920px
          useWebWorker: true,
          fileType: selectedFile.type, // Preserve image type
        };

        console.log('Original file size:', (selectedFile.size / 1024 / 1024).toFixed(2), 'MB');
        const compressedFile = await imageCompression(selectedFile, options);
        console.log('Compressed file size:', (compressedFile.size / 1024 / 1024).toFixed(2), 'MB');

        setFile(compressedFile);
        setPreview(URL.createObjectURL(compressedFile));
        setError('');
      } catch (error) {
        console.error('Error compressing image:', error);
        // Fall back to original file if compression fails
        setFile(selectedFile);
        setPreview(URL.createObjectURL(selectedFile));
        setError('');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      setError('Please select an image');
      return;
    }

    if (!title.trim()) {
      setError('Please enter a title');
      return;
    }

    if (!category.trim()) {
      setError('Please enter a category');
      return;
    }

    try {
      setError('');
      setSuccess('');

      const { url, path } = await uploadImage(file);

      // Split categories by comma and trim each
      const categories = category.split(',').map(cat => cat.trim().toLowerCase()).filter(cat => cat.length > 0);

      // Get the current highest sortOrder value
      const maxSortOrder = images.length > 0
        ? Math.max(...images.map(img => img.sortOrder || 0))
        : 0;

      await addImage({
        url,
        path,
        title: title.trim(),
        description: description.trim(),
        category: categories.length > 0 ? categories : [category.trim().toLowerCase()], // Array of categories
        uploadedBy: currentUser.email,
        sortOrder: maxSortOrder + 1
      });

      // Refresh the images list to show the newly uploaded image
      await refreshImages();

      setSuccess('Image uploaded successfully!');
      setFile(null);
      setPreview(null);
      setTitle('');
      setDescription('');
      setCategory('');

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to upload image: ' + err.message);
    }
  };

  const handleEdit = (image) => {
    setEditingImage(image.id);
    setEditTitle(image.title);
    setEditDescription(image.description || '');
    // Convert array of categories back to comma-separated string for editing
    setEditCategory(Array.isArray(image.category) ? image.category.join(', ') : image.category);
  };

  const handleCancelEdit = () => {
    setEditingImage(null);
    setEditTitle('');
    setEditDescription('');
    setEditCategory('');
  };

  const handleSaveEdit = async (imageId) => {
    try {
      // Split categories by comma and trim each
      const categories = editCategory.split(',').map(cat => cat.trim().toLowerCase()).filter(cat => cat.length > 0);

      await updateImage(imageId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        category: categories.length > 0 ? categories : [editCategory.trim().toLowerCase()]
      });
      setEditingImage(null);
      setSuccess('Image updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to update image: ' + err.message);
    }
  };

  const handleDelete = async (imageId, imagePath) => {
    if (!window.confirm('Are you sure you want to delete this image?')) {
      return;
    }

    try {
      await deleteFromStorage(imagePath);
      await deleteImage(imageId);
      setSuccess('Image deleted successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError('Failed to delete image: ' + err.message);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (err) {
      setError('Failed to log out');
    }
  };

  const generateDescription = async () => {
    if (!file) {
      setError('Please select an image first');
      return;
    }

    setGeneratingDescription(true);
    setError('');

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = async () => {
        try {
          const base64Image = reader.result;

          // Call Firebase Function
          const generateImageDescription = httpsCallable(functions, 'generateImageDescription');

          const result = await generateImageDescription({ imageData: base64Image });

          if (result.data.success) {
            if (result.data.title) {
              setTitle(result.data.title);
            }
            if (result.data.description) {
              setDescription(result.data.description);
            }
            if (result.data.category) {
              setCategory(result.data.category);
            }
            setSuccess('Title, description, and category generated successfully!');
            setTimeout(() => setSuccess(''), 3000);
          }
        } catch (err) {
          console.error('Error generating description:', err);
          setError('Failed to generate description. Please try again.');
        } finally {
          setGeneratingDescription(false);
        }
      };

      reader.onerror = () => {
        setError('Failed to read image file');
        setGeneratingDescription(false);
      };
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to generate description. Please try again.');
      setGeneratingDescription(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm dark:shadow-gray-900">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Upload Portfolio Images</h1>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              View Gallery
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-500 dark:bg-red-600 text-white font-semibold rounded hover:bg-red-600 dark:hover:bg-red-700 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Form */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow dark:shadow-gray-900 p-6 sticky top-8">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Upload New Image</h2>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded mb-4 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 p-3 rounded mb-4 text-sm">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="file" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Select Image
                </label>
                <input
                  type="file"
                  id="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="w-full text-sm text-gray-500 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 dark:file:bg-indigo-900/50 file:text-indigo-700 dark:file:text-indigo-300 hover:file:bg-indigo-100 dark:hover:file:bg-indigo-900 disabled:opacity-60"
                />
              </div>

              {preview && (
                <div className="flex items-center justify-center min-h-48 max-h-96">
                  <img src={preview} alt="Preview" className="max-h-96 object-contain rounded border border-gray-300 dark:border-gray-600" />
                </div>
              )}

              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={uploading}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 disabled:opacity-60"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={uploading || generatingDescription}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 disabled:opacity-60 resize-y"
                />
              </div>

              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category *
                </label>
                <input
                  type="text"
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={uploading}
                  placeholder="e.g., nature, portrait, architecture (comma-separated for multiple)"
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 disabled:opacity-60"
                />
              </div>

              {preview && (
                <button
                  type="button"
                  onClick={generateDescription}
                  disabled={generatingDescription || uploading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-medium rounded hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                  {generatingDescription ? 'Generating...' : 'Generate with AI'}
                </button>
              )}

              {uploading && (
                <div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="text-sm text-center text-gray-600 dark:text-gray-400">
                    {Math.round(uploadProgress)}% uploaded
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {uploading ? 'Uploading...' : 'Upload Image'}
              </button>
            </form>
          </div>
        </div>

        {/* Manage Images */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow dark:shadow-gray-900 p-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-6">Manage Images</h2>

            {images.length === 0 ? (
              <p className="text-center text-gray-500 dark:text-gray-400 py-12">No images uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {images.map(image => (
                  <div
                    key={image.id}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden hover:shadow-lg dark:hover:shadow-gray-900 transition-shadow"
                  >
                    <img
                      src={image.url}
                      alt={image.title}
                      className="w-full h-48 object-cover"
                    />
                    <div className="p-4">
                      {editingImage === image.id ? (
                        // Edit mode
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Title"
                          />
                          <textarea
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            rows="2"
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                            placeholder="Description"
                          />
                          <input
                            type="text"
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="Category (comma-separated for multiple)"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSaveEdit(image.id)}
                              className="flex-1 py-2 bg-green-500 dark:bg-green-600 text-white text-sm font-semibold rounded hover:bg-green-600 dark:hover:bg-green-700 transition-colors"
                            >
                              Save
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              className="flex-1 py-2 bg-gray-500 dark:bg-gray-600 text-white text-sm font-semibold rounded hover:bg-gray-600 dark:hover:bg-gray-700 transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        // View mode
                        <>
                          <h3 className="font-semibold text-gray-800 dark:text-white mb-2 truncate">{image.title}</h3>
                          {image.description && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 line-clamp-2">{image.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1 mb-3">
                            {Array.isArray(image.category) ? (
                              image.category.map((cat, index) => (
                                <span key={index} className="inline-block px-3 py-1 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-semibold">
                                  {cat}
                                </span>
                              ))
                            ) : (
                              <span className="inline-block px-3 py-1 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-semibold">
                                {image.category}
                              </span>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEdit(image)}
                              className="flex-1 py-2 bg-blue-500 dark:bg-blue-600 text-white font-semibold rounded hover:bg-blue-600 dark:hover:bg-blue-700 transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(image.id, image.path)}
                              className="flex-1 py-2 bg-red-500 dark:bg-red-600 text-white font-semibold rounded hover:bg-red-600 dark:hover:bg-red-700 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <DarkModeToggle />
    </div>
  );
};

export default Upload;
