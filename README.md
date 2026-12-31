# Aventura de almas

Juego de estrategia por turnos tipo Civ, pensado para **celular** y para jugar con amigos durante días (hasta 10 jugadores, con bots para completar la sala).

Sin dependencias: solo Node.js 18+ (`npm start`). El cliente es una página web que se abre desde el navegador del celular.

## Cómo se juega

- Cada jugador empieza con **una capital y 4 unidades idénticas** (sin armas ni armadura, 1 punto de habilidad).
- Los turnos son **simultáneos**: todos mueven a la vez. El turno termina cuando todos los humanos pulsan **Fin de turno** o cuando se acaba el tiempo (configurable de 3 min a 24 h).
- **Mundo vivo**: aparecen criaturas con el tiempo (ciervos, jabalíes, lobos, osos, goblins, esqueletos, orcos, trolls) que **suben de nivel** cada 10 turnos, y **jefes** (Rey Lobo, Liche, Dragón de Ceniza) que dan almas y acero. Cuanto más lejos de tu capital, más peligro.
- **Botín**: cada criatura suelta cuero, hueso, hierro, acero y (las fuertes) **almas**. El botín va a la **mochila de la unidad** que la derrota (45 de peso).
- **Ciudades**: junto a una ciudad tuya (casilla adyacente) la unidad deposita el botín, toma materiales, se equipa y se cura. En la ciudad se **forja** el equipo (hasta 4 objetos por turno) y se **reclutan** más unidades (hasta 14). Las aldeas sin dueño se conquistan entrando en ellas.
- **Subir de nivel** (+1 punto por nivel, hasta nivel 20), cada punto a elegir:

  | Habilidad | Efecto |
  |---|---|
  | Daño | +2 de daño |
  | Salud | +6 de salud máxima |
  | Movilidad | +1 casilla (máx. 2 puntos) |
  | Médico | cura a aliados adyacentes 4% de su salud por punto, al inicio del turno |
  | Doble ataque | 2 ataques por turno (el 2.º al 60%). Solo 1 punto |
  | Defensa | +2 de defensa |
  | General | aliados a 1 casilla ganan +2% de salud y defensa por punto, y +1% a 2 casillas |

- **Armas**: daga (ignora 25% defensa, +1 mov.), espada, arco (alcance 3), arco largo (alcance 5, no dispara a adyacentes), ballesta (alcance 4, ignora 40% defensa, un disparo por turno), escudo (solo con armas de una mano).
- **Armaduras**: casco, guantes, hombreras, pechera, pantalones, botas.
- **Materiales → calidad**: Hueso/Cuero → Hierro → Acero → **Alma** (cada escalón multiplica el daño/defensa).
- Niebla de guerra: solo ves lo que tus unidades y ciudades alcanzan a ver.
- Ganas siendo el último en pie, o por puntos si pusiste límite de turnos.

## v1.89.1 — Duelo cooperativo: el segundo jugador veía pocos enemigos

El servidor enviaba la ficha de cada enemigo nuevo solo al primer jugador de la sala; los demás recibían su posición pero no su aspecto, y el cliente no dibujaba esos enemigos (aunque sí podían golpearlos y recibir daño). Ahora cada jugador lleva su propia cuenta de enemigos conocidos. `test/features64.js` comprueba que A, B y C reciben los datos de todos los enemigos que ven. Archivos: `duelo-rooms.js` (raíz) y los de `public` (solo cambia la versión).

## v1.90.0 — Modo Civilización

Modo nuevo, más sencillo, tipo Civilization con las reglas de este mundo. Se elige en el lobby (modo rápido 🗿 «Civilización» o ajuste «Modo de juego»).

- **Edad de Piedra → Edad Media**: 4 eras y 20 tecnologías. Con 4 tecnologías de una era pasas a la siguiente. Botón 🔬 **Investigar** en la esquina (con «!» cuando no investigas nada). La ciencia sale de las ciudades (2 por ciudad, +2 la capital, más lo que den las tecnologías) y se guarda si no eliges nada.
- **Sin inventario ni equipo**: el arma (piedra → bronce → hierro → acero) y la armadura (pieles → escudos → cota → placas) son de toda la civilización y mejoran a todas las unidades a la vez. Las unidades llevan su tipo de arma (garrotero, lancero, cazador, espadachín, arquero, guerrero, ballestero, alabardero, arquero largo, esgrimista); cada tipo se desbloquea investigando.
- **Colonos**: se reclutan en una ciudad (máx. 3 a la vez) y fundan ciudades nuevas a 4+ casillas de cualquier otra (máx. 12 ciudades). Las ciudades producen materiales (cuero, hueso, hierro) como siempre; reclutar y construir usan ese almacén. Cada unidad que tienes encarece un 3 % las nuevas.
- **Construcciones** por era: murallas y atalayas (bronce), cuarteles y herrerías (hierro).
- **Máximo 100 unidades**, sin monstruos, mazmorras, tesoros, clima, noche, protagonista, clases, tumbas ni crías.
- **Victorias**: 🕊️ diplomática (todas las civilizaciones vivas aliadas 5 turnos seguidos, ganan juntas; si se rompe la alianza la cuenta vuelve a empezar) o ⚔️ dominación total (último en pie).
- **Bots**: investigan solos, reclutan lo mejor que pueden pagar, fundan ciudades y construyen.
- Archivos: `shared.js` (`S.CIV`), `engine.js`, `public/index.html`; no hay archivos nuevos en la raíz. Prueba: `test/features68.js`.

## v3.39.1 — Coliseo clásico más parejo y listo para la clasificatoria
- **En la clasificatoria**, el Coliseo clásico ahora dura **6 torneos, uno al día** (6 días en total). Antes, con turnos de 6 horas, habría durado unos 20 días.
- **Menos bola de nieve:** antes quien ganaba el primer torneo solía ganarlos casi todos. Ahora los últimos puestos reciben más materiales y experiencia que el campeón (la gloria sigue premiando al que gana), y las carreras quedan más disputadas.
- En las partidas normales del Coliseo no cambia nada de duración: siguen siendo 8 torneos, uno cada 10 turnos.

## v3.39.0 — Más clases, armas y accesorios
- **Seis clases nuevas**, disponibles en todos los modos, cada una con dos especializaciones: 🏟️ **Gladiador** (Mirmillón, Retiario), 🌿 **Druida** (Señor del bosque, Invocatormentas), 🥷 **Ninja** (Shinobi, Maestro del ninjutsu), 🕯️ **Brujo** (Pactante, Ritualista), 🐴 **Caballero** (Jinete, Guardia real) y 👹 **Cazamonstruos** (Cazadragones, Exterminador).
- **Cinco armas nuevas:** 🌙 Cimitarra (pega más a enemigos heridos), 🐾 Garras (muy rápidas), ⛏️ Pico de guerra (perfora armaduras), ⛓️ Mangual (puede aturdir) y ✴️ Shuriken (se lanza de lejos, dos veces por turno).
- **Tierras Rotas y Coliseo: el combate en vivo ahora entiende más efectos.** Antes algunas clases tenían bonos que ahí no se notaban. Ahora funcionan: ignorar defensa, veneno, quemadura, hielo que ralentiza, y las auras de los aliados cercanos. Las armas que perforan (daga, katana, ballesta, bastones…) también ignoran defensa en tiempo real.
- **Accesorios nuevos y un tercer espacio:** además del anillo y el amuleto, ahora llevas un 🧿 **talismán**. Hay 14 accesorios más (puntería, ferocidad, ceniza, escarcha, víbora, sombra, estandarte…) y caen de criaturas y jefes.
- Las armas nuevas también se pueden forjar en el modo por turnos.

## v3.38.0 — Ciudades jugables y reclamación por asedio

- 🏰 Las ciudades del mapa ahora son pueblos amurallados de verdad: muralla, plaza con pozo, iglesia, herrería, mercado, posada y casas con interior, igual que el pueblo inicial. Son 52 ciudades más el pueblo inicial (34 capitales), repartidas por todo el mundo y con su nombre encima.
- Dentro de cada ciudad estás a salvo: las criaturas no entran y no hay PvP. Puedes comprar, vender, forjar, comer, recoger misiones y hacer todo lo que hacías en el pueblo inicial.
- ⚔️ **Reclamar una ciudad**: el líder del gremio va a la plaza con al menos 2 miembros y pulsa «Reclamar» en la pestaña del gremio (cuesta 300 💰, 900 en las capitales). Vienen 3 oleadas de criaturas y al final un capitán. Si el gremio las vence, la ciudad es suya.
- Si el gremio pierde (todos caen, se van o se acaba el tiempo), las criaturas se retiran y hay que esperar 15 minutos para volver a intentarlo.
- Una ciudad con dueño muestra la etiqueta del gremio [TAG] en dorado. Otro gremio puede atacarla, pero con oleadas más duras.
- 💰 Las ciudades pagan: cada 5 minutos, los miembros conectados del gremio reciben oro por cada ciudad que tengan (más por las capitales).
- Si ningún miembro pisa la ciudad en 10 días, queda sin dueño. El pueblo inicial no se puede reclamar.
- Durante un asedio sale un aviso arriba con el tiempo que queda.

## v3.37.0 — Tierras Rotas ahora es el mundo de Dhroilith

- 🗺️ El mundo de Tierras Rotas sale de tu mapa de Azgaar (Dhroilith), reducido a unos 9000 × 9000 pasos: casi 14 veces más grande que antes.
- 🌊 El mar y los lagos son de verdad: no se pueden cruzar a pie, y ninguna criatura, recurso o guarida aparece en el agua.
- 🌍 Los biomas siguen el mapa: desierto, tierras nevadas, pantano y montañas de ceniza están donde los pusiste. Hay praderas y bosques en el resto.
- 🏰 Las 201 capitales y ciudades más grandes ya aparecen con su nombre en el mapa y en el minimapa. Por ahora solo el pueblo inicial (la capital Myrkridhor) es una ciudad jugable; las demás vienen en la siguiente versión.
- ☠️ El peligro sigue creciendo con la distancia al pueblo inicial: pradera cerca, bosque más lejos y PvP en el territorio lejano. Los niveles de las criaturas suben más despacio porque todo es más grande.
- Hay más recursos repartidos por el mundo (unos 4000), y las guaridas y los jefes mundiales están lejos, en tierra firme.
- ⚠️ Al ser un mundo nuevo, las construcciones y tumbas del mundo anterior no se conservan. Se mantienen los héroes, el cementerio, los gremios, el mercado y todo lo de tu cuenta.

## v3.36.0 — Asedios: tus construcciones ahora corren riesgo

- Las paredes, puertas y ventanas tienen vida. Una pared de madera aguanta poco.
- ⬆️ **Mejorar**: con la herramienta nueva puedes subir una pieza a piedra (6 piedra y 2 madera) y luego a hierro (5 hierro y 4 piedra). Aguantan 160 y 320 de daño.
- 🔧 Si una pieza está dañada, la misma herramienta la repara por 1 madera y 1 piedra.
- Durante la Luna de sangre, la Invasión y el Titán, las criaturas que persiguen a jugadores cerca de una base golpean las paredes hasta derribarlas. Fuera de esos eventos no pasa nada.
- Las paredes dañadas se ven agrietadas, y las de piedra y hierro tienen su propio color.
- En un territorio de gremio, cualquier miembro puede reparar y mejorar.

## v3.35.0 — Bases de gremio en Tierras Rotas

- 🚩 **Bandera de gremio**: el líder la coloca (40 madera, 20 piedra, 10 hierro) y marca un territorio de 17×17 casillas. Cada gremio tiene una sola bandera.
- Dentro del territorio solo construye tu gremio: los demás jugadores no pueden poner nada.
- Las piezas de los miembros dentro del territorio se comparten: puertas con candado y cofres los abren todos los del gremio.
- Cada quien recoge sus piezas; el líder puede recoger cualquiera del territorio.
- Si alguien sale del gremio, sus piezas dejan de ser compartidas. Si recoges la bandera, el territorio queda libre.
- No se puede poner la bandera si hay construcciones de otros jugadores dentro, ni cerca de la bandera de otro gremio.

## v3.34.0 — Construir es más cómodo y la casa sirve de algo
- **Construcción por área:** en el modo construir, elige suelo, pared, techo o recoger y toca el botón 📐. Luego toca dos esquinas y se coloca todo de una vez: el suelo y el techo rellenan el rectángulo, y la pared hace solo el borde de la habitación. Puedes llegar hasta 15×15 casillas y verás cuántas casillas y cuánto material se usa. Si te faltan materiales, se detiene al llegar al límite.
- **🛏️ Cama:** va sobre tu suelo. Tócala para dormir: te curas por completo (si no hay criaturas cerca). La cama donde duermes es donde apareces al entrar al juego.
- **⚒️ Forja propia:** fabrica equipo junto a ella, sin ir al pueblo.
- **🥬 Huerto:** crece 1 baya cada 4 minutos, hasta 3. Tócalo para cosechar.

## v3.33.0 — Mascotas y montura en Tierras Rotas
- **🥚 Mascotas:** en el pueblo puedes comprar un huevo. De él nace una criatura al azar (común, rara o épica) que te sigue y pelea a tu lado. Si cae, vuelve a los 45 segundos. Puedes mandarla a descansar y llamarla desde tu ficha.
- **🐎 Montura:** cómprala en el pueblo y súbete desde tu ficha: vas un 30 % más rápido, pero un golpe te derriba.
- Tu mascota y tu montura son de tu cuenta: **siguen contigo aunque tu héroe muera**. Un huevo nuevo reemplaza a la mascota anterior.
- Los compañeros de gremio y sus mascotas no se golpean entre sí.

## v3.32.0 — Accesorios y dos clases nuevas
- **Accesorios en Tierras Rotas:** ahora caen de las criaturas y los jefes 💍 anillos y 📿 amuletos. Llevas uno de cada tipo y se equipan desde la mochila. Su efecto crece con el material.
- Anillos: vigor (más salud), filo (más daño), celeridad (más velocidad), sangre (robas vida) y fortuna (más oro).
- Amuletos: guardia (más defensa), savia (regeneras salud), espinas (devuelves daño), sabio (más experiencia) y viajero (el hambre y la sed bajan más lento).
- Si tu héroe muere, sus accesorios quedan en la tumba como el resto de su equipo.
- **Dos clases nuevas**, disponibles en todos los modos: 🧭 **Explorador** (rápido, con alcance y regeneración; subclases Rastreador y Superviviente) y 🎯 **Cazarrecompensas** (ataca primero y ignora defensa; subclases Tirador y Sicario).

## v3.31.0 — Biomas en Tierras Rotas
- Más allá de la Pradera el mundo se divide en **4 biomas**, cada uno con su color en el mapa, sus criaturas y su clima. Verás el nombre del bioma en tu pantalla.
- 🏜️ **Desierto** (este): la sed baja más rápido, pero hay cactus que te dan agua.
- 🌋 **Tierra de Cenizas** (sur): criaturas de fuego que dan 25 % más de experiencia.
- 🐸 **Pantano** (oeste): hay hongos comestibles y mucho no-muerto.
- ❄️ **Tierras Nevadas** (norte): el frío da más hambre, pero hay más hierro.

## v3.30.0 — Gremios en Tierras Rotas
- Ya puedes **fundar un gremio** (cuesta 500 💰) con un nombre y una etiqueta corta, por ejemplo [ALMA]. La etiqueta aparece junto a tu nombre en el mundo.
- El líder invita a jugadores conectados, hasta 8 miembros. Quien recibe la invitación la acepta desde su ficha, en el apartado «Gremio».
- Entre compañeros **no hay fuego amigo**, ni siquiera en la Desolación, y ganan **10 % más de experiencia y oro** si hay un compañero cerca.
- Tienes **chat del gremio**: escribe «/g mensaje» en el chat.
- Si el líder se va, el liderazgo pasa al miembro más antiguo.

## v3.29.0 — Mercado de jugadores en Tierras Rotas
- Nuevo **🏪 Mercado** en el pueblo: pon a la venta objetos de tu mochila con el botón «Mercado» y fija tu precio.
- Los demás jugadores los compran desde su ficha. El oro te llega aunque estés desconectado: lo cobras al volver a entrar.
- Hay una comisión del 5 % al vender. Puedes tener hasta 5 objetos a la venta, duran 3 días y puedes retirarlos cuando quieras.

## v3.28.0 — El Titán de Tierras Rotas
- Nuevo evento del mundo: 🌋 **Titán**. Un jefe gigante (Dragón, Coloso, Conde o Hidra) despierta lejos del pueblo, con mucha más vida de lo normal.
- Se avisa en el chat hacia dónde está y a cuántos pasos. Quien lo derrote se lleva un botín enorme (8 objetos) y mucha experiencia, y cuenta doble para tus misiones de jefes de guarida.
- Si nadie lo vence en 10 minutos, se retira.

## v3.27.0 — Eventos del mundo en Tierras Rotas
- Cada 7 a 13 minutos, con gente conectada, pasa un **evento** que avisa en el chat y aparece en tu pantalla con cuenta regresiva.
- 🩸 **Luna de sangre:** hay más criaturas y más élites, pero dan 50 % más de experiencia y oro.
- ⚔️ **Invasión:** una horda aparece alrededor del pueblo. Vencer a sus criaturas da el doble de experiencia y oro.
- 🌧️ **Lluvia:** durante unos minutos la sed no baja.

## v3.26.0 — Oficios en Tierras Rotas
- Tu héroe ahora tiene **4 oficios** que suben de nivel (1 a 10) con lo que haces: 🌿 Recolector (árboles y bayas), ⛏️ Minero (rocas y hierro), 🍳 Cocinero (asar carne) y ⚒️ Herrero (fabricar equipo).
- Cada nivel da ventajas: más material por recolección, la comida asada sacia más y a veces asas de más, y fabricar equipo cuesta menos materiales (hasta un 45 % menos).
- Tus oficios se ven en tu ficha, junto a la supervivencia, y se guardan en tu cuenta.

## v3.25.0 — Tierras Rotas se une a tu cuenta
- Tus **auras y capas** de la tienda de ánimas ahora se ven también en Tierras Rotas. Elígelas en tu ficha, en el apartado «Tu cuenta».
- Cada jugador muestra su **nivel de cuenta** (✦) junto al nombre.
- Lo que haces en Tierras Rotas suma **experiencia y ánimas a tu cuenta**: criaturas, jefes, jefes de guarida y misiones del tablón. Las ánimas tienen un tope de 60 al día para que nadie tenga que granjear.
- Hay **misiones diarias y semanales nuevas** que se cumplen en Tierras Rotas: eliminar criaturas, cumplir una misión del tablón y vencer jefes de guarida.

## v3.24.0 — Botón de Discord en el menú

- En la pestaña Perfil aparece el botón «👾 Discord», que abre el servidor de la comunidad. Solo se muestra si pones en Render la variable `DISCORD_INVITE` con un enlace de invitación (`https://discord.gg/...`); conviene uno que no caduque.
- Cambian `server.js` y `public/index.html`.

## v3.23.0 — Avisos a Discord (webhooks)

- 🏆 En el canal de la clasificatoria el juego publica solo: cuando se abre la sala del día (con la hora de inicio en la zona de cada persona), cuando empieza y cuando termina (top 3).
- 🆕 En el canal de anuncios publica las novedades de cada versión nueva (solo con guardado en la nube, para no repetirse al reiniciar).
- No necesita ningún bot: solo la dirección de un webhook por canal. Archivo nuevo: `discord.js` (hay que subirlo a GitHub junto a `server.js` y `progress.js`).
- Variables en Render (todas opcionales): `DISCORD_WEBHOOK_ANUNCIOS`, `DISCORD_WEBHOOK_CLASIFICATORIA` (o una sola, `DISCORD_WEBHOOK_URL`, para los dos canales), `DISCORD_ROLE_CLASIF` (id del rol a avisar), `DISCORD_ANNOUNCE_VERSION=0` (no anunciar versiones), `DISCORD_TEST=1` (manda un mensaje de prueba al arrancar; quítalo después).
- Si Discord falla o no hay variables, el juego sigue igual. La dirección del webhook es secreta: no la compartas.

## v3.22.3 — Tu protagonista diseñado se ve para ti

- Las unidades propias se dibujaban sin el diseño del protagonista (los demás jugadores sí lo veían). `ptUnit` ahora incluye el diseño. Solo cambia `public/index.html`.

## v3.22.2 — Laberinto: botón para bajar de piso

- Junto a la escalera de bajada la ficha de la unidad fallaba al dibujarse y no aparecía el botón «⬇️ Bajar» (tampoco el aviso de «escalera sellada» hasta vencer al jefe). Corregido; también el texto junto a la escalera de subida. Solo cambia `public/index.html`.

## v3.22.1 — Arreglo del menú en vertical

- La tarjeta de la cuenta tenía 5 botones en una sola fila y en pantallas estrechas ensanchaba la página (todo se veía cortado y corrido). Ahora los botones se reparten en varias filas y la página no se desplaza a los lados. Solo cambia `public/index.html`.

## v3.22.0 — Beneficios con ánimas y cambio de misión

- Menú **Más → ✨ Beneficios** (solo con cuenta, durante la partida): poción de experiencia (+1 nivel a una unidad, hasta el nivel 15), reclutar un monstruo al azar de nivel 1, paquete de materiales (20 cuero, 20 hueso, 10 hierro) y resurrección gratis de un caído.
- Reglas: se pagan con ánimas al usarlos; máximo 3 por partida y 1 de cada tipo; cada uso encarece el siguiente un 50 %. No valen en la clasificatoria ni en mundo abierto, Civilización, reto de una unidad, laberinto y coliseo.
- Misiones diarias: botón 🔄 para cambiar una por otra (15 ánimas, una vez al día; la nueva empieza de cero).
- Archivos que cambian: `engine.js`, `server.js`, `progress.js`, `public/index.html`.

## v3.21.0 — Premio diario y misiones

- **📅 Premio diario:** la primera vez que cada día (hora de Ecuador) entras a una partida con tu cuenta, cobras ánimas automáticamente: 10, 15, 20, 25, 30, 40 y 60 en los días seguidos, y el ciclo se repite. Si faltas un día, la racha vuelve a empezar.
- **🎯 Misiones** (menú → Perfil → «Misiones»): 3 diarias y 3 semanales (las semanas empiezan el lunes), iguales para todos y distintas cada día. Se completan solas mientras juegas: enemigos eliminados, jefes derrotados, puntos sumados, partidas terminadas o ganadas y clasificatorias. Se reclaman con un botón y dan ánimas y algo de experiencia; completar las 3 del día da +30 ánimas extra y las 3 de la semana +100.
- No cuentan las partidas sin conexión ni el mundo abierto.

## v3.20.0 — Top 100 de jugadores

- **🏅 Top 100** (menú → Perfil, con sesión iniciada): los 100 mejores jugadores del servidor, ordenados por nivel de cuenta y, si empatan, por experiencia y victorias. Muestra nombre, título y marco, nivel y victorias; tu fila sale resaltada y, si estás fuera del top, ves tu puesto.
- Solo aparecen quienes ya terminaron partidas con cuenta. No se muestran correos ni datos privados.
- El ranking se guarda aparte (`top`) y se actualiza solo cada vez que se guarda una cuenta. Las cuentas que ya existían entran en cuanto terminen su próxima partida.

## v3.19.0 — Tienda de Ánimas

- **🛒 Tienda de ánimas** (menú → Perfil, con sesión iniciada): 4 categorías de cosméticos que no dan ventaja en el juego.
  - **Auras** (6) y **capas** (7): se compran en la tienda y se ponen a *cualquier unidad* desde su ficha (botón «✨ Aspecto»). Se ven en el mapa, en el retrato y en el héroe del Duelo.
  - **Marcos** (6) y **títulos** (7): aparecen junto a tu nombre en las salas y en la lista de jugadores. El primero que compres se equipa solo; después se cambian desde la tienda.
  - Algunos piden nivel de cuenta (marcos de plata/oro/alma, auras de alma, capa dorada, títulos altos).
- El servidor valida todo: precio, nivel, que no se repita y que el aspecto de una unidad sea tuyo.
- Pendiente (a propósito): pequeños beneficios de partida con ánimas, porque pueden desequilibrar.

## v3.18.0 — Nivel de cuenta, Ánimas y clasificatoria diaria

- **Nivel de cuenta (1–99):** toda cuenta empieza en nivel 1. Subes al terminar partidas: la experiencia sale de los **puntos** que sumaste y de tu **posición** (ganar ×1,5; 2.º ×1,25; 3.º ×1,1). Llegar al 99 pide ~43 700 de experiencia. Solo cuentan las partidas con cuenta iniciada y de al menos 10 turnos (3 en la clasificatoria); fuera de la clasificatoria hay un tope de 600 de experiencia al día para evitar abusos.
- **Moneda «Ánimas» ✨:** se ganan al terminar partidas (más si ganas) y al subir de nivel. En la próxima versión se podrán gastar en aspectos para cualquier unidad, marcos y títulos del perfil y aspectos del héroe.
- **Clasificatoria diaria:** el servidor abre cada día (hora de Ecuador) una sala del modo del día, rotando los 12 modos por turnos (sin Mundo abierto ni los de tiempo real). Turnos de 6 horas, sin límite de turnos; en Clásica, Rápida, Épica y Reto gana el primero en llegar a 600 puntos. Arranca a las 21:00 o cuando se llena (los huecos se llenan con bots hasta 6 jugadores); si se llena se abre otra sala del mismo modo, y si ya empezó se puede entrar ocupando un bot. Da el **doble** de experiencia y más ánimas. Hace falta tener sesión iniciada.
- **Menú:** pestaña 1 muestra tu nivel, experiencia y ánimas; pestaña 2 tiene la tarjeta «🏆 Clasificatoria del día». Al terminar una partida aparece un resumen con lo ganado.
- Archivo nuevo en la raíz: `progress.js` (hay que subirlo a GitHub junto al resto).

## v3.17.0 — Icono definitivo

- Nuevo icono en pixel art: el alma blanca con una espada detrás, sobre fondo oscuro con marco dorado. Nombre definitivo: «Aventura de almas».
- Se regeneraron los cuatro tamaños (192, 512, adaptable de Android y el de iPhone). Archivos: `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`.
- Para ver el icono nuevo en un celular donde ya está instalada la app, hay que borrar el acceso directo y volver a instalarla.

