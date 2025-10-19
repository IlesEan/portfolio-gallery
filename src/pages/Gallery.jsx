import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePortfolio, useCategories } from '../hooks/usePortfolio';
import { useAuth } from '../contexts/AuthContext';
import DarkModeToggle from '../components/DarkModeToggle';

const Gallery = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedImage, setSelectedImage] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { images, loading, error } = usePortfolio(selectedCategory);
  const { categories } = useCategories();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Sort images by category first, then by date
  const sortedImages = [...images].sort((a, b) => {
    // Sort by category first
    const catA = Array.isArray(a.category) ? a.category[0] : a.category;
    const catB = Array.isArray(b.category) ? b.category[0] : b.category;

    if (catA !== catB) {
      return catA.localeCompare(catB);
    }

    // Sort by date (newest first) within same category
    const dateA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const dateB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return dateB - dateA;
  });

  const handleFullscreen = async (e) => {
    e.stopPropagation();

    if (!isFullscreen) {
      // Enter fullscreen
      const lightboxElement = document.getElementById('lightbox-container');
      if (lightboxElement) {
        try {
          if (lightboxElement.requestFullscreen) {
            await lightboxElement.requestFullscreen();
          } else if (lightboxElement.webkitRequestFullscreen) {
            await lightboxElement.webkitRequestFullscreen(); // Safari
          } else if (lightboxElement.mozRequestFullScreen) {
            await lightboxElement.mozRequestFullScreen(); // Firefox
          } else if (lightboxElement.msRequestFullscreen) {
            await lightboxElement.msRequestFullscreen(); // IE/Edge
          }

          // Try to lock orientation to landscape on mobile
          if (screen.orientation && screen.orientation.lock) {
            try {
              await screen.orientation.lock('landscape').catch(() => {
                // Orientation lock might fail, that's okay
              });
            } catch (err) {
              // Silently fail if orientation lock is not supported
            }
          }
        } catch (err) {
          console.log('Fullscreen failed:', err);
        }
      }
      setIsFullscreen(true);
    } else {
      // Exit fullscreen
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
          await document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
          await document.msExitFullscreen();
        }
      } catch (err) {
        console.log('Exit fullscreen failed:', err);
      }
      setIsFullscreen(false);
    }
  };

  const handlePreviousImage = () => {
    if (!selectedImage) return;
    const currentIndex = sortedImages.findIndex(img => img.id === selectedImage.id);
    const previousIndex = currentIndex > 0 ? currentIndex - 1 : sortedImages.length - 1;
    setSelectedImage(sortedImages[previousIndex]);
  };

  const handleNextImage = () => {
    if (!selectedImage) return;
    const currentIndex = sortedImages.findIndex(img => img.id === selectedImage.id);
    const nextIndex = currentIndex < sortedImages.length - 1 ? currentIndex + 1 : 0;
    setSelectedImage(sortedImages[nextIndex]);
  };

  // Listen for fullscreen changes (e.g., user presses ESC)
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
      setIsFullscreen(isCurrentlyFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('msfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!selectedImage) return;

    const handleKeyDown = (e) => {
      switch (e.key) {
        case 'Escape':
          if (isFullscreen) {
            // Let the fullscreen API handle ESC in fullscreen mode
            return;
          }
          setSelectedImage(null);
          setIsFullscreen(false);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handlePreviousImage();
          break;
        case 'ArrowRight':
          e.preventDefault();
          handleNextImage();
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          handleFullscreen(e);
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, isFullscreen, sortedImages]);

  // Focus management and trap for lightbox
  useEffect(() => {
    if (!selectedImage) return;

    // Store the element that had focus before opening lightbox
    const previousActiveElement = document.activeElement;

    // Focus the lightbox container when it opens
    const lightboxContainer = document.getElementById('lightbox-container');
    if (lightboxContainer) {
      lightboxContainer.focus();
    }

    // Restore focus when lightbox closes
    return () => {
      if (previousActiveElement && previousActiveElement.focus) {
        previousActiveElement.focus();
      }
    };
  }, [selectedImage]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors flex flex-col items-center justify-center text-gray-600 dark:text-gray-400">
        <div className="w-12 h-12 border-4 border-gray-200 dark:border-gray-700 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
        <p>Loading portfolio...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors flex flex-col items-center justify-center text-gray-600 dark:text-gray-400">
        <p>Error loading portfolio: {error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Header Section */}
      <div className="w-full py-8 px-4">
        <header className="text-center mb-8">
          <h1 className="text-5xl font-bold text-gray-800 dark:text-white mb-2">Evan's Portfolio</h1>
          <p className="text-xl text-gray-600 dark:text-gray-400">Explore my collection of work</p>
        </header>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-4 justify-center mb-8">
          {categories.map(category => (
            <button
              key={category}
              className={`px-6 py-3 rounded-full font-semibold transition-all ${
                selectedCategory === category
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-indigo-500 dark:text-indigo-400 border-2 border-indigo-500 dark:border-indigo-400 hover:bg-indigo-500 hover:text-white'
              }`}
              onClick={() => setSelectedCategory(category)}
            >
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Gallery Grid */}
      <div className="w-full px-4 pb-8">
        <div className="max-w-7xl mx-auto">
          {sortedImages.length === 0 ? (
            <div className="flex items-center justify-center min-h-[50vh] text-gray-600 dark:text-gray-400">
              <p>No images found in this category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedImages.map(image => (
                <div
                  key={image.id}
                  className="relative group cursor-pointer rounded-lg overflow-hidden shadow-lg dark:shadow-gray-900 hover:shadow-xl transition-all hover:-translate-y-1 border border-gray-300 dark:border-gray-600"
                  onClick={() => setSelectedImage(image)}
                >
                  <img
                    src={image.url}
                    alt={image.title || 'Portfolio image'}
                    className="w-full h-64 object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent text-white p-6 translate-y-full group-hover:translate-y-0 transition-transform">
                    <h3 className="text-lg font-semibold mb-1">{image.title}</h3>
                    {image.description && <p className="text-sm opacity-90">{image.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
        <p>© {new Date().getFullYear()} Evan Iles. All rights reserved.</p>
      </footer>

      {/* Dark Mode Toggle */}
      <DarkModeToggle />

      {/* Login/Upload Button */}
      <button
        onClick={() => navigate(currentUser ? '/upload' : '/login')}
        className="fixed bottom-8 right-24 p-4 bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-full shadow-lg hover:shadow-xl transition-all z-50 border border-gray-200 dark:border-gray-700"
        aria-label={currentUser ? 'Go to upload' : 'Login'}
      >
        {currentUser ? (
          // Upload icon (when logged in)
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        ) : (
          // Login icon (when not logged in)
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
          </svg>
        )}
      </button>

      {/* Lightbox */}
      {selectedImage && (
        <div
          id="lightbox-container"
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          tabIndex={-1}
          onClick={() => {
            setSelectedImage(null);
            setIsFullscreen(false);
          }}
        >
          {/* Previous Arrow */}
          {!isFullscreen && sortedImages.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handlePreviousImage();
              }}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10 shadow-lg"
              aria-label="Previous image"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          <div
            className={`relative ${isFullscreen ? 'w-full h-full flex items-center justify-center bg-black' : 'bg-white dark:bg-gray-800 rounded-lg max-w-5xl max-h-[90vh] overflow-hidden'}`}
            onClick={(e) => e.stopPropagation()}
          >
            {!isFullscreen && (
              <>
                <button
                  className="absolute top-4 right-4 w-10 h-10 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-600 z-10"
                  onClick={() => {
                    setSelectedImage(null);
                    setIsFullscreen(false);
                  }}
                  aria-label="Close"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <button
                  className="absolute top-4 right-16 w-10 h-10 bg-white dark:bg-gray-700 text-gray-800 dark:text-white rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-600 z-10"
                  onClick={handleFullscreen}
                  aria-label="Fullscreen"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                  </svg>
                </button>
              </>
            )}
            {isFullscreen && (
              <button
                className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center z-10"
                onClick={handleFullscreen}
                aria-label="Exit fullscreen"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
            <img
              src={selectedImage.url}
              alt={selectedImage.title || 'Portfolio image'}
              className={isFullscreen ? 'max-w-full max-h-full object-contain' : 'max-w-full max-h-[70vh] mx-auto block'}
            />
            {!isFullscreen && (
              <div className="p-6">
                <h2 id="lightbox-title" className="text-2xl font-bold text-gray-800 dark:text-white mb-2">{selectedImage.title}</h2>
                {selectedImage.description && (
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{selectedImage.description}</p>
                )}
                <div className="flex flex-wrap gap-2 mb-4">
                  {Array.isArray(selectedImage.category) ? (
                    selectedImage.category.map((cat, index) => (
                      <span key={index} className="inline-block px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full text-sm font-semibold">
                        {cat}
                      </span>
                    ))
                  ) : (
                    <span className="inline-block px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full text-sm font-semibold">
                      {selectedImage.category}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700 pt-3">
                  © {new Date().getFullYear()} Evan Iles
                </p>
              </div>
            )}
          </div>

          {/* Next Arrow */}
          {!isFullscreen && sortedImages.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNextImage();
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white dark:bg-gray-800 text-gray-800 dark:text-white rounded-full flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors z-10 shadow-lg"
              aria-label="Next image"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default Gallery;
