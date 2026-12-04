import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { GameProps } from '../types';
import type { Level } from './engine';
import { createEngineClient, type EngineClient } from './engineClient';
import { playBoardSound } from './sounds';
import { ghostMood } from './ghost';
import { pickPhantomMove, type PhantomMove } from './phantom';
import './chess.css';

/** The opponent always "thinks" at least this long, so its replies feel deliberate. */
export const MIN_THINK_MS = 450;

/** A possession lasts this long: the piece slides out, waits, and slides back. */
export const PHANTOM_MS = 1600;

const GLYPH: Record<PieceSymbol, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const NAME: Record<PieceSymbol, string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const LEVEL_INFO: Record<Level, { title: string; blurb: string }> = {
  beginner: { title: 'Beginner', blurb: 'A wandering spirit. Easily distracted, makes mistakes.' },
  intermediate: { title: 'Intermediate', blurb: 'A restless ghost. Sees a couple of moves ahead.' },
  hard: { title: 'Hard', blurb: 'An ancient evil. Calculates deeply and punishes blunders.' },
};

type ColorChoice = 'w' | 'b' | 'random';
type Stage = 'setup' | 'playing' | 'over';

interface Result {
  title: string;
  detail: string;
  outcome: 'win' | 'loss' | 'draw';
}

function resultFor(chess: Chess, player: Color): Result | null {
  if (chess.isCheckmate()) {
    return chess.turn() === player
      ? { title: 'Your soul is forfeit', detail: 'Checkmate. The spirit claims the board.', outcome: 'loss' }
      : { title: 'You banished the darkness', detail: 'Checkmate. It retreats into the walls… for now.', outcome: 'win' };
  }
  if (chess.isStalemate()) return { title: 'Neither living nor dead', detail: 'Stalemate. A draw.', outcome: 'draw' };
  if (chess.isThreefoldRepetition())
    return { title: 'Trapped in a loop', detail: 'Draw by threefold repetition.', outcome: 'draw' };
  if (chess.isInsufficientMaterial())
    return { title: 'Too few souls remain', detail: 'Draw by insufficient material.', outcome: 'draw' };
  if (chess.isDrawByFiftyMoves())
    return { title: 'The candles burned out', detail: 'Draw by the fifty-move rule.', outcome: 'draw' };
  return null;
}