## v3.16.0 — Letra pixel art en todas las pantallas

- La tipografía pixel del menú (Pixelify Sans y Press Start 2P) ahora se usa también en la partida por turnos, el Duelo, el Coliseo en vivo y Tierras Rotas: textos, botones, paneles y títulos.
- Las fuentes van incrustadas en cada página (sin descargas, funcionan sin conexión). Los textos que se dibujan dentro del mapa (canvas) conservan su letra por ahora.
- Archivos que cambian: `public/index.html`, `duelo.html`, `coliseo.html`, `tierras.html`.

## v3.15.0 — Menú principal en 3 pestañas y letra pixel art

- El menú se divide en **3 pestañas** con una barra inferior «‹ 1 2 3 ›» (también se puede deslizar el dedo; recuerda la última que usaste):
  1. **Perfil:** cuenta, nombre, crear protagonista y chat global.
  2. **Partidas:** crear partida, unirse con código y tus partidas.
  3. **Modos:** partida sin conexión, Coliseo en vivo, Tierras Rotas y Duelo.
- **Tipografía pixel art** (Pixelify Sans para el texto y Press Start 2P para títulos y números), con marcos y botones de bordes duros. Las fuentes van incrustadas en la página: no se descarga nada y funcionan sin conexión. Los demás juegos (partida por turnos, Coliseo, etc.) conservan su letra por ahora.
- Archivo que cambia: `public/index.html` (y la carpeta `public` completa).

## v3.14.0 — Tierras Rotas · HUD nueva y arreglo del botón de construir

- **Arreglo:** el botón 🔨 de la v3.13.0 no aparecía porque compartía identificador con el botón de Guardia. Ahora funciona.
- **HUD en pixel art** con marcos de madera: vida con número, estamina, experiencia, hambre y sed con barras de color (parpadean cuando están bajas), etiquetas de estado (🏠 Seguro / ☠️ peligro / ⚠️ PvP / 🌙 Noche) y tarjeta de la misión activa con barra de progreso.
- **Minimapa centrado en ti**: zonas, pueblo, guaridas, tumbas, tu casa y una flecha hacia el pueblo cuando estás lejos. Tócalo para agrandarlo. Debajo, coordenadas, jugadores conectados y oro.
- **Botones ordenados** en una columna a la derecha: 🎒 mochila, 🔨 construir, 💬 chat y ⚙️ ajustes. Al construir se ocultan los botones de combate.
- Archivo que cambia: `public/tierras.html` (y la carpeta `public` completa).

## v3.13.0 — Tierras Rotas · construcción

- Botón 🔨: elige una pieza y toca una casilla cerca de ti (alcance ~4 casillas). Orden: **suelo → paredes → techo → puerta y ventanas** (las paredes van junto a tu suelo; el techo, sobre tu suelo; puerta y ventana reemplazan una pared tuya). Costes: suelo 1 madera · pared 2 madera + 1 piedra · techo 2 madera · puerta 3 madera + 1 hierro · ventana 2 madera + 1 piedra.
- **Fogata** permanente (5 madera + 3 piedra): cura, cocina y aleja criaturas. **Cofre** (8 madera + 2 hierro, máx. 8): guarda materiales y objetos. **Candado** (3 hierro + 2 madera) sobre una puerta o un cofre: solo tú pasas o lo abres.
- ♻️ Recoger quita la última pieza de la casilla y devuelve el 60 % de los materiales.
- Las paredes bloquean el paso y los golpes/flechas. Al estar bajo tu techo, este se vuelve transparente.
- Se puede construir en todo el mapa menos dentro de la zona del pueblo. Máx. 250 piezas por cuenta. Pertenece a la **cuenta**: si tu héroe muere, el siguiente héroe hereda la casa y el cofre. Se borra tras 30 días sin entrar.
- Archivos que cambian: `tierras-rooms.js`, `public/tierras.js`, `public/tierras.html` (y la carpeta `public` completa).

## v3.12.0 — Tierras Rotas · pueblo amurallado con casas explorables

- El pueblo ahora es una **cuadrícula** (24×24 casillas): muralla con torres y cuatro puertas, calles de piedra, plaza con fuente, huertos, tumbas y **8 casas** (iglesia, herrería, posada, mercado y 4 casas).
- Las **paredes, ventanas y muebles bloquean el paso**; las puertas se cruzan. Al entrar a una casa el **techo se vuelve transparente** y ves el interior con sus muebles; al salir vuelve el techo.
- La zona segura crece (radio 280). Los héroes nuevos nacen en la plaza.
- Es la base para la **construcción** (suelo, paredes, techo, puerta, ventana, fogata, cofre y candado), que viene en la siguiente fase.
- Archivos que cambian: `public/tierras.js` y `public/tierras.html` (más la carpeta `public` completa).

## v3.11.1 — Arreglo del menú principal

- Los botones de Coliseo, Tierras Rotas y Duelo del menú se montaban unos sobre otros en el celular; ahora cada uno ocupa su propia fila. Solo cambia `public/index.html`.

## v3.11.0 — Tierras Rotas · fase 4: refugios, ranking y chat

- **Refugio** 🏕️ (uno por héroe, fuera del pueblo): cuesta 25 madera, 25 piedra y 6 hierro. Cura a quien esté cerca, aleja a las criaturas y tiene un almacén de materiales que solo abre su dueño (150/300/600 según el nivel 1–3). Si el dueño muere, lo guardado queda en una bolsa saqueable. Se borra tras 14 días sin entrar.
- **Ranking**: héroes vivos más fuertes y Salón de la fama (los 10 mejores caídos). Se ve en la pantalla de inicio y en la mochila.
- **Chat del mundo** 💬 para todos los jugadores (140 letras, 1 mensaje cada ~1.2 s) con avisos: muertes, jefes derrotados y refugios nuevos.
- Archivos que cambian: `tierras-rooms.js`, `public/tierras.js`, `public/tierras.html` (más la carpeta `public` completa).

## v3.10.0 — Tierras Rotas · fase 3: guaridas y misiones

- **8 guaridas** (mazmorras al aire libre) en el Bosque y la Desolación, marcadas con un círculo rojo ☠️ en el mapa y con puntos rojos en el minimapa: Cubil del Alfa, Nido de la Reina, Cripta del Conde, Forja del Coloso, Cueva del Dragón de Roca, Trono del Caballero Muerto, Foso del Behemot y Cima del Dragón de Ceniza. Cada una tiene un **jefe** (de nivel +3 de la zona) y **5 élites** de escolta; no desaparecen aunque no haya nadie cerca.
- Al vencer al jefe sale un **cofre 🧰** (dura 10 min) con 4 objetos, oro y materiales (hierro, madera, piedra). La guarida se reinicia a los **15 min**.
- **Tablón del pueblo 🪧**: 6 misiones al día, iguales para todos y distintas cada día (hora real): 3 de **caza** (fácil, media y difícil), 2 de **recolección** (se entregan con materiales) y 1 de **guarida** (vencer a su jefe; da un objeto además). Máximo 3 misiones activas; cada misión se puede cumplir una vez al día. Las aceptas y entregas en el pueblo desde la mochila 🎒; el progreso de la primera sale bajo tu barra de vida. Premios: oro y un % de la experiencia que necesitas para subir de nivel (así sirven a cualquier nivel).
- Los compañeros cercanos también cuentan para las misiones de caza y de guarida.
- Las misiones activas y las cumplidas hoy se guardan con tu héroe. Los archivos son los mismos de antes (`tierras-rooms.js`, `public/tierras.html`, `public/tierras.js`); sube todo el zip con `public`.
- Sin probar en celular real. Los premios, la dificultad de las guaridas (con un héroe de nivel 1 son mortales) y los tiempos son estimaciones. Pendiente (fase 4): bases pequeñas, ranking de héroes y chat.

## v3.9.0 — Tierras Rotas · fase 2: supervivencia

- **Hambre 🍖 y sed 💧**: bajan con el tiempo (sed en ~15 min, hambre en ~25 min). En 0 pierdes vida sin parar, no te curas y se puede morir de hambre o sed (muerte permanente, con tumba).
- **Recursos**: ~300 árboles 🌲, rocas 🪨, minerales de hierro ⛏️ (no en la pradera), arbustos de bayas 🫐 y charcos 💧 repartidos por el mundo; se agotan y reaparecen (1,5-4 min). Botón del mapa (o tecla E) para recolectar y beber. El pozo del pueblo no se seca. La carne 🥩 cae de las criaturas.
- **Comer**: bayas (+10), carne cruda (+10), carne asada (+35 y cura 10 %), ración del pueblo (💰15, +45).
- **Fogata 🔥** (5 madera + 3 piedra, 10 min, máx. 3 por jugador): cura 4 %/s a quien está al lado, permite asar carne y evita que aparezcan criaturas a menos de 130 px. No espanta a las que ya te persiguen.
- **Noche 🌙**: el día dura 8 min (los últimos ~2,4 son noche). De noche hay ~60 % más criaturas, un nivel más y más élites; la pantalla se oscurece con luz alrededor de tu héroe, las fogatas y el pueblo. El reloj solo avanza mientras haya jugadores.
- **Herrería del pueblo ⚒️**: fabrica arma o piezas del siguiente material (Hierro, Acero, Acero Negro) con madera, piedra y hierro (por nivel: 2 madera, 4·n piedra, 3·n hierro).
- Los materiales y tu hambre/sed se guardan con tu héroe y **los materiales también van a la tumba** (tope 99 de cada uno).
- Mismos archivos de la v3.8.0 (sube todo el zip, con `public`); `tierras-rooms.js`, `public/tierras.html` y `public/tierras.js` cambian. Sin probar en celular real; las cifras (ritmo de hambre/sed, costes, cantidades) son estimaciones. Pendiente (fases 3-4): mazmorras y misiones, bases y ranking.

## v3.8.0 — Tierras Rotas (mundo único con muerte permanente) · fase 1

Modo nuevo en `/tierras` (botón en el menú principal). **Un solo mundo para todos, sin códigos**: entras con tu cuenta y apareces en el pueblo.

- **Mundo**: 2400×2400. Pueblo de Ceniza (seguro, con tienda y descanso rápido) en el centro y tres anillos: Pradera (nivel ~1-6), Bosque Oscuro (~6-15) y **Desolación** (15+, con **PvP** y 4 jefes del mundo que reaparecen a los 10 min). Las criaturas son las del Coliseo/Aventura de almas, aparecen cerca de ti y no entran al pueblo.
- **Muerte permanente**: si tu héroe muere, **se borra de tu cuenta**. Todo lo que llevaba (arma, armadura, escudo, mochila y oro) queda en una **tumba** (1 h) que cualquiera puede saquear (botón 🪦 o tecla E). Tu cuenta guarda un cementerio con tus héroes caídos y el menú muestra las últimas lápidas del mundo.
- **PvP solo en la Desolación**; en el pueblo nadie puede herirte; en la Pradera y el Bosque los jugadores no se dañan entre sí.
- Botín: las criaturas dejan a veces una bolsa 🎒 (más seguro en élites y jefes). Tienda del día, subclases y habilidades como en el Coliseo.
- Si te desconectas con enemigos cerca, tu héroe se queda 20 s dormido (no se puede huir desconectando).
- El mundo solo corre mientras haya jugadores; las tumbas y el cementerio se guardan (con Upstash no se pierden al reiniciar Render). Tu héroe vive en tu cuenta: hace falta iniciar sesión.
- Archivos nuevos que **hay que subir**: `tierras-rooms.js` (raíz) y `public/tierras.html`, `public/tierras.js`. También cambian `server.js`, `public/coliseo.js` e `index.html`.
- Sin probar en un celular real ni con muchos jugadores a la vez; los números (niveles por zona, botín, vida de criaturas) son estimaciones. Pendiente (fases 2-4): hambre y sed, recolectar y fabricar, noche, mazmorras y misiones, bases y ranking.

## v3.7.0 — Coliseo ↔ mundo vivo

- **Bandera**: en la sala del Coliseo eliges un reino de *tu* partida del mundo vivo (si tu cuenta tiene una). Ganar un contrato bajo su bandera te da **+2 de reputación** con ese reino en el mundo (+3 en una conquista); ganar un torneo o duelo a muerte, +1.
- **Patrocinio**: con reputación ≥3 con tu reino, los premios de los contratos suben un 10 %; con ≥6, un 25 %. Un reino que te odia (≤-10) no te deja elegir su bandera.
- **Fama en el mundo**: tu rango del Coliseo trae **hierro cada turno a tu primera ciudad** del mundo: Mercenario +1, Capitán +2, Señor de la guerra +3, Rey +4, más +1 por cada territorio conquistado.
- Hace falta iniciar sesión con tu cuenta y tener la partida del mundo vinculada a ella. Archivo nuevo: `worldlink.js` (¡súbelo!).
- Los números (rentas, bonos) son estimaciones; el enlace se ha probado con partidas simuladas, no con una partida larga real.

## v3.6.0 — Coliseo en vivo: mejoras para el móvil

- **Cámara con zoom** que te sigue sin salirse de la arena (Lejos / Cerca / Muy cerca; en el móvil empieza en «Cerca», la arena se ve hasta ~2 veces más grande en vertical). Flechas rojas en el borde señalan a los enemigos que quedan fuera de pantalla.
- **Auto-ataque** (activado por defecto en táctil): atacas solo cuando hay un enemigo a tu alcance; tú solo te mueves, esquivas y cubres.
- **⚙️ Ajustes** dentro de la partida (se guardan en el navegador): zoom, auto-ataque, botones pequeños y gráficos ligeros (menos resolución y sin detalles del suelo, para móviles flojos).
- **Menos peso en pantalla**: HUD más bajo y fino, botones algo más pequeños con la opción de reducirlos más.
- Todo probado solo en un móvil simulado (iPhone 13 en el navegador), no en un teléfono real.

## v3.5.0 — Coliseo en vivo (fase 5): campaña ampliada

- **3 contratos nuevos** (13 en total): *Caza de bestias mayores* (Mercenario), *Duelo de campeones* y *Asedio al castillo* (Capitán). Dan oro y fama; no cambian de rango.
- **Mapa de campaña** en la sala: la cadena de contratos con ✅ hechos, 🟡 disponibles y 🔒 bloqueados.
- **Compañeros mercenarios** (rango Mercenario o más): Lancero, Bruto, Pirómano, Hechicera y Campeón, que contratas con oro en el panel de la sala o del descanso. Caben 1 (Mercenario), 2 (Capitán) o 3 (Señor de la guerra o Rey). Pelean con IA en las oleadas cooperativas, vuelven si caen y se guardan en tu cuenta.
- **Encuentros en el descanso** entre oleadas (~40 %): curandero (vida completa), botín abandonado (oro) o un veterano que te entrena (experiencia).
- Corregido: el contrato de la Marca Oriental listaba un jefe como enemigo normal.
- Costes, fuerza de los compañeros y recompensas son estimaciones sin probar en partidas reales.

## v3.4.0 — Mundo vivo: reputación y consecuencias

- **Romper la paz con un reino** baja tu reputación con él en 8, y **tomar una de sus ciudades** la baja en 5 (mínimo -20). Los encargos siguen subiéndola.
- Con reputación de **-10 o menos** (😠) el reino rechaza tus propuestas de paz hasta que la recuperes con misiones.
- La lista de reputación del tablón muestra los valores negativos. Los valores (8 / 5 / -10) son estimaciones sin probar en partidas largas.

## v3.3.0 — Coliseo en vivo (fase 4): arenas con trampas y eventos

- **Arenas** (el anfitrión elige en la sala, en cualquier modo): *Arena clásica*, *Fosa de pinchos* y *Volcán*. Las trampas se marcan en el suelo ~1 s antes y hieren a todos los que estén dentro, jugadores y enemigos.
- **Eventos especiales** en las oleadas cooperativas (desde la 3, ~40 % de probabilidad, nunca en oleadas de jefe): ⭐ Élites (el doble de vida, ×2,5 de recompensa), 🐀 Horda (más enemigos y más frágiles), ☄️ Lluvia de fuego y 🌕 Luna roja (enemigos más rápidos y fuertes, recompensas ×1,5). Se muestran en la barra superior.
- Las cifras de daño de trampas y recompensas son estimaciones sin probar en partidas reales.

## v3.2.0 — Coliseo en vivo (fase 3): campaña y más enemigos

