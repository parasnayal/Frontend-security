import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowRight, Braces, Cookie, FlaskConical, LockKeyhole, RotateCcw, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react';
import DOMPurify from 'dompurify';
import './styles.css';

type Theme = 'Light' | 'Dark';
type Profile = { name: string; role: string; theme: Theme };
type ActivityItem = { label: string; status: string };
type Demo = 'cookies' | 'actions';

const sampleComment = '<strong>Workshop comment</strong> <em>with formatting</em>';
const cookieSnippet = "document.cookie.split(';').some(\n  entry => entry.trim().startsWith('demo_visible=')\n)";
const textSnippet = '<p>{comment}</p>';
const richSnippet = "DOMPurify.sanitize(comment, {\n  ALLOWED_TAGS: ['strong', 'em'],\n  ALLOWED_ATTR: [],\n  RETURN_DOM_FRAGMENT: true,\n})";
const cspSnippet = "Content-Security-Policy: script-src 'self'";
const actionSnippet = "PATCH /api/profile/theme\n{ \"theme\": \"Dark\" }\n\n200 OK";

async function requestProfile(path: string, method = 'GET', theme?: Theme) {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    ...(theme && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme }),
    }),
  });
  const body = await response.json();
  return { response, body };
}

function RichComment({ comment }: { comment: string }) {
  const preview = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Protected rich text: allow only formatting elements, and drop every attribute.
    const fragment = DOMPurify.sanitize(comment, {
      ALLOWED_TAGS: ['strong', 'em'],
      ALLOWED_ATTR: [],
      RETURN_DOM_FRAGMENT: true,
    });
    if (fragment) preview.current?.replaceChildren(fragment);
    else preview.current?.replaceChildren();
  }, [comment]);

  return <div ref={preview} className="preview" aria-label="Sanitized rich text preview" />;
}

function Code({ children }: { children: string }) {
  return <pre><code>{children}</code></pre>;
}

