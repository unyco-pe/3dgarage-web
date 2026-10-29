# 3dgarage.unyco.pe

Sitio estático de 3D Garage (piezas a medida para vehículos, Lima). HTML, CSS y JS vanilla, sin dependencias. Se publica con GitHub Pages y Cloudflare delante, igual que unyco.pe.

## Revisar localmente

Desde esta carpeta:

```bash
python3 -m http.server 8043
```

Luego abre `http://localhost:8043/`.

## Estructura

- `index.html`: la página (una sola, con secciones).
- `css/styles.css`: estilos. Colores y medidas en las variables de `:root`.
- `js/main.js`: menú, filtros, visor de trabajos, enlaces de WhatsApp y botón flotante.
- `assets/media/`: fotos y video. `assets/fonts/`: Barlow y Barlow Condensed (OFL). `assets/brand/`: logos y favicon.
- `CNAME`: dominio personalizado para GitHub Pages.

## Agregar un trabajo al portafolio

Copia un `<li class="work">` en `index.html` y cambia:

- `data-cat`: `autos`, `motos` u `otros`.
- `data-images`: archivos de `assets/media/` separados por `|`. El primero es la portada.
- `data-alts`: textos alternativos en el mismo orden.
- Meta, título y texto de la tarjeta. El visor y el mensaje de WhatsApp se arman solos con eso.

## Estado

Demo para validar con Álvaro. Publicada con `noindex,nofollow`: quitarlo en la fase 4 (ver `PLAN-WEB.md`, en la carpeta superior).
