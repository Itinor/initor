# Initor

Página de presentación de Initor: software, bases de datos, mensajería cifrada y plataformas para la vida escolar.
HTML, CSS y JavaScript sin frameworks.

## Qué incluye

| Archivo | Qué es |
|---|---|
| `index.html` | Página principal: portada con carrusel, ¿Qué somos?, ¿Qué hace Initor? (doble clic en cada tarjeta), Proyectos con videos y pie de contacto |
| `quejas.html` | Formulario de quejas: se guardan en Supabase y se ven en el panel |
| `registrate.html` | Inicio de sesión (diseño) |
| `inventario_validado.html` | Inventario de proyectos, pagos y clientes |
| `panel.html` | Panel privado de quejas y estadísticas (no aparece en el menú) |
| `css/comun.css` | Estilos compartidos: barra de desplazamiento discreta, íconos, avisos |
| `js/ambiente.js` | Portada que se desvanece, secciones que aparecen y música ambiental |
| `js/estadisticas.js` | Registro anónimo de visitas, secciones, videos y clics |
| `js/config.js` | Conexión con Supabase (URL y clave pública) |
| `supabase.sql` | Tablas y permisos de las estadísticas y las quejas |
| `video/`, `musica/` | Recorridos de los proyectos y música ambiental |

Las imágenes del carrusel están en `img/carrusel/` (miescuela.com: dirección, profesores, familias, celular y computadora). El video principal es `video/miescuela_promo.mp4`.

## Probarla en tu computadora

Los videos y la música necesitan un servidor local (no basta con doble clic):

```bash
python -m http.server 8000
# abre http://localhost:8000
```

## Estadísticas

Sin configurar nada, el panel funciona en **modo de prueba**: solo ve las visitas de tu propio navegador y tiene un botón para cargar datos de ejemplo.

Para contar visitas reales, en el proyecto de Supabase de miescuela: **SQL Editor → New query →** pega `supabase.sql` **→ Run**.
Eso crea la tabla `initor_eventos` (no toca las tablas de miescuela) y la cuenta para entrar al panel.
La URL y la clave pública ya están en `js/config.js`.

Para entrar: el ícono de cuenta (arriba a la derecha) → correo y contraseña → te lleva al panel. También puedes abrir `panel.html` directo. Solo esa cuenta puede leer las estadísticas; los visitantes únicamente pueden agregar visitas.

**Privacidad:** no se guardan nombres, correos ni direcciones IP. Cada visitante es un identificador al azar. Al abrir el panel, ese navegador deja de contarse.

## Quejas

Lo que alguien escribe en `quejas.html` se guarda en la tabla `initor_quejas` (la crea `supabase.sql`) y aparece arriba en el panel.
Ahí se responde al correo que dejó la persona, se marca como atendida o se borra si es spam.
Solo tu cuenta puede leerlas; los visitantes únicamente pueden enviar.

## Publicarla con GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, rama `main`, carpeta `/ (root)` → Save.
