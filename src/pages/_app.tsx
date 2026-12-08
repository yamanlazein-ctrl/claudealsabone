import type { AppProps } from 'next/app';
import { PageTransition } from '../components/page-transition';
import { LenisProvider } from '../lib/motion/lenis-provider';
import '../styles/globals.css';
import '../styles/about.css';
import '../styles/library.css';
import '../styles/fatwas.css';
import '../styles/audio.css';
import '../styles/video.css';
import '../styles/digital-index.css';
import '../styles/contact.css';
import '../styles/footer.css';

export default function App({ Component, pageProps, router }: AppProps) {
  return (
    <LenisProvider>
      <PageTransition routeKey={router.pathname}>
        <Component {...pageProps} />
      </PageTransition>
    </LenisProvider>
  );
}



