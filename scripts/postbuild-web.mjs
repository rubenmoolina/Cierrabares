// Convierte la exportación web de Expo (dist/) en una app instalable (PWA):
// añade el manifiesto, los iconos de iPhone, el modo "pantalla completa" y el service worker.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const file = 'dist/index.html';
if (!existsSync(file)) {
  console.error('No existe dist/index.html. Ejecuta antes: npx expo export --platform web');
  process.exit(1);
}

let html = readFileSync(file, 'utf8');

const head = `
    <meta name="theme-color" content="#EEF0F6" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#08080D" media="(prefers-color-scheme: dark)" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Cierrabares" />
    <link rel="manifest" href="./manifest.json" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <style>
      html,body{background:#EEF0F6;overscroll-behavior:none;height:100%;margin:0}
      @media (prefers-color-scheme:dark){html,body{background:#08080D}}
      /* iOS (app instalada): 100% de alto se queda ~59 px corto y deja una franja negra abajo.
         Con la raíz fija a los 4 bordes de la pantalla cubre todo el alto real. */
      #root{position:fixed;top:0;left:0;right:0;bottom:0;height:auto!important;min-height:-webkit-fill-available}
      /* Si iOS da una altura menor que la pantalla, el script de abajo fija --app-h con la altura real. */
      html[style*="--app-h"] #root{bottom:auto;height:var(--app-h)!important}
    </style>
    <script>
      (function(){
        if(!window.navigator.standalone) return;
        function fit(){
          var portrait = window.innerHeight >= window.innerWidth;
          var h = Math.max(window.innerHeight, portrait ? window.screen.height : 0);
          document.documentElement.style.setProperty('--app-h', h + 'px');
        }
        fit();
        window.addEventListener('resize', fit);
        window.addEventListener('orientationchange', function(){ setTimeout(fit, 300); });
      })();
    </script>
`;

// viewport-fit=cover permite pintar bajo la zona del notch; los márgenes los gestiona la app con env().
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}  </head>`);
html = html.replace(/<html lang="[^"]*"/, '<html lang="es"');
if (!html.includes('lang="es"')) html = html.replace('<html', '<html lang="es"');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Cierrabares</title>');

const sw = `<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}</script>`;
if (!html.includes('serviceWorker')) html = html.replace('</body>', `${sw}</body>`);

writeFileSync(file, html);
console.log('dist/index.html listo como PWA.');
