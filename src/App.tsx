import { useEffect, useState, type CSSProperties } from "react";
import "../assets/css/styles.css";
import { PHONE_HEIGHT, PHONE_WIDTH } from "./config";
import { useRecall } from "./state";
import {
  ChallengeList,
  CodeMode,
  Home,
  Learn,
  Onboarding,
  Practice,
  Profile,
  Quiz,
  createQuiz,
  type View,
} from "./screens";
import { BottomNav } from "./components/BottomNav";
import { type Question } from "./data";

const NAV_VIEWS: View[] = ["home", "learn", "practice", "challenges", "profile"];
const FOLD_BLOCKS =
  ".screen > *, .learn-card, .challenge-row, .topic, .topic-progress-item, .mode-card, .backup-code";
function alignFold() {
  const screen = document.querySelector(".screen.active");
  if (!(screen instanceof HTMLElement)) return;
  const fold = screen.getBoundingClientRect().bottom;
  let best: { bottom: number; height: number } | null = null;
  for (const el of Array.from(screen.querySelectorAll(FOLD_BLOCKS))) {
    const r = el.getBoundingClientRect();
    if (r.height <= 0 || r.height > screen.clientHeight) continue;
    if (r.top < fold - 1 && r.bottom > fold + 1) {
      if (!best || r.height < best.height)
        best = { bottom: r.bottom, height: r.height };
    }
  }
  if (!best) return;
  const nudge = best.bottom - fold;
  if (nudge > 0 && nudge <= 24) screen.scrollTop += nudge;
}

export default function App() {
  const { state, storageAvailable } = useRecall();
  const [view, setView] = useState<View>("home");
  const [quiz, setQuiz] = useState<{ pool: Question[]; title: string } | null>(
    null,
  );
  const [codeTarget, setCodeTarget] = useState<string | undefined>(undefined);
  const [codeReturn, setCodeReturn] = useState<View>("practice");
  const openCode = (id?: string, from: View = "practice") => {
    setCodeTarget(id);
    setCodeReturn(from);
    setView("code");
  };
  const [wide, setWide] = useState(
    () =>
      typeof window.matchMedia === "function" &&
      window.matchMedia("(min-width: 901px)").matches,
  );
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => {
      setWide(window.matchMedia("(min-width: 901px)").matches);
      setScale(Math.min(1, (window.innerHeight - 32) / PHONE_HEIGHT));
    };
    fit();
    window.addEventListener("resize", fit, { passive: true });
    return () => window.removeEventListener("resize", fit);
  }, []);
  useEffect(() => {
    if (!state.onboarded || !NAV_VIEWS.includes(view)) return;
    alignFold();
    const run = () => requestAnimationFrame(alignFold);
    run();
    window.addEventListener("resize", run);
    window.visualViewport?.addEventListener("resize", run);
    return () => {
      window.removeEventListener("resize", run);
      window.visualViewport?.removeEventListener("resize", run);
    };
  }, [view, state.onboarded]);
  const frameStyle = (
    wide
      ? {
          "--phone-scale": String(scale),
          width: `${PHONE_WIDTH * scale}px`,
          height: `${PHONE_HEIGHT * scale}px`,
        }
      : undefined
  ) as CSSProperties | undefined;
  if (!state.onboarded)
    return (
      <div className="desktop-stage">
        <div />
        <div className="phone-frame" style={frameStyle}>
          <main className="phone">
            <Onboarding />
          </main>
        </div>
        <div />
      </div>
    );
  const startQuiz = (topic?: string, review = false) => {
    if (review && state.errors.length === 0) return;
    const pool = createQuiz(
      state.settings.difficulty,
      topic,
      review ? state.errors : undefined,
    );
    setQuiz({
      pool,
      title: review ? "Repasar errores" : (topic ?? "Repaso mixto"),
    });
    setView("quiz");
  };
  const screen =
    view === "home" ? (
      <Home startQuiz={startQuiz} />
    ) : view === "learn" ? (
      <Learn />
    ) : view === "practice" ? (
      <Practice go={setView} startQuiz={startQuiz} openCode={() => openCode()} />
    ) : view === "challenges" ? (
      <ChallengeList
        go={setView}
        openChallenge={(id) => openCode(id, "challenges")}
      />
    ) : view === "quiz" && quiz ? (
      <Quiz
        pool={quiz.pool}
        title={quiz.title}
        onClose={() => setView("practice")}
      />
    ) : view === "code" ? (
      <CodeMode
        initialId={codeTarget}
        onClose={() => {
          setCodeTarget(undefined);
          setView(codeReturn);
        }}
      />
    ) : (
      <Profile go={setView} />
    );
  return (
    <div className="desktop-stage">
      <div />
      <div className="phone-frame" style={frameStyle}>
        <main className="phone">
          {screen}
          {!storageAvailable && (
            <div className="storage-notice" role="status">
              No se pueden guardar cambios en este dispositivo.
            </div>
          )}
          {!["quiz", "code"].includes(view) && (
            <BottomNav
              view={view === "challenges" ? "practice" : view}
              go={setView}
            />
          )}
        </main>
      </div>
      <div />
    </div>
  );
}
