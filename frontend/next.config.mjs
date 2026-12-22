import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  devIndicators: false,
  images: {
    loader: 'custom',
    loaderFile: './src/lib/image-loader.ts',
    // The widths TMDB serves
    imageSizes: [92, 154, 185, 342],
    deviceSizes: [500, 780, 1280],
  },
}

export default withNextIntl(nextConfig);
