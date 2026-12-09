import { useEffect, useState, type FormEvent } from 'react';
import { authorizationHeaders } from '../auth';
import { imageProcessingRequestSchema } from '../definitions';
import { routes } from '../routes';

interface ImageUploadPageProps {
  email: string;
  onSignOut: () => void;
  token: string;
}

interface ProcessedImage {
  downloadUrl: string;
  fileName: string;
}

function getFileName(fileName: string): string {
  const nameWithoutExtension = fileName.replace(/\.[^.]+$/, '') || 'image';
  return `${nameWithoutExtension}-compressed.jpg`;
}

function ImageUploadPage({ email, onSignOut, token }: ImageUploadPageProps) {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(75);
  const [isProcessing, setIsProcessing] = useState(false);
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

    const request = imageProcessingRequestSchema.safeParse({ file, quality });
    if (!request.success) {
      setErrorMessage(
        request.error.issues[0]?.message ?? 'Choose an image to compress.',
      );
      return;
    }

    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append('file', request.data.file);
      formData.append('quality', String(request.data.quality));

      const response = await fetch(routes.processImage.url, {
        method: routes.processImage.method,
        headers: authorizationHeaders(token),
        body: formData,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(body || 'Unable to process this image. Please try again.');
      }

      const imageBlob = await response.blob();
      if (imageBlob.size === 0) {
        throw new Error('The server returned an empty image.');
      }

      setProcessedImage({
        downloadUrl: URL.createObjectURL(imageBlob),
        fileName: getFileName(request.data.file.name),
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

  return (
    <section className="upload-page" aria-labelledby="welcome-heading">
      <header className="upload-header">
        <div>
          <p className="eyebrow">YOUR IMAGE WORKSPACE</p>
          <h1 id="welcome-heading">Welcome back.</h1>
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
          id="image-file"
          name="file"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setProcessedImage(null);
            setErrorMessage('');
          }}
          type="file"
        />
        {file && <p className="selected-file">{file.name}</p>}

        <div className="quality-heading">
          <label htmlFor="quality">Compression quality</label>
          <output htmlFor="quality">{quality}</output>
        </div>
        <input
          id="quality"
          max="100"
          min="0"
          onChange={(event) => setQuality(Number(event.target.value))}
          type="range"
          value={quality}
        />
        <p className="quality-hint">Higher quality keeps more image detail.</p>

        {errorMessage && (
          <p className="error-message" role="alert">
            {errorMessage}
          </p>
        )}

        <button
          className="submit-button"
          disabled={isProcessing}
          type="submit"
        >
          {isProcessing ? 'Compressing…' : 'Compress image'}
        </button>
      </form>

      {processedImage && (
        <div className="upload-result" role="status">
          <div>
            <p className="eyebrow">IMAGE READY</p>
            <strong>{processedImage.fileName}</strong>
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