- **Campaña por contratos** (elige el contrato en la sala, modo cooperativo): empiezas de **Esclavo** (precios ×1,6) y peleas *Los fosos* para comprar tu libertad; después **Hombre libre → Mercenario** (2 contratos: Escolta de caravana, Cacería de bandidos) **→ Capitán** (Asalto a la fortaleza) **→ Señor de la guerra** (Cripta maldita) **→ Rey** (5 conquistas: Marcas del Sur, Costa de Coralshire, Corazón Imperial, Marca Oriental, Valle de Ras'zhia; cada territorio da +5 % de oro para siempre).
- El rango y los territorios se guardan en la cuenta. Todos los jugadores de la sala deben cumplir el rango del contrato. Los enemigos escalan con el nivel medio del grupo.
- **22 criaturas nuevas** de Aventura de almas y **5 jefes nuevos** (Alfa sangriento, Reina de la colmena, Caballero de la muerte, Behemot, Draco de roca). Los jefes se **enfurecen** por debajo del 40 % de vida y algunos **llaman refuerzos**.
- Fichas antiguas con progreso cuentan como «Hombre libre». Dificultad, premios y precios son estimaciones sin probar en partidas reales.

## v3.1.0 — Coliseo en vivo (fase 2)

- **Gladiador guardado en tu cuenta**: nivel, oro, mochila, equipo, habilidades y subclase se guardan al terminar oleada/partida (invitados no guardan).
- **Tienda diaria** (6 ofertas, compra y venta al 40 %), **mochila** de 24 objetos con equipar/vender, **respec** (60·nivel de oro).
- **Torneos** entre jugadores: eliminación 1v1, byes, nivelación al jugador más bajo, trofeos y premio en oro.
- **Subclases** (nivel 10) e **invocadores**: tecla Q / botón 🐾 para invocar secuaces.
- Números (precios, oro, premios) son estimaciones sin probar en partidas reales.

## v3.0.0 — Coliseo en vivo (fase 1)
Nuevo modo en tiempo real, multijugador, inspirado en «Hierro y Arena». Página aparte: `/coliseo` (botón «🏟️ Coliseo en vivo» en el menú principal). El Coliseo por turnos sigue existiendo como «Coliseo clásico».
- **Salas** de 1 a 8 jugadores con código (como el Duelo cooperativo). El servidor corre la simulación a 30 Hz (`public/coliseo.js`, sala en `coliseo-rooms.js`).
- **Combate de acción:** ataque con arco de golpe, **esquiva** con invulnerabilidad, **guardia** con escudo (una **parada** justa aturde al atacante), aguante, daño extra por la **espalda** y a enemigos aturdidos/expuestos, tipos de daño tajo/perforante/contundente/mágico con **resistencias y debilidades** (el esqueleto casi ignora lo perforante, sufre lo contundente).
- **Datos de Aventura de almas:** 16 armas del juego (espada, hacha, katana, lanza, estoque, maza, látigo, guadaña, arcos, ballesta, varita, báculo, orbe…), 6 piezas de equipo y escudo, **clases** (sus bonos de daño, vida, defensa, regeneración, ejecución, vida robada, a distancia…), **habilidades** (daño, salud, defensa, movilidad, médico, doble ataque, alcance, esquiva, contraataque, regeneración, embestida) con sus máximos, **nivel** por experiencia y **criaturas** como enemigos (lobo, bandido, esqueleto, orco, troll, gólem… y jefes cada 5 oleadas: rey lobo, minotauro, hidra, coloso, conde, liche, dragón).
- **Modos:** *Oleadas* (cooperativo; entre oleadas hay descanso con puntos de habilidad y 3 botines para elegir; los caídos reviven) y *Todos contra todos* (rondas, gana el primero a 3).
- **Controles:** teclado/ratón (WASD, clic ataca hacia el cursor, clic derecho o Shift guardia, Espacio esquiva, P panel) y celular (joystick, ⚔️ ataca al más cercano, 🛡️, 💨).
- **Fase 1:** la progresión vive solo dentro de la sala. Pendiente para las siguientes fases: guardar al gladiador en la cuenta, tienda, torneos entre jugadores, subclases, invocadores y más enemigos.
- Pruebas: `test/features91.js`. Los números de equilibrio (daño, vida, oleadas) son estimaciones; falta jugarlo con gente.

## v2.6.0 — Provincias, gobernadores, imperios y fronteras
- El importador (`tools/azgaar.js`) ahora exporta también la capa de provincias (`pv`); `world/kersazamin.json` se regeneró (hay que subirlo).
- Mundo vivo: ~316 provincias, cada una con su ciudad capital. Quien posee esa capital la **gobierna** y cobra tributo en su almacén cada 3 turnos (hasta 6 materiales, según las ciudades de la provincia).
- Pestaña 🗺️ Provincias en 🌍: tus provincias, las de otros jugadores y las cercanas, con botón 📍.
- **Imperios**: el líder de un gremio, si los miembros gobiernan 3 provincias, puede proclamar un imperio (+1 de tributo a sus gobernadores). Si bajan de 2 provincias se desmorona.
- **Fronteras dibujadas**: línea dorada entre reinos, línea tenue entre provincias, y las provincias de jugadores se tiñen de su color. El cliente pide las capas una sola vez (`layers`).
- Prueba: `test/features90.js`. Números (tributo, mínimos) son estimaciones sin probar con gente real.

## v2.5.0 — Encargos de jugadores
- Si tienes una ciudad, en 🌍 → 📜 Misiones aparece **Publicar un encargo**: elige ciudad, tipo (cazar criaturas o entrega a otra ciudad tuya, a 6+ casillas) y el pago (un material, hasta 60).
- El pago sale **al publicar** del almacén de la ciudad y queda en depósito. Quien cumple el encargo lo cobra de ese depósito (más algo de experiencia); no da reputación con los reinos.
- Si nadie lo acepta y caduca, lo retiras (**Retirar**), el aceptante lo abandona o caduca, o la ciudad cambia de dueño, el pago vuelve al almacén.
- Máximo 3 encargos publicados a la vez. No puedes aceptar el tuyo. Los otros jugadores lo ven en el tablón de esa ciudad (unidad junto a ella), con tu nombre.
- Prueba: `test/features89.js`. Números (plazo 45 turnos, pago ≤60, XP) son estimaciones sin probar con gente real.

## v2.4.0 — Mundo vivo (fase 2): misiones, reputación y alianzas con reyes

- **📜 Misiones** (pestaña nueva en el botón 🌍): cada ciudad de un reino tiene un tablón con hasta 2 encargos. Para verlo y aceptarlos, pon una unidad a 2 casillas de la ciudad. Hasta 3 misiones activas a la vez.
- **4 tipos:** 🏹 caza (abatir N criaturas agresivas cerca de la ciudad), 🥷 bandidos (al aceptar aparece un campamento de 4 bandidos a 8–14 casillas; hay que acabar con todos), ✉️ entrega (llevar un mensaje a otra ciudad del mismo reino) y 🧭 exploración (llegar a un lugar del mapa de Azgaar: ruinas, volcanes, posadas…).
- **Recompensa:** experiencia para la unidad más cercana al objetivo, materiales (hierro/cuero, acero, almas según el nivel ⭐ de la ciudad) y **reputación** con el reino (hasta 20). Las misiones caducan (plazo según el tipo) y los encargos del tablón a los 45 turnos.
- **Alianzas:** un rey solo acepta una alianza si tienes reputación 6 o más con su reino; la paz la acepta siempre.
- Nuevo ajuste de sala **«Cómo empiezan los de la sala»**: con grupo o como mercenario (solo mundo vivo).
- Pendiente: gobernadores de provincia (jugadores que publiquen encargos), imperios, fronteras dibujadas, castigo de reputación por atacar a un reino. Recompensas y plazos son estimaciones sin balancear.

## v2.3.0 — Mundo vivo: Kersazamin (fase 1)

- **Nuevo mapa para el Mundo abierto:** tu continente de Azgaar, «Kersazamin», importado a 800×366 casillas (1 casilla ≈ 4.8 km) con herramienta `tools/azgaar.js` (`node tools/azgaar.js mapa.json world/nombre.json 800`). El archivo ya convertido va en `world/kersazamin.json` (hay que subir la carpeta `world`). Nuevo ajuste de lobby «Mapa del mundo»: Kersazamin (por defecto) o «Mundo al azar» (como antes).
- **Reinos vivos:** los 16 reinos del mapa son jugadores bot (reyes) con su capital y unas 340 ciudades con los nombres de Azgaar; cada ciudad tiene una guarnición según su población (capitales 8 soldados, aldeas 1–4) con armas y armaduras. Los soldados defienden: atacan a lo agresivo y a quien esté en guerra con su reino cerca de sus ciudades, y vuelven a casa. Los caminos del mapa despejan bosques y colinas.
- **Peligro por distancia a las ciudades:** cerca de ciudades las criaturas son débiles; lejos, más fuertes.
- **Al entrar a un mundo en curso eliges:** 🏕️ **grupo** (tu capital en tierras libres con 4 unidades; para construir, criar y conquistar) o 🎒 **una sola unidad (mercenario)**: despiertas en una posada de un reino, sin ciudad; si caes, vuelves a despertar con 2 niveles menos.
- Empiezas en **paz con todos los reinos**; para conquistar hay que romper la paz (tarda 2 turnos). Pueden aceptar alianzas.
- Hasta 64 jugadores en total (16 son reyes).
- **Pendiente (fase 2):** misiones de reyes y gobernadores (bots o jugadores), gobernadores de provincia (hay 401 provincias importadas), imperios entre jugadores, fronteras dibujadas, que el anfitrión elija «grupo» o «mercenario» desde la sala. Números sin balancear en partidas reales.

## v2.2.2 — Mapa en formato corto (paso 3 del mundo enorme)

- El terreno y la visión que el servidor envía en cada actualización van ahora comprimidos por rachas («g120f8…»). Se descomprimen al llegar al cliente, así que el resto del juego no cambia.
- Peso medido: Civilización con 41 jugadores 63 KB → 32 KB; Mundo abierto gigante (casi sin explorar) 122 KB → 5 KB; partida normal 10 KB → 5 KB. Cuanto más explorado esté el mapa, menos se ahorra en el terreno, pero la visión sigue siendo muy pequeña.
- También lo usa el modo sin conexión.
- Pendiente: el importador del JSON de Azgaar (paso 4), cuando tengas el archivo exportado.

## v2.2.1 — Civilización: bandidos y criaturas salvajes

- En Civilización aparecen **bandidos y criaturas del juego base** (ciervos, lobos, goblins, orcos, trolls, gólems…) desde el turno 3, lejos de las ciudades. Sirven para subir de nivel las tropas sin guerra.
- Los **bandidos** forman campamentos de 3. Cada 30 turnos aparecen tipos más fuertes y cada criatura nueva nace con más nivel (su nivel está limitado por su especie).
- Al matar una criatura: **experiencia ×2**, **comida 🍖** según su tamaño y el **botín va al almacén de tu capital** (no hay mochila). Cuenta como baja.
- Ajuste de lobby **«Bandidos y criaturas salvajes»**: Ninguno / Pocos / Normal / Muchos (solo se ve en Civilización). Tope aproximado: 0.7 criaturas por jugador en «Normal».
- Los bots las cazan con su lógica normal. Los números son estimaciones sin balancear en partidas reales; pueden atacar a constructores y colonos si se acercan.

## v2.2.0 — Civilización: religiones y fe

- Nuevo recurso **🙏 Fe**, que funciona como la cultura: se acumula cada turno (ciudad +1, capital +2, templo +1.5 por nivel, santuario +2.5 por nivel, +0.2 por habitante extra, +1 por ruina antigua mejorada, Gran Catedral +3).
- **12 religiones** con 6 niveles cada una (Sol, Tierra, Luna, Sabiduría, Ancestros, Tormenta, Paz, Forja, Mar, Muerte, Caza, Fuego). Cada jugador funda **una sola** y la sube con fe (50/110/190/300/450/650). Cada religión es única en el mundo: la que funda uno ya no la puede fundar otro.
- Nuevo edificio **⛩️ Santuario** (se desbloquea con Chamanismo, junto al templo).
- Pestaña **🙏 Fe** en el panel de Investigar/Cultura; los bots fundan y suben religión según su personalidad.
- Los números son estimaciones, sin balancear en partidas reales. No hay conversión entre jugadores.

## v2.1.1 — Civilización: constructor automático

- En la ficha del constructor hay un botón **🤖 Automatizar constructor**. Con él activado, cada turno el constructor va solo: primero mejora los puntos de interés de tu territorio (las maravillas del mundo primero, luego los más cercanos) y, cuando ya no queda nada que mejorar, **traza carreteras entre tus ciudades** (une cada ciudad con la más cercana siguiendo un camino por tu territorio). Si la ciudad no tiene material, espera. Se desactiva tocando el mismo botón.
- Los bots también usan ahora las carreteras entre ciudades con sus constructores.
- Pruebas: `test/features83.js`.

## v2.1.0 — Civilización: rangos militares (sustituyen a las clases)

- En Civilización no hay clases. En su lugar, **cada 6 niveles la unidad asciende de rango** (16 rangos, el último a nivel 96): Soldado, Cabo, Sargento, Brigada, Subteniente, Teniente, Capitán, Comandante, Mayor, Coronel, General de brigada, General de división, Mariscal, Gran mariscal, Comandante supremo y Generalísimo. Cada rango da +1,5% de daño y +1,5% de vida (+24% al llegar al 16). El rango aparece al final del nombre de la unidad y el ascenso se anuncia en el registro.
- **Del nivel 97 al 99**, en cada nivel el jugador elige una mejora permanente en la pestaña **Rango** de la unidad: ⚔️ +6% de daño, ❤️ +6% de vida o 👟 +1 de movimiento (máx. 2 veces). Los bots y los jugadores automáticos eligen solos según el papel de la unidad (arqueros: daño y movimiento; sanadores y tanques: vida; el resto: daño).
- Los demás modos no cambian. Pruebas: `test/features82.js`.

## v2.0.0 — Civilización: maravillas nacionales

- **10 maravillas nacionales**, que son **edificios** (no casillas del mapa) y solo puede haber **una de cada una por imperio** (cada imperio puede tener la suya): Monumento Nacional, Palacio Imperial, Gran Foro, Senado, Gran Catedral, Academia Nacional, Observatorio, Arsenal Real, Ciudadela Nacional y Escuela de Guerra.
- Cada una cuesta 30 cuero, 25 hueso y 20 hierro (con los descuentos de construcción), se desbloquea con una tecnología de la Edad del Bronce en adelante (Murallas, Caminos y comercio, Forja del hierro, Levas, Alquimia, Arcano, Universidad, Acero, Placas y Esgrima) y da **bonos a todo tu país** (p. ej. Academia +20% de investigación, Arsenal +12% daño y −15% coste de reclutar, Escuela de Guerra +10% daño, +10% vida y +1 de movimiento) más **+4 de cultura y +2 de ciencia en su ciudad**.
- Si te quitan esa ciudad, pierdes el bono y lo gana quien la conquista. Se anuncia a todos. Los bots también las construyen. Aparecen en tu hoja 🔬 con las maravillas del mundo, marcadas como «nacional».
- Pruebas: `test/features81.js`.

## v1.99.0 — Civilización: maravillas del mundo

- **12 maravillas únicas** repartidas por el mapa (separadas ≥ 8 casillas; en una partida de 41 jugadores salen las 12, con menos jugadores salen 1 por cada 3, mínimo 3): Gran Pirámide, Jardines Colgantes, Gran Faro, Coloso, Gran Biblioteca, Oráculo, Gran Muralla, Templo de Artemisa, Estatuas de los Titanes, Árbol de la Vida, Fuente de la Juventud y Monte Sagrado. Se dibujan con un anillo dorado.
- Una maravilla da **grandes bonos** (p. ej. Gran Biblioteca +35% de investigación, Oráculo +35% de cultura, Coloso +20% de daño y +10% de vida, Gran Faro +1 de movimiento y +1 de radio de territorio) mientras tu **territorio cubra su casilla** y un constructor la haya levantado (14 cuero, 12 hueso, 8 hierro, con los descuentos de construcción). Si otro país te quita el territorio, **pierde tú el bono y lo gana él**: dan motivos para guerras. Se anuncia a todos quién gana o pierde una.
- Los bots prefieren levantar maravillas antes que otros puntos de interés. Tus maravillas aparecen en la hoja 🔬.
- Pruebas: `test/features80.js`.

## v1.98.0 — Civilización: comida, 6 edificios y unidades únicas

- **Comida 🍖** (reserva de todo el imperio). Cada casilla de tu territorio da comida (llanura +0,30, agua +0,25, bosque +0,05) o huesos (bosque/colina 0,20, montaña 0,15, desierto 0,10); cada ciudad da +1 y la capital +1 más. Dos puntos de interés nuevos dan mucho más: 🌾 **Valle fértil** (+4) y 🦌 **Manada salvaje** (+3), que mejora un constructor.
- Usos de la comida: **mantiene al ejército** (0,35 por unidad y turno; sin comida hay hambre y las unidades pierden el 8% de su vida), **se gasta al reclutar** (2 por unidad, 3 un constructor, 8 un colono, con el mismo encarecimiento y descuentos) y **hace crecer las ciudades** (la ciudad más pequeña crece sola cuando sobran 6 sobre el coste 8 + 6 × población; máx. 8 habitantes, +3 por nivel de acueducto). Cada habitante extra da +0,4 de cultura, +0,5 de ciencia y +8% de producción de materiales.
- **6 edificios nuevos** (solo Civilización, se desbloquean investigando): 🌾 Granero (+25% de comida por nivel, con Domesticación), 📚 Biblioteca (+1,5 ciencia/nivel, con Escritura), 🛕 Templo (+1,5 cultura/nivel, con Chamanismo), 💧 Acueducto (crecer 20% más barato y +3 de población máx., con Caminos y comercio), ⛏️ Mina (+0,4 hierro/nivel, con Forja del hierro) y 🦌 Cabaña de caza (+0,3 cuero y +0,3 hueso/nivel, con Lanza de pedernal). Los bots los construyen.
- **Unidad única de cada una de las 41 civilizaciones**: sustituye a una unidad base y tiene bonos propios (daño, vida, movimiento o defensa): Hoplita griego, Inmortal persa, Legionario romano, Jinete arquero mongol, Berserker vikingo, Guerrero jaguar azteca… Se ve en la sala/hoja de investigación, en la lista de reclutar y en la ficha de la unidad.
- Pruebas: `test/features79.js`.

## v1.97.0 — Civilizaciones: 41 naciones fijas con bonificaciones

- En el modo Civilización hay **41 civilizaciones fijas** (Egipcios, Persas, Griegos, Romanos, Mongoles, Vikingos, Aztecas, Incas, Chinos, Japoneses, Zulúes, Polinesios, Inuit…). Cada una tiene **dos bonificaciones** (una principal y una menor) que se suman a tecnologías y culturas: daño, vida, materiales, investigación, cultura, costes de construir o reclutar, movimiento, territorio, curación, puntos de interés o cultura por aliado.
- En la sala aparece **🏛️ Tu civilización**: eliges a cuál reemplazas (o «Al azar»). Dos humanos no pueden elegir la misma. Los bots ocupan las demás, sin repetir, y se llaman como su civilización.
- Al relevar a un bot en una partida empezada, heredas su civilización y ves sus bonos antes de ocuparlo. En la hoja 🔬 aparece tu civilización con sus bonos.
- Pruebas: `test/features78.js`.

## v1.96.2 — Sala de espera más clara

- En los ajustes del anfitrión, cada opción se muestra solo en los modos donde sirve (p. ej. Civilización ya no enseña crías, protagonista ni torneos del Coliseo; el Coliseo no enseña asedios ni crías).
- Un botón **👁️ Ver también los de otros modos** muestra todos los ajustes y otro los vuelve a ocultar; se recuerda en el celular.
- Pruebas: `test/features77.js`.

## v1.96.1 — Fronteras unidas

- Las fronteras de Civilización ya no son un cuadrado por ciudad: cuando el territorio de dos ciudades del mismo país se toca o se solapa, se funden en una sola zona y solo se dibuja el borde exterior. Entre países distintos sigue marcándose la frontera (gana la ciudad más cercana).
- Las fronteras ya crecían con la cultura de cada ciudad (v1.92) y con las culturas Expansionista/Artística (v1.96).
- Pruebas: `test/features76.js`.

## v1.96.0 — Civilización: 12 culturas de 6 niveles

- La cultura que generas cada turno (1 + ½ por tecnología + ¼ por unidad cercana a cada ciudad) ahora también se acumula como **puntos de cultura** que gastas en el botón 🔬 → pestaña **🎭 Cultura**. Gastarlos no reduce el territorio de tus ciudades.
- Cada cultura se desbloquea (nivel 1) y se sube hasta el nivel 6; cuestan 40 / 90 / 160 / 260 / 400 / 600 puntos por nivel (1 550 la cultura entera). Con el ritmo normal no llegarás a las 12 al máximo: hay que elegir.

| Cultura | Beneficio (nivel 6) |
|---|---|
| ⚔️ Marcial | +24 % de daño |
| 🛡️ Fortaleza | +30 % de vida |
| 🏃 Nómada | +2 de movimiento (+1 en los niveles 3 y 6) |
| 🌾 Agraria | +36 % de materiales de las ciudades |
| 📚 Sabia | +36 % de investigación |
| 🎭 Artística | +48 % de cultura por turno |
| 🏗️ Constructora | −30 % de coste de edificios, mejoras y carreteras |
| 🏕️ Reclutadora | −24 % de coste de reclutar |
| 🌍 Expansionista | +2 de radio de territorio (+1 en los niveles 3 y 6) |
| ⚕️ Sanadora | las unidades se curan 12 % de su vida por turno |
| 🕊️ Diplomática | +6 de cultura por turno por cada aliado (máx. 5 aliados) |
| ⛏️ Prospectora | +120 % de lo que dan los puntos de interés |

- Los bots reparten sus puntos según su personalidad (militares: Marcial, Fortaleza…; científicos: Sabia, Agraria…; expansivos: Expansionista; diplomáticos: Diplomática).
- Pruebas: `test/features75.js`.

## v1.95.0 — Civilización: hospital y sanadores de bot más listos

- **🏥 Hospital** (se desbloquea con «Medicina y hospitales»; solo en Civilización): cura **15 % de la vida máxima por nivel** cada turno (nivel 2: 30 %) a tus unidades que estén dentro de la ciudad. Cuesta cuero 8, hueso 8 y hierro 3 (nivel 2: hierro 8, cuero 8, hueso 8) y se ve como una casita blanca con cruz roja junto a la ciudad. Los bots también lo construyen.
- **Sanadores de bot**: ya no pelean ni se lanzan al frente. Huyen si hay amenazas cerca, se quedan con el grupo y se acercan al aliado más herido para curarlo.
- Pruebas: `test/features74.js`.

## v1.94.0 — Civilización: 8 unidades nuevas (18 en total)

Cada una se desbloquea con una tecnología nueva (29 tecnologías; todas las eras tienen al menos 6) y usa un arma que ya existía en el juego, cuyo daño sube con la investigación como el resto:

| Era | Tecnología | Unidad | Arma / papel |
|---|---|---|---|
| Piedra | Cuchillos de sílex | 🗡️ Asaltante | daga: barato, +1 movimiento, ignora 25% de defensa |
| Bronce | Chamanismo | ✨ Chamán | varita: magia a 2 casillas |
| Bronce | Domesticación | 🪢 Domador | látigo: golpea a 2 casillas, +1 movimiento |
| Hierro | Código del guerrero | ⛩️ Samurái | katana: ignora 20% de defensa |
| Hierro | Alquimia | 🔮 Hechicero | orbe: magia a 3 casillas |
| Hierro | Levas campesinas | 🌾 Segador | guadaña: +30% de daño a heridos |
| Medieval | Saber arcano | 🪄 Archimago | báculo: magia a 3 casillas |
| Medieval | Medicina y hospitales | ✚ Sanador | cura a tus aliados a 3 casillas (toca un aliado herido) |

- Los bots reclutan las nuevas. El sanador (v1.94.3): los bots que investigan Medicina reclutan uno por cada 6 unidades (máx. 3) y los usan para curar a los heridos; además, cada sanador cura un poco cada turno a los aliados que tiene al lado (2 + 20 % de su curación) sin gastar su ataque.
- **Sin nombres propios**: en Civilización las unidades se llaman por lo que son, p. ej. «Lancero · Bronce · Pieles #3» (el número distingue a las unidades del mismo tipo y no cambia); el nombre cambia solo cuando investigas armas o armaduras mejores. Ya no se pueden renombrar.
- Pruebas: `test/features73.js`.

## v1.93.0 — Civilización: constructores

- **v1.93.2: cada civilización empieza con un constructor** (los demás se reclutan tras investigar la tecnología; los constructores no cuentan para el límite de 100 unidades).
- **v1.93.1: hay que investigar «🛠️ Herramientas de piedra»** (Edad de Piedra, 40 de investigación) para poder reclutar constructores.
- **👷 Constructor** (se recluta en la ciudad; cuesta 🐂 cuero 4 + 🦴 hueso 3; máximo 4; no cuenta para el límite de 100 unidades).
- **Mejorar recursos**: parado sobre un punto de interés dentro de tu territorio, pulsa «Levantar…» (Campamento de caza, Excavación, Mina o Excavación arqueológica; cuesta cuero 3 + hueso 2 de la ciudad que controla esa casilla). **Sin mejora el recurso no se extrae**: antes bastaba con tener el territorio. La mina de hierro y las ruinas siguen necesitando su tecnología.
- **Carreteras**: en cualquier otra casilla de tu territorio el mismo botón traza una carretera (cuero 1 + hueso 1) que acelera el paso. Una obra por turno por constructor.
- Los recursos sin mejorar se ven más tenues en el mapa, con 🚧 si ya son tuyos.
- Los bots reclutan hasta 2 constructores cuando tienen recursos sin mejorar y los mejoran.
- Pruebas: `test/features72.js`.

## v1.92.0 — Civilización: cultura, territorio y recursos

- **Cultura**: cada ciudad acumula cultura cada turno: 1 + 0,5 por cada tecnología que hayas investigado + 0,25 por cada unidad tuya a ≤3 casillas (máx. 8). Se acumula: no baja si las unidades se van.
- **Territorio**: la cultura ensancha el territorio de la ciudad. Radio 2 al fundarla, 3 con 25 de cultura, 4 con 75, 5 con 160 y 6 con 300. Si dos ciudades se solapan, la casilla es de la más cercana (a igual distancia, la de más cultura). Se ve en el mapa como un recuadro del color del jugador y la hoja de la ciudad muestra su cultura.
- **Puntos de interés**: 🦬 Cacería (+2 cuero), 🦴 Osario de mamuts (+2 hueso), ⛏️ Mina de hierro (+2 hierro, necesita Metalurgia del bronce) y 📜 Ruinas antiguas (+4 de investigación, necesitan Escritura). Cada capital tiene cerca una cacería, un osario y un tercer recurso. Solo producen cuando están dentro de tu territorio; el recurso va al almacén de la ciudad que los controla. Toca uno en el mapa para ver quién lo controla y qué necesita. Si te lo quitan, lo pierdes.
- Los bots eligen sitios de ciudad pensando también en estos recursos.
- Pruebas: `test/features71.js`.

## v1.91.0 — Civilización con 41 jugadores y 40 personalidades

- En **Civilización** caben hasta **41 jugadores** (tú + 40 bots). Los demás modos siguen con 10 (Mundo abierto 24).
- **31 personalidades nuevas** (ahora 40): pacifista, embajador, mediador, sabio, monje, erudito, colonizador, explorador, nómada, fundador, constructor, emperador, tirano, invasor, berserker, mariscal, caudillo, vikingo, jinete, sigiloso, guardián, centinela, roca, veterano, comerciante, herrero, minero, banquero, oportunista, cauteloso y estratega. Cada una tiene su ritmo de expansión, tamaño de ejército y foco de investigación (militar / científico / equilibrado), y su propia frase de presentación en el chat.
- Lobby: botones **+10 bots**, **Llenar con bots** y **Quitar bots** (solo anfitrión, solo en Civilización).
- Con más de 10 jugadores el mapa crece (41 → 128×128) y las capitales se reparten en cuadrícula, unidas por caminos.
- Si cambias de modo y sobran jugadores, se quitan los últimos bots.
- Velocidad: turno de 41 jugadores ≈ 0.5–1.5 s en el entorno de pruebas.
- **Todos empiezan en paz**: para atacar hay que declarar la guerra (botón ⚔️ en el menú 🌍; empieza 2 turnos después). Los bots también declaran guerras (los menos pacíficos, a vecinos más débiles) y proponen alianzas (los más diplomáticos).
- **Regimientos como escudos**: en Civilización cada unidad se dibuja como un escudo más pequeño. El color del escudo es el material de su armadura (gris sin armadura, marrón pieles, madera, acero malla, plata placas), el centro muestra el arma del regimiento y el borde es el color del jugador.
- Pruebas: `test/features69.js` y `test/features70.js`.

## Varias partidas y menú principal

- Puedes tener **varias partidas a la vez** (cada una con su código). En el menú, *Tus partidas* muestra el estado de cada una: en sala, turno actual, si **te toca jugar**, si ya terminaste, si un bot juega por ti, cuánto falta para que cierre el turno, o si terminó.
- Dentro de una partida, el botón **☰** (arriba a la izquierda) te lleva al menú sin salirte de ella. Desde ahí puedes crear otra, unirte a otra con código o **Entrar** de nuevo. La **✕** quita una partida de tu lista (la partida sigue en el servidor).
- Al recargar la página vuelves a la última partida abierta; si saliste al menú, te quedas en el menú.
- Mientras estás en el menú no cuentas como «presente»: si pasan los turnos que elegiste en la sala, un bot dirige tu ejército hasta que vuelvas.

## Mundo vivo: estaciones, élites, hordas y tesoros

- **Estaciones** (cada 12 turnos, el icono sale junto al turno): 🌸 *primavera* más animales · ☀️ *verano* tranquilo · 🍂 *otoño* las criaturas sueltan +25 % de botín · ❄️ *invierno* criaturas más agresivas (+15 % daño, ven más lejos) y hordas más seguidas.
- **Criaturas élite** ⭐ (aro morado, con nombre propio como «Furia Gris»): más fuertes, **botín doble** y siempre sueltan un **objeto raro**. Se anuncian en el registro con su zona del mapa.
- **Hordas** 🐺 (aro naranja): desde el turno 10, un grupo de criaturas avanza hacia una de las ciudades (se avisa al dueño, también por notificación). Defiende con tus unidades: se quedan unos 14 turnos y luego se dispersan.
- **Cofres** 🎁 y **ruinas** 🏛️: mueve una unidad encima para abrirlos (necesita espacio en la mochila). Los cofres dan materiales y a veces un objeto raro; las ruinas dan un objeto raro seguro y almas, pero tienen guardianes.

## Clases y especializaciones

A **nivel 6** cada unidad puede elegir una **clase** permanente (pestaña *Clase* de su ficha) y a **nivel 12** una **especialización**. Las unidades con ⭐ tienen una elección pendiente.

| Clase | Efecto base | Especializaciones |
|---|---|---|
| 🛡️ Guardián | +15 % salud, +4 defensa, aura +3 % | 🧱 Muralla (+6 def, espinas) · 💞 Protector (cura 10 %/turno, aura +4 %) |
| ⚔️ Duelista | +15 % daño, +20 % contra heridos | 🪓 Verdugo (+40 % contra heridos) · 🩸 Sanguinario (robo de vida) |
| 🏹 Cazador | +1 alcance a distancia, +1 mov., +30 % a criaturas | 🎯 Francotirador (+1 alcance, ignora defensa) · 🐾 Rastreador (+30 % criaturas, +1 mov.) |
| ✚ Sanador | +2 puntos de Médico, se cura 5 % | ⛑️ Médico de campaña (+3 Médico) · 💠 Custodio (def, aura, Médico) |
| 🗡️ Asesino | primer ataque +50 %, +1 mov., ignora 20 % defensa | 🌑 Sombra (más primer golpe y mov.) · ☠️ Envenenador (veneno) |

## Edificios en las ciudades

Pestaña **Construir** de cada ciudad (una construcción por ciudad y turno, nivel máximo 2, se paga con el almacén): 🔨 **Herrería** (+2 trabajos de forja/mejora por turno por nivel) · 🏕️ **Cuartel** (reclutar 20 % más barato por nivel; nivel 2: las unidades llegan a nivel 2) · 🧱 **Muralla** (+5 defensa por nivel dentro de la ciudad, +3 a las unidades pegadas) · 🔭 **Atalaya** (+2 casillas de visión por nivel). Si un enemigo conquista la ciudad, cada edificio baja un nivel. Los bots (Normal y Difícil) también construyen.

## Órdenes en cola y resumen al volver

- En la ficha de una unidad (pestaña *Estado*): **📍 Ir a…** (toca la casilla de destino; avanza sola cada turno y se detiene si queda muy herida), **🏠 Volver y depositar** (va a la ciudad más cercana y deja el botín) y **🛡️ Vigilar** (se queda quieta y ataca criaturas a su alcance al empezar cada turno). Moverla o atacar a mano cancela la orden. Las unidades con orden no cuentan en el botón 🛡️ de «siguiente unidad».
- Al abrir el juego después de varios turnos aparece **📜 Mientras no estabas**: unidades perdidas, ataques, botines, subidas de nivel, ciudades conquistadas, pactos, hordas y avisos de órdenes. Si ves el cambio de turno en vivo no se muestra.

## Equipo raro, mejorar y encantar

- Los objetos **raros** 🔷 (un efecto) y **épicos** 🟣 (dos efectos) salen de élites, jefes, cofres y ruinas. Efectos de arma: 🩸 robo de vida, ☠️ veneno (3 turnos), 🗡️ afilado, 🎯 certero. Efectos de armadura: 🌿 regeneración, 🌵 espinas, 🧱 dureza, 💨 ágil.
- En la ciudad, pestaña **Mejorar**: *⬆ calidad* sube un objeto al siguiente material por ~60 % del coste de forjarlo y **conserva sus efectos**; *✨ Encantar* añade un efecto elegido por ti (o al azar) por 3 almas, máximo 2 efectos. Cada trabajo cuenta como una forja del turno.

## Diplomacia

En *Jugadores* verás cada pacto y podrás proponer **paz** o **alianza** (la alianza exige paz antes). Con paz no pueden atacarse ni pisar sus ciudades; con alianza además comparten visión y sus unidades pueden cruzarse. **Si todos los que quedan son aliados, ganan juntos.** Romper la alianza vuelve a la paz; romper la paz avisa y la guerra empieza 2 turnos después. Las propuestas caducan a los 5 turnos y llegan por notificación. Los bots responden según su personalidad (un humano ausente solo acepta paz).

## Bots: personalidad y dificultad

Al agregar un bot eliges su **personalidad**: 🌾 *Granjero* (caza y construye; solo ataca a quien lo ataca), ⚖️ *Equilibrado* o ⚔️ *Conquistador* (agresivo desde el turno 1), o al azar. La **dificultad** de los bots se elige en los ajustes: *Fácil* (pocos soldados, equipo básico, muy cautos), *Normal* y *Difícil* (más ejército, mejor equipo y encantan objetos).

## Mapa y navegación

Arriba a la derecha hay un **minimapa** (toca o arrastra para ir a ese lugar; muestra ciudades, tus unidades, criaturas, jefes y tesoros). Debajo: 🏠 salta a tu capital (toca otra vez para pasar por tus otras ciudades) y 🛡️ va a la siguiente unidad con acciones disponibles (el número indica cuántas).

## Ajustes del mundo (v1.5)

Al crear la partida, el anfitrión puede elegir en el lobby, bajo «🌍 Ajustes del mundo»:

| Ajuste | Opciones |
|---|---|
| Tamaño del mapa | Pequeño · Normal · Grande · Enorme |
| Ciudades neutrales (aldeas) | Pocas · Normal · Muchas · Abundantes |
| Bioma | Mixto (al azar) · Solo bosque · Solo pradera · Solo desierto |
| Criaturas | Más pacíficas · Normal · Más agresivas (también cambia la frecuencia de hordas) |
| Unidades iniciales | 4 · 8 · 14 (máximo) |
| Nivel inicial | 1 · 3 · 6 · 10 |
| Armadura inicial | Ninguna · Hierro completa · Acero completa |

Notas: el desierto es un terreno nuevo (arena, se camina como la pradera). En «solo bosque» los caminos entre ciudades quedan despejados. Los sitios (cofres y ruinas) y las criaturas escalan con el tamaño del mapa. Las partidas guardadas antiguas reciben los valores normales.

## Bots que hablan (v1.13)

Los bots escriben en el chat con una etiqueta 🤖 y frases propias según su personalidad (granjero, equilibrado, conquistador). Es un guion, no una IA: reconocen palabras clave.

- **Hablarles:** escribe su nombre en el mensaje («Vlad, hagamos la paz») o la palabra «bots» (contesta uno al azar). Reconocen saludos, paz, alianza, amenazas, insultos, agradecimientos, peticiones de ayuda y «¿cómo vas?». Si no los nombras, no contestan.
- **Paz y alianza:** el chat no firma pactos (eso se hace en «Jugadores» 🤝), pero el bot te dice la verdad sobre su ánimo: si hubo guerra reciente se niega; si no, te invita a mandarle la propuesta. Cuando le mandas una propuesta, contesta en el chat si la acepta o la rechaza (y por qué).
- **Solos:** saludan al empezar y comentan de vez en cuando cuando matan o pierden una unidad contigo, conquistan o pierden una ciudad, aparece un jefe o una horda, los eliminan o termina la partida. Máximo 2 comentarios de bots por turno y cada bot calla al menos 3 turnos entre comentarios.
- **Canal de aliados:** solo lo leen y contestan los bots que son tus aliados.
- El anfitrión puede apagarlo en «Ajustes del mundo» (Los bots hablan en el chat: Sí/No). Las partidas empezadas antes de la v1.13 lo tienen apagado.

## Carreta (v1.12)

Una mejora de ciudad (pestaña **Construir** de la ciudad, abajo del todo) que crea una **carreta**: un almacén móvil.

- **Coste:** 8 cuero, 8 hueso y 3 hierro del almacén de la ciudad.
- **Carga:** hasta **150** (una mochila normal lleva 45), con materiales y objetos. Cárgala o descárgala junto a una ciudad tuya desde su pestaña «Carga» (botones +1, Todo y «Depositar todo»).
- **Movilidad 6** (una unidad normal tiene 3).
- **No cuenta como unidad:** no ocupa puestos del tope de 14/20.
- **Máximo una por ciudad.** Si la destruyen, la ciudad puede construir otra. Si te la matan, el enemigo se queda con parte de la carga (lo que le quepa en la mochila).
- Frágil: 80 de salud, 2 de defensa. No ataca, no sube de nivel, no usa equipo ni habilidades. Si un bot toma el control de tu ejército por ausencia, no la mueve.
- No está disponible en el reto de una unidad.

## Reto de una unidad (v1.11)

En «Ajustes del mundo» → **Modo de juego: Reto de una unidad**:

- Cada jugador y cada bot tiene **una sola unidad** en toda la partida (ignora «unidades iniciales»).
- No se puede reclutar, invocar ni tener crías, y no hay protagonista (tu única unidad ya lo es).
- **Si tu unidad cae, quedas eliminado** y tus ciudades quedan libres, aunque tengas materiales.
- Sigue valiendo el nivel inicial y la armadura inicial, el tamaño del mapa, el bioma, las criaturas, etc. Una combinación divertida: nivel 6 + armadura de hierro. Las ciudades siguen sirviendo para forjar, mejorar y guardar equipo.
- Los bots no eligen invocador en este modo.

## Protagonista (v1.10)

Cada jugador (y cada bot) empieza con un **protagonista**: una de sus unidades, marcada con una corona 👑 (o el emblema que elijas).

- **Elegirlo:** en el turno 1, abre la ficha de cualquier unidad y toca «👑 Elegir como protagonista». Ahí mismo eliges el emblema (👑 🦅 🐉 🦁 🔥 ⚜️ 🌟 🛡️). Desde el turno 2 queda fijo. Puedes ponerle nombre con ✏️ en cualquier momento.
- **Bonos:** gana **+50% de experiencia** y da un **aura de +10% de daño y defensa** a tus demás unidades a 2 casillas o menos (se suma al aura de general/guardián).
- **Si cae:** vuelve a tu capital (o a otra ciudad tuya) **3 turnos después, con 2 niveles menos** y la salud llena. Si lo mató una criatura conserva su equipo; si lo mató otro jugador, ese jugador se queda con su botín como con cualquier unidad. Mientras tanto, la lista de jugadores muestra «☠️ vuelve en N turnos».
- Cuenta como una unidad más para el tope de unidades.
- El anfitrión puede desactivarlo en «Ajustes del mundo». Las partidas empezadas antes de la v1.10 no lo tienen.

## Chat de la partida (v1.9)

- Botón 💬 en la columna de botones junto al minimapa (🏠, 💬…). Muestra un número rojo con los mensajes sin leer y un aviso breve cuando llega uno nuevo.
- Mensajes de hasta 200 letras, para todos los jugadores o «solo para mis aliados 🤝» (los ve quien tenga alianza contigo).
- Se guardan con la partida (los últimos 80; se muestran 60) y también al reiniciar el servidor.
- Límite anti-spam: 5 mensajes cada 10 segundos. Los bots no escriben. Se abre cuando empieza la partida (no en la sala de espera).
- Si tienes los avisos activados y no estás mirando la partida, te llega un aviso al celular (máx. uno cada 3 minutos por partida).

## Ajustes de equilibrio (v1.8.1)

- Cuando las criaturas suben de nivel (cada 10 turnos) **ya no se curan por completo**: conservan su proporción de salud. Antes un jefe casi muerto se recuperaba entero al subir de nivel.
- El **Liche** es algo más débil: 230 de salud (antes 260) y 20 de daño (antes 24). Sigue disparando a distancia 4. Contra su defensa alta funcionan bien la ballesta (ignora 40%), el báculo/varita y los magos, y poner invocaciones delante.

## Mago, invocador y nigromante (v1.8)

Tres clases nuevas que se eligen a nivel 6 (con especialización a nivel 12), como las demás:

| Clase | Qué hace |
|---|---|
| 🔮 **Mago** | +30% de daño con báculo y varita y +1 alcance. Especializaciones: Hechicero, Arcano |
| 🐾 **Invocador** | +10% salud y +2 defensa. Invoca **lobos** (4 huesos) u **osos** (7 huesos). Especializaciones: Domador (+30% daño a sus invocaciones), Alfa (+35% salud) |
| 💀 **Nigromante** | +15% de daño mágico. Invoca **esqueletos** (4 huesos). Especializaciones: Señor de huesos (+35% salud), Maldito (+30% daño) |

**Armas mágicas nuevas:** 🪄 Báculo (dos manos, alcance 3, ignora 25% de defensa) y ✨ Varita (una mano, alcance 2, ignora 20% de defensa, admite escudo). Cualquiera puede usarlas, pero solo el mago y el nigromante reciben el bono mágico.

**Invocaciones**
- Solo se invoca a 2 casillas o menos de una ciudad tuya, gastando huesos de su almacén (botón «Invocar» en la ficha).
- **Máximo 2 invocaciones por invocador/nigromante** (desde v1.50; antes era un límite de 2 por jugador).
- Son unidades que controlas como las demás, pero no cuentan para el tope de 14/20 unidades, no tienen habilidades ni equipo y no suben de nivel solas: su nivel es el de su invocador (con el tope de la criatura).
- Si el invocador cae, sus invocaciones desaparecen. Puedes despedirlas desde su ficha.
- Los bots también eligen estas clases y las usan.

## Crías (v1.7)

Si dos unidades tuyas están **una junto a la otra y a 2 casillas o menos de una ciudad tuya** durante 5 turnos seguidos (ambas con al menos 50% de salud), nace una cría:

- Nivel 1, con un bono fijo de nacimiento: **+10 salud y +2 daño**. Nace con la salud llena y descansa ese turno.
- Los dos padres (y la cría) deben esperar **15 turnos** antes de otra cría.
- Tope de **20 unidades** por jugador (el reclutamiento normal sigue limitado a 14). Si hay 20, la pareja espera a que haya sitio.
- Si se separan, se alejan de la ciudad o una queda herida, la cuenta vuelve a 0.
- El anfitrión lo ajusta en «Ajustes del mundo»: desactivadas, 5 turnos o 3 turnos. Las partidas ya empezadas antes de la v1.7 lo tienen desactivado.
- En la ficha de cada unidad se ve el progreso («💞 Junto a Nombre: 3/5 turnos»).

## Armas (v1.6)

| Arma | Daño base | Alcance | Manos | Particularidad |
|---|---|---|---|---|
| Daga | 4 | 1 | 1 | Ignora 25% de defensa, +1 movimiento |
| Espada | 7 | 1 | 1 | Equilibrada |
| **Hacha** | 8 | 1 | 1 | Más daño que la espada, admite escudo |
| **Katana** | 9 | 1 | 1 | Ignora 20% de defensa |
| **Hacha de batalla** | 13 | 1 | 2 | Ignora 15% de defensa, pesada: −1 movimiento |
| **Lanza** | 8 | 1–2 | 2 | Alcance 2 y sin penalización a quemarropa |
| Arco / Arco largo / Ballesta | 5 / 6 / 10 | 3 / 2–5 / 4 | 2 | Como antes |

Se fabrican en las ciudades (pestaña forja), caen como objetos raros con efectos, y los bots también las usan.

## Renombrar unidades

En la ficha de una unidad, el botón ✏️ (arriba a la derecha) permite cambiarle el nombre (máx. 16 letras). Solo puedes renombrar las tuyas.

## Partidas de días: ausencias, relevos y avisos

**Si alguien deja de jugar.** Si una persona pasa varios turnos sin abrir el juego (se elige en la sala: 1, 2, 3, 5 turnos o nunca), **un bot dirige su ejército** para que no se quede quieto. Ese bot es cauto: farmea criaturas, defiende, forja y recluta, pero **no ataca a otros jugadores**. En cuanto la persona vuelve a abrir el juego **recupera el mando**. Mientras está ausente ya no se espera su «Fin de turno». Ojo: el bot gasta los puntos de habilidad y equipa mejor equipo según su criterio.

**Entrar con la partida empezada.** Con el código, cualquiera puede **ocupar el lugar de un bot** (conserva su ejército, ciudades y progreso). La app muestra la lista de bots disponibles con sus unidades, ciudades y puntos. Si un amigo desapareció del todo, el anfitrión puede pulsar **Liberar plaza** en la lista de jugadores: queda como bot y otra persona puede ocuparla.

**Avisos al celular (notificaciones).** Al empezar a jugar aparece «¿Quieres que te avise…?». Con avisos activados recibes:
- ⏰ cuando empieza tu turno (con resumen de lo que pasó: unidades perdidas, ataques, puntos por gastar),
- ⚔️ cuando otro jugador te ataca (máximo uno cada 5 minutos),
- ⏳ cuando se acaba el tiempo del turno y aún no pulsaste «Fin de turno» (turnos de 2 h o más),
- 📨 cuando te proponen un pacto (y 🤝 cuando se firma o se rompe), 🐺 cuando una horda se dirige a tu ciudad,
- 🤖 cuando un bot toma tu ejército, y 🏁 al terminar la partida.

Requisitos: HTTPS (Render ya lo da). **Android/Chrome**: funciona directo. **iPhone/iPad** (iOS 16.4 o más): hay que **instalar el juego**: Compartir → *Añadir a pantalla de inicio*, y abrirlo desde ese icono; Safari normal no permite avisos. Se pueden desactivar en *Jugadores → Desactivar avisos*.

## Probarlo en tu computador

```bash
npm start
# abre http://localhost:3000 en el navegador (o en el celular, con la IP de tu PC)
```

Pruebas: `npm test` (flujo de un jugador, cifrado de avisos contra el vector oficial, guardado en la nube simulado, ausencias, relevos y avisos, y las reglas nuevas: bots, estaciones, élites, hordas, tesoros, equipo raro, diplomacia, clases, edificios, órdenes, resumen y partidas antiguas) y `npm run sim` (10 bots jugando 150 turnos). Además `node test/e2e.js`, `node test/cdp.js` y `node test/cdp2.js` y `node test/cdp3.js` (interfaz en Chrome).

## Desplegar en Render (gratis)

1. Sube **todo el contenido** de esta carpeta a un repositorio de GitHub (`shared.js`, `engine.js`, `server.js`, `store.js`, `push.js`, `ws-lite.js`, `package.json` y la carpeta `public`).
2. En Render: **New → Web Service**, elige el repositorio.
   - Runtime: **Node** · Build command: *(vacío)* · Start command: `npm start` · Plan: Free
3. Abre la URL que te da Render en el celular de cada amigo. Uno crea la partida y comparte el **código de 5 letras**.

> Variables de entorno (en Render → *Environment*): `ADMIN_KEY` (una clave tuya, para descargar/restaurar copias), `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` (guardado permanente, ver abajo). Opcional: `VAPID_SUBJECT` (tu correo como `mailto:tu@correo.com`, o la URL de tu app; por defecto se usa la URL de Render).

## Guardado en la nube (para que la partida no se pierda)

El plan gratis de Render **duerme el servicio sin visitas y borra los archivos al reiniciar o desplegar**. Para que las partidas de días sobrevivan, el juego puede guardarse en **Upstash Redis** (gratis, sin tarjeta):

1. Crea una cuenta en [upstash.com](https://upstash.com) → **Create Database** (Redis), plan **Free**, región cercana a la de Render.
2. En la base de datos, pestaña **REST API**: copia `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`.
3. En Render → tu servicio → **Environment**: agrega esas dos variables y guarda (Render redespliega).
4. Abre `https://TU-APP.onrender.com/vigia`: debe decir **«☁️ Guardado en la nube: correcto»**.

Cómo funciona: cada partida se guarda comprimida (unos pocos KB) como máximo cada 30 s **y solo si cambió**, y al instante cuando cambia el turno y al cerrar el servidor. Al arrancar, el servidor la recupera y todos entran con su sesión anterior. Si Upstash no responde, el juego sigue funcionando y reintenta. También se guardan ahí las claves de los avisos (si se perdieran, los avisos dejarían de llegar hasta que cada persona vuelva a abrir el juego). Revisa en tu panel de Upstash el límite mensual de comandos: con una partida activa las 24 h y cambios constantes serían unos 86.000 comandos al mes.

Sin Upstash todo sigue funcionando como antes, pero el guardado vive en disco y **se pierde al reiniciar**. Copias manuales (opcional, con `ADMIN_KEY`): descargar `https://TU-APP.onrender.com/api/backup?key=TU_ADMIN_KEY`; restaurar con `curl -X POST --data-binary @aventura-de-almas-backup.json "https://TU-APP.onrender.com/api/restore?key=TU_ADMIN_KEY"`.

Durante un redespliegue pueden perderse los últimos segundos de acciones. Tras un reinicio, el turno en curso recibe unos minutos extra en lugar de avanzar de golpe.

## Mantener el servidor despierto (el celular vigía)

1. En un celular que quede enchufado abre `https://TU-APP.onrender.com/vigia` y pulsa *Mantener pantalla encendida*. Esa página avisa al servidor cada minuto y muestra si el guardado en la nube y los avisos están bien. (El servidor también se auto-avisa cada 9 minutos usando `RENDER_EXTERNAL_URL`.)
2. Alternativa sin celular: un monitor gratuito (p. ej. UptimeRobot) que visite `/health` cada 5 minutos.

## Estructura

```
server.js          HTTP + WebSocket, salas, reloj de turnos, relevos, avisos
engine.js          reglas del juego, mapa, combate, criaturas, bots, ausencias
store.js           guardado (disco y Upstash)
push.js            avisos push (VAPID + cifrado), sin dependencias
ws-lite.js         WebSocket mínimo (sin dependencias)
shared.js          datos compartidos (armas, recetas, criaturas, pathfinding)
public/            index.html (juego), vigia.html, sw.js, manifest, iconos
test/              pruebas
```

## Controles en el celular

- **Tocar una unidad**: la selecciona (casillas azules = a dónde puede moverse, borde rojo = enemigos que puede atacar).
- **Tocar una casilla azul**: mover. **Tocar un enemigo marcado**: atacar (si está lejos, la unidad se acerca sola).
- **Tocar una de tus ciudades**: almacén, forja y reclutamiento.
- Arrastrar para desplazar el mapa; pellizcar para acercar/alejar.
- Barra inferior: unidades (el número rojo = unidades con puntos por gastar), ciudades, registro, jugadores y **Fin de turno**.

## Ajustar el equilibrio

Casi todo está en `shared.js` (armas, criaturas, recetas) y al inicio de `engine.js` (límites, pesos de habilidades de los bots, fórmulas de daño en `calcDamage`).

## 9 personalidades de bots (v1.14)
Ahora hay 9 personalidades, una por cada bot posible de la sala (anfitrión + 9 bots). Cada una cambia cómo construye, a quién ataca, cómo acepta pactos y qué dice en el chat:
- 🌾 Granjero · ⚔️ Conquistador · ⚖️ Equilibrado (las originales)
- 🏹 Cazador: vive de cazar criaturas, rara vez ataca a jugadores.
- 🕊️ Diplomático: acepta casi siempre paz y alianzas.
- 🛡️ Defensor: murallas primero, mucho ejército en casa.
- 🗡️ Saqueador: oportunista, desde el turno 15 ataca a los débiles y a unidades sueltas.
- 🔨 Forjador: herrería primero; ataca cuando ya está bien armado (turno 60).
- 🐉 Cazajefes: va por el Rey Lobo, el Liche y el Dragón.
Al elegir «Personalidad al azar» se reparten sin repetir mientras queden libres (9 bots = 9 personalidades distintas). Los parámetros están en `shared.js` (`PERS[...].b`) y las frases en `botchat.js`.

## Jefes que se recuperan menos (v1.14.1)
Los jefes (Rey Lobo, Liche, Dragón) ahora recuperan solo un 3% de su salud por turno cuando no los golpean (antes 10%, igual que cualquier criatura). Así, un aventurero solo que se retira a curarse ya no ve al jefe volver casi a tope, como pasaba en el reto de una unidad. Las criaturas normales no cambian.

## Jefes ajustables (v1.15)
- Nuevo ajuste del mundo «Recuperación de los jefes»: Lenta (3% por turno, por defecto), Normal (10%) o Ninguna.
- En el reto de una unidad los jefes (Rey Lobo, Liche, Dragón) tienen 60% de vida y 80% de daño.

## Más armas y armaduras (v1.16)
- **Calidad Dracónica** (5.ª): daño ×4,1 y defensa ×5,3 (el Alma era ×3,0 y ×3,8). Se forja o se mejora con 🐉 **escamas de dragón** (las suelta el Dragón de Ceniza; los demás jefes a veces sueltan 1) + almas. El Dragón también puede soltar objetos dracónicos.
- **8 efectos nuevos** (ahora hay 16): armas → 🔥 Fuego (quema 2 turnos), ❄️ Hielo (ralentiza −2 de movimiento un turno), 💥 Crítico (×1,8), 💀 Ejecutor (+daño a enemigos bajo la mitad de vida), 🐺 Cazabestias (+daño a criaturas); armaduras → 💪 Vigor (+% salud), 📚 Erudito (+% experiencia), 🛡️ Bloqueo (probabilidad de reducir a la mitad un golpe).
- **Rareza Legendaria** 🟠: tres efectos, con la potencia más alta. El tercer efecto se añade en la forja (calidad Alma o superior) por 6 almas + 2 escamas. Los jefes, y con poca probabilidad las ruinas y élites, pueden soltar equipo legendario ya hecho.
- **Reforjar** 🔄: cambia un efecto del objeto por otro al azar (2 almas).
- **Sets de armadura** 🧩: 3 piezas de la misma calidad (de las 7 ranuras de defensa, calidad hierro o mejor) dan +salud; 6 piezas dan además defensa, regeneración y (dracónico) espinas. Se ve en la hoja de la unidad.
- Lo que sigue pendiente: engarces/gemas.

## Nueva escala de rareza (v1.17)
La rareza ahora es el número de efectos del objeto (reemplaza la de la v1.16):
| Rareza | Color | Efectos | Para añadir el efecto |
|---|---|---|---|
| Común | ⚪ gris | 0 | — |
| Poco común | 🟢 verde | 1 | 3 almas |
| Raro | 🔵 azul | 2 | 3 almas |
| Épico | 🟣 morado | 3 | 4 almas · calidad Acero o superior |
| Legendario | 🟡 amarillo | 4 | 6 almas + 2 escamas · calidad Alma o superior |
| Mítico | 🔴 rojo | 5 | 9 almas + 4 escamas · calidad Dracónica |
Cada efecto gana potencia con la rareza (sus 5 valores están en `shared.js`, `AFFIX[...].v`). El botín de cofres da sobre todo Poco común/Raro; ruinas y élites un poco más; los jefes dan Épico, Legendario y, con poca probabilidad, Mítico. Los objetos guardados de versiones anteriores conservan sus efectos (la rareza se calcula por el nº de efectos).

## Reto del Rey Demonio (v1.18)
Nuevo modo de juego (se elige en «Ajustes del mundo → Modo de juego»):
- Al empezar, **un jugador al azar** (humano o bot) es el 👑 Rey Demonio. Los demás jugadores quedan **aliados entre sí automáticamente** y en guerra con el Rey; las alianzas no se pueden cambiar ni negociar en este modo.
- El Rey **solo recluta bestias** (Lobo, Oso, Goblin, Esqueleto, Orco, Troll; cada una con su coste en la ciudad) y empieza con 6 bestias de nivel 3. Las bestias no usan equipo ni clases ni protagonista, pero suben de nivel, gastan puntos de habilidad, cargan botín y se curan en ciudad como cualquier unidad.
- **Victoria**: si el Rey cae (sin unidades ni forma de reclutar), gana la alianza (victoria compartida). Si el Rey elimina a todos los demás, gana el Rey.
- Los bots lo entienden: el bot Rey recluta bestias y ataca a todos; los bots aliados siempre atacan al Rey.
- Parámetros en `shared.js` (`KING`): bestias, costes, unidades y nivel iniciales.

### Protagonista del Rey Demonio (v1.18.1)
El Rey Demonio también tiene protagonista (si «Protagonista» está en Sí): al empezar le toca **al azar uno de los tres jefes** (🐺 Rey Lobo, 🧙 Liche o 🐉 Dragón de Ceniza) como su unidad inicial. Tiene la mitad de la vida y el 60% del daño de un jefe salvaje (`KING.boss` en `shared.js`), da +10% de daño y defensa a las bestias cercanas, gana +50% de experiencia y, si cae, vuelve a su ciudad en 3 turnos con 2 niveles menos. No se puede cambiar de protagonista. Sustituye a una de las 6 bestias iniciales.

## Modo «Por equipos» (v1.19)
En «Ajustes del mundo → Modo de juego» elige **Por equipos** y, en el ajuste **Equipos**, si serán **2 equipos** o **5 equipos**.
- Al empezar, los jugadores (humanos y bots) se reparten **al azar y de forma equilibrada** (10 jugadores: 2 equipos de 5, o 5 equipos de 2; con menos jugadores los equipos quedan lo más parejos posible y nunca hay más equipos que jugadores).
- Los compañeros quedan **aliados automáticamente** y los otros equipos son enemigos; las alianzas y pactos no se pueden cambiar en este modo. En «Jugadores» cada uno muestra su equipo (🔶 🔷 🟩 🟪 🟫).
- **Gana el último equipo con jugadores vivos** (victoria compartida para todo el equipo). Los bots atacan siempre a los otros equipos, sea cual sea su personalidad.

## Modo Historia (v1.20)
Nuevo modo cooperativo: «Ajustes del mundo → Modo de juego → Historia». Es una campaña de **8 capítulos (6 hasta v1.37)) dentro de una sola partida**, «La Ceniza del Dragón». Todos los jugadores (humanos y bots) están **aliados contra el mundo** (sin PvP ni diplomacia) y los jefes aleatorios no aparecen: solo los que manda la historia.

| Capítulo | Objetivo (entre todos) |
|---|---|
| 1. El eco de la ceniza | Derrotar 12 criaturas |
| 2. Tierras propias | Que el grupo tenga (jugadores + 3) ciudades |
| 3. Acero y leyenda | Una unidad de nivel 8 y equipar algo de calidad Acero o mejor |
| 4. El rey de los lobos | Derrotar al Rey Lobo (aparece al empezar el capítulo) |
| 5. La noche del Liche | Derrotar al Liche |
| 6. El Dragón de Ceniza | Derrotar al Dragón → **victoria compartida** |

- Al completar un capítulo, **cada capital recibe materiales y un objeto de botín** (mejor cuanto más avanzado), y se cuenta el siguiente capítulo.
- Los jefes salen con un nivel parecido al de tu mejor unidad (con mínimos y máximos por capítulo); si el jefe de un capítulo desaparece, vuelve a aparecer.
- Si cae todo el grupo, la historia termina en derrota.
- Botón 📖 en el mapa: capítulo actual, objetivos con progreso, capítulos anteriores y prólogo. Se abre solo al empezar y al cambiar de capítulo.
- Todos los textos y objetivos están en `shared.js` (`STORY`): se pueden editar o añadir capítulos sin tocar el motor.

## Mundo abierto (v1.21) — fase 1
Modo para un mundo **siempre abierto entre amigos**: «Ajustes del mundo → Modo de juego → Mundo abierto». El anfitrión crea la partida, la inicia (aunque esté solo) y los demás **entran cuando quieran** con el código, incluso días después; cada uno nace en un sitio libre y lejos de los demás (con una zona sin monstruos alrededor).
- **Tamaño:** Grande 120×120, Enorme 160×160 (por defecto) o Gigante 220×220, con más de 100 ciudades neutrales y mucha fauna. Hasta **24 jugadores**, sin bots, sin fin de partida y sin eliminar a nadie.
- **Tiempo:** el mundo avanza solo con el reloj (no hay «Fin de turno»). Al elegir este modo el turno pasa a 1 hora (se puede cambiar). Los jugadores actúan cuando entran; sus unidades se recuperan en cada turno.
- **Sin reclutar:** solo hay **crías** (dos unidades juntas junto a una ciudad tuya; viene activado). Si te quedas sin unidades, unos refugiados te acompañan; si pierdes también tus ciudades, vuelves a nacer en otro lugar.
- **Ciudades:** se pueden conquistar, pero **si pasan N turnos sin unidades tuyas cerca (≤ 2 casillas) vuelven a ser neutrales** (12, 24, 48 o 96 turnos; avisa 3 turnos antes). Una capital abandonada queda como «Ruinas de …».
- **Monstruos:** salen de **cualquier nivel al azar** (más bajos que altos) y **ya no suben con el tiempo**; los jefes salen con nivel al azar entre 5 y 15.
- La diplomacia (paz y alianzas) sigue disponible. El chat funciona para todo el mundo.
- Recomendaciones: un celular o computador «vigía» conectado mantiene Render despierto, pero **si el servidor se reinicia o subes una versión nueva, el mundo se reinicia** (en Render gratis el disco es temporal). Con «Gigante» cada actualización de estado pesa ~100 KB: para muchos jugadores es mejor «Enorme».

## Tutorial, modos rápidos y resumen final (v1.22)

- **Tutorial**: la primera vez que entras a una partida aparece una guía de 7-8 pasos (mover, combatir, ciudades, crías, fin de turno, y un paso extra según el modo). Se puede saltar y se recuerda en el dispositivo. El botón ❓ la vuelve a abrir.
- **Modos rápidos** (lobby, anfitrión): Clásica, Rápida, Épica, Reto, Equipos, Rey Demonio, Historia y Mundo abierto. Un toque aplica todos los ajustes del modo; los ajustes no nombrados vuelven a su valor por defecto y se pueden afinar después. Definidos en `PRESETS` (shared.js).
- **Resumen final**: al terminar la partida aparece 📊 con clasificación (puntos, criaturas, jefes, jugadores derrotados, ciudades, mejor unidad) y premios. El servidor lo calcula en `summary(g)` (engine.js) y viaja en el estado como `sum`.

## Engarces, gemas y tipos de final (v1.23)

**Gemas y engarces**
- 6 gemas (🔴 rubí, 🔵 zafiro, 🟢 esmeralda, 🟡 topacio, 🟣 amatista, ⚪ diamante) en 3 calidades (astillada, normal, perfecta). Se guardan como materiales (`rubi1`, `rubi2`, `rubi3`…), así que se llevan en la mochila, se depositan y se retiran como el resto.
- Cada gema da un efecto distinto en armas y en armaduras (ej. rubí: +daño en arma, +salud en armadura).
- Los objetos raros salen con 0-3 engarces según su rareza; los demás se perforan en la forja (pestaña Mejorar; cuesta acero/alma y exige calidad mínima). Máximo 3.
- Se engasta una gema del almacén en un engarce libre; si no hay, se elige cuál sustituir (la vieja se pierde). 3 gemas iguales se funden en 1 de la calidad siguiente.
- Botín: jefes (casi siempre, 2), élites y criaturas normales (a veces, más con el nivel), cofres y ruinas. Las gemas se guardan antes que los materiales para que no se pierdan con la mochila llena. Los bots también las engastan.

**Tipos de final** (ajuste «Tipo de final», modos Normal y Reto de una unidad)
- Último en pie (por defecto), Por tiempo (40 turnos si no hay otro límite), Dominación (la mitad de las ciudades 4 turnos seguidos), Cazajefes (2 jefes; aparecen más a menudo), Campeón (unidad a nivel 12) y Carrera de puntos (600).
- El progreso se muestra en la hoja de Jugadores y se avisa en el registro.

## v1.23.1
- Nivel máximo de unidad: de 20 a **53**, justo lo necesario para llenar todas las habilidades (suma de topes = 53, 1 punto por nivel).

## Crías con herencia (v1.24)
- La cría hereda el mejor bonus de nacimiento de sus dos padres y le suma el bonus base (+10 salud, +2 daño): cada generación es más fuerte que la anterior (gen. 1: +10/+2, gen. 2: +20/+4, …). Se muestra la generación en la hoja de la unidad y en el aviso de nacimiento. El protagonista que reaparece conserva su generación.

## Comercio entre jugadores (v1.25)
- En la hoja de Jugadores, junto a quien tengas en paz o alianza, aparece 🛒 Comerciar: eliges tu ciudad de salida, lo que das (materiales, gemas y/o un objeto) y lo que pides (materiales y gemas).
- Lo que ofreces queda en depósito (sale de tu ciudad). El otro jugador acepta (la mercancía llega a la ciudad suya que tenga lo que pides; lo que pides llega a tu ciudad de salida), rechaza, o la oferta caduca a los 5 turnos; en los dos últimos casos se devuelve todo. Máx. 3 ofertas pendientes por jugador. No hay comercio en el Reto de una unidad.
- Los bots (y los jugadores ausentes) aceptan tratos que valgan al menos un 90% de lo que piden (valores: cuero/hueso 1, hierro 1,5, acero 3, alma 4, escama 8, gemas 5/14/40) y rechazan los abusivos. Los bots no proponen tratos.
- Código: `doTrade`, `tradeAccept`, `tradeTick` (engine.js); estado `trades` en el snapshot.

## Eventos del mundo: clima, torneos y mercaderes (v1.26)
Ajuste «Eventos del mundo»: Clima + torneos + mercaderes (por defecto) / Solo clima / Nada.
- **Clima** (☀️ despejado, 🌧️ lluvia, ⛈️ tormenta, 🌫️ niebla, 🌨️ ventisca): cambia cada 2-4 turnos según la estación y se ve junto al turno. Lluvia: armas a distancia −25% y el fuego no quema. Tormenta: −1 de movimiento, distancia −35%, magia (bastón/varita) +25%. Niebla: sin críticos y la distancia alcanza 1 casilla menos. Ventisca (solo invierno): −1 de movimiento y el hielo ralentiza siempre. Las armas cuerpo a cuerpo no se ven afectadas por la lluvia.
- **Torneos** 🏟️: desde el turno 10 y cada 18 turnos aparece una arena en el mapa (visible para todos) durante 4 turnos. Al terminar gana la mejor unidad (nivel, daño, defensa, salud) que esté en la arena o pegada a ella: 2 gemas, un objeto raro y experiencia (lo que no cabe en la mochila va a la capital). Los bots no acuden (todavía). Sin torneos en Historia.
- **Mercaderes ambulantes** 🛒: cada 8 turnos aparece uno (hasta 3; más en Mundo abierto), se queda 7 turnos y deambula. Con una unidad pegada a él, toca el mercader para ver sus ofertas: gemas, lotes de materiales, un objeto raro y un mapa del tesoro (crea un cofre cercano). Se paga con lo que lleva la unidad en la mochila; cada oferta se vende una sola vez. Los bots no compran.

## Ciudades de 3×3 con edificios visibles (v1.27)
- Cada ciudad ocupa un **solar de 3×3** (el centro sigue siendo la casilla de la ciudad; el solar nunca es agua ni montaña). En el mapa se dibuja el suelo, la torre del homenaje (crece con las mejoras) y los edificios: 🔨 herrería (oeste), 🏕️ cuartel (este), 🐴 establo (norte, cuando la ciudad tiene su carreta), 🧱 murallas de piedra alrededor con puerta al sur y 🔭 atalayas en las esquinas. Cada edificio cambia de aspecto en el nivel 2 (herrería con chimenea, cuartel con tienda de guerra, muralla más gruesa con torreones, atalaya más alta con tejado dorado y bandera).
- Las **mejoras no se pierden al conquistar** una ciudad ni cuando vuelve a quedar neutral: las conserva quien la tome.
- **Bonos al estar en la ciudad** (`CITY_GUARD` en shared.js): contra jugadores +8 de defensa en el centro y +4 en el anillo de 3×3. Contra hordas que asaltan la ciudad: +10/+6 de defensa y +30%/+20% de ataque para quien la defiende.

## Más clases y armas (v1.28)
**6 armas nuevas** (se forjan, salen de botín y las usan los bots): 🤺 Estoque (dos ataques por turno; el segundo hace 60%), 🔨 Maza (35% de aturdir: −2 de movimiento un turno), 🪃 Bumerán (alcance 3, una mano), 🪢 Látigo (alcance 2 sin penalización a quemarropa, +1 movimiento, una mano), 🌾 Guadaña (+30% de daño a enemigos por debajo de la mitad de salud, dos manos) y 🔮 Orbe (mágica: alcance 3, ignora 20% de defensa, una mano). Las armas mágicas (báculo, varita, orbe) usan ahora la marca `magic` en `KINDS`.

**6 clases nuevas** (nivel 6, 2 especializaciones cada una a nivel 12): 😡 Berserker (Frenesí, Titán), ⚜️ Paladín (Cruzado, Inquebrantable), 🥋 Monje (Puño de hierro, Maestro zen), 🎵 Bardo (Trovador, Juglar), ⚗️ Alquimista (Toxicólogo, Boticario) y 🌋 Elementalista (Piromante, Criomante; sus golpes queman o ralentizan: nuevos efectos de clase `fuego` y `hielo`). En total hay 15 clases.

## Más criaturas y jefes (v1.29)
- **Pacíficas** (no atacan; se defienden si las atacas): 🐇 conejo, 🐐 cabra montés, 🐂 toro (golpea fuerte), 🐢 tortuga gigante (mucha defensa).
- **Agresivas**: 🦇 murciélago, 🐍 serpiente, 🕷️ araña gigante, 🦂 escorpión, 🥷 bandido, 🧟 zombi, 👻 fantasma (ataca a distancia 2, deja almas) y 🗿 gólem de piedra (lento y muy duro). Salen en las zonas de las tablas de fauna (normal, pacífica y agresiva); las zonas lejanas traen las más peligrosas.
- **Jefes nuevos** (4, ahora hay 7): 🐃 Minotauro del Laberinto, 🐲 Hidra de las Ciénagas (a distancia 2), ⛰️ Coloso de Piedra (lentísimo y blindado) y 🧛 Conde Vampiro. Aparecen al azar junto a los anteriores; en el modo Historia siguen los tres de siempre.
- Reto del Rey Demonio: su protagonista puede ser cualquiera de los 7 jefes y ahora también puede reclutar 🕷️ arañas, 🧟 zombis y 🗿 gólems.

## Mazmorras (v1.30)

- Entradas 🕳️ repartidas por el mapa, de 5 niveles (Cueva → … → el más profundo). Cuanto mayor el nivel, más duras las criaturas, más trampas y más botín.
- Al entrar, la unidad pasa a otra "instancia" (una franja subterránea bajo el mapa, aislada por muros). La puerta 🚪 te devuelve al sitio por el que entraste.
- Cada mazmorra tiene 6 salas: criaturas, tesoros 💎 y trampas ⚠️ ocultas (se descubren al pisarlas).
- Al fondo hay un jefe con recompensa extra. Despejada, se reabastece a los 20 turnos.
- Las unidades dentro solo las ve su dueño. (Desde v1.33 los bots sí entran, ver abajo.)

### Fortaleza del Rey Demonio (v1.30.1)
En el modo «Reto del Rey Demonio», la ciudad del rey se dibuja como fortaleza oscura: suelo carmesí, torres de pinchos, antorchas 🔥, volcán y 😈 sobre el torreón. Los edificios (muralla, herrería, cuartel, atalayas) se siguen viendo.

## Ciudades rediseñadas (v1.31)
- Las unidades dentro de una ciudad son fichas pequeñas en la esquina de su casilla; un solo contador ⚔ n por dueño aparece en el borde del solar.
- Edificios con más detalle: herrería con chimenea humeando, cuartel con almenas y bandera, establo con valla y heno, casas con tejado.
- La ciudad crece con las mejoras: aldea (1 casa) → pueblo → ciudad (4 casas, más casitas, calles y plaza).
- Muralla con almenas, puerta con portón y torreones en el nivel 2.

## Mazmorras con otra cara (v1.32)
- Muros de ladrillo con grosor, suelo de losas con grietas, sombra bajo los muros y vacío negro fuera de las salas.
- Antorchas en las paredes con brillo cálido, y un halo de luz alrededor de tus unidades dentro de la mazmorra.
- Cinco temas por nivel: cueva, catacumba, cripta, fuego y abismo. La sala del jefe se tiñe de rojo.
- Tesoros 💎 con brillo dorado y trampas ⚠️ con aro rojo; lo no explorado queda mucho más oscuro.

## Bots con más vida (v1.33)
- **Mazmorras:** los bots que las prefieren (Cazador y Cazajefes sobre todo; Equilibrado, Saqueador y Forjador a ratos) forman un grupo de hasta 5, eligen la mazmorra más difícil que les convenga, entran, matan solo lo que pueden vencer, recogen tesoros y salen si se debilitan.
- **Torneos:** según su personalidad mandan a sus 2 mejores unidades a la arena.
- **Mercaderes:** los que comercian (Granjero, Diplomático, Forjador) van a comprar, pagando con el excedente de sus almacenes.
- **Ánimo:** el bot que va muy por detrás se vuelve *cauto* (más paz, menos ataques); el que domina se vuelve *ambicioso* (ataca antes, valora más las ciudades). Lo comenta en el chat.
- **Memoria:** cada bot recuerda quién lo atacó (rencor) y quién le hizo tratos o pactos (gratitud). Con rencor ataca aunque sea pacífico y rechaza la paz; con gratitud acepta pactos más fácil y no ataca. Ambos se desvanecen con el tiempo.
- **Frases:** unas 14 situaciones nuevas por personalidad (mazmorras, torneos, mercaderes, ánimo, rencor, lealtad, jefes abatidos) y variantes para partidas largas.

## Versión visible, efectos y sonido (v1.34)
- La versión aparece en la pantalla de inicio y en la sala de espera (se lee de `/api/version`), para saber qué hay desplegado en Render.
- Efectos en el mapa: números flotantes de daño (rojo) y curación (verde), «⬆ Nv.N» dorado al subir de nivel y ✖ cuando algo cae a la vista.
- Sonido sintetizado (sin archivos): golpe, herida, muerte, subida de nivel, nuevo turno y entrada a mazmorra. Botón 🔊/🔇 para silenciarlo (se recuerda).
- Equilibrio: los jefes de las mazmorras de nivel 1 y 2 bajan un nivel (troll 6→5 y 9→8) porque quedaban muy por encima del nivel recomendado.

## Combate y progresión (v1.35)

- **Balance de clases y armas** ajustado con simulaciones de duelos (`node tools/balance.js agg|cagg`): Mago +18 % (antes +30 %), Orbe base 8, y recortes a las clases que dominaban 1c1. Los duelos no miden veneno/quemadura/invocaciones/auras, así que apoyos e invocadores se ven peor en la tabla de lo que son en partida.
- **Jefes con fases**: al bajar de vida cambian de fase (+25 % de daño por fase, `c.ph`) y los jefes de mazmorra (`bd`) escalan con el nivel del grupo.
- **Tumbas y resurrección**: al caer ante una criatura, la unidad deja una 🪦 tumba (30 turnos) con su equipo y mochila; cualquiera puede recogerla (o saquearla). Queda una lápida en «🪦 Caídos» de la ciudad: se resucita pagando almas + huesos (`reviveCost`), vuelve tras 2 turnos. Los bots también resucitan.

## Iglesia y ángel guardián (v1.36)

- Nuevo edificio **⛪ Iglesia**, de nivel 1 a 5 (los demás siguen en 2). Por nivel: **+2 de defensa** a quien esté en la ciudad o pegado a ella (+1 por nivel a 2 casillas; se combina con la muralla tomando el mejor de los dos) y **−8 % de coste en huesos y almas** al reclutar, resucitar caídos, invocar y reclutar bestias del Rey Demonio (−40 % al nivel 5).
- **Nivel 5: 👼 Ángel guardián.** Vive en la ciudad (no es una unidad: no cuenta para el límite, no se controla y nadie puede atacarlo ni herirlo). Cada turno, antes de que actúen las criaturas, vuela hasta la criatura más cercana en 7 casillas (prefiere las que asaltan la ciudad y los jefes) y la golpea 2 veces (38 de daño, 30 % perforación). **Solo daña criaturas**, nunca a jugadores. El botín que consigue va al almacén de la ciudad. Si la ciudad cambia de dueño, el ángel sirve al nuevo; si queda sin dueño, desaparece.
- Ajustes en `S.CHURCH` y `S.ANGEL` (shared.js). Los bots también construyen iglesias.

## Carreta-estación y invocaciones (v1.37)

- **🛒 La carreta es ahora una estación de suministros andante** (mini ciudad): cualquier unidad tuya pegada a ella puede **dejar y tomar materiales y objetos** (hasta su capacidad de 150) y **cambiar de equipo** (equipar/quitar) igual que junto a una ciudad. Bono pequeño: **+2 de defensa** y **+12 % de salud por turno** para las unidades pegadas (no se acumula con el +25 % de curación de una ciudad; en una ciudad manda la ciudad). La propia carreta sigue cargándose en las ciudades.
- **Invocaciones en mazmorras (v1.37.1):** se quitó la restricción: las invocaciones **sí entran en mazmorras**. Las que estén a 3 casillas o menos del invocador entran con él, y salen con él al salir (también pueden entrar/salir por su cuenta). La carreta sigue sin entrar.
- **Ángel guardián con nombre:** al aparecer se llama **Elizabeth** o **Nathaly** (al azar) y conserva el nombre; se muestra bajo el ángel en el mapa y en los avisos.

## Economía, modos y comodidad (v1.38)

**Economía**
- **Producción de las ciudades:** cada ciudad con dueño produce materiales por turno según el terreno a 3 casillas (bosque/pradera → cuero, colinas/montaña → hierro, desierto → hueso), la capital (+) y sus edificios (herrería → hierro, cuartel/iglesia → hueso, atalaya → cuero). Se acumula en fracciones y se entrega al llegar a 1; se ve en la hoja de la ciudad («🏭 Produce por turno»). Ajuste del mundo «Producción de las ciudades»: Normal / Baja (la mitad) / Apagada (solo botín). Un mundo ya guardado empieza a producir al actualizar.
- **Referencia de precios en el comercio:** valor de cada material (`S.MAT_VAL`) y de los objetos (`S.itemVal`); la hoja de comercio muestra lo que das y lo que pides con un aviso. Los bots usan los mismos valores.
- **Rey Demonio:** su producción de huesos se duplica.

**Modos**
- **Historia: 8 capítulos.** Nuevos «El refugio sagrado» (iglesia nivel 3) y «Bajo la tierra» (despejar una mazmorra), antes del Rey Lobo. Una campaña ya empezada se desplaza de capítulo al actualizar.

**Comodidad**
- **📚 Manual** dentro del juego (referencia por secciones plegables) y pestaña **🔔 Avisos**: elige qué notificaciones recibir (inicio de turno, ataques, chat, pactos/hordas, recordatorio). Se guardan en el servidor.
- **Registro con filtros** (Combate, Ciudad, Pactos y comercio, Mundo), agrupado por turno y con 150 eventos.

## Taller del constructor, carreteras y estaciones de suministros (v1.39)

- Nuevo edificio **🏗️ Taller del constructor** (niveles 1–2). Con él puedes **contratar un 👷 constructor** (máximo uno por ciudad; no cuenta como unidad, no ataca ni sube de nivel; se va si pierde su ciudad). Los materiales de sus obras salen del almacén de su ciudad.
- **Nivel 1 — carreteras:** el constructor traza una carretera en la casilla donde está (1 cuero + 1 hierro, una obra por turno; solo sobre pradera, bosque, colinas o desierto y fuera de las ciudades). Cruzar una casilla de carretera cuesta solo **0,5 de movimiento** (para todas las unidades, también en el alcance que se marca en pantalla).
- **Nivel 2 — 📦 estaciones de suministros:** un tipo de carretera (8 hierro, 3 acero, 6 cuero) que se levanta sobre una carretera a 2 casillas o menos de una ciudad tuya. **Las ciudades de un mismo dueño que tengan una estación cerca comparten un único inventario** (al unirse se suman sus almacenes). Si una ciudad se pierde, se conquista o queda abandonada, deja de compartir y no se lleva nada; la otra conserva el inventario común. Al guardar y cargar se conserva.
- Los bots construyen el taller (si tienen 2+ ciudades), contratan constructor y unen sus ciudades con carretera y estaciones.
- Cliente: carreteras y estaciones dibujadas en el mapa, taller visible en la ciudad, hoja del constructor con botones «Trazar» y «Levantar», botón «Contratar» en la ciudad, sección nueva en el manual.

## Pixel art — fase 1: unidades y criaturas (v1.40)

- Las unidades dejan los emojis y se dibujan como **sprites de 16×16 píxeles**: soldado con su **arma en la mano** (17 armas distintas), **color del equipo** en la ropa y la base, y **casco y pechera que cambian de color según la calidad** (cuero, hierro, acero, alma, dracónico). También se ven así las unidades de otros jugadores.
- Las **27 criaturas**, las invocaciones y bestias (reusan el sprite de su criatura), la **carreta**, el **👷 constructor** y el **ángel** tienen sprite propio.
- Escalado en múltiplos enteros y sin suavizado, para que los píxeles queden nítidos en el móvil. Si falta un sprite, se usa el emoji de antes.
- Pendiente: terreno (fase 2) y ciudades, edificios y efectos (fase 3). Las hojas y paneles siguen con emojis.

## Pixel art — fase 2: terreno (v1.41)

- Pradera, bosque, colinas, montaña, desierto y agua se dibujan como **losetas pixel art de 16×16**, con 3 variantes por tipo repartidas según la casilla para que el mapa no se vea repetido (flores en la pradera, pinos y árboles, montículos, picos nevados, cactus).
- El **agua se anima** (las olas se mueven cada ~0,7 s).
- Las mazmorras y el minimapa no cambian. Pendiente: ciudades, edificios y efectos (fase 3).

## Pixel art — fase 3: ciudades, edificios, sitios y efectos (v1.42)

- **Ciudades:** casas (4 colores de tejado y pared; grises si la ciudad está en ruinas), 🔨 herrería con chimenea y fuego, cuartel con bandera del color del jugador, establo, atalayas, iglesia (tejado dorado desde el nivel 4, vidrieras azules y aureola en el 5), taller del constructor (con grúa en el nivel 2) y torre del homenaje/castillo con la bandera de tu color. Las ciudades neutrales muestran un castillo en ruinas. La muralla se mantiene dibujada con almenas.
- **Mapa:** cofres, ruinas, tumbas, tesoros de mazmorra, trampas, entradas y puertas de mazmorra, estaciones de suministros (caja), mercaderes (puesto) y arena del torneo tienen su sprite.
- **Efectos:** el anillo de impacto ahora es una ráfaga de píxeles.
- Se mantienen en estilo anterior: la fortaleza del Rey Demonio, las hojas y paneles (emojis) y el minimapa.

## Asedios, botín de aldeas y crías (v1.43)

- **Asedios** (ajuste del mundo «Asedios», activado por defecto en partidas nuevas; las partidas ya empezadas siguen sin asedios):
  - Edificio nuevo **🛠️ Taller de asedio** (nv. 1: 🐏 arietes; nv. 2: ☄️ catapultas; máx. 2 máquinas por ciudad; no cuentan como unidad). El ariete rompe la muralla pegado a ella; la catapulta, desde 3–4 casillas del centro.
  - La **muralla tiene vida** (300 en nivel 1, 800 en nivel 2). Con la muralla en pie **no se puede entrar** a la ciudad; al llegar a 0 se abre una **brecha** (y se pierde su bono de defensa) hasta que el dueño la **repara** (devuelve la mitad, una vez por turno, con materiales). Si no hay cerco, la muralla herida se regenera un 10% por turno.
  - **Cerco**: con 2 o más enemigos a 3 casillas o menos, la ciudad no produce ni recluta y cuenta turnos de cerco; tras 6 turnos, las unidades dentro pasan hambre (−8% de salud por turno). Una carreta propia a 2 casillas frena el cerco.
  - Las **atalayas** disparan a las máquinas de asedio cercanas (y a cualquier enemigo si la ciudad está en cerco).
  - Los bots reparan sus murallas y los agresivos construyen máquinas y rompen murallas de ciudades enemigas cercanas.
- **Aldeas neutrales**: al capturar una por primera vez ganas una **construcción de nivel 1 al azar** y un **soldado de nivel 3** (una sola vez por aldea; no en el reto de una unidad).
- **Crías**: nacen con el **nivel promedio de sus padres** (con los puntos de habilidad correspondientes), además del bono de nacimiento.

## Mundo abierto — fase 2 (v1.44)

Todo esto solo en el modo Mundo abierto. Se abre desde el botón **🌍** del mapa (Gremio · Ranking · Jefe mundial).

- **Regiones por peligro**: según la distancia al centro del mapa hay 🌿 Tierras seguras (monstruos hasta ~30% de su nivel máximo), 🌲 Tierras medias (~65%, botín ×1,25) y 🔥 Tierras salvajes (hasta el 100%, botín ×1,6). Los jugadores nuevos nacen en las seguras (o en las medias si no hay sitio). La hoja de cada unidad muestra en qué región está.
- **Protección de novato**: 24 turnos tras llegar (o tras empezar de nuevo). Nadie puede atacarte ni pisar tus ciudades, y tú tampoco puedes atacar a jugadores. Se puede terminar antes desde el menú 🌍.
- **Jefes mundiales**: cada 48 turnos (el primero a los 24) aparece un jefe con 2,5× de vida y +25% de daño en las tierras salvajes, avisado a todos con su posición; se retira a los 72 turnos. Todos los que le hagan daño reciben materiales, una gema y experiencia en su ciudad (más cuanto mayor sea su parte del daño); el que más daño haga se lleva además un objeto raro.
- **Ranking global**: tu puesto, los 15 primeros y los mejores gremios.
- **Gremios**: hasta 8 jugadores. El líder invita; los miembros son **aliados permanentes** (no se atacan y comparten visión). Si dos ciudades del gremio están a 12 casillas o menos, las unidades cerca de cada una ganan **+2 de defensa** (territorio del gremio). La etiqueta `[TAG]` sale en las listas de jugadores. Se puede salir o expulsar; si se va el líder, pasa al siguiente miembro.

## Historial por turnos (v1.45)

- Botón **📈** (también en la hoja de Jugadores): gráfica de **puntos, unidades o ciudades** por turno de los 8 mejores jugadores (y la tuya), con una línea amarilla en el turno elegido.
- **Turno a turno** (◀◀ ◀ ▶ ▶▶): la clasificación de ese turno y **qué pasó** en él (tu registro más la crónica pública del mundo, sin repetir).
- El servidor guarda el estado de cada turno (hasta 500; al pasar, se aclara la parte antigua) y una **crónica pública** de los últimos 400 sucesos grandes (ciudades, jefes, historia, estaciones, duelos y avisos del mundo), que dura mucho más que el registro. Las partidas antiguas cargan sin problema y empiezan a anotar desde ahora.


## v1.46 — Mochilas, prioridad de botín y mercader equilibrado
- **Mochila base de 45 espacios** (antes 30).
- **🎒 Objeto equipable «Mochila»**: nuevo hueco de equipo que amplía el inventario de la unidad que la lleva. Espacios extra según el material: cuero +6, hierro +10, acero +15, alma +21, dracónica +30. Se forja en la ciudad (3 de material), cae como botín raro y se puede encantar/engastar como el resto. No da defensa y no cuenta para los sets de armadura. No puedes quitártela (ni cambiarla por una peor) si la carga no cabría sin ella.
- **Prioridad del botín**: los objetos raros van primero, luego los materiales por valor (gemas, escamas, almas, acero…) y al final hierro, hueso y cuero. Si la mochila está llena, se **descarta cuero/hueso (lo más barato)** para hacer sitio a lo valioso en vez de perderlo; lo barato nunca desplaza a lo caro. El mensaje de botín avisa de lo descartado. Vale para criaturas, jefes, cofres/sitios y tumbas.
- **Mercader**: los precios se calculan con el valor real (recargo ×1,3): los objetos cuestan según su material y efectos (mitad almas, mitad acero), el lote de hueso (que nadie quería) se cambia por lotes útiles, el mapa del tesoro cuesta 8 de hierro y **cada compra encarece un 10 % lo que queda** en el carro.


## v1.46.1 — Pruebas estables
- Las pruebas usan ahora una **semilla fija** (`test/seed.js`): cada ejecución da el mismo resultado. Para cazar fallos raros: `ADA_SEED=7 node test/features4.js`, o `ADA_RANDOM=1` para azar real.
- Corregidas las causas de fallos intermitentes: tumbas buscadas por nombre (los nombres se repiten entre jugadores), reintento de la prueba de recuperación de criaturas que nunca reintentaba, el Rey Demonio puede contratar constructores (no cuentan como unidades normales) y esperas fijas de la prueba de servidor (ahora con margen y espera por condición).
- Comprobado con 7 semillas distintas en todos los archivos de pruebas: sin fallos.


## v1.47 — Equilibrio de clases y panel «Más»
- **Equilibrio de clases** (duelos 1c1 con `tools/balance.js`, sin clima y con semilla): antes las clases de combate iban del 21 % al 88 % de victorias; ahora entre ~45 % y ~72 %. Se bajó a berserker, monje, duelista, paladín, guardián y asesino (daño, regeneración, defensa, espinas) y se subió a cazador, nigromante, elementalista, mago/arcano y envenenador. Las descripciones del juego se actualizan solas. Las clases de apoyo/invocación (bardo, sanador, invocador) no se miden en duelos 1c1 porque su valor está en el equipo y las invocaciones.
- La herramienta de equilibrio ya no depende del clima aleatorio de la arena. La prueba exige que la mejor clase quede por debajo del 80 % y la peor por encima del 35 %.
- **Panel «Más»** en la barra inferior: sonido, cómo se juega, manual, chat, jugadores, historia, mundo, historial y resumen. Los botones redondos flotantes ya no tapan los «+» de las estadísticas: solo quedan 🏠 y «siguiente unidad», y se ocultan mientras hay una hoja abierta. El aviso rojo de «Más» suma ofertas de jugadores, chat sin leer y avisos del mundo.


## v1.48 — Teología de las Guardianas y nuevo ángel
- **Historia con fe propia:** en este mundo todos adoran a dos ángeles, **Elizabeth** (el Alba que sana) y **Nathaly** (la Vigía que nunca duerme). Hace mil años encadenaron al Dragón de Ceniza y prometieron volver cuando el volcán despertara. El prólogo, los textos de cada capítulo y los finales (victoria y derrota) cuentan esa creencia: altares de dos velas en cada aldea, la plegaria «Elizabeth, enciende el alba; Nathaly, guarda la noche», el Liche como hereje que quiere apagar las velas, el Dragón como el mismo que ellas encadenaron.
- **Capítulo nuevo (ahora 9): «El milagro de las Guardianas»**, entre «Bajo la tierra» y el Rey Lobo: levantar una iglesia de nivel 5. Al lograrlo desciende el ángel de la ciudad (que ya se llamaba Elizabeth o Nathaly) y se cuenta la escena. Premio: almas, acero, una escama y un objeto raro. Las historias guardadas en curso a partir del capítulo 6 se corren un capítulo.
- **Nuevo sprite del ángel:** una chica de **rizos negros** (con reflejos para que se vean los rizos) y **ojos marrones**, vestido blanco con cinto dorado, alas y halo.


## v1.49 — Trueque de materiales
- Nueva sección **♻️ Trueque** en la pestaña Almacén de cada ciudad tuya: cambia el sobrante barato por material superior, con pérdida para que no se rompa la economía. Botones ×1, ×10 y «Todo».
  - 10 cuero → 1 hierro · 10 hueso → 1 hierro
  - 8 hierro → 1 acero
  - 6 acero → 1 alma
  - 8 alma → 1 escama de dragón
- Con 1000 de cuero y 1000 de hueso salen 200 de hierro, que se pueden cambiar por 25 de acero. Las tasas están en `CONVERT` (`shared.js`) y se pueden ajustar sin tocar el motor.
- Solo en ciudades propias; la prueba comprueba que cada paso siempre pierde valor.


## v1.50 — Invocaciones por unidad
- El límite de invocaciones ya no es 2 por jugador sino **2 por cada invocador o nigromante**. Con tres invocadores puedes tener hasta 6 invocaciones. Siguen costando huesos, no ocupan puestos del tope de unidades y se desvanecen si su invocador cae.
- Los bots también lo aplican por unidad.


## v1.51 — La campaña pasa a 16 capítulos
Siete capítulos nuevos para el modo Historia, que ahora usa todos los jefes del juego y sigue contando la fe en Elizabeth y Nathaly:
- **Peregrinos del alba** (tras «Tierras propias»): despejar los caminos, 25 criaturas más.
- **El laberinto sellado** (tras el milagro de las Guardianas): jefe **Minotauro del Laberinto**, el guardián que la ceniza enloqueció.
- **La Hidra de las Ciénagas** (tras el Rey Lobo): jefe **Hidra**, que envenena las fuentes benditas de Nathaly.
- **La vigilia de las velas**: una unidad de nivel 12 con equipo de calidad Alma o mejor.
- **El Conde de la noche eterna**: jefe **Conde Vampiro**, que apaga las velas de los altares.
- **El Coloso caído**: jefe **Coloso de Piedra**, las estatuas de las Guardianas corrompidas.
- **La víspera del Dragón** (tras el Liche): ciudades del grupo (jugadores + 6) y una unidad de nivel 15.
Orden completo: eco de la ceniza → tierras propias → peregrinos → acero y leyenda → refugio sagrado → bajo la tierra → milagro de las Guardianas → laberinto → Rey Lobo → Hidra → vigilia → Conde → Coloso → Liche → víspera → Dragón de Ceniza. Cada capítulo da premio (materiales y un objeto raro, mejor cuanto más avanzado). Las historias guardadas en curso conservan el número de capítulo, así que pueden quedar en un capítulo distinto del que tocaba; lo más seguro es empezar una campaña nueva. La prueba de la campaña ahora recorre todos los capítulos según el tipo de objetivo, así que añadir más ya no la rompe.


## v1.52 — Mordedura de vampiro 🧛
- **Contagio:** cuando el **Conde Vampiro** golpea a una unidad tuya y no la mata, hay un **25 %** de que la muerda y se convierta en vampiro. Sigue siendo tuya, conserva su clase, nivel y equipo, y avisa en el registro.
- **Ventaja racial del vampiro:** +10 % de daño, roba el 20 % de la vida que hace y se regenera un 3 % por turno (se suma a lo que ya tenga por su clase). Se ve con 🧛 junto al nombre y sobre el sprite en el mapa.
- **Quién se libra:** invocaciones, carretas, constructores, bestias del Rey Demonio, y cualquier unidad que esté a 2 casillas o menos de una ciudad tuya con **iglesia de nivel 2 o más**.
- **Purificar:** si no quieres el vampirismo, junto a una ciudad tuya con iglesia (cualquier nivel) el botón ✨ Purificar en la ficha de la unidad cuesta 3 almas (la iglesia lo abarata).
- Los números (probabilidad, ventajas, protección, coste) están en `VAMP` de `shared.js`; la lista `by` permite que otras criaturas contagien en el futuro.

## v1.53 — Cuentas 👤

Opcional: con una cuenta (correo + contraseña) ves las mismas partidas desde cualquier dispositivo. Seguir como invitado funciona igual que antes.

- **Registro** con nombre, correo y contraseña (mín. 8). Se confirma el correo con un **código de 6 dígitos** (caduca en 15 min, 5 intentos).
- **Entrar** desde otro dispositivo trae tus partidas; las que ya tenías como invitado se añaden a la cuenta al registrarte/entrar.
- **Olvidé mi contraseña**: código por correo; al cambiarla se cierran las demás sesiones.
- Contraseñas con scrypt, sesiones de 90 días por dispositivo (solo se guarda su hash), límites de intentos por correo e IP.
- Código en `accounts.js`; las cuentas se guardan en el mismo almacén que las partidas.

### Lo que necesitas configurar en Render
1. **Upstash (imprescindible para que las cuentas no se pierdan).** El disco de Render gratis se borra al reiniciar, y con él las cuentas. Crea una base gratis en upstash.com (Redis) y añade en Render → Environment: `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN` (de la pestaña REST API). Tus partidas también se guardarán ahí.
2. **Correo (para verificación y recuperación)** con Brevo (gratis, ~300 correos/día): crea cuenta en brevo.com → verifica un remitente (tu Gmail sirve para pruebas) → SMTP & API → crea una API key. En Render: `BREVO_API_KEY`, `MAIL_FROM` (el remitente verificado) y opcional `MAIL_FROM_NAME`.
   - Sin Brevo: las cuentas funcionan **sin verificar el correo y sin recuperar contraseña** (si la olvidas, se pierde el acceso).
   - Los correos de Gmail pueden caer en spam al principio; para publicar el juego conviene un dominio propio verificado en Brevo.

Pruebas: `test/features11.js` (con un servidor de correo simulado).

## v1.54 — Modo Oleadas 🌊

Modo cooperativo nuevo (modo rápido «Oleadas» en la sala, o *Modo de juego → Oleadas* en los ajustes). Todos los jugadores (y bots) están aliados.

- La primera oleada llega en el turno 3 y luego una cada 3 turnos, hasta **20 oleadas**.
- Cada oleada marcha sobre algunas ciudades (la mitad de los jugadores, mínimo una). Crece en cantidad, nivel y tipo de criatura (goblins y lobos al principio, trolls y golems al final).
- Cada **5 oleadas** llega además un jefe (Rey Lobo, Minotauro, Liche, y el Dragón de Ceniza en la 20).
- Al superar una oleada, cada capital recibe materiales (huesos, cuero, hierro, acero y almas según avanza); al vencer un jefe, además un objeto de botín.
- Las criaturas que se dispersan sin llegar a la ciudad ya no cuentan. Se gana al derrotar la última oleada y su jefe; se pierde si caen todos los jugadores.
- En este modo no hay hordas ni jefes al azar, y la diplomacia está fijada.
- El avance se ve en el botón 🌊 (el mismo que usa la Historia).

Pruebas: `test/features12.js`.

## v1.55 — Modo Laberinto 🕯️

Modo cooperativo nuevo (modo rápido «Laberinto», o *Modo de juego → Laberinto* en los ajustes; el número de pisos se elige en «Pisos del laberinto»: 10, 12, 15, 18 o 20). Todos los jugadores (y bots) están aliados.

- **Sin mundo exterior ni ciudades.** Cada jugador empieza con **2 unidades** en el piso 1.
- Cada piso es un **laberinto de pasillos** con salas, tesoros 💎 en los callejones sin salida, trampas ocultas ⚠️ y criaturas. Más pisos = criaturas de más nivel y de tiers más duros.
- **Escaleras:** la de subida está en la sala de inicio y la de bajada al fondo, junto a la sala grande. Una unidad junto a la escalera ve el botón «⬇️ Bajar» / «⬆️ Subir» en su ficha (las invocaciones cercanas la siguen). Desde el piso 1 no hay salida.
- **Un jefe cada 2 pisos** (y siempre en el último, que es el Dragón de Ceniza). En los pisos con jefe la escalera de bajada está sellada 🔒 hasta vencerlo.
- **Velas 🕯️ en vez de ciudades:** cada jugador tiene **una vela por piso**, que se enciende junto a la escalera de subida la primera vez que baja a ese piso. Sirven para **forjar, mejorar, guardar botín y revivir** (usa la pestaña «Revivir»), pero **no dan ningún bono**: no curan, no producen, no tienen edificios ni reclutan. Todas las velas de un jugador comparten el mismo almacén.
- **Victoria:** vencer al jefe del último piso (gana todo el grupo). **Derrota:** si caen todas las unidades y nadie puede revivir.
- No hay clima, hordas, mercaderes, torneos ni protagonista en este modo. El minimapa muestra el piso que estás viendo y el botón 🏠 te lleva a la vela de tu piso.
- Los bots avanzan por los pisos, pelean, vuelven a su vela cuando la mochila se llena y bajan por la escalera.

Pruebas: `test/features13.js`.

## v1.55.1 — Arreglo del menú de la ciudad

- Corregido: con los asedios activados, la ciudad que tenía **muralla** no dibujaba su menú (la pestaña «Construir» fallaba por una variable mal declarada y la hoja quedaba en blanco, sin dejar mejorar ni actualizar nada).
- Revisado con 184 estados de partida reales (varios modos, hasta 150 turnos) abriendo todas las hojas y pestañas de ciudades y unidades: sin más errores.

## v1.55.2 — Velas aliadas

- En el Laberinto, una unidad junto a la vela de **otro jugador** (aliado) ahora puede equipar, guardar y retirar objetos como si estuviera junto a la suya, usando **su propio almacén** (el de sus velas). Nadie gasta ni toca lo de otro.
- Tocar en el mapa la vela de un aliado abre el menú de **tu** vela de ese piso (forjar, mejorar, encantar, revivir con tu almacén).

## v1.55.3 — Sin islas aisladas

- Al generar el mapa, cualquier trozo de tierra que no se pueda alcanzar a pie desde las capitales (por ejemplo una isla en el borde) pasa a ser agua. Así ninguna mazmorra (como el Abismo), cofre, ruina o aldea queda inalcanzable.

## v1.56 — Modo sin conexión 📴

- En la pantalla de inicio, tarjeta **«Sin conexión»** → *Crear partida sin conexión*. El motor del juego corre dentro del propio celular (`public/local.js` carga `engine.js` en el navegador) y las partidas se guardan en el celular (IndexedDB). Se juega con bots, sin internet.
- **Importante:** abre el juego **una vez con señal** antes del viaje (el service worker `sw.js` guarda una copia de la app). Después se abre y se juega sin red. Con red siempre carga lo más nuevo; si la señal es mala (>4 s) usa la copia guardada.
- Hay un solo jugador humano; los turnos avanzan al pulsar «Fin de turno» (sin reloj). Cualquier modo menos Mundo abierto. Sin chat entre personas, avisos ni cuentas.
- Las partidas sin conexión (📴) no se comparten con el servidor ni con la cuenta; se borran con ✕ y no se recuperan. Si borras los datos del navegador, se pierden.
- Pruebas: `test/features15.js`.

## v1.57 — Botón Automatizar y 3 armas nuevas

**🤖 Automatizar** (panel «Más» → Automatizar, o la fila «Automático» en la ficha de cada unidad). Cada unidad tiene 4 modos: ✋ manual · ⚔️ moverse y atacar · 🎒 equiparse · 🤖 todo. También hay botones para poner **todas** a la vez y «▶ Ejecutar ahora».
- Las unidades automáticas actúan solas **al terminar el turno** (también si el turno acaba por el reloj).
- ⚔️ Cazan las criaturas que pueden vencer (comparando su fuerza, con los aliados cercanos, contra la de la criatura; los jefes exigen más ventaja), curan a aliados heridos si llevan el báculo del sanador, vuelven a casa con menos del 50% de salud o la mochila llena (y guardan el botín). **Nunca atacan a otros jugadores.**
- 🎒 Se equipan lo mejor de su mochila y del almacén de la ciudad junto a la que estén (no cambian de tipo de arma: un arquero sigue con arma a distancia).
- «Terminar turno» ya no avisa por unidades automáticas que aún tienen ataques.

**Armas nuevas** (se forjan, caen de botín y las usan los bots según su clase):
- 💀 **Calavera** — mágica, alcance 3, ignora 20% de defensa, una mano. **Nigromante:** +30% de daño, +1 alcance y sus esqueletos tienen +20% de salud mientras la lleve.
- ✚ **Báculo del sanador** — dos manos, alcance 3, hace poco daño a enemigos, pero **cura a tus aliados** (y a los aliados por pacto) a distancia gastando un ataque: toca a un aliado herido con la unidad seleccionada. Cura = 10 × material + 3 por punto de Médico; **Sanador** +30% (Médico de campaña +20%, Custodio +10%).
- 📯 **Silbato** — una mano, alcance 4, poco daño, **4 ataques por turno** (los golpes siguientes hacen 60%). **Invocador:** +35% de daño con él y sus invocaciones hacen +20% de daño mientras lo lleve.
- Comando nuevo `heal` (`{a:'heal', u, to}`), `auto` y `autorun`. Pruebas: `test/features16.js`.

## v1.58 — Modo Ciudadela 🏰 (fase 1)

Modo cooperativo largo: una gran ciudad amurallada **compartida por todos los jugadores** (todos son dueños: almacén, edificios y mejoras comunes).

- **Oleadas**: 20 oleadas (una cada **100 turnos**, tiempo para explorar mazmorras y el mundo), con jefe cada 5. Los enemigos salen fuera de las murallas y entran por las 3 puertas (norte, sur, este); si llegan a la plaza bajan la *integridad* de la ciudad (se repara sola entre oleadas). Si llega a 0, se pierde; si se superan las 20, se gana.
- **Dificultad por jugadores**: más jugadores, más enemigos y más recompensa. Sin límite práctico de unidades (tope técnico de 100 por jugador).
- **Entre oleadas**: descanso de varios turnos para reclutar, mejorar edificios y recoger recursos. Dentro de las murallas cuentas como estar en la ciudad.
- **Escuadras con órdenes** (botón *Ciudadela* en «Más»): ✋ Libre, 🛡️ Defender (puerta N/S/E, plaza o un punto del mapa), ⚔️ Cazar, 🏠 A la ciudad. Se cumplen al acabar el turno o con «Ejecutar órdenes ahora». Cada unidad se asigna desde su ficha.
- Dibujo: murallas con almenas, puertas de madera, torres, calles, plaza del mercado, casas y lotes para los edificios.
- Los bots defienden las puertas y reclutan.
- Pendiente (siguientes fases): 2) invadir la mazmorra con 5 unidades y ver la próxima oleada; 3) ciudad en pixel art más detallada.

