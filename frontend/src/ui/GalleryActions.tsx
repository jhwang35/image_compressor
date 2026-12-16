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
      className="group grid h-[34px] w-[34px] place-items-center rounded-lg border border-transparent bg-[rgba(104,139,77,0.12)] p-0 transition-[background-color,border-color,color,transform] duration-[140ms] hover:border-[rgba(69,125,64,0.22)] hover:bg-[rgba(104,139,77,0.2)] active:scale-[0.97]"
      download={fileName}
      href={downloadUrl}
      title={`Download ${fileName}`}
    >
      <svg className="h-[18px] w-[18px] text-[#687066] transition-colors duration-[140ms] group-hover:text-[#397c3e] group-focus-visible:text-[#397c3e]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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
  isDeleting?: boolean;
}

export function GalleryDeleteButton({
  fileName,
  onDelete,
  isDeleting = false,
}: GalleryDeleteButtonProps) {
  return (
    <button
      aria-label={`Delete ${fileName}`}
      className="group grid h-[34px] w-[34px] place-items-center rounded-lg border border-transparent bg-[rgba(186,82,82,0.1)] p-0 transition-[background-color,border-color,color,transform] duration-[140ms] active:scale-[0.97] hover:border-[rgba(178,52,52,0.22)] hover:bg-[rgba(186,82,82,0.18)] enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-55"
      disabled={!onDelete || isDeleting}
      onClick={onDelete}
      title={
        isDeleting
          ? `Deleting ${fileName}`
          : onDelete
            ? `Delete ${fileName}`
            : 'Deleting is not available yet'
      }
      type="button"
    >
      <svg className="h-[18px] w-[18px] text-[#687066] transition-colors duration-[140ms] group-hover:text-[#bd3434] group-focus-visible:text-[#bd3434] group-disabled:text-[#687066]" viewBox="0 0 20 20" fill="none" aria-hidden="true">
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
