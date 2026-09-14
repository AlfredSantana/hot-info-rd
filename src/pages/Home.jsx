import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import ArticleCard from "../components/ArticleCard.jsx";
import FeaturedCarousel from "../components/FeaturedCarousel.jsx";
import Sidebar from "../components/Sidebar.jsx";
import CategorySection from "../components/CategorySection.jsx";
import SEO from "../components/SEO.jsx";
import "./Home.css";
import PromoSlot from "../components/PromoSlot.jsx";
import { Link } from "react-router-dom";
import { useSession } from "../lib/useSession.js";

const AD_UNIVERSAL = [
  {
    image: "/promo/banner-redes-1600x200px.mp4",
    link: "mailto:hotinfo@gmail.com",
    alt: "Espacios disponibles para publicidad, contáctanos en hotinfo@gmail.com",
  },
];
const AD_FOOTER_HOME = [
  {
    image: "/promo/banner-redes-1600x686px.mp4",
    link: "https://instagram.com/hotinford",
    alt: "siguenos en nuestras redes sociales @hotinford",
  },
];

const AD_FOOTER_HOME_DESKTOP = [
  {
    image: "/promo/banner-redes-1600x200px.mp4",
    link: "https://instagram.com/hotinford",
  },
];

const AD_MOBILE_HOME = [
  {
    image: "/promo/banner-redes-blanco-1456x180px.mp4",
    link: "https://instagram.com/hotinford",
    alt: "Noticias al instante",
  },
];

const SECTIONS = [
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

function mapNoticia(n) {
  return {
    id: n.id,
    slug: n.slug,
    title: n.titulo,
    excerpt: n.excerpt,
    cover_image: n.cover_image,
    category: n.categorias?.nombre ?? "",
    categoryColor: n.categorias?.color ?? "#666",
    views: n.views,
    tags: (n.noticia_tags || []).map((t) => t.categorias).filter(Boolean),
  };
}

export default function Home() {
  const [articles, setArticles] = useState([]);
  const [popular, setPopular] = useState([]);
  const [sections, setSections] = useState({});
  const [loading, setLoading] = useState(true);
  const session = useSession();

  useEffect(() => {
    let active = true;

    async function fetchData() {
      // Últimas noticias para hero + grid + sidebar
      const { data: latest, error } = await supabase
        .from("noticias")
        .select(
          "*, categorias!noticias_categoria_id_fkey(nombre, slug, color), noticia_tags(categorias(nombre, color))",
        )
        .eq("published", true)
        .order("published_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(20);

      // Últimas 4 por cada categoría, en paralelo
      const sectionQueries = SECTIONS.map((s) =>
        supabase
          .from("noticias")
          .select(
            "*, categorias!noticias_categoria_id_fkey!inner(nombre, slug, color), noticia_tags(categorias(nombre, color))",
          )
          .eq("published", true)
          .eq("categorias.slug", s.slug)
          .order("published_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(4),
      );
      const sectionResults = await Promise.all(sectionQueries);

      if (!active) return;

      if (!error && latest) {
        const mapped = latest.map(mapNoticia);
        setArticles(mapped);
        const sorted = [...mapped].sort(
          (a, b) => (b.views || 0) - (a.views || 0),
        );
        setPopular(sorted.slice(0, 5));
      }

      const sectionMap = {};
      SECTIONS.forEach((s, i) => {
        const result = sectionResults[i];
        sectionMap[s.slug] = result.data ? result.data.map(mapNoticia) : [];
      });
      setSections(sectionMap);

      setLoading(false);
    }

    fetchData();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <p className="home-loading">Cargando…</p>;
  if (articles.length === 0)
    return <p className="home-loading">No hay artículos aún.</p>;

  const [featured, ...rest] = articles;

  return (
    <>
      <SEO
        title="Hot Info RD"
        description="Las últimas noticias de farándula, entretenimiento, virales y actualidad de República Dominicana."
        image="/og-default.jpg"
        url={window.location.origin}
        type="website"
      />

      <PromoSlot items={AD_MOBILE_HOME} aspectRatio="728 / 90" />

      <div className="home-layout">
        {/* Columna principal izquierda: Agrupa el carrusel y las tarjetas */}
        <div className="home-main-col">
          <FeaturedCarousel articles={articles.slice(0, 5)} />

          <section className="home-grid" style={{ marginTop: "1.5rem" }}>
            {rest.slice(0, 4).map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </section>

          {/* Anuncio exclusivo para celulares antes del Sidebar */}
          <div
            className="mobile-only-ad home-mobile-ad"
            style={{ width: "100%" }}
          >
            <PromoSlot items={AD_UNIVERSAL} aspectRatio="1600 / 200" />
          </div>
        </div>

        {/* Columna derecha: El Sidebar ahora se alinea desde arriba junto al carrusel */}
        <Sidebar articles={popular} />
      </div>

      <div className="desktop-only-ad" style={{ margin: "-1rem 0" }}>
        <PromoSlot items={AD_FOOTER_HOME_DESKTOP} aspectRatio="1600 / 200" />
      </div>

      {SECTIONS.filter((s) => sections[s.slug]?.length >= 4).map((s, index) => (
        <div key={s.slug}>
          <CategorySection
            title={s.label}
            slug={s.slug}
            articles={sections[s.slug]}
          />

          {/* Inserta un anuncio alargado (estilo barra) después de la 2da categoría VISIBLE */}
          {index === 1 && (
            <div
              style={{
                maxWidth: "1200px",
                margin: "2rem auto",
                padding: "0 1rem",
              }}
            >
              <PromoSlot items={AD_FOOTER_HOME} aspectRatio="1600 / 686" />
            </div>
          )}
        </div>
      ))}

      {session && (
        <Link
          to="/admin/nueva-noticia"
          className="home-new-article-btn"
          aria-label="Crear nueva noticia"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="home-fab-text">Nueva noticia</span>
        </Link>
      )}
    </>
  );
}
