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
    <meta name="description" content="Apunta lo que bebes y mira tus números: cuánto, cuándo y de qué. Gratis, sin cuentas y con tus datos solo en tu móvil." />
    <meta property="og:title" content="Cierrabares" />
    <meta property="og:description" content="Apunta lo que bebes y mira tus números: cuánto, cuándo y de qué. Gratis, sin cuentas y con tus datos solo en tu móvil." />
    <link rel="manifest" href="./manifest.json" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <style>
      html,body{background:#EEF0F6;overscroll-behavior:none;height:100%;margin:0}
      @media (prefers-color-scheme:dark){html,body{background:#08080D}}
      /* La raíz ocupa toda la ventana. */
      #root{position:fixed;top:0;left:0;right:0;bottom:0;height:auto!important}
      /* iOS (app instalada, barra translúcida): al abrir, la altura disponible llega una barra de estado
         más corta que la pantalla y deja una franja sin pintar abajo. 100vh sí es la pantalla completa. */
      /* Solo iPhone/iPad (-webkit-touch-callout solo existe en iOS). En Android la raíz se ajusta sola a la zona
         visible: forzar 100vh o la altura de la pantalla la deja por debajo de la barra de botones. */
      @media (display-mode: standalone){
        @supports (-webkit-touch-callout: none){
          html,body{height:100vh}
          #root{bottom:auto;height:100vh!important}
        }
      }
      /* Si además el script mide algo mayor, manda esa medida. */
      html[style*="--app-h"] #root{bottom:auto;height:var(--app-h)!important}
    </style>
    <script>
      (function(){
        var standalone = window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
        // Este ajuste es solo para iOS. En Android hacía la app más alta que la zona visible (tapaba el menú y cortaba botones).
        var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if(!standalone || !ios) return;
        var probe;
        function vh(){
          if(!probe){ probe=document.createElement('div'); probe.style.cssText='position:fixed;left:0;top:0;width:0;height:100vh;visibility:hidden;pointer-events:none'; document.documentElement.appendChild(probe); }
          return probe.offsetHeight;
        }
        function fit(){
          var portrait = window.innerHeight >= window.innerWidth;
          var h = Math.max(window.innerHeight, vh(), portrait ? window.screen.height : 0);
          document.documentElement.style.setProperty('--app-h', h + 'px');
        }
        fit();
        // iOS corrige su medida unos instantes después de abrir: se vuelve a medir varias veces.
        [100,300,600,1000,1800,3000].forEach(function(t){ setTimeout(fit,t); });
        window.addEventListener('resize', fit);
        window.addEventListener('pageshow', fit);
        document.addEventListener('visibilitychange', function(){ if(!document.hidden) fit(); });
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

// Pantalla de arranque: el logo se ve desde el primer instante (va dentro de la página, no espera al código).
// Cuando la app avisa de que está lista (window.__ccReady), el logo encoge un poco y se amplía de golpe:
// la silueta del vaso es un agujero por el que aparece la app.
const logo = readFileSync('assets/design/splash.svg', 'utf8');
const GLASS = 'M290,292 L336,770 Q342,806 378,806 L646,806 Q682,806 688,770 L734,292 A222,27 0 0 0 290,292Z';
const splash = `
    <style>
      #cc-splash{position:fixed;left:0;top:0;width:100%;height:100vh;height:max(100vh,var(--app-h,0px));z-index:99999;background:#08080D;overflow:hidden;touch-action:none}
      #cc-zoom{position:absolute;left:50%;top:50%;width:min(74vw,340px);aspect-ratio:1;margin:0;translate:-50% -50%;transform-origin:50% 53.5%;will-change:transform}
      #cc-zoom svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}
      #cc-art{position:absolute;inset:0}
      #cc-hole{visibility:hidden}
      @media (prefers-reduced-motion:no-preference){#cc-art{animation:cc-in .32s cubic-bezier(.2,.7,.2,1) both}}
      @keyframes cc-in{from{opacity:0;transform:scale(.94)}}
    </style>
    <div id="cc-splash" aria-hidden="true"><div id="cc-zoom"><svg id="cc-hole" viewBox="0 0 1024 1024"><path fill="#08080D" fill-rule="evenodd"/></svg><div id="cc-art">${logo}</div></div></div>
    <script>
      (function(){
        var t0 = performance.now(), done = false, box = document.getElementById('cc-splash');
        function end(){ if(box){ box.remove(); box = null; } }
        function go(){
          if(done) return; done = true;
          var zoom = document.getElementById('cc-zoom'), art = document.getElementById('cc-art'), hole = document.getElementById('cc-hole');
          if(!zoom.animate || matchMedia('(prefers-reduced-motion: reduce)').matches){ end(); return; }
          var W = box.offsetWidth, H = box.offsetHeight, u = zoom.offsetWidth / 1024, small = 0.88;
          // Marco oscuro con el vaso recortado, lo justo para tapar la pantalla con el logo encogido.
          var hw = W / u / small / 2 + 20, hh = H / u / small / 2 + 80;
          hole.firstChild.setAttribute('d', 'M' + (512-hw) + ',' + (512-hh) + 'H' + (512+hw) + 'V' + (512+hh) + 'H' + (512-hw) + 'Z ${GLASS}');
          // Cuánto hay que ampliar para que el vaso se salga de la pantalla por los cuatro lados.
          var big = 1.25 * Math.max(W / 2 / (150 * u), H / 2 / (205 * u));
          var shrink = zoom.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + small + ')' }], { duration: 260, easing: 'cubic-bezier(.35,0,.25,1)', fill: 'forwards' });
          shrink.onfinish = function(){
            if(!box) return;
            hole.style.visibility = 'visible'; box.style.background = 'transparent'; box.style.pointerEvents = 'none';
            art.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
            zoom.animate([{ transform: 'scale(' + small + ')' }, { transform: 'scale(' + big + ')' }], { duration: 620, easing: 'cubic-bezier(.6,.02,.85,.25)', fill: 'forwards' }).onfinish = end;
          };
          setTimeout(end, 2500); // por si el navegador se deja la animación a medias
        }
        // Se deja ver el logo al menos medio segundo, aunque la app cargue antes.
        window.__ccReady = function(){ setTimeout(go, Math.max(0, 550 - (performance.now() - t0))); };
        setTimeout(go, 6000); // nunca se queda tapando la app
      })();
    </script>`;
if (!html.includes('cc-splash')) html = html.replace('<div id="root"></div>', () => `<div id="root"></div>${splash}`);
if (!html.includes('cc-splash')) throw new Error('No se ha podido poner la pantalla de arranque.');

writeFileSync(file, html);
console.log('dist/index.html listo como PWA.');
