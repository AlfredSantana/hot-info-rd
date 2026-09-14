import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient.js";
import "./TagsSelector.css";

export default function TagsSelector({
  categoriaPrincipalId,
  value = [],
  onChange,
}) {
  const [categorias, setCategorias] = useState([]);

  useEffect(() => {
    supabase
      .from("categorias")
      .select("id, nombre, color")
      .order("nombre", { ascending: true })
      .then(({ data }) => {
        if (data) {
          // Eliminar duplicados si en la base de datos hay categorías repetidas por nombre
          const seenNames = new Set();
          const uniqueCategories = data.filter((cat) => {
            const normalized = cat.nombre?.trim().toLowerCase();
            if (seenNames.has(normalized)) return false;
            seenNames.add(normalized);
            return true;
          });
          setCategorias(uniqueCategories);
        }
      });
  }, []);

  // Si la categoría principal cambia y ya estaba en los tags, la quitamos
  useEffect(() => {
    if (categoriaPrincipalId && value.length > 0) {
      const filtered = value.filter(
        (id) => String(id) !== String(categoriaPrincipalId),
      );
      if (filtered.length !== value.length) {
        onChange(filtered);
      }
    }
  }, [categoriaPrincipalId, value, onChange]);

  function toggle(id) {
    const isSelected = value.some((v) => String(v) === String(id));
    if (isSelected) {
      onChange(value.filter((v) => String(v) !== String(id)));
    } else {
      onChange([...value, id]);
    }
  }

  // Filtrado flexible convirtiendo ambos a String para evitar fallos número vs texto
  const options = categorias.filter(
    (c) => String(c.id) !== String(categoriaPrincipalId),
  );

  return (
    <div className="tags-selector">
      {options.map((cat) => {
        const active = value.some((v) => String(v) === String(cat.id));
        return (
          <button
            key={cat.id}
            type="button"
            className={`tags-selector-chip ${active ? "is-active" : ""}`}
            style={
              active ? { background: cat.color, borderColor: cat.color } : {}
            }
            onClick={() => toggle(cat.id)}
          >
            {cat.nombre}
          </button>
        );
      })}
    </div>
  );
}
