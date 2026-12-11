import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ChevronLeft,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import gsap from "gsap";
import { useAuth } from "../AuthContext";
import { tmdbFetch } from "../api/tmdb";

const FALLBACK_POSTERS = [
  "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
  "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
  "/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg",
  "/aosm8NMQ3UyoBVpSxyimorCQykC.jpg",
  "/wTnV3PCVW5O92JMrFvvrRcV39RU.jpg",
  "/abf8tHznhSvl9BAElD2hzQeRr7Q.jpg",
  "/pjnD08FlMAIXsfOLKQbvmO0f0MD.jpg",
  "/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg",
  "/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg",
  "/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg",
  "/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg",
  "/velWPhVMQeQKcxggNEU8YmIo52R.jpg",
];

const Login = () => {
  const navigate = useNavigate();
  const { login, signup, currentUser } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [posters, setPosters] = useState(FALLBACK_POSTERS);

  const formRef = useRef(null);
  const pageRef = useRef(null);

  useEffect(() => {
    if (currentUser) {
      navigate("/");
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchPosters = async () => {
      try {
        const data = await tmdbFetch("/trending/all/week", {
          signal: controller.signal,
          ttl: 30 * 60 * 1000,
        });
        if (!controller.signal.aborted && Array.isArray(data?.results)) {
          const validPosters = data.results
            .filter((item) => item.poster_path)
            .slice(0, 16)
            .map((item) => item.poster_path);
          if (validPosters.length >= 12) {
            setPosters(validPosters);
          }
        }
      } catch {
        // Fallback posters already loaded
      }
    };
    fetchPosters();
    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".stagger-el",
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.06,
          ease: "power3.out",
          clearProps: "all",
        }
      );
    }, pageRef);
    return () => ctx.revert();
  }, [isSignUp]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }
    if (password.length < 6) {
      setError("Password should be at least 6 characters.");
      return;
    }

    setIsLoading(true);

    try {
      if (isSignUp) {
        await signup(email, password);
        setSuccessMsg("Account created successfully! Redirecting...");
      } else {
        await login(email, password);
        setSuccessMsg("Logged in successfully! Redirecting...");
      }
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      if (err.code === "auth/email-already-in-use") {
        setError("Email is already registered. Please sign in.");
      } else if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password"
      ) {
        setError("Invalid email or password.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  };

  const col1 = posters.slice(0, 4);
  const col2 = posters.slice(4, 8);
  const col3 = posters.slice(8, 12);
  const col4 = posters.slice(12, 16).length
    ? posters.slice(12, 16)
    : posters.slice(0, 4);

  return (
    <div
      ref={pageRef}
      className="relative min-h-screen w-full bg-[#09090b] text-white flex flex-col lg:flex-row overflow-hidden font-poppins selection:bg-pink-500/30"
    >
      <button
        onClick={() => navigate("/")}
        aria-label="Go back"
        className="fixed top-5 left-5 z-40 w-10 h-10 flex items-center justify-center rounded-full bg-black/50 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 backdrop-blur-md transition-all active:scale-95 cursor-pointer"
      >
        <ChevronLeft size={20} />
      </button>

      <div className="relative w-full h-52 sm:h-64 overflow-hidden lg:hidden select-none pointer-events-none">
        <div className="grid grid-cols-3 gap-2.5 px-2 -mt-6 opacity-75">
          {posters.slice(0, 3).map((path, idx) => (
            <div
              key={idx}
              className={`aspect-[2/3] rounded-xl overflow-hidden bg-neutral-900 shadow-lg ${
                idx === 1 ? "mt-5" : ""
              }`}
            >
              <img
                src={`https://image.tmdb.org/t/p/w342${path}`}
                alt=""
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/60 to-black/30" />
      </div>

      <div className="relative z-20 flex-1 lg:w-1/2 flex flex-col items-center justify-center px-6 pb-12 pt-2 lg:py-12">
        <div ref={formRef} className="w-full max-w-[390px]">
          <div className="stagger-el text-center mb-7">
            <h1 className="text-2xl sm:text-[28px] font-bold text-white tracking-tight">
              {isSignUp ? "Create your account" : "Welcome back to"}{" "}
              {!isSignUp && (
                <span className="whitespace-nowrap">
                  Movie
                  <span
                    className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500 ml-0.5"
                    style={{ fontFamily: "'Cooljazz', sans-serif" }}
                  >
                    Mania
                  </span>
                </span>
              )}
            </h1>
            <p className="text-gray-400 text-[13px] sm:text-sm mt-2">
              {isSignUp
                ? "Join MovieMania to save your favorite shows and movies"
                : "Use your email and password to log in"}
            </p>
          </div>

          {error && (
            <div className="stagger-el flex items-center gap-2.5 bg-red-500/10 border border-red-500/25 text-red-400 text-[13px] font-medium p-3.5 rounded-xl mb-5">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0 animate-pulse" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="stagger-el flex items-center gap-2.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[13px] font-medium p-3.5 rounded-xl mb-5">
              <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleAuth} className="flex flex-col gap-3.5">
            <div className="stagger-el relative group">
              <Mail
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-pink-400 transition-colors"
              />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!!successMsg || isLoading}
                className="w-full bg-[#141417] border border-white/[0.08] hover:border-white/[0.15] rounded-xl py-3.5 pl-11 pr-4 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500/60 focus:ring-2 focus:ring-pink-500/15 transition-all text-sm disabled:opacity-50"
              />
            </div>

            <div className="stagger-el relative group">
              <Lock
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-pink-400 transition-colors"
              />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={!!successMsg || isLoading}
                className="w-full bg-[#141417] border border-white/[0.08] hover:border-white/[0.15] rounded-xl py-3.5 pl-11 pr-11 text-white placeholder-gray-500 focus:outline-none focus:border-pink-500/60 focus:ring-2 focus:ring-pink-500/15 transition-all text-sm disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                tabIndex={-1}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {!isSignUp && (
              <div className="stagger-el flex justify-end -mt-1">
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs font-medium text-gray-400 hover:text-pink-400 transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !!successMsg}
              className="stagger-el w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-semibold text-sm py-3.5 rounded-xl mt-2 transition-all active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none shadow-lg shadow-pink-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : isSignUp ? (
                "Create account"
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <div className="stagger-el mt-7 text-center">
            <p className="text-gray-400 text-[13px]">
              {isSignUp ? "Already have an account?" : "New to MovieMania?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError("");
                  setSuccessMsg("");
                }}
                disabled={isLoading || !!successMsg}
                className="text-white hover:text-pink-400 font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </button>
            </p>
          </div>
        </div>
      </div>

      <div className="hidden lg:block relative lg:w-1/2 h-screen overflow-hidden bg-[#09090b] select-none pointer-events-none">
        <div className="grid grid-cols-4 gap-3.5 h-[115%] -mt-10 px-4">
          {[
            { items: col1, offset: "-mt-6" },
            { items: col2, offset: "mt-8" },
            { items: col3, offset: "-mt-12" },
            { items: col4, offset: "mt-4" },
          ].map((col, colIdx) => (
            <div key={colIdx} className={`flex flex-col gap-3.5 ${col.offset}`}>
              {col.items.map((path, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-neutral-900 border border-white/5 shadow-xl"
                >
                  <img
                    src={`https://image.tmdb.org/t/p/w342${path}`}
                    alt=""
                    decoding="async"
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-[#09090b] via-[#09090b]/60 to-transparent z-10" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#09090b] to-transparent z-10" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#09090b] to-transparent z-10" />
      </div>
    </div>
  );
};

export default Login;