## v1.59 — Ciudadela, fase 2: invadir la mazmorra 🕳️

- 3 entradas de mazmorra fuera de las murallas (niveles 1, 2 y 3 al inicio; suben de nivel cada 6 oleadas y se renuevan en cada oleada).
- Dentro de la mazmorra solo puedes tener **5 unidades por jugador** a la vez (las invocaciones acompañan sin contar).
- **Explorar**: al entrar en una mazmorra todos ven la próxima oleada (cantidad, nivel, tipos de enemigo y jefe). La vista previa desaparece al llegar esa oleada.
- Vencer al jefe de una mazmorra hace la siguiente oleada un 10% más pequeña (acumulable hasta −30%).
- Nueva orden de escuadra 🕳️ **Invadir mazmorra**: hasta 5 entran, luchan, recogen tesoros y salen si se hieren o la limpian.
- La ciudad y su entorno (con las entradas) siempre son visibles.
- Pendiente: fase 3, ciudad en pixel art más detallada.

## v1.60 — Ciudadela, fase 3: ciudad en pixel art detallado 🎨

- Murallas con camino de ronda, almenas exteriores, contrafuertes y aspilleras; se tiñen de azul (muralla nivel 2) y llevan filete dorado (nivel 3+).
- Puertas con arco de piedra, hojas de madera, rastrillo y antorchas; estandartes ondeando en las torres.
- Barrio con casas en hileras que **aumentan según las mejoras de la ciudad**, humo de chimeneas, árboles, calles secundarias, caminos de tierra fuera de las puertas, farolas con luz parpadeante.
- Plaza con fuente de agua animada, puestos de mercado y aldeanos que van y vienen (más gente cuanto más se mejora).
- Cajas y barriles junto a la herrería y los establos. Los edificios se dibujan sobre sus lotes.

