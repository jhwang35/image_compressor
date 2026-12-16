import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SavedGalleryPanel from '../ui/SavedGalleryPanel';

describe('saved gallery panel', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows a loading state while saved images are being fetched', () => {
    render(<SavedGalleryPanel images={[]} isLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading saved images');
  });

  it('shows a fetch error instead of the empty state', () => {
    render(
      <SavedGalleryPanel images={[]} errorMessage="Gallery unavailable." />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Gallery unavailable.');
    expect(screen.queryByText('Your gallery is empty')).not.toBeInTheDocument();
  });

  it('shows an empty state when the user has no saved images', () => {
    render(<SavedGalleryPanel images={[]} />);

    expect(
      screen.getByRole('heading', { name: 'Saved images' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Your gallery is empty')).toBeInTheDocument();
  });

  it('renders saved image previews and file sizes', () => {
    render(
      <SavedGalleryPanel
        images={[
          {
            id: 'image-1',
            fileName: 'coastline.jpg',
            previewUrl: '/coastline.jpg',
            downloadUrl: '/coastline.jpg',
            compressedSize: 1536,
            createdAt: '2026-12-01T10:00:00Z',
          },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'coastline.jpg' })).toHaveAttribute(
      'src',
      '/coastline.jpg',
    );
    expect(screen.getByText('coastline.jpg')).toBeInTheDocument();
    expect(screen.getByText('Size: 1.5 KB')).toBeInTheDocument();
    expect(screen.queryByText(/^(Original|Quality):/)).not.toBeInTheDocument();
    expect(screen.getByText('1 IMAGE SAVED')).toBeInTheDocument();
  });

  it('opens the full-size image preview and closes it with Escape', () => {
    render(
      <SavedGalleryPanel
        images={[
          {
            id: 'image-1',
            fileName: 'coastline.jpg',
            previewUrl: '/coastline.jpg',
            compressedSize: 1536,
          },
        ]}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'View coastline.jpg full size' }),
    );

    expect(
      screen.getByRole('dialog', { name: 'coastline.jpg' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'coastline.jpg' })).toHaveLength(2);
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('provides download and delete actions for each image', () => {
    const onDeleteImage = vi.fn();
    render(
      <SavedGalleryPanel
        images={[
          {
            id: 'image-1',
            fileName: 'coastline.jpg',
            previewUrl: '/coastline.jpg',
            downloadUrl: '/coastline-download.jpg',
            compressedSize: 1536,
          },
        ]}
        onDeleteImage={onDeleteImage}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'Download coastline.jpg' }),
    ).toHaveAttribute('download', 'coastline.jpg');
    expect(
      screen.getByRole('link', { name: 'Download coastline.jpg' }),
    ).toHaveAttribute('href', '/coastline-download.jpg');

    fireEvent.click(screen.getByRole('button', { name: 'Delete coastline.jpg' }));
    expect(onDeleteImage).toHaveBeenCalledWith('image-1');
  });
});
