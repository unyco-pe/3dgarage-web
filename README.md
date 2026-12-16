# 3dgarage.unyco.pe

Web de 3D Garage (repuestos, accesorios, series y escaneo 3D para vehículos, maquinaria y equipos, Lima). HTML, CSS y JS vanilla, sin dependencias. Se publica con GitHub Pages (repo `unyco-pe/3dgarage-web`, rama `main`) y el DNS está en Cloudflare, igual que unyco.pe.

## Revisar localmente

Desde esta carpeta:

```bash
python3 -m http.server 8043
```

Luego abre `http://localhost:8043/`.

## Estructura

- Rama `v2` (rediseño en curso): tres páginas reales: `index.html` (inicio con proceso, trabajos, materiales, preguntas y cotizador), `trabajos.html` y `repuestos.html` (repuestos técnicos, lo que antes estaba en unyco.pe/areas/fabricacion.html). `como-trabajamos.html` y `cotizar.html` solo redirigen a `index.html#proceso` y `index.html#cotizar` para no romper enlaces viejos. Cabecera, pie e íconos se repiten en las 3: si cambias uno, cámbialo en todas.
- `css/v2.css`, `js/garage3d.js` (escena 3D del inicio) y `js/trabajos-v2.js`: estilos y animaciones del rediseño. Usan three.js 0.170, GSAP 3 con ScrollTrigger, copiados en `js/vendor/` (sin compilar).
- `assets/3d/tapa-ducati.glb`: tapa de faro para Ducati del taller, convertida desde el STL (318 KB).
- `css/site.css`: estilos. Colores, tipografía y medidas en las variables de `:root`.
- `js/main.js`: menú, filtros, visor de trabajos, recorrido del proceso, videos y botones de WhatsApp.
- `assets/media/`: fotos en WebP (cada una en 1600 px y en 800 px, con sufijo `-800`) y videos MP4 con su portada (`-poster.webp`).
- `assets/fonts/`: Archivo y JetBrains Mono (variables, licencia OFL).
- `assets/brand/`: logos y favicon.
- Íconos: Tabler Icons (MIT) y logos de marcas de Simple Icons (CC0), metidos como `<symbol>` en el sprite de cada página (`t-*` y `b-*`).
- `CNAME`: dominio para GitHub Pages.
- `assets/3d/lightbody-85.glb`: camioneta 3D de la sección "Qué hacemos en un vehículo" del inicio. Modelo "Lightbody Lifted '85" de Daniel Zhabotinsky (Sketchfab, CC BY 4.0: el crédito debe quedar visible bajo el visor). Optimizado con `gltf-transform optimize --texture-compress webp --texture-size 1024 --compress quantize` (de 12,7 MB a 2,3 MB). Licencia original en `lightbody-85-licencia.txt`.
- `js/vendor/model-viewer-4.4.0.min.js`: visor 3D de Google (BSD-3). Se carga solo cuando la sección 3D se acerca a la pantalla.
- `css/site.css?v=...` y `js/main.js?v=...`: al cambiar esos archivos, sube la fecha del `?v=` en las 4 páginas para que nadie vea la versión vieja guardada en su navegador.

## Puntos de la vista 3D

Cada punto tiene dos partes en `index.html`: el botón dentro de `<model-viewer>` (`data-position` en metros, en coordenadas del modelo: el frente es +X, el techo +Y y el lado del conductor +Z) y su `<li data-spot-item>` con la cámara (`data-orbit` y `data-target`), la foto, el texto y el enlace al trabajo. El número de `data-spot` y `data-spot-item` debe coincidir.

## Agregar un trabajo al portafolio

Copia un `<li class="work">` en `trabajos.html` (y en `index.html` si quieres que salga en el inicio) y cambia:

- `id="trabajo-..."`: nombre corto sin tildes. Sirve como enlace directo (`#trabajo-evo` abre el visor).
- `data-cat`: `carros`, `motos`, `otros` (bicis y scooters) o `equipos` (maquinaria y equipos). Al sumar un trabajo, actualiza los números de los filtros en `trabajos.html`.
- `data-media`: archivos de `assets/media/` sin extensión, separados por `|`. Un video va con `v:` delante (`v:v-evo-tablero`).
- `data-alts`: textos alternativos en el mismo orden.
- `data-spec`: filas de la ficha técnica, `Clave=Valor` separadas por `|`.
- Meta, título y texto de la tarjeta. El visor y el mensaje de WhatsApp se arman solos con eso.

## Fotos y videos

- Las placas de los vehículos y los logos de clientes van difuminados antes de subir la foto.
- Fotos: `cwebp -q 84 -resize 0 1600` y `cwebp -q 80 -resize 0 800` para la versión `-800`.
- Videos: H.264, sin audio, `-crf 22 -preset slow -movflags +faststart`, 720 px de ancho los verticales y 1280 px los horizontales.

## De qué botón viene cada WhatsApp

Cada botón abre WhatsApp con una primera línea distinta, así se sabe qué parte de la web generó la consulta.

| Primera línea del mensaje | Botón |
|---|---|
| Hola, quiero hacer una cotización. | Cabecera, menú, inicio, cierre, pie y flotante |
| Hola, vi sus trabajos en la web y quiero hacer una cotización. | Página Trabajos (cierre y flotante) |
| Hola, vi el trabajo "..." en su web y quiero cotizar algo parecido. | Visor de cada trabajo |
| Hola, quiero hacer una cotización. Es para: [vehículo, máquina o equipo]. Necesito: [qué necesitas]. | Página Cotizar |

## Textos

Lenguaje literal y corto. No usar la palabra "pieza" ni frases que se presten a doble sentido ("te la hacemos", "calza", "encaja", "mándanos una foto"). Usar nombres concretos: repuesto, accesorio, alerón, soporte, consola.

## Estado

Demo para validar con Álvaro. Publicada con `noindex,nofollow`: quitarlo en la fase 4 (ver `PLAN-WEB.md`, en la carpeta superior).