## v1.61 — Ciudadela: mundo exterior, taberna, mercado y arena 🍺🏟️

- **Mundo más grande** (96×76) alrededor de la muralla, con más criaturas y sitios por explorar. La ciudad, sus alrededores y la arena siempre se ven; el resto hay que explorarlo.
- **Viajeros por el mundo** (hasta 9 a la vez, se renuevan cada pocos turnos): *Viajeros* reclutables al azar (nivel según la oleada, atributos y a veces clase; se pagan con el almacén de la ciudad), *Curandero* (cura por completo a las unidades cercanas, hasta 3 veces) y *Maestro de armas* (+2 puntos de habilidad). Toca el viajero con una unidad a su lado.
- **Taberna** (edificio nuevo, siempre presente): 3 clientes con rareza Común → Legendario y atributos al azar; **se renuevan cada 30 turnos**. Los Épicos traen clase e ítem; los **Legendarios son vampiros** con clase, especialización y un objeto raro. Cualquier jugador puede reclutar (paga el almacén común).
- **Calle del mercado**: 5 puestos con toldo al sur de la plaza; los mercaderes ambulantes se instalan ahí cada pocos turnos (7 turnos) y se les compra con el almacén de la ciudad desde cualquier unidad dentro de las murallas.
- **Torneo de la arena** (coliseo fuera de la puerta este): se abre cada 12 turnos durante 3. Una unidad lucha contra 5 gladiadores seguidos cada vez más fuertes; **si cae solo sale de la arena y no pierde nada** (ni vida). Cada ronda da experiencia y materiales; ganar las 5 da gemas y un objeto raro. Cada unidad compite una vez por torneo.
- La hoja de la Ciudadela tiene ahora pestañas: Defensa, Taberna, Arena y Mercado.

