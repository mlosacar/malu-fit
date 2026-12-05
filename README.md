# Malu Fit

Aplicación web instalable (PWA) para gestionar entrenamientos, progreso y bienestar.
Sin cuentas, sin suscripción, sin publicidad ni analítica: **todos los datos se guardan solo en el iPhone** (IndexedDB).

## Contenido

```
index.html               Página principal
manifest.webmanifest     Datos de instalación (nombre, iconos, colores)
sw.js                    Service worker: hace que funcione sin conexión
css/styles.css           Diseño
js/                      Lógica de la app
icons/                   Iconos de la app
```

No necesita compilación ni servidor propio: son archivos estáticos.

## Publicarla gratis

Necesita HTTPS para poder instalarse y funcionar sin conexión. Cualquiera de estas opciones es gratuita:

### Opción A · Netlify Drop (la más sencilla, desde un ordenador)
1. Descomprime `malu-fit.zip`.
2. Entra en https://app.netlify.com/drop y crea una cuenta gratuita (con correo o Google).
3. Arrastra la carpeta `malu-fit` a la página.
4. En unos segundos tendrás una dirección del tipo `https://nombre-aleatorio.netlify.app`.
   Puedes cambiar el nombre en *Site configuration → Change site name* (por ejemplo `malu-fit-xxxx`).

### Opción B · GitHub Pages
1. Crea una cuenta gratuita en https://github.com y un repositorio nuevo (por ejemplo `malu-fit`).
   El repositorio debe ser **público** en el plan gratuito; solo contiene el código, **no tus datos**.
2. *Add file → Upload files* y sube todo el contenido de la carpeta (index.html, css, js, icons, …).
3. *Settings → Pages → Source: Deploy from a branch → main / (root) → Save*.
4. Tu app quedará en `https://TU-USUARIO.github.io/malu-fit/`.

### Opción C · Cloudflare Pages
*Workers & Pages → Create → Pages → Upload assets*, y sube la carpeta.

## Instalarla en el iPhone

1. Abre la dirección de tu app en **Safari** (no en Chrome ni dentro de otra app).
2. Toca el botón **Compartir** (cuadrado con flecha hacia arriba).
3. Elige **Agregar a pantalla de inicio** → **Agregar**.
4. Abre Malu Fit desde el icono. A partir de ahí funciona sin conexión.

Importante: los datos de la app instalada son independientes de los de Safari. Úsala siempre desde el icono.

## Copias de seguridad

*Inicio → ⚙︎ Ajustes → Exportar todo*. En el iPhone se abre el menú de compartir: elige **Guardar en Archivos** (iCloud Drive).
Para restaurar: *Ajustes → Importar copia* y elige el archivo `.json`.

Recomendación: exporta una copia cada 1–2 semanas. Si borras la app de la pantalla de inicio, iOS borra sus datos.

## Actualizar la app

Si cambias algún archivo, sube la nueva versión al mismo sitio y aumenta el número de `VERSION` en `sw.js`
(por ejemplo `malufit-v2`). La app se actualizará la segunda vez que la abras con conexión.
Tus datos no se pierden al actualizar.

## Limitaciones conocidas (iPhone)

- **Pantalla bloqueada:** iOS pausa la app en segundo plano. Los temporizadores se basan en la hora real, así que al volver
  muestran el tiempo correcto, pero **los avisos sonoros no suenan con la pantalla bloqueada o con otra app abierta**.
  La app pide mantener la pantalla encendida durante el entrenamiento (en iOS 16.4 o posterior; en apps instaladas
  funciona con fiabilidad desde iOS 18.4).
- **Vibración:** Safari en iPhone no permite vibrar desde una web; solo hay aviso sonoro.
- **Sonido con el modo silencio:** en iOS 17 o posterior la app intenta sonar aunque el iPhone esté en silencio; en versiones anteriores, el interruptor de silencio lo bloquea.
- **Ilustraciones:** son dibujos vectoriales animados de una mujer (posición inicial ↔ final), no fotos ni vídeos.
- **Sin sincronización:** los datos no se comparten entre dispositivos. Para pasarlos a otro, usa exportar/importar.
- **Calorías:** la app no las calcula; registras las que muestra la máquina.