export function ChessGame({ paused, gameVolume, onPhaseChange, omen }: GameProps) {
  const [stage, setStage] = useState<Stage>('setup');
  const [level, setLevel] = useState<Level>('beginner');
  const [colorChoice, setColorChoice] = useState<ColorChoice>('w');
  const [player, setPlayer] = useState<Color>('w');
  const chessRef = useRef(new Chess());
  const [fen, setFen] = useState(() => chessRef.current.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [pendingReply, setPendingReply] = useState<{ fen: string; move: { from: string; to: string; promotion?: string } } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [phantom, setPhantom] = useState<(PhantomMove & { key: number }) | null>(null);
  const engineRef = useRef<EngineClient | null>(null);
  const volumeRef = useRef(gameVolume);
  useEffect(() => {
    volumeRef.current = gameVolume;
  }, [gameVolume]);

  // Lazily create the worker; tear it down with the game.
  useEffect(() => {
    engineRef.current = createEngineClient();
    return () => engineRef.current?.dispose();
  }, []);

  useEffect(() => {
    onPhaseChange('setup');
    // Only on mount; later phases are reported by the actions below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chess = chessRef.current;
  const turn = chess.turn();
  const aiColor: Color = player === 'w' ? 'b' : 'w';
  const aiToMove = stage === 'playing' && turn === aiColor;

  const finishIfOver = useCallback(() => {
    const r = resultFor(chessRef.current, player);
    if (r) {
      setResult(r);
      setStage('over');
      onPhaseChange('over', { outcome: r.outcome });
      playBoardSound('end', volumeRef.current);
    }
    return r;
  }, [player, onPhaseChange]);

  const applyMove = useCallback(
    (from: string, to: string, promotion?: string): Move | null => {
      let move: Move;
      try {
        move = chessRef.current.move({ from, to, promotion: promotion ?? 'q' });
      } catch {
        return null;
      }
      setFen(chessRef.current.fen());
      setSelected(null);
      if (!finishIfOver()) {
        playBoardSound(chessRef.current.inCheck() ? 'check' : move.captured ? 'capture' : 'move', volumeRef.current);
      }
      return move;
    },
    [finishIfOver],
  );

  // Ask the opponent for a reply whenever it is its turn. Not tied to `paused`: the reply is
  // simply held back (below) until the game resumes.
  useEffect(() => {
    if (!aiToMove) return;
    let cancelled = false;
    const askedFen = fen;
    const started = performance.now();
    void engineRef.current?.request(askedFen, level).then((move) => {
      if (cancelled || !move) return;
      const wait = Math.max(0, MIN_THINK_MS - (performance.now() - started));
      window.setTimeout(() => {
        if (!cancelled) setPendingReply({ fen: askedFen, move });
      }, wait);
    });
    return () => {
      cancelled = true;
    };
  }, [aiToMove, fen, level]);

  // Play the held reply once we are not paused (and only if the board has not changed).
  useEffect(() => {
    if (!pendingReply || paused) return;
    setPendingReply(null);
    if (pendingReply.fen !== chessRef.current.fen() || stage !== 'playing') return;
    const { from, to, promotion } = pendingReply.move;
    applyMove(from, to, promotion);
  }, [pendingReply, paused, stage, applyMove]);

  // Possession (haunted-house R5): a piece seems to move by itself, then returns.
  // Computed from a copy of the position; the real game is never touched.
  const omenKey = omen?.kind === 'possession' ? omen.key : null;
  const possessable = useRef(false);
  possessable.current = stage === 'playing' && !paused && selected === null;
  const phantomSoundRef = useRef(0);
  useEffect(() => {
    if (omenKey === null || !possessable.current) return;
    const move = pickPhantomMove(chessRef.current.fen(), Math.random);
    if (!move) return;
    setPhantom({ ...move, key: omenKey });
    const t = window.setTimeout(() => setPhantom(null), PHANTOM_MS);
    phantomSoundRef.current = window.setTimeout(() => playBoardSound('move', volumeRef.current * 0.35), PHANTOM_MS * 0.4);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(phantomSoundRef.current);
    };
  }, [omenKey]);
  // A pause, a real move or a new game dispels it.
  useEffect(() => {
    if (paused) setPhantom(null);
  }, [paused]);
  useEffect(() => {
    setPhantom(null);
  }, [fen, stage]);

  function start() {
    const c: Color = colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : colorChoice;
    chessRef.current = new Chess();
    setPlayer(c);
    setFen(chessRef.current.fen());
    setSelected(null);
    setPendingReply(null);
    setResult(null);
    setStage('playing');
    onPhaseChange('playing');
  }

  function backToSetup() {
    setStage('setup');
    setResult(null);
    setPendingReply(null);
    onPhaseChange('setup');
  }

  function resign() {
    setResult({ title: 'You fled the board', detail: 'You resigned. It will remember you.', outcome: 'loss' });
    setStage('over');
    setPendingReply(null);
    onPhaseChange('over', { outcome: 'loss' });
  }

  // ---------- derived board data ----------
  const board = useMemo(() => new Chess(fen).board(), [fen]);
  const history = useMemo(() => {
    void fen; // recompute after every move
    return chessRef.current.history({ verbose: true });
  }, [fen]);
  const lastMove = history.length ? history[history.length - 1] : null;
  const legalTargets = useMemo(() => {
    if (!selected) return new Map<string, boolean>();
    const m = new Map<string, boolean>();
    for (const mv of chessRef.current.moves({ square: selected, verbose: true })) m.set(mv.to, Boolean(mv.captured));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, fen]);
  const checkSquare = useMemo(() => {
    if (!chessRef.current.inCheck()) return null;
    for (const row of board) for (const sq of row) if (sq && sq.type === 'k' && sq.color === turn) return sq.square;
    return null;
  }, [board, turn]);
  const captured = useMemo(() => {
    const byPlayer: PieceSymbol[] = [];
    const byAi: PieceSymbol[] = [];
    for (const m of history) if (m.captured) (m.color === player ? byPlayer : byAi).push(m.captured);
    const order = 'qrbnp';
    const sort = (a: PieceSymbol, b: PieceSymbol) => order.indexOf(a) - order.indexOf(b);
    return { byPlayer: byPlayer.sort(sort), byAi: byAi.sort(sort) };
  }, [history, player]);

  function onSquare(square: Square) {
    setPhantom(null);
    window.clearTimeout(phantomSoundRef.current);
    if (paused || stage !== 'playing' || turn !== player) return;
    if (selected && legalTargets.has(square)) {
      applyMove(selected, square);
      return;
    }
    const piece = chessRef.current.get(square);
    if (piece && piece.color === player) setSelected(square === selected ? null : square);
    else setSelected(null);
  }

  // ---------- render ----------
  if (stage === 'setup') {
    return (
      <section className="chess-setup panel narrow stack" aria-labelledby="setup-title">
        <h3 id="setup-title" className="title-sm center">
          Prepare the séance
        </h3>
        <fieldset className="choice-group">
          <legend>Who do you dare to face?</legend>
          <div className="choice-grid">
            {(Object.keys(LEVEL_INFO) as Level[]).map((l) => (
              <label key={l} className={`choice${level === l ? ' chosen' : ''}`}>
                <input type="radio" name="level" value={l} checked={level === l} onChange={() => setLevel(l)} />
                <span className="choice-title display">{LEVEL_INFO[l].title}</span>
                <span className="choice-blurb">{LEVEL_INFO[l].blurb}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="choice-group">
          <legend>Your pieces</legend>
          <div className="choice-grid three">
            {(
              [
                ['w', 'Bone (white)', 'You move first.'],
                ['b', 'Blood (black)', 'It moves first.'],
                ['random', 'Let fate decide', 'A coin is tossed.'],
              ] as const
            ).map(([value, title, blurb]) => (
              <label key={value} className={`choice${colorChoice === value ? ' chosen' : ''}`}>
                <input
                  type="radio"
                  name="color"
                  value={value}
                  checked={colorChoice === value}
                  onChange={() => setColorChoice(value)}
                />
                <span className="choice-title">{title}</span>
                <span className="choice-blurb">{blurb}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="btn blood big" onClick={start} style={{ alignSelf: 'center' }}>
          Begin the séance
        </button>
        <p className="muted small center">
          Click a piece, then one of its glowing squares. Pawns that reach the far side become queens.
        </p>
      </section>
    );
  }

  const ranks = player === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = player === 'w' ? FILES : [...FILES].reverse();
  const thinking = stage === 'playing' && turn === aiColor;
  let status: string;
  if (stage === 'over') status = result?.detail ?? 'The game is over.';
  else if (thinking) status = chess.inCheck() ? 'It is in check. It does not like that…' : 'The spirits ponder…';
  else status = chess.inCheck() ? 'Check! Something stirs behind your king.' : 'Your move.';

  const moveRows: [string, string | undefined][] = [];
  for (let i = 0; i < history.length; i += 2) moveRows.push([history[i].san, history[i + 1]?.san]);
  const inCheck = chess.inCheck();
  const mood = ghostMood({
    stage,
    thinking,
    playerInCheck: inCheck && turn === player,
    aiInCheck: inCheck && turn === aiColor,
    outcome: result?.outcome,
  });
  // The spirit's last move leaves a puff of smoke where it left and a wisp where it landed.
  const spiritMove = lastMove && lastMove.color === aiColor ? lastMove : null;

  return (
    <div className="chess-layout">
      <div className={`board-wrap mood-${mood}`}>
        <div className="chess-table">
          <div className="table-candle" aria-hidden="true">
            <div className="table-candle-dish" />
            <div className="table-candle-glow" />
            <div className="table-candle-flame" />
            <div className="table-candle-wax" />
          </div>
        <div className={`board${thinking ? ' thinking' : ''}`} role="grid" aria-label="Chess board">
          {ranks.map((rank, ri) => (
            <div className="board-row" role="row" key={rank}>
              {files.map((file, fi) => {
                const sq = `${file}${rank}` as Square;
                const fileIdx = FILES.indexOf(file);
                const piece = board[8 - rank][fileIdx];
                const dark = (fileIdx + rank) % 2 === 1;
                const isTarget = legalTargets.has(sq);
                const isCapture = legalTargets.get(sq) === true;
                const classes = [
                  'square',
                  dark ? 'dark' : 'light',
                  selected === sq ? 'selected' : '',
                  isTarget ? (isCapture ? 'target capture' : 'target') : '',
                  lastMove && (lastMove.from === sq || lastMove.to === sq) ? 'last' : '',
                  checkSquare === sq ? 'check' : '',
                  phantom && phantom.from === sq ? 'possessed' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                const label = `${sq}${piece ? `, ${piece.color === 'w' ? 'bone' : 'blood'} ${NAME[piece.type]}` : ''}${isTarget ? ', can move here' : ''}`;
                return (
                  <button
                    key={sq}
                    type="button"
                    role="gridcell"
                    className={classes}
                    aria-label={label}
                    aria-pressed={selected === sq}
                    data-square={sq}
                    onClick={() => onSquare(sq)}
                  >
                    {piece ? (
                      <span className={`piece ${piece.color === 'w' ? 'bone' : 'blood'}`} aria-hidden="true">
                        {GLYPH[piece.type]}
                        {'\uFE0E'}
                      </span>
                    ) : null}
                    {fi === 0 ? <span className="coord rank-label">{rank}</span> : null}
                    {ri === 7 ? <span className="coord file-label">{file}</span> : null}
                    {spiritMove && spiritMove.from === sq ? (
                      <span key={`puff-${history.length}`} className="spirit-puff" aria-hidden="true" />
                    ) : null}
                    {spiritMove && spiritMove.to === sq ? (
                      <span key={`land-${history.length}`} className="spirit-land" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
          <div className="board-light" aria-hidden="true">
            <div className="light-candle a" />
            <div className="light-candle b" />
            <div className="light-spirit" />
          </div>
          {phantom ? (
            <PhantomPiece key={phantom.key} move={phantom} files={files} ranks={ranks} />
          ) : null}
          {stage === 'over' && result ? (
            <div className={`board-veil ${result.outcome}`} role="status">
              <h3 className="display">{result.title}</h3>
              <p>{result.detail}</p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn blood" onClick={start}>
                  Play again
                </button>
                <button type="button" className="btn" onClick={backToSetup}>
                  Change difficulty
                </button>
              </div>
            </div>
          ) : null}
        </div>
        </div>
      </div>

      <aside className="chess-side panel stack">
        <p className={`chess-status${thinking ? ' pondering' : ''}`} aria-live="polite" data-testid="chess-status">
          {status}
        </p>
        <div className="row small muted">
          <span className="badge">{LEVEL_INFO[level].title}</span>
          <span className="badge">You play {player === 'w' ? 'Bone' : 'Blood'}</span>
        </div>
        <div className="ledger-captures">
          <span className="ledger-label">Taken by the spirit</span>
          <CapturedRow pieces={captured.byAi} color={player} label="Taken by the spirit" />
          <span className="ledger-label">Taken by you</span>
          <CapturedRow pieces={captured.byPlayer} color={player === 'w' ? 'b' : 'w'} label="Taken by you" />
        </div>
        <ol className="move-list" aria-label="Moves">
          {moveRows.length === 0 ? <li className="muted">No moves yet.</li> : null}
          {moveRows.map(([w, b], i) => (
            <li key={i}>
              <span className="move-no">{i + 1}.</span> <span>{w}</span> <span>{b ?? ''}</span>
            </li>
          ))}
        </ol>
        <div className="row">
          {stage === 'playing' ? (
            <button type="button" className="btn ghost small" onClick={resign}>
              🏳 Resign
            </button>
          ) : null}
          <button type="button" className="btn ghost small" onClick={backToSetup}>
            ↺ New game
          </button>
        </div>
      </aside>
    </div>
  );
}

/** The possessed piece's ghost: decorative, never a real move, never focusable. */
function PhantomPiece({ move, files, ranks }: { move: PhantomMove; files: string[]; ranks: number[] }) {
  const fc = files.indexOf(move.from[0]);
  const fr = ranks.indexOf(Number(move.from[1]));
  const tc = files.indexOf(move.to[0]);
  const tr = ranks.indexOf(Number(move.to[1]));
  const style = { '--fc': fc, '--fr': fr, '--dx': tc - fc, '--dy': tr - fr } as CSSProperties;
  return (
    <span className={`phantom-piece ${move.color === 'w' ? 'bone' : 'blood'}`} style={style} aria-hidden="true" data-testid="phantom">
      {GLYPH[move.piece]}
      {'\uFE0E'}
    </span>
  );
}

function CapturedRow({ pieces, color, label }: { pieces: PieceSymbol[]; color: Color; label: string }) {
  return (
    <div className="captured" aria-label={`${label}: ${pieces.length ? pieces.map((p) => NAME[p]).join(', ') : 'none'}`}>
      {pieces.map((p, i) => (
        <span key={i} className={`piece mini ${color === 'w' ? 'bone' : 'blood'}`} aria-hidden="true">
          {GLYPH[p]}
          {'\uFE0E'}
        </span>
      ))}
    </div>
  );
}
