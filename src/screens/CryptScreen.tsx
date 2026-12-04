import { useEffect, useRef, useState, type DragEvent } from 'react';
import { SCARE_VOLUME } from '../config/scare.config';
import { filesFromDrop } from '../core/library/dropFiles';
import type { ImportResult } from '../core/library/importFiles';
import { useScareLibrary } from '../core/library/ScareLibrary';
import { ScareOverlay } from '../core/scare/ScareOverlay';
import { GENERATED_VARIANTS } from '../core/scare/generated/variants';
import type { ScareItem } from '../core/scare/types';

interface Props {
  onBack: () => void;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(1)} GB`;
}

function kindIcon(item: ScareItem): string {
  if (item.kind === 'generated') return '☠';
  if (item.kind === 'video') return '🎞';
  return item.hasAudio ? '🖼🔊' : '🖼';
}

const ACCEPT = 'video/*,image/*,audio/*,.mp4,.m4v,.webm,.ogv,.mov,.png,.jpg,.jpeg,.gif,.webp,.avif,.mp3,.wav,.ogg,.oga,.m4a,.aac,.opus,.flac';

export function CryptScreen({ onBack }: Props) {
  const lib = useScareLibrary();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<{ item: ScareItem; key: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  // React does not know the non-standard folder attributes; set them on the element.
  useEffect(() => {
    const el = folderInput.current;
    if (el) {
      el.setAttribute('webkitdirectory', '');
      el.setAttribute('directory', '');
    }
  }, []);

  async function handleFiles(files: readonly File[]) {
    if (files.length === 0 || busy) return;
    setBusy(true);
    setResult(null);
    try {
      setResult(await lib.importFiles(files));
    } catch {
      setResult({ added: [], skipped: [{ name: `${files.length} file(s)`, reason: 'could not be saved' }] });
    } finally {
      setBusy(false);
    }
  }

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    await handleFiles(await filesFromDrop(e.dataTransfer));
  }

  const count = lib.pool.length;
  const nearlyFull = lib.storage ? lib.storage.usage / lib.storage.quota > 0.85 : false;

  return (
    <main className="screen crypt">
      <div className="wide">
        <header className="topbar">
          <div className="topbar-title">
            <span className="room-kicker">The house's memories</span>
            <h2>Crypt of Clips</h2>
          </div>
          <div className="row">
            <span className="badge blood count-badge" aria-live="polite" data-testid="scare-count">
              {count} {count === 1 ? 'scare' : 'scares'} lurking
            </span>
            <button type="button" className="btn ghost" onClick={onBack}>
              ← Back
            </button>
          </div>
        </header>
        <p className="muted">
          Every scare that is switched on can strike while you play. Add your own videos (or images,
          with a sound file of the same name if you like). Previews play at {Math.round(SCARE_VOLUME * 100)}%
          volume, just like the real thing. Press <kbd>Esc</kbd> to end a preview.
        </p>

        <section
          className={`dropzone panel${dragging ? ' dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => void onDrop(e)}
          aria-label="Add scares"
        >
          <p className="display drop-title">{busy ? 'Burying your clips…' : 'Drop clips or a whole folder here'}</p>
          <p className="muted small">
            Videos: mp4, webm, mov, ogv · Images: png, jpg, gif, webp, avif · Sounds pair with an image of the same name
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn blood" disabled={busy} onClick={() => fileInput.current?.click()}>
              ＋ Add clips
            </button>
            <button type="button" className="btn" disabled={busy} onClick={() => folderInput.current?.click()}>
              📁 Import a folder
            </button>
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={ACCEPT}
            hidden
            data-testid="file-input"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              void handleFiles(files);
            }}
          />
          <input
            ref={folderInput}
            type="file"
            multiple
            hidden
            data-testid="folder-input"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              void handleFiles(files);
            }}
          />
        </section>

        {result ? <ImportReport result={result} onClose={() => setResult(null)} /> : null}
        {lib.uploadsError ? <p className="panel warn" role="alert">{lib.uploadsError}</p> : null}
        {nearlyFull && lib.storage ? (
          <p className="panel warn" role="alert">
            The crypt is nearly full: {formatBytes(lib.storage.usage)} of {formatBytes(lib.storage.quota)} used.
            Remove a few clips before adding big ones.
          </p>
        ) : null}

        <ClipSection
          title="Your scares"
          empty="Nothing of yours lurks here yet. Add a clip above."
          items={lib.uploads}
          detail={(item) => {
            const m = lib.uploadMeta.get(item.id);
            return m ? `${m.name}${m.audioName ? ` + ${m.audioName}` : ''} · ${formatBytes(m.size)}` : '';
          }}
          onPreview={(item) => setPreview({ item, key: Date.now() })}
          onRemove={(item) => void lib.remove(item.id)}
        />
        <ClipSection
          title="Bundled with Spook-E"
          empty="No bundled clips in this build. Drop files into public/scares/ to ship some."
          items={lib.bundled}
          detail={(item) => (item.kind !== 'generated' && item.media.type === 'url' ? decodeURIComponent(item.media.url.split('/scares/')[1] ?? '') : '')}
          onPreview={(item) => setPreview({ item, key: Date.now() })}
        />
        <ClipSection
          title="Built-in nightmares"
          empty=""
          items={lib.generated}
          detail={(item) =>
            item.kind === 'generated' ? (GENERATED_VARIANTS.find((v) => v.id === item.variant)?.description ?? '') : ''
          }
          onPreview={(item) => setPreview({ item, key: Date.now() })}
        />
        {count === 0 ? (
          <p className="panel muted center">
            Every scare is switched off, so Spook-E will summon a built-in one anyway. There is no hiding.
          </p>
        ) : null}
        {lib.storage ? (
          <p className="muted small center">
            Browser storage used: {formatBytes(lib.storage.usage)} of {formatBytes(lib.storage.quota)}. Your clips stay
            in this browser on this device only.
          </p>
        ) : null}
      </div>

      {preview ? (
        <ScareOverlay key={preview.key} item={preview.item} resolveMedia={lib.resolveMedia} onDone={() => setPreview(null)} />
      ) : null}
    </main>
  );
}

