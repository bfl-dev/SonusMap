"""Controles de sensibilidad de la selección: rango de k, referencia nula, BIC y escalas."""
import json

import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, davies_bouldin_score, silhouette_score
from sklearn.preprocessing import QuantileTransformer, StandardScaler
from threadpoolctl import threadpool_limits

from .datos import BASE, POC, leer, preparar
from .modelos import RESULTADOS, SEED, entrenar, muestrear

K = range(2, 9)
PERMUTACIONES = 5
ELEGIDO = 5


def ajustar(x, k, m, seed=SEED):
    """K-Means con los ajustes del estudio, silueta sobre la muestra A y DB poblacional."""
    y = entrenar(x, k, "km", seed).predict(x)
    return y, dict(k=k, silhouette=float(silhouette_score(x[m], y[m])),
                   db=float(davies_bouldin_score(x, y)),
                   minimo=float(np.bincount(y).min() / len(y)))


def rango(df, m):
    """Amplía la búsqueda de k a 2 y 3 en ambos bloques de variables."""
    salida = {}
    for espacio, variables in [("6", BASE), ("9", POC)]:
        x = StandardScaler().fit_transform(df[variables])
        salida[espacio] = [ajustar(x, k, m)[1] for k in K]
        print("rango", espacio, [round(r["silhouette"], 4) for r in salida[espacio]], flush=True)
    return salida


def nula(df, m):
    """Permuta cada columna por separado: conserva las marginales y rompe la dependencia."""
    salida = {}
    for espacio, variables in [("6", BASE), ("9", POC)]:
        x = StandardScaler().fit_transform(df[variables])
        siluetas = np.empty((PERMUTACIONES, len(K)))
        for p in range(PERMUTACIONES):
            rng = np.random.default_rng(SEED + p)
            permutada = rng.permuted(x, axis=0)
            for j, k in enumerate(K):
                y = KMeans(k, n_init=10, random_state=SEED).fit_predict(permutada)
                siluetas[p, j] = silhouette_score(permutada[m], y[m])
        salida[espacio] = dict(k=list(K), media=siluetas.mean(axis=0).tolist(),
                               maximo=siluetas.max(axis=0).tolist())
        print("nula", espacio, np.round(siluetas.mean(axis=0), 4).tolist(), flush=True)
    return salida


def mezcla(df):
    """BIC y AIC de la mezcla gaussiana completa, el criterio propio de un modelo de densidad."""
    x = StandardScaler().fit_transform(df[BASE])
    salida = []
    for k in K:
        try:
            modelo = entrenar(x, k, "gm")
        except RuntimeError:
            salida.append(dict(k=k, converged=False, bic=None, aic=None))
            continue
        salida.append(dict(k=k, converged=True, bic=float(modelo.bic(x)),
                           aic=float(modelo.aic(x))))
        print("mezcla", k, round(salida[-1]["bic"]), flush=True)
    return salida


def escalas(df, m):
    """Repite KM6 k=5 cambiando solo la escala de la instrumentalidad o de las seis columnas."""
    base = StandardScaler().fit_transform(df[BASE])
    referencia, _ = ajustar(base, ELEGIDO, m)
    instrumental = BASE.index("instrumentalness")
    logaritmica = df[BASE].to_numpy(copy=True)
    logaritmica[:, instrumental] = np.log10(logaritmica[:, instrumental] + 1e-3)
    cuantiles = QuantileTransformer(output_distribution="normal", n_quantiles=1000,
                                    subsample=None, random_state=SEED).fit_transform(df[BASE])
    salida = {}
    for nombre, datos in [("log10 de instrumentalidad", logaritmica),
                          ("cuantiles normales en las seis", cuantiles)]:
        x = StandardScaler().fit_transform(datos)
        y, info = ajustar(x, ELEGIDO, m)
        info["ari"] = float(adjusted_rand_score(referencia, y))
        info["tamanos"] = np.bincount(y).tolist()
        info["instrumental"] = [round(float(df.instrumentalness.iloc[y == i].mean()), 3)
                                for i in range(ELEGIDO)]
        salida[nombre] = info
        print("escala", nombre, round(info["silhouette"], 4), round(info["ari"], 3), flush=True)
    return salida


if __name__ == "__main__":
    with threadpool_limits(1):
        tabla = preparar(leer())
        muestra = tabla.index.get_indexer(muestrear(tabla))
        resultado = dict(rango=rango(tabla, muestra), nula=nula(tabla, muestra),
                         mezcla=mezcla(tabla), escalas=escalas(tabla, muestra))
        (RESULTADOS / "sensibilidad.json").write_text(json.dumps(resultado, indent=2))