## v1.61.1 — Ciudadela: oleadas cada 100 turnos

La primera oleada llega en el turno 100 y cada oleada siguiente 100 turnos después de superar la anterior (antes: 6 y 5). Así hay tiempo de sobra para explorar mazmorras, viajeros, taberna y arena entre oleadas.

## v1.61.2 — Ajuste de lobby: turnos entre oleadas (Ciudadela)

Nuevo ajuste del mundo «Ciudadela: turnos entre oleadas (y hasta la primera)»: 10, 25, 50, **100 (por defecto)** o 200 turnos.

## v1.61.3 — Escuadras de la Ciudadela, más claras y fiables

- Al dar una orden a una escuadra, **se ejecuta en el momento** (no solo al final del turno).
- **Defender** mantiene el puesto: ataca a los enemigos a 4 casillas del puesto y vuelve, ya no sale a perseguir lejos.
- El mapa muestra el **puesto** de cada escuadra (escudo de color) y un **distintivo de color con su número** en cada unidad; al tocar una unidad se ve la línea hacia su puesto.
- Cada escuadra muestra su estado: unidades en su puesto, salud media, heridos, enemigos cerca del puesto.
- Nuevo botón «🔁 Unidades nuevas se unen solas» (una escuadra a la vez): los reclutas, viajeros y clientes de la taberna entran en ella automáticamente.

## v1.65.3 — Bestiario de la Ciudadela, 4.ª entrega (30 criaturas: ya son 101)

| Familia | Criaturas y habilidad |
|---|---|
| 🌳 Plantas y hongos | **Treant joven** (corteza: 85 % del daño; regenera), **Hongo espora** (al golpearlo, nube que envenena y confunde a 2 casillas), **Planta carnívora** (inmóvil hasta que alguien se acerca; se marchita en 20 turnos), **Liana** (apresa 3 turnos), **Flor solar** (destello: ciega a 3 casillas), **Musgo viviente** (frena a 2 casillas) |
| 😈 Demonios | **Diablillo** (brasas a 3 casillas), **Sabueso infernal** (rastro de azufre quema a su alrededor), **Demonio de cadenas** (arrastra a la presa), **Súcubo** (40 % de confundir: pierde su ataque), **Bruto abisal** (embestida), **Señor de las brasas** (aura sofocante: −25 % de defensa y quema) |
| 🌑 Sombras | **Sabueso de pesadilla** (terror), **Cuervo de eclipse** (vuela, esquiva), **Ciervo de la bruma** (esquiva 35 %), **Gato de medianoche** (teletransporte), **Toro de tinieblas**, **Tejedora de sueños** (atrapa, fatiga, confunde) |
| 👁️ Aberraciones | **Ojo errante** (rayo psíquico a 4), **Devorador de sombras** (se cura al golpear), **Tentáculo del abismo** (arrastra 3 casillas; emboscada), **Mímico de cofres** (ataque inicial +120 %), **Susurrador** (eco mental), **Espectro astral** (cruza murallas, teletransporte) |
| 🟢 Slimes | **Verde común**, **Cubo gelatinoso** (engulle y disuelve), **Ácido** (−25 % defensa), **Baba dividida** (mitosis), **De magma** (quema el suelo), **Amalgama de lodo** (ataca a 2 casillas, regenera) |

