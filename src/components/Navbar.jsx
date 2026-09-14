import { Link, NavLink, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import SearchBar from "./SearchBar.jsx";
import "./Navbar.css";

const CATEGORIES = [
  { slug: "farandula", label: "Farándula" },
  { slug: "entretenimiento", label: "Entretenimiento" },
  { slug: "musica", label: "Música" },
  { slug: "virales", label: "Virales" },
  { slug: "actualidad", label: "Actualidad" },
  { slug: "nacionales", label: "Nacionales" },
  { slug: "internacionales", label: "Internacionales" },
  { slug: "politica", label: "Política" },
  { slug: "salud", label: "Salud" },
  { slug: "tecnologia", label: "Tecnología" },
  { slug: "deportes", label: "Deportes" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [session, setSession] = useState(null);

  // Inicializar estado de tema con localStorage o preferencia del sistema
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("app_theme");
    if (saved) return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const location = useLocation();
  const isSearchPage =
    location.pathname.includes("/buscar") ||
    location.pathname.includes("/search");

  // Aplicar tema en el elemento raíz <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("app_theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) =>
      setSession(s),
    );
    return () => listener.subscription.unsubscribe();
  }, []);

  function closeMenu() {
    setOpen(false);
    setSearchOpen(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    closeMenu();
  }

  // Icono SVG reutilizable
  const ThemeToggleButton = (
    <button
      className="theme-toggle-btn"
      onClick={toggleTheme}
      aria-label={
        theme === "dark" ? "Activar tema claro" : "Activar tema oscuro"
      }
      title={
        theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
      }
    >
      {theme === "dark" ? (
        /* Icono Sol */
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="1" x2="12" y2="3" />
          <line x1="12" y1="21" x2="12" y2="23" />
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <line x1="1" y1="12" x2="3" y2="12" />
          <line x1="21" y1="12" x2="23" y2="12" />
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </svg>
      ) : (
        /* Icono Luna */
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );

  return (
    <header className="navbar">
      {/* 1. FILA PRINCIPAL */}
      <div className="navbar-main-row">
        <button
          className="navbar-toggle"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          <img
            src={
              theme === "dark"
                ? "/logos/logo-navbar-color-blanco.webp" // <-- Pon aquí el logo para tema oscuro
                : "/logos/logo-navbar-color.webp"
            }
            alt="Hot Info RD"
            width="851"
            height="315"
          />
        </Link>

        {/* Acciones de Escritorio */}
        <div className="navbar-actions-desktop">
          {!isSearchPage && <SearchBar />}

          {ThemeToggleButton}

          {session ? (
            <div className="navbar-session">
              <Link to="/admin" className="navbar-admin-btn">
                Administrar
              </Link>
              <button onClick={handleLogout} className="navbar-logout-btn">
                Salir
              </button>
            </div>
          ) : (
            <Link to="/admin/login" className="navbar-login-btn">
              Acceder
            </Link>
          )}
        </div>

        {/* Acciones Móviles: Luna/Sol + Lupa */}
        <div className="navbar-mobile-actions">
          {ThemeToggleButton}

          {!isSearchPage && (
            <button
              className="navbar-search-toggle"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Buscar"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* 2. FILA SECUNDARIA (Solo Escritorio): Categorías */}
      <nav className="navbar-categories-desktop">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            isActive ? "navbar-home-link is-active" : "navbar-home-link"
          }
        >
          Inicio
        </NavLink>

        {CATEGORIES.map((cat) => (
          <NavLink
            key={cat.slug}
            to={`/categoria/${cat.slug}`}
            className={({ isActive }) => (isActive ? "is-active" : "")}
          >
            {cat.label}
          </NavLink>
        ))}
      </nav>

      {/* Panel de Búsqueda Móvil */}
      {searchOpen && !isSearchPage && (
        <div className="navbar-search-panel">
          <SearchBar onSubmit={closeMenu} />
        </div>
      )}

      {/* Menú Desplegable Móvil */}
      <nav className={`navbar-links-mobile ${open ? "is-open" : ""}`}>
        <NavLink
          to="/"
          end
          onClick={closeMenu}
          className={({ isActive }) =>
            isActive
              ? "navbar-home-link-mobile is-active"
              : "navbar-home-link-mobile"
          }
        >
          Inicio
        </NavLink>

        {CATEGORIES.map((cat) => (
          <NavLink
            key={cat.slug}
            to={`/categoria/${cat.slug}`}
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? "is-active" : "")}
          >
            {cat.label}
          </NavLink>
        ))}

        {session ? (
          <>
            <Link
              to="/admin"
              onClick={closeMenu}
              className="navbar-admin-link-mobile"
            >
              Panel de administración
            </Link>
            <button
              onClick={handleLogout}
              className="navbar-logout-link-mobile"
            >
              Cerrar sesión
            </button>
          </>
        ) : (
          <Link
            to="/admin/login"
            onClick={closeMenu}
            className="navbar-admin-link-mobile"
          >
            Acceder
          </Link>
        )}
      </nav>

      {open && <div className="navbar-overlay" onClick={closeMenu} />}
    </header>
  );
}
