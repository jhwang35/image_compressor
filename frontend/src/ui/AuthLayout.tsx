import { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  deleteSavedImage,
  fetchSavedImageContent,
  fetchSavedImages,
} from '../api/images';
import { getAuthSession } from '../lib/auth';
import { mockSavedGalleryImages } from '../mocks/savedGalleryImages';
import SavedGalleryPanel from './SavedGalleryPanel';
import type { SavedGalleryImage } from './GalleryImageCard';

export interface AuthLayoutOutletContext {
  onImageSaved: () => void;
}

function AuthLayout() {
  const pathname = useLocation().pathname;
  const isUploadRoute = pathname === '/upload' || pathname === '/dev/upload';
  const isDevUploadRoute = pathname === '/dev/upload';
  const pageTitle =
    pathname === '/register'
      ? 'Create account'
      : isUploadRoute
        ? 'Compress images'
        : 'Sign in';
  const [galleryImages, setGalleryImages] = useState<SavedGalleryImage[]>([]);
  const [isGalleryLoading, setIsGalleryLoading] = useState(false);
  const [galleryError, setGalleryError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [galleryRefreshKey, setGalleryRefreshKey] = useState(0);
  const onImageSaved = useCallback(() => {
    setGalleryRefreshKey((key) => key + 1);
  }, []);
  const onDeleteImage = useCallback(
    async (imageId: string) => {
      const session = getAuthSession();
      if (!session) {
        setDeleteError('Sign in again before deleting saved images.');
        return;
      }

      setIsDeletingImage(true);
      setDeleteError('');
      try {
        await deleteSavedImage(imageId, session.token);
        const deletedImage = galleryImages.find((image) => image.id === imageId);
        if (deletedImage?.previewUrl) {
          URL.revokeObjectURL(deletedImage.previewUrl);
        }
        setGalleryImages((images) =>
          images.filter((image) => image.id !== imageId),
        );
      } catch (error: unknown) {
        setDeleteError(
          error instanceof Error
            ? error.message
            : 'Unable to delete this saved image. Please try again.',
        );
      } finally {
        setIsDeletingImage(false);
      }
    },
    [galleryImages],
  );
  const visualPanelClassName = isUploadRoute
    ? 'visual-panel relative isolate flex min-h-[calc(100vh_-_36px)] flex-col gap-[18px] overflow-hidden rounded-[20px] px-[clamp(24px,3vw,44px)] pt-[34px] pb-[37px] max-[1050px]:px-[35px] max-[800px]:hidden'
    : 'visual-panel relative isolate flex min-h-[calc(100vh_-_36px)] flex-col justify-between overflow-hidden rounded-[20px] px-[clamp(32px,5vw,72px)] pt-[34px] pb-[37px] max-[1050px]:px-[35px] max-[800px]:hidden';

  useEffect(() => {
    document.title = `${pageTitle} — Image Compressor`;
  }, [pageTitle]);

  useEffect(() => {
    let isCurrent = true;
    const previewUrls: string[] = [];
    const revokePreviewUrls = () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.length = 0;
    };

    if (isDevUploadRoute) {
      setGalleryImages(mockSavedGalleryImages);
      setGalleryError('');
      setIsGalleryLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    if (pathname !== '/upload') {
      setGalleryImages([]);
      setGalleryError('');
      setIsGalleryLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    const session = getAuthSession();
    if (!session) {
      setGalleryImages([]);
      setGalleryError('');
      setIsGalleryLoading(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsGalleryLoading(true);
    setGalleryImages([]);
    setGalleryError('');
    setDeleteError('');
    fetchSavedImages(session.token)
      .then(async (images) => {
        const contentResults = await Promise.allSettled(
          images.map(async (image) => {
            const blob = await fetchSavedImageContent(image.id, session.token);
            const previewUrl = URL.createObjectURL(blob);
            previewUrls.push(previewUrl);
            return { ...image, previewUrl, downloadUrl: previewUrl };
          }),
        );
        const failedResult = contentResults.find(
          (result): result is PromiseRejectedResult =>
            result.status === 'rejected',
        );
        if (failedResult) {
          throw failedResult.reason;
        }

        const imagesWithContent = contentResults.map((result) => {
          if (result.status !== 'fulfilled') {
            throw result.reason;
          }
          return result.value;
        });

        if (isCurrent) {
          setGalleryImages(imagesWithContent);
        } else {
          revokePreviewUrls();
        }
      })
      .catch((error: unknown) => {
        revokePreviewUrls();
        if (isCurrent) {
          setGalleryError(
            error instanceof Error
              ? error.message
              : 'Unable to load your saved images. Please try again.',
          );
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsGalleryLoading(false);
        }
      });

    return () => {
      isCurrent = false;
      revokePreviewUrls();
    };
  }, [galleryRefreshKey, isDevUploadRoute, pathname]);

  return (
    <main className="grid min-h-screen grid-cols-[minmax(430px,0.92fr)_minmax(500px,1.08fr)] gap-[18px] p-[18px] max-[1050px]:grid-cols-[minmax(380px,0.9fr)_minmax(400px,1.1fr)] max-[800px]:grid-cols-1 max-[800px]:gap-3 max-[800px]:p-3">
      <section
        className="flex min-h-[calc(100vh_-_36px)] flex-col rounded-[20px] border border-[#e8e9e3] bg-[#fbfcf9] pt-[34px] pb-[25px] px-[clamp(36px,6vw,92px)] max-[1050px]:px-10 max-[800px]:min-h-[calc(100vh_-_24px)] max-[480px]:rounded-[15px] max-[480px]:px-6 max-[480px]:pt-6 max-[480px]:pb-5"
        aria-labelledby="welcome-heading"
      >
        <Link
          className="inline-flex w-fit items-center gap-[10px] text-inherit no-underline"
          to="/"
          aria-label="Image Compressor home"
        >
          <span
            className="grid h-[35px] w-[35px] place-items-center rounded-[11px] bg-[#e8ecdf] text-[#627744]"
            aria-hidden="true"
          >
            <svg className="h-6 w-6" viewBox="0 0 32 32" fill="none">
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
          <span className="font-display text-[19px] font-extrabold tracking-[-0.8px]">
            little<span className="text-[#738957]">jpg</span>
          </span>
        </Link>

        <div className="my-auto w-full max-w-[400px] py-[60px] max-[480px]:py-[50px]">
          <Outlet context={{ onImageSaved }} />
        </div>

        <footer className="flex items-center gap-[10px] text-[10px] text-[#a1a69d]">
          <span>© 2026 littlejpg</span>
          <span className="text-[15px] text-[#c1c5bb]" aria-hidden="true">·</span>
        </footer>
      </section>

      <aside
        className={visualPanelClassName}
        aria-label={isUploadRoute ? 'Saved image gallery' : 'Image compression preview'}
      >
        {isUploadRoute ? (
          <SavedGalleryPanel
            images={galleryImages}
            isLoading={isGalleryLoading}
            errorMessage={galleryError}
            deleteErrorMessage={deleteError}
            isDeletingImage={isDeletingImage}
            onDeleteImage={isDevUploadRoute
              ? (imageId) => {
                  setGalleryImages((images) =>
                    images.filter((image) => image.id !== imageId),
                  );
                }
              : onDeleteImage}
          />
        ) : (
          <>
            <div className="flex items-center gap-[9px] text-[9px] font-bold tracking-[1.7px] text-[#687557]">
              <span className="h-[7px] w-[7px] rounded-full bg-[#899e67] shadow-[0_0_0_3px_rgba(137,158,103,0.16)]" />
              <span>Compress by up to 50%.</span>
            </div>

            <div className="relative my-[35px] mx-auto grid w-[min(100%,530px)] grid-cols-[1fr_36px_0.82fr] items-center gap-[15px] self-center max-[1050px]:grid-cols-[1fr_25px_0.82fr] max-[1050px]:gap-[9px]">
              <div className="overflow-hidden rounded-[13px] border border-white/70 bg-white/80 shadow-[0_20px_50px_rgba(67,83,54,0.13)]">
                <div className="photo-scene">
                  <div className="sun" />
                  <div className="mountain mountain-back" />
                  <div className="mountain mountain-front" />
                  <div className="water" />
                  <div className="water-shimmer shimmer-one" />
                  <div className="water-shimmer shimmer-two" />
                  <div className="water-shimmer shimmer-three" />
                </div>
                <div className="flex min-h-[43px] items-center justify-between px-[13px]">
                  <span className="font-display text-[10px] font-bold text-[#5d645a]">
                    coastline_04.jpg
                  </span>
                  <span className="text-[7px] font-bold tracking-[1px] text-[#9da398]">
                    ORIGINAL
                  </span>
                </div>
              </div>

              <div className="flex h-9 items-center justify-center text-[#71835a]" aria-hidden="true">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 12h14m-5-5 5 5-5 5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.7"
                  />
                </svg>
              </div>

              <div className="translate-y-7 overflow-hidden rounded-[13px] border border-white/70 bg-white/80 shadow-[0_20px_50px_rgba(67,83,54,0.13)]">
                <div className="result-preview">
                  <div className="mini-mountain mini-back" />
                  <div className="mini-mountain mini-front" />
                  <span className="absolute top-[11px] right-3 text-[13px] text-white/85">✳</span>
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-2 px-3">
                  <div className="flex flex-col gap-[5px]">
                    <span className="text-[7px] font-bold tracking-[1px] text-[#9da398]">
                      COMPRESSED
                    </span>
                    <strong className="whitespace-nowrap font-display text-[10px] text-[#434a40]">
                      smaller_costline.jpg
                    </strong>
                  </div>
                  <span className="rounded-[6px] bg-[#edf2e8] px-[7px] py-[5px] text-[9px] font-bold text-[#6e854f]">
                    −82%
                  </span>
                </div>
              </div>

              <div className="absolute right-[-18px] bottom-[2px] flex items-center gap-[9px] rounded-[10px] border border-white/70 bg-white/95 px-[13px] py-[10px] shadow-[0_11px_26px_rgba(67,83,54,0.13)]">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#edf2e6] text-xs text-[#6d824d]" aria-hidden="true">
                  ✓
                </span>
                <span className="flex flex-col gap-0.5">
                  <strong className="font-display text-[10px] text-[#3e4739]">2.4 MB</strong>
                  <small className="text-[8px] text-[#949b8c]">saved</small>
                </span>
              </div>
            </div>

            <div className="flex items-end justify-between">
              <div className="flex items-center gap-[10px] pb-[5px] text-[8px] font-bold tracking-[1px] text-[#708061]">
                <span>01 — 02</span>
                <span className="h-[2px] w-[58px] bg-[#5b6f4733]">
                  <span className="block h-full w-[52%] bg-[#6f8452]" />
                </span>
              </div>
            </div>
            <div className="absolute top-[24%] right-[12%] text-[16px] text-[#6f845266]" aria-hidden="true">✳</div>
            <div className="absolute bottom-[26%] left-[10%] text-[11px] text-[#6f845266]" aria-hidden="true">✳</div>
          </>
        )}
      </aside>
    </main>
  );
}

export default AuthLayout;
