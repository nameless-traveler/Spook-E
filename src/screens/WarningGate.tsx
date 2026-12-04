import { useState } from 'react';
import { BRAND } from '../config/brand';
import { unlockAudio } from '../core/audio';

interface Props {
  onAccept: () => void;
}

/** Content warning. Its click is also the user gesture that unlocks browser audio. */
export function WarningGate({ onAccept }: Props) {
  const [fled, setFled] = useState(false);

  function enter() {
    unlockAudio();
    onAccept();
  }

  return (
    <main className="screen center">
      <section className="panel narrow stack warning" aria-labelledby="warning-title">
        <p className="badge blood" style={{ alignSelf: 'center' }}>
          ⚠ Content warning
        </p>
        <h1 id="warning-title" className="title-sm">
          This place is haunted
        </h1>
        <p>
          {BRAND.name} looks like a quiet little game room. It isn't. At random moments, with no
          pattern and no warning, it will show you <strong>sudden jump scares</strong>: frightening
          faces, <strong>flashing images</strong> and <strong>loud screams</strong>.
        </p>
        <ul className="warning-list">
          <li>Scares play at 75% of the app's volume, whatever your game volume is set to. Turn down your speakers or headphones now if you need to.</li>
          <li>Not recommended if you have photosensitive epilepsy, a heart condition, or simply hate being startled.</li>
          <li>Press <kbd>Esc</kbd> to end a scare early.</li>
        </ul>
        {fled ? (
          <p className="muted" role="status">
            Wise. Close this tab and the spirits will forget you were here.
          </p>
        ) : null}
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn ghost" onClick={() => setFled(true)}>
            Flee
          </button>
          <button type="button" className="btn blood big" onClick={enter} autoFocus>
            I dare to enter
          </button>
        </div>
      </section>
    </main>
  );
}
