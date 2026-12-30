# Mercado 15D — Plan, Macros & Lista Colombia

Página web estática para organizar el mercado y las comidas de 15 días con enfoque en proteína, pensada para comprar en plaza, D1, Ara y Dollarcity.

HTML, CSS y JavaScript vanilla. Sin frameworks, sin backend y sin dependencias externas.

## Qué incluye

- **Plan de 15 días** con desayuno, almuerzo, merienda y cena, buscador, filtros rápidos e intercambio por comodines sin cocinar u otras comidas del mismo bloque.
- **Contador de calorías, proteína, grasa, carbohidratos y fibra** con porciones de 0,5x a 2x, metas editables, desglose por bloque, extras y promedio de 15 días.
- **Prioridad a pescado y pollo**: res y cerdo aparecen en una comida cada cuatro días.
- **Salsas**: 12 recetas, entre ellas bechamel clásica y ligera, con macros por porción y opción de sumar sus ingredientes a la lista.
- **Vinagretas**: 8 recetas. Las ensaladas del plan ya incluyen la suya en macros y lista.
- **Recetas de pollo**: 12 recetas paso a paso que puedes poner en cualquier día del plan.
- **Reels**: guarda enlaces de Instagram, TikTok, YouTube o Facebook por categoría y con notas.
- **Mis recetas**: crea recetas propias con foto, ingredientes, pasos y macros opcionales.
- **Lista de mercado** calculada desde el plan según personas, días y porciones. Se puede marcar, editar, copiar y exportar en TXT.
- **Presupuesto opcional** en COP con los precios que tú escribas.
- **Guía de compras y meal prep** con equivalencias y calculadora de precio por gramo.
- **Modo claro y oscuro**, y exportación e importación de ajustes en JSON.

## Estructura

```
├── index.html        Estructura de la página e íconos SVG
├── styles.css        Estilos mobile-first y temas
├── app.js            Estado, cálculos, render y exportaciones
├── data/
│   └── plan15d.js    Ingredientes, comidas, días, comodines, salsas, vinagretas, recetas de pollo, extras y metas
└── README.md
```

## Usarla en tu computador

Abre `index.html` con doble clic. También puedes servirla localmente:

```bash
python -m http.server 8000
```

y entrar a <http://localhost:8000>.

## Publicarla

### GitHub Pages

1. En el repositorio, entra a **Settings → Pages**.
2. En **Source** elige **Deploy from a branch**.
3. Selecciona la rama `main` y la carpeta `/ (root)`, y guarda.
4. En uno o dos minutos GitHub muestra ahí mismo la dirección del sitio.

En cuentas gratuitas, GitHub Pages requiere que el repositorio sea público.

### Netlify

- **Desde GitHub:** *Add new project → Import an existing project*, elige el repositorio, deja vacío el comando de build y usa `.` como carpeta de publicación.
- **Sin GitHub:** arrastra la carpeta del proyecto a <https://app.netlify.com/drop>.

## Cómo se calculan los valores

- Cada comida se define por sus ingredientes. Sus macros se calculan al cargar la página sumando esos ingredientes, así que el contador y la lista siempre usan las mismas cantidades.
- Los pesos son en crudo (o en seco) y limpios. La lista agrega un factor por cáscara, semillas y hueso.
- Las cantidades se ajustan a los empaques de la tienda. Si con empaques completos falta 6 % o menos, no se agrega otro. La lista muestra cuánto usas y cuánto sobra, y separa la despensa que quizá ya tienes.
- La lista multiplica por personas, días y porción activa. Los macros se muestran por persona.
- Los extras suman al contador, pero no a la lista de mercado.
- «Alto en proteína» significa, por porción de 1x: 30 g en desayuno, 45 g en almuerzo, 18 g en merienda y 40 g en cena. «Rápidos» son las comidas de 15 minutos o menos.
- La tienda y la presentación de cada producto son sugerencias. El surtido cambia por ciudad, y en la lista puedes mover cualquier producto de tienda.

## Personalizar el plan

Todo está en `data/plan15d.js`:

- `INGREDIENTES`: macros por 100 g (o por unidad), tienda y presentación.
- `PLAN` y `COMODINES`: comidas con sus cantidades y preparación.
- `DIAS`: qué comidas van en cada día.
- `INICIO`: fecha del Día 1 (ahora, 1 de enero de 2027).
- `SALSAS`: ingredientes por tanda, pasos y porciones.
- `VINAGRETAS` y `VINAGRETA_DE`: recetas de vinagretas y qué comida usa cada una.
- `POLLO`: recetas de pollo, con cantidades por porción.
- `METAS`: metas por defecto.

## Privacidad

Los datos se guardan solo en tu navegador: los ajustes, reels y textos en `localStorage`, y las fotos (reducidas a 1000 px) en IndexedDB. La página no envía tus datos a ningún servidor. Si pulsas «Ver aquí» en un reel, se carga el reproductor de Instagram, TikTok o YouTube, que aplica sus propias políticas. Si borras los datos del navegador se pierden, así que exporta el JSON si quieres conservarlos. Ese archivo incluye las fotos.

## Aviso

Los valores nutricionales son estimaciones referenciales, sujetas a marcas, cortes y cocción. No reemplazan la asesoría de un profesional en nutrición.
