import React from "react";
import { Home, Tv, Search, Flame, Film, User } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";

const BottomNav = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const hideNav =
    location.pathname.startsWith("/watch/") ||
    location.pathname.startsWith("/movie/") ||
    location.pathname === "/login" ||
    location.pathname === "/forgot-password";

  if (hideNav) return null;

  const isActive = (path) => {
    if (path.includes("?")) {
      const [base, query] = path.split("?");
      const param = new URLSearchParams(query).get("view");
      return location.pathname === base && searchParams.get("view") === param;
    }
    return location.pathname === path && !searchParams.get("view");
  };

  const navItems = [
    { label: "Search", icon: Search, path: "/search" },
    { label: "Home", icon: Home, path: "/" },
    { label: "Trending", icon: Flame, path: "/?view=trending" },
    { label: "Series", icon: Tv, path: "/?view=tv" },
    { label: "Movies", icon: Film, path: "/?view=animeMovies" },
    { label: "Profile", icon: User, path: "/profile" },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed z-[100] bottom-5 left-1/2 -translate-x-1/2 w-[90%] max-w-[400px] lg:hidden bg-[#0a0a0e]/85 backdrop-blur-2xl border border-white/[0.12] rounded-full shadow-[0_18px_40px_rgba(0,0,0,0.75)] transition-all duration-300"
    >
      <div className="flex justify-evenly items-center px-2 py-1 h-[60px]">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <Link
              key={item.label}
              to={item.path}
              title={item.label}
              aria-label={item.label}
              className="flex flex-col items-center justify-center h-full rounded-full transition-all duration-300 ease-out flex-1 relative group active:scale-90"
            >
              <div
                className={`flex items-center justify-center p-2 rounded-full transition-all duration-300 ${
                  active
                    ? "text-white shadow-[0_0_20px_rgba(236,72,153,0.4)] bg-white/10"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <item.icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              </div>

              <div
                className={`absolute bottom-1.5 transition-all duration-300 ${
                  active ? "opacity-100 scale-100" : "opacity-0 scale-50"
                }`}
              >
                <span className="block w-1 h-1 bg-pink-400 rounded-full shadow-[0_0_8px_rgba(236,72,153,0.9)]" />
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
