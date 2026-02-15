import { Routes, Route, Link, useNavigate, useParams } from "react-router-dom";
import { useMemo, useState, useEffect, useRef, createContext, useContext } from "react";
import Logo from "./Logo";

// Auto-detect API base URL based on current hostname
const getApiBase = () => {
  if (import.meta.env.VITE_API_BASE) {
    return import.meta.env.VITE_API_BASE;
  }
  
  // Use the same hostname as the frontend, but port 3000
  const hostname = window.location.hostname;
  return `http://${hostname}:3000`;
};

const API_BASE = getApiBase();

console.log("API_BASE:", API_BASE);

// Theme Context
const ThemeContext = createContext(null);

const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};

const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("theme");
    return saved || "dark";
  });

  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === "dark" ? "light" : "dark");
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Auth Context
const AuthContext = createContext(null);

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/me`, {
        credentials: "include"
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      }
    } catch (error) {
      // Not logged in
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    const response = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, password })
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.message || "Login failed");
    }
    
    const data = await response.json();
    setUser(data.user);
    return data;
  };

  const register = async (username, email, password) => {
    const response = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, email, password })
    });
    
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.message || "Registration failed");
    }
    
    const data = await response.json();
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      credentials: "include"
    });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

const formatBytes = (bytes) => {
  if (bytes === null || bytes === undefined) return "";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
};

const Card = ({ children }) => (
  <div className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-soft">
    {children}
  </div>
);

const PrimaryButton = ({ children, ...props }) => (
  <button
    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 dark:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 dark:hover:bg-indigo-400 disabled:opacity-50"
    {...props}
  >
    {children}
  </button>
);

const GhostButton = ({ children, ...props }) => (
  <button
    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 transition hover:border-slate-400 dark:hover:border-slate-500"
    {...props}
  >
    {children}
  </button>
);

const Header = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="flex items-center justify-between">
      <Link to="/" className="flex items-center gap-3 group">
        <Logo className="h-8 w-8 transition-transform group-hover:scale-110" />
        <span className="text-xl font-semibold text-slate-800 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
          LinkVault
        </span>
      </Link>
      <div className="flex items-center gap-4">
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <svg className="w-5 h-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>
        {user ? (
          <>
            <Link to="/dashboard" className="text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">
              Dashboard
            </Link>
            <span className="text-xs text-slate-500 dark:text-slate-500">{user.username}</span>
            <button
              onClick={handleLogout}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-indigo-600 dark:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              Sign Up
            </Link>
          </>
        )}
      </div>
    </header>
  );
};

const UploadPage = () => {
  const [mode, setMode] = useState("text");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [expiry, setExpiry] = useState("");
  const [password, setPassword] = useState("");
  const [maxViews, setMaxViews] = useState("");
  const [isOneTime, setIsOneTime] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  const expiresHelp = useMemo(() => {
    if (!expiry) return "Defaults to 10 minutes.";
    const date = new Date(expiry);
    if (Number.isNaN(date.getTime())) {
      return "Provide a valid datetime.";
    }
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    
    if (diffMs < 0) {
      return "⚠️ This time is in the past";
    }
    
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    let timeFromNow = "";
    if (diffDays > 0) {
      timeFromNow = `in ${diffDays} day${diffDays > 1 ? 's' : ''} ${diffHours % 24}h`;
    } else if (diffHours > 0) {
      timeFromNow = `in ${diffHours}h ${diffMins % 60}m`;
    } else {
      timeFromNow = `in ${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
    }
    
    return `${date.toLocaleString()} (${timeFromNow})`;
  }, [expiry]);

  const resetResult = () => {
    setResult(null);
  };

  const handleModeChange = (value) => {
    setMode(value);
    setError("");
    resetResult();
    if (value === "text") {
      setFile(null);
    } else {
      setText("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    resetResult();

    if (mode === "text" && !text.trim()) {
      setError("Enter some text to share.");
      return;
    }

    if (mode === "file" && !file) {
      setError("Choose a file to upload.");
      return;
    }

    const payload = new FormData();
    if (mode === "text") {
      payload.append("text", text.trim());
    }
    if (mode === "file") {
      payload.append("file", file);
    }
    if (expiry) {
      // Convert datetime-local value to ISO string
      const expiryDate = new Date(expiry);
      payload.append("expiresAt", expiryDate.toISOString());
    }
    if (password) {
      payload.append("password", password);
    }
    if (isOneTime) {
      payload.append("isOneTime", "true");
    } else if (maxViews) {
      payload.append("maxViews", maxViews);
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        body: payload,
        credentials: "include"
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || "Upload failed.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Copy failed:', error);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = value;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Fallback copy failed:', err);
      }
      document.body.removeChild(textArea);
    }
  };

  return (
    <div className="space-y-8">
      <Header />
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">Share securely in seconds</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Upload text or a file, get a private link, and control expiry.
              </p>
            </div>
            <div className="hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/70 px-4 py-3 text-xs text-slate-600 dark:text-slate-400 lg:block">
              Default expiry: 10 minutes
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => handleModeChange("text")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                mode === "text"
                  ? "bg-indigo-600 dark:bg-indigo-500 text-white"
                  : "border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              Text
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("file")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                mode === "file"
                  ? "bg-indigo-600 dark:bg-indigo-500 text-white"
                  : "border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              File
            </button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {mode === "text" ? (
              <textarea
                className="h-48 w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 p-4 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                placeholder="Paste your text here..."
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={100000}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="file"
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                  className="w-full"
                />
                {file && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">
                    Selected: {file.name} · {formatBytes(file.size)}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                Optional expiry
              </label>
              <input
                type="datetime-local"
                className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={expiry}
                onChange={(event) => setExpiry(event.target.value)}
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">{expiresHelp}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                  Password (optional)
                </label>
                <input
                  type="password"
                  className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Protect with password"
                  maxLength={100}
                />
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                  Max views (optional)
                </label>
                <input
                  type="number"
                  className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                  value={maxViews}
                  onChange={(event) => setMaxViews(event.target.value)}
                  placeholder="Unlimited"
                  min="1"
                  max="1000"
                  disabled={isOneTime}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="oneTime"
                checked={isOneTime}
                onChange={(event) => setIsOneTime(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-500"
              />
              <label htmlFor="oneTime" className="text-sm text-slate-700 dark:text-slate-300">
                One-time view (delete after first access)
              </label>
            </div>

            {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

            <div className="flex flex-wrap items-center gap-3">
              <PrimaryButton type="submit" disabled={loading}>
                {loading ? "Uploading..." : "Generate link"}
              </PrimaryButton>
              {result?.url && (
                <GhostButton type="button" onClick={() => handleCopy(result.url)}>
                  {copied ? '✓ Copied!' : 'Copy link'}
                </GhostButton>
              )}
              {result?.id && (
                <GhostButton type="button" onClick={() => navigate(`/view/${result.id}`)}>
                  Open preview
                </GhostButton>
              )}
            </div>
          </form>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Share status</h2>
          {result ? (
            <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Link ready. Expires at: <span className="text-slate-900 dark:text-slate-100">{new Date(result.expiresAt).toLocaleString()}</span>
              </p>
              <div className="rounded-xl border border-slate-300 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/60 p-3 text-xs text-slate-700 dark:text-slate-300 break-all">
                {result.url}
              </div>
              <div className="flex flex-wrap gap-2">
                <PrimaryButton type="button" onClick={() => handleCopy(result.url)}>
                  {copied ? '✓ Copied!' : 'Copy link'}
                </PrimaryButton>
                <GhostButton type="button" onClick={() => navigate(`/view/${result.id}`)}>
                  View content
                </GhostButton>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              Upload something to generate a private link.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
};

const ContentPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const navigate = useNavigate();
  const fetchedRef = useRef(false);

  const loadContent = async (pwd = "") => {
    try {
      const url = new URL(`${API_BASE}/api/content/${id}`);
      if (pwd) {
        url.searchParams.append("password", pwd);
      }
      
      console.log(`Fetching: ${url.toString()}`);
      const response = await fetch(url.toString());
      console.log("Response status:", response.status);
      const payload = await response.json();
      console.log("Payload:", payload);
      
      if (response.status === 401 && payload.requiresPassword) {
        setRequiresPassword(true);
        setPasswordError(pwd ? "Incorrect password" : "");
        setLoading(false);
        return;
      }
      
      if (!response.ok) {
        throw new Error(payload.message || payload.error || "Unable to load content.");
      }
      
      setData(payload);
      setRequiresPassword(false);
      setLoading(false);
    } catch (err) {
      setError(err.message || "Unable to load content.");
      setLoading(false);
    }
  };

  useEffect(() => {
    // Prevent double-fetch in React StrictMode
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    loadContent();
  }, [id]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setLoading(true);
    await loadContent(password);
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this content?")) return;
    
    try {
      const response = await fetch(`${API_BASE}/api/content/${id}`, {
        method: "DELETE",
        credentials: "include"
      });
      
      if (response.ok) {
        navigate("/");
      } else {
        const payload = await response.json();
        setError(payload.message || "Failed to delete");
      }
    } catch (err) {
      setError("Failed to delete content");
    }
  };

  const handleCopyText = async () => {
    if (!data?.text) return;
    try {
      await navigator.clipboard.writeText(data.text);
    } catch (_) {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Header />
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-400">Loading content...</p>
        </Card>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="space-y-6">
        <Header />
        <Card>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Password Required</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            This content is password protected.
          </p>
          <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
            <div>
              <input
                type="password"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoFocus
              />
              {passwordError && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{passwordError}</p>}
            </div>
            <div className="flex gap-2">
              <PrimaryButton type="submit">Unlock</PrimaryButton>
              <GhostButton type="button" onClick={() => navigate("/")}>Cancel</GhostButton>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Header />
        <Card>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Link unavailable</h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>
          <Link to="/" className="mt-4 inline-block text-sm text-indigo-600 dark:text-indigo-400">
            Back to upload
          </Link>
        </Card>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-6">
      <Header />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-800 dark:text-white">Secure content</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
              Expires: {new Date(data.expiresAt).toLocaleString()}
            </p>
          </div>
          <Link to="/" className="text-sm text-indigo-600 dark:text-indigo-400">
            New upload
          </Link>
        </div>

        {data.type === "text" ? (
          <div className="mt-6 space-y-4">
            <div className="whitespace-pre-wrap rounded-2xl border border-slate-300 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/70 p-4 text-sm text-slate-800 dark:text-slate-200">
              {data.text}
            </div>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton type="button" onClick={handleCopyText}>
                Copy text
              </PrimaryButton>
              <GhostButton type="button" onClick={handleDelete}>
                Delete
              </GhostButton>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-slate-300 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/70 p-4 text-sm text-slate-700 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">{data.fileName}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-500">
                {formatBytes(data.sizeBytes)} · {data.mimeType}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`${API_BASE}${data.downloadUrl}`}
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 dark:bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                Download file
              </a>
              <GhostButton type="button" onClick={handleDelete}>
                Delete
              </GhostButton>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(username, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <Header />
      <div className="mx-auto max-w-md">
        <Card>
          <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">Login</h1>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                Username
              </label>
              <input
                type="text"
                className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                Password
              </label>
              <input
                type="password"
                className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
            <PrimaryButton type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </PrimaryButton>
          </form>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            Don't have an account?{" "}
            <Link to="/register" className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300">
              Sign up
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};

const RegisterPage = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(username, email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <Header />
      <div className="mx-auto max-w-md">
        <Card>
          <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">Create Account</h1>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                Username
              </label>
              <input
                type="text"
                className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={3}
                maxLength={30}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                Email
              </label>
              <input
                type="email"
                className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-500">
                Password
              </label>
              <input
                type="password"
                className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-indigo-500 dark:focus:border-indigo-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
            <PrimaryButton type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account"}
            </PrimaryButton>
          </form>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300">
              Login
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};

const DashboardPage = () => {
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchUploads();
  }, [user, navigate]);

  const fetchUploads = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/user/uploads`, {
        credentials: "include"
      });
      if (response.ok) {
        const data = await response.json();
        setUploads(data.uploads);
      }
    } catch (error) {
      console.error("Failed to fetch uploads:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/api/content/${id}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (response.ok) {
        setUploads(uploads.filter(u => u.id !== id));
      }
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  return (
    <div className="space-y-8">
      <Header />
      <div>
        <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">My Uploads</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Manage all your shared content
        </p>
      </div>

      {loading ? (
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-400">Loading uploads...</p>
        </Card>
      ) : uploads.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-400">No uploads yet.</p>
          <Link to="/" className="mt-4 inline-block text-sm text-indigo-600 dark:text-indigo-400">
            Create your first upload →
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {uploads.map((upload) => (
            <Card key={upload.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {upload.type}
                    </span>
                    {upload.fileName && (
                      <span className="text-sm text-slate-700 dark:text-slate-300">{upload.fileName}</span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-500">
                    <span>Created: {new Date(upload.createdAt).toLocaleString()}</span>
                    <span>Expires: {new Date(upload.expiresAt).toLocaleString()}</span>
                    <span>Views: {upload.viewCount}{upload.maxViews ? ` / ${upload.maxViews}` : ""}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Link
                    to={`/view/${upload.id}`}
                    className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300"
                  >
                    View
                  </Link>
                  <button
                    onClick={() => handleDelete(upload.id)}
                    className="text-sm text-rose-600 dark:text-rose-400 hover:text-rose-500 dark:hover:text-rose-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

const App = () => (
  <ThemeProvider>
    <AuthProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 px-6 py-10 text-slate-900 dark:text-slate-100">
        <div className="mx-auto w-full max-w-6xl">
          <Routes>
            <Route path="/" element={<UploadPage />} />
            <Route path="/view/:id" element={<ContentPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </div>
      </div>
    </AuthProvider>
  </ThemeProvider>
);

export default App;
