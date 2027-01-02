# Altavista

Página web de Altavista Proyectos S.A.C., lotes en Anta, Cusco.

Es una web estática: se abre `index.html` y no necesita instalación.

- `index.html`: portada
- `proyecto.html`: maqueta 3D y lotes de cada proyecto
- `datos/lotes.js`: estado de cada lote (disponible, reservado o vendido)
- `panel/`: panel en línea (PHP) para que el cliente marque cada lote; sus cambios se guardan fuera de `public_html` y se suman a `datos/lotes.js`
- `config.js`: número de WhatsApp

Las tipografías son Mona Sans y Hanken Grotesk (licencia SIL OFL 1.1). La maqueta usa [three.js](https://threejs.org) (licencia MIT). Las fotos de Anta y sus licencias figuran en el pie de la portada.
