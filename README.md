# Initor

Página de presentación de Initor: software, bases de datos, mensajería cifrada y plataformas para la vida escolar.
HTML, CSS y JavaScript sin frameworks.

## Qué incluye

| Archivo | Qué es |
|---|---|
| `index.html` | Página principal: portada con carrusel, ¿Qué somos?, ¿Qué hace Initor? (doble clic en cada tarjeta), Proyectos con videos y pie de contacto |
| `quejas.html` | Formulario de quejas |
| `registrate.html` | Inicio de sesión (diseño) |
| `inventario_validado.html` | Inventario de proyectos, pagos y clientes |
| `panel.html` | Panel privado de estadísticas (no aparece en el menú) |
| `css/comun.css` | Estilos compartidos: barra de desplazamiento discreta, íconos, avisos |
| `js/ambiente.js` | Portada que se desvanece, secciones que aparecen y música ambiental |
| `js/estadisticas.js` | Registro anónimo de visitas, secciones, videos y clics |
| `js/config.js` | Conexión con Supabase (URL y clave pública) |
| `supabase.sql` | Tabla y permisos de las estadísticas |
| `video/`, `musica/` | Recorridos de los proyectos y música ambiental |

Las imágenes del carrusel van en una carpeta `imagen/` (`imagen1.jpeg`, `imagen2.jpeg`, `imagen3.jpg`, `imagen4.jpg`), que no se sube al repositorio.

## Probarla en tu computadora

Los videos y la música necesitan un servidor local (no basta con doble clic):

```bash
python -m http.server 8000
# abre http://localhost:8000
```

## Estadísticas

Sin configurar nada, el panel funciona en **modo de prueba**: solo ve las visitas de tu propio navegador y tiene un botón para cargar datos de ejemplo.

Para contar visitas reales:

1. Usa el proyecto de Supabase de miescuela (o uno nuevo). Initor solo agrega la tabla `initor_eventos`; no toca las demás.
2. En **SQL Editor**, pega `supabase.sql` y dale **Run** (ya trae el correo que puede leer las estadísticas).
3. En **Authentication → Users → Add user**, crea tu cuenta con ese mismo correo.
4. En la configuración de Authentication, desactiva **Allow new users to sign up**.
5. En `js/config.js`, pon la **Project URL** y la clave **publishable/anon** (Project Settings → API); son las mismas que usa miescuela. Nunca la clave secreta.

El panel (`panel.html`) pide ese correo y contraseña. Solo esa cuenta puede leer las estadísticas; los visitantes únicamente pueden agregar visitas.

**Privacidad:** no se guardan nombres, correos ni direcciones IP. Cada visitante es un identificador al azar. Al abrir el panel, ese navegador deja de contarse.

## Publicarla con GitHub Pages

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, rama `main`, carpeta `/ (root)` → Save.
