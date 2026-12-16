import { useEffect, useState, type FormEvent } from 'react';
import { processImage, saveImage } from '../api/images';
import {
  imageProcessingRequestSchema,
  SUPPORTED_IMAGE_MIME_TYPES,
} from '../definitions';
import { formatFileSize } from '../lib/formatFileSize';

interface ImageUploadPageProps {
  email: string;
  onImageSaved?: () => void;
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
  originalRetained: boolean;
  quality: number;
}

function getCompressionSummary(percentSaved: number, originalRetained: boolean) {
  if (originalRetained) {
    return 'Already optimized, select a lower quality';
  }

  if (percentSaved === 0) {
    return 'No change in file size.';
  }

  const percentChange = `${Math.abs(percentSaved).toFixed(1)}%`;

  return percentSaved > 0
    ? `Saved ${percentChange}`
    : `File grew by ${percentChange}`;
}

function getFileName(fileName: string, originalRetained: boolean): string {
  const nameWithoutExtension = fileName.replace(/\.[^.]+$/, '') || 'image';
  const extension = originalRetained
    ? fileName.match(/\.[^.]+$/)?.[0] ?? ''
    : '.jpg';
  return `${nameWithoutExtension}-${originalRetained ? 'original' : 'compressed'}${extension}`;
}

function ImageUploadPage({
  email,
  onImageSaved,
  onSignOut,
  token,
}: ImageUploadPageProps) {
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
        fileName: getFileName(request.data.file.name, result.originalRetained),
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
      onImageSaved?.();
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
    <section className="w-full" aria-labelledby="welcome-heading">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1
            className="m-0 font-display text-[clamp(32px,3.5vw,42px)] font-bold leading-[1.15] tracking-[-2px]"
            id="welcome-heading"
          >
            Upload an image
          </h1>
        </div>
        <button
          className="mt-[6px] cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-[#687e4c] transition-transform duration-[120ms] active:scale-[0.97]"
          onClick={onSignOut}
          type="button"
        >
          Sign out
        </button>
      </header>

      <p className="mb-[33px] mt-[15px] text-[15px] leading-[1.7] text-[#7b8179]">
        Signed in as <strong>{email}</strong>
      </p>

      <form className="flex flex-col gap-2.5" noValidate onSubmit={handleSubmit}>
        <label className="text-[13px] font-semibold text-[#3c433d]" htmlFor="image-file">
          Image
        </label>
        <input
          accept={SUPPORTED_IMAGE_MIME_TYPES.join(',')}
          disabled={isProcessing || isSaving}
          className="w-full rounded-[9px] border border-dashed border-[#cbd1c2] bg-white p-3 text-[13px] text-[#697066] file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#687e4c] file:px-3 file:py-2 file:text-[13px] file:font-semibold file:text-white file:transition-[background,transform] file:duration-150 hover:file:-translate-y-px hover:file:bg-[#586d3e] active:file:scale-[0.97] disabled:cursor-not-allowed disabled:file:cursor-not-allowed disabled:file:opacity-60"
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
        <p className="m-0 text-xs text-[#7b8179]">
          Supported formats: JPEG, PNG, GIF, BMP, and TIFF.
        </p>
        {file && (
          <p className="m-0 break-words text-xs text-[#7b8179]">
            {file.name} · {formatFileSize(file.size)}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between">
          <label className="text-[13px] font-semibold text-[#3c433d]" htmlFor="quality">
            Compression quality
          </label>
          <output className="text-[13px] font-bold text-[#687e4c]" htmlFor="quality">
            {quality}
          </output>
        </div>
        <input
          className="w-full accent-[#687e4c]"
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
          <p className="my-1 flex items-start gap-2 text-[13px] leading-[1.5] text-[#aa4842]" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          className="mt-[3px] flex h-[51px] w-full items-center justify-center gap-[9px] rounded-[9px] border-0 bg-[#687e4c] text-sm font-semibold text-white shadow-[0_5px_12px_rgba(74,94,49,0.12)] transition-[background,transform] duration-150 hover:-translate-y-px hover:bg-[#586d3e] active:scale-[0.97] enabled:cursor-pointer disabled:cursor-wait disabled:opacity-75"
          disabled={isProcessing || isSaving}
          type="submit"
        >
          {isProcessing ? 'Compressing…' : 'Compress image'}
        </button>
        <button
          className="min-h-[46px] rounded-[9px] border border-[#dfe3d8] bg-[#edf2e8] text-sm font-semibold text-[#586d3e] opacity-70 transition-[background-color,border-color,transform] duration-150 enabled:active:scale-[0.97] enabled:cursor-pointer enabled:opacity-100 enabled:bg-[#687e4c] enabled:text-white enabled:hover:border-[#586d3e] enabled:hover:bg-[#586d3e] disabled:cursor-not-allowed"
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
        <p className="m-0 -mt-1 text-center text-xs text-[#7b8179]" id="save-library-note">
          {isSaved
            ? 'Image saved to your library.'
            : ''}
        </p>
      </form>

      {processedImage && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] border border-[#e4e6df] bg-white p-[14px]" role="status">
          <div>
            <p className="mb-[5px] text-[10px] font-bold tracking-[1.7px] text-[#879079]">
              IMAGE READY
            </p>
            <strong className="break-words text-[13px] text-[#434a40]">
              {processedImage.fileName}
            </strong>
            <p className="mt-[6px] text-xs text-[#7b8179]">
              Original: {formatFileSize(processedImage.originalSize)} ·
              Compressed: {formatFileSize(processedImage.compressedSize)}
            </p>
            <p className="mt-[6px] text-xs font-semibold text-[#586d3e]">
              {getCompressionSummary(
                processedImage.percentSaved,
                processedImage.originalRetained,
              )}
            </p>
          </div>
          <a
            className="shrink-0 rounded-[7px] bg-[#edf2e8] px-3 py-[9px] text-[13px] font-semibold text-[#586d3e] no-underline transition-transform duration-[120ms] active:scale-[0.97]"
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
