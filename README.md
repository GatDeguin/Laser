# ORUN 10.0 · El último tren

**[Jugar en el navegador](https://gatdeguin.github.io/Laser/)**

Abrí el enlace en Chrome o Edge con aceleración gráfica. Elegí **Historia → Jugar con cámara** y permití el acceso a la webcam. Mirá al centro del televisor y mostrá las palmas. También podés elegir **Jugar con mouse**. La primera carga puede tardar mientras el navegador recibe los modelos 3D y de seguimiento. La versión web funciona sin instalar programas.

La cámara se procesa en tu dispositivo. El progreso se guarda en el navegador y es independiente del de la versión local de Windows.

## Versión local y código fuente

**[Descargar ORUN 10 para Windows](https://github.com/GatDeguin/Laser/releases/download/v10.0.0/ORUN-10-Windows.zip)** · [Ver la versión publicada](https://github.com/GatDeguin/Laser/releases/tag/v10.0.0)

Para jugar en Windows, instalá [Node.js](https://nodejs.org/), extraé el ZIP completo y abrí **Jugar.cmd**. Dejá abierta la consola mientras jugás. Usá Chrome o Edge con aceleración gráfica. La cámara es opcional y el vídeo se procesa en tu equipo.

Para ejecutar el código fuente con Node.js 24, abrí una terminal en la carpeta del proyecto y ejecutá `npm ci` y `npm run dev`. Para preparar la versión local sin conexión, ejecutá `npm run build` y después `npm start`. El juego se abre en [127.0.0.1:5173](http://127.0.0.1:5173/) si el puerto está disponible.

Elegí **Historia** y jugá con cámara o con mouse. Desde el primer aviso en la cantina hasta la última entrega de Sae hay 33 etapas, con una sola partida y una sola calibración. El juego guarda el comienzo de la siguiente etapa al completar la anterior. Si cerrás el juego en mitad de una prueba, **Continuar historia** retoma el principio de esa prueba.

## Una sola historia

- **Prólogo.** Lía avisa que el tren quedó inmovilizado en el viaducto. En el taller reparás el ala de Nim.
- **La llamada y el jardín de Ona.** Volvés a poner en servicio la mesa de señales. Tras nivelar el puente ayudás a Ona a comunicarse con su hijo Teo mediante seis notas y las luces del jardín.
- **Bajo la sal y el eclipse.** La respuesta de Teo confirma que hay gente en el primer coche. Encendés los motores, protegés el tren y recuperás el mando de la vía.
- **El último sol.** Nim intenta despertar a Helio. Tu decisión sobre la energía cambia el rescate y las conversaciones posteriores.
- **El billete de Teo.** Bajás al andén 03 para guiar al tren y reunir a Teo con Ona.
- **Epílogo.** Tres días después, una señal en el ala de Nim te lleva de viaje con Sae. La carta de su madre cierra la historia en la cantina.

## Voces y cinemáticas

Las once secuencias de Historia se reproducen completas. **Esc** pausa la imagen y la voz. Al reanudar, el diálogo sigue desde el mismo punto. Si volvés al menú o cerrás el juego, al continuar se repite la secuencia interrumpida. Una secuencia terminada queda registrada.

Los 24 planos se animan en el motor 3D. La posición de tus ojos modifica la perspectiva en los primeros planos cuando usás la cámara. Los modelos reaccionan al sonido de sus voces. Fijate en la antena de Ona, las alas de Nim y el iris de Helio. La opción de movimiento reducido atenúa estos gestos. La profundidad de campo en primeros planos requiere calidad automática o alta.

El reparto tiene siete voces sintéticas en español, generadas con voces predefinidas de [Supertonic 3 de Supertone](https://huggingface.co/Supertone/supertonic-3). Se grabaron 143 intervenciones, casi diez minutos de audio contando caminos alternativos, pistas y recuerdos. Las pistas Ogg Vorbis están incluidas en el juego. La reproducción funciona localmente, sin micrófono, servicios de voz ni descargas adicionales.

En **Práctica libre** podés repetir capítulos, adelantar el jardín, el andén o el correo, o ensayar con Helio. Las prácticas conservan sus propias marcas y desbloqueos. La próxima etapa, las reservas y las decisiones de Historia quedan a salvo. **Nueva historia** aparece después del cierre y permite volver al prólogo conservando récords y desbloqueos.

## Ajustes y guardado

- **Partida** muestra el progreso. Podés activar la asistencia y el contador de puntos.
- **Imagen** incluye resolución automática, alta o de rendimiento, vista inmersiva, movimiento reducido y pantalla completa.
- **Sonido** separa volumen general, voces, música y efectos. Elegí **Probar voz y sonido estéreo** para escuchar a Nim. La mezcla baja la música y el ambiente durante el diálogo. Silenciar las voces conserva los subtítulos y la duración de cada plano.
- **Cámara** regula el paralaje, el alcance, la estabilidad y la pausa con las dos palmas.
- **Lectura** cambia el tamaño de letra, el tiempo de lectura y el fondo de los subtítulos.

Para empezar de cero, usá **Ajustes → Partida → Reiniciar progreso → Borrar todo el progreso**. Esto cierra la sesión activa y borra la partida local, récords, recuerdos, decisiones, reservas y desbloqueos. Las preferencias se conservan. **Restaurar ajustes** solo cambia las preferencias. Ambas acciones piden confirmación.

Las partidas anteriores se migran en el mismo navegador y dirección. Si ya cruzaste el viaducto, retomás el andén o el correo según lo completado. Si terminaste todas esas partes, podés ver la nueva escena final. Las pruebas 01 a 20 de esta guía se refieren a la numeración del rescate en Práctica libre. En Historia se cuentan las 33 etapas en orden.

## El ojo de Helio

Helio, el centinela del viaducto, enseñó a volar a Nim. Durante el eclipse, la sal del desierto cubre su ojo y el tren queda atrapado. Lo que ves sobre la mesa es la proyección del centinela que está en el puente.

Para practicar directamente, elegí **Práctica libre → Ensayar con Helio**. Hay tres puntos de entrada. Podés terminar el ensayo con una sola mano. Las grabaciones se juegan hasta el despertar de Helio, sin cambiar los capítulos, las reservas, los finales ni el récord de la campaña.

1. **La coraza.** Devolvé los cuatro pulsos. Fijate cómo se despliegan las alas y se sueltan las placas.
2. **La sal del eclipse.** Retirá los cinco cristales con pasadas rápidas. En esta fase queda expuesto el ojo de Helio.
3. **Los tres seguros.** Sujetá el seguro turquesa con una pinza o el botón izquierdo del mouse. Tirá hacia el aro dorado hasta oír la nota. Los seguros se abren hacia arriba a la izquierda, arriba a la derecha y abajo, en ese orden. Si soltás uno antes de tiempo, esperá a que vuelva al origen. Las pantallas indican la carga de Nim y cuánto recuperó la vista Helio.
4. **El despertar.** Abrí la mano frente al ojo durante un segundo y medio. Con el mouse, dejá el cursor en el centro sin pulsar. En la campaña, la siguiente decisión te permite elegir cómo usar la última chispa.

## Por qué el rescate empieza en una cantina

La Cantina del Ocaso está encima del andén 03. Durante años los guardas manejaron el viaducto desde esa sala. Al automatizarse la línea, Ona abrió la cantina y conservó el tablero manual. Recordaba el eclipse en que el centinela confundió los trenes con rocas en caída.

En tu primer turno de guardia, la sombra alcanza la torre y el centinela frena el último tren en mitad del puente. Hay 42 personas en tres coches. Teo, el hijo de Ona, va en el primero. Los guantes se conectan con la antigua mesa. El Velo transmite a la vía los movimientos que hacés sobre sus proyecciones.

- **El taller** está al fondo de la cantina. Ahí reparás a Nim, que chocó al traer la alarma.
- **La mesa** permite llamar a Lía y trazar el desvío. La entrada del túnel está a la derecha del puente y la vía llega al andén bajo la cantina.
- **La terraza** tiene una baranda con mandos que requieren ver el puente directamente. Salís a nivelar la vía, proteger el techo y asegurar los enganches de los tres coches.
- **La sala de señales** vuelve a funcionar tras la tormenta. Dos mamparas protegen a los clientes mientras trabajás. Mirá el semáforo y el letrero sobre el arco cuando se libera la vía.
- **El andén 03** queda al final del túnel. Desde ahí podés guiar a Lía hasta el punto de parada para que Ona reciba a Teo.

Cuando completás un gesto en la mesa, un pulso de luz viaja al viaducto y las ventanillas del tren se iluminan. En **Lluvia de vidrio**, mirá los coches detrás del escudo de tu mano. La cúpula del tren responde al lugar del impacto y enrojece si dejás pasar un fragmento. Con movimiento reducido se omite el rastro de partículas.

El jardín transcurre durante el eclipse. El correo de Sae cierra la historia. La guardia nocturna es una actividad libre después del rescate.

## Jugar en el televisor

1. Conectá la computadora al televisor en modo duplicado o extendido. Ubicá la webcam de la computadora centrada junto a la pantalla. Usá el televisor en horizontal.
2. Si descargaste el ZIP, extraelo completo. Abrí **Jugar.cmd**. El lanzador usa Node.js y el navegador predeterminado. Si no se abre la pestaña, copiá la dirección indicada en la consola a Chrome o Edge con aceleración gráfica. Dejá la ventana de la consola abierta mientras jugás. Si la partida ya está abierta, se reutiliza el servidor.
3. Pasá la ventana al televisor. Pulsá **F** para pantalla completa. Elegí **Historia → Jugar con cámara** o **Continuar historia**. El navegador pedirá permiso. No hace falta micrófono.
4. Con luz frontal, encuadrá cara, hombros y manos. Mirá al centro y mostrá las dos palmas a la altura del pecho. También podés jugar con una sola mano. Mantené la postura hasta completar la cuenta regresiva. Si los ojos no se detectan, probá acercarte o reducir la contraluz. Podés centrar manualmente con una mano visible.
5. Mové una mano y seguí la luz que acompaña al guante. La mesa marca el avance y los brazales muestran las vidas. Las pruebas cambian solas. Si ambas manos salen de cuadro se detienen los objetivos activos.

**C** recalibra, **Esc** o **P** pausa y **M** controla el sonido. También podés mantener ambas palmas arriba durante un segundo para pausar, bajarlas y repetir para reanudar. El menú inicial y el permiso de cámara se controlan con mouse o teclado. Una vez calibrada la cámara, en pausa, ajustes o desenlaces, mové una palma arriba y abajo para elegir una opción y sostené la pinza medio segundo para confirmar. En los deslizadores, mové la pinza hacia los lados. Abrí los dedos antes de elegir otra opción. En Ajustes podés cambiar la profundidad, mostrar los indicadores convencionales, bajar la resolución o aumentar la tolerancia de las pruebas con el modo asistido.

## Manos y calibración

En la vista previa, **Probar gestos** pausa la cuenta regresiva. Mirá el rótulo de cada muñeca. Abrí la mano, juntá las yemas del pulgar y el índice, después cerrá el puño. El trazado cambia de turquesa a dorado al detectar un agarre. Para terminar, abrí las manos y elegí **Centrar y jugar**. Si cambiaste de posición, pulsá **C** para repetir la calibración.

- En **Ajustes → Cámara → Alcance de manos**, subí el valor para llegar a las esquinas con menos movimiento del brazo. Bajalo para apuntar con más precisión en un espacio amplio.
- En **Ajustes → Cámara → Seguimiento**, elegí **Estable** si el punto tiembla cuando intentás mantener la mano quieta. **Rápido** responde antes a los cambios pequeños. **Equilibrado** es el ajuste inicial.
- Se estiman 21 puntos por mano. La orientación de la palma, la separación de los dedos y las 15 articulaciones del guante se calculan en 3D. La distancia de referencia se calcula por separado para cada palma abierta. Al agarrar un objeto, la pose se adapta al tamaño y a la orientación del objeto. La cámara monocular puede perder de vista dedos tapados. Si una mano deja de responder, separá las manos y mostrá la palma completa.

## El jardín de Ona

El jardín se abre al nivelar el puente. Para ensayarlo elegí **Práctica libre → El jardín de Ona**. Podés jugar con una mano. Con mouse, mantené el botón izquierdo para hacer pinza y soltalo para abrir la palma. Cada capítulo tiene su propio punto de guardado.

1. **Bajo la sal**. Sujetá la anilla turquesa y tirá hacia la punta dorada. Seguí tirando después del primer crujido hasta que la costra se desprenda.
2. **Agua de luna**. Atrapá la gota azul y llevala a la flor dorada. Abrí la mano encima del cáliz. Si la soltás en movimiento, la gota continúa su trayectoria hasta caer.
3. **El primer vuelo**. Acercá la palma abierta a Bruma. Esperá a que te siga y guiala por encima o por debajo de las espinas rojas. Quedate sobre cada flor hasta que se ilumine.
4. **La canción de Teo**. Tocá las flores en el orden que indican los seis pulsos dorados. Cuando el aro coincide con el borde de la flor, sumás 50 puntos extra. Si perdés una nota, escuchá el siguiente pulso. Después de la última, mirá las ventanas del tren.

Al terminar, Bruma te acompaña en la cantina. Buscala a la izquierda de la mesa y acercale la palma abierta para que se pose en el guante. La conversación de la prueba 18 recuerda lo que pasó en el jardín.

## El ala de Nim

En el taller, la luz azul indica dónde agarrar. Sostené una pinza o el botón izquierdo hasta que oigas el encastre. Abrí la mano o soltá el botón entre pasos. Podés completar todo el prólogo con una sola mano.

1. Levantá el tirador de la persiana izquierda.
2. Extraé la batería iluminada y sostenela un instante en el receptáculo dorado de la derecha. Si la soltás antes, vuelve al armario.
3. Sujetá el pomo de la rueda central y completá tres cuartos de vuelta en cualquier dirección. El trinquete mantiene el avance si necesitás volver a tomar el pomo.
4. Acercá el ala de cobre al hombro descubierto de Nim.
5. Bajá la palanca de encendido.

La pared se levanta y comienza la primera prueba de la campaña. Se conserva el ala reparada al volver a jugar, junto con los capítulos y récords ya desbloqueados. Si salís a mitad del prólogo, el taller vuelve a empezar. El reloj de los guantes se ilumina durante el agarre. En la campaña, el arco representa la fracción superada de la prueba.

## El billete de Teo

Tras cruzar el puente, bajás automáticamente al andén. Para ensayar elegí **Práctica libre → El billete de Teo → Bajar al andén**. Podés jugarlo con una sola mano.

1. **El toque de llegada.** Empujá el badajo con la palma abierta hacia el tope iluminado. Alterná derecha e izquierda durante cuatro campanadas. Con mouse, atravesá el badajo con el cursor sin pulsar. Si no llega al tope, hacé un barrido un poco más rápido.
2. **La puerta de sal.** Cerrá una pinza sobre el cristal turquesa. Cuando oigas la grieta y veas que se vuelve dorado, abrí la mano. Repetí con el segundo cristal. Sujetá el tirador izquierdo y arrastralo hasta el tope. Soltalo y hacé lo mismo hacia la derecha. Si lo soltás antes, el resorte lo devuelve. Con mouse, mantené pulsado el botón izquierdo para sujetar.
3. **Billete de vuelta.** Tomá el trozo iluminado y soltalo en su silueta. Cuando las tres piezas encajen, sostené la palma abierta bajo el billete o dejá el cursor ahí sin pulsar. El papel se da vuelta. Al final podés levantar la mano o subir el cursor para saludar a Teo.

## Línea fantasma

Viajás con Sae después del reencuentro de Ona y Teo. Para ensayar elegí **Práctica libre → Línea fantasma → Subir al tren**. Sae te pide recuperar un correo perdido hace cuarenta años. Usá los instrumentos de la cabina para recorrer la vía de ceniza, cruzar el cañón y llegar a la estación del otro lado del túnel.

| Tramo | Con cámara | Con mouse |
|---|---|---|
| La vía de ceniza | Hacé pinza en el mando azul. Subilo y esperá en cada una de las tres marcas doradas | Arrastrá el mando y sostenelo en cada marca |
| El desfiladero | Mové una mano hacia la izquierda, el centro o la derecha y mantené la posición hasta atravesar la puerta verde | Mové el mouse horizontalmente sin pulsar |
| La falla | Cerrá el puño sobre el hielo y abrí la palma cuando se complete el anillo | Mantené pulsado el bloque y soltá cuando brille |
| A oscuras | Llevá la punta azul con una pinza. Rodeá la descarga roja por arriba o por abajo y sostené la punta en el conector dorado | Arrastrá la punta sin atravesar el centro de la descarga |
| Cartas a casa | Esperá con la mano abierta. Cerrala cuando la luz entre en el sector dorado y abrila entre frenadas | Hacé un clic por cada señal y soltá antes de la siguiente |

Cada tramo superado queda disponible en el menú de la expedición. Al fallar tres veces en los tramos de riesgo se repite el tramo actual. El modo asistido da dos vidas más, ralentiza las pruebas y amplía la tolerancia.

Al llegar al final, ofrecé la palma al mensajero. Cuando vuelvas a la mesa, buscá al ave a la izquierda de la ventana y acercá una mano abierta para llamarla. Se aparta cuando usás el sable. Si jugás con mouse, dejá el botón suelto para abrir la mano.

## Campaña

Sobre la mesa se proyecta una maqueta del tren. Cada acierto enciende más ventanillas. La maqueta se achica cuando un objetivo pasa por el centro de la mesa.

Después de una conversación, abrí la mano antes de agarrar una pieza. Antes de recibir el sable, acercá la palma abierta a Nim y esperá su saludo y una pista. En las pausas entre objetivos, probá a sujetar una botella o una taza por la parte ancha y levantarla. Al frenar la mano, el té oscila. Girá la muñeca para servirlo poco a poco o usá la rueda del mouse mientras sujetás la taza. Si jugás con dos manos, podés recoger el chorro en otra taza que tenga espacio. Las gotas que caen a la mesa forman charcos. Una caída fuerte o un barrido del filo pueden romper el recipiente. Los fragmentos chocan con los objetos de la mesa y desaparecen al cabo de unos segundos. Los objetos vuelven al reiniciar o cambiar de prueba.

Si un recipiente se rompe por un golpe o una caída antes de recibir el sable, tenés unos cuatro segundos para acercar la palma abierta al aro turquesa. Dejala quieta medio segundo hasta que el Velo reúna los fragmentos. Con mouse, dejá el cursor dentro del aro sin pulsar. El recipiente vuelve a su lugar y el líquido queda derramado. Los cortes del sable son definitivos durante esa prueba. Al cortar un prisma, las dos mitades caen por separado y pueden rebotar sobre la mesa.

El latón y el esmalte de la mesa reaccionan a los guantes. Las motas de polvo se desplazan con las manos. Si se rompe una botella o una taza, los clientes cercanos reaccionan al ruido. Cada recipiente se divide en dieciocho fragmentos curvos y una base, sujetos al límite de piezas físicas simultáneas. Al recomponerlo, cada fragmento regresa a su lugar. El líquido derramado queda sobre la mesa.

Podés levantar un recipiente con cada mano, soltarlos por separado o empujarlos pasando la palma. Apuntá al recipiente hasta ver las marcas azules. Hacé pinza para atraerlo. Girá la muñeca para inclinarlo o, con el mouse, girá la rueda mientras sostenés el botón izquierdo. La rapidez con que movés la mano antes de soltar determina el lanzamiento. Los recipientes están disponibles en las pruebas de mesa sin sable. Los objetivos de la prueba tienen prioridad. En la mesa, buscá los dos faroles cilíndricos de las esquinas superiores. Dejá la palma abierta o el cursor sobre cada uno medio segundo para encenderlo en azul. Al encender los dos suena **El acorde de Orun**. Suma 125 puntos y recupera una vida si te falta alguna, una vez por prueba de mesa. Un barrido rápido del sable desprende los paneles del farol y apaga su luz hasta el siguiente intento.

Lía y Ona se comunican por proyecciones con subtítulos. Cada personaje tiene una señal sonora propia. El viaje alterna entre la mesa de la cantina y la terraza del viaducto. El eclipse, las luces del puente y el tren cambian con tu avance.

**Reservas de emergencia.** Al terminar las pruebas **06, 10 y 18** aparece un cristal verde. Cerrá los dedos en pinza sobre el cristal o mantené pulsado el mouse durante medio segundo. Tenés seis segundos para atraparlo, nueve en modo asistido. Cada reserva suma 250 puntos la primera vez y se conserva al repetir el capítulo. En **Práctica libre**, ◇ indica una reserva pendiente y ◆ una recuperada. Con las tres aparece una opción adicional en la prueba 20.

| Prueba | Gesto | Mouse o pantalla táctil |
|---|---|---|
| Primer contacto | Mantené la palma sobre cada luz | Apuntá al centro |
| El astrolabio | Hacé una pinza sobre la punta azul y girala hasta el aro dorado | Arrastrá la punta azul y mantenela alineada |
| En órbita | Seguí la estrella | Seguí el anillo |
| El eco | Repetí la secuencia de luces | Detenete brevemente en cada sello |
| Dos orillas | Cargá ambos extremos con las palmas o una mano por vez | Completá un aro y pasá al otro antes de que se vacíe |
| El contrapeso | Seguí el peso dorado con una mano o mantenelo centrado entre las dos | Mové el peso azul de lado a lado para equilibrar la vía |
| Gravedad | Juntá pulgar e índice y llevá el cristal al aro | Arrastrá sin soltar |
| Bajo la cantina | Recorré los nodos luminosos en orden | Seguí la línea con breves pausas en cada nodo |
| Sobrecarga | Cerrá la mano y volvé a abrirla sobre el pulso | Pulsá y soltá |
| Lluvia de vidrio | Abrí una o ambas palmas debajo de los fragmentos | Mové el escudo horizontalmente sin pulsar |
| Arco de luz | Hacé una pinza sobre la celda, tirá hacia atrás y soltá al apuntar al aro | Arrastrá hacia atrás y soltá |
| El legado | Cerrá la mano sobre la empuñadura | Mantené pulsado |
| Danza de luz | Cruzá los cristales con el filo | Hacé una pasada rápida |
| Los cerrojos | Tocá el extremo azul y seguí la ranura hasta el extremo dorado | Recorré la línea en la dirección de las flechas |
| La resonancia | Esperá fuera del anillo y tocá al verlo dorado | Acercá el filo en el momento justo |
| El centinela | Interceptá cada pulso entrante | Colocá el filo en su trayectoria |
| Carga frágil | Cortá el ámbar evitando la cápsula azul | Deslizá el filo sin atravesar el azul |
| Los tres enganches | Sostené la cápsula con una pinza y pasá por ambos huecos | Arrastrá sin rozar las dos barreras móviles |
| El último sol | Desviá, cortá, sacá los tres seguros y abrí la palma sobre el ojo | Arrastrá cada seguro al tope. Soltá el botón y apuntá al ojo |
| Una última chispa | Cerrá la mano sobre la opción elegida | Mantené pulsado la opción elegida |

Se guardan las mejores marcas, los finales y el punto de continuación en el navegador. Usá el mismo navegador y la misma dirección para recuperar el progreso de las ediciones anteriores. Una derrota reinicia la prueba actual. Podés repetir capítulos desde **Práctica libre**. La opción de mouse permite completar la misma campaña y no pide acceso a la cámara.

### Turno de guardia

Tras un desenlace, elegí **Práctica libre → Turno de guardia**. Desde la terraza, practicá con las grabaciones del centinela. Alterná desvíos, cortes y pulsos sincronizados. Cada seis aciertos sube la velocidad hasta el límite de dificultad y recuperás una vida. Se conserva el récord del turno. Para ensayar otra decisión, repetí la prueba 20 en Práctica libre.

## Explorar cantina

En el menú, elegí **Explorar cantina**. Caminá con **W A S D**, arrastrá para mirar y usá las flechas para avanzar, retroceder o girar. **E** lee los mensajes de la mesa, las dos barras, la puerta y el andén cuando te acercás. **T** alterna ocaso y eclipse. **R** activa o despeja la tormenta. Si preferís evitar los destellos de relámpagos, activá la reducción de movimiento en Ajustes. **H** oculta los controles para sacar capturas. **Esc** vuelve al menú. Estás en el momento en que el tren se detiene. El recorrido va de los reservados a la terraza. La mesa se retrae cuando te acercás para dejarte pasar y vuelve a subir cuando te alejás. Los edificios de la ciudad son escenografía exterior. **L** enciende la linterna. Las cinco luces guardan recuerdos, que podés activar apuntando brevemente cuando estás cerca o con **E** en cada lugar.

Para recorrerla frente al televisor, entrá en **Explorar cantina → Usar cámara** y calibrá. No hace falta caminar en la habitación. Con la pinza cerrada en el centro, avanzás. Bajala para retroceder o desplazala a un lado para girar en el lugar. Abrí la mano para detenerte y dirigí la luz a un cristal hasta que se complete el círculo. El brazalete indica los recuerdos descubiertos. Mantené ambas palmas arriba durante algo más de un segundo para volver al menú. **C** centra nuevamente la cámara.

## Seguimiento y límites

MediaPipe procesa el vídeo en este equipo. Si el navegador indica cuatro o más procesadores lógicos, el seguimiento de las manos se ejecuta en paralelo al de la cara y el torso. En equipos más pequeños se intercalan las tres tareas. El juego no graba ni transmite vídeo. La cámara queda activa durante la pausa para reconocer el gesto de reanudación. Se libera al volver al menú o al cambiar al mouse. El tamaño aparente de las manos y la distancia entre los ojos permiten estimar profundidad. La cámara mueve la perspectiva de un único punto de vista, con ajuste leve por iris y hombros. Es paralaje monocular, sin estereoscopía. Con poca luz, oclusiones o distancia excesiva, baja la precisión. El seguimiento del cuerpo se concentra en el torso, los hombros, los codos y las muñecas. Los personajes tienen animación corporal y reacciones programadas. La destrucción abarca botellas, tazas, faroles, bloques de hielo, cristales, cerrojos y la coraza del centinela. Las grietas de la cabina señalan el impacto y se limpian al cambiar de tramo. Los edificios permanecen fijos. Los mecanismos del taller usan recorridos limitados, ayuda de encastre y retorno magnético. El movimiento de los recipientes y sus colisiones usan Rapier. Las sombras de la linterna del taller se calculan en tiempo real en calidad alta. El haz de exploración ilumina los materiales de la cantina. Los reflejos de la mesa usan la información visible en pantalla y se desvanecen en los bordes. Con resolución de rendimiento se desactivan las sombras dinámicas y el posprocesado, se conservan las sombras precalculadas.

## Archivos y pruebas

Conservá Jugar.cmd, jugar.mjs y la carpeta dist juntos. Esta copia compilada funciona sin internet y requiere Node.js instalado. Se probó con Node 24 y Chrome para Windows. El servidor escucha solo en la interfaz local. Para cerrar un servidor propio, usá Ctrl+C en su ventana.

En el proyecto fuente, usá npm ci y npm run dev para desarrollo. npm run build genera dist. npm test ejecuta las simulaciones de campaña y los controles de seguimiento. Con Chrome instalado y el servidor de producción en marcha, npm run qa, node tests/story.mjs, node --experimental-strip-types tests/audio.mjs, node --experimental-strip-types tests/through.mjs, node tests/cinema.mjs, node tests/helio.mjs, node tests/arrival.mjs, node tests/garden.mjs, node tests/prism.mjs, node tests/ala.mjs, node tests/tren.mjs, node tests/storm.mjs, node tests/reserva.mjs, node tests/expreso.mjs, node tests/acorde.mjs, node tests/televisor.mjs y node tests/tour.mjs comprueban los flujos de navegador. La prueba de cámara usa una imagen sintética en un flujo de vídeo local. `node tests/browser.mjs camera` mide por separado los cuadros dibujados y las detecciones recibidas. Para probar la variante de un solo proceso de seguimiento, definí la variable SINGLE_WORKER=1 antes de ejecutar la prueba. Con el argumento camera, definí TOUR_CAMERA=1 para probar la exploración, ARCHIVE_CAMERA=1 para el taller, GARDEN_CAMERA=1 para el jardín, HELIO_CAMERA=1 para el ojo de Helio, ARRIVAL_CAMERA=1 para el andén o EXPRESS_CAMERA=1 para la cabina. Usá una sola de esas variables a la vez. TEST_URL permite elegir otra dirección. GESTURES_CAMERA=1 activa una secuencia de prueba que simula el contacto de las yemas y el movimiento al centro después de la detección.

- src/helio.ts controla la reparación. src/sunbird.ts y src/plumage.ts articulan al centinela. src/ceramics.ts genera los fragmentos de los recipientes. src/inlay.ts controla los grabados y el polvo. src/optics.ts calcula los reflejos, la oclusión de los rayos de sol y las sombras de contacto.
- src/arrival.ts calcula el péndulo, las puertas y el billete. src/platform.ts conecta la estación de src/concourse.ts con los personajes de src/family.ts y los objetos de src/bell.ts y src/ticket.ts. src/link.ts lleva los impulsos de la mesa al tren y anima el escudo exterior.
- src/line.ts relaciona cada capítulo con su ubicación, las señales y la posición del tren. src/dispatch.ts modela las mamparas, el letrero, el semáforo y el túnel.
- src/garden.ts contiene las reglas del jardín. src/botany.ts modela las flores y a Bruma. src/diorama.ts anima el tren en miniatura y src/prism.ts crea los cristales que se separan al cortarlos. src/physics.ts calcula los impactos y la reconstrucción de recipientes.
- src/joints.ts calcula la postura de cada mano. src/tracking.ts filtra el movimiento recibido de public/tracker.js y src/glove.ts crea la malla y el esqueleto de los guantes.

- oruns/out/Orun.blend contiene el entorno editable en Blender 5.3 con la cámara y las luces de referencia.
- public/art/orun.glb incluye la arquitectura, las barras, los personajes, los vehículos y la ciudad. Los materiales de pantalla, el cielo, el planeta, la mesa de juego, los instrumentos, la baranda, los hologramas, las manos y los efectos se completan en Three.js. El aspecto en Blender varía respecto del juego.
- src/archive.ts contiene las reglas del prólogo y src/foundry.ts y src/workshop.ts modelan y animan la máquina. Los controles de exploración y las luces de los recuerdos están en src/walk.ts y src/patrol.ts.
- src/cab.ts, valley.ts y controls.ts modelan la cabina y el trayecto en Three.js. En src/expedition.ts están las cinco pruebas. Los faroles y el mensajero son modelos articulados de src/lanterns.ts y src/messenger.ts.
- oruns/parts.json, parts y export.py guardan el montaje reproducible. En oruns, con Python 3, ejecutá python tools/bl.py --log logs/build.log --extra export.py,tools/assembly_check.py -- --views none. Para comprobar el archivo, usá python tools/bl.py --log logs/reimport.log --script tools/reimport.py. El entorno se generó con AO_RAYS=10.
- docs/arte.md detalla los recursos visuales y sus indicaciones. Rapier 3D de Dimforge aporta la física con licencia Apache 2.0. Las licencias de componentes están en dist/licenses.
