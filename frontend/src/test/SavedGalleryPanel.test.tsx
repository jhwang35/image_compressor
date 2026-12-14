import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SavedGalleryPanel from '../ui/SavedGalleryPanel';

describe('saved gallery panel', () => {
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
          },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'coastline.jpg' })).toHaveAttribute(
      'src',
      '/coastline.jpg',
    );
    expect(screen.getByText('coastline.jpg')).toBeInTheDocument();
    expect(screen.getByText('1.5 KB')).toBeInTheDocument();
    expect(screen.getByText('1 IMAGE SAVED')).toBeInTheDocument();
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
