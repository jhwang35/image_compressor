import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatFileSize } from '../lib/formatFileSize';
import {
  GalleryDeleteButton,
  GalleryDownloadButton,
} from './GalleryActions';

export interface SavedGalleryImage {
  id: string;
  fileName: string;
  previewUrl?: string;
  downloadUrl?: string;
  compressedSize: number;
  createdAt?: string;
}

interface GalleryImageCardProps {
  image: SavedGalleryImage;
  onDelete?: (imageId: string) => void;
  isDeleting?: boolean;
}

function GalleryImageCard({
  image,
  onDelete,
  isDeleting = false,
}: GalleryImageCardProps) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previewLabelId = useId();
  const savedDate = image.createdAt ? new Date(image.createdAt) : null;
  const savedDateLabel =
    savedDate && !Number.isNaN(savedDate.getTime())
      ? savedDate.toLocaleDateString()
      : null;

  useEffect(() => {
    if (!isPreviewOpen) {
      return;
    }

    const previewButton = previewButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function handlePreviewKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsPreviewOpen(false);
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handlePreviewKeyDown);
    return () => {
      document.removeEventListener('keydown', handlePreviewKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previewButton?.isConnected) {
        previewButton.focus();
      }
    };
  }, [isPreviewOpen]);

  return (
    <li className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/75 bg-white/[0.78] shadow-[0_10px_24px_rgba(67,83,54,0.1)]">
      <div className="basis-[clamp(120px,17vh,150px)] shrink-0 overflow-hidden bg-[#f0f3eb]">
        <button
          aria-label={`View ${image.fileName} full size`}
          className="block h-full w-full cursor-zoom-in border-0 bg-transparent p-0 focus-visible:outline-3 focus-visible:outline-[#627744] focus-visible:outline-offset-[-3px]"
          onClick={() => setIsPreviewOpen(true)}
          ref={previewButtonRef}
          type="button"
        >
          <img
            className="block h-full w-full object-cover"
            alt={
              image.previewUrl
                ? image.fileName
                : `Placeholder preview for ${image.fileName}`
            }
            loading="lazy"
            src={image.previewUrl ?? '/placeholder/saved-image.svg'}
          />
        </button>
      </div>
      <div className="flex flex-col gap-[3px] px-3 py-[10px] text-[#293126]">
        <strong className="mb-0.5 overflow-hidden text-[13px] text-ellipsis whitespace-nowrap">
          {image.fileName}
        </strong>
        <span className="text-[11px] leading-[1.25] text-[#6b7567]">
          Size: {formatFileSize(image.compressedSize)}
        </span>
        {savedDateLabel && (
          <span className="text-[11px] leading-[1.25] text-[#6b7567]">
            Saved: {savedDateLabel}
          </span>
        )}
      </div>
      {(image.downloadUrl || onDelete) && (
        <div className="flex justify-end gap-2 px-[10px] py-[9px]">
          {image.downloadUrl && (
            <GalleryDownloadButton
              downloadUrl={image.downloadUrl}
              fileName={image.fileName}
            />
          )}
          {onDelete && (
            <GalleryDeleteButton
              fileName={image.fileName}
              isDeleting={isDeleting}
              onDelete={() => onDelete(image.id)}
            />
          )}
        </div>
      )}
      {isPreviewOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] grid place-items-center bg-[rgba(22,27,20,0.9)] p-6 backdrop-blur-sm"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setIsPreviewOpen(false);
              }
            }}
          >
            <div
              aria-modal="true"
              aria-labelledby={previewLabelId}
              className="flex max-h-full max-w-full flex-col gap-3"
              role="dialog"
            >
              <div className="flex items-center justify-between gap-4 text-sm font-semibold text-white">
                <span id={previewLabelId} className="break-all">{image.fileName}</span>
                <button
                  aria-label="Close image preview"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/30 bg-white/10 p-0 text-[27px] leading-none text-white transition-colors hover:bg-white/25 focus-visible:bg-white/25"
                  onClick={() => setIsPreviewOpen(false)}
                  ref={closeButtonRef}
                  type="button"
                >
                  ×
                </button>
              </div>
              <img
                alt={image.fileName}
                className="block h-auto w-auto max-h-[calc(100vh-112px)] max-w-[min(92vw,1400px)] object-contain"
                src={image.previewUrl ?? '/placeholder/saved-image.svg'}
              />
            </div>
          </div>,
          document.body,
        )}
    </li>
  );
}

export default GalleryImageCard;