function ClipSection({
  title,
  empty,
  items,
  detail,
  onPreview,
  onRemove,
}: {
  title: string;
  empty: string;
  items: readonly ScareItem[];
  detail: (item: ScareItem) => string;
  onPreview: (item: ScareItem) => void;
  onRemove?: (item: ScareItem) => void;
}) {
  const lib = useScareLibrary();
  if (items.length === 0 && !empty) return null;
  return (
    <section className="clip-section" aria-label={title}>
      <h3 className="display section-title">
        {title} <span className="muted small">({items.length})</span>
      </h3>
      {items.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="clip-list" role="list">
          {items.map((item) => (
            <ClipRow
              key={item.id}
              item={item}
              detail={detail(item)}
              enabled={lib.isEnabled(item.id)}
              onToggle={(on) => lib.setEnabled(item.id, on)}
              onPreview={() => onPreview(item)}
              onRemove={onRemove ? () => onRemove(item) : undefined}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ClipRow({
  item,
  detail,
  enabled,
  onToggle,
  onPreview,
  onRemove,
}: {
  item: ScareItem;
  detail: string;
  enabled: boolean;
  onToggle: (on: boolean) => void;
  onPreview: () => void;
  onRemove?: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (!confirming) return;
    const t = window.setTimeout(() => setConfirming(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirming]);
  const toggleId = `toggle-${item.id}`;
  return (
    <li className={`clip-row${enabled ? '' : ' off'}`}>
      <span className="clip-icon" aria-hidden="true">
        {kindIcon(item)}
      </span>
      <span className="clip-text">
        <span className="clip-title">{item.title}</span>
        {detail ? <span className="clip-detail muted small">{detail}</span> : null}
      </span>
      <span className="clip-actions row">
        <label className="switch" htmlFor={toggleId} title={enabled ? 'Switch off' : 'Switch on'}>
          <input id={toggleId} type="checkbox" checked={enabled} onChange={(e) => onToggle(e.target.checked)} />
          <span className="switch-track" aria-hidden="true" />
          <span className="switch-label">{enabled ? 'Lurking' : 'Asleep'}</span>
        </label>
        <button type="button" className="btn small" onClick={onPreview} aria-label={`Preview ${item.title}`}>
          ▶ Preview
        </button>
        {onRemove ? (
          confirming ? (
            <button type="button" className="btn blood small" onClick={onRemove} aria-label={`Really remove ${item.title}`}>
              Really remove?
            </button>
          ) : (
            <button type="button" className="btn ghost small" onClick={() => setConfirming(true)} aria-label={`Remove ${item.title}`}>
              🗑 Remove
            </button>
          )
        ) : null}
      </span>
    </li>
  );
}

function ImportReport({ result, onClose }: { result: ImportResult; onClose: () => void }) {
  const { added, skipped } = result;
  return (
    <section className="panel import-report" role="status" aria-live="polite">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <strong>
          {added.length > 0
            ? `${added.length} new ${added.length === 1 ? 'scare' : 'scares'} now lurking.`
            : 'Nothing new was added.'}
        </strong>
        <button type="button" className="btn ghost small" onClick={onClose} aria-label="Dismiss">
          ✕
        </button>
      </div>
      {skipped.length > 0 ? (
        <>
          <p className="muted small">Skipped {skipped.length}:</p>
          <ul className="skipped small">
            {skipped.slice(0, 30).map((s, i) => (
              <li key={`${s.name}-${i}`}>
                <code>{s.name}</code>: {s.reason}
              </li>
            ))}
            {skipped.length > 30 ? <li>…and {skipped.length - 30} more</li> : null}
          </ul>
        </>
      ) : null}
    </section>
  );
}
