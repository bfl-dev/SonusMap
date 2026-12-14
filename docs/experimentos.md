# SonusMap · Experimentos y decisiones

**Pregunta.** ¿Qué distingue a los grupos de canciones y cuánto cambia la distribución de las pistas de un álbum si modificamos la representación, el modelo o la cobertura?

**Decisión.** Abrimos el explorador con K-Means, cinco grupos, seis variables y las 89.583 canciones limpias. Es el máximo de silueta entre las 20 configuraciones guardadas (k de 4 a 8) y el mayor exceso sobre una referencia con columnas permutadas para seis variables entre k=2 y k=8. Con k=2 la silueta bruta es mayor, pero solo separa canciones enérgicas de acústicas. La separación es modesta y hay solapamiento, y los grupos dependen de la escala elegida (sección [Controles de sensibilidad](#controles-de-sensibilidad)). La solución es estable y permite distinguir dos tipos de instrumentalidad que se perderían al describir las canciones solo por su energía.

## 1. Auditar antes de entrenar

El [CSV de Maharshi Pandya](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset) se identifica por SHA-256 en [datos.py](../sonusmap/datos.py). El [cuaderno de auditoría](../notebooks/01_auditoria.ipynb) muestra tipos, rangos, nulos, bigotes de Tukey, correlaciones y disponibilidad. Los conteos de duplicados se solapan.

| Control | Hallazgo | Tratamiento |
|---|---|---|
| Entrada | 114.000 filas, 89.741 ID de 22 caracteres, 114 géneros | Ignorar índice original. Conservar textos y separar créditos por punto y coma para la búsqueda |
| Vacíos | Una fila sin canción, álbum ni artista y con duración 0 | Excluirla porque no permite identificar una pista observable |
| Pulso | 157 filas con tempo 0 | Seguir al PoC y excluirlas. Un tempo sin estimación produciría distancias extremas. Se pueden perder piezas sin pulso regular |
| Duplicación | 450 repeticiones exactas sin índice. En 113.842 filas válidas sobran 24.259 repeticiones por ID | Tomar primera fila tras comprobar igualdad de las nueve variables, título, créditos y álbum por ID |
| Contexto | 720 ID con popularidad variable. 16.299 ID válidos con más de un género | Mediana por ID para popularidad y unión de etiquetas distintas. La mediana del catálogo es 33 sobre 100 |
| Versiones | 8.385 repeticiones de título y créditos entre ID distintos. 6.241 repeticiones del vector de nueve rasgos | Mantenerlas. No hay identificador de grabación para probar equivalencia. Una edición repetida puede reducir la dispersión |
| Cobertura | 57.585 claves de primer artista y título de álbum. 44.816 con una pista y 6.426 con dos | Solo 6.343 permiten el contraste aleatorio. No conocemos el número real de pistas de cada edición |

Los nueve descriptores son numéricos continuos. Los siete índices acotados están en [0,1], el tempo limpio va de 30,2 a 243,372 BPM y la sonoridad de −46,591 a 4,532 dB. Se mantienen los extremos finitos observados. La instrumentalidad tiene 29.918 ceros y un tercer cuartil de 0,094. El corte automático por rango intercuartílico descartaría buena parte del contenido instrumental. La tonalidad toma códigos del 0 al 11. Ni tonalidad, modo, compás ni duración entran en los bloques pedidos.

![Distribuciones de las nueve variables. El histograma de habla está en escala logarítmica.](distribuciones.png)

**Filtro previo.** En los intervalos de habla [0,5, 0,6), [0,6, 0,7), [0,7, 0,8), [0,8, 0,9) y [0,9, 1] hay 234, 59, 57, 165 y 630 pistas. El valle separa una segunda concentración de valores altos. Probamos conservar `speechiness < 0.70`. Salen 852 pistas (0,95 %), 759 etiquetadas como comedy. El filtro sesga la composición y deja 88.731 ID y 57.312 claves. Esta etiqueta se consultó después de fijar la regla.

## 2. Cómo repetir la comparación

Desde la raíz, ejecutar `python pipeline.py` tras la instalación del [README](../README.md). El [segundo cuaderno](../notebooks/02_modelado.ipynb) vuelve a ajustar el modelo elegido y comprueba los resultados. El primer recorrido funcional con nueve variables y k=6 se conserva en el commit `a6aad08`. Su prueba preliminar usaba 3.000 pistas. Todas las cifras siguientes proceden del experimento definitivo.

- **Bloque de seis.** danceability, energy, tempo, acousticness, instrumentalness y valence.
- **Bloque de nueve del PoC.** Las seis anteriores más loudness, speechiness y liveness. El orden exacto figura en [modelos.json](../resultados/modelos.json).
- **Escala.** StandardScaler ajustado sobre toda la población de cada escenario, restando la media y dividiendo por la desviación poblacional por columna. Así el tempo en BPM no domina por sus unidades. Se conservan la asimetría y las correlaciones. Energía y sonoridad tienen r = 0,759 y energía y acústica r = −0,735. Estandarizar no elimina la redundancia.
- **Ajustes.** Semilla 42, un hilo para las bibliotecas numéricas. K-Means++ con 10 inicios y hasta 300 iteraciones. Mezcla gaussiana de covarianza completa, dos inicios por K-Means, máximo 200 iteraciones y asignación por máxima probabilidad posterior. Se exige convergencia y k grupos efectivos. El mapa se calcula después de etiquetar.
- **Evaluación.** Silueta euclídea media sobre submatrices de 4.000 filas para limitar el coste cuadrático. La columna A reutiliza exactamente los mismos ID del catálogo completo para variables y algoritmos. La B utiliza otra muestra de 4.000 ID del filtrado para ambos escenarios. Muestreo uniforme sin reemplazo con semilla 42 y [listas de ID](../resultados/muestras.csv). No restar A de B. Davies–Bouldin (DB, menor es mejor) usa la población de ajuste de cada fila. Al cambiar de rasgos también cambia la geometría. Son métricas internas descriptivas, sin conjunto externo de verdad ni prueba de significancia.

### Comparación por etapas

KM representa K-Means y GM la mezcla. El dígito tras el algoritmo indica dimensiones. La f indica filtro. Los tamaños están en orden C1 a Ck. Cada fila logró el k solicitado sin grupos vacíos.

| Bloque | k | Silueta A | Silueta B | DB | Tamaños |
|---|---:|---:|---:|---:|---|
| KM9 | 4 | 0.1680 | 0.1732 | 1.695 | 6998 · 27170 · 36770 · 18645 |
| KM9 | 5 | 0.1782 | 0.1683 | 1.517 | 20655 · 1098 · 26824 · 33738 · 7268 |
| KM9 | 6 | 0.1901 | 0.1813 | 1.444 | 19386 · 24322 · 6630 · 1050 · 31180 · 7015 |
| KM9 | 7 | 0.1939 | 0.1903 | 1.384 | 27523 · 18082 · 10094 · 1045 · 20162 · 6464 · 6213 |
| KM9 | 8 | 0.1786 | 0.1705 | 1.389 | 12730 · 9864 · 16107 · 14926 · 5956 · 1032 · 6342 · 22626 |
| KM6 | 4 | 0.2247 | 0.2175 | 1.460 | 34433 · 26708 · 20696 · 7746 |
| KM6 | 5 | 0.2306 | 0.2311 | 1.357 | 30549 · 6623 · 19843 · 10266 · 22302 |
| KM6 | 6 | 0.2178 | 0.2158 | 1.333 | 16137 · 17497 · 14422 · 6598 · 9991 · 24938 |
| KM6 | 7 | 0.2031 | 0.2027 | 1.400 | 9837 · 20057 · 14100 · 6355 · 15219 · 12768 · 11247 |
| KM6 | 8 | 0.1975 | 0.1922 | 1.382 | 6340 · 16978 · 14377 · 9919 · 9571 · 9933 · 11668 · 10797 |
| GM6 | 4 | 0.0208 | 0.0233 | 2.518 | 45014 · 21718 · 11578 · 11273 |
| GM6 | 5 | 0.0044 | 0.0025 | 7.899 | 45151 · 16458 · 6914 · 10423 · 10637 |
| GM6 | 6 | -0.0301 | -0.0293 | 7.461 | 4297 · 43052 · 4121 · 16658 · 9101 · 12354 |
| GM6 | 7 | -0.0087 | -0.0060 | 6.979 | 3524 · 31438 · 19283 · 5081 · 14138 · 9209 · 6910 |
| GM6 | 8 | 0.0011 | -0.0039 | 4.592 | 9083 · 6220 · 12318 · 2760 · 8563 · 35895 · 7489 · 7255 |
| KM6f | 4 | — | 0.2119 | 1.436 | 24510 · 33808 · 19758 · 10655 |
| KM6f | 5 | — | 0.2306 | 1.357 | 10262 · 18925 · 22334 · 30589 · 6621 |
| KM6f | 6 | — | 0.2154 | 1.331 | 16054 · 14472 · 16756 · 6586 · 24878 · 9985 |
| KM6f | 7 | — | 0.2027 | 1.397 | 14085 · 12331 · 6358 · 15161 · 11143 · 19834 · 9819 |
| KM6f | 8 | — | 0.1917 | 1.375 | 9969 · 9827 · 9552 · 6322 · 14404 · 10627 · 16828 · 11202 |

![Silueta en cada etapa. El panel de escenarios usa la muestra común B.](comparacion.png)

1. **Variables.** KM6 mejora la silueta A en los cinco k. A k=5 pasa de 0,1782 a 0,2306 y el ARI entre particiones es 0,661. KM9 dedica 1.098 pistas a un grupo con habla media 0,83 y presencia en vivo 0,67 (ejemplo cercano al centro, *Arizona* de Jessi Campbell). A k=7 separa también 6.213 con liveness media 0,74. KM6 pierde esa distinción pero a k=5 ya distingue instrumentalidad de baja y alta energía. No es posible atribuir el cambio a una sola de las tres columnas retiradas juntas. Con menos dimensiones la silueta tiende a subir, así que la comparación bruta no basta. Frente a la referencia con columnas permutadas, a k=5 el exceso es 0,080 con seis variables y 0,042 con nueve, de modo que la ventaja se mantiene al descontar ese efecto. El bloque de seis tampoco se eligió solo por la métrica: retira la sonoridad, redundante con la energía (r = 0,759), y el habla y la presencia en vivo, que en KM9 forman grupos de formato de grabación más que de carácter musical.
2. **Algoritmo.** La mezcla completa con seis variables es estable a k=5, pero sus componentes 1 y 3 tienen energía 0,60 y 0,59 y tempo 120,6 en ambos. Separan valores muy bajos de instrumentalidad en grupos de 45.151 y 6.914 pistas. Esta estructura de densidades es difícil de distinguir por proximidad al promedio. La silueta cerca de cero y el DB alto favorecen K-Means para este explorador basado en distancia. Estas métricas favorecen grupos compactos y no evalúan la verosimilitud de la mezcla. Por eso medimos también su criterio propio. El BIC baja de forma continua de k=2 a k=8 (de 1.277.336 a 539.469), sin mínimo en el rango: la densidad pide más componentes y no respalda ninguna mezcla de cinco. La elección de K-Means responde al uso basado en distancias del explorador, no a que la mezcla ajuste peor la densidad.
3. **Escenario.** A k=5 la silueta B cambia de 0,2311 a 0,2306 y el ARI en las 88.731 comunes es 0,987. El filtro no aporta una mejora que justifique perder cobertura. Aunque el habla queda fuera de las seis dimensiones, excluir filas modifica las medias y escalas.
4. **Cantidad.** Con k=2 y k=3, calculados aparte en los controles de sensibilidad, la silueta de KM6 es 0,2763 y 0,2132. k=2 divide 63.594 canciones enérgicas de 25.989 acústicas, pero las columnas permutadas ya alcanzan 0,2313 con ese k. Cuatro grupos dan una silueta cercana pero peor DB. Seis reducen DB de 1,357 a 1,333 y separan dos perfiles enérgicos de aproximadamente 108 y 163 BPM. Se pierde silueta y algo de estabilidad al submuestrear. Elegimos cinco para mantener un perfil de alta energía fácil de recorrer y una distinción instrumental explícita. Ningún grupo de la opción elegida baja del 7 %.

### Estabilidad

ARI contra el ajuste de semilla 42, prediciendo siempre sobre todas las canciones del escenario de referencia. Las dos últimas columnas reestiman escala y modelo con 80 % de las filas sin reemplazo, usando la semilla de la columna para ambas decisiones. ARI es invariante a renumeraciones y vale 1 con particiones idénticas. Dos repeticiones por condición sirven como control de sensibilidad limitado.

| Ajuste | 7 | 123 | 80 % con 7 | 80 % con 123 |
|---|---:|---:|---:|---:|
| KM6 k=4 | 0,994 | 0,993 | 0,995 | 0,994 |
| KM6 k=5 | 0,986 | 0,990 | 0,989 | 0,986 |
| KM6 k=6 | 0,986 | 0,985 | 0,958 | 0,980 |
| KM9 k=7 | 0,992 | 0,993 | 0,987 | 0,985 |
| KM6f k=5 | 0,998 | 0,994 | 0,997 | 0,986 |
| GM6 k=5 | 1,000 | 0,997 | 0,987 | 0,993 |

### Controles de sensibilidad

[sensibilidad.py](../sonusmap/sensibilidad.py) completa la comparación sin cambiar las 20 configuraciones de la app. Los resultados están en [sensibilidad.json](../resultados/sensibilidad.json) y en el segundo cuaderno. Se usan los mismos ajustes de K-Means y la muestra A.

**Referencia nula.** Permutamos cada columna estandarizada por separado. Así se conserva cada distribución marginal y se rompe la relación entre variables. Ajustamos K-Means con cada k y medimos la silueta en la misma muestra. Repetimos con cinco permutaciones (semillas 42 a 46). El exceso es la silueta observada menos la media nula. Permite comparar bloques de distinta dimensión porque la nula tiene la misma dimensión y las mismas marginales.

| Bloque | k | Silueta | Nula media | Nula máx. | Exceso | DB | Grupo menor |
|---|---:|---:|---:|---:|---:|---:|---:|
| KM6 | 2 | 0,2763 | 0,2313 | 0,2350 | 0,0450 | 1,523 | 29,0 % |
| KM6 | 3 | 0,2132 | 0,1806 | 0,1848 | 0,0327 | 1,562 | 24,7 % |
| KM6 | 4 | 0,2247 | 0,1619 | 0,1648 | 0,0628 | 1,460 | 8,6 % |
| KM6 | **5** | **0,2306** | 0,1511 | 0,1546 | **0,0795** | 1,357 | 7,4 % |
| KM6 | 6 | 0,2178 | 0,1477 | 0,1508 | 0,0701 | 1,333 | 7,4 % |
| KM6 | 7 | 0,2031 | 0,1458 | 0,1488 | 0,0574 | 1,400 | 7,1 % |
| KM6 | 8 | 0,1975 | 0,1499 | 0,1560 | 0,0476 | 1,382 | 7,1 % |
| KM9 | 2 | 0,2604 | 0,1441 | 0,1706 | 0,1163 | 1,580 | 25,2 % |
| KM9 | 3 | 0,1608 | 0,1223 | 0,1271 | 0,0385 | 1,906 | 21,8 % |
| KM9 | 4 | 0,1680 | 0,1251 | 0,1348 | 0,0428 | 1,695 | 7,8 % |
| KM9 | 5 | 0,1782 | 0,1360 | 0,1417 | 0,0422 | 1,517 | 1,2 % |
| KM9 | 6 | 0,1901 | 0,1278 | 0,1443 | 0,0623 | 1,444 | 1,2 % |
| KM9 | 7 | 0,1939 | 0,1272 | 0,1313 | 0,0667 | 1,384 | 1,2 % |
| KM9 | 8 | 0,1786 | 0,1199 | 0,1217 | 0,0588 | 1,389 | 1,2 % |

![Silueta observada y nula por k, y exceso sobre la referencia.](sensibilidad.png)

- En todos los casos la silueta observada supera el máximo de las cinco permutaciones. Hay estructura conjunta, pero buena parte del valor (0,15 de 0,23 en la opción elegida) se explica por la forma de las marginales, sobre todo por la instrumentalidad concentrada en cero.
- Con seis variables, el exceso es máximo en k=5. Con nueve, el mayor exceso de todo el estudio aparece en k=2 (0,116), con el mismo corte entre 67.031 canciones enérgicas y 22.552 acústicas de baja sonoridad. Es una división real, pero demasiado gruesa para perfilar el catálogo, y con dos grupos no existiría la distinción instrumental.

**Mezcla gaussiana.** Mismos ajustes que GM6 (covarianza completa, dos inicios, convergencia exigida en todos los k).

| k | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|
| BIC | 1.277.336 | 658.933 | 614.684 | 579.954 | 569.159 | 551.131 | 539.469 |

AIC sigue el mismo orden. El BIC no tiene mínimo en el rango y no ofrece un k propio dentro de él.

**Escala de la instrumentalidad.** Repetimos KM6 k=5 cambiando solo la transformación previa al escalado. La silueta se mide en cada espacio y no es comparable con 0,2306. El ARI se calcula contra la partición elegida.

| Variante | Silueta | DB | ARI | Tamaños | Instrumental medio por grupo |
|---|---:|---:|---:|---|---|
| log10(instrumentalidad + 0,001) | 0,2083 | 1,455 | 0,761 | 19282 · 18418 · 15537 · 27889 · 8457 | 0,003 · 0,005 · 0,572 · 0,017 · 0,701 |
| Cuantiles a normal en las seis | 0,2141 | 1,478 | 0,261 | 17195 · 12481 · 16563 · 18534 · 24810 | 0,000 · 0,003 · 0,361 · 0,274 · 0,176 |

La transformación logarítmica conserva en buena parte la partición y los dos grupos instrumentales. La transformación por cuantiles reparte la instrumentalidad entre tres grupos y produce otra partición. La estabilidad del apartado anterior se refiere a la inicialización y al submuestreo, no a la escala. Los grupos de SonusMap describen el espacio estandarizado elegido y no una estructura independiente de esa decisión.

## 3. Perfiles y pistas representativas

Medias en unidades originales para KM6, k=5, catálogo completo. Se muestra la pista más próxima a la media del grupo en el espacio estandarizado. La app enumera desde 1 y los [perfiles de las 20 corridas](../resultados/perfiles.json) desde 0.

| Grupo y uso | Pistas | Baile | Energía | BPM | Acústica | Instrumental | Valencia | Ejemplo |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| C1 · Bailable, valencia alta | 30.549 | 0,70 | 0,72 | 119 | 0,23 | 0,02 | 0,70 | Summer Feelings · Lennon Stella y Charlie Puth |
| C2 · Instrumental de baja energía | 6.623 | 0,37 | 0,20 | 106 | 0,86 | 0,85 | 0,21 | Red Gold Yesterday · LUCHS |
| C3 · Acústico con baja instrumentalidad | 19.843 | 0,52 | 0,39 | 111 | 0,70 | 0,02 | 0,38 | Ты больная · Nikolai Erdenko y Ансамбль "Джанг" |
| C4 · Instrumental enérgico | 10.266 | 0,57 | 0,76 | 128 | 0,09 | 0,79 | 0,34 | Temple of New Jerusalem · Therion |
| C5 · Rápido y de alta energía | 22.302 | 0,47 | 0,81 | 140 | 0,08 | 0,03 | 0,37 | Feel Again · OneRepublic |

C2 y C3 ayudan a buscar acústica con distinto grado de instrumentalidad. C4 y C5 permiten hacer la misma exploración con energía alta. C1 reúne 888 pistas etiquetadas como reggaeton y 875 como salsa. Las etiquetas se superponen y no definen el grupo. La valencia aproxima un carácter musical, sin medir la emoción de una persona.

## 4. Fidelidad del mapa

Tomamos las mismas 4.000 pistas de A y las seis columnas estandarizadas. Para cada ID contamos la intersección entre sus 15 vecinos euclídeos más próximos originales y los 15 de cada mapa, excluyendo la propia fila, y promediamos la fracción. Los empates por vectores repetidos pueden modificar la medición.

| Proyección | Ajuste | Vecinos recuperados |
|---|---|---:|
| PCA 3D | SVD completa sobre el catálogo, medida sobre A | 35,12 % |
| UMAP 3D | Sobre A, métrica euclídea, 15 vecinos, min_dist 0,1, 300 épocas, semilla 42 | 51,51 % |

PCA explica 36,09 %, 23,37 % y 15,02 %, en total **74,48 %**. Con nueve variables explica 61,82 %. UMAP recupera más vecinos locales en esta prueba. El ajuste de PCA usa la población para que la prueba refleje el mapa servido, mientras que UMAP ve solo la muestra. No extrapolamos esa ventaja a todo el catálogo. Usamos PCA en la aplicación porque da una transformación común para todas las pistas del escenario y permite recuperar cualquier selección. Se guardan [ambos mapas de evaluación](../resultados/mapas.csv) y [las mediciones](../resultados/validacion.json).

## 5. Álbumes y demostración

Para cada clave calculamos la media de las distancias euclídeas al centro de sus n vectores estandarizados. Para n ≥ 3 comparamos con 500 conjuntos uniformes de n ID del escenario activo, sin reemplazo dentro de cada conjunto. Reutilizamos el control por tamaño y espacio con NumPy default_rng y semilla 2026 + n. Mostramos la mediana de referencia y el porcentaje con dispersión menor o igual a la observada. Un porcentaje bajo indica mayor similitud relativa. Es una referencia descriptiva sin emparejamiento por artista o género. El mínimo de tres evita inferir cohesión de un punto o un solo par y no garantiza cobertura suficiente.

**Caso 1 · Favourite Worst Nightmare, Arctic Monkeys.** Con el modelo inicial, buscar *Fluorescent Adolescent*, elegir la versión del álbum y pulsar su título de álbum. También puede buscarse el álbum directamente. Hay 11 pistas, cuatro en C1, incluida esa canción, y siete en C5, incluida *505*. El 64 % está en el grupo dominante. Dispersión 1,15 frente a 2,23 de mediana. Ninguno de los 500 controles resultó tan compacto. El 0 % observado tiene resolución limitada y no implica probabilidad nula.

**Caso 2 · Aquamosh, Plastilina Mosh.** En Álbumes buscar *Aquamosh*. Sus diez ID se distribuyen entre C1 (4), C4 (4) y C5 (2). *Niño Bomba*, *Encendedor* y *Ode To Mauricio Garces* ejemplifican esos grupos. Dispersión 1,78 frente a 2,20 y percentil empírico 4,4 %. Cambiar a K-Means, nueve variables, k=5, completo. Quedan tres en C3 y siete en C4, con dispersión 2,14 frente a 2,63 y percentil 6,4 %. Los números de cluster son locales y las distancias brutas entre espacios no son directamente comparables. Con la mezcla de seis variables y k=5 cambian los conteos a 5, 3 y 2 en C2, C4 y C5. La dispersión vuelve a 1,78 porque depende de las variables y el escalado, independientemente del algoritmo.

**Control de cobertura.** *Random Access Memories* de Daft Punk tiene dos pistas observadas. La interfaz muestra la distancia y marca evidencia insuficiente sin calcular percentil. La clave agrupa colaboraciones si el primer crédito coincide, pero puede separar pistas con otro artista principal o mezclar reediciones y homónimos. Los resultados describen solo lo disponible en este catálogo.
