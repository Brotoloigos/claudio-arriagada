# Sitio de Claudio Arriagada

Jekyll en GitHub Pages. El contenido está en `_data/*.yml` y se edita en https://app.pagescms.org

## Activar claudioarriagadaconsultor.cl (solo cuando el DNS ya apunte a GitHub)
1. DNS: `A` de la raíz a 185.199.108.153, 185.199.109.153, 185.199.110.153 y 185.199.111.153; `CNAME` de `www` a brotoloigos.github.io
2. `_config.yml`: url `https://claudioarriagadaconsultor.cl`, baseurl `""`, indexar `true`
3. Archivo `CNAME` con `claudioarriagadaconsultor.cl`
4. GitHub, Settings, Pages: marcar Enforce HTTPS cuando el certificado esté listo
