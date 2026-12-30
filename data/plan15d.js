/*
 * Mercado 15D: datos del plan.
 *
 * Los valores nutricionales de cada comida se calculan sumando sus ingredientes,
 * de modo que los macros y la lista de mercado siempre salen de las mismas cantidades.
 * Todos los valores son estimaciones referenciales.
 *
 * Orden de los macros en los arreglos: [kcal, proteína g, grasa g, carbohidratos g, fibra g]
 */
(function () {
  'use strict';

  const TIENDAS = [
    { id: 'plaza', nombre: 'Mercado / Plaza', nota: 'Frutas, verduras, tubérculos y carnes frescas' },
    { id: 'd1', nombre: 'D1', nota: 'Huevos, granos, atún, lácteos y básicos' },
    { id: 'ara', nombre: 'Ara', nota: 'Pollo, congelados, yogur, panes y arepas' },
    { id: 'dollarcity', nombre: 'Dollarcity', nota: 'Contenedores, medidores y utensilios' }
  ];

  const BLOQUES = [
    { id: 'desayuno', nombre: 'Desayuno', altaProteina: 30 },
    { id: 'almuerzo', nombre: 'Almuerzo', altaProteina: 45 },
    { id: 'merienda', nombre: 'Merienda', altaProteina: 18 },
    { id: 'cena', nombre: 'Cena', altaProteina: 40 }
  ];

  /*
   * INGREDIENTES
   *  u      unidad de medida: 'g', 'ml' o 'und'
   *  n      macros por 100 g / 100 ml, o por 1 unidad si u = 'und' (peso crudo y limpio)
   *  merma  factor para pasar de porción limpia a compra (cáscara, semillas, hueso)
   *  pack   presentación de referencia [tamaño, singular, plural, detalle].
   *  packChico  presentación menor para completar sin comprar de más [tamaño, singular, plural]
   *         Sin pack = se compra a granel (por peso o por unidad).
   */
  const INGREDIENTES = {
    // Mercado / Plaza: carnes
    res:            { nombre: 'Carne de res magra (posta o muchacho)', tienda: 'plaza', u: 'g', n: [140, 21.5, 5.5, 0, 0] },
    molida:         { nombre: 'Carne molida magra', tienda: 'plaza', u: 'g', n: [170, 20.5, 9.5, 0, 0] },
    cerdo:          { nombre: 'Lomo de cerdo', tienda: 'plaza', u: 'g', n: [143, 21, 6, 0, 0] },

    trucha:         { nombre: 'Filete de trucha', tienda: 'plaza', u: 'g', n: [141, 20, 6.2, 0, 0], merma: 1.1 },

    // Mercado / Plaza: tubérculos y plátano
    papa:           { nombre: 'Papa pastusa o sabanera', tienda: 'plaza', u: 'g', n: [77, 2, 0.1, 17.5, 2.1], merma: 1.1 },
    papa_criolla:   { nombre: 'Papa criolla', tienda: 'plaza', u: 'g', n: [85, 2.3, 0.1, 19, 2] },
    yuca:           { nombre: 'Yuca', tienda: 'plaza', u: 'g', n: [160, 1.4, 0.3, 38, 1.8], merma: 1.3 },
    platano:        { nombre: 'Plátano (verde o maduro)', tienda: 'plaza', u: 'g', n: [122, 1.3, 0.4, 32, 2.3], merma: 1.5 },

    // Mercado / Plaza: verduras
    tomate:         { nombre: 'Tomate chonto', tienda: 'plaza', u: 'g', n: [18, 0.9, 0.2, 3.9, 1.2], merma: 1.1 },
    cebolla:        { nombre: 'Cebolla cabezona', tienda: 'plaza', u: 'g', n: [40, 1.1, 0.1, 9.3, 1.7], merma: 1.1 },
    cebolla_larga:  { nombre: 'Cebolla larga', tienda: 'plaza', u: 'g', n: [32, 1.8, 0.2, 7.3, 2.6], merma: 1.2 },
    zanahoria:      { nombre: 'Zanahoria', tienda: 'plaza', u: 'g', n: [41, 0.9, 0.2, 9.6, 2.8], merma: 1.15 },
    espinaca:       { nombre: 'Espinaca', tienda: 'plaza', u: 'g', n: [23, 2.9, 0.4, 3.6, 2.2], merma: 1.2 },
    lechuga:        { nombre: 'Lechuga', tienda: 'plaza', u: 'g', n: [15, 1.4, 0.2, 2.9, 1.3], merma: 1.25 },
    brocoli:        { nombre: 'Brócoli', tienda: 'plaza', u: 'g', n: [34, 2.8, 0.4, 6.6, 2.6], merma: 1.4 },
    habichuela:     { nombre: 'Habichuela', tienda: 'plaza', u: 'g', n: [31, 1.8, 0.2, 7, 2.7], merma: 1.1 },
    arveja:         { nombre: 'Arveja verde desgranada', tienda: 'plaza', u: 'g', n: [81, 5.4, 0.4, 14.5, 5.7] },
    pepino:         { nombre: 'Pepino cohombro', tienda: 'plaza', u: 'g', n: [15, 0.7, 0.1, 3.6, 0.5], merma: 1.1 },
    pimenton:       { nombre: 'Pimentón', tienda: 'plaza', u: 'g', n: [31, 1, 0.3, 6, 2.1], merma: 1.2 },
    repollo:        { nombre: 'Repollo', tienda: 'plaza', u: 'g', n: [25, 1.3, 0.1, 5.8, 2.5], merma: 1.2 },

    // Mercado / Plaza: frutas
    aguacate:       { nombre: 'Aguacate', tienda: 'plaza', u: 'g', n: [160, 2, 14.7, 8.5, 6.7], merma: 1.5 },
    limon:          { nombre: 'Limón', tienda: 'plaza', u: 'und', n: [6, 0.1, 0, 2, 0.1] },
    banano:         { nombre: 'Banano', tienda: 'plaza', u: 'und', n: [89, 1.1, 0.3, 23, 2.6] },
    manzana:        { nombre: 'Manzana', tienda: 'plaza', u: 'und', n: [78, 0.4, 0.3, 20.7, 3.6] },
    mandarina:      { nombre: 'Mandarina', tienda: 'plaza', u: 'und', n: [48, 0.7, 0.3, 12, 1.6] },
    papaya:         { nombre: 'Papaya', tienda: 'plaza', u: 'g', n: [43, 0.5, 0.3, 11, 1.7], merma: 1.5 },
    pina:           { nombre: 'Piña', tienda: 'plaza', u: 'g', n: [50, 0.5, 0.1, 13, 1.4], merma: 1.9 },
    guayaba:        { nombre: 'Guayaba', tienda: 'plaza', u: 'g', n: [68, 2.6, 1, 14.3, 5.4], merma: 1.1 },
    mora:           { nombre: 'Mora', tienda: 'plaza', u: 'g', n: [43, 1.4, 0.5, 9.6, 5.3] },
    maracuya:       { nombre: 'Maracuyá (pulpa colada)', tienda: 'plaza', u: 'g', n: [60, 1, 0.3, 13, 1], merma: 2.5 },
    fresa:          { nombre: 'Fresa', tienda: 'plaza', u: 'g', n: [32, 0.7, 0.3, 7.7, 2], merma: 1.1 },

    // D1
    huevo:          { nombre: 'Huevos', tienda: 'd1', u: 'und', n: [72, 6.3, 4.8, 0.4, 0], pack: [30, 'cubeta', 'cubetas', 'x 30 und'], packChico: [12, 'docena', 'docenas'] },
    atun:           { nombre: 'Atún en agua', tienda: 'd1', u: 'g', n: [116, 25, 1, 0, 0], pack: [105, 'lata', 'latas', '≈105 g drenados'] },
    leche:          { nombre: 'Leche semidescremada', tienda: 'd1', u: 'ml', n: [47, 3.2, 1.8, 4.8, 0], pack: [1000, 'bolsa', 'bolsas', '1 L'] },
    queso:          { nombre: 'Queso campesino', tienda: 'd1', u: 'g', n: [265, 17, 21, 3, 0], pack: [400, 'bloque', 'bloques', '400 g'] },
    arroz:          { nombre: 'Arroz', tienda: 'd1', u: 'g', n: [360, 7, 0.7, 79, 1.3], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    lenteja:        { nombre: 'Lentejas secas', tienda: 'd1', u: 'g', n: [352, 24.6, 1.1, 63, 10.7], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    frijol:         { nombre: 'Fríjol seco', tienda: 'd1', u: 'g', n: [337, 22, 1.2, 61, 15], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    frijol_lata:    { nombre: 'Fríjoles cocidos en lata', tienda: 'd1', u: 'g', n: [110, 7, 0.5, 19, 6], pack: [240, 'lata', 'latas', '≈240 g drenados'] },
    avena:          { nombre: 'Avena en hojuelas', tienda: 'd1', u: 'g', n: [380, 13.5, 6.5, 67, 10], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    pasta:          { nombre: 'Pasta', tienda: 'd1', u: 'g', n: [371, 13, 1.5, 75, 3.2], pack: [250, 'paquete', 'paquetes', '250 g'] },
    maiz:           { nombre: 'Maíz tierno en lata', tienda: 'd1', u: 'g', n: [86, 3, 1.2, 17, 2.2], pack: [150, 'lata', 'latas', '≈150 g drenados'] },
    mani:           { nombre: 'Maní natural sin sal', tienda: 'd1', u: 'g', n: [590, 25, 49, 19, 8], pack: [200, 'bolsa', 'bolsas', '200 g'] },
    aceite:         { nombre: 'Aceite vegetal', tienda: 'd1', u: 'ml', n: [813, 0, 92, 0, 0], pack: [500, 'botella', 'botellas', '500 ml'] },
    harina:         { nombre: 'Harina de trigo', tienda: 'd1', u: 'g', n: [364, 10, 1, 76, 2.7], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    maicena:        { nombre: 'Fécula de maíz', tienda: 'd1', u: 'g', n: [381, 0.3, 0.1, 91, 0.9], pack: [200, 'caja', 'cajas', '200 g'] },
    mantequilla:    { nombre: 'Mantequilla', tienda: 'd1', u: 'g', n: [717, 0.9, 81, 0.1, 0], pack: [125, 'barra', 'barras', '125 g'] },
    mostaza:        { nombre: 'Mostaza', tienda: 'd1', u: 'g', n: [66, 4, 4, 5, 3], pack: [200, 'frasco', 'frascos', '200 g'] },
    vinagre:        { nombre: 'Vinagre blanco o de frutas', tienda: 'd1', u: 'ml', n: [18, 0, 0, 0.6, 0], pack: [500, 'botella', 'botellas', '500 ml'] },
    balsamico:      { nombre: 'Vinagre balsámico', tienda: 'd1', u: 'ml', n: [88, 0.5, 0, 17, 0], pack: [250, 'botella', 'botellas', '250 ml'] },
    miel:           { nombre: 'Miel', tienda: 'd1', u: 'g', n: [304, 0.3, 0, 82, 0.2], pack: [250, 'frasco', 'frascos', '250 g'] },

    // Ara
    champinon:      { nombre: 'Champiñones', tienda: 'ara', u: 'g', n: [22, 3.1, 0.3, 3.3, 1], pack: [250, 'bandeja', 'bandejas', '250 g'] },
    leche_coco:     { nombre: 'Leche de coco', tienda: 'ara', u: 'ml', n: [180, 1.6, 18, 3, 0], pack: [400, 'lata', 'latas', '400 ml'] },
    pollo:          { nombre: 'Pechuga de pollo sin piel', tienda: 'ara', u: 'g', n: [120, 22.5, 2.6, 0, 0] },
    pollo_asado:    { nombre: 'Pollo asado listo (sin piel ni hueso)', tienda: 'ara', u: 'g', n: [165, 30, 4.5, 0, 0], merma: 1.6 },
    tilapia:        { nombre: 'Filete de tilapia', tienda: 'ara', u: 'g', n: [96, 20, 1.7, 0, 0], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    jamon:          { nombre: 'Jamón de pavo o pollo', tienda: 'ara', u: 'g', n: [105, 17, 2.5, 4, 0], pack: [250, 'paquete', 'paquetes', '250 g'] },
    yogur:          { nombre: 'Yogur griego natural sin azúcar', tienda: 'ara', u: 'g', n: [80, 8, 3.5, 4.5, 0], pack: [500, 'tarro', 'tarros', '500 g'] },
    garbanzo:       { nombre: 'Garbanzo seco', tienda: 'ara', u: 'g', n: [378, 20.5, 6, 63, 12], pack: [500, 'bolsa', 'bolsas', '500 g'] },
    garbanzo_lata:  { nombre: 'Garbanzos cocidos en lata', tienda: 'ara', u: 'g', n: [130, 7.5, 2.4, 20, 6.5], pack: [240, 'lata', 'latas', '≈240 g drenados'] },
    arepa:          { nombre: 'Arepa de maíz mediana (≈80 g)', tienda: 'ara', u: 'und', n: [165, 3.5, 1, 36, 2.5], pack: [5, 'paquete', 'paquetes', 'x 5 und'] },
    pan:            { nombre: 'Pan integral tajado', tienda: 'ara', u: 'und', n: [70, 3.2, 1, 12.5, 1.8], pack: [18, 'paquete', 'paquetes', 'x 18 tajadas'] },
    tortilla:       { nombre: 'Tortilla integral para wrap', tienda: 'ara', u: 'und', n: [130, 4, 3, 22, 3], pack: [8, 'paquete', 'paquetes', 'x 8 und'] },
    chia:           { nombre: 'Semillas de chía', tienda: 'ara', u: 'g', n: [486, 16.5, 31, 42, 34], pack: [150, 'bolsa', 'bolsas', '150 g'] },
    crema_mani:     { nombre: 'Mantequilla de maní', tienda: 'ara', u: 'g', n: [590, 24, 50, 21, 6], pack: [340, 'frasco', 'frascos', '340 g'] }
  };

  /*
   * COMIDAS
   * [id, bloque, nombre, minutos, seCocina, ingredientes, preparación, cambio rápido]
   */
  const PLAN = [
    // Desayunos
    ['d1', 'desayuno', 'Huevos pericos con arepa, queso y papaya', 12, true,
      { huevo: 3, arepa: 1, queso: 30, tomate: 60, cebolla_larga: 20, aceite: 5, papaya: 150 },
      'Sofríe tomate y cebolla, agrega los huevos batidos y revuelve a fuego bajo. Sirve con la arepa asada, el queso y la papaya.',
      'Cambia la arepa por 2 tajadas de pan integral.'],
    ['d2', 'desayuno', 'Avena de nevera con yogur griego y fresas', 5, false,
      { avena: 50, yogur: 200, leche: 150, chia: 10, fresa: 100 },
      'Mezcla avena, yogur, leche y chía en un frasco. Déjalo en la nevera toda la noche y agrega las fresas al servir.',
      'Usa mora, mango o banano según lo que esté en cosecha.'],
    ['d3', 'desayuno', 'Omelette de espinaca y jamón con tostadas', 10, true,
      { huevo: 3, jamon: 60, espinaca: 50, pan: 2, aceite: 5 },
      'Saltea la espinaca, vierte los huevos batidos, añade el jamón y dobla. Acompaña con el pan tostado.',
      'Cambia el jamón por media lata de atún.'],
    ['d4', 'desayuno', 'Calentado de lentejas con arroz y huevos', 12, true,
      { lenteja: 40, arroz: 30, huevo: 3, tomate: 50, cebolla: 30, aceite: 5, mandarina: 1 },
      'Calienta lentejas y arroz ya cocidos con hogao de tomate y cebolla. Pon los huevos encima y cierra con la mandarina.',
      'Sirve con fríjoles si te sobraron del almuerzo.'],
    ['d5', 'desayuno', 'Sándwich caliente de jamón, queso y huevo con leche', 10, true,
      { pan: 2, jamon: 60, queso: 30, huevo: 1, tomate: 50, leche: 250 },
      'Cocina el huevo a la plancha, arma el sándwich y dóralo por ambos lados. Acompaña con el vaso de leche, solo o con café.',
      'Cambia el pan por una tortilla integral.'],
    ['d6', 'desayuno', 'Pancakes de banano y avena con yogur', 15, true,
      { huevo: 3, banano: 1, avena: 40, yogur: 100, aceite: 3 },
      'Licúa huevos, banano y avena. Cocina porciones pequeñas en sartén antiadherente y sirve con el yogur encima.',
      'Haz la mezcla la noche anterior y guárdala en la nevera.'],
    ['d7', 'desayuno', 'Changua con huevos, queso y pan', 12, true,
      { leche: 300, huevo: 3, cebolla_larga: 20, pan: 2, queso: 20 },
      'Hierve la leche con un poco de agua, sal y cebolla larga. Baja el fuego, agrega los huevos y cocina 4 minutos. Sirve con pan, queso y cilantro.',
      'Si no tomas leche, hazla con caldo de pollo.'],
    ['d8', 'desayuno', 'Bowl de yogur griego, banano, avena y maní', 5, false,
      { yogur: 250, banano: 1, avena: 30, mani: 15 },
      'Sirve el yogur, corta el banano encima y termina con avena y maní.',
      'Cambia el banano por 150 g de papaya o mango.'],
    ['d9', 'desayuno', 'Arepa con carne desmechada y aguacate', 12, true,
      { arepa: 1, res: 100, tomate: 60, cebolla: 30, aguacate: 40, aceite: 3, guayaba: 120 },
      'Calienta la carne ya cocida y desmechada con hogao. Sírvela sobre la arepa asada con aguacate, y la guayaba aparte.',
      'Usa pollo desmechado del meal prep.'],
    ['d10', 'desayuno', 'Huevos cocidos con papa criolla, queso y piña', 20, true,
      { huevo: 3, papa_criolla: 150, queso: 30, pina: 150 },
      'Cocina las papas criollas y los huevos en la misma olla (los huevos 9 minutos). Sirve con queso y piña.',
      'Deja huevos y papas cocidos la noche anterior.'],
    ['d11', 'desayuno', 'Arepa con pollo desmechado y aguacate', 12, true,
      { arepa: 1, pollo: 120, tomate: 60, cebolla: 30, aguacate: 40, aceite: 3, guayaba: 120 },
      'Calienta el pollo ya cocido y desmechado con hogao. Sírvelo sobre la arepa asada con aguacate, y la guayaba aparte.',
      'Usa una lata de atún en vez de pollo.'],

    // Almuerzos
    ['a1', 'almuerzo', 'Pollo a la plancha con arroz, ensalada y aguacate', 25, true,
      { pollo: 180, arroz: 70, lechuga: 60, tomate: 80, aguacate: 50, aceite: 3 },
      'Adoba el pollo con ajo, sal y comino. Sella 5 a 6 minutos por lado. Sirve con arroz, ensalada fresca y aguacate.',
      'Cambia el arroz por 250 g de papa.'],
    ['a2', 'almuerzo', 'Lentejas guisadas con carne molida y arroz', 40, true,
      { lenteja: 60, molida: 100, arroz: 45, zanahoria: 50, tomate: 60, cebolla: 30, aceite: 5 },
      'Cocina las lentejas con zanahoria. Aparte dora la carne con hogao, mezcla todo y deja espesar. Sirve con arroz.',
      'Cambia la carne molida por 2 huevos.'],
    ['a3', 'almuerzo', 'Tilapia con patacón, arroz y ensalada de repollo', 30, true,
      { tilapia: 220, platano: 120, arroz: 40, repollo: 80, zanahoria: 30, limon: 0.5, aceite: 5 },
      'Sella la tilapia 3 a 4 minutos por lado. Hornea o dora el patacón con poco aceite. Mezcla repollo y zanahoria con la vinagreta.',
      'Cambia la tilapia por atún o pollo.'],
    ['a4', 'almuerzo', 'Sudado de res con papa y yuca', 50, true,
      { res: 180, papa: 150, yuca: 80, arroz: 30, tomate: 80, cebolla: 40, aceite: 5 },
      'Haz un hogao, agrega la carne y cubre con agua. En olla a presión, 25 minutos. Añade papa y yuca y cocina 15 minutos más.',
      'Hazlo con pechuga o muslo de pollo y reduce el tiempo a la mitad.'],
    ['a5', 'almuerzo', 'Fríjoles con lomo de cerdo, arroz, tajadas y aguacate', 45, true,
      { frijol: 60, cerdo: 120, arroz: 40, platano: 60, aguacate: 40, tomate: 50 },
      'Remoja los fríjoles desde la noche anterior y cocínalos a presión. Asa el cerdo y las tajadas de maduro. Sirve con aguacate.',
      'Cambia el cerdo por 2 huevos y 40 g de queso.'],
    ['a6', 'almuerzo', 'Pasta boloñesa con carne magra', 30, true,
      { pasta: 75, molida: 140, tomate: 150, cebolla: 40, zanahoria: 40, queso: 15, aceite: 5 },
      'Dora la carne, agrega cebolla, zanahoria rallada y tomate licuado. Cocina 15 minutos y mezcla con la pasta y el queso.',
      'Reemplaza la mitad de la carne por lentejas cocidas.'],
    ['a7', 'almuerzo', 'Ajiaco de pollo con maíz y aguacate', 50, true,
      { pollo: 180, papa: 150, papa_criolla: 120, maiz: 60, aguacate: 50, arroz: 20 },
      'Cocina el pollo con las papas, cebolla y guascas hasta que la criolla espese el caldo. Desmecha el pollo y sirve con maíz y aguacate.',
      'Usa mazorca fresca si la encuentras barata en la plaza.'],
    ['a8', 'almuerzo', 'Cerdo a la plancha con puré de papa y brócoli', 30, true,
      { cerdo: 200, papa: 220, brocoli: 150, leche: 50, aceite: 8 },
      'Sella el lomo en medallones. Haz el puré con la leche y cocina el brócoli al vapor 4 minutos.',
      'Cambia el brócoli por habichuela.'],
    ['a9', 'almuerzo', 'Garbanzos guisados con pollo y espinaca', 40, true,
      { garbanzo: 55, pollo: 130, espinaca: 80, tomate: 80, cebolla: 40, arroz: 40, aceite: 5 },
      'Remoja los garbanzos la noche anterior y cocínalos a presión. Guisa el pollo en cubos con hogao, suma garbanzos y espinaca.',
      'Usa garbanzos de lata para hacerlo en 20 minutos.'],
    ['a10', 'almuerzo', 'Arroz con pollo y verduras', 40, true,
      { arroz: 75, pollo: 180, zanahoria: 50, arveja: 50, habichuela: 40, pimenton: 40, aceite: 8 },
      'Cocina y desmecha el pollo; guarda el caldo para hacer el arroz. Mezcla con las verduras salteadas y color.',
      'Sirve con ensalada en vez de tajadas o papas.'],
    ['a11', 'almuerzo', 'Bistec a la criolla con papa y pepino', 30, true,
      { res: 190, papa: 220, arroz: 25, tomate: 80, cebolla: 60, pepino: 100, aceite: 8 },
      'Sella la carne en bistecs delgados y termina en hogao tapado. Sirve con papa cocida, arroz y pepino con limón.',
      'Hazlo con lomo de cerdo.'],
    ['a12', 'almuerzo', 'Bowl de atún, arroz, maíz y aguacate', 15, true,
      { atun: 160, arroz: 65, maiz: 60, tomate: 80, pepino: 80, aguacate: 50 },
      'Arma el bowl con arroz ya cocido, atún, maíz y verduras picadas. Aliña con la vinagreta.',
      'Con arroz del día anterior queda listo en 10 minutos.'],
    ['a13', 'almuerzo', 'Pollo en salsa criolla con yuca y ensalada', 35, true,
      { pollo: 180, yuca: 150, tomate: 100, cebolla: 40, lechuga: 60, aguacate: 40, aceite: 3 },
      'Cocina la yuca hasta que abra. Sella el pollo y termina la cocción en la salsa de tomate y cebolla. Aliña la ensalada con la vinagreta.',
      'Cambia la yuca por papa o plátano.'],
    ['a14', 'almuerzo', 'Albóndigas en salsa con arroz y habichuelas', 35, true,
      { molida: 170, avena: 15, tomate: 120, arroz: 50, habichuela: 120, aceite: 5 },
      'Mezcla la carne con avena y adobo, forma las albóndigas y dóralas. Termina en salsa de tomate 12 minutos.',
      'Haz el doble y congela la mitad.'],
    ['a15', 'almuerzo', 'Tilapia al horno con papa criolla y brócoli', 35, true,
      { tilapia: 230, papa_criolla: 220, brocoli: 120, tomate: 60, aceite: 12 },
      'Hornea las papas 15 minutos a 200 °C, agrega el pescado y el brócoli con tomate y aceite, y hornea 15 minutos más.',
      'En sartén tapada también funciona, a fuego medio.'],
    ['a16', 'almuerzo', 'Lentejas guisadas con pollo y arroz', 40, true,
      { lenteja: 60, pollo: 120, arroz: 45, zanahoria: 50, tomate: 60, cebolla: 30, aceite: 5 },
      'Cocina las lentejas con zanahoria. Aparte dora el pollo en cubos con hogao, mezcla todo y deja espesar. Sirve con arroz.',
      'Cambia el pollo por una lata de atún al final de la cocción.'],
    ['a17', 'almuerzo', 'Pasta con pollo, brócoli y bechamel', 30, true,
      { pasta: 70, pollo: 160, brocoli: 100, leche: 120, harina: 8, mantequilla: 8, queso: 10 },
      'Dora el pollo en tiras y cocina el brócoli con la pasta los últimos 3 minutos. Mezcla con la bechamel (mira la receta en Salsas) y el queso.',
      'Cambia el pollo por atún o tilapia en trozos.'],
    ['a18', 'almuerzo', 'Sudado de tilapia con papa y yuca', 35, true,
      { tilapia: 230, papa: 150, yuca: 80, arroz: 30, tomate: 80, cebolla: 40, pimenton: 40, aceite: 8 },
      'Haz un hogao con pimentón, agrega papa y yuca con agua y cocina 20 minutos. Pon el pescado encima, tapa y cocina 8 minutos.',
      'Agrega leche de coco para una versión del Pacífico.'],
    ['a19', 'almuerzo', 'Fríjoles con pollo a la plancha, arroz y tajadas', 45, true,
      { frijol: 60, pollo: 130, arroz: 40, platano: 60, aguacate: 40, tomate: 50 },
      'Remoja los fríjoles desde la noche anterior y cocínalos a presión. Asa el pollo y las tajadas de maduro. Sirve con aguacate.',
      'Usa pollo del meal prep o pollo asado.'],
    ['a20', 'almuerzo', 'Trucha a la plancha con puré de papa y brócoli', 30, true,
      { trucha: 210, papa: 220, brocoli: 150, leche: 50, aceite: 4, limon: 1 },
      'Sella la trucha 4 minutos por el lado de la piel y 2 por el otro. Haz el puré con la leche y cocina el brócoli al vapor.',
      'Cambia la trucha por tilapia y agrega un poco más de aceite.'],

    // Meriendas
    ['m1', 'merienda', 'Yogur griego con papaya y maní', 3, false,
      { yogur: 180, papaya: 150, mani: 15 },
      'Sirve el yogur con la papaya en cubos y el maní por encima.',
      'Cualquier fruta de temporada sirve.'],
    ['m2', 'merienda', 'Huevos cocidos con mandarinas', 12, true,
      { huevo: 2, mandarina: 2 },
      'Cocina los huevos 9 a 10 minutos. Duran hasta 7 días en la nevera con cáscara.',
      'Cambia las mandarinas por una manzana.'],
    ['m3', 'merienda', 'Batido de banano, leche y yogur', 5, false,
      { leche: 250, yogur: 100, banano: 1, mani: 10 },
      'Licúa todo con hielo. Agrega canela si te gusta.',
      'Congela bananos maduros en trozos para no usar hielo.'],
    ['m4', 'merienda', 'Rollitos de jamón y queso con manzana', 5, false,
      { jamon: 80, queso: 25, manzana: 1 },
      'Enrolla el queso en las tajadas de jamón y acompaña con la manzana.',
      'Cambia la manzana por pepino o zanahoria en bastones.'],
    ['m5', 'merienda', 'Tostadas con atún y tomate', 5, false,
      { pan: 2, atun: 80, tomate: 40, limon: 1 },
      'Mezcla el atún con tomate y limón y sirve sobre el pan.',
      'Agrega una cucharada de yogur griego para hacerlo cremoso.'],
    ['m6', 'merienda', 'Yogur griego con mora y chía', 3, false,
      { yogur: 200, mora: 100, chia: 10 },
      'Tritura la mora, mézclala con la chía y sirve con el yogur.',
      'Funciona igual con fresa o guayaba.'],
    ['m7', 'merienda', 'Guayaba con queso y vaso de leche', 3, false,
      { guayaba: 150, queso: 50, leche: 200 },
      'Corta la guayaba y el queso en cubos. Acompaña con la leche, fría o caliente.',
      'Cambia la leche por yogur griego.'],
    ['m8', 'merienda', 'Garbanzos crocantes con dip de yogur', 35, true,
      { garbanzo: 40, aceite: 3, yogur: 100 },
      'Seca los garbanzos ya cocidos y hornéalos con aceite y paprika 30 minutos a 200 °C. Sirve con yogur, limón y sal.',
      'Haz una tanda grande cuando cocines los garbanzos del almuerzo.'],

    // Cenas
    ['c1', 'cena', 'Wraps de pollo con aguacate y yogur', 15, true,
      { tortilla: 2, pollo: 140, lechuga: 40, tomate: 50, yogur: 40, aguacate: 30 },
      'Saltea el pollo en tiras. Arma los wraps con la verdura, el aguacate y el yogur como salsa.',
      'Con pollo del meal prep quedan en 5 minutos.'],
    ['c2', 'cena', 'Omelette de verduras y queso con arepa', 15, true,
      { huevo: 3, queso: 40, pimenton: 50, espinaca: 50, arepa: 1, aceite: 5 },
      'Saltea pimentón y espinaca, agrega los huevos y el queso, y tapa hasta que cuaje. Sirve con la arepa.',
      'Usa las verduras que te hayan quedado de la semana.'],
    ['c3', 'cena', 'Crema de zanahoria con pollo desmechado', 30, true,
      { zanahoria: 220, papa: 100, pollo: 150, leche: 100, cebolla: 30, queso: 20 },
      'Cocina zanahoria, papa, cebolla y pollo. Retira y desmecha el pollo, licúa el resto con la leche y sirve con el queso.',
      'Cambia la zanahoria por espinaca o brócoli.'],
    ['c4', 'cena', 'Ensalada tibia de atún, papa, huevo y habichuela', 25, true,
      { atun: 105, huevo: 1, papa: 180, habichuela: 80, tomate: 60, aceite: 2 },
      'Cocina papa, huevo y habichuela en la misma olla. Mezcla con atún, tomate y la vinagreta.',
      'Reemplaza el atún por pollo desmechado.'],
    ['c5', 'cena', 'Salteado de res con verduras y arroz', 20, true,
      { res: 150, brocoli: 100, pimenton: 60, zanahoria: 50, cebolla: 30, arroz: 45, aceite: 8 },
      'Corta la carne en tiras y séllala a fuego alto. Retira, saltea las verduras y une todo con el arroz ya cocido.',
      'Hazlo con pollo o cerdo.'],
    ['c6', 'cena', 'Sopa de pollo y verduras con arepa', 35, true,
      { pollo: 150, papa: 120, zanahoria: 60, arveja: 60, habichuela: 50, arepa: 1 },
      'Cocina el pollo con las verduras y cilantro. Desmecha y sirve con la arepa asada.',
      'Haz doble porción y congela sin la papa.'],
    ['c7', 'cena', 'Tacos de carne molida con aguacate', 15, true,
      { tortilla: 2, molida: 120, tomate: 60, lechuga: 40, aguacate: 30 },
      'Dora la carne con comino y ajo. Sirve en las tortillas calientes con tomate, lechuga y aguacate.',
      'Cambia la mitad de la carne por fríjoles.'],
    ['c8', 'cena', 'Arepa con huevos, jamón y ensalada fresca', 12, true,
      { arepa: 1, huevo: 3, jamon: 80, tomate: 80, cebolla: 20, pepino: 80, aceite: 3 },
      'Revuelve los huevos con el jamón picado y sírvelos sobre la arepa asada. Acompaña con la ensalada y su vinagreta.',
      'Cambia el jamón por pollo desmechado o una lata de atún.'],
    ['c9', 'cena', 'Cerdo asado con maduro y ensalada de repollo', 25, true,
      { cerdo: 170, platano: 100, repollo: 100, zanahoria: 40, aceite: 3 },
      'Asa el cerdo en medallones y el maduro en la misma sartén. Sirve con repollo y zanahoria aliñados con la vinagreta.',
      'Cambia el maduro por papa cocida.'],
    ['c10', 'cena', 'Tilapia con papa y verduras al vapor', 25, true,
      { tilapia: 200, papa: 180, habichuela: 100, zanahoria: 60, aceite: 10 },
      'Cocina las papas y pon encima las verduras al vapor. Sella la tilapia 3 a 4 minutos por lado.',
      'Cambia la tilapia por pechuga de pollo.'],
    ['c11', 'cena', 'Hamburguesa casera en pan integral', 15, true,
      { molida: 150, pan: 2, queso: 25, lechuga: 40, tomate: 60 },
      'Forma la carne con sal y pimienta, y cocínala 4 minutos por lado. Arma con queso, lechuga y tomate.',
      'Sírvela en plato, sin pan y con 150 g de papa criolla.'],
    ['c12', 'cena', 'Salteado de pollo con verduras y arroz', 20, true,
      { pollo: 160, brocoli: 100, pimenton: 60, zanahoria: 50, cebolla: 30, arroz: 45, aceite: 8 },
      'Corta el pollo en tiras y dóralo a fuego alto. Retira, saltea las verduras y une todo con el arroz ya cocido.',
      'Hazlo con tilapia en cubos, agregándola al final.'],
    ['c13', 'cena', 'Tacos de pescado con repollo y aguacate', 20, true,
      { tortilla: 2, tilapia: 180, repollo: 60, tomate: 40, yogur: 40, aguacate: 30, limon: 1, aceite: 5 },
      'Adoba la tilapia con comino, paprika y limón, séllala y desmenúzala. Sirve en las tortillas con repollo, aguacate y yogur.',
      'Con atún quedan listos en 5 minutos.'],
    ['c14', 'cena', 'Trucha con maduro y ensalada de repollo', 25, true,
      { trucha: 190, platano: 100, repollo: 100, zanahoria: 40, limon: 0.5, aceite: 2 },
      'Asa el maduro en tajadas y sella la trucha 4 minutos por el lado de la piel y 2 por el otro. Sirve con repollo y zanahoria aliñados con la vinagreta.',
      'Cambia la trucha por tilapia.']
  ];

  // Comodines: no necesitan estufa. Sirven para cualquier día del mismo bloque.
  const COMODINES = [
    ['kd1', 'desayuno', 'Licuado completo de avena, banano y maní', 5, false,
      { leche: 300, avena: 40, banano: 1, crema_mani: 15, yogur: 100 },
      'Licúa todo hasta que la avena quede bien fina.', 'Déjalo servido en un termo para llevar.'],
    ['kd2', 'desayuno', 'Sándwich frío de jamón y queso con manzana', 5, false,
      { pan: 2, jamon: 80, queso: 40, manzana: 1 },
      'Arma el sándwich y acompaña con la manzana.', 'Usa tortilla integral en vez de pan.'],
    ['kd3', 'desayuno', 'Tostadas de atún y aguacate con mandarina', 5, false,
      { pan: 2, atun: 100, aguacate: 50, mandarina: 1 },
      'Machaca el aguacate sobre el pan, cubre con el atún y ponle limón.', 'Cambia el atún por jamón de pavo.'],
    ['ka1', 'almuerzo', 'Bowl frío de garbanzos y atún', 10, false,
      { garbanzo_lata: 180, atun: 105, tomate: 100, pepino: 100, aguacate: 50 },
      'Enjuaga los garbanzos y mezcla todo con la vinagreta.', 'Usa fríjoles de lata.'],
    ['ka2', 'almuerzo', 'Wraps de jamón, fríjoles y queso', 10, false,
      { tortilla: 2, jamon: 120, frijol_lata: 120, queso: 30, lechuga: 40, tomate: 60 },
      'Machaca los fríjoles, úntalos en las tortillas y rellena con el resto.', 'Cambia el jamón por atún.'],
    ['ka3', 'almuerzo', 'Ensalada de pollo asado con maíz y pan', 10, false,
      { pollo_asado: 150, maiz: 80, lechuga: 80, tomate: 80, aguacate: 60, pan: 2 },
      'Compra pollo asado, quítale la piel, desmecha y mezcla con las verduras y la vinagreta.', 'Lo que sobre alcanza para la cena.'],
    ['km1', 'merienda', 'Yogur griego con maní', 2, false,
      { yogur: 200, mani: 20 }, 'Sirve y listo.', 'Agrega canela o fruta.'],
    ['km2', 'merienda', 'Tostada con queso y vaso de leche', 3, false,
      { leche: 250, pan: 1, queso: 30 }, 'Pon el queso sobre el pan y acompaña con la leche.', 'Hazla con café.'],
    ['km3', 'merienda', 'Pepino con atún al limón', 5, false,
      { atun: 105, pepino: 100, limon: 1, pan: 1 },
      'Corta el pepino en rodajas y sirve el atún encima con limón. Acompaña con el pan.', 'Cambia el pepino por zanahoria.'],
    ['kc1', 'cena', 'Sándwich de atún con aguacate', 8, false,
      { pan: 3, atun: 105, tomate: 60, lechuga: 40, aguacate: 40, yogur: 30 },
      'Mezcla el atún con el yogur y arma el sándwich con la verdura.', 'Hazlo con pollo asado.'],
    ['kc2', 'cena', 'Ensalada de pollo asado y garbanzos', 8, false,
      { pollo_asado: 120, garbanzo_lata: 120, tomate: 80, pepino: 100 },
      'Enjuaga los garbanzos y mézclalos con la verdura picada, el pollo desmechado y la vinagreta.', 'Cambia el pollo por atún.'],
    ['kc3', 'cena', 'Wraps de pollo asado con repollo', 8, false,
      { tortilla: 2, pollo_asado: 120, repollo: 60, zanahoria: 30, yogur: 40 },
      'Mezcla repollo, zanahoria y yogur. Rellena las tortillas con el pollo desmechado.', 'Úsalo con lo que sobró del almuerzo.']
  ];

  // Día → [desayuno, almuerzo, merienda, cena]
  // Pescado y pollo son la base. Res y cerdo aparecen una vez cada cuatro días (2, 6, 10 y 14).
  const DIAS = [
    ['d1', 'a16', 'm6', 'c1'],
    ['d2', 'a1', 'm2', 'c5'],
    ['d3', 'a3', 'm1', 'c3'],
    ['d5', 'a19', 'm7', 'c4'],
    ['d8', 'a17', 'm5', 'c2'],
    ['d6', 'a4', 'm4', 'c6'],
    ['d7', 'a7', 'm3', 'c13'],
    ['d4', 'a20', 'm6', 'c12'],
    ['d2', 'a9', 'm2', 'c10'],
    ['d10', 'a12', 'm1', 'c9'],
    ['d11', 'a10', 'm8', 'c2'],
    ['d3', 'a18', 'm7', 'c3'],
    ['d8', 'a13', 'm5', 'c8'],
    ['d6', 'a14', 'm4', 'c14'],
    ['d1', 'a15', 'm3', 'c12']
  ];

  // Días de la primera versión: permite actualizar el plan de quien ya lo tenía guardado
  // sin perder sus intercambios.
  const DIAS_V1 = [
    ['d1', 'a2', 'm6', 'c1'],
    ['d2', 'a1', 'm2', 'c5'],
    ['d3', 'a3', 'm1', 'c3'],
    ['d5', 'a5', 'm7', 'c4'],
    ['d8', 'a6', 'm5', 'c2'],
    ['d6', 'a4', 'm4', 'c6'],
    ['d7', 'a7', 'm3', 'c7'],
    ['d4', 'a8', 'm6', 'c10'],
    ['d2', 'a9', 'm2', 'c11'],
    ['d10', 'a12', 'm1', 'c9'],
    ['d9', 'a10', 'm8', 'c2'],
    ['d3', 'a11', 'm7', 'c3'],
    ['d8', 'a13', 'm5', 'c8'],
    ['d6', 'a14', 'm4', 'c4'],
    ['d1', 'a15', 'm3', 'c5']
  ];

  /*
   * SALSAS
   * Las cantidades son por tanda completa. alGusto son básicos que no se calculan.
   */
  const SALSAS = [
    { id: 's_bechamel', nombre: 'Bechamel clásica', min: 12, rinde: 5, porcion: '100 ml',
      ing: { leche: 500, harina: 30, mantequilla: 30 }, alGusto: 'Sal, pimienta y una pizca de nuez moscada',
      pasos: ['Derrite la mantequilla a fuego medio-bajo sin que se dore.', 'Agrega la harina y revuelve 2 minutos para quitarle el sabor a crudo.', 'Vierte la leche tibia de a poco, batiendo sin parar.', 'Cocina 6 a 8 minutos hasta que cubra la cuchara. Sazona al final.'],
      usos: 'Pasta con pollo, lasaña, pescado al horno, brócoli gratinado', guarda: 'Nevera: 3 días, con papel film tocando la superficie',
      tip: '¿Salió con grumos? Licúala 20 segundos. ¿Muy espesa? Agrega leche. ¿Muy líquida? Cocínala 3 minutos más. Con 60 g de queso se vuelve salsa de queso.' },
    { id: 's_bechamel_ligera', nombre: 'Bechamel ligera sin mantequilla', min: 8, rinde: 5, porcion: '100 ml',
      ing: { leche: 500, maicena: 25, queso: 30 }, alGusto: 'Sal, pimienta y nuez moscada',
      pasos: ['Disuelve la fécula en media taza de leche fría.', 'Calienta el resto de la leche sin que hierva.', 'Agrega la mezcla y bate 4 minutos hasta espesar.', 'Apaga y derrite el queso adentro.'],
      usos: 'Pollo al horno, pasta, crepes, verduras', guarda: 'Nevera: 3 días. No la congeles, se separa',
      tip: 'No lleva harina de trigo. Si necesitas evitar el gluten, revisa que el empaque de la fécula lo confirme.' },
    { id: 's_coco', nombre: 'Salsa de coco para pescado', min: 15, rinde: 5, porcion: '120 ml',
      ing: { leche_coco: 400, tomate: 150, pimenton: 100, cebolla: 80, aceite: 10 }, alGusto: 'Ajo, cilantro, color y sal',
      pasos: ['Sofríe cebolla, pimentón y ajo hasta que ablanden.', 'Agrega el tomate y cocina 4 minutos.', 'Vierte la leche de coco y cocina a fuego bajo 8 minutos.', 'Pon el pescado en la salsa los últimos minutos o sírvela por encima.'],
      usos: 'Tilapia, trucha, camarones, pollo', guarda: 'Nevera: 3 días. Congelador: 2 meses',
      tip: 'No dejes que hierva fuerte, para que el coco no se corte.' },
    { id: 's_limon', nombre: 'Salsa de limón y mantequilla', min: 6, rinde: 4, porcion: '2 cucharadas',
      ing: { mantequilla: 40, limon: 3, maicena: 3 }, alGusto: 'Ajo, perejil, sal, pimienta y media taza de caldo o agua',
      pasos: ['Dora el ajo 30 segundos en un poco de la mantequilla.', 'Agrega el caldo con la fécula ya disuelta y el jugo de limón.', 'Cuando espese, apaga y mezcla el resto de la mantequilla fría.', 'Termina con perejil picado.'],
      usos: 'Trucha, tilapia, pechuga a la plancha', guarda: 'Mejor recién hecha',
      tip: 'Hazla en la misma sartén del pescado o el pollo para aprovechar los jugos.' },
    { id: 's_champinon', nombre: 'Salsa de champiñones', min: 15, rinde: 4, porcion: '120 ml',
      ing: { champinon: 250, leche: 250, maicena: 12, cebolla: 60, aceite: 10 }, alGusto: 'Ajo, tomillo, sal y pimienta',
      pasos: ['Dora los champiñones a fuego alto sin revolver mucho.', 'Agrega cebolla y ajo y cocina 3 minutos.', 'Vierte la leche con la fécula disuelta.', 'Revuelve hasta que espese, unos 4 minutos.'],
      usos: 'Pechuga a la plancha, pasta, papa cocida', guarda: 'Nevera: 3 días',
      tip: 'Pon la sal al final: si salas antes, los champiñones sueltan agua y no doran.' },
    { id: 's_maracuya', nombre: 'Salsa de maracuyá', min: 10, rinde: 4, porcion: '3 cucharadas',
      ing: { maracuya: 150, miel: 25, maicena: 5 }, alGusto: 'Una pizca de sal y ají si te gusta',
      pasos: ['Licúa la pulpa apenas unos segundos y cuélala.', 'Caliéntala con la miel 5 minutos.', 'Agrega la fécula disuelta en agua fría y revuelve hasta que brille.'],
      usos: 'Tilapia, trucha, pollo, ensaladas', guarda: 'Nevera: 5 días',
      tip: 'Si licúas mucho, las semillas se parten y amargan la salsa.' },
    { id: 's_hogao', nombre: 'Hogao', min: 20, rinde: 6, porcion: '3 cucharadas',
      ing: { tomate: 400, cebolla_larga: 150, aceite: 20 }, alGusto: 'Ajo, comino, color y sal',
      pasos: ['Sofríe la cebolla larga picada 4 minutos a fuego bajo.', 'Agrega el tomate picado o rallado y las especias.', 'Cocina 15 minutos, revolviendo, hasta que espese.'],
      usos: 'Pollo sudado, lentejas, huevos, arepas', guarda: 'Nevera: 4 días. Congelador: 3 meses',
      tip: 'Congélalo en cubetas de hielo para tener porciones listas.' },
    { id: 's_tomate', nombre: 'Salsa de tomate casera', min: 30, rinde: 6, porcion: '120 ml',
      ing: { tomate: 800, cebolla: 80, zanahoria: 60, aceite: 15 }, alGusto: 'Ajo, orégano, laurel y sal',
      pasos: ['Sofríe cebolla, zanahoria rallada y ajo 5 minutos.', 'Agrega el tomate licuado y el laurel.', 'Cocina a fuego bajo 20 minutos.', 'Retira el laurel y licúa si la quieres lisa.'],
      usos: 'Pasta, albóndigas de pollo, pescado al horno', guarda: 'Nevera: 4 días. Congelador: 3 meses',
      tip: 'La zanahoria baja la acidez, no necesitas azúcar.' },
    { id: 's_yogur', nombre: 'Salsa de yogur, pepino y ajo', min: 5, rinde: 5, porcion: '4 cucharadas',
      ing: { yogur: 200, pepino: 80, limon: 1 }, alGusto: 'Ajo, cilantro o eneldo, sal y pimienta',
      pasos: ['Ralla el pepino y exprímelo para sacarle el agua.', 'Mézclalo con el yogur, el limón, el ajo y las hierbas.', 'Déjala 10 minutos en la nevera antes de servir.'],
      usos: 'Wraps, tacos de pescado, papa criolla, garbanzos', guarda: 'Nevera: 3 días',
      tip: 'Reemplaza la mayonesa y suma proteína.' },
    { id: 's_aguacate', nombre: 'Ají de aguacate', min: 8, rinde: 6, porcion: '4 cucharadas',
      ing: { aguacate: 200, tomate: 60, cebolla_larga: 30, limon: 2, huevo: 1 }, alGusto: 'Cilantro, ají y sal',
      pasos: ['Pica muy fino tomate, cebolla, cilantro, ají y el huevo ya cocido.', 'Machaca el aguacate con el limón y la sal.', 'Mezcla y agrega un chorrito de agua si la quieres más suelta.'],
      usos: 'Arepas, pollo asado, tacos, papa', guarda: 'Nevera: 1 día, bien tapado',
      tip: 'El limón frena la oxidación. Pon el papel film pegado a la salsa.' },
    { id: 's_chimichurri', nombre: 'Chimichurri', min: 8, rinde: 8, porcion: '1 cucharada',
      ing: { aceite: 80, limon: 1 }, alGusto: 'Un atado de perejil, 3 dientes de ajo, orégano, 2 cucharadas de vinagre, sal y ají seco',
      pasos: ['Pica el perejil y el ajo muy finos.', 'Mezcla con orégano, vinagre, limón y sal.', 'Agrega el aceite y deja reposar 20 minutos.'],
      usos: 'Pollo a la plancha, pescado, verduras asadas', guarda: 'Nevera: 3 días. Congelador: 2 meses',
      tip: 'Es casi todo aceite: mide la cucharada si estás contando calorías.' },
    { id: 's_mostaza', nombre: 'Salsa de mostaza y miel', min: 3, rinde: 4, porcion: '3 cucharadas',
      ing: { yogur: 100, mostaza: 40, miel: 20, limon: 1 }, alGusto: 'Sal y pimienta',
      pasos: ['Mezcla todo con un tenedor hasta que quede cremosa.', 'Prueba y ajusta con más limón o miel.'],
      usos: 'Pollo, ensaladas, sándwiches, wraps', guarda: 'Nevera: 4 días',
      tip: 'También sirve para adobar el pollo desde la noche anterior.' }
  ];

  // VINAGRETAS: mismo formato de las salsas. Cada porción son unas 2 cucharadas.
  const VINAGRETAS = [
    { id: 'v_limon', nombre: 'Vinagreta de limón y cilantro', min: 5, rinde: 4, porcion: '2 cucharadas',
      ing: { aceite: 30, limon: 2 }, alGusto: 'Cilantro picado, medio diente de ajo, sal y pimienta',
      pasos: ['Exprime los limones y mezcla el jugo con la sal y el ajo rallado.', 'Agrega el aceite en hilo mientras bates con un tenedor.', 'Termina con el cilantro picado.'],
      usos: 'Repollo con zanahoria, bowls de atún, garbanzos, pescado', guarda: 'Nevera: 3 días',
      tip: 'Pon el cilantro al momento de servir para que no se oscurezca.' },
    { id: 'v_mostaza', nombre: 'Vinagreta de mostaza y miel', min: 3, rinde: 4, porcion: '2 cucharadas',
      ing: { aceite: 25, vinagre: 20, mostaza: 20, miel: 10 }, alGusto: 'Sal y pimienta',
      pasos: ['Pon todo en un frasco con tapa.', 'Agita 20 segundos hasta que se vea cremosa.', 'Prueba y ajusta la sal.'],
      usos: 'Lechuga y tomate, papa cocida, pollo a la plancha', guarda: 'Nevera: 7 días',
      tip: 'La mostaza ayuda a que el aceite y el vinagre no se separen.' },
    { id: 'v_maracuya', nombre: 'Vinagreta de maracuyá', min: 5, rinde: 4, porcion: '2 cucharadas',
      ing: { maracuya: 80, aceite: 20, miel: 10 }, alGusto: 'Sal, pimienta y una pizca de ají',
      pasos: ['Cuela la pulpa para retirar las semillas.', 'Mézclala con la miel y la sal.', 'Agrega el aceite batiendo hasta que espese un poco.'],
      usos: 'Repollo, espinaca, trucha, cerdo asado', guarda: 'Nevera: 4 días',
      tip: 'Guarda unas semillas para decorar.' },
    { id: 'v_italiana', nombre: 'Vinagreta italiana de orégano', min: 5, rinde: 4, porcion: '2 cucharadas',
      ing: { aceite: 30, vinagre: 30 }, alGusto: 'Orégano, medio diente de ajo, sal y pimienta',
      pasos: ['Disuelve la sal en el vinagre.', 'Agrega ajo rallado y orégano.', 'Bate con el aceite y deja reposar 10 minutos.'],
      usos: 'Lechuga, tomate y pepino, garbanzos, pasta fría', guarda: 'Nevera: 3 días. Sin ajo fresco, 7 días',
      tip: 'Si tienes aceite de oliva, aquí es donde más se nota.' },
    { id: 'v_yogur', nombre: 'Vinagreta cremosa de yogur', min: 5, rinde: 4, porcion: '2 cucharadas',
      ing: { yogur: 100, limon: 1, aceite: 10 }, alGusto: 'Ajo, cilantro o eneldo, sal y pimienta',
      pasos: ['Mezcla el yogur con el limón y el ajo rallado.', 'Agrega el aceite y las hierbas.', 'Aligérala con una cucharada de agua si queda espesa.'],
      usos: 'Tomate y pepino, repollo, pollo apanado, papa', guarda: 'Nevera: 3 días',
      tip: 'Es la más baja en calorías y suma algo de proteína.' },
    { id: 'v_balsamica', nombre: 'Vinagreta balsámica', min: 3, rinde: 4, porcion: '2 cucharadas',
      ing: { aceite: 30, balsamico: 30, mostaza: 8 }, alGusto: 'Sal y pimienta',
      pasos: ['Mezcla el balsámico con la mostaza y la sal.', 'Agrega el aceite en hilo mientras bates.'],
      usos: 'Espinaca con fresas y queso, tomate, verduras asadas', guarda: 'Nevera: 7 días',
      tip: 'Agítala antes de servir, es normal que se separe.' },
    { id: 'v_mani', nombre: 'Vinagreta de maní y limón', min: 5, rinde: 4, porcion: '2 cucharadas',
      ing: { crema_mani: 30, limon: 2, aceite: 5, miel: 8 }, alGusto: 'Un chorrito de salsa de soya, jengibre y agua tibia',
      pasos: ['Mezcla la mantequilla de maní con dos cucharadas de agua tibia.', 'Agrega limón, miel, soya y jengibre.', 'Termina con el aceite y más agua hasta que quede fluida.'],
      usos: 'Repollo con zanahoria, pepino, wraps de pollo', guarda: 'Nevera: 5 días',
      tip: 'No la uses si alguien en la mesa es alérgico al maní.' },
    { id: 'v_mandarina', nombre: 'Vinagreta de mandarina y jengibre', min: 5, rinde: 4, porcion: '2 cucharadas',
      ing: { mandarina: 1, aceite: 20, vinagre: 10, mostaza: 8 }, alGusto: 'Jengibre rallado, sal y pimienta',
      pasos: ['Exprime la mandarina y cuela el jugo.', 'Mézclalo con vinagre, mostaza y jengibre.', 'Bate con el aceite.'],
      usos: 'Espinaca, zanahoria, pollo y pescado', guarda: 'Nevera: 3 días',
      tip: 'También funciona con naranja.' }
  ];

  // Comida → vinagreta de su ensalada. Una porción se suma a los ingredientes y macros de la comida.
  const VINAGRETA_DE = {
    a1: 'v_mostaza', a3: 'v_limon', a12: 'v_limon', a13: 'v_italiana',
    c4: 'v_mostaza', c8: 'v_yogur', c9: 'v_maracuya', c14: 'v_maracuya',
    ka1: 'v_limon', ka3: 'v_mostaza', kc2: 'v_italiana', p5: 'v_yogur'
  };

  /*
   * RECETAS DE POLLO
   * Cantidades por porción. También quedan disponibles al intercambiar comidas del plan.
   * [id, bloque, nombre, minutos, ingredientes, al gusto, pasos, consejo]
   */
  const POLLO = [
    ['p1', 'almuerzo', 'Pollo al curry con leche de coco y arroz', 30,
      { pollo: 170, leche_coco: 80, arroz: 55, cebolla: 40, pimenton: 50, zanahoria: 40, aceite: 4 }, 'Curry en polvo, ajo, jengibre, cilantro y sal',
      ['Pon a cocinar el arroz.', 'Dora el pollo en cubos 5 minutos y resérvalo.', 'Sofríe cebolla, pimentón, zanahoria y ajo. Agrega el curry y tuéstalo 1 minuto.', 'Vierte la leche de coco con un chorro de agua, regresa el pollo y cocina 10 minutos a fuego bajo.'],
      'Queda mejor al día siguiente. Haz doble tanda.'],
    ['p2', 'almuerzo', 'Pollo en salsa de champiñones con papa', 30,
      { pollo: 180, champinon: 80, leche: 100, maicena: 4, papa: 200, cebolla: 30, aceite: 6 }, 'Ajo, tomillo, sal y pimienta',
      ['Cocina la papa en trozos hasta que esté blanda.', 'Sella la pechuga 5 minutos por lado y resérvala.', 'En la misma sartén dora los champiñones con cebolla y ajo.', 'Agrega la leche con la fécula disuelta, regresa el pollo y cocina 5 minutos hasta espesar.'],
      'Usa arroz en vez de papa si ya tienes cocido.'],
    ['p3', 'almuerzo', 'Pollo al horno con limón, ajo y papa criolla', 40,
      { pollo: 180, papa_criolla: 220, habichuela: 100, limon: 1, aceite: 10 }, 'Ajo, romero o tomillo, paprika, sal y pimienta',
      ['Precalienta el horno a 200 °C. Adoba el pollo con limón, ajo y especias.', 'Hornea las papas criollas con la mitad del aceite 15 minutos.', 'Agrega el pollo y las habichuelas con el resto del aceite.', 'Hornea 18 a 22 minutos más y deja reposar 5 antes de cortar.'],
      'En airfryer, el pollo tarda unos 15 minutos a 190 °C.'],
    ['p4', 'almuerzo', 'Pollo a la mostaza y miel con arroz y brócoli', 25,
      { pollo: 180, mostaza: 15, miel: 12, arroz: 60, brocoli: 130, aceite: 6 }, 'Ajo, sal y pimienta',
      ['Mezcla mostaza, miel, ajo y dos cucharadas de agua.', 'Dora el pollo en tiras 6 minutos a fuego medio-alto.', 'Baja el fuego, agrega la salsa y cocina 3 minutos hasta que brille.', 'Sirve con arroz y brócoli al vapor.'],
      'Agrega la salsa al final: la miel se quema rápido.'],
    ['p5', 'almuerzo', 'Pechuga apanada en avena con papa y ensalada', 35,
      { pollo: 170, huevo: 0.5, avena: 35, papa: 150, repollo: 100, zanahoria: 40, aceite: 6 }, 'Ajo en polvo, paprika, sal y pimienta',
      ['Tritura un poco la avena y mézclala con las especias.', 'Pasa la pechuga delgada por huevo batido y luego por la avena.', 'Rocía con el aceite y hornea 20 minutos a 200 °C, dándole la vuelta a la mitad.', 'Sirve con papa cocida y ensalada de repollo y zanahoria con la vinagreta.'],
      'Congela pechugas ya apanadas, separadas con papel.'],
    ['p6', 'almuerzo', 'Pastel de papa y pollo con bechamel', 50,
      { pollo: 170, papa: 220, leche: 120, harina: 8, mantequilla: 8, queso: 15, cebolla: 30 }, 'Ajo, nuez moscada, sal y pimienta',
      ['Cocina y desmecha el pollo. Cocina la papa en rodajas 8 minutos.', 'Prepara la bechamel con mantequilla, harina y leche (mira Salsas).', 'Sofríe la cebolla y mézclala con el pollo y media bechamel.', 'Arma capas de papa y pollo, cubre con el resto y el queso, y hornea 20 minutos a 200 °C.'],
      'Buena opción para usar pollo que sobró.'],
    ['p7', 'almuerzo', 'Albóndigas de pollo en salsa de tomate con pasta', 35,
      { pollo: 170, avena: 15, tomate: 150, cebolla: 30, pasta: 60, aceite: 6 }, 'Ajo, orégano, sal y pimienta',
      ['Muele o pica muy fino el pollo. Mézclalo con la avena y el adobo.', 'Forma albóndigas con las manos húmedas y dóralas.', 'Licúa el tomate con cebolla y ajo, viértelo encima y cocina 15 minutos tapado.', 'Sirve sobre la pasta.'],
      'Pide en la carnicería que te muelan la pechuga.'],
    ['p8', 'almuerzo', 'Sancocho de pollo', 55,
      { pollo: 180, papa: 120, yuca: 80, platano: 60, maiz: 40, cebolla_larga: 20, aguacate: 30 }, 'Ajo, cilantro, comino y sal',
      ['Pon el pollo con cebolla larga, ajo y agua. Agrega el plátano verde en trozos.', 'A los 15 minutos suma la yuca.', 'A los 25 minutos agrega papa y maíz, y cocina 20 minutos más.', 'Termina con cilantro y sirve con aguacate.'],
      'Con muslo o pernil queda con más sabor, pero también con más grasa.'],
    ['p9', 'cena', 'Fajitas de pollo con pimentón y cebolla', 20,
      { pollo: 160, tortilla: 2, pimenton: 80, cebolla: 50, aguacate: 30, limon: 1, aceite: 5 }, 'Comino, paprika, ajo, cilantro y sal',
      ['Adoba el pollo en tiras con limón y especias.', 'Dóralo a fuego alto 5 minutos y resérvalo.', 'Saltea pimentón y cebolla 4 minutos, que queden firmes.', 'Une todo y sirve en las tortillas calientes con aguacate.'],
      'Sin tortillas, sírvelo sobre arroz.'],
    ['p10', 'cena', 'Arroz salteado con pollo y huevo', 15,
      { pollo: 140, arroz: 50, huevo: 1, zanahoria: 40, arveja: 40, cebolla_larga: 20, aceite: 5 }, 'Salsa de soya, ajo y jengibre',
      ['Usa arroz ya cocido y frío.', 'Dora el pollo en cubos pequeños y resérvalo.', 'Saltea las verduras, hazlas a un lado y revuelve el huevo.', 'Agrega arroz, pollo y un chorrito de soya, y saltea 3 minutos a fuego alto.'],
      'El arroz del día anterior queda más suelto.'],
    ['p11', 'cena', 'Hamburguesa de pollo en pan integral', 20,
      { pollo: 160, avena: 15, pan: 2, lechuga: 40, tomate: 60, yogur: 30, aceite: 5 }, 'Ajo, cebolla en polvo, sal y pimienta',
      ['Muele el pollo y mézclalo con la avena y el adobo.', 'Forma la hamburguesa y enfríala 10 minutos si está muy blanda.', 'Cocínala 5 minutos por lado a fuego medio.', 'Arma con lechuga, tomate y yogur con limón.'],
      'Haz varias y congélalas crudas, separadas con papel.'],
    ['p12', 'cena', 'Ensalada César ligera con pollo', 20,
      { pollo: 170, lechuga: 120, pan: 1, yogur: 50, queso: 20, mostaza: 5, limon: 1, aceite: 6 }, 'Ajo, sal y pimienta',
      ['Cocina la pechuga a la plancha, déjala reposar y córtala.', 'Tuesta el pan en cubos.', 'Mezcla yogur, mostaza, limón, ajo y aceite para el aderezo.', 'Une lechuga y aderezo, y termina con pollo, pan y queso.'],
      'Con pollo ya cocido la tienes en 5 minutos.']
  ];

  // Extras frecuentes fuera del plan (una porción cada uno)
  const EXTRAS = [
    { id: 'cafe_leche', nombre: 'Café con leche (200 ml, 1 cdta de azúcar)', n: [87, 4.8, 2.7, 11.5, 0] },
    { id: 'tinto', nombre: 'Tinto sin azúcar', n: [2, 0.2, 0, 0, 0] },
    { id: 'aguapanela', nombre: 'Aguapanela (vaso de 250 ml)', n: [95, 0, 0, 24, 0] },
    { id: 'chocolate', nombre: 'Chocolate con leche (taza)', n: [190, 7, 7, 25, 1] },
    { id: 'banano', nombre: 'Banano', n: [89, 1.1, 0.3, 23, 2.6] },
    { id: 'manzana', nombre: 'Manzana', n: [78, 0.4, 0.3, 20.7, 3.6] },
    { id: 'mandarina', nombre: 'Mandarina', n: [48, 0.7, 0.3, 12, 1.6] },
    { id: 'mani', nombre: 'Porción de maní (30 g)', n: [177, 7.5, 14.7, 5.7, 2.4] },
    { id: 'huevo', nombre: 'Huevo cocido', n: [72, 6.3, 4.8, 0.4, 0] },
    { id: 'proteina', nombre: 'Proteína en polvo (1 medida, 30 g)', n: [120, 24, 1.5, 3, 0.5] },
    { id: 'arepa', nombre: 'Arepa de maíz mediana', n: [165, 3.5, 1, 36, 2.5] },
    { id: 'pandebono', nombre: 'Pandebono mediano (60 g)', n: [190, 6, 8, 23, 0.8] },
    { id: 'empanada', nombre: 'Empanada frita mediana', n: [250, 8, 13, 26, 2] },
    { id: 'galletas', nombre: 'Paquete de galletas dulces (40 g)', n: [190, 2.5, 8, 28, 1] },
    { id: 'gaseosa', nombre: 'Gaseosa (400 ml)', n: [168, 0, 0, 42, 0] },
    { id: 'cerveza', nombre: 'Cerveza (330 ml)', n: [140, 1.2, 0, 11, 0] }
  ];

  // Ítems que no dependen de los gramos del plan. porPersona multiplica la cantidad.
  const FIJOS = [
    { id: 'f_ajo', nombre: 'Ajo', tienda: 'plaza', cant: 2, und: 'cabezas' },
    { id: 'f_cilantro', nombre: 'Cilantro (y guascas para el ajiaco)', tienda: 'plaza', cant: 1, und: 'atado' },
    { id: 'f_sal', nombre: 'Sal', tienda: 'd1', cant: 1, und: 'bolsa', despensa: true },
    { id: 'f_especias', nombre: 'Comino, pimienta, color y paprika', tienda: 'd1', cant: 1, und: 'juego', despensa: true },
    { id: 'f_cafe', nombre: 'Café', tienda: 'd1', cant: 1, und: 'bolsa', despensa: true },
    { id: 'f_canela', nombre: 'Canela en polvo', tienda: 'ara', cant: 1, und: 'frasco', despensa: true },
    { id: 'f_cont', nombre: 'Contenedores herméticos para porciones', tienda: 'dollarcity', cant: 5, und: 'und', porPersona: true, unaVez: true },
    { id: 'f_frascos', nombre: 'Frascos con tapa para avena de nevera', tienda: 'dollarcity', cant: 2, und: 'und', porPersona: true, unaVez: true },
    { id: 'f_medidores', nombre: 'Juego de tazas y cucharas medidoras', tienda: 'dollarcity', cant: 1, und: 'juego', unaVez: true },
    { id: 'f_bascula', nombre: 'Báscula de cocina', tienda: 'dollarcity', cant: 1, und: 'und', unaVez: true },
    { id: 'f_bolsas', nombre: 'Bolsas resellables para congelar', tienda: 'dollarcity', cant: 1, und: 'paquete' },
    { id: 'f_etiquetas', nombre: 'Cinta o etiquetas y marcador', tienda: 'dollarcity', cant: 1, und: 'juego', unaVez: true }
  ];

  // Productos que se conservan meses: si sobra bastante, la lista los separa como despensa.
  const DESPENSA = ['arroz', 'lenteja', 'frijol', 'garbanzo', 'pasta', 'avena', 'mani', 'aceite', 'harina', 'maicena', 'mantequilla', 'mostaza', 'miel', 'vinagre', 'balsamico', 'chia', 'crema_mani'];

  function sumarNutrientes(ingredientes) {
    const total = [0, 0, 0, 0, 0];
    Object.keys(ingredientes).forEach(function (id) {
      const ing = INGREDIENTES[id];
      if (!ing) throw new Error('Ingrediente desconocido: ' + id);
      const factor = ing.u === 'und' ? ingredientes[id] : ingredientes[id] / 100;
      ing.n.forEach(function (valor, i) { total[i] += valor * factor; });
    });
    return { kcal: Math.round(total[0]), p: r1(total[1]), g: r1(total[2]), c: r1(total[3]), f: r1(total[4]) };
  }

  function r1(x) { return Math.round(x * 10) / 10; }

  // Agrega los macros de una porción a una receta definida por tanda.
  function porPorcion(s) {
    const t = sumarNutrientes(s.ing);
    const nutri = { kcal: Math.round(t.kcal / s.rinde), p: r1(t.p / s.rinde), g: r1(t.g / s.rinde), c: r1(t.c / s.rinde), f: r1(t.f / s.rinde) };
    return Object.assign({ nutri: nutri }, s);
  }

  function porBloque(fila) {
    return { desayuno: fila[0], almuerzo: fila[1], merienda: fila[2], cena: fila[3] };
  }

  const COMIDAS = {};
  function registrar(filas, comodin) {
    filas.forEach(function (f) {
      const bloque = BLOQUES.find(function (b) { return b.id === f[1]; });
      const vin = VINAGRETAS.find(function (v) { return v.id === VINAGRETA_DE[f[0]]; });
      const ing = Object.assign({}, f[5]);
      if (vin) Object.keys(vin.ing).forEach(function (id) { ing[id] = (ing[id] || 0) + vin.ing[id] / vin.rinde; });
      const nutri = sumarNutrientes(ing);
      COMIDAS[f[0]] = {
        id: f[0], bloque: f[1], nombre: f[2], min: f[3], cocina: f[4],
        ingredientes: ing, vinagreta: vin ? vin.id : null, prep: f[6], cambio: f[7], comodin: comodin,
        nutri: nutri, // { kcal, p, g, c, f } por porción 1x
        altaProteina: nutri.p >= bloque.altaProteina,
        rapida: f[3] <= 15,
        carneRoja: ['res', 'molida', 'cerdo'].some(function (x) { return x in f[5]; }),
        pescadoPollo: ['pollo', 'pollo_asado', 'tilapia', 'trucha', 'atun'].some(function (x) { return x in f[5]; })
      };
    });
  }
  registrar(PLAN, false);
  registrar(COMODINES, true);
  registrar(POLLO.map(function (r) { return [r[0], r[1], r[2], r[3], true, r[4], r[6].join(' '), r[7]]; }), false);

  window.PLAN15D = {
    TIENDAS: TIENDAS,
    BLOQUES: BLOQUES,
    INGREDIENTES: INGREDIENTES,
    COMIDAS: COMIDAS,
    INICIO: [2027, 1, 1], // fecha del Día 1: año, mes, día
    DESPENSA: DESPENSA,
    VERSION_PLAN: 2,
    DIAS: DIAS.map(porBloque),
    DIAS_V1: DIAS_V1.map(porBloque),
    POLLO: POLLO.map(function (r) { return { id: r[0], alGusto: r[5], pasos: r[6], tip: r[7] }; }),
    SALSAS: SALSAS.map(porPorcion),
    VINAGRETAS: VINAGRETAS.map(porPorcion),
    EXTRAS: EXTRAS.map(function (e) {
      return { id: e.id, nombre: e.nombre, nutri: { kcal: e.n[0], p: e.n[1], g: e.n[2], c: e.n[3], f: e.n[4] } };
    }),
    FIJOS: FIJOS,
    METAS: { kcal: 2000, p: 130, g: 70, c: 210, f: 28 }
  };
})();
