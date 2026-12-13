A partir de la pauta de la entrega, los criterios de evaluación implícitos se dividen en **cuatro grandes dimensiones**:

### Entregables

1. Repositorio de GitHub

---

### 1. Análisis Exploratorio y Preprocesamiento (Datos)

* **Trazabilidad:** Documentación clara de la fuente y procedencia del conjunto de datos.
* **Diagnóstico de calidad:** Revisión explícita de datos faltantes, valores atípicos (*outliers*), tipos de datos y distribución general.
* **Descubrimiento de patrones:** Identificación y visualización de relaciones o comportamientos relevantes en los datos antes de modelar.
* **Justificación técnica:** Argumentación sólida detrás de cada decisión de limpieza, transformación (escalado, codificación, etc.) y selección de variables.

---

### 2. Experimentación y Rigor Metodológico (Modelado)

* **Comparación real:** Evaluación de **al menos dos alternativas** (modelos distintos o distintas configuraciones de hiperparámetros) bajo condiciones comparables.
* **Idoneidad de métricas:** Elección de indicadores coherentes con la técnica asignada y la naturaleza de los datos.
* **Requisitos específicos según la técnica asignada:**

| Técnica | Criterios obligatorios a evaluar |
| --- | --- |
| **Clustering** | • Uso de métricas internas/externas pertinentes (ej. *coeficiente de silueta*).<br>

<br>• Análisis de la cantidad de clústeres y su tamaño (evitar grupos triviales o vacíos).<br>

<br>• Perfilamiento de cada grupo (qué caracteriza a cada uno) y su utilidad práctica para el problema. |

* **Criterio de selección:** Justificación fundamentada en los resultados empíricos (y no solo por intuición) de por qué el modelo o configuración elegida es superior para el problema.

---

### 3. Calidad del Repositorio y Reproducibilidad (Entregable 1)

* **Disponibilidad de datos:** Inclusión del *dataset* o instrucciones claras y funcionales para descargarlo/obtenerlo.
* **Organización y claridad del código:** *Notebooks* limpios, ejecutables y separados lógicamente (exploración vs. experimentación).
* **Documentación (`README.md`):** Presencia de descripción del problema, pasos claros de instalación/ejecución y un resumen ejecutivo de los principales resultados.

---

### Aspectos fuera de evaluación (Reglas de alcance)

* **Desarrollo Web:** Es completamente opcional; no suma ni resta puntaje.
* **Formalidades de entrega:** Subida puntual en Campus Virtual antes del plazo y correcta configuración de permisos en GitHub y YouTube/MP4 (si no se puede acceder, no se puede evaluar).
