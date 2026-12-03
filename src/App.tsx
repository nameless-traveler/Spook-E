import { BRAND } from './config/brand';

export function App() {
  return (
    <main className="screen center">
      <h1 className="title flicker">{BRAND.name}</h1>
      <p className="tagline">{BRAND.tagline}</p>
    </main>
  );
}
