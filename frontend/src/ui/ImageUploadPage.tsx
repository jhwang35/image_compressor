import { useEffect, useState, type FormEvent } from 'react';
import { processImage, saveImage } from '../api/images';
import { imageProcessingRequestSchema } from '../definitions';
import { formatFileSize } from '../lib/formatFileSize';

interface ImageUploadPageProps {
  email: string;
  onSignOut: () => void;
  token: string;
}

interface ProcessedImage {
  blob: Blob;
  downloadUrl: string;
  fileName: string;
  originalSize: number;
  compressedSize: number;
  percentSaved: number;
  quality: number;
}

function getCompressionSummary(percentSaved: number) {
  if (percentSaved === 0) {
    return 'No change in file size.';
  }

  const percentChange = `${Math.abs(percentSaved).toFixed(1)}%`;

  return percentSaved > 0
    ? `Saved ${percentChange}`
    : `File grew by ${percentChange}`;
}

function getFileName(fileName: string): string {
  const nameWithoutExtension = fileName.replace(/\.[^.]+$/, '') || 'image';
  return `${nameWithoutExtension}-compressed.jpg`;
}

function ImageUploadPage({ email, onSignOut, token }: ImageUploadPageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(75);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(
    null,
  );

  useEffect(() => {
    return () => {
      if (processedImage) {
        URL.revokeObjectURL(processedImage.downloadUrl);
      }
    };
  }, [processedImage]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage('');
    setProcessedImage(null);
    setIsSaved(false);

    if (!file) {
      setErrorMessage('Choose an image file.');
      return;
    }

    const request = imageProcessingRequestSchema.safeParse({ file, quality });
    if (!request.success) {
      setErrorMessage(
        request.error.issues[0]?.message ?? 'Choose an image to compress.',
      );
      return;
    }

    setIsProcessing(true);

    try {
      const result = await processImage(
        request.data.file,
        request.data.quality,
        token,
      );

      setProcessedImage({
        ...result,
        downloadUrl: URL.createObjectURL(result.blob),
        fileName: getFileName(request.data.file.name),
        quality: request.data.quality,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to connect. Please try again.',
      );
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleSave() {
    if (!processedImage || isSaving || isSaved) {
      return;
    }

    setErrorMessage('');
    setIsSaving(true);

    try {
      await saveImage(
        processedImage.blob,
        processedImage.fileName,
        processedImage.originalSize,
        processedImage.quality,
        token,
      );
      setIsSaved(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to connect. Please try again.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="upload-page" aria-labelledby="welcome-heading">
      <header className="upload-header">
        <div>
          <h1 id="welcome-heading">Upload an image</h1>
        </div>
        <button className="text-button" onClick={onSignOut} type="button">
          Sign out
        </button>
      </header>

      <p className="form-description">
        Signed in as <strong>{email}</strong>. Choose an image to compress.
      </p>

      <form className="upload-form" noValidate onSubmit={handleSubmit}>
        <label htmlFor="image-file">Image</label>
        <input
          accept="image/*"
          disabled={isProcessing || isSaving}
          id="image-file"
          name="file"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setProcessedImage(null);
            setIsSaved(false);
            setErrorMessage('');
          }}
          type="file"
        />
        {file && (
          <p className="selected-file">
            {file.name} · {formatFileSize(file.size)}
          </p>
        )}

        <div className="quality-heading">
          <label htmlFor="quality">Compression quality</label>
          <output htmlFor="quality">{quality}</output>
        </div>
        <input
          disabled={isProcessing || isSaving}
          id="quality"
          max="100"
          min="0"
          onChange={(event) => {
            setQuality(Number(event.target.value));
            setProcessedImage(null);
            setIsSaved(false);
            setErrorMessage('');
          }}
          type="range"
          value={quality}
        />
        {errorMessage && (
          <p className="error-message" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          className="submit-button"
          disabled={isProcessing || isSaving}
          type="submit"
        >
          {isProcessing ? 'Compressing…' : 'Compress image'}
        </button>
        <button
          className="save-library-button"
          disabled={!processedImage || isProcessing || isSaving || isSaved}
          onClick={handleSave}
          type="button"
          aria-describedby="save-library-note"
        >
          {isSaving
            ? 'Saving…'
            : isSaved
              ? 'Saved to library'
              : 'Save to library'}
        </button>
        <p className="save-library-note" id="save-library-note">
          {isSaved
            ? 'Image saved to your library.'
            : 'Compress an image to save it to your library.'}
        </p>
      </form>

      {processedImage && (
        <div className="upload-result" role="status">
          <div>
            <p className="eyebrow">IMAGE READY</p>
            <strong>{processedImage.fileName}</strong>
            <p className="compression-sizes">
              Original: {formatFileSize(processedImage.originalSize)} ·
              Compressed: {formatFileSize(processedImage.compressedSize)}
            </p>
            <p className="compression-summary">
              {getCompressionSummary(processedImage.percentSaved)}
            </p>
          </div>
          <a
            className="download-button"
            download={processedImage.fileName}
            href={processedImage.downloadUrl}
          >
            Download
          </a>
        </div>
      )}
    </section>
  );
}

export default ImageUploadPage;
