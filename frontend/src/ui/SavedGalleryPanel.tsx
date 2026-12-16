import GalleryImageCard, { type SavedGalleryImage } from './GalleryImageCard';

interface SavedGalleryPanelProps {
  images: SavedGalleryImage[];
  isLoading?: boolean;
  errorMessage?: string;
  deleteErrorMessage?: string;
  onDeleteImage?: (imageId: string) => void;
  isDeletingImage?: boolean;
}

function SavedGalleryPanel({
  images,
  isLoading = false,
  errorMessage = '',
  deleteErrorMessage = '',
  onDeleteImage,
  isDeletingImage = false,
}: SavedGalleryPanelProps) {
  return (
    <>
      <div className="flex min-h-0 w-full flex-1 flex-col self-stretch">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="m-0 font-display text-[clamp(25px,3vw,36px)] tracking-[-1.4px] text-[#394537]">
              Saved images
            </h2>
          </div>
          <span className="grid h-9 w-9 place-items-center rounded-full border border-[#5b6f472e] bg-white/55 text-[13px] font-bold text-[#586d3e]">
            {images.length}
          </span>
        </div>

        {deleteErrorMessage && (
          <p className="m-auto p-[18px] text-center text-[13px] text-[#aa4842]" role="alert">
            {deleteErrorMessage}
          </p>
        )}

        {isLoading ? (
          <p className="m-auto p-[18px] text-center text-[13px] text-[#66705f]" role="status">
            Loading saved images…
          </p>
        ) : errorMessage ? (
          <p className="m-auto p-[18px] text-center text-[13px] text-[#aa4842]" role="alert">
            {errorMessage}
          </p>
        ) : images.length === 0 ? (
          <div className="flex min-h-[290px] flex-1 flex-col items-center justify-center rounded-[15px] border border-dashed border-[#5b6f4747] bg-white/35 p-7 text-center">
            <div className="mb-[14px] grid h-[58px] w-[58px] place-items-center rounded-2xl bg-white/65 text-[#71845b]" aria-hidden="true">
              <svg className="h-8 w-8" viewBox="0 0 32 32" fill="none">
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
            <h3 className="m-0 font-display text-[17px] text-[#394537]">
              Your gallery is empty
            </h3>
            <p className="mt-2 max-w-[250px] text-xs leading-[1.5] text-[#708061]">
              Saved compressed images will appear here.
            </p>
          </div>
        ) : (
          <ul className="grid min-h-0 flex-1 auto-rows-[minmax(180px,1fr)] grid-cols-2 gap-3.5 overflow-y-auto m-0 list-none p-[2px]">
            {images.map((image) => (
              <GalleryImageCard
                image={image}
                key={image.id}
                onDelete={onDeleteImage}
                isDeleting={isDeletingImage}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center gap-[10px] pb-[5px] text-[8px] font-bold tracking-[1px] text-[#708061]">
        <span>
          {images.length} {images.length === 1 ? 'IMAGE' : 'IMAGES'} SAVED
        </span>
      </div>
    </>
  );
}

export default SavedGalleryPanel;
