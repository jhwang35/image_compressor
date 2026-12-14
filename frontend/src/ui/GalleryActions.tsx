interface GalleryDownloadButtonProps {
  downloadUrl: string;
  fileName: string;
}

export function GalleryDownloadButton({
  downloadUrl,
  fileName,
}: GalleryDownloadButtonProps) {
  return (
    <a
      aria-label={`Download ${fileName}`}
      className="gallery-action-button gallery-download-button"
      download={fileName}
      href={downloadUrl}
      title={`Download ${fileName}`}
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M10 2.75v9m0 0 3.5-3.5M10 11.75 6.5 8.25M3.5 13.25v3h13v-3"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
        />
      </svg>
    </a>
  );
}

interface GalleryDeleteButtonProps {
  fileName: string;
  onDelete?: () => void;
}

export function GalleryDeleteButton({
  fileName,
  onDelete,
}: GalleryDeleteButtonProps) {
  return (
    <button
      aria-label={`Delete ${fileName}`}
      className="gallery-action-button gallery-delete-button"
      disabled={!onDelete}
      onClick={onDelete}
      title={onDelete ? `Delete ${fileName}` : 'Deleting is not available yet'}
      type="button"
    >
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M4.5 6h11m-9.5 0 .6 10h7.8L15 6M8 6V4h4v2m-3 3v4m2-4v4"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
        />
      </svg>
    </button>
  );
}