- 5 temas de oleada nuevos (Bosque vivo, Horda infernal, Pesadilla, Grieta del vacío, Marea de slimes): **16 temas** en total.
- Las oleadas ahora son **acumulativas**: cada fase suma criaturas a las anteriores y, desde la oleada 5, asoman también las de fases siguientes (los jefes menores de 1 en 1). Así las **101 criaturas aparecen** en una partida de 20 oleadas.
- Mecánicas nuevas: estados *confuso* (pierde el ataque), *armadura corroída* (−25 % defensa), emboscada (`amb`), arrastre (`pull`), mitosis (`mt`), esporas al ser golpeado (`sp`), auras con miedo/corrosión/quemadura (`au`).
- Nota: el bestiario que enviaste suma 101 (se cuenta una de más en alguna categoría); están las 101.

## v1.65.2 — Bestiario de la Ciudadela, 3.ª entrega (24 criaturas: ya son 71)

| Familia | Criaturas y habilidad |
|---|---|
| 🐅 Felinos | **Pantera** (primer golpe +70 %), **Lince** (trepa murallas), **Tigre dientes de sable** (sangrado 4 turnos), **León** (rugido: −20 % de daño a los cercanos; +10 % por cada león), **Gato astral** (salto dimensional: se teletransporta junto a su presa cada 3 turnos), **Jaguar** (trepa, emboscada, esquiva 15 %) |
| 🦅 Aves | **Halcón** (vuela; ciega: −20 % de daño), **Búho** (vuela; crítico seguro en bosque y mazmorra), **Águila de tormenta** (vuela; el trueno ralentiza a los cercanos), **Cuervo** (vuela; bandada +10 % por cuervo), **Fénix menor** (vuela, quema; **revive una vez**), **Roc joven** (vuela; empuja 3 casillas y aturde) |
| 🐊 Reptiles | **Basilisco** (mirada: ralentiza a 2 casillas cada turno), **Constrictora** (daño creciente sobre el mismo objetivo), **Camaleón** (esquiva 30 %), **Sapo venenoso** (envenena al morder y a quien lo golpea), **Cocodrilo** (giro mortal), **Tritón** (esquiva 20 %) |
| 🕷️ Arácnidos | **Tejedora** (red: atrapa y ralentiza a los cercanos), **Viuda de sombras** (veneno fuerte), **Tarántula** (embestida inicial), **Araña de cristal** (esquiva 25 % + veneno), **Escorpión de dunas** (sujeta y envenena), **Tejedora de niebla** (primer golpe +50 % y atrapa) |

- 4 temas de oleada nuevos (🐅 Cacería de felinos, 🦅 Bandada rapaz, 🐊 Nido de reptiles, 🕷️ Plaga de arañas): ya hay 11 que rotan.
- Habilidades nuevas por datos: `tp` (teletransporte), `pk` (bono por iguales cercanos), `fr` (miedo), `pn` (ciega), `cr` (daño creciente), `crit` (crítico según terreno), `dd` (esquiva), `rv` (revive).

## v1.65.1 — Bestiario de la Ciudadela, 2.ª entrega (26 criaturas)

Más criaturas exclusivas de la Ciudadela. Los dracónidos, constructos y bestias grandes se dibujan **más grandes que una casilla** (el Dragón de escarcha casi el doble).

| Familia | Criaturas y habilidad |
|---|---|
| 🦣 Bestias grandes | **Oso pardo**, **Jabalí colmillo de piedra** (embestida: derriba 2 turnos, ignora 30 % de defensa), **Mamut** (pisotón: ralentiza a todos a 2 casillas), **Rinoceronte** (ignora 25 % de defensa), **Uro** (daño impredecible 60–160 %), **Búfalo de tormenta** (el rayo salta a otro enemigo), **Behemot** (detecta a 6 casillas) |
| 🐉 Dracónidos | **Draco de roca** (mandíbula: ignora 20 %), **Wyvern** (vuela, cruza murallas; toxina), **Salamandra de magma** (escupe chispas; quema a quien la ataca cuerpo a cuerpo), **Cría esmeralda** (gas ácido), **Drake de pantano** (primer golpe +60 %), **Dragón de escarcha** (aliento a 3 casillas que ralentiza el terreno), **Serpiente dracónica** (mordida abrasadora) |
| 🗿 Constructos | **Gólem volcánico** (recibe 60 % del daño), **Autómata de bronce** (ignora 20 %), **Gólem de hierro** (defensa enorme), **Centinela de arcilla**, **Gárgola** (vuela; primer golpe +70 % y aturde), **Coloso de cristal** (desvía el 50 % de proyectiles y magia) |
| 🌪️ Elementales | **Fuego** (quema), **Agua** (regenera 8 %/turno), **Tierra** (aturde, ignora 15 %), **Aire** (vuela, empuja 2 casillas), **Rayo** (el arco salta a 2 enemigos), **Hielo** (enfría a 2 casillas cada turno) |

- Nuevos temas de oleada: 🦣 Estampida de bestias, 🐉 Nido de dracónidos, 🗿 Legión de piedra, 🌪️ Tormenta elemental. Con los 3 anteriores hay 7 temas que rotan.
- Habilidades por datos: `cross` (vuela/trepa), `pierce`, `st` (aturde), `ps`/`bn` (veneno/quemadura), `ar` (zona), `ch` (cadena), `op` (primer golpe), `rd`/`rr` (reducción de daño), `rg` (regeneración), `au` (aura), `push` (empuje), `th` (quema al atacante).

## v1.65.0 — Bestiario de la Ciudadela (1.ª entrega: lobos, insectos y no-muertos)

21 criaturas nuevas que **solo aparecen en la Ciudadela** (no salen en el mundo normal, las mazmorras ni otros modos). Se ven en el mapa con sprite propio (misma forma que otra criatura con otros colores) y su descripción sale al tocarlas.

| Familia | Criaturas y habilidad |
|---|---|
| 🐺 Lobos | **Lobo gris** (manada: +10 % de daño por lobo cercano), **invernal** (aullido: ralentiza a todos a 2 casillas), **sombrío** (esquiva el 25 % de los golpes), **de ceniza** (quema 2 turnos), **espectral** (atraviesa las murallas), **colmillo de hierro** (golpes ligeros hacen la mitad), **Alfa sangriento** (los lobos a 6 casillas hacen +25 % de daño) |
| 🪲 Insectos | **Mantis** (ignora 30 % de defensa), **Escarabajo** (devuelve el 20 % del daño cuerpo a cuerpo), **Avispa** (envenena; si ya estaba envenenado, aturde), **Hormiga obrera** (en grupos grandes), **Polilla lunar** (adormece a 2 casillas), **Ciempiés** (trepa las murallas), **Reina de la colmena** (invoca hasta 4 crías; al caer desaparecen) |
| 💀 No-muertos | **Zombi errante** (detecta a 7 casillas), **Esqueleto guerrero**, **Espectro** (drena vida), **Necrófago** (se cura y gana fuerza al matar), **Caballero de la muerte** (la unidad golpeada no se cura 2 turnos), **Banshee** (pánico a 4 casillas: −20 % de daño), **Liche menor** (magia a 3 casillas, ignora 40 % de defensa) |

- **Oleadas temáticas**: desde la oleada 2 cada oleada es de un tema (🐺 manada, 🪲 enjambre, 💀 legión) que va rotando, con criaturas más fuertes según avanza la partida y una criatura clásica mezclada. La vista previa de la mazmorra muestra el tema.
- Los «jefes menores» (Alfa, Reina, Liche menor, Caballero de la muerte) vienen de 1 en 1 al principio (1 por cada 8 oleadas, más uno).
- El tamaño de la oleada se ajusta para que el tema no sea mucho más duro que las oleadas clásicas.
- Terreno nuevo interno `Z` (muralla trepable, solo para el ciempiés).

## v1.64.4 — Dejar ir

- En la lista de **Caídos** de la ciudad (donde se resucita) hay un botón **🕊️ Dejar ir**: pide confirmación y borra al caído de la lista para siempre, sin gastar materiales. Útil cuando no quieres revivir a esa unidad y quieres despejar la lista.

## v1.64.3 — General llega más lejos

- La habilidad **General** ya no solo afecta a los aliados pegados: a **1 casilla** da el efecto completo (+2 % de salud y defensa por punto) y a **2 casillas** la mitad (+1 % por punto). Con 10 puntos: +20 % pegado, +10 % a 2 casillas.
- El aura de clase (guardián, etc.) sigue siendo solo para aliados adyacentes.
- Así cubre mejor a una escuadra en formación (frente/centro/retaguardia).

## v1.64.2 — La escuadra explora la mazmorra en grupo

Antes cada unidad iba por su cuenta hacia el enemigo más cercano: se separaban, entraban de una en una y morían rodeadas. Ahora:
- **Entran juntas:** esperan en la entrada a que todo el grupo esté listo (máx. 8 turnos) y todas eligen la misma mazmorra. Después de una retirada esperan en la plaza a estar curadas (máx. 15 turnos) antes de volver.
- **Avanzan juntas:** el grupo solo avanza cuando está reunido (radio de 3 casillas); quien se adelanta o se queda atrás vuelve con el grupo, y nadie persigue enemigos lejos del grupo.
- **Salen juntas:** si hay enemigos cerca y alguien está por debajo de su umbral de retirada, se retira todo el grupo a la vez (nadie sale solo por pasillos con enemigos); también si la salud media es baja o hay 2 débiles. Si no hay enemigos cerca, el débil sale solo. Aviso «🚪 sale de la mazmorra».
- **Umbral por defecto en mazmorra: 65 %** (defender sigue en 50 %). En una prueba de 16 partidas por ajuste con 5 unidades de nivel 6: con retirada al 35 % murieron 21 de 80, al 50 % 9 y al 65 % solo 2.
- Antes de este cambio, con 5 unidades de nivel 4 u 8 morían unas 20 de 40 dentro de la mazmorra y llegaban a separarse hasta 16 casillas.

## v1.64.0 — Escuadras: reglas, comparativa, formación y avisos

- **Retirada y regreso automáticos:** cada escuadra tiene su regla «se retiran por debajo de» (nunca / 25 / 35 / 50 / 65 %, por defecto 50) y «vuelven a su puesto con» (50 / 80 / 100 %, por defecto 80). La unidad herida va a curarse a la plaza y, al recuperarse, retoma sola la orden de su escuadra. Marca «🩹 retirándose» en el panel y en su perfil.
- **Comparativa:** una lista con todas las escuadras: unidades, fuerza (daño por turno + vida + defensa), salud media, heridas, retirándose, en mazmorra, en su puesto, enemigos cerca, y botones de orden directos.
- **Formación:** al defender, cada unidad se coloca al **frente** (en el puesto), al **centro** (1 casilla atrás) o en **retaguardia** (2 atrás, hacia la plaza). Automático: arma a distancia y sanadores atrás, el resto al frente; se cambia en el perfil de cada unidad (Auto / Frente / Centro / Atrás).
- **Avisos:** te dice cuando unidades de una escuadra se retiran a curarse, cuando su salud media baja de la mitad y cuando una escuadra termina una mazmorra.
- Los bots de la Ciudadela siguen retirándose al 35 % y vuelven al 50 % de salud para no quedarse fuera demasiado tiempo.
- **Por qué 50 %:** en una prueba de 250 turnos (6 partidas por ajuste, 12 unidades, oleada cada 50 turnos) con retirada al 35 % sobrevivían de media 5,5 unidades; sin retirada 2,2; al 50 % unas 9,7 con las mismas bajas enemigas. Al 65 % con regreso al 100 % sobrevivían 10,7 pero con más riesgo de dejar el puesto vacío: pruébalo si quieres jugar seguro.

## v1.63.0 — Diseña a tu protagonista

- En el perfil de tu protagonista (y de tu única unidad en el **reto de una unidad**) hay un botón **🎨 Diseñar**. Abre un creador con vista previa fija del retrato y botones para: nombre, género, piel (6), peinado (8), color de pelo (8), ojos (5), barba, cicatriz, complexión, postura, túnica, pantalón, capa y hasta 4 **accesorios** (parche, gafas, pendientes, bufanda, pintura de guerra, orejas élficas, flor, cuernos). Incluye «🎲 Al azar». Empieza con el aspecto actual del personaje.
- **Gratis en el turno 1** (y la primera vez que lo diseñas, aunque sea más tarde). **Rediseñarlo después cuesta 5 almas** del almacén de una ciudad tuya con iglesia, estando junto a ella.
- Si cambias de protagonista en el turno 1, el diseño pasa al nuevo. El diseño y el género se conservan cuando el protagonista cae y reaparece; los caídos resucitados también conservan su género.
- Funciona en Historia, partidas normales y reto de una unidad; también sin conexión. Los modos sin protagonista (Ciudadela, Rey Demonio) no lo tienen.

## v1.62.2 — Contador de eliminados

- Cada personaje cuenta los **enemigos que ha eliminado** (criaturas, jefes, secuaces, unidades enemigas y rondas ganadas en la arena). Se ve en el perfil («☠️ N enemigos eliminados») y junto al nombre en la cabecera.
- El contador se conserva cuando el protagonista reaparece o cuando resucitas a un caído en la iglesia. Las unidades que ya existían empiezan en 0.
- Cuenta quien da el golpe final; las unidades que invoca un mago o nigromante llevan su propio contador.

## v1.62.1 — Géneros

- Cada unidad es **♂ o ♀** (símbolo junto al nombre en perfil, taberna y viajeros). Las 4 unidades iniciales son 2 y 2; las crías nacen con género al azar; los reclutas conservan el suyo.
- **Para tener cría hace falta pareja ♂ + ♀.** El perfil indica qué género buscar. Ajuste del lobby «Crías: hace falta una pareja ♂ + ♀» (activado por defecto; en «No» vale cualquier pareja).
- La taberna siempre ofrece clientes de los dos géneros, para que nunca quedes bloqueado.
- El **retrato** cambia según el género (peinados, barba solo en ♂, pestañas y labios en ♀, complexión).
- Partidas guardadas antiguas: cada unidad deduce su género de su id, sin romper nada. Las bestias del Rey Demonio no crían, como antes.

## v1.62.0 — Retratos únicos

- Cada personaje tiene su **retrato en pixel art** generado con código a partir de una semilla fija: tono de piel (6), peinado (8) y color de pelo (8), ojos, ceja, barba, cicatriz, complexión (3) y postura (4). Siempre se ve igual, y casi nunca coinciden dos.
- **Se ve el equipo**: casco (con penacho en calidades altas), pechera, hombreras, guantes, botas, escudo y arma (espada, hacha, lanza, báculo, varita, arco, daga, maza) con el color de su calidad. La clase tiñe la túnica. El protagonista lleva corona y capa; los vampiros son pálidos, de ojos rojos y colmillos; si la salud baja del 35 % aparecen vendas.
- Aparece en el **perfil de la unidad**, en las **tarjetas de la taberna** (fondo del color de su rareza) y en el **viajero** que vas a reclutar. Al reclutar, conserva la cara que tenía.
- Sin imágenes ni peso extra: se dibuja en el móvil y funciona sin conexión.

## v1.61.4 — Menos lag

- **Caché del terreno**: el suelo del mapa (hierba, agua, muralla, calles…) y la niebla se dibujan una vez en un lienzo y luego solo se copian en cada fotograma, en vez de repintar miles de casillas cada vez. Se reconstruye solo cuando cambia el terreno, la niebla o la muralla. Las puertas animadas y las mazmorras se siguen dibujando en vivo.
- **Colores de unidades**: se calculaban creando un lienzo nuevo por unidad y fotograma; ahora se guardan en memoria.
- Medido simulando un móvil 6 veces más lento: de ~57 ms a ~12 ms por fotograma con todo el mapa a la vista, y de ~38 a ~10 ms con zoom medio.

## v1.66.0 — Nivel máximo 99 y 6 habilidades nuevas

- **Nivel máximo 99** (antes 53). Los topes de habilidad suman 99: Daño, Salud, Defensa, Médico y General suben de 10 a 15.
- **Alcance** (máx. 2): +1 casilla de alcance por punto, solo con armas a distancia.
- **Provocar** (máx. 2): las criaturas cercanas (1 casilla; con 2 puntos, 2 casillas) atacan al provocador en vez de a sus aliados.
- **Embestida** (máx. 3): si se mueve 3+ casillas antes de atacar, +12 % de daño por punto; con 3 puntos aturde al objetivo.
- **Esquiva** (máx. 5): +5 % por punto de evitar un ataque por completo.
- **Contraataque** (máx. 2): al recibir un golpe cuerpo a cuerpo y sobrevivir, golpe extra al 50 % / 70 % del daño, una vez por turno (se suma al contragolpe normal).
- **Regeneración** (máx. 7): +3 % de la salud máxima por punto al inicio de su turno.
- Los bots y los viajeros de la Ciudadela también las usan. Las unidades de partidas antiguas funcionan sin cambios.

## v1.66.1 — Árbol de habilidades

- La pestaña de habilidades de cada unidad ahora es un **árbol** con 4 ramas: ⚔️ Ataque (Daño → Doble ataque → Embestida → Alcance), 🛡️ Defensa (Defensa → Salud → Provocar → Contraataque), ✚ Apoyo (Médico → General → Regeneración) y 👟 Agilidad (Movilidad → Esquiva).
- Cada nodo es un círculo con anillo de progreso dorado, icono y contador; las líneas se iluminan al invertir puntos, brilla al llegar al máximo y pulsa en verde si puedes subirlo.
- Tocas un nodo para ver su descripción y pulsas «+ Subir». Solo cambia la interfaz: las reglas siguen igual (no hay requisitos entre nodos).

## v1.66.2 — Efectos visuales de habilidades

- **Esquiva:** aparece «¡Miss!» sobre quien esquiva el golpe.
- **Embestida:** una estela dorada con una bola blanca cruza el mapa desde donde salió la unidad hasta el objetivo, con «🐎 ¡Carga!».
- **Contraataque:** estela naranja desde el defensor hasta el atacante y «↩️ Contra».
- **Provocar:** línea punteada amarilla entre el provocador y la criatura que se vuelve contra él, con 📢.
- **Regeneración:** 💚 sobre la unidad que se cura al inicio de su turno.
- El motor envía estos efectos en el estado (`vx`, solo los que ves) y el cliente los dibuja una sola vez; funciona también en modo sin conexión.

## v1.67.0 — Sprites únicos para las 101 criaturas de la Ciudadela

- Cada criatura del bestiario tiene ahora su **propio sprite de 16×16** y su paleta (antes compartían formas base recoloreadas): lobos, insectos, no-muertos, bestias grandes, dracónidos, constructos, elementales, felinos, aves, reptiles, arácnidos, plantas y hongos, demonios, bestias de sombra, aberraciones y slimes.
- Los tamaños en pantalla no cambian (dracónidos, gólems y bestias grandes siguen escalados).
- Prueba nueva (`features33`): las 101 tienen sprite, de 16×16, y no hay dos iguales.

## v1.68.0 — Defensas de la ciudad (Ciudadela)

Nueva pestaña **🛡️ Defensas** en el panel de la Ciudadela. Se construyen con el almacén compartido, **fuera de la muralla** (hasta 7 casillas; no sobre puertas ni la arena). Límite común: 8 + 2 por nivel de muralla. Cada una mejora hasta nivel 3, se puede vender (recuperas la mitad) y se repara/recarga sola al superar una oleada.

- 🏹 **Torre de arqueros:** dispara a la criatura más cercana (alcance 5; nivel 3: alcance 6 y 2 disparos).
- ❄️ **Torre de escarcha:** daña poco pero ralentiza a varias criaturas a 3 casillas.
- 🪤 **Trampa de pinchos:** daño fuerte a quien pasa a su lado (3 cargas) y ralentiza.
- 🪵 **Barricada:** bloquea a las criaturas (no a tus unidades; las voladoras la saltan); la golpean hasta destruirla.
- El daño crece con el número de oleada y respeta la defensa de la criatura. El botín de lo que abaten va al almacén.
- Para colocar: «Colocar» → cierra el panel → toca una casilla de la zona verde.
- Prueba nueva: `features34`.

## v1.69.0 — Bots más inteligentes

Medido con `node tools/botbench.js` (3 partidas de 4 bots, 150 turnos): las muertes bajaron de 675 a ~450 (las de criaturas de 419 a ~250) y en la Ciudadela los bots llegan a la primera oleada con nivel medio ~2 y ~9 criaturas abatidas cada uno (antes nivel 1 y ~1).

- **Huir de lo que no pueden vencer:** si una criatura o un grupo rival que su grupo cercano no puede con holgura les alcanza este turno, la unidad se aparta (hacia sus aliados, lejos de la amenaza) en vez de esperar la muerte.
- **Defensa del hogar:** un rival cerca de una ciudad propia se ataca con prioridad.
- **Focus fire y kiting:** rematan al más herido y siguen el objetivo del grupo; los de distancia pesan más el peligro y la distancia.
- **Ciudadela entre oleadas:** los bots salen en grupo a cazar criaturas salvajes que vencen con holgura, se curan, se equipan y, con excedente del almacén, construyen defensas (2 torres, trampa, escarcha y barricada por puerta) y las mejoran. Antes de la oleada vuelven a defender la puerta.
- Prueba nueva: `features35`.

## v1.69.1 — Los bots crían

- Con las crías activadas (parejas de 3 o 5 turnos), cada bot elige a su mejor pareja (♂ + ♀ si el ajuste de género está activo; más nivel y generación, más cerca de una ciudad propia), la lleva junto a la ciudad, una al lado de la otra, y la mantiene ahí hasta que nace la cría. Después vuelven a sus tareas.
- Se cancela si hay amenazas cerca de la ciudad o de la pareja (criaturas agresivas o rivales), si los padres se hieren por debajo del 60 %, o si el bot ya tiene 19 unidades.
- Medido en 10 partidas de 4 bots (150 turnos, crías de 3 turnos): +12 % de unidades vivas, nivel medio 4.84 frente a 4.54 y un bot más superviviente, a cambio de ~8 % menos criaturas abatidas (los padres están parados mientras crían).
- No aplica a la Ciudadela (su ciudad es compartida y pertenece al jugador 1) ni al reto de una unidad.
- Prueba nueva: `features36`.

## v1.70.0 — Tutorial renovado y misiones guiadas
- Tarjetas actualizadas: nivel 99 y árbol de habilidades, crías (pareja ♂ + ♀) y nueva tarjeta de la **Ciudadela** (oleadas, mazmorra, taberna, arena, defensas, escuadras).
- Al final del tutorial, botón «🎓 Misiones guiadas»: banner arriba con la misión actual, flecha 👇 rebotando en el mapa y marcado automático al cumplirla (tocar unidad, mover, ver criatura, abrir ciudad, [Defensas en Ciudadela], habilidades, fin de turno). Se pueden saltar o cerrar; se guarda en `ada_q`.
- Solo cliente (public/index.html). Test: test/features37.js.

## v1.70.1 — Consejos de una sola vez
- Aviso (toast) la primera vez que una unidad sube de nivel («abre Habilidades») y la primera vez que puede elegir clase. Se guardan en `ada_tips`; solo salen tras el tutorial y sin misiones activas.

## v1.71.0 — Eventos entre oleadas (Ciudadela)
- Mientras se espera la siguiente oleada (y no en los 8 turnos previos) ocurre una sorpresa cada ~14–26 turnos: 🐪 caravana de suministros (materiales), 🕊️ bendición de las Guardianas (cura a todos), 🍺 viajeros nuevos en la taberna, 📖 fiesta de entrenamiento (+1 punto de habilidad a todos), 🏺 reliquia (objeto raro al almacén) y 🌑 noche de sombras (banda de criaturas fuera de la muralla, a cazar).
- Escalan con la oleada superada y con el número de jugadores. Aparecen en el registro y en la crónica. Solo motor (engine.js). Test: test/features38.js.

## v1.72.0 — Día y noche y la antorcha 🔦
- Ciclo de 100 turnos: 80 de día (turnos 1–80) y 20 de noche (81–100), repetido. Se avisa al anochecer y al amanecer; junto al turno aparece ☀️/🌙 y el mapa se oscurece de noche.
- De noche las criaturas agresivas de la superficie (no las de mazmorra) tienen +25% de daño, +2 de defensa, +1 de movimiento y +1 de agresividad. Las pacíficas no cambian.
- De noche tus unidades ven con radio 3 en vez de 4.
- Nuevo equipo **Antorcha 🔦** (ranura propia; se forja, mejora, encanta y cae como cualquier objeto; el material da el radio de luz 1/2/3): de noche el portador ve más lejos y las criaturas pierden su bono de daño nocturno contra él y contra aliados dentro de su luz.
- Ajuste del anfitrión «Día y noche» (activado por defecto; también en partidas guardadas). No aplica al Laberinto.
- Test: test/features39.js.

## v1.73.0 — Guarniciones y muralla rompible (Ciudadela, estilo RTS)
- **Guarniciones** 💂: grupo de 4 soldados en una casilla (160 de vida, 32 de daño con los 4). Sin equipo, sin niveles, sin inventario; **cualquier jugador** puede darles órdenes. Cada soldado que cae le quita daño. Junto a otras guarniciones (a ≤2 casillas): +10% daño y defensa por cada una (hasta +40%); el cliente dibuja hilos dorados entre ellas. Sin órdenes, golpean solas a la criatura adyacente.
- Se consiguen: 2 gratis al empezar + reclutar en la pestaña «💂 Guarniciones» de la Ciudadela (4 hierro + 6 cuero, +15% por cada una existente; tope 6 + 3 por jugador). Comando `{a:'garrison'}`.
- **Muralla con vida** por tramo (600 + 250 por nivel de muralla). Las criaturas terrestres de la Ciudadela la golpean cuando les conviene más que ir a las puertas (coste de camino según su vida) y dejan una brecha; las voladoras/trepadoras la cruzan. Entre oleadas los tramos se curan solos y las brechas se reconstruyen con 4 hierro + 4 hueso (máx. 2 por turno). Grietas y barras de vida en el mapa.
- Nota técnica: `distMap` usa Float32Array: los costes deben ser enteros (con decimales entraba en bucle infinito).
- Test: test/features40.js.

