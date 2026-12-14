import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { mockSavedGalleryImages } from '../mocks/savedGalleryImages';
import SavedGalleryPanel from './SavedGalleryPanel';

function AuthLayout() {
  const [galleryImages, setGalleryImages] = useState(() =>
    import.meta.env.DEV ? mockSavedGalleryImages : [],
  );
  const pathname = useLocation().pathname;
  const isUploadRoute = pathname === '/upload' || pathname === '/dev/upload';

  return (
    <main className="page-shell">
      <section className="login-panel" aria-labelledby="welcome-heading">
        <Link className="brand" to="/" aria-label="Image Compressor home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M5 10.5A3.5 3.5 0 0 1 8.5 7H13l2 2h8.5a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5h-15A3.5 3.5 0 0 1 5 22.5v-12Z"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="m9.5 20 4.1-4.1a1.8 1.8 0 0 1 2.5 0l1 1 1.1-1.1a1.8 1.8 0 0 1 2.5 0l2.8 2.8M18 11.5h.01"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </span>
          <span className="brand-name">little<span>jpg</span></span>
        </Link>

        <div className="form-content">
          <Outlet />
        </div>

        <footer className="panel-footer">
          <span>© 2026 littlejpg</span>
          <span className="footer-dot" aria-hidden="true">·</span>
        </footer>
      </section>

      <aside
        className={
          isUploadRoute ? 'visual-panel visual-panel-gallery' : 'visual-panel'
        }
        aria-label={isUploadRoute ? 'Saved image gallery' : 'Image compression preview'}
      >
        {isUploadRoute ? (
          <SavedGalleryPanel
            images={galleryImages}
            onDeleteImage={(imageId) => {
              setGalleryImages((images) =>
                images.filter((image) => image.id !== imageId),
              );
            }}
          />
        ) : (
          <>
            <div className="visual-topline">
              <span className="online-indicator" />
              <span>Compress by up to 50%.</span>
            </div>

            <div className="visual-center">
              <div className="photo-card">
                <div className="photo-scene">
                  <div className="sun" />
                  <div className="mountain mountain-back" />
                  <div className="mountain mountain-front" />
                  <div className="water" />
                  <div className="water-shimmer shimmer-one" />
                  <div className="water-shimmer shimmer-two" />
                  <div className="water-shimmer shimmer-three" />
                </div>
                <div className="photo-caption">
                  <span>coastline_04.jpg</span>
                  <span>ORIGINAL</span>
                </div>
              </div>

              <div className="compression-mark" aria-hidden="true">
                <span />
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 12h14m-5-5 5 5-5 5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.7"
                  />
                </svg>
              </div>

              <div className="result-card">
                <div className="result-preview">
                  <div className="mini-mountain mini-back" />
                  <div className="mini-mountain mini-front" />
                  <span className="result-sparkle">✳</span>
                </div>
                <div className="result-details">
                  <div>
                    <span className="result-label">COMPRESSED</span>
                    <strong>smaller_costline.jpg</strong>
                  </div>
                  <span className="size-badge">−82%</span>
                </div>
              </div>

              <div className="floating-badge">
                <span className="badge-check" aria-hidden="true">✓</span>
                <span><strong>2.4 MB</strong><small>saved</small></span>
              </div>
            </div>

            <div className="visual-bottom">
              <div className="visual-bottom-meta">
                <span>01 — 02</span>
                <span className="progress-track"><span /></span>
              </div>
            </div>
            <div className="decorative-star star-one" aria-hidden="true">✳</div>
            <div className="decorative-star star-two" aria-hidden="true">✳</div>
          </>
        )}
      </aside>
    </main>
  );
}

export default AuthLayout;
