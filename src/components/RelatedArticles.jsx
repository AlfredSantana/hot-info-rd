import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient.js";
import ArticleCard from "./ArticleCard.jsx";
import "./RelatedArticles.css";
import { Link } from "react-router-dom";

const STOPWORDS = new Set([
  "el",
  "la",
  "los",
  "las",
  "de",
  "del",
  "en",
  "con",
  "por",
  "para",
  "y",
  "o",
  "un",
  "una",
  "unos",
  "unas",
  "es",
  "su",
  "sus",
  "al",
  "lo",
  "que",
  "se",
  "no",
  "si",
  "mas",
  "como",
  "sobre",
  "este",
  "esta",
  "esto",
  "fue",
  "son",
  "le",
  "les",
  "tras",
  "ante",
  "bajo",
  "entre",
  "desde",
  "hasta",
  "hacia",
  "sin",
  "muy",
  "ya",
  "todo",
  "toda",
]);

const SELECT_FIELDS =
  "*, categorias!noticias_categoria_id_fkey(nombre, slug, color), noticia_tags(categorias(nombre, color))";

function mapNoticia(n) {
  return {
    id: n.id,
    slug: n.slug,
    title: n.titulo,
    excerpt: n.excerpt,
    cover_image: n.cover_image,
    category: n.categorias?.nombre ?? "",
    categoryColor: n.categorias?.color ?? "#666",
    tags: (n.noticia_tags || []).map((t) => t.categorias).filter(Boolean),
  };
}

// Extrae palabras significativas del título (nombres propios, temas) para
// buscar coincidencias en otros artículos cuando no comparten categoría/tag.
function extractKeywords(title = "") {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

export default function RelatedArticles({
  categoriaId,
  tagIds = [],
  currentId,
  currentTitle = "",
  compact = false,
}) {
  const [related, setRelated] = useState([]);

  useEffect(() => {
    const allCategoryIds = [categoriaId, ...tagIds].filter(Boolean);
    const seen = new Set(currentId ? [currentId] : []);
    let cancelled = false;

    async function fetchRelated() {
      let combined = [];

      // =========================================================================
      // 1. MÁXIMA PRIORIDAD: Nombre de la persona o tema clave en el TÍTULO
      // =========================================================================
      const keywords = extractKeywords(currentTitle).slice(0, 4);
      if (keywords.length > 0) {
        const orFilter = keywords.map((k) => `titulo.ilike.%${k}%`).join(",");

        const { data: keywordArticles } = await supabase
          .from("noticias")
          .select(SELECT_FIELDS)
          .eq("published", true)
          .neq("id", currentId)
          .or(orFilter)
          .order("published_at", { ascending: false })
          .limit(3);

        for (const n of keywordArticles || []) {
          if (!seen.has(n.id)) {
            seen.add(n.id);
            combined.push(n);
          }
        }
      }

      // =========================================================================
      // 2. SEGUNDA PRIORIDAD: Si faltan, buscar por misma categoría o tags
      // =========================================================================
      if (combined.length < 3 && allCategoryIds.length > 0) {
        const primaryQuery = supabase
          .from("noticias")
          .select(SELECT_FIELDS)
          .eq("published", true)
          .neq("id", currentId)
          .in("categoria_id", allCategoryIds)
          .order("published_at", { ascending: false })
          .limit(3);

        const tagQuery = supabase
          .from("noticia_tags")
          .select(`noticias!inner(${SELECT_FIELDS})`)
          .in("categoria_id", allCategoryIds)
          .neq("noticia_id", currentId)
          .eq("noticias.published", true)
          .limit(3);

        const [primaryRes, tagRes] = await Promise.all([
          primaryQuery,
          tagQuery,
        ]);

        const tagArticles = (tagRes.data || []).map((row) => row.noticias);

        for (const n of [...(primaryRes.data || []), ...tagArticles]) {
          if (combined.length >= 3) break;
          if (n && !seen.has(n.id)) {
            seen.add(n.id);
            combined.push(n);
          }
        }
      }

      // =========================================================================
      // 3. TERCERA PRIORIDAD: Si todavía no hay 3, rellenar con lo que sea (recientes)
      // =========================================================================
      if (combined.length < 3) {
        const needed = 3 - combined.length;
        const { data: fallbackArticles } = await supabase
          .from("noticias")
          .select(SELECT_FIELDS)
          .eq("published", true)
          .neq("id", currentId)
          .order("published_at", { ascending: false })
          .limit(needed);

        for (const n of fallbackArticles || []) {
          if (combined.length >= 3) break;
          if (!seen.has(n.id)) {
            seen.add(n.id);
            combined.push(n);
          }
        }
      }

      if (!cancelled) {
        setRelated(combined.slice(0, 3).map(mapNoticia));
      }
    }

    fetchRelated();

    return () => {
      cancelled = true;
    };
  }, [categoriaId, tagIds, currentId, currentTitle]);

  if (related.length === 0) return null;

  return (
    <section
      className={`related-articles ${compact ? "related-articles-compact" : ""}`}
    >
      <h2>Te puede interesar</h2>
      <div className={compact ? "related-list-compact" : "related-grid"}>
        {related.map((article) =>
          compact ? (
            <Link
              key={article.id}
              to={`/noticia/${article.slug}`}
              className="related-compact-item"
            >
              <img src={article.cover_image} alt={article.title} />
              <span>{article.title}</span>
            </Link>
          ) : (
            <ArticleCard key={article.id} article={article} />
          ),
        )}
      </div>
    </section>
  );
}
