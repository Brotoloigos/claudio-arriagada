# Sitio de Claudio Arriagada

Jekyll en GitHub Pages. El contenido está en `_data/*.yml` y se edita en https://app.pagescms.org

## Activar claudioarriagadaconsultor.cl (solo cuando el DNS ya apunte a GitHub)
1. DNS en la cuenta gratuita de Cloudflare de Claudio: `CNAME` de `@` y de `www` a brotoloigos.github.io, en modo DNS only (nube gris)
2. `_config.yml`: url `https://claudioarriagadaconsultor.cl`, baseurl `""`, indexar `true`
3. Archivo `CNAME` con `claudioarriagadaconsultor.cl`
4. GitHub, Settings, Pages: marcar Enforce HTTPS cuando el certificado esté listo