## v1.73.1 — Las unidades del mapa usan el diseño del panel
- En el mapa cada unidad se dibuja con su retrato (el mismo del panel): pelo, piel, ropa, equipo, protagonista, vampiro... Las unidades de otros jugadores también (el snapshot ahora envía semilla, sexo, clase y equipo visible). Las invocaciones, bestias, carretas, constructores y guarniciones conservan su sprite. Test: test/features41.js.

## v1.74.0 — Cuatro tipos de guarnición
- La guarnición original pasa a ser **espadachines** y se suman: 🔱 **lanceros** (alcance 2 sin penalización, hierro/cuero/hueso), 🏹 **arqueros** (alcance 3, frágiles, cuero/hueso) y 🔮 **magos** (alcance 3, ignoran 30% de defensa, los más frágiles, cuestan 1 alma). Cada una: 4 soldados, vida y daño por soldado distintos, cada tipo con su color y arma en el mapa.
- **Ejército combinado:** además del +10% por cada guarnición cercana, +5% por cada **tipo distinto** cerca (hasta +15%).
- Panel «💂 Guarniciones»: una tarjeta por tipo con stats y precio; comando `{a:'garrison', c, k:'esp'|'lan'|'arq'|'mag'}` (por defecto espadachines). Empiezas con espadachines + arqueros gratis. Las guarniciones sin órdenes defienden con su alcance. Test: test/features42.js.

## v1.75.0 — Selección por arrastre y farolas

- **🔲 Selección por arrastre**: aparece un botón junto a 🏠 cuando tienes 2+ unidades (guarniciones incluidas). Actívalo y arrastra un recuadro sobre tus unidades (o toca una a una); luego toca una casilla para **mover** al grupo (cada una a una casilla distinta cercana; las lejanas reciben orden «ir a» de varios turnos) o toca una criatura/enemigo para **atacar** (acercándose a su alcance). Botones «+ Arrastrar», «Todas» y ✕ en el banner.
- **🏮 Farola** (defensa en la Ciudadela): ilumina radio 3/4/5 según nivel; revela el mapa y de noche **anula el bono de las criaturas** contra quien esté dentro. Puede ir dentro de la muralla (no sobre ella); límite aparte de 12 y no gasta el cupo de defensas. Halo cálido en el mapa.
- Test: `test/features43.js`.

## v1.76.0 — Los bots usan guarniciones y farolas

- En la Ciudadela, un bot por turno **recluta guarniciones** cuando le sobra el doble del coste (eligiendo el tipo del que hay menos, para mezclar ejércitos) hasta `2 + 2×jugadores` en total.
- Las guarniciones reclutadas por bots (marca `bg`) se mueven solas al punto de defensa: la plaza en calma, y dentro de la puerta más cercana a los enemigos durante una oleada. **No tocan las guarniciones de los humanos.**
- Los bots construyen **farolas** junto a cada puerta (dentro y fuera) en cuanto tienen algo de defensa; ya no cuentan contra el cupo de torres/trampas.
- Los bots reparan la muralla sin hacer nada (es automático entre oleadas).
- Test: `test/features44.js`.

## v1.77.0 — Equilibrio de oleadas de la Ciudadela

Simulación con `tools/citbench.js` (partidas de solo bots, `node tools/citbench.js [bots] [turnos entre oleadas] [semillas] [turnos]`):

- **Hallazgo 1:** la cantidad de enemigos daba picos (con 1 jugador, de 8 en la oleada 9 a 18 en la 10; la 14 triplicaba a la 13). Ahora la cantidad se calcula para que la **fuerza total** de la oleada (vida × daño × defensa) siga una curva suave: criaturas más fuertes → menos; más débiles → más. El salto máximo entre oleadas consecutivas pasó de ~4× a ~2.4×.
- **Hallazgo 2:** la integridad de la plaza era 100 fija. Ahora sube **+50 por nivel de muralla** (máx. 350 con muralla 5) y la vida actual sube con ella.
- **Hallazgo 3 (sin cambiar):** con 3 bots y oleadas cada 100 turnos la ciudad cae en la oleada 9–10 (aves voladoras + élites que atraviesan la muralla). Los bots no son un buen proxy de un humano: sus unidades de campo mueren o quedan quietas.
- Test: `test/features45.js`.

## v1.78.0 — Dificultad Infierno (Ciudadela)

- Nuevo ajuste del lobby **«Ciudadela: dificultad»**: *Normal* (20 oleadas) o *🔥 Infierno*.
- **Infierno**: **100 oleadas, una cada 100 turnos** (ignora el ajuste de turnos entre oleadas), criaturas con más nivel (+2 y +0.2 por oleada), un 50 % más de fuerza total por oleada, la curva de dificultad sigue creciendo un 3.5 % por oleada más allá de la 20, y en las oleadas con jefe viene **1 jefe extra cada 25 oleadas** (2 desde la 25, 3 desde la 50, 4 desde la 75).
- Límite de 140 criaturas por oleada (se alcanza hacia la oleada 50); medido: una oleada de 144 criaturas cuesta ~10 ms por turno.
- Con 1 jugador + 1 bot la ciudad cae hacia la oleada 5: está pensado para grupos que ya dominen el modo normal.
- Test: `test/features46.js`.

## v1.79.0 — Crías en toda la Ciudadela

- En la **Ciudadela** el espacio de reproducción ya no es solo «a 2 casillas de la plaza»: **vale cualquier casilla dentro de la muralla**, para todos los jugadores (antes solo contaba para el dueño de la ciudad compartida). Fuera de la muralla no cuenta. En los demás modos no cambia nada.
- Test: `test/features47.js`.

## v1.80.0 — Antiaéreo, criaturas errantes y sprites

- **Guarniciones de arqueros 🏹 y magos 🔮: +75 % de daño contra criaturas voladoras** (aves, wyvern, gárgola, elemental de aire, cuervo de eclipse, ojo…). Se indica en la descripción de cada tipo.
- **Criaturas errantes** en la Ciudadela: entre oleadas merodean por el mundo exterior (3 al inicio, +1 cada 4 oleadas, máx. 12; +3 en Infierno) con el tema y el nivel de la próxima oleada. Salen solo si no hay una oleada en marcha, se alejan solas a los ~120–160 turnos, no cuentan para superar la oleada y dan botín y experiencia. Ajuste del lobby **«Criaturas errantes entre oleadas»** (sí/no).
- **Sprites rehechos:** ciempiés, tentáculo abisal y devorador de sombras.
- Test: `test/features48.js`. Nota: `test/features25.js` desactiva las crías (para medir escuadras sin recién nacidos).

## v1.81.0 — Dejar ir a unidades vivas

- En la ficha de cada unidad (pestaña Estado) hay un botón **🕊️ Dejar ir**: dentro de tu ciudad (o dentro de la muralla en la Ciudadela) despides a la unidad y la ciudad recibe **1 👻 alma cada 5 niveles y 1.5 de acero por nivel** (mínimo 1 de cada), además de **todo su equipo y su mochila**. Pide confirmación y muestra lo que recuperas.
- No se puede con el protagonista, con guarniciones, carretas, máquinas de asedio ni en el reto de una unidad, ni con tu última unidad; sus invocaciones desaparecen y se cancelan sus crías en curso.
- Test: `test/features49.js`.
- **🔨 Destruir equipo** (pestaña Mejorar del almacén): cada objeto tiene un botón «Destruir» y arriba hay «Destruir sobrantes» (todos los objetos sin efectos ni gemas). Devuelve los materiales de la receta de su calidad actual **más** lo gastado en encantar, perforar engarces y reforjar (las reforjas se cuentan desde esta versión); **las gemas engastadas no se devuelven**. Pide confirmación y muestra lo que recuperas. Los objetos hallados como botín también devuelven su receta.
- **Sin límite de unidades en la Ciudadela** (técnicamente 999): ya no hay tope de 20 para las crías ni de 100 para reclutar, y el contador de la ciudad deja de mostrar «n/14» (el cliente recibía el límite del modo normal por error). En los demás modos el tope sigue igual (14 unidades, crías hasta 20).
- **Corrección: «Dejar ir» a los caídos (iglesia) no funcionaba en partidas reales.** El servidor usa la orden `release` para que el anfitrión libere la plaza de un jugador ausente y la interceptaba antes de que llegara al motor: el botón daba un error («Solo se puede liberar a un jugador ausente…» o «Solo el anfitrión…»). Ahora usa su propia orden `letgrave`. Las pruebas antiguas llamaban al motor directamente y por eso no lo detectaban; `test/features50.js` lo comprueba a través del servidor real (y que no se puede dejar ir el caído de otro jugador).
- **Menús de Clase, Equipo y Mochila más bonitos**: objetos como tarjetas con icono y borde según rareza (brillo en las raras), ranuras de equipo con su emoji y botón Quitar, resumen de daño/defensa/vida/piezas, mochila con barra de capacidad y fichas de materiales, almacén de la ciudad con el mismo estilo y tarjetas de clase/especialización con «tu clase». Solo cambia la presentación. Test: `test/features51.js`.

## v1.81.1 — Correcciones del modo sin conexión (Ciudadela)

- **Error grave sin conexión:** cada vez que moría una unidad el motor fallaba en el navegador (usaba `global`, que solo existe en Node) y el turno se quedaba atascado. Ahora funciona igual que en el servidor.
- **Pestaña Mochila en la Ciudadela:** dentro de la muralla pero a más de 1 casilla de la plaza la ficha daba error al abrir la mochila (también pasaba en línea). Ahora muestra el almacén de la ciudad.
- **Guardado sin conexión:** el guardado se aplazaba 0,5 s tras cada acción, así que jugando seguido podía no guardarse nunca hasta pararte; ahora se guarda al menos cada 3 s.
- Probado: Ciudadela normal e Infierno sin servidor, ~580 turnos, recarga de la página y reanudar desde «Tus partidas». Test: `test/features52.js`.

## v1.82.0 — Ciudadela: oleadas que no se atascan, juego en solitario, bots más sensatos y más mazmorras

Cambios nacidos de dos partidas de Infierno sin conexión (turno 500):

- **Oleadas atascadas (error):** la siguiente oleada solo se programa cuando la anterior queda «superada». Una criatura que se quedaba parada (atascada ante un obstáculo) la mantenía viva para siempre: no llegaban más oleadas y, como los bots solo salen a cazar con la oleada resuelta, tampoco salían. Ahora una criatura atascada 15 turnos se retira, las de oleada tienen un plazo de 150 turnos (antes 400) y la que se suelta de la oleada deja de contar.
- **Ciudadela en solitario:** se puede empezar con un único jugador y sin bots.
- **Tope de unidades de los bots** (`S.CIT.botUnits`, 16 por bot) al criar en la Ciudadela: evita la superpoblación y los turnos cada vez más lentos. Los humanos siguen sin límite.
- **Forja ×3 en la Ciudadela:** la ciudad compartida puede forjar/trabajar el triple de objetos por turno (antes 4 + 2 por nivel de herrería).
- **Infierno más duro:** las criaturas de oleada tienen +6 % de vida y daño por oleada (oleada 30 ×2,7; oleada 100 ×6,9), porque el nivel de las criaturas tiene tope y un ejército nivel 99 las barría. Tuning pendiente de partidas reales.
- Test: `test/features53.js`.
- **Más mazmorras, más difíciles, con el bestiario de la Ciudadela:** ahora hay **6 mazmorras** (antes 3), con niveles iniciales 1, 2, 3, 4, 6 y 7, que suben +1 cada 6 oleadas hasta el **nivel 8**. Tres niveles nuevos: 🟣 Cripta carmesí (×1,3 de vida y daño), ⚫ Panteón de sombras (×1,7) y ⚪ El Trono del Fin (×2,2; jefes como Dragón, Coloso o Dragón de escarcha). En la Ciudadela, todas las mazmorras mezclan sus criaturas clásicas con el bestiario del modo (por rango de fuerza: lobos, insectos, no-muertos, dracónidos, elementales, slimes…). Más botín en los niveles altos (más gemas y más probabilidad de equipo mítico). Los demás modos no cambian. Test: `test/features54.js`.
- **Instintos por generación (Ciudadela):** las unidades criadas desbloquean autonomía según su generación, para verlas crecer solas. En la pestaña *Estado* de la unidad hay un botón «🧠 Activar instintos» (por unidad; no actúan si está en automático, en una escuadra o con órdenes en cola). Gen. 1 🛟 *Supervivencia y crecimiento* (herida <50 % vuelve a la ciudad hasta el 80 % y reparte sola sus puntos de habilidad), gen. 2 🎒 *Autocuidado y vocación* (en la ciudad se equipa y guarda el botín; elige clase y especialización), gen. 3 🤝 *Compañerismo* (defiende la puerta amenazada, cura aliados, no se queda sola fuera), gen. 4 🏹 *Cazador* (en la calma entre oleadas caza lo que vence), gen. 5+ 💞 *Linaje* (busca pareja dentro de la ciudad para criar, hasta 40 unidades). Comando nuevo: `instinct`. Test: `test/features55.js`.
- **Patrulla por zona (Ciudadela):** nueva orden de escuadra 🚧 *Patrullar*. Al pulsarla (o «Cambiar zona…») arrastras un recuadro en el mapa (máx. 30×30 casillas) y la escuadra recorre solo esa zona: se pasea de punto en punto, ataca lo que entra en ella o se pega a su borde y, si se asoma fuera al pelear o está lejos, regresa. Se retiran a curarse con las reglas normales de la escuadra. La zona se dibuja punteada con el color de la escuadra. Test: `test/features56.js`.

- **Jefes más imponentes:** el Dragón de Ceniza (×1.4) y la Hidra (×1.3) se dibujan más grandes que una casilla; su barra de vida y su nivel se alejan del centro para no taparse.
- **Oleadas con calendario fijo (Ciudadela):** la oleada n llega siempre en el turno n × separación (con 100: turnos 100, 200, 300…), hasta completar las oleadas de la dificultad (20 en Normal, 100 en Infierno). Ya no se espera a superar la anterior: si sigue viva, se suman las dos.
- **Bots que aprenden juntos (Ciudadela):** cuando una unidad de un bot gana experiencia, reparte el 50 % con sus unidades de menor nivel a 4 casillas o menos. En la simulación de Infierno (3 bots, turno 500, 6 semillas) el nivel medio de los bots subió de ~3.1 a ~4.2. Los jugadores humanos no se ven afectados.

## v1.83.0 — Modo Coliseo

Nuevo modo de juego (preset «Coliseo» 🏟️ y opción en «Modo de juego»): **gladiadores con gestión, ejército grande**.

- Cada jugador dirige una escuela con **12 unidades de nivel 1** (todos empiezan iguales, sin protagonista ni equipo inicial) y crías activadas.
- **Paz obligatoria** entre jugadores: no hay ataques ni alianzas; se crece cazando, forjando, criando y subiendo de nivel.
- Cada **N turnos** (ajuste «Coliseo: turnos entre torneos», 10 por defecto) se celebra un **torneo**: los 12 mejores gladiadores de cada jugador (por poder) combaten todos contra todos en combates de equipos resueltos por rondas (sin bajas). Victoria 3 puntos, empate 1.
- **Gloria** por puesto (10/6/4/2, 1 después) y premios: los gladiadores ganan experiencia y se curan, cada escuela recibe materiales y la campeona un objeto raro.
- Tras los torneos elegidos (ajuste «Coliseo: número de torneos», 8 por defecto) gana quien tenga más gloria.
- Botón del modo en el juego con la gloria, tu equipo y el último torneo.
- Los bots juegan con su lógica normal. Los combates del torneo son una simulación, no se ven en el mapa.

## v1.84.0 — Duelo en tiempo real (prototipo)

Primer prototipo de un modo **en tiempo real**: controlas a un solo héroe contra oleadas de enemigos PvE. Es una página aparte (`/duelo`, botón «Jugar al Duelo» en el menú principal), se juega solo y sin conexión, sin partida ni servidor.

- **Controles táctiles:** arrastra en la mitad izquierda para moverte (joystick flotante); ⚔️ mantenido ataca (apunta solo al enemigo más cercano, en arco frontal con críticos), 💨 esquiva (invulnerable un instante) y 🌀 torbellino de área. Con teclado: WASD/flechas, J, K, L.
- **Enemigos:** rata, lobo, esqueleto, arquero goblin y mago oscuro (a distancia), ogro y un jefe cada 5 oleadas que marca una zona en el suelo antes de golpear. Cada oleada es más grande y fuerte.
- **Entre oleadas:** te curas un 30 % y eliges 1 de 3 mejoras (daño, vida, velocidad, ritmo de ataque, esquiva, torbellino, robo de vida, alcance).
- La arena es horizontal en pantallas anchas y vertical en el móvil. Se guarda la mejor oleada en el dispositivo.
- La lógica está en `public/duelo.js` (sin DOM) y se prueba en `test/features61.js`. (Los gráficos pasaron de emojis a los sprites del juego: ver más abajo.)
- **Dificultad del Duelo (misma versión):** 4 niveles (Fácil, Normal, Difícil, Pesadilla) que escalan vida, daño y cantidad de enemigos; mejor marca por dificultad. Desde la oleada 12 los enemigos crecen en compuesto (vida +7 %, daño +4.5 % por oleada), porque las mejoras apilables dejaban al héroe muy por delante (llegó a la oleada 35 con ventaja).

- **Sprites reales en el Duelo (misma versión):** el héroe (soldado con espada), los enemigos (murciélago, lobo, esqueleto, arquero goblin, troll, mago) y un jefe distinto cada 5 oleadas (minotauro, hidra, coloso, conde vampiro, liche, dragón de ceniza) usan los mismos sprites de 16×16 del juego. Están en `public/sprites.js`, una copia de la sección de sprites de `index.html` que se regenera con `node tools/mksprites.js`; una prueba avisa si se desactualiza.

## v1.85.0 — Coliseo: combates visibles, escuela y apuestas

Ampliación del modo Coliseo (v1.83.0). El botón del modo ahora tiene tres pestañas:

- **🏟️ Torneo — repeticiones:** tras cada torneo puedes **ver cada uno de tus combates** como una animación con los sprites del juego: los dos equipos frente a frente, golpe a golpe, con vida, curaciones, números de daño y velocidad ×1/×2/×4 (o «Saltar»). El resultado sigue siendo una simulación por rondas, no un combate en el mapa; la repetición solo lo muestra. Solo se guardan las repeticiones del último torneo y solo de los combates con algún jugador humano. También sale el **MVP** del torneo (el gladiador con más daño; gana experiencia extra) y los **títulos de gloria** (Novato, Gladiador, Campeón, Leyenda).
- **🎓 Escuela:** **entrenar** (un gladiador junto a una de tus ciudades gana el 60 % de un nivel; cuesta hueso, cuero y hierro del almacén de esa ciudad; descansa 2 turnos) y **mercado de gladiadores** (4 candidatos para cada jugador que se renuevan tras cada torneo y mejoran con el tiempo, con rarezas y vampiros legendarios; pagas con el almacén de tu capital; hasta 40 gladiadores). Los bots también fichan en el mercado.
- **🎲 Apuestas:** apuesta acero (5/10/20/50) por quién ganará el próximo torneo; las apuestas forman un bote que se reparte entre quienes acierten (si nadie acierta, se devuelve). Se puede cambiar o retirar hasta que empiece el torneo; los bots apuestan poco por el equipo más fuerte.
- **Premios finales:** los tres primeros reciben objetos épicos (2 el campeón).

## v1.86.0 — El Duelo se juega con tu protagonista

- El personaje del **Duelo** (`/duelo`) ahora es **tu protagonista del juego**: con su diseño (cara, pelo, túnica, capa, accesorios) y el equipo que lleva puesto (casco, pechera, arma…).
- El juego principal guarda su retrato en el navegador (`ada-hero-look`) cada vez que cambia; el Duelo lo lee. Hay que haber entrado al juego y haber **elegido protagonista** (en el modo «Un solo personaje» vale tu única unidad). Si no hay ninguno guardado, el Duelo usa el soldado de siempre y lo avisa en la pantalla de inicio.
- Es solo cosmético: la vida, el daño y las mejoras del Duelo no dependen del equipo del juego. Cada móvil usa el protagonista que se guardó en ese móvil.

## v1.87.0 — Duelo cooperativo (2 a 4 jugadores)

- En `/duelo` hay un botón nuevo, **👥 Cooperativo**: creas una **sala con código de 4 letras** (o entras con el código o con el enlace `/duelo#CODIGO`) y juegas junto a tus amigos en la **misma arena**, cada uno desde su celular y con **su protagonista**.
- El anfitrión elige la dificultad (Fácil/Normal/Difícil/Pesadilla) y empieza la partida. La sala admite hasta 4; una vez empezada solo se puede volver a entrar con el mismo celular (si recargas o se duerme, vuelves solo a tu sala).
- **Reanimar:** si un héroe cae, un aliado vivo que se quede **junto a él 3 segundos** lo levanta (con 40 % de vida). Al terminar cada oleada todos los caídos vuelven con la mitad de la vida. La partida termina cuando caen los cuatro a la vez.
- **Mejoras por jugador:** al superar una oleada cada uno elige su mejora (3 opciones propias); la acción sigue cuando todos eligieron, o a los 25 s con una mejora al azar.
- **Ajuste automático por equipo:** más jugadores → más enemigos por oleada (+60 % por jugador extra) y algo más de vida (+35 %). Combinado con la dificultad elegida.
- **Cómo funciona:** el servidor (`duelo-rooms.js`, archivo nuevo en la raíz, **hay que subirlo a GitHub junto con `server.js`**) corre la partida a 30 Hz y manda ~15 fotos por segundo (unos 300 bytes cada una, los datos fijos de cada enemigo solo una vez). Tu héroe se mueve al instante en tu pantalla; los demás se ven con ~0,1 s de retraso, suavizados.
- Al terminar se ve el resumen por jugador (bajas y daño, con ⭐ para quien más daño hizo) y el anfitrión puede lanzar otra partida con la misma sala.
- El motor (`public/duelo.js`) acepta varios héroes (`create(seed, vertical, dificultad, jugadores)`, `step(s, [control0, control1…], dt)`); en solitario todo funciona como antes.

## v1.88.0 — Crear protagonista desde el menú y chat global

- Bajo **«Tu nombre»**, antes de crear partida, hay dos botones nuevos:
  - **🎨 Crear protagonista:** el diseñador completo (piel, peinado, ojos, rasgos, complexión, postura, ropa, capa, accesorios, nombre) sin necesidad de estar en una partida. Se guarda en **este celular**. Con la casilla «Aplicarlo solo…» marcada, cuando elijas protagonista en una partida (o tu única unidad en el reto de una unidad) recibe ese diseño y nombre automáticamente, gratis. También es el personaje del **Duelo** (con el equipo que lleve en partida, cuando juegues). Bajo el nombre se ve su retrato.
  - **💬 Chat global:** una sala pública para todos los que la abran. Se ve cuántos hay en línea y los últimos 80 mensajes (en memoria: se pierden si el servidor se reinicia). Desde ahí puedes **invitar a tu partida** (solo si está en sala de espera y es tuya); los demás ven la invitación con el código y un botón **Unirme**. En la sala de espera hay además un botón «📣 Chat global» que anuncia esa partida directamente.
- **Protecciones básicas** (`globalchat.js`, archivo nuevo en la raíz que hay que subir junto con `server.js`): máx. 200 caracteres, un mensaje cada 1,2 s y 14 por minuto (40 por minuto por conexión de red), silencio de 1 minuto a quien insiste, y los enlaces se sustituyen por «[enlace]». No hay todavía moderación (reportar, expulsar, filtro de palabras): si el juego se publica de verdad conviene añadirla.
- El chat necesita conexión con el servidor (no funciona en el modo sin conexión).

## v1.88.1 — Detectar archivos viejos

- Cada archivo del cliente (`public/index.html`, `public/duelo.html`, `public/duelo.js`) lleva su versión (`ADA_BUILD:x.y.z`). Abre **`/api/version`** en el navegador: además de la versión del servidor muestra la de cada uno de esos archivos; si alguno no coincide, no se subió bien (recuerda que van **dentro de la carpeta `public`**).
- Si el servidor tiene todo nuevo pero el celular guardó la copia vieja de la app, se **actualiza sola una vez** (borra la copia guardada y recarga). Si aun así no coincide, la pantalla de inicio avisa qué archivos están viejos en el servidor, o muestra el botón «Actualizar ahora».
- El service worker renueva su copia guardada (`ada-app-v2`).

## v1.89.0 — Preparando mundos enormes (servidor y dibujo)

Primer paso para usar un mapa grande (por ejemplo uno de Azgaar) en el Mundo abierto. Todavía no cambia el tamaño de los mundos de la partida: prepara el motor y el cliente.

- **Turnos mucho más rápidos en mapas grandes.** El índice de posiciones (quién está en cada casilla) se rehacía entero tras cada movimiento de cada criatura; ahora se actualiza en el mismo paso. Medido con un mundo de 3 jugadores: **800×400 casillas: 749 ms → 37 ms por turno** (y crearlo 1,2 s → 0,5 s); 500×250: 103 ms → 13 ms; 220×220: 22 ms → 6 ms. Se comprobó que **la partida resultante es idéntica** (mismo estado tras 60 turnos con la misma semilla, antes y después) y `test/features67.js` compara el índice con uno rehecho desde cero en el mundo abierto, el clásico y la Ciudadela.
- **Dibujo del terreno por trozos.** Los mapas con más de ~14 millones de píxeles de caché (más de ~220×220) ya no usan un lienzo único (que sobrepasa el límite de los móviles): el suelo se guarda en trozos de 32×32 casillas que solo se dibujan si se ven (máx. 48 en memoria) y la niebla se pinta en vivo agrupando casillas seguidas. Con un mapa de 500×250 de prueba, cada cuadro pasó de ~17,6 ms a ~1,8 ms en el zoom más alejado. Los mapas pequeños siguen igual que siempre.
- Pendiente para el mundo enorme: enviar el mapa en formato corto (hoy se manda entero en cada actualización) y el importador del JSON de Azgaar.

