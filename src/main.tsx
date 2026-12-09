import { render } from 'preact';
import '@fontsource/chakra-petch/700.css';
import '@fontsource-variable/plus-jakarta-sans';

// Halaman sementara dari T03. Layar game dibangun di T14.
function Kerangka() {
  return (
    <main
      style={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
        background: '#070B1A',
        color: '#EAF2FF',
        fontFamily: "'Plus Jakarta Sans Variable', system-ui, sans-serif",
        textAlign: 'center',
      }}
    >
      <div>
        <h1 style={{ fontFamily: "'Chakra Petch', sans-serif", fontSize: '2.5rem', margin: 0 }}>
          Fantastic Beat
        </h1>
        <p style={{ color: '#A9B6D3' }}>Kerangka proyek siap. Layar game dibangun di tugas T14.</p>
      </div>
    </main>
  );
}

const root = document.getElementById('app');
if (root) render(<Kerangka />, root);