function App() {
  const [demo, setDemo] = useState<Demo>('cookies');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [input, setInput] = useState(sampleComment);
  const [comment, setComment] = useState(sampleComment);
  const [simulation, setSimulation] = useState(false);
  const [cookies, setCookies] = useState<{ visible: boolean; hidden: boolean } | null>(null);
  const [beforeTheme, setBeforeTheme] = useState<Theme>('Light');
  const [rich, setRich] = useState(false);
  const [probe, setProbe] = useState(0);

  function log(label: string, status: string) {
    setActivity((previous) => [{ label, status }, ...previous].slice(0, 8));
  }

  useEffect(() => {
    requestProfile('/api/profile').then(({ response, body }) => {
      if (response.ok) {
        setProfile(body);
        setBeforeTheme(body.theme);
        log('Mock session restored', 'HTTP 200');
      } else if (response.status !== 401) {
        setError(body.error);
      }
    }).catch(() => setError('Could not reach the lab server.')).finally(() => setLoading(false));
  }, []);

  async function update(path: string, method: string, label: string, theme?: Theme) {
    setBusy(true);
    setError('');
    try {
      const { response, body } = await requestProfile(path, method, theme);
      log(label, 'HTTP ' + response.status);
      if (!response.ok) {
        if (response.status === 401) setProfile(null);
        setError(body.error);
        return;
      }
      setProfile(body);
      return body as Profile;
    } catch {
      log(label, 'Network error');
      setError('Could not reach the lab server.');
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    const result = await update('/api/reset', 'POST', 'Lab reset');
    if (!result) return;
    setInput(sampleComment);
    setComment(sampleComment);
    setBeforeTheme(result.theme);
    setSimulation(false);
    setCookies(null);
    setRich(false);
    setProbe(0);
    setActivity([{ label: 'Lab reset to Light', status: 'HTTP 200' }]);
  }

  function checkCookies() {
    // Compare cookie names only. Never display, log, or copy cookie values.
    const names = document.cookie.split(';').map((entry) => entry.trim().split('=')[0]);
    setCookies({ visible: names.includes('demo_visible'), hidden: names.includes('demo_hidden') });
    setSimulation(true);
    log('Compared browser access to both cookie markers', 'Local');
  }

  async function saveTheme(theme: Theme, simulated: boolean) {
    if (!profile) return;
    setBeforeTheme(profile.theme);
    // Vulnerable scenario simulation: a trusted button calls the real same-origin API.
    // The user comment is displayed strictly as data and never drives this call.
    await update('/api/profile/theme', 'PATCH',
      simulated ? 'Simulated action · theme change' : 'Profile settings · theme saved', theme);
  }

  function previewComment() {
    setComment(input);
    log('Rendered comment in protected preview', 'Local');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon"><FlaskConical size={22} /></div>
          <div><strong>Security Lab</strong><span>Frontend workshop</span></div></div>
        <nav aria-label="Demonstrations">
          <span className="nav-label">DEMONSTRATIONS</span>
          <button className={demo === 'cookies' ? 'nav active' : 'nav'} aria-current={demo === 'cookies' ? 'page' : undefined}
            onClick={() => setDemo('cookies')}><Cookie size={18} /> Cookie accessibility</button>
          <button className={demo === 'actions' ? 'nav active' : 'nav'} aria-current={demo === 'actions' ? 'page' : undefined}
            onClick={() => setDemo('actions')}><UserRound size={18} /> Unauthorized actions</button>
        </nav>
        <div className="sidebar-footer"><span className="dot" /> Loopback workshop</div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <span><ShieldCheck size={18} /> Cross-Site Scripting</span>
          {profile && <button className="button secondary" onClick={reset} disabled={busy}><RotateCcw size={15} /> Reset demo</button>}
        </header>
        <div className="content">
          {error && <p role="alert" className="error">{error}</p>}
          {loading ? <p role="status">Checking mock session…</p> : !profile ? (
            <section className="panel sign-in">
              <div className="brand-icon"><LockKeyhole size={22} /></div>
              <h1>Sign in to the lab</h1>
              <p>Open a mock session as Avery Morgan. No password is required.</p>
              <button className="button primary" disabled={busy}
                onClick={() => update('/api/login', 'POST', 'Mock sign-in')}>Sign in as Avery <ArrowRight size={16} /></button>
            </section>
          ) : (
            <>
              <section className="intro">
                <h1>{demo === 'cookies' ? 'Session cookie accessibility' : 'Unauthorized actions'}</h1>
                <p>{demo === 'cookies'
                  ? 'Compare what page JavaScript can read with and without HttpOnly.'
                  : 'See how a same-origin action can use an authenticated browser session.'}</p>
              </section>

              {demo === 'actions' && <section className="panel profile">
                <div><span className="eyebrow">MOCK PROFILE</span><h2>{profile.name}</h2><p>{profile.role}</p></div>
                <div className="theme-flow" aria-live="polite">
                  <div><span>Before</span><strong>{beforeTheme}</strong></div><ArrowRight size={19} />
                  <div><span>Current theme</span><strong className={profile.theme === 'Dark' ? 'dark-theme' : undefined}>{profile.theme}</strong></div>
                </div>
                <button className="button secondary" disabled={busy}
                  onClick={() => saveTheme(profile.theme === 'Light' ? 'Dark' : 'Light', false)}>
                  Save {profile.theme === 'Light' ? 'Dark' : 'Light'} theme
                </button>
              </section>}

              <div className="workspace-grid">
                <div className="lessons">
                  <section className="panel composer">
                    <label htmlFor="comment">Comment input</label>
                    <textarea id="comment" value={input} maxLength={2000} rows={2} onChange={(event) => setInput(event.target.value)} />
                    <button className="button secondary" onClick={previewComment}>Preview comment</button>
                  </section>

                  <div className="comparison">
                    <section className="panel comparison-card vulnerable">
                      <div className="mode"><TriangleAlert size={16} /> Vulnerable scenario · simulated</div>
                      {demo === 'cookies' ? <>
                        <h2>Readable marker</h2>
                        <p>The marker lacks HttpOnly. The simulation shows where page script would run.</p>
                        <button className="button risk" onClick={checkCookies}>Simulate execution and check</button>
                        <div className="preview" aria-live="polite">{simulation && cookies
                          ? 'Simulated execution. Marker ' + (cookies.visible ? 'is readable.' : 'was not found.')
                          : 'Ready to compare cookie access.'}</div>
                        <Code>{cookieSnippet}</Code>
                      </> : <>
                        <h2>Same-origin action</h2>
                        <p>The control simulates a script making an authenticated request to change the theme.</p>
                        <button className="button risk" disabled={busy} onClick={() => saveTheme('Dark', true)}>Simulate theme change</button>
                        <p className="helper">Request details appear in Chrome DevTools → Network.</p>
                        <Code>{actionSnippet}</Code>
                      </>}
                    </section>

                    <section className="panel comparison-card protected">
                      <div className="mode"><ShieldCheck size={16} /> Protected implementation</div>
                      <h2>{demo === 'cookies' ? 'HttpOnly and plain text' : 'Safe comment rendering'}</h2>
                      {demo === 'cookies' && <p aria-live="polite">{cookies
                        ? (cookies.hidden ? 'Unexpected: protected marker is readable.' : 'JavaScript cannot see the HttpOnly marker.')
                        : 'Run the cookie check to compare visibility.'}</p>}
                      {demo === 'actions' && <label className="toggle"><input type="checkbox" checked={rich}
                        onChange={(event) => setRich(event.target.checked)} /> Allow sanitized formatting</label>}
                      {/* Protected default: React renders the comment as text. */}
                      {demo === 'actions' && rich ? <RichComment comment={comment} /> :
                        <p className="preview" aria-label="Plain text preview">{comment}</p>}
                      <Code>{demo === 'actions' && rich ? richSnippet : textSnippet}</Code>
                      {demo === 'actions' && <>
                        <button className="button secondary" onClick={() => setProbe((value) => value + 1)}>Run CSP check</button>
                        {probe > 0 && <iframe key={probe} src="/csp-check" title="Content Security Policy result"
                          onLoad={(event) => log(event.currentTarget.contentDocument?.getElementById('result')?.textContent
                            ?? 'CSP fixture unavailable', 'Local')} />}
                        <Code>{cspSnippet}</Code>
                      </>}
                    </section>
                  </div>
                </div>

                <aside className="panel activity" aria-label="Local activity">
                  <h2><Activity size={18} /> Activity</h2>
                  <div aria-live="polite">
                    {activity.length === 0 ? <p>Results will appear here as you run the lab.</p> :
                      <ol>{activity.map((entry, index) => <li key={index}>
                        <span>{entry.label}</span><code>{entry.status}</code>
                      </li>)}</ol>}
                  </div>
                  <div className="activity-note"><Braces size={15} /> Cookie values stay out of this panel.</div>
                </aside>
              </div>
              <p className="teaching-note">{demo === 'cookies'
                ? 'HttpOnly limits direct cookie access. Prevent script execution by rendering untrusted comments as data.'
                : 'HttpOnly keeps the session cookie out of page JavaScript. The browser can still attach it to an authenticated same-origin request.'}</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
