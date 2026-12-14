import { formatFileSize } from '../lib/formatFileSize';
import {
  GalleryDeleteButton,
  GalleryDownloadButton,
} from './GalleryActions';

export interface SavedGalleryImage {
  id: string;
  fileName: string;
  previewUrl: string;
  downloadUrl: string;
  compressedSize: number;
}

interface GalleryImageCardProps {
  image: SavedGalleryImage;
  onDelete?: (imageId: string) => void;
}

function GalleryImageCard({ image, onDelete }: GalleryImageCardProps) {
  return (
    <li className="saved-gallery-card">
      <div className="gallery-image-preview">
        <img alt={image.fileName} loading="lazy" src={image.previewUrl} />
        <div className="gallery-image-info">
          <strong>{image.fileName}</strong>
          <span>{formatFileSize(image.compressedSize)}</span>
        </div>
      </div>
      <div className="gallery-image-actions">
        <GalleryDownloadButton
          downloadUrl={image.downloadUrl}
          fileName={image.fileName}
        />
        <GalleryDeleteButton
          fileName={image.fileName}
          onDelete={onDelete ? () => onDelete(image.id) : undefined}
        />
      </div>
    </li>
  );
}

export default GalleryImageCard;
