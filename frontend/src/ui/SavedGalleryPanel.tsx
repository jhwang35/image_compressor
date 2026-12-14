import GalleryImageCard, { type SavedGalleryImage } from './GalleryImageCard';

interface SavedGalleryPanelProps {
  images: SavedGalleryImage[];
  onDeleteImage?: (imageId: string) => void;
}

function SavedGalleryPanel({ images, onDeleteImage }: SavedGalleryPanelProps) {
  return (
    <>
      <div className="visual-topline">
        <span className="online-indicator" />
        <span>YOUR SAVED GALLERY</span>
      </div>

      <div className="saved-gallery-content">
        <div className="saved-gallery-heading">
          <div>
            <h2>Saved images</h2>
          </div>
          <span className="saved-gallery-count">{images.length}</span>
        </div>

        {images.length === 0 ? (
          <div className="saved-gallery-empty">
            <div className="saved-gallery-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <rect
                  x="4"
                  y="5"
                  width="24"
                  height="22"
                  rx="4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <circle cx="12" cy="12" r="2.2" fill="currentColor" />
                <path
                  d="m6 23 7-7 4 4 3-3 6 6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.7"
                />
              </svg>
            </div>
            <h3>Your gallery is empty</h3>
            <p>Saved compressed images will appear here.</p>
          </div>
        ) : (
          <ul className="saved-gallery-grid">
            {images.map((image) => (
              <GalleryImageCard
                image={image}
                key={image.id}
                onDelete={onDeleteImage}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="visual-bottom-meta">
        <span>
          {images.length} {images.length === 1 ? 'IMAGE' : 'IMAGES'} SAVED
        </span>
      </div>
    </>
  );
}

export default SavedGalleryPanel;
